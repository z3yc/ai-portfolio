import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pinProgress,
  pinScroll,
  sameDocumentAnchor,
  createMotionClock,
} from '../src/scripts/motion.ts';

test('short viewport pin reaches its endpoint using the 600px sticky height', () => {
  // 1550px track in a 500px viewport: sticky is 600px, releasing after 950px.
  assert.equal(pinProgress(1350, 400, 1550, 600), 1);
  assert.equal(pinProgress(875, 400, 1550, 600), 0.5);
  assert.equal(pinProgress(300, 400, 1550, 600), 0);
  assert.equal(pinProgress(1500, 400, 1550, 600), 1);
});
test('keyboard panel mapping agrees with the short-viewport visual endpoint', () => {
  assert.equal(pinScroll(400, 1550, 600, 1), 1350);
  assert.equal(pinScroll(400, 1550, 600, 0.5), 875);
  assert.equal(pinScroll(400, 500, 600, 1), 400);
});
test('a pin with no scroll runway remains stable instead of snapping in its first pixel', () => {
  assert.equal(pinProgress(401, 400, 670, 670), 0);
  assert.equal(pinProgress(900, 400, 600, 670), 0);
});
const click = {
  button: 0,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  defaultPrevented: false,
};
const link = (href, extra = {}) => ({ href, target: '', hasAttribute: () => false, ...extra });
test('same document anchors decode ids while preserving the encoded history hash', () => {
  assert.deepEqual(sameDocumentAnchor(link('#about%20me'), click, 'https://portfolio.test/'), {
    id: 'about me',
    hash: '#about%20me',
  });
});
test('modified, download, external, malformed and already handled links remain native', () => {
  const current = 'https://portfolio.test/';
  for (const modifier of ['metaKey', 'ctrlKey', 'shiftKey', 'altKey', 'defaultPrevented'])
    assert.equal(sameDocumentAnchor(link('#about'), { ...click, [modifier]: true }, current), null);
  for (const value of [
    link('#about', { target: '_blank' }),
    link('#about', { hasAttribute: () => true }),
    link('https://example.com/#about'),
    link('/elsewhere#about'),
    link('/?other#about'),
    link('mailto:a@example.com'),
    link('#%zz'),
    link('#'),
  ])
    assert.equal(sameDocumentAnchor(value, click, current), null);
  assert.equal(sameDocumentAnchor(link('#about'), { ...click, button: 1 }, current), null);
});
test('one motion clock batches events, advances active inertia, and sleeps when idle or hidden', () => {
  let next = 0,
    hidden = false,
    active = false,
    ticks = 0;
  const pending = new Map();
  const clock = createMotionClock({
    request: (fn) => {
      pending.set(++next, fn);
      return next;
    },
    cancel: (id) => pending.delete(id),
    hidden: () => hidden,
    active: () => active,
    tick: () => ticks++,
  });
  const flush = () => {
    const [[id, fn]] = pending;
    pending.delete(id);
    fn(100);
  };
  clock.request();
  clock.request();
  assert.equal(pending.size, 1);
  flush();
  assert.equal(ticks, 1);
  assert.equal(pending.size, 0);
  active = true;
  clock.request();
  flush();
  assert.equal(pending.size, 1);
  hidden = true;
  clock.pause();
  assert.equal(pending.size, 0);
  clock.request();
  assert.equal(pending.size, 0);
  hidden = false;
  active = false;
  clock.request();
  flush();
  assert.equal(ticks, 3);
  assert.equal(pending.size, 0);
});
test('idle and paused time never enter animation deltas, while active frame time is retained', () => {
  let next = 0,
    active = false;
  const pending = new Map(),
    times = [];
  const clock = createMotionClock({
    request: (fn) => {
      pending.set(++next, fn);
      return next;
    },
    cancel: (id) => pending.delete(id),
    hidden: () => false,
    active: () => active,
    tick: (time) => times.push(time),
  });
  const flush = (time) => {
    const [[id, fn]] = pending;
    pending.delete(id);
    fn(time);
  };
  clock.request();
  flush(100);
  clock.request();
  flush(10100);
  assert.ok(
    Math.abs(times[1] - times[0] - 1000 / 60) < 0.001,
    'A 10-second idle must resume with one nominal frame, not the whole idle gap',
  );
  active = true;
  clock.request();
  flush(20100);
  flush(20125);
  assert.equal(times[3] - times[2], 25, 'Consecutive active frames retain their real elapsed time');
  clock.pause();
  clock.request();
  flush(99125);
  assert.ok(
    Math.abs(times[4] - times[3] - 1000 / 60) < 0.001,
    'Explicit pause also excludes wall-clock time',
  );
});
