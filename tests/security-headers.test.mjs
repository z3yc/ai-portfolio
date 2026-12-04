import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSecurityHeaders, writeSecurityHeaders } from '../scripts/security-headers.mjs';

const hash = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
const directive = (headers, name) =>
  headers.match(new RegExp(`(?:^|; |Content-Security-Policy: )${name} ([^;\\n]+)`))?.[1];

test('authorizes the exact emitted inline bytes, including Unicode and surrounding whitespace', () => {
  const script = '\n  window.message = "邮箱已复制";\n';
  const style = '\n:root { --label: "张宇"; }\n';
  const headers = buildSecurityHeaders([
    { path: 'index.html', html: `<style>${style}</style><script type="module">${script}</script>` },
  ]);
  assert.ok(directive(headers, 'script-src').includes(hash(script)));
  assert.ok(directive(headers, 'style-src').includes(hash(style)));
  assert.ok(!headers.includes(hash(script.trim())));
  assert.ok(!headers.includes(hash(style.trim())));
  assert.ok(!headers.includes("'unsafe-inline'"));
  assert.ok(!headers.includes("'unsafe-eval'"));
});

test('collects nested-page inline resources and deduplicates shared resources without parsing script text as HTML', () => {
  const shared = 'window.markup = "<button style=red onclick=ignored()>";';
  const second = 'window.other = true;';
  const headers = buildSecurityHeaders([
    { path: 'index.html', html: `<script>${shared}</script><!-- <img onload="ignored()"> -->` },
    {
      path: 'notes/index.html',
      html: `<script>${shared}</script><script>${second}</script><script src="/_astro/app.js"></script>`,
    },
  ]);
  assert.equal(headers.split(hash(shared)).length - 1, 1);
  assert.equal(headers.split(hash(second)).length - 1, 1);
  assert.equal(directive(headers, 'script-src-attr'), "'none'");
  assert.equal(directive(headers, 'style-src-attr'), "'none'");
});

test('fails closed for inline handlers, style attributes, and executable URL attributes', () => {
  for (const html of [
    '<img oNlOaD="alert(1)">',
    '<button onclick>bad</button>',
    '<div STYLE="color:red"></div>',
    '<a href="javascript:alert(1)">bad</a>',
    '<a href="java&#x73;cript&colon;alert(1)">bad</a>',
    '<a href="java&Tab;script:alert(1)">bad</a>',
    '<iframe srcdoc="<script>alert(1)</script>"></iframe>',
  ]) {
    assert.throws(
      () => buildSecurityHeaders([{ path: 'unsafe.html', html }]),
      /unsafe\.html.*(?:attribute|URL|srcdoc)/i,
    );
  }
});

test('refuses policies too long for a Cloudflare header line', () => {
  const html = Array.from(
    { length: 40 },
    (_, index) => '<script>window.value=' + index + ';</script>',
  ).join('');
  assert.throws(() => buildSecurityHeaders([{ path: 'large.html', html }]), /2000-byte/);
});

test('writes a deployable wildcard policy for all pages and assets, preserving clipboard writes only for this site', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-security-'));
  try {
    await mkdir(join(directory, 'nested'));
    await writeFile(join(directory, 'index.html'), '<script>window.main = true;</script>');
    await writeFile(join(directory, 'nested', 'index.html'), '<style>body{color:black}</style>');
    await writeFile(join(directory, 'resume.pdf'), 'public artifact');
    const result = await writeSecurityHeaders(directory);
    const headers = await readFile(join(directory, '_headers'), 'utf8');
    assert.equal(result.htmlPages, 2);
    assert.ok(headers.startsWith('/*\n  Content-Security-Policy: '));
    assert.match(headers, /Strict-Transport-Security: max-age=31536000\n/);
    assert.doesNotMatch(headers, /includeSubDomains|preload/);
    assert.match(headers, /X-Frame-Options: DENY\n/);
    assert.match(headers, /X-Content-Type-Options: nosniff\n/);
    assert.match(headers, /Referrer-Policy: strict-origin-when-cross-origin\n/);
    assert.match(headers, /clipboard-read=\(\), clipboard-write=\(self\)/);
    for (const name of [
      'default-src',
      'frame-ancestors',
      'object-src',
      'base-uri',
      'form-action',
      'frame-src',
      'worker-src',
    ]) {
      assert.equal(directive(headers, name), "'none'");
    }
    assert.match(directive(headers, 'script-src'), /https:\/\/static\.cloudflareinsights\.com/);
    assert.equal(directive(headers, 'connect-src'), "'self' https://cloudflareinsights.com");
    assert.ok(headers.includes(hash('window.main = true;')));
    assert.ok(headers.includes(hash('body{color:black}')));
    assert.ok(Buffer.byteLength(headers.split('\n')[1]) < 2000, 'Cloudflare header line limit');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('rejects an empty build and removes stale headers before refusing an unsafe build', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-security-'));
  try {
    await assert.rejects(writeSecurityHeaders(directory), /No HTML/);
    await writeFile(join(directory, 'index.html'), '<a href="javascript:alert(1)">bad</a>');
    await writeFile(join(directory, '_headers'), 'stale policy');
    await assert.rejects(writeSecurityHeaders(directory), /index\.html/);
    await assert.rejects(readFile(join(directory, '_headers')), /ENOENT/);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
