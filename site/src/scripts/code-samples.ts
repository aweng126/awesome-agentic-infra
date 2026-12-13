/** Enhance rendered samples without changing Markdown or the text copied. */
export function initCodeSamples(root: HTMLElement) {
  for (const code of root.querySelectorAll<HTMLElement>('.prose pre > code:not(.language-mermaid)')) {
    const pre = code.parentElement!;
    const lang = code.className.match(/language-([\w+-]+)/)?.[1] ?? 'text';
    const label = document.createElement('span');
    label.textContent = lang;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '复制代码';
    button.setAttribute('aria-live', 'polite');
    let timer: number;
    button.addEventListener('click', async () => {
      window.clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(code.textContent ?? '');
        button.textContent = '已复制';
      } catch {
        const selection = window.getSelection();
        selection?.selectAllChildren(code);
        button.textContent = selection ? '已选中，请手动复制' : '请手动复制';
      }
      timer = window.setTimeout(() => { button.textContent = '复制代码'; }, 3000);
    });
    const bar = document.createElement('div');
    bar.className = 'code-tools';
    const wrap = document.createElement('button');
    wrap.type = 'button';
    wrap.textContent = '自动换行';
    wrap.setAttribute('aria-pressed', 'false');
    wrap.addEventListener('click', () => {
      const wrapped = pre.toggleAttribute('data-wrap');
      wrap.setAttribute('aria-pressed', String(wrapped));
      wrap.textContent = wrapped ? '取消换行' : '自动换行';
    });
    bar.append(label, wrap, button);
    pre.before(bar);
    pre.tabIndex = 0;
    pre.setAttribute('aria-label', lang + ' 示例');
  }
}
