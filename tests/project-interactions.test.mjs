import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';
import { transform } from '@astrojs/compiler-rs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { projects } from '../src/data/projects.ts';

const source = stripTypeScriptTypes(
  readFileSync(new URL('../src/scripts/portfolio.ts', import.meta.url), 'utf8'),
).replace(/^import\s[\s\S]*?;\s*/gm, '');
function element(extra = {}) {
  const handlers = new Map(),
    classes = new Set();
  return {
    dataset: {},
    textContent: '',
    focused: false,
    scrolled: false,
    classList: {
      add: (value) => classes.add(value),
      remove: (value) => classes.delete(value),
      contains: (value) => classes.has(value),
    },
    addEventListener: (type, fn) => {
      const entries = handlers.get(type) ?? [];
      entries.push(fn);
      handlers.set(type, entries);
    },
    emit(type, event = {}) {
      for (const fn of handlers.get(type) ?? []) fn(event);
    },
    focus() {
      this.focused = true;
    },
    scrollIntoView() {
      this.scrolled = true;
    },
    ...extra,
  };
}
function setup({ labels = [], linkAttributes = {}, status = '01 / 02 — DKD' } = {}) {
  const items = labels.map((label) => element({ dataset: { galleryLabel: label } }));
  const gallery = element(),
    current = element({ textContent: status }),
    prev = element(),
    next = element();
  const dialog = element({
    open: false,
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
      this.emit('close');
    },
  });
  const image = element({ src: '', alt: '' }),
    caption = element(),
    body = element();
  const link = element({
    href: 'https://portfolio.test/shot.png',
    target: '',
    dataset: { lightboxSrc: '/shot.png', lightboxAlt: 'Project screenshot' },
    hasAttribute: (name) => name in linkAttributes,
    ...linkAttributes,
  });
  const selectors = new Map([
    ['[data-gallery]', gallery],
    ['[data-gallery-current]', current],
    ['[data-gallery-prev]', prev],
    ['[data-gallery-next]', next],
    ['[data-lightbox]', dialog],
    ['[data-lightbox-image]', image],
    ['[data-lightbox-caption]', caption],
  ]);
  const document = {
    body,
    querySelector: (selector) => selectors.get(selector) ?? null,
    querySelectorAll: (selector) =>
      selector === '[data-gallery-item]' ? items : selector === '[data-lightbox-src]' ? [link] : [],
  };
  const context = vm.createContext({
    document,
    window: { matchMedia: () => ({ matches: false }) },
    installMotion: () => ({
      syncMotionLock() {},
      scrollGalleryIntoView: (target) => {
        target.scrolled = true;
      },
    }),
  });
  vm.runInContext(source, context);
  return {
    items,
    current,
    prev,
    next,
    dialog,
    image,
    caption,
    body,
    link,
    click(properties = {}) {
      const event = new Event('click', { cancelable: true });
      for (const [key, value] of Object.entries({
        button: 0,
        ctrlKey: false,
        metaKey: false,
        shiftKey: false,
        altKey: false,
        ...properties,
      }))
        if (key !== 'defaultPrevented') Object.defineProperty(event, key, { value });
      if (properties.defaultPrevented) event.preventDefault();
      link.emit('click', event);
      return event;
    },
  };
}

test('screenshot links preserve modified, non-primary, handled, download and targeted navigation', () => {
  for (const properties of [
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
    { button: 1 },
    { button: 2 },
    { defaultPrevented: true },
  ]) {
    const ui = setup();
    const event = ui.click(properties);
    assert.equal(ui.dialog.open, false, JSON.stringify(properties));
    assert.equal(event.defaultPrevented, !!properties.defaultPrevented);
    assert.equal(ui.image.src, '');
    assert.equal(ui.body.classList.contains('lightbox-open'), false);
  }
  for (const linkAttributes of [
    { download: '' },
    { target: '_blank' },
    { target: '_parent' },
    { target: '_top' },
    { target: 'preview' },
  ]) {
    const ui = setup({ linkAttributes });
    const event = ui.click();
    assert.equal(ui.dialog.open, false, JSON.stringify(linkAttributes));
    assert.equal(event.defaultPrevented, false);
  }
});

test('ordinary and keyboard screenshot activation opens the image and restores focus after closing', () => {
  for (const properties of [{}, { detail: 0 }]) {
    const ui = setup({ linkAttributes: { target: '_self' } });
    const event = ui.click(properties);
    assert.equal(event.defaultPrevented, true);
    assert.equal(ui.dialog.open, true);
    assert.equal(ui.image.src, '/shot.png');
    assert.equal(ui.image.alt, 'Project screenshot');
    assert.equal(ui.caption.textContent, 'Project screenshot');
    assert.equal(ui.body.classList.contains('lightbox-open'), true);
    ui.dialog.close();
    assert.equal(ui.body.classList.contains('lightbox-open'), false);
    assert.equal(ui.link.focused, true);
  }
});

test('gallery navigation derives labels and totals from three rendered items and wraps in both directions', () => {
  const ui = setup({
    labels: ['COPILOT-LITE', 'THIRD PROJECT', 'DKD'],
    status: '01 / 03 — COPILOT-LITE',
  });
  ui.next.emit('click');
  assert.equal(ui.current.textContent, '02 / 03 — THIRD PROJECT');
  assert.equal(ui.items[1].focused, true);
  assert.equal(ui.items[1].scrolled, true);
  ui.next.emit('click');
  assert.equal(ui.current.textContent, '03 / 03 — DKD');
  ui.next.emit('click');
  assert.equal(ui.current.textContent, '01 / 03 — COPILOT-LITE');
  ui.prev.emit('click');
  assert.equal(ui.current.textContent, '03 / 03 — DKD');
  ui.items[1].emit('pointerenter');
  assert.equal(ui.current.textContent, '03 / 03 — DKD');
  ui.items[1].emit('pointermove');
  assert.equal(ui.current.textContent, '02 / 03 — THIRD PROJECT');
  const empty = setup({ status: '00 / 00' });
  empty.next.emit('click');
  empty.prev.emit('click');
  assert.equal(empty.current.textContent, '00 / 00');
});

async function renderComponent(name, fixtureProjects, featured = fixtureProjects[0]) {
  const { code } = transform(
    readFileSync(new URL('../src/components/' + name + '.astro', import.meta.url), 'utf8'),
    {
      filename: name + '.astro',
      internalURL: import.meta.resolve('astro/compiler-runtime'),
      resultScopedSlot: true,
      resolvePath: (specifier) => specifier,
    },
  );
  const dataUrl =
    'data:text/javascript,' +
    encodeURIComponent(
      'export const projects=' +
        JSON.stringify(fixtureProjects) +
        ';export const dkdProject=' +
        JSON.stringify(featured) +
        ';export const evidenceCards=[];',
    );
  const compiled = code
    .replaceAll('"../data/projects"', JSON.stringify(dataUrl))
    .replaceAll(
      '"../data/profile"',
      JSON.stringify(new URL('../src/data/profile.ts', import.meta.url).href),
    )
    .replaceAll(
      '"astro/runtime/server/index.js"',
      JSON.stringify(import.meta.resolve('astro/runtime/server/index.js')),
    );
  const { default: Component } = await import(
    'data:text/javascript,' + encodeURIComponent(compiled)
  );
  return (await AstroContainer.create()).renderToString(Component);
}

test('project order changes keep gallery links, detail anchors and labels paired with their data', async () => {
  const third = {
    ...projects[0],
    id: 'project-third',
    number: '03',
    displayName: 'THIRD PROJECT',
    detailDisplayName: 'THIRD PROJECT',
    galleryCaption: 'THIRD / SYSTEM',
    applicationLabel: 'THIRD',
    title: '第三个作品',
  };
  const fixture = [projects[1], third, projects[0]];
  const gallery = await renderComponent('ProjectGallery', fixture);
  assert.match(gallery, /href="#project-copilot"/);
  assert.match(gallery, /href="#project-third"/);
  assert.match(gallery, />\s*THIRD PROJECT\s*<\/h3>/);
  assert.match(gallery, />\s*THIRD \/ SYSTEM\s*<\/span>/);
  assert.match(gallery, />\s*THIRD\s*<br/);
  assert.match(gallery, /data-gallery-current[^>]*>\s*01 \/ 03 — COPILOT-LITE\s*<\/p>/);
  const details = await renderComponent('ProjectDetails', fixture);
  assert.match(details, /id="project-copilot"[^>]*>.*?<h2>\s*COPILOT—LITE\s*<span>/s);
  assert.match(details, /id="project-third"[^>]*>.*?<h2>\s*THIRD PROJECT\s*<span>/s);
  const portal = await renderComponent('FeaturePortals', fixture, {
    ...projects[0],
    id: 'project-featured',
  });
  assert.match(portal, /href="#project-featured"/);
});

test('an empty gallery renders an honest initial status before scripts run', async () => {
  const gallery = await renderComponent('ProjectGallery', []);
  assert.match(gallery, /data-gallery-current[^>]*>\s*00 \/ 00\s*<\/p>/);
  assert.doesNotMatch(gallery, /<article/);
});
