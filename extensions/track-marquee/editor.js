(() => {
  const track = $('timeline');
  let drag;
  function paint(e) {
    const d = drag, r = track.getBoundingClientRect();
    const x = J.clamp(e.clientX, r.left, r.right);
    if (!d.box && Math.abs(x-d.x) < 4) return;
    if (!d.box) {
      d.box = true;
      pause();
      track.style.cursor = 'crosshair';
    }
    d.endTime = tlTime(e);
    d.endY = J.clamp((e.clientY-r.top)/Math.max(1,r.height),0,1);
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
      const r=track.getBoundingClientRect();
      drag = {...click, id:e.pointerId, original:S.selLines, time:tlTime(e),
        startY:J.clamp((e.clientY-r.top)/Math.max(1,r.height),0,1),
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
      drag.cancelled = true; drag.box = false; S.selLines = drag.original;
      window.__jzSetTitleSelected?.(drag.titleOriginal);
      window.__jzRestoreInterludeSelection?.(drag.interludeOriginal);
      track.style.cursor = 'pointer'; drawTimeline();
    }
  }, true);
  // Draw the marquee in the timeline's own coordinates, after other overlays.
  // Recalculate from times on every redraw so zoom and scroll stay aligned.
  const drawCore = drawTimeline;
  drawTimeline = function(...args) {
    const result = drawCore(...args);
    if (!track.width || !track.height) return result;
    const ctx=track.getContext('2d'), {vd,off}=tlView();
    const X=t=>(t-off)/vd*track.width, h=track.height, dpr=Math.min(2,devicePixelRatio||1);
    ctx.save();
    if (drag?.box && !drag.cancelled) {
      const a=X(drag.time), b=X(drag.endTime), y0=drag.startY*h, y1=drag.endY*h;
      const left=Math.min(a,b), top=Math.min(y0,y1), width=Math.abs(b-a), height=Math.max(dpr,Math.abs(y1-y0));
      ctx.fillStyle='rgba(74,211,223,.19)'; ctx.fillRect(left,top,width,height);
      ctx.strokeStyle='#4ad3df'; ctx.lineWidth=dpr;
      ctx.strokeRect(left+dpr/2,top+dpr/2,Math.max(0,width-dpr),Math.max(0,height-dpr));
    }
    // Keep the playhead above gap, selection and title overlays.
    ctx.fillStyle='#f5a50c'; ctx.fillRect(Math.round(X(S.t))-dpr,0,2*dpr,h);
    ctx.restore();
    return result;
  };
  track.addEventListener('lostpointercapture', e => TL.boxSelect.finish(e));
})();
