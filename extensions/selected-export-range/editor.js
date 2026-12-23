(() => {
  const originalRange = exportRange;
  exportRange = function() {
    const r = S.project?.exportRange, normal = originalRange();
    if (normal && Number.isFinite(r?.t0) && Number.isFinite(r?.t1) && r.t1 > r.t0)
      return {t0:Math.max(0,r.t0), t1:Math.min(S.plan.duration,r.t1)};
    return normal;
  };
  function selectedSpan() {
    if (!S.plan || !S.selLines.size) return null;
    const items = S.selLines.cutKeys
      ? selectedCuts.map(t => ({line:t.line,start:t.cut.start,end:t.cut.end}))
      : [...S.selLines].map(i => {
          const l = S.plan.lines[i];
          return l && {line:i,start:l.start,end:l.visEnd};
        }).filter(Boolean);
    const valid = items.filter(t => Number.isFinite(t.start) && Number.isFinite(t.end) && t.end > t.start);
    if (!valid.length) return null;
    return {
      count:valid.length,
      keys:S.selLines.cutKeys ? [...S.selLines.cutKeys].sort().join(',') : [...S.selLines].sort((a,b)=>a-b).join(','),
      range:{from:Math.min(...valid.map(t=>t.line)),to:Math.max(...valid.map(t=>t.line)),
        t0:Math.min(...valid.map(t=>t.start)),t1:Math.max(...valid.map(t=>t.end))}
    };
  }
  let lastSelection = '', automaticRange = null;
  function updateRangeDisplay() {
    syncRangeUI();
    const r = exportRangeLines();
    S.lineEls.forEach((el,i) => {
      const inside = !!r && i >= r.from && i <= r.to;
      el.classList.toggle('in-range',inside);
      el.querySelector('.rng')?.setAttribute('aria-pressed',String(inside));
    });
    flushSave();
  }
  function syncSelectedRange() {
    if (!S.plan || !S.project || S.exporting) return;
    const span = selectedSpan(), signature = span ? span.keys + ':' + JSON.stringify(span.range) : '';
    if (S.project.exportRange !== automaticRange) automaticRange = null;
    if (signature === lastSelection) return;
    lastSelection = signature;
    if (span && (span.count >= 2 || automaticRange)) {
      automaticRange = span.range;
      S.project.exportRange = automaticRange;
      updateRangeDisplay();
    } else if (!span && automaticRange) {
      S.project.exportRange = null;
      automaticRange = null;
      updateRangeDisplay();
    }
  }
  const oldSync = syncSelection;
  syncSelection = function(...args) {
    const result = oldSync(...args);
    syncSelectedRange();
    return result;
  };
})();
