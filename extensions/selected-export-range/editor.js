(() => {
  const originalRange = exportRange;
  exportRange = function() {
    const r = S.project?.exportRange, normal = originalRange();
    if (Number.isFinite(r?.t0) && Number.isFinite(r?.t1) && r.t1 > r.t0)
      return {t0:Math.max(0,r.t0), t1:Math.min(S.plan.duration,r.t1)};
    return normal;
  };
  function selectedSpan() {
    if (!S.plan) return null;
    const title=!!window.__jzTitleIsSelected?.();
    const items = S.selLines.cutKeys
      ? selectedCuts.map(t => ({line:t.line,start:t.cut.start,end:t.cut.end}))
      : [...S.selLines].map(i => {
          const l = S.plan.lines[i];
          return l && {line:i,start:l.start,end:l.visEnd};
        }).filter(Boolean);
    for (const cut of window.__jzSelectedInterludeCuts?.() || [])
      items.push({line:cut.line,start:cut.start,end:cut.end});
    if (title) {
      const cut=S.plan.cuts.find(c=>c.line===-1 && c.layout==='title');
      if (cut) items.push({line:-1,start:cut.start,end:cut.end});
    }
    const valid = items.filter(t => Number.isFinite(t.start) && Number.isFinite(t.end) && t.end > t.start);
    if (!valid.length) return null;
    return {
      count:valid.length,
      keys:valid.map(t=>t.line+':'+t.start+':'+t.end).sort().join(','),
      range:{from:Math.max(0,Math.min(...valid.map(t=>t.line))),to:Math.max(0,...valid.map(t=>t.line)),
        ...(title?{title:true,titleOnly:valid.every(t=>t.line===-1)}:{}),
        t0:Math.min(...valid.map(t=>t.start)),t1:Math.max(...valid.map(t=>t.end))}
    };
  }
  let lastSelection = '', automaticRange = null;
  function updateRangeDisplay() {
    syncRangeUI();
    const r = exportRangeLines();
    S.lineEls.forEach((el,i) => {
      const inside = !!r && !S.project.exportRange?.titleOnly && i >= r.from && i <= r.to;
      el.classList.toggle('in-range',inside);
      el.querySelector('.rng')?.setAttribute('aria-pressed',String(inside));
    });
    S.titleEl?.classList.toggle('in-range',!!S.project.exportRange?.title);
    flushSave();
  }
  function syncSelectedRange() {
    if (!S.plan || !S.project || S.exporting) return;
    const span = selectedSpan(), signature = span ? span.keys + ':' + JSON.stringify(span.range) : '';
    if (S.project.exportRange !== automaticRange) automaticRange = null;
    if (signature === lastSelection) return;
    lastSelection = signature;
    if (span && (span.count >= 2 || span.range.title || automaticRange)) {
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
  const titleLabel=({
    'zh-Hant':'標題','zh-Hans':'标题',ja:'タイトル',ko:'제목','id-ID':'Judul',vi:'Tiêu đề'
  })[document.documentElement.lang] || 'Title';
  const syncRangeCore=syncRangeUI;
  syncRangeUI=function(...args) {
    const result=syncRangeCore(...args), title=S.plan?.cuts.find(c=>c.line===-1 && c.layout==='title');
    const r=S.project.exportRange;
    for (const el of document.querySelectorAll('.rngFrom,.rngTo')) {
      if (title) {
        const option=document.createElement('option'); option.value='-2'; option.textContent=titleLabel;
        el.insertBefore(option,el.options[1] || null);
      }
      if (title && r?.title) {
        if (el.classList.contains('rngFrom') || r.titleOnly) el.value='-2';
        else el.value=String(r.to);
        if (el.classList.contains('rngTo')) el.disabled=false;
      }
    }
    S.titleEl?.classList.toggle('in-range',!!r?.title);
    if (r?.titleOnly) S.lineEls.forEach(el=>{
      el.classList.remove('in-range'); el.querySelector('.rng')?.setAttribute('aria-pressed','false');
    });
    return result;
  };
  const suffixCore=rangeSuffix;
  rangeSuffix=function() {
    const r=S.project.exportRange;
    if (r?.title) return r.titleOnly ? '_Title' : '_Title-L'+String(r.to+1).padStart(2,'0');
    return suffixCore();
  };
  const saveLrcCore=saveLrc;
  saveLrc=function() {
    if (!S.project.exportRange?.titleOnly) return saveLrcCore();
    J.saveFile(baseName()+rangeSuffix()+'.lrc',new Blob([''],{type:'text/plain;charset=utf-8'}));
  };
  document.addEventListener('change',e=>{
    const el=e.target;
    if (!el.matches?.('.rngFrom,.rngTo')) return;
    const r=S.project.exportRange, v=+el.value;
    if (v!==-2 && !r?.title) return;
    const title=S.plan.cuts.find(c=>c.line===-1 && c.layout==='title');
    if (!title) return;
    e.stopImmediatePropagation();
    const from=el.classList.contains('rngFrom'), n=S.plan.lines.length;
    function titleRange(to) {
      const i=Math.min(n-1,to), line=S.plan.lines[i];
      const end=!line ? title.end : i===n-1 ? S.plan.duration :
        Math.min(S.plan.lines[i+1].start,line.visEnd+.35);
      return {from:0,to:Math.max(0,i),title:true,titleOnly:!line,t0:title.start,t1:end};
    }
    if (from) {
      if (v===-2) {
        S.project.exportRange= r && !r.titleOnly && r.to>=0 ? {...titleRange(r.to),titleOnly:false} :
          {from:0,to:0,title:true,titleOnly:true,t0:title.start,t1:title.end};
      } else if (v<0) S.project.exportRange=null;
      else S.project.exportRange={from:v,to:Math.max(v,r?.titleOnly?v:(r?.to??v))};
    } else if (v<0) {
      S.project.exportRange={from:0,to:0,title:true,titleOnly:true,t0:title.start,t1:title.end};
    } else S.project.exportRange=titleRange(v);
    flushSave(); renderLines(); syncRangeUI();
  },true);
  syncRangeUI();
})();
