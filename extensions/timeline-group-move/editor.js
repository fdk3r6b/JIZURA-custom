(() => {
  const track = $('timeline');
  const labels = ({
    'zh-Hant':['刪除空檔，延伸前段','已延伸前段','請先解鎖片段'],
    'zh-Hans':['删除空档，延伸前段','已延伸前段','请先解锁片段'],
    ja:['空白を削除して前の区間を延長','前の区間を延長しました','区間のロックを解除してください'],
    ko:['빈 구간 삭제 및 이전 구간 연장','이전 구간을 연장했습니다','먼저 구간 잠금을 해제하세요'],
    'id-ID':['Hapus celah dan perpanjang segmen sebelumnya','Segmen sebelumnya diperpanjang','Buka kunci segmen dahulu'],
    vi:['Xóa khoảng trống và kéo dài đoạn trước','Đã kéo dài đoạn trước','Hãy mở khóa đoạn trước'],
    en:['Remove gap and extend previous clip','Previous clip extended','Unlock the clips first']
  })[document.documentElement.lang] || ['Remove gap and extend previous clip','Previous clip extended','Unlock the clips first'];
  const menu = document.createElement('div'), action = document.createElement('button');
  menu.id = 'timelineGapMenu'; menu.hidden = true; menu.setAttribute('role','menu');
  action.type = 'button'; action.setAttribute('role','menuitem'); action.textContent = labels[0];
  menu.append(action); document.body.append(menu);
  let gap = null, gapClick = null, drag = null;
  const enabled = () => !S.tap && !S.exporting && S.plan && !$('ctPageLyrics')?.hidden;
  const body = e => {
    const r = track.getBoundingClientRect(), y = e.clientY - r.top;
    return y >= r.height * .35 && y < r.height - 15;
  };
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const hit = e => {
    const t = tlTime(e);
    return lyricItems().find(({cut}) => cut.start <= t && t < cut.end);
  };
  function gapAt(t) {
    if (window.__jzTimelineGaps)
      return window.__jzTimelineGaps().find(g=>t>=g.start && t<g.end) || null;
    const lines = S.plan.lines;
    for (let i = 0; i + 1 < lines.length; i++) {
      const a = lines[i], b = lines[i+1];
      if (!a.interlude && !b.interlude && b.start - a.visEnd > .01 &&
          t >= a.visEnd && t < b.start)
        return {line:i, start:a.visEnd, end:b.start, plan:S.plan};
    }
    return null;
  }
  function pinLine(overrides, line, plan) {
    const old = overrides[line] || {};
    if (!old.lock && !Array.isArray(old.keptCuts)) {
      const cuts = J.lineSnapshot(plan,line);
      if (cuts) overrides[line] = {...old, keptCuts:cuts};
    }
  }
  function removeGap(g) {
    if (!enabled() || !g || g.plan !== S.plan) return;
    const P = S.project;
    if (P.overrides?.[g.line]?.lock) return toast(labels[2]);
    remember();
    P.overrides = {...P.overrides};
    pinLine(P.overrides,g.line,g.plan);
    if (g.kind === 'cut') {
      const ov = P.overrides[g.line] || {}, cutGap = {...ov.cutGap};
      delete cutGap[g.k];
      P.overrides[g.line] = {...ov,cutGap};
    } else P.timing = {...P.timing, lineEnds:{...P.timing.lineEnds, [g.line]:g.end}};
    gap = gapClick = null; menu.hidden = true;
    replan(); commit(); flushSave(); toast(labels[1]);
  }
  const drawCore = drawTimeline;
  drawTimeline = function(...args) {
    const result = drawCore(...args);
    if (gap && gap.plan === S.plan) {
      const c = track, ctx = c.getContext('2d'), {vd,off} = tlView();
      const x = t => (t-off)/vd*c.width, a = x(gap.start), b = x(gap.end);
      const scale = c.width / Math.max(1,c.getBoundingClientRect().width);
      ctx.save(); ctx.fillStyle = 'rgba(245,165,12,.22)';
      const dpr=Math.min(2,devicePixelRatio||1), top=c.height*.3, bot=c.height-8*dpr;
      ctx.fillRect(a,top,b-a,bot-top);
      ctx.strokeStyle = '#f5a50c'; ctx.lineWidth = 2*scale;
      ctx.strokeRect(a+scale,top+scale,Math.max(1,b-a-2*scale),Math.max(1,bot-top-2*scale));
      ctx.restore();
    }
    return result;
  };
  document.addEventListener('pointerdown', e => {
    if (!menu.contains(e.target)) menu.hidden = true;
    if (!track.contains(e.target) && gap) { gap = null; drawTimeline(); }
  }, true);
  track.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || !enabled()) return;
    gap = null; gapClick = null;
    if (!body(e)) return;
    const g = gapAt(tlTime(e));
    if (g) gapClick = {g, x:e.clientX, y:e.clientY, id:e.pointerId};
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ||
        tlEndAt(e) >= 0 || tlHandleAt(e) >= 0 || tlCutHandleAt(e)) return;
    const item = hit(e), items = lyricItems(), keys = lyricSelectionKeys(S.selLines,items);
    if (!item || keys.size < 2 || !keys.has(item.key)) return;
    stop(e);
    track.focus({preventScroll:true});
    const P = S.project, plan = S.plan, selected = keys;
    const parts = items.map(({cut,key}) => ({
      key, line:cut.line, start:cut.start, end:cut.end, selected:selected.has(key),
      a:0, b:0
    }));
    for (let i=0; i<parts.length; i++) {
      const p = parts[i], prev = parts[i-1], next = parts[i+1];
      p.a = p.selected || (prev?.selected && Math.abs(prev.end-p.start)<.001) ? 1 : 0;
      p.b = p.selected || (next?.selected && Math.abs(p.end-next.start)<.001) ? 1 : 0;
    }
    let lo = -Infinity, hi = Infinity;
    // Constrain expressions base + slope * delta >= minimum.
    function bound(base,slope,minimum) {
      if (slope > 0) lo = Math.max(lo,(minimum-base)/slope);
      if (slope < 0) hi = Math.min(hi,(minimum-base)/slope);
    }
    const lines = new Map();
    for (let i=0;i<parts.length;i++) {
      const p = parts[i], prev = parts[i-1];
      bound(p.start,p.a,0); bound(-p.end,-p.b,-plan.duration);
      bound(p.end-p.start,p.b-p.a,Math.min(.22,p.end-p.start));
      if (prev) bound(p.start-prev.end,p.a-prev.b,0);
      if (P.overrides?.[p.line]?.lock && (p.a || p.b)) { lo=0; hi=0; }
      if (!lines.has(p.line)) lines.set(p.line,[]);
      lines.get(p.line).push(p);
    }
    for (const [i,ps] of lines) {
      const first=ps[0], last=ps[ps.length-1];
      bound(last.end-first.start,last.b-first.a,Math.min(.35,last.end-first.start));
      // Explicit interludes are fixed boundaries.
      const prev=plan.lines[i-1], next=plan.lines[i+1];
      if (prev?.interlude) bound(first.start-prev.visEnd,first.a,0);
      if (next?.interlude) bound(next.start-last.end,-last.b,0);
    }
    const rect = track.getBoundingClientRect(), view = tlView();
    drag = {id:e.pointerId, x:e.clientX, anchor:item.cut.start, key:item.key,
      plan, P, parts, lines, lo, hi, rect, view, timing:P.timing, overrides:P.overrides,
      starts:J.computeTiming(P,J.parseLyrics(P.lyrics),audioLike()).starts,
      lead:P.typeset ? .2 : 0, delta:0, moved:false, raf:0, pending:null};
    track.setPointerCapture(e.pointerId);
    track.classList.add('group-moving');
  }, true);
  function apply(d, x, free) {
    let delta = (x-d.x) / Math.max(1,d.rect.width) * d.view.vd;
    if (!free) {
      let distance = .12, snap = null;
      for (const beat of d.plan.beats || []) {
        const diff = Math.abs(beat - (d.anchor+delta));
        if (diff < distance) { distance=diff; snap=beat; }
      }
      if (snap != null) delta = snap-d.anchor;
    }
    delta = Math.max(d.lo,Math.min(d.hi,delta));
    if (Math.abs(delta-d.delta)<.000001) return;
    d.delta = delta;
    if (Math.abs(delta)<.000001) {
      d.P.timing = d.timing; d.P.overrides = d.overrides; replan(); return;
    }
    const T = {...d.timing, lineTimes:Object.fromEntries(d.starts.entries()), lineEnds:{...d.timing.lineEnds}};
    const overrides = {...d.overrides};
    for (const [i,ps] of d.lines) {
      if (!ps.some(p=>p.a || p.b)) continue;
      const first=ps[0], last=ps[ps.length-1];
      const start=first.start+first.a*delta, end=last.end+last.b*delta;
      pinLine(overrides,i,d.plan);
      if (first.a) T.lineTimes[i] = start+d.lead;
      if (i === d.plan.lines.length-1) T.lastDur = end-start;
      else T.lineEnds[i] = end;
      const ov = overrides[i] || {}, cutTime = {...ov.cutTime}, cutGap = {...ov.cutGap};
      for (let k=1;k<ps.length;k++) {
        cutTime[k] = ps[k].start+ps[k].a*delta-start;
        cutGap[k] = Math.max(0,ps[k].start+ps[k].a*delta-ps[k-1].end-ps[k-1].b*delta);
      }
      overrides[i] = {...ov,cutTime,cutGap};
    }
    d.P.timing = T; d.P.overrides = overrides;
    replan();
  }
  function runPending(d) {
    if (d.raf) cancelAnimationFrame(d.raf);
    d.raf = 0;
    if (d.pending) { const p=d.pending; d.pending=null; apply(d,p.x,p.free); }
  }
  track.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    stop(e);
    const d = drag;
    if (!d.moved && Math.abs(e.clientX-d.x)<4) return;
    if (!d.moved) {
      if (d.hi-d.lo < .000001) { toast(labels[2]); return; }
      remember(); d.moved = true;
      TL.drag = +d.key.split('.')[0]; TL.resize = {view:d.view};
    }
    d.pending = {x:e.clientX,free:e.shiftKey};
    if (!d.raf) d.raf = requestAnimationFrame(()=>runPending(d));
  }, true);
  function finish(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    stop(e);
    const d = drag;
    if (!cancel && d.moved) {
      d.pending = {x:e.clientX,free:e.shiftKey}; runPending(d);
    } else if (d.raf) cancelAnimationFrame(d.raf);
    drag = null; TL.drag = -1; TL.resize = null;
    track.classList.remove('group-moving');
    if (track.hasPointerCapture(d.id)) track.releasePointerCapture(d.id);
    if (cancel && d.moved) {
      d.P.timing = d.timing; d.P.overrides = d.overrides; replan();
    } else if (d.moved) {
      if (S.t > S.plan.duration) seek(S.plan.duration);
      commit(); flushSave(); renderLines(); drawTimeline();
    } else if (!cancel) {
      timelineSeek(e);
      S.selLines = lyricSelection(new Set([d.key]),d.key);
      S.lastSelLine = +d.key.split('.')[0]; syncSelection(); drawTimeline();
    }
  }
  track.addEventListener('pointerup', e=>finish(e,false), true);
  track.addEventListener('pointercancel', e=>finish(e,true), true);
  track.addEventListener('lostpointercapture', e=>finish(e,true), true);
  track.addEventListener('pointerup', e => {
    const c=gapClick; gapClick=null;
    if (c && c.id === e.pointerId && Math.hypot(e.clientX-c.x,e.clientY-c.y)<4 && c.g.plan===S.plan) {
      if (S.selLines.size) $('tlClear').click();
      gap=c.g; drawTimeline();
    }
  });
  track.addEventListener('pointercancel',()=>{gapClick=null;});
  track.addEventListener('contextmenu', e => {
    if (!enabled()) return;
    const g = gapAt(tlTime(e));
    if (!g) return;
    stop(e); gap=g;
    if (S.selLines.size) $('tlClear').click();
    drawTimeline();
    menu.hidden = false;
    action.disabled = !!S.project.overrides?.[g.line]?.lock;
    menu.style.left = Math.max(8,Math.min(e.clientX,innerWidth-menu.offsetWidth-8))+'px';
    menu.style.top = Math.max(8,Math.min(e.clientY,innerHeight-menu.offsetHeight-8))+'px';
    if (!action.disabled) action.focus({preventScroll:true});
  }, true);
  action.onclick = () => removeGap(gap);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && drag) {
      const d=drag; finish({pointerId:d.id,preventDefault(){},stopImmediatePropagation(){}},true);
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (e.key === 'Escape' && !menu.hidden) { menu.hidden=true; gap=null; drawTimeline(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.key !== 'Delete' || e.ctrlKey || e.metaKey || e.altKey || !enabled() ||
        !gap || gap.plan !== S.plan || e.target?.isContentEditable ||
        e.target?.closest?.('input,textarea,select') || document.querySelector('dialog[open]')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) removeGap(gap);
  }, true);
})();
