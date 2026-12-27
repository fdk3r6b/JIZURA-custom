(() => {
  const list = $('lineList');
  if (!list) return;

  list.addEventListener('click', e => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const row = target.closest('.ln');
    if (!row || target.closest('.txt, button, input, select, textarea, a, [contenteditable]')) return;
    const text = row.querySelector('.txt');
    if (!text) return;

    // Run the same handlers as a text click without reopening mobile row tools.
    text.dispatchEvent(new MouseEvent('click', {
      bubbles: false, cancelable: true, view: window,
      ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey
    }));
  });
})();
