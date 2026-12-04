import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import * as motion from '../src/scripts/motion.ts';

const withoutImports = (source) =>
  source.replace(/^import\s+(?:[^'"]+?\sfrom\s+)?(['"])[^'"]+\1\s*;[ \t]*\r?\n/gm, '');

// Only browser layout/events and the Lenis boundary are doubled. Production menu,
// geometry, anchors, scheduler, and lifecycle execute unchanged. No renderer.
async function fixture({ reduced = false, desktop = true, fine = true, loadFailure = false } = {}) {
  const pending = new Map(),
    calls = [],
    layout = [],
    writes = [],
    instances = [];
  let next = 0,
    doc;
  const media = (matches) => ({
    matches,
    listeners: [],
    addEventListener(_, fn) {
      this.listeners.push(fn);
    },
    change(matches) {
      this.matches = matches;
      this.listeners.forEach((fn) => fn());
    },
  });
  const reducedMotion = media(reduced),
    desktopMedia = media(desktop),
    finePointer = media(fine);
  class Element {
    constructor(tag = 'div', attrs = {}, top = 0, height = 100, width = 100) {
      this.tagName = tag;
      this.attrs = { ...attrs };
      this.children = [];
      this.parentElement = null;
      this.events = {};
      this.inert = false;
      this.top = top;
      this.offsetHeight = height;
      this.offsetWidth = width;
      this.clientWidth = width;
      this.scrollWidth = width;
      this.offsetLeft = 0;
      this.scrollLeft = 0;
      this.values = {};
      this.style = {
        setProperty: (k, v) => {
          this.values[k] = v;
          writes.push([this, k, v]);
        },
        removeProperty: (k) => {
          delete this.values[k];
          writes.push([this, k, '']);
        },
      };
      const classes = new Set();
      this.classList = {
        add: (name) => classes.add(name),
        remove: (name) => classes.delete(name),
        contains: (name) => classes.has(name),
        toggle: (name, force) => (force ? classes.add(name) : classes.delete(name)),
      };
      this.dataset = new Proxy(
        {},
        {
          set: (target, key, value) => {
            writes.push([this, key, value]);
            target[key] = value;
            return true;
          },
        },
      );
    }
    get id() {
      return this.attrs.id || '';
    }
    get href() {
      return new URL(this.attrs.href || '', win.location.href).href;
    }
    get hash() {
      return new URL(this.href).hash;
    }
    get target() {
      return this.attrs.target || '';
    }
    append(...children) {
      for (const child of children) {
        child.parentElement = this;
        this.children.push(child);
      }
      return this;
    }
    get all() {
      return this.children.flatMap((c) => [c, ...c.all]);
    }
    contains(node) {
      return node === this || this.all.includes(node);
    }
    matches(selector) {
      if (selector.includes(','))
        return this.tagName === 'a' || this.tagName === 'button' || this.hasAttribute('tabindex');
      if (selector.startsWith('[')) return this.hasAttribute(selector.slice(1, -1));
      if (selector.startsWith('.')) return this.attrs.class?.split(' ').includes(selector.slice(1));
      return selector === 'a[href]'
        ? this.tagName === 'a' && this.hasAttribute('href')
        : this.tagName === selector;
    }
    querySelectorAll(selector) {
      return this.all.filter((el) => el.matches(selector));
    }
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    }
    closest(selector) {
      for (let el = this; el; el = el.parentElement) if (el.matches(selector)) return el;
      return null;
    }
    getAttribute(key) {
      return this.attrs[key] ?? null;
    }
    setAttribute(key, value) {
      this.attrs[key] = value;
      writes.push([this, key, value]);
    }
    hasAttribute(key) {
      return key in this.attrs;
    }
    removeAttribute(key) {
      delete this.attrs[key];
      writes.push([this, key, '']);
    }
    addEventListener(type, fn, options) {
      (this.events[type] ??= []).push({ fn, once: !!options?.once });
    }
    emit(type, props = {}) {
      const event = {
        target: this,
        button: 0,
        metaKey: false,
        ctrlKey: false,
        shiftKey: false,
        altKey: false,
        defaultPrevented: false,
        preventDefault() {
          this.defaultPrevented = true;
        },
        ...props,
      };
      for (const listener of [...(this.events[type] || [])]) {
        listener.fn(event);
        if (listener.once) this.events[type] = this.events[type].filter((l) => l !== listener);
      }
      return event;
    }
    focus() {
      if (doc.activeElement === this) return;
      doc.activeElement?.emit('blur');
      doc.activeElement = this;
      for (let el = this; el; el = el.parentElement) el.emit('focusin', { target: this });
    }
    showModal() {
      this.open = true;
    }
    close() {
      this.open = false;
      this.emit('close');
    }
    scrollIntoView(options) {
      calls.push(['native-nearest', this, options]);
    }
    getBoundingClientRect() {
      layout.push(this);
      return {
        top: this.top - win.scrollY,
        bottom: this.top - win.scrollY + this.offsetHeight,
        left: this.left || 0,
        right: (this.left || 0) + this.offsetWidth,
        width: this.offsetWidth,
        height: this.offsetHeight,
      };
    }
  }
  const node = (tag, attrs, top, height, width) => new Element(tag, attrs, top, height, width);
  const body = node('body'),
    html = node('html'),
    nav = node('header', { 'data-nav': '' }, 0, 60, 1000),
    wordmark = node('a', { class: 'wordmark' }, 0, 60, 80),
    toggle = node('button', { 'data-menu-toggle': '', 'aria-expanded': 'false' });
  const menu = node('nav', { 'data-menu': '' }),
    anchor = node('a', { href: '#about%20me', 'data-menu-link': '' }),
    target = node('section', { id: 'about me', 'data-theme': '' }, 1800, 600, 1000);
  target.dataset.theme = 'dark';
  const lightbox = node('dialog', { 'data-lightbox': '' }),
    image = node('img', { 'data-lightbox-image': '' }),
    caption = node('p', { 'data-lightbox-caption': '' }),
    close = node('button', { 'data-lightbox-close': '' }),
    imageLink = node('a', { 'data-lightbox-src': '', href: '/shots/dkd.png' });
  imageLink.dataset.lightboxSrc = '/shots/dkd.png';
  lightbox.append(image, caption, close);
  body.append(imageLink, lightbox);
  const gallery = node('section', { 'data-gallery': '' }),
    galleryFirst = node('article', { 'data-gallery-item': '' }, 1300, 400, 450),
    gallerySecond = node('article', { 'data-gallery-item': '' }, 1300, 400, 450),
    galleryNext = node('button', { 'data-gallery-next': '' }),
    galleryPrev = node('button', { 'data-gallery-prev': '' });
  gallery.append(galleryFirst, gallerySecond, galleryNext, galleryPrev);
  body.append(gallery);
  const hero = node('section', { 'data-hero-track': '', 'data-theme': '' }, 0, 1000, 1000),
    sticky = node('div', { class: 'hero-sticky' }, 0, 650, 1000);
  hero.dataset.theme = 'light';
  hero.append(sticky);
  const intro = node('div', { class: 'story-intro' }, 1000, 800, 1000),
    story = node('div', { 'data-story-scroll': '' }, 2400, 1550, 1000),
    pin = node('div', { class: 'story-pin' }, 2400, 600, 1000),
    rail = node('div', { 'data-story-rail': '' }, 2400, 600, 2700),
    progress = node('span', { 'data-story-progress': '' }),
    panel = node('article', { class: 'story-panel' }, 2400, 600, 900),
    panelLink = node('a', { href: '#about%20me' });
  rail.scrollWidth = 2700;
  panel.offsetLeft = 1800;
  panel.append(panelLink);
  rail.append(panel);
  pin.append(rail, progress);
  story.append(pin);
  menu.append(anchor);
  nav.append(wordmark, toggle);
  body.append(nav, menu, hero, intro, target, story);
  html.append(body);
  const win = {
    events: {},
    scrollY: 0,
    innerHeight: 500,
    innerWidth: 1000,
    location: new URL('https://portfolio.test/'),
    matchMedia: (query) =>
      query.includes('reduced')
        ? reducedMotion
        : query.includes('min-width')
          ? desktopMedia
          : finePointer,
    addEventListener(type, fn) {
      (this.events[type] ??= []).push(fn);
    },
    scrollTo(options) {
      calls.push(['native', options]);
      this.scrollY = options.top;
    },
    emit(type) {
      for (const fn of this.events[type] || []) fn();
    },
  };
  doc = {
    body,
    documentElement: html,
    hidden: false,
    activeElement: toggle,
    events: {},
    querySelector: (s) => body.querySelector(s),
    querySelectorAll: (s) => body.querySelectorAll(s),
    getElementById: (id) => body.all.find((el) => el.id === id) || null,
    addEventListener(type, fn) {
      (this.events[type] ??= []).push(fn);
    },
    emit(type, event = {}) {
      for (const fn of this.events[type] || []) fn(event);
    },
  };
  class LenisBoundary {
    constructor(options) {
      this.options = options;
      this.events = {};
      this.isStopped = false;
      this.isScrolling = false;
      instances.push(this);
      calls.push(['construct']);
    }
    on(type, fn) {
      this.events[type] = fn;
    }
    raf(time) {
      calls.push(['raf', time]);
    }
    stop() {
      this.isStopped = true;
      this.isScrolling = false;
      calls.push(['stop']);
    }
    start() {
      this.isStopped = false;
      calls.push(['start']);
    }
    reset() {
      this.isScrolling = false;
      calls.push(['reset']);
    }
    destroy() {
      this.isScrolling = false;
      calls.push(['destroy']);
    }
    scrollTo(top) {
      this.isScrolling = 'smooth';
      calls.push(['scrollTo', top]);
    }
  }
  const context = vm.createContext({
    ...motion,
    window: win,
    document: doc,
    HTMLElement: Element,
    Element,
    URL,
    Map,
    WeakMap,
    Array,
    history: {
      state: {},
      pushState(_state, _title, hash) {
        calls.push(['history', hash]);
        win.location.hash = hash;
      },
    },
    getComputedStyle: (element) =>
      element === html
        ? { scrollPaddingTop: '70px' }
        : { scrollMarginTop: element === target ? '60px' : '0px' },
    requestAnimationFrame: (fn) => {
      pending.set(++next, fn);
      return next;
    },
    cancelAnimationFrame: (id) => pending.delete(id),
    loadLenis: () =>
      loadFailure
        ? Promise.reject(new Error('optional chunk unavailable'))
        : Promise.resolve({ default: LenisBoundary }),
  });
  const scenes = withoutImports(fs.readFileSync('src/scripts/scroll-scenes.ts', 'utf8'))
    .replace('export function', 'function')
    .replace(/import\('lenis'\)\s*\.then/, 'loadLenis().then');
  vm.runInContext(stripTypeScriptTypes(scenes), context);
  vm.runInContext(
    stripTypeScriptTypes(withoutImports(fs.readFileSync('src/scripts/portfolio.ts', 'utf8'))),
    context,
  );
  await Promise.resolve();
  await Promise.resolve();
  const flush = (time = 100) => {
    const tasks = [...pending];
    pending.clear();
    for (const [, fn] of tasks) fn(time);
  };
  const click = (link = anchor, props = {}) => {
    const event = link.emit('click', props);
    doc.emit('click', event);
    return event;
  };
  return {
    win,
    doc,
    body,
    html,
    menu,
    toggle,
    anchor,
    target,
    hero,
    sticky,
    intro,
    story,
    pin,
    rail,
    progress,
    panelLink,
    lightbox,
    imageLink,
    galleryFirst,
    gallerySecond,
    galleryNext,
    instances,
    calls,
    pending,
    layout,
    writes,
    reducedMotion,
    desktopMedia,
    finePointer,
    flush,
    click,
  };
}

test('fine desktop wheel uses one clock and corrects both short viewport pin endpoints', async () => {
  const f = await fixture();
  assert.equal(f.instances.length, 1);
  assert.equal(f.instances[0].options.autoRaf, false);
  assert.equal(f.instances[0].options.syncTouch, false);
  assert.equal(f.instances[0].options.anchors, false);
  f.win.scrollY = 350;
  f.flush();
  assert.equal(f.sticky.values['--hero-scale'], '0.84000');
  f.win.scrollY = 3350;
  f.win.emit('scroll');
  f.flush();
  assert.equal(f.rail.values.transform, 'translate3d(-1700.000px,0,0)');
  assert.equal(f.progress.values.transform, 'scaleX(1.00000)');
  f.panelLink.focus();
  assert.deepEqual(f.calls.filter((c) => c[0] === 'scrollTo').at(-1), ['scrollTo', 3350]);
});
test('scene frames reuse layout and avoid unchanged writes; resize invalidates geometry', async () => {
  const f = await fixture();
  f.flush();
  f.layout.length = 0;
  f.writes.length = 0;
  f.win.emit('scroll');
  f.flush();
  assert.equal(f.layout.length, 0);
  assert.equal(f.writes.length, 0);
  f.win.emit('resize');
  f.flush();
  assert.ok(f.layout.length > 0);
});
test('wheel input wakes the clock before Lenis reports an animation, then settles to idle', async () => {
  const f = await fixture();
  f.flush();
  assert.equal(f.pending.size, 0);
  const instance = f.instances[0];
  instance.events['virtual-scroll']();
  assert.equal(f.pending.size, 1);
  instance.isScrolling = 'smooth';
  f.flush();
  assert.equal(f.pending.size, 1);
  instance.isScrolling = false;
  f.flush();
  assert.equal(f.pending.size, 0);
});
test('a wheel after ten idle seconds receives one frame of elapsed animation time', async () => {
  const f = await fixture();
  f.flush(100);
  assert.equal(f.pending.size, 0);
  const previous = f.calls.filter((call) => call[0] === 'raf').at(-1)[1];
  f.instances[0].events['virtual-scroll']();
  f.instances[0].isScrolling = 'smooth';
  f.flush(10100);
  const resumed = f.calls.filter((call) => call[0] === 'raf').at(-1)[1];
  assert.ok(
    Math.abs(resumed - previous - 1000 / 60) < 0.001,
    'The actual scene integration must not forward a 10-second delta into Lenis',
  );
});
test('gallery focus replaces active page inertia with the numeric nearest target', async () => {
  const f = await fixture();
  f.win.scrollY = 1000;
  f.flush();
  f.instances[0].scrollTo(1900);
  f.calls.length = 0;
  f.galleryNext.emit('click');
  assert.equal(f.doc.activeElement, f.gallerySecond);
  assert.equal(
    f.calls.filter((call) => call[0] === 'native-nearest').length,
    0,
    'Active Lenis must own the gallery scroll instead of a competing native animation',
  );
  assert.deepEqual(f.calls.filter((call) => call[0] === 'scrollTo').at(-1), ['scrollTo', 1200]);
});
test('gallery keeps native nearest navigation on touch and instant nearest with reduced motion', async () => {
  for (const options of [{ fine: false }, { reduced: true }]) {
    const f = await fixture(options);
    f.galleryNext.emit('click');
    const native = f.calls.find((call) => call[0] === 'native-nearest');
    assert.equal(native[1], f.gallerySecond);
    assert.deepEqual(
      { ...native[2] },
      { behavior: options.reduced ? 'instant' : 'smooth', block: 'nearest', inline: 'nearest' },
    );
  }
});
test('gallery nearest alignment retains visible oversized cards and moves only the closest edge', async () => {
  for (const [top, height, want] of [
    [1050, 300, 980],
    [1300, 700, 1230],
    [900, 700, 1000],
    [600, 700, 800],
    [1100, 300, 1000],
  ]) {
    const f = await fixture();
    f.win.scrollY = 1000;
    f.gallerySecond.top = top;
    f.gallerySecond.offsetHeight = height;
    f.galleryNext.emit('click');
    assert.equal(f.calls.filter((call) => call[0] === 'scrollTo').at(-1)?.[1], want);
  }
});
test('horizontal nearest fallback cancels the former Lenis target before native scrolling', async () => {
  const f = await fixture();
  f.flush();
  f.instances[0].scrollTo(1900);
  f.calls.length = 0;
  f.gallerySecond.left = 900;
  f.galleryNext.emit('click');
  assert.deepEqual(
    f.calls
      .filter((call) => ['reset', 'native-nearest', 'scrollTo'].includes(call[0]))
      .map((call) => call[0]),
    ['reset', 'native-nearest'],
  );
});
test('touch, narrow screens, reduced motion, and failed optional chunk keep native scrolling', async () => {
  for (const options of [
    { fine: false },
    { desktop: false },
    { reduced: true },
    { loadFailure: true },
  ]) {
    const f = await fixture(options);
    assert.equal(f.instances.length, 0);
    assert.equal(f.click().defaultPrevented, false);
    f.flush();
    if (options.reduced) {
      assert.equal(f.sticky.values['--hero-scale'], '1.00000');
      assert.equal(f.rail.values.transform, undefined);
    }
  }
});
test('menu stops inertia synchronously and resumes before the decoded hash animation', async () => {
  const f = await fixture();
  f.flush();
  f.calls.length = 0;
  f.toggle.emit('click');
  assert.equal(f.calls[0][0], 'stop');
  assert.equal(f.menu.getAttribute('data-lenis-prevent'), '');
  f.calls.length = 0;
  assert.equal(f.click().defaultPrevented, true);
  assert.equal(f.doc.activeElement, f.target);
  assert.equal(f.target.getAttribute('tabindex'), '-1');
  assert.deepEqual(
    f.calls.filter((c) => ['start', 'history', 'scrollTo'].includes(c[0])),
    [['start'], ['history', '#about%20me'], ['scrollTo', 1670]],
  );
  f.toggle.focus();
  assert.equal(f.target.hasAttribute('tabindex'), false);
});
test('reduced motion changes cancel smoothing and restore native anchor behavior', async () => {
  const f = await fixture();
  f.flush();
  f.win.emit('scroll');
  const oldFrame = [...f.pending.keys()][0];
  f.reducedMotion.change(true);
  assert.equal(f.pending.has(oldFrame), false);
  assert.ok(f.calls.some((c) => c[0] === 'destroy'));
  assert.equal(f.html.classList.contains('has-motion'), false);
  assert.equal(f.click().defaultPrevented, false);
  f.reducedMotion.change(false);
  assert.equal(f.instances.length, 2);
  assert.equal(f.click().defaultPrevented, true);
});
test('native image dialog pauses page inertia, retains inner scroll exemption, and resumes on close', async () => {
  const f = await fixture();
  f.flush();
  f.calls.length = 0;
  assert.equal(f.click(f.imageLink).defaultPrevented, true);
  assert.equal(f.lightbox.open, true);
  assert.equal(f.lightbox.getAttribute('data-lenis-prevent'), '');
  assert.equal(f.instances[0].isStopped, true);
  f.lightbox.close();
  assert.equal(f.instances[0].isStopped, false);
  assert.equal(f.doc.activeElement, f.imageLink);
});
test('hidden/pagehide cancels frames and restoration resumes; back resets old inertia', async () => {
  const f = await fixture();
  f.doc.hidden = true;
  f.doc.emit('visibilitychange');
  assert.equal(f.pending.size, 0);
  assert.equal(f.instances[0].isStopped, true);
  f.win.emit('scroll');
  assert.equal(f.pending.size, 0);
  f.doc.hidden = false;
  f.doc.emit('visibilitychange');
  assert.equal(f.instances[0].isStopped, false);
  assert.equal(f.pending.size, 1);
  f.win.emit('pagehide');
  assert.equal(f.pending.size, 0);
  f.win.emit('pageshow');
  assert.equal(f.pending.size, 1);
  f.win.emit('popstate');
  assert.ok(f.calls.some((c) => c[0] === 'reset'));
});
test('modified links and missing targets never cancel native navigation or add history', async () => {
  const f = await fixture();
  f.flush();
  f.calls.length = 0;
  assert.equal(f.click(f.anchor, { ctrlKey: true }).defaultPrevented, false);
  f.anchor.attrs.href = '#missing';
  assert.equal(f.click().defaultPrevented, false);
  assert.equal(f.calls.filter((c) => ['history', 'scrollTo'].includes(c[0])).length, 0);
});
