const installed = new WeakSet<HTMLElement>();

export function installCopyFields() {
  document.querySelectorAll<HTMLButtonElement>('[data-copy-value]').forEach((field) => {
    if (installed.has(field)) return;
    const hint = field.querySelector<HTMLElement>('[data-copy-hint]');
    if (!hint) return;
    installed.add(field);
    let pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const copy = async () => {
      if (pending) return;
      pending = true;
      clearTimeout(timer);
      field.dataset.copyFeedback = 'true';
      hint.textContent = '复制中…';
      try {
        await navigator.clipboard.writeText(field.dataset.copyValue ?? '');
        hint.textContent = '已复制';
      } catch {
        hint.textContent = '复制失败，请手动复制';
      } finally {
        pending = false;
        timer = setTimeout(() => {
          hint.textContent = '双击复制';
          delete field.dataset.copyFeedback;
        }, 2400);
      }
    };

    field.addEventListener('dblclick', (event) => {
      if (event.button === 0) return copy();
    });
    // Native keyboard activation emits one click with detail 0.
    field.addEventListener('click', (event) => {
      if (event.detail === 0) return copy();
    });
  });
}
