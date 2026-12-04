export const clamp = (value: number) => Math.max(0, Math.min(1, value));

// offsetHeight, rather than the viewport or transformed bounds, is the pin's layout size.
export function pinProgress(scroll: number, top: number, height: number, pinHeight: number) {
  const travel = height - pinHeight;
  return travel > 0 ? clamp((scroll - top) / travel) : 0;
}

export function pinScroll(top: number, height: number, pinHeight: number, progress: number) {
  return top + clamp(progress) * Math.max(0, height - pinHeight);
}

export function sameDocumentAnchor(
  link: { href: string; target: string; hasAttribute(name: string): boolean },
  event: {
    button: number;
    metaKey: boolean;
    ctrlKey: boolean;
    shiftKey: boolean;
    altKey: boolean;
    defaultPrevented: boolean;
  },
  currentHref: string,
) {
  const destination = new URL(link.href, currentHref),
    current = new URL(currentHref);
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    link.hasAttribute('download') ||
    (link.target && link.target !== '_self')
  )
    return null;
  if (
    destination.origin !== current.origin ||
    destination.pathname !== current.pathname ||
    destination.search !== current.search ||
    !destination.hash
  )
    return null;
  try {
    return { id: decodeURIComponent(destination.hash.slice(1)), hash: destination.hash };
  } catch {
    return null;
  }
}

export function createMotionClock(options: {
  request(callback: FrameRequestCallback): number;
  cancel(frame: number): void;
  hidden(): boolean;
  tick(time: number): void;
  active(): boolean;
}) {
  let frame = 0,
    animationTime = 0,
    previousFrame: number | undefined;
  const request = () => {
    if (!frame && !options.hidden()) frame = options.request(tick);
  };
  const tick = (time: number) => {
    frame = 0;
    if (options.hidden()) {
      previousFrame = undefined;
      return;
    }
    // Lenis accepts an external millisecond clock. Exclude time spent asleep;
    // resuming with one frame mirrors its own auto-RAF restart semantics.
    animationTime += previousFrame === undefined ? 1000 / 60 : Math.max(0, time - previousFrame);
    previousFrame = time;
    options.tick(animationTime);
    if (options.active()) request();
    if (!frame) previousFrame = undefined;
  };
  const pause = () => {
    if (frame) options.cancel(frame);
    frame = 0;
    previousFrame = undefined;
  };
  return { request, pause };
}
