(() => {
  const track = $('timeline');
  let drag;
  function paint(e) {
    const d = drag, r = track.getBoundingClientRect();
    const x = J.clamp(e.clientX, r.left, r.right);
    const y = J.clamp(e.clientY, r.top, r.bottom);
    const width = Math.abs(x-d.x);
    if (!d.box && width < 4) return;
    if (!d.box) {
      d.box = document.createElement('div');
      d.box.id = 'trackMarquee';
      document.body.appendChild(d.box);
      track.style.cursor = 'crosshair';
    }
    const height = Math.max(6, Math.abs(y-d.y));
    Object.assign(d.box.style, {left:Math.min(d.x,x)+'px', top:Math.min(d.y,y)+'px',
      width:width+'px', height:height+'px'});
    const t = tlTime(e), lo = Math.min(d.time,t), hi = Math.max(d.time,t);
    const items=lyricItems(), keys=d.additive?lyricSelectionKeys(d.original,items):new Set();
    const hits=items.filter(({cut})=>cut.start<hi && cut.end>lo);
    for(const item of hits) keys.add(item.key);
    const last=t>=d.time?hits[hits.length-1]:hits[0];
    d.anchor=last?.cut.line??-1;
    S.selLines=lyricSelection(keys,last?.key);
    window.__jzTitleBoxSelect?.(lo,hi,d.additive,d.titleOriginal);
    window.__jzInterludeBoxSelect?.(lo,hi,d.additive,d.interludeOriginal);
    drawTimeline();
  }
  TL.boxSelect = {
    start(click,e) {
      drag = {...click, id:e.pointerId, original:S.selLines, time:tlTime(e),
        titleOriginal:!!window.__jzTitleIsSelected?.(),interludeOriginal:window.__jzInterludeSelection?.()};
    },
    move(e) {
      if (!drag || e.pointerId !== drag.id) return false;
      if (!drag.cancelled) paint(e);
      return true;
    },
    finish(e) {
      if (!drag || e.pointerId !== drag.id) return false;
      const d = drag;
      if (e.type === 'pointerup' && !d.cancelled) paint(e);
      drag = null;
      d.box?.remove();
      track.style.cursor = 'pointer';
      if (e.type !== 'pointerup' || d.cancelled) {
        S.selLines = d.original; window.__jzSetTitleSelected?.(d.titleOriginal);
        window.__jzRestoreInterludeSelection?.(d.interludeOriginal);
        syncSelection(); drawTimeline(); return true;
      }
      if (!d.box) {
        if (!d.additive && !d.range) timelineSeek(e);
        return false; // Let the existing single/Shift/Ctrl handler decide.
      }
      S.lastSelLine = d.anchor;
      syncSelection(); drawTimeline();
      return true;
    }
  };
  document.addEventListener('keydown', e => {
    if (drag && e.key === 'Escape') {
      e.preventDefault(); e.stopPropagation();
      drag.cancelled = true; drag.box?.remove(); S.selLines = drag.original;
      window.__jzSetTitleSelected?.(drag.titleOriginal);
      window.__jzRestoreInterludeSelection?.(drag.interludeOriginal);
      track.style.cursor = 'pointer'; drawTimeline();
    }
  }, true);
  track.addEventListener('lostpointercapture', e => TL.boxSelect.finish(e));
})();
