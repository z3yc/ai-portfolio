const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const desktop=window.matchMedia('(min-width: 992px)');
const menu=document.querySelector<HTMLElement>('[data-menu]');
const toggle=document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const nav=document.querySelector<HTMLElement>('[data-nav]');
const focusable='a[href],button:not([disabled]),[tabindex]';
const backgroundInertStates=new Map<HTMLElement,boolean>();
function isolateMenuBackground(element:HTMLElement) {
  if(element===menu||element===toggle)return;
  const containsMenu=!!menu&&element.contains(menu);
  const containsToggle=!!toggle&&element.contains(toggle);
  if(containsMenu||containsToggle){
    // Keep the menu and its trigger usable, isolating every sibling branch.
    if(element.inert){backgroundInertStates.set(element,true);element.inert=false;}
    Array.from(element.children).forEach(child=>{if(child instanceof HTMLElement)isolateMenuBackground(child);});
  }else{
    backgroundInertStates.set(element,element.inert);
    element.inert=true;
  }
}
function closeMenu(restore=true) {
  if(!menu||!toggle)return;menu.classList.remove('is-open');menu.inert=true;menu.setAttribute('aria-hidden','true');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','打开导航菜单');document.body.classList.remove('menu-open');
  backgroundInertStates.forEach((wasInert,element)=>{element.inert=wasInert;});backgroundInertStates.clear();
  if(restore)toggle.focus({preventScroll:true});
}
function openMenu() {
  if(!menu||!toggle||toggle.getAttribute('aria-expanded')==='true')return;
  isolateMenuBackground(document.body);menu.inert=false;menu.setAttribute('aria-hidden','false');menu.classList.add('is-open');toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','关闭导航菜单');document.body.classList.add('menu-open');menu.querySelector<HTMLElement>(focusable)?.focus();
}
if(menu&&toggle){
  menu.inert=true;menu.setAttribute('aria-hidden','true');toggle.addEventListener('click',()=>toggle.getAttribute('aria-expanded')==='true'?closeMenu():openMenu());
  menu.querySelectorAll<HTMLAnchorElement>('a').forEach(link=>link.addEventListener('click',event=>{
    if(event.defaultPrevented)return;
    const destination=new URL(link.href,window.location.href);
    const current=new URL(window.location.href);
    const sameDocument=destination.origin===current.origin&&destination.pathname===current.pathname&&destination.search===current.search;
    const plainActivation=event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&(!link.target||link.target==='_self')&&!link.hasAttribute('download');
    let target:HTMLElement|null=null;
    if(sameDocument&&destination.hash&&plainActivation){
      try{target=document.getElementById(decodeURIComponent(destination.hash.slice(1)));}catch{target=null;}
    }
    // Keep native navigation/download behavior; only same-page anchors replace focus.
    closeMenu(!target);
    if(target){
      if(!target.hasAttribute('tabindex')){target.setAttribute('tabindex','-1');target.addEventListener('blur',()=>{if(target?.getAttribute('tabindex')==='-1')target.removeAttribute('tabindex');},{once:true});}
      target.focus({preventScroll:true});
    }
  }));
  document.addEventListener('keydown',event=>{
    if(toggle.getAttribute('aria-expanded')!=='true')return;
    if(event.key==='Escape'){event.preventDefault();closeMenu();return;}
    if(event.key==='Tab'){const items=[toggle,...Array.from(menu.querySelectorAll<HTMLElement>(focusable))];const index=items.indexOf(document.activeElement as HTMLElement);if(event.shiftKey&&index<=0){event.preventDefault();items[items.length-1].focus();}else if(!event.shiftKey&&index===items.length-1){event.preventDefault();items[0].focus();}}
  });
}

// Focus navigation keeps both projects visible, with native touch behavior.
const gallery=document.querySelector<HTMLElement>('[data-gallery]');
const galleryItems=Array.from(document.querySelectorAll<HTMLElement>('[data-gallery-item]'));
const galleryStatus=document.querySelector<HTMLElement>('[data-gallery-current]');
let galleryIndex=0;
function updateGallery(index:number,moveFocus=false){galleryIndex=(index+galleryItems.length)%galleryItems.length;galleryItems.forEach((item,i)=>{item.dataset.current=String(i===galleryIndex);});if(galleryStatus)galleryStatus.textContent=`0${galleryIndex+1} / 02 — ${galleryIndex===0?'DKD':'COPILOT-LITE'}`;if(moveFocus){const target=galleryItems[galleryIndex];target.focus({preventScroll:true});target.scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth',block:'nearest',inline:'nearest'});}}
if(galleryItems.length){document.querySelector('[data-gallery-prev]')?.addEventListener('click',()=>updateGallery(galleryIndex-1,true));document.querySelector('[data-gallery-next]')?.addEventListener('click',()=>updateGallery(galleryIndex+1,true));galleryItems.forEach((item,i)=>{item.addEventListener('focusin',()=>updateGallery(i));item.addEventListener('pointerenter',()=>updateGallery(i));});let touchX=0,touchY=0;gallery?.addEventListener('touchstart',event=>{touchX=event.changedTouches[0].clientX;touchY=event.changedTouches[0].clientY;},{passive:true});gallery?.addEventListener('touchend',event=>{const dx=event.changedTouches[0].clientX-touchX,dy=event.changedTouches[0].clientY-touchY;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.5)updateGallery(galleryIndex+(dx<0?1:-1));},{passive:true});}

const lightbox=document.querySelector<HTMLDialogElement>('[data-lightbox]');
const lightboxImage=document.querySelector<HTMLImageElement>('[data-lightbox-image]');
const lightboxCaption=document.querySelector<HTMLElement>('[data-lightbox-caption]');
let lightboxTrigger:HTMLElement|null=null;
if(lightbox&&typeof lightbox.showModal==='function'&&lightboxImage){
  document.querySelectorAll<HTMLAnchorElement>('[data-lightbox-src]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();lightboxTrigger=link;lightboxImage.src=link.dataset.lightboxSrc||link.href;lightboxImage.alt=link.dataset.lightboxAlt||'';if(lightboxCaption)lightboxCaption.textContent=lightboxImage.alt;lightbox.showModal();document.body.classList.add('lightbox-open');}));
  document.querySelector('[data-lightbox-close]')?.addEventListener('click',()=>lightbox.close());lightbox.addEventListener('click',event=>{const rect=lightbox.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)lightbox.close();});lightbox.addEventListener('close',()=>{document.body.classList.remove('lightbox-open');lightboxTrigger?.focus({preventScroll:true});});
}

const heroTrack=document.querySelector<HTMLElement>('[data-hero-track]');
const heroSticky=heroTrack?.querySelector<HTMLElement>('.hero-sticky');
const story=document.querySelector<HTMLElement>('[data-story-scroll]');
const rail=document.querySelector<HTMLElement>('[data-story-rail]');
const progressBar=document.querySelector<HTMLElement>('[data-story-progress]');
const themeSections=Array.from(document.querySelectorAll<HTMLElement>('[data-theme]'));
const menuLinks=Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-menu-link]'));
let frame=0;
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
function updateScroll(){
  frame=0;
  if(heroTrack&&heroSticky){const rect=heroTrack.getBoundingClientRect();const progress=clamp(-rect.top/Math.max(1,rect.height-window.innerHeight));heroSticky.style.setProperty('--hero-progress',String(progress));heroSticky.style.setProperty('--hero-scale',String(reducedMotion.matches?1:1-progress*.16));}
  if(story&&rail){if(desktop.matches&&!reducedMotion.matches){const rect=story.getBoundingClientRect();const progress=clamp(-rect.top/Math.max(1,rect.height-window.innerHeight));const distance=Math.max(0,rail.scrollWidth-window.innerWidth);rail.style.transform=`translate3d(${-distance*progress}px,0,0)`;if(progressBar)progressBar.style.transform=`scaleX(${progress})`;}else{rail.style.removeProperty('transform');}}
  let active:HTMLElement|undefined;for(const section of themeSections){const rect=section.getBoundingClientRect();if(rect.top<=85&&rect.bottom>85)active=section;}if(nav&&active)nav.dataset.contrast=['dark','black'].includes(active.dataset.theme||'')?'light':'dark';
  let current='';for(const link of menuLinks){const section=document.getElementById(link.hash.slice(1));if(section&&section.getBoundingClientRect().top<window.innerHeight*.5)current=link.hash;}menuLinks.forEach(link=>{if(link.hash===current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});
}
const requestScroll=()=>{if(!frame)frame=requestAnimationFrame(updateScroll);};
// Bring keyboard focus into the corresponding horizontal panel using vertical scroll.
rail?.addEventListener('focusin',event=>{
  if(!desktop.matches||reducedMotion.matches||!story||!(event.target instanceof HTMLElement))return;
  const panel=event.target.closest<HTMLElement>('.story-panel');if(!panel)return;
  const distance=Math.max(1,rail.scrollWidth-window.innerWidth);
  const progress=clamp(panel.offsetLeft/distance);
  const top=window.scrollY+story.getBoundingClientRect().top+progress*(story.offsetHeight-window.innerHeight);
  const pin=rail.parentElement;if(pin)pin.scrollLeft=0;
  window.scrollTo({top,behavior:reducedMotion.matches?'instant':'smooth'});
});
window.addEventListener('scroll',requestScroll,{passive:true});window.addEventListener('resize',requestScroll,{passive:true});reducedMotion.addEventListener('change',requestScroll);desktop.addEventListener('change',requestScroll);
window.addEventListener('popstate',()=>{if(toggle?.getAttribute('aria-expanded')==='true')closeMenu();requestScroll();});
document.documentElement.classList.add('is-enhanced');requestScroll();
