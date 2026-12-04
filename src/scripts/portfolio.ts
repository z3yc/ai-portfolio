import { installMotion } from './scroll-scenes';

let syncMotionLock = () => {};
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktop = window.matchMedia('(min-width: 992px)');
const menu = document.querySelector<HTMLElement>('[data-menu]');
const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const nav = document.querySelector<HTMLElement>('[data-nav]');
const focusable = 'a[href],button:not([disabled]),[tabindex]';
const backgroundInertStates = new Map<HTMLElement, boolean>();
function isolateMenuBackground(element: HTMLElement) {
  if (element === menu || element === toggle) return;
  const containsMenu = !!menu && element.contains(menu);
  const containsToggle = !!toggle && element.contains(toggle);
  if (containsMenu || containsToggle) {
    // Keep the menu and its trigger usable, isolating every sibling branch.
    if (element.inert) {
      backgroundInertStates.set(element, true);
      element.inert = false;
    }
    Array.from(element.children).forEach((child) => {
      if (child instanceof HTMLElement) isolateMenuBackground(child);
    });
  } else {
    backgroundInertStates.set(element, element.inert);
    element.inert = true;
  }
}
function closeMenu(restore = true) {
  if (!menu || !toggle) return;
  menu.classList.remove('is-open');
  menu.inert = true;
  menu.setAttribute('aria-hidden', 'true');
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', '打开导航菜单');
  document.body.classList.remove('menu-open');
  backgroundInertStates.forEach((wasInert, element) => {
    element.inert = wasInert;
  });
  backgroundInertStates.clear();
  syncMotionLock();
  if (restore) toggle.focus({ preventScroll: true });
}
function openMenu() {
  if (!menu || !toggle || toggle.getAttribute('aria-expanded') === 'true') return;
  isolateMenuBackground(document.body);
  menu.inert = false;
  menu.setAttribute('aria-hidden', 'false');
  menu.classList.add('is-open');
  toggle.setAttribute('aria-expanded', 'true');
  toggle.setAttribute('aria-label', '关闭导航菜单');
  document.body.classList.add('menu-open');
  syncMotionLock();
  menu.querySelector<HTMLElement>(focusable)?.focus();
}
if (menu && toggle) {
  menu.inert = true;
  menu.setAttribute('aria-hidden', 'true');
  toggle.addEventListener('click', () =>
    toggle.getAttribute('aria-expanded') === 'true' ? closeMenu() : openMenu(),
  );
  menu.querySelectorAll<HTMLAnchorElement>('a').forEach((link) =>
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented) return;
      const destination = new URL(link.href, window.location.href);
      const current = new URL(window.location.href);
      const sameDocument =
        destination.origin === current.origin &&
        destination.pathname === current.pathname &&
        destination.search === current.search;
      const plainActivation =
        event.button === 0 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey &&
        (!link.target || link.target === '_self') &&
        !link.hasAttribute('download');
      let target: HTMLElement | null = null;
      if (sameDocument && destination.hash && plainActivation) {
        try {
          target = document.getElementById(decodeURIComponent(destination.hash.slice(1)));
        } catch {
          target = null;
        }
      }
      // Keep native navigation/download behavior; only same-page anchors replace focus.
      closeMenu(!target);
      if (target) {
        if (!target.hasAttribute('tabindex')) {
          target.setAttribute('tabindex', '-1');
          target.addEventListener(
            'blur',
            () => {
              if (target?.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex');
            },
            { once: true },
          );
        }
        target.focus({ preventScroll: true });
      }
    }),
  );
  document.addEventListener('keydown', (event) => {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (event.key === 'Tab') {
      const items = [toggle, ...Array.from(menu.querySelectorAll<HTMLElement>(focusable))];
      const index = items.indexOf(document.activeElement as HTMLElement);
      if (event.shiftKey && index <= 0) {
        event.preventDefault();
        items[items.length - 1].focus();
      } else if (!event.shiftKey && index === items.length - 1) {
        event.preventDefault();
        items[0].focus();
      }
    }
  });
}

// Focus navigation keeps all projects visible, with native touch behavior.
let scrollGalleryIntoView = (target: HTMLElement) =>
  target.scrollIntoView({
    behavior: reducedMotion.matches ? 'instant' : 'smooth',
    block: 'nearest',
    inline: 'nearest',
  });
const gallery = document.querySelector<HTMLElement>('[data-gallery]');
const galleryItems = Array.from(document.querySelectorAll<HTMLElement>('[data-gallery-item]'));
const galleryStatus = document.querySelector<HTMLElement>('[data-gallery-current]');
let galleryIndex = 0;
function updateGallery(index: number, moveFocus = false) {
  if (!galleryItems.length) return;
  galleryIndex = ((index % galleryItems.length) + galleryItems.length) % galleryItems.length;
  galleryItems.forEach((item, i) => {
    item.dataset.current = String(i === galleryIndex);
  });
  const target = galleryItems[galleryIndex];
  if (galleryStatus)
    galleryStatus.textContent =
      String(galleryIndex + 1).padStart(2, '0') +
      ' / ' +
      String(galleryItems.length).padStart(2, '0') +
      ' — ' +
      (target.dataset.galleryLabel ?? '');
  if (moveFocus) {
    target.focus({ preventScroll: true });
    scrollGalleryIntoView(target);
  }
}
if (galleryItems.length) {
  document
    .querySelector('[data-gallery-prev]')
    ?.addEventListener('click', () => updateGallery(galleryIndex - 1, true));
  document
    .querySelector('[data-gallery-next]')
    ?.addEventListener('click', () => updateGallery(galleryIndex + 1, true));
  galleryItems.forEach((item, i) => {
    item.addEventListener('focusin', () => updateGallery(i));
    // Scrolling can move a card under a stationary pointer; only movement selects it.
    item.addEventListener('pointermove', () => {
      if (i !== galleryIndex) updateGallery(i);
    });
  });
  let touchX = 0,
    touchY = 0;
  gallery?.addEventListener(
    'touchstart',
    (event) => {
      touchX = event.changedTouches[0].clientX;
      touchY = event.changedTouches[0].clientY;
    },
    { passive: true },
  );
  gallery?.addEventListener(
    'touchend',
    (event) => {
      const dx = event.changedTouches[0].clientX - touchX,
        dy = event.changedTouches[0].clientY - touchY;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5)
        updateGallery(galleryIndex + (dx < 0 ? 1 : -1));
    },
    { passive: true },
  );
}

const lightbox = document.querySelector<HTMLDialogElement>('[data-lightbox]');
const lightboxImage = document.querySelector<HTMLImageElement>('[data-lightbox-image]');
const lightboxCaption = document.querySelector<HTMLElement>('[data-lightbox-caption]');
let lightboxTrigger: HTMLElement | null = null;
if (lightbox && typeof lightbox.showModal === 'function' && lightboxImage) {
  document.querySelectorAll<HTMLAnchorElement>('[data-lightbox-src]').forEach((link) =>
    link.addEventListener('click', (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.hasAttribute('download') ||
        (link.target && link.target.toLowerCase() !== '_self')
      )
        return;
      event.preventDefault();
      lightboxTrigger = link;
      lightboxImage.src = link.dataset.lightboxSrc || link.href;
      lightboxImage.alt = link.dataset.lightboxAlt || '';
      if (lightboxCaption) lightboxCaption.textContent = lightboxImage.alt;
      lightbox.showModal();
      document.body.classList.add('lightbox-open');
      syncMotionLock();
    }),
  );
  document
    .querySelector('[data-lightbox-close]')
    ?.addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', (event) => {
    const rect = lightbox.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      lightbox.close();
  });
  lightbox.addEventListener('close', () => {
    document.body.classList.remove('lightbox-open');
    syncMotionLock();
    lightboxTrigger?.focus({ preventScroll: true });
  });
}

const motionController = installMotion({
  reducedMotion,
  desktop,
  menu,
  toggle,
  nav,
  lightbox,
  closeMenu,
});
syncMotionLock = motionController.syncMotionLock;
scrollGalleryIntoView = motionController.scrollGalleryIntoView;
