// Installed inside the subtitle editor by hooks.json.
(() => {
  const timeline = $('timeline');
  timeline.tabIndex = 0;
  timeline.addEventListener('pointerdown', e => {
    if (e.button === 0) timeline.focus({preventScroll:true});
  }, true);

  function selectAllLyrics() {
    if (S.tap || S.exporting || !S.plan) return;
    const items = lyricItems();
    S.selLines = lyricSelection(new Set(items.map(item => item.key)), items[0]?.key);
    window.__jzClearInterlude?.();
    window.__jzSetTitleSelected?.(true);
    S.lastSelLine = items[0]?.cut.line ?? -1;
    syncSelection();
    drawTimeline();
  }
  $('tlAll').onclick = selectAllLyrics;
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey ||
        !(e.key?.toLowerCase() === 'a' || e.code === 'KeyA') ||
        e.isComposing || e.defaultPrevented || S.tap || S.exporting ||
        document.querySelector('dialog[open]')) return;
    const target = e.target;
    if (target?.isContentEditable ||
        (target?.matches?.('textarea, select, input') &&
         !['range','checkbox','button'].includes(target.type))) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if ($('ctPageStudio') && !$('ctPageStudio').hidden) {
      $('cameraTrackCanvas').dispatchEvent(new Event('jizura-select-all'));
    } else {
      selectAllLyrics();
    }
  }, true);
})();
