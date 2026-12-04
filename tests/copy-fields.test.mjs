import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import vm from 'node:vm';

const source = stripTypeScriptTypes(
  readFileSync(new URL('../src/scripts/copy-fields.ts', import.meta.url), 'utf8'),
).replace(/^export /gm, '');
function setup(value, clipboard) {
  const handlers = {},
    hint = { textContent: '双击复制' },
    timers = new Map();
  let next = 0;
  const field = {
    dataset: { copyValue: value },
    querySelector: () => hint,
    addEventListener: (type, fn) => {
      (handlers[type] ??= []).push(fn);
    },
  };
  const context = vm.createContext({
    document: { querySelectorAll: () => [field] },
    navigator: { clipboard },
    setTimeout: (fn) => {
      timers.set(++next, fn);
      return next;
    },
    clearTimeout: (id) => timers.delete(id),
  });
  vm.runInContext(source + '\ninstallCopyFields();installCopyFields();', context);
  return {
    field,
    hint,
    emit: async (type, event = {}) => {
      for (const fn of handlers[type] ?? []) await fn({ detail: 1, button: 0, ...event });
    },
    reset: () => {
      for (const fn of timers.values()) fn();
      timers.clear();
    },
  };
}

test('pointer hover and single click do not copy; double click preserves the exact value once', async () => {
  const writes = [];
  const ui = setup('2434519173@qq.com', { writeText: async (value) => writes.push(value) });
  await ui.emit('pointerenter');
  await ui.emit('click');
  assert.deepEqual(writes, []);
  await ui.emit('dblclick');
  assert.deepEqual(writes, ['2434519173@qq.com']);
  assert.equal(ui.hint.textContent, '已复制');
  ui.reset();
  assert.equal(ui.hint.textContent, '双击复制');
});

test('native keyboard activation copies once and waits for clipboard success', async () => {
  const writes = [];
  let finish;
  const ui = setup('+86 00123', {
    writeText: (value) => {
      writes.push(value);
      return new Promise((resolve) => {
        finish = resolve;
      });
    },
  });
  const pending = ui.emit('click', { detail: 0 });
  await Promise.resolve();
  assert.deepEqual(writes, ['+86 00123']);
  assert.notEqual(ui.hint.textContent, '已复制');
  await ui.emit('dblclick');
  assert.equal(writes.length, 1);
  finish();
  await pending;
  assert.equal(ui.hint.textContent, '已复制');
});

test('denied or unavailable clipboard reports failure and resets for another attempt', async () => {
  for (const clipboard of [
    undefined,
    {
      writeText: async () => {
        throw new Error('denied');
      },
    },
  ]) {
    const ui = setup('001234', clipboard);
    await ui.emit('dblclick');
    assert.equal(ui.hint.textContent, '复制失败，请手动复制');
    ui.reset();
    assert.equal(ui.hint.textContent, '双击复制');
  }
});
