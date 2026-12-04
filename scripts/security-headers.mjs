import { createHash } from 'node:crypto';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const digest = (text) =>
  "'sha256-" + createHash('sha256').update(text, 'utf8').digest('base64') + "'";
const urlAttributes = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'xlink:href',
  'poster',
  'data',
  'background',
]);

function decodeURL(value) {
  return value
    .replace(/&#(x[0-9a-f]+|[0-9]+);?|&(colon|tab|newline);/gi, (_entity, number, named) => {
      if (number) {
        const point =
          number[0].toLowerCase() === 'x' ? parseInt(number.slice(1), 16) : parseInt(number, 10);
        return point <= 0x10ffff && point > 0 ? String.fromCodePoint(point) : '\uFFFD';
      }
      return { colon: ':', tab: '\t', newline: '\n' }[named.toLowerCase()];
    })
    .replace(/[\u0000-\u0020\u007f]/g, '');
}

// Scan generated HTML, respecting comments, quoted attributes and raw-text elements.
// This is a build guard; it deliberately refuses dangerous attributes instead of
// broadening CSP when a component starts emitting inline executable markup.
function collectResources({ path, html }, scripts, styles) {
  let offset = 0;
  while (offset < html.length) {
    const start = html.indexOf('<', offset);
    if (start < 0) break;
    if (html.startsWith('<!--', start)) {
      const end = html.indexOf('-->', start + 4);
      if (end < 0) throw new Error(path + ': unterminated HTML comment');
      offset = end + 3;
      continue;
    }
    const opening = /^<([a-z][a-z0-9:-]*)(?=[\s/>])/i.exec(html.slice(start));
    if (!opening) {
      offset = start + 1;
      continue;
    }
    const tag = opening[1].toLowerCase();
    let cursor = start + opening[0].length;
    const attributes = new Map();
    while (cursor < html.length) {
      while (/\s/.test(html[cursor] ?? '') && cursor < html.length) cursor++;
      if (html[cursor] === '>' || html.slice(cursor, cursor + 2) === '/>') break;
      const attribute = /^[^\s=/>]+/.exec(html.slice(cursor));
      if (!attribute) throw new Error(path + ': malformed attribute in <' + tag + '>');
      const name = attribute[0].toLowerCase();
      cursor += attribute[0].length;
      while (/\s/.test(html[cursor] ?? '') && cursor < html.length) cursor++;
      let value = '';
      if (html[cursor] === '=') {
        cursor++;
        while (/\s/.test(html[cursor] ?? '') && cursor < html.length) cursor++;
        const quote = html[cursor];
        if (quote === '"' || quote === "'") {
          const end = html.indexOf(quote, cursor + 1);
          if (end < 0) throw new Error(path + ': unterminated attribute');
          value = html.slice(cursor + 1, end);
          cursor = end + 1;
        } else {
          const unquoted = /^[^\s>]+/.exec(html.slice(cursor));
          value = unquoted?.[0] ?? '';
          cursor += value.length;
        }
      }
      if (attributes.has(name)) throw new Error(path + ': duplicate attribute ' + name);
      attributes.set(name, value);
      if (/^on/i.test(name) || name === 'style' || name === 'srcdoc') {
        throw new Error(path + ': forbidden attribute ' + name);
      }
      if (urlAttributes.has(name) && /^javascript:/i.test(decodeURL(value))) {
        throw new Error(path + ': executable URL in attribute ' + name);
      }
    }
    if (cursor >= html.length) throw new Error(path + ': unterminated <' + tag + '>');
    offset = html.indexOf('>', cursor) + 1;
    if (['script', 'style', 'title', 'textarea'].includes(tag)) {
      const closing = new RegExp('</' + tag + '\\s*>', 'ig');
      closing.lastIndex = offset;
      const end = closing.exec(html);
      if (!end) throw new Error(path + ': missing closing ' + tag + ' tag');
      const body = html.slice(offset, end.index);
      if (tag === 'script' && !attributes.has('src')) scripts.add(digest(body));
      if (tag === 'style') styles.add(digest(body));
      offset = closing.lastIndex;
    }
  }
}

export function buildSecurityHeaders(pages) {
  if (!pages.length) throw new Error('No HTML pages found in build output');
  const scripts = new Set();
  const styles = new Set();
  for (const page of pages) collectResources(page, scripts, styles);
  const policy = [
    "default-src 'none'",
    ["script-src 'self' https://static.cloudflareinsights.com", ...[...scripts].sort()].join(' '),
    "script-src-attr 'none'",
    ["style-src 'self'", ...[...styles].sort()].join(' '),
    "style-src-attr 'none'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self' https://cloudflareinsights.com",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "worker-src 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
  const lines = [
    '/*',
    '  Content-Security-Policy: ' + policy,
    '  Strict-Transport-Security: max-age=31536000',
    '  X-Frame-Options: DENY',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), display-capture=(), clipboard-read=(), clipboard-write=(self)',
  ];
  if (lines.some((line) => Buffer.byteLength(line, 'utf8') >= 2000)) {
    throw new Error('Security header exceeds Cloudflare 2000-byte line limit');
  }
  return lines.join('\n') + '\n';
}

export async function writeSecurityHeaders(directory) {
  await rm(join(directory, '_headers'), { force: true });
  const pages = [];
  async function visit(folder) {
    const entries = await readdir(folder, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile() && entry.name.endsWith('.html'))
        pages.push({ path, html: await readFile(path, 'utf8') });
    }
  }
  await visit(directory);
  await writeFile(join(directory, '_headers'), buildSecurityHeaders(pages), 'utf8');
  return { htmlPages: pages.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { htmlPages } = await writeSecurityHeaders(resolve('dist'));
    console.log('Generated security headers for ' + htmlPages + ' HTML page(s).');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
