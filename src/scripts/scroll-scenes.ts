import 'lenis/dist/lenis.css';
import { clamp, pinProgress, pinScroll, sameDocumentAnchor, createMotionClock } from './motion';

export function installMotion({
  reducedMotion,
  desktop,
  menu,
  toggle,
  nav,
  lightbox,
  closeMenu,
}: {
  reducedMotion: MediaQueryList;
  desktop: MediaQueryList;
  menu: HTMLElement | null;
  toggle: HTMLButtonElement | null;
  nav: HTMLElement | null;
  lightbox: HTMLDialogElement | null;
  closeMenu(restore?: boolean): void;
}) {
  const heroTrack = document.querySelector<HTMLElement>('[data-hero-track]');
  const heroSticky = heroTrack?.querySelector<HTMLElement>('.hero-sticky');
  const story = document.querySelector<HTMLElement>('[data-story-scroll]');
  const rail = document.querySelector<HTMLElement>('[data-story-rail]');
  const progressBar = document.querySelector<HTMLElement>('[data-story-progress]');
  const themeSections = Array.from(document.querySelectorAll<HTMLElement>('[data-theme]'));
  const menuLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-menu-link]'));
  const storyPin = rail?.parentElement;
  const intro = document.querySelector<HTMLElement>('.story-intro');
  const finePointer = window.matchMedia('(pointer: fine)');
  let lenis: import('lenis').default | null = null;
  let LenisClass: typeof import('lenis').default | undefined;
  let geometryDirty = true;
  type Bounds = { top: number; height: number; left: number; width: number };
  type PinBounds = Bounds & { pinHeight: number };
  let heroBounds: PinBounds | undefined,
    storyBounds: PinBounds | undefined,
    introBounds: Bounds | undefined;
  let viewportHeight = 0,
    railDistance = 0,
    navX = 0,
    navY = 0;
  let themes: { bounds: Bounds; contrast: string; hero: boolean }[] = [];
  let locations: { link: HTMLAnchorElement; top: number }[] = [];
  const styles = new WeakMap<HTMLElement, Map<string, string>>();
  function writeStyle(element: HTMLElement | undefined | null, name: string, value: string) {
    if (!element) return;
    let previous = styles.get(element);
    if (!previous) {
      previous = new Map();
      styles.set(element, previous);
    }
    if (previous.get(name) === value) return;
    if (value) element.style.setProperty(name, value);
    else element.style.removeProperty(name);
    previous.set(name, value);
  }
  function measure(scroll: number) {
    const bounds = (element: HTMLElement): Bounds => {
      const rect = element.getBoundingClientRect();
      return {
        top: rect.top + scroll,
        height: element.offsetHeight,
        left: rect.left,
        width: element.offsetWidth,
      };
    };
    viewportHeight = window.innerHeight;
    heroBounds =
      heroTrack && heroSticky
        ? { ...bounds(heroTrack), pinHeight: heroSticky.offsetHeight }
        : undefined;
    storyBounds =
      story && storyPin ? { ...bounds(story), pinHeight: storyPin.offsetHeight } : undefined;
    introBounds = intro ? bounds(intro) : undefined;
    railDistance = rail && storyPin ? Math.max(0, rail.scrollWidth - storyPin.clientWidth) : 0;
    const probe = (nav?.querySelector<HTMLElement>('.wordmark') || nav)?.getBoundingClientRect();
    navX = probe ? probe.left + probe.width * 0.5 : 24;
    navY = probe ? probe.top + probe.height * 0.5 : 48;
    themes = themeSections.map((section) => ({
      bounds: bounds(section),
      contrast: ['dark', 'black'].includes(section.dataset.theme || '') ? 'light' : 'dark',
      hero: section === heroTrack,
    }));
    locations = menuLinks.flatMap((link) => {
      let section: HTMLElement | null = null;
      try {
        section = document.getElementById(decodeURIComponent(link.hash.slice(1)));
      } catch {}
      return section ? [{ link, top: bounds(section).top }] : [];
    });
    geometryDirty = false;
  }
  function updateScroll(time: number) {
    // Update native scroll once; every scene consumes this same undamped position.
    lenis?.raf(time);
    const scroll = window.scrollY;
    if (geometryDirty) measure(scroll);
    const motion = !reducedMotion.matches;
    const heroProgress = heroBounds
      ? pinProgress(scroll, heroBounds.top, heroBounds.height, heroBounds.pinHeight)
      : 0;
    const heroScale = motion ? 1 - heroProgress * 0.16 : 1;
    const storyProgress = storyBounds
      ? pinProgress(scroll, storyBounds.top, storyBounds.height, storyBounds.pinHeight)
      : 0;
    const introProgress = introBounds
      ? clamp(
          (viewportHeight - introBounds.top + scroll) /
            (viewportHeight + introBounds.height * 0.25),
        )
      : 1;
    let contrast = 'dark';
    for (const theme of themes)
      if (
        theme.bounds.top - scroll <= navY &&
        theme.bounds.top + theme.bounds.height - scroll > navY
      ) {
        contrast = theme.contrast;
        if (theme.hero && heroBounds) {
          const stickyTop =
            heroBounds.top -
            scroll +
            Math.max(
              0,
              Math.min(scroll - heroBounds.top, heroBounds.height - heroBounds.pinHeight),
            );
          const lightTop = stickyTop + (1 - heroScale) * heroBounds.pinHeight * 0.65;
          const lightLeft = heroBounds.left + (1 - heroScale) * heroBounds.width * 0.5;
          contrast =
            navX >= lightLeft &&
            navX <= lightLeft + heroBounds.width * heroScale &&
            navY >= lightTop &&
            navY <= lightTop + heroBounds.pinHeight * heroScale
              ? 'dark'
              : 'light';
        }
      }
    let current: HTMLAnchorElement | undefined;
    for (const location of locations)
      if (location.top - scroll < viewportHeight * 0.5) current = location.link;
    // Read phase is complete. Apply only changed visual values and attributes.
    writeStyle(heroSticky, '--hero-progress', motion ? heroProgress.toFixed(5) : '0');
    writeStyle(heroSticky, '--hero-scale', heroScale.toFixed(5));
    writeStyle(intro, '--intro-progress', motion ? introProgress.toFixed(5) : '1');
    writeStyle(
      rail,
      'transform',
      desktop.matches && motion
        ? `translate3d(${(-railDistance * storyProgress).toFixed(3)}px,0,0)`
        : '',
    );
    writeStyle(
      progressBar,
      'transform',
      desktop.matches && motion ? `scaleX(${storyProgress.toFixed(5)})` : '',
    );
    if (nav && nav.dataset.contrast !== contrast) nav.dataset.contrast = contrast;
    for (const link of menuLinks) {
      if (link === current) {
        if (link.getAttribute('aria-current') !== 'location')
          link.setAttribute('aria-current', 'location');
      } else if (link.hasAttribute('aria-current')) link.removeAttribute('aria-current');
    }
  }
  const clock = createMotionClock({
    request: (callback) => requestAnimationFrame(callback),
    cancel: (id) => cancelAnimationFrame(id),
    hidden: () => document.hidden,
    tick: updateScroll,
    active: () => lenis?.isScrolling === 'smooth',
  });
  const requestScroll = clock.request;
  function invalidateGeometry() {
    geometryDirty = true;
    requestScroll();
  }
  const overlayOpen = () =>
    document.body.classList.contains('menu-open') ||
    document.body.classList.contains('lightbox-open');
  const syncMotionLock = () => {
    if (!lenis) return;
    if (document.hidden || overlayOpen()) lenis.stop();
    else lenis.start();
    requestScroll();
  };
  function configureMotion() {
    const enabled = desktop.matches && finePointer.matches && !reducedMotion.matches;
    if (!enabled && lenis) {
      clock.pause();
      lenis.destroy();
      lenis = null;
    }
    if (enabled && !lenis && LenisClass) {
      try {
        lenis = new LenisClass({
          lerp: 0.1,
          smoothWheel: true,
          syncTouch: false,
          autoRaf: false,
          autoResize: true,
          anchors: false,
        });
        lenis.on('virtual-scroll', requestScroll);
        lenis.on('scroll', requestScroll);
      } catch {
        lenis = null;
      }
    }
    document.documentElement.classList.toggle('has-motion', !reducedMotion.matches);
    syncMotionLock();
    invalidateGeometry();
  }
  menu?.setAttribute('data-lenis-prevent', '');
  lightbox?.setAttribute('data-lenis-prevent', '');
  rail?.addEventListener('focusin', (event) => {
    if (
      !desktop.matches ||
      reducedMotion.matches ||
      !story ||
      !(event.target instanceof HTMLElement)
    )
      return;
    const panel = event.target.closest<HTMLElement>('.story-panel');
    if (!panel) return;
    if (geometryDirty) measure(window.scrollY);
    if (!storyBounds) return;
    const top = pinScroll(
      storyBounds.top,
      storyBounds.height,
      storyBounds.pinHeight,
      panel.offsetLeft / Math.max(1, railDistance),
    );
    if (storyPin) storyPin.scrollLeft = 0;
    if (lenis) {
      lenis.scrollTo(top);
      requestScroll();
    } else window.scrollTo({ top, behavior: 'smooth' });
  });
  document.addEventListener('click', (event) => {
    if (!lenis || lenis.isStopped || !(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    const anchor = sameDocumentAnchor(link, event, window.location.href);
    if (!anchor) return;
    const target = document.getElementById(anchor.id);
    if (!target) return;
    const rootStyle = getComputedStyle(document.documentElement),
      targetStyle = getComputedStyle(target);
    const offset =
      (parseFloat(rootStyle.scrollPaddingTop) || 0) +
      (parseFloat(targetStyle.scrollMarginTop) || 0);
    const top = window.scrollY + target.getBoundingClientRect().top - offset;
    event.preventDefault();
    if (window.location.hash !== anchor.hash) history.pushState(history.state, '', anchor.hash);
    if (!target.hasAttribute('tabindex')) {
      target.setAttribute('tabindex', '-1');
      target.addEventListener(
        'blur',
        () => {
          if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex');
        },
        { once: true },
      );
    }
    target.focus({ preventScroll: true });
    lenis.scrollTo(top);
    requestScroll();
  });
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', invalidateGeometry, { passive: true });
  reducedMotion.addEventListener('change', configureMotion);
  desktop.addEventListener('change', configureMotion);
  finePointer.addEventListener('change', configureMotion);
  window.addEventListener('popstate', () => {
    if (toggle?.getAttribute('aria-expanded') === 'true') closeMenu();
    lenis?.reset();
    invalidateGeometry();
  });
  window.addEventListener('hashchange', () => {
    lenis?.reset();
    invalidateGeometry();
  });
  document.addEventListener('visibilitychange', () => {
    syncMotionLock();
    if (document.hidden) clock.pause();
    else invalidateGeometry();
  });
  window.addEventListener('pagehide', () => {
    lenis?.stop();
    clock.pause();
  });
  window.addEventListener('pageshow', () => {
    syncMotionLock();
    invalidateGeometry();
  });
  document.addEventListener('load', invalidateGeometry, true);
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(invalidateGeometry);
    [document.body, heroTrack, heroSticky, story, storyPin, intro, nav, ...themeSections].forEach(
      (element) => {
        if (element) observer.observe(element);
      },
    );
  }
  document.fonts?.ready.then(invalidateGeometry);
  document.fonts?.addEventListener('loadingdone', invalidateGeometry);
  document.documentElement.classList.add('is-enhanced');
  configureMotion();
  // Keep native scrolling if this optional layer cannot load.
  import('lenis')
    .then((module) => {
      LenisClass = module.default;
      configureMotion();
    })
    .catch(() => {});
  function scrollGalleryIntoView(target: HTMLElement) {
    const nativeNearest = () =>
      target.scrollIntoView({
        behavior: reducedMotion.matches ? 'instant' : 'smooth',
        block: 'nearest',
        inline: 'nearest',
      });
    if (!lenis || lenis.isStopped) {
      nativeNearest();
      return;
    }
    const rect = target.getBoundingClientRect();
    // This vertical Lenis instance cannot own horizontal nearest scrolling.
    // Cancel its former target before retaining that native behavior if needed.
    if (rect.left < 0 || rect.right > window.innerWidth) {
      lenis.reset();
      nativeNearest();
      return;
    }
    const rootStyle = getComputedStyle(document.documentElement),
      targetStyle = getComputedStyle(target);
    const viewStart = parseFloat(rootStyle.scrollPaddingTop) || 0;
    const viewEnd = window.innerHeight - (parseFloat(rootStyle.scrollPaddingBottom) || 0);
    const start = rect.top - (parseFloat(targetStyle.scrollMarginTop) || 0),
      end = rect.bottom + (parseFloat(targetStyle.scrollMarginBottom) || 0);
    const oversized = end - start > viewEnd - viewStart;
    let delta = 0;
    // Native block:nearest leaves an oversized card spanning both edges in place.
    if (!(start < viewStart && end > viewEnd)) {
      if (start < viewStart) delta = oversized ? end - viewEnd : start - viewStart;
      else if (end > viewEnd) delta = oversized ? start - viewStart : end - viewEnd;
    }
    lenis.scrollTo(window.scrollY + delta);
    requestScroll();
  }
  return { syncMotionLock, scrollGalleryIntoView };
}
