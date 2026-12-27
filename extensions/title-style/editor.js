(() => {
  const TITLE_K = -900002, track = $('timeline'), picker = $('cutPick');
  const groups = ['enter','hold','exit','bg','decor','cam'];
  const labels = ({
    'zh-Hant':['標題片段','隨機標題樣式','重設標題樣式','請先解鎖標題'],
    'zh-Hans':['标题片段','随机标题样式','重置标题样式','请先解锁标题'],
    ja:['タイトル区間','タイトルをランダム化','タイトルをリセット','タイトルのロックを解除してください'],
    ko:['제목 구간','제목 무작위화','제목 초기화','제목 잠금을 해제하세요'],
    'id-ID':['Segmen judul','Acak gaya judul','Atur ulang judul','Buka kunci judul dahulu'],
    vi:['Đoạn tiêu đề','Ngẫu nhiên kiểu tiêu đề','Đặt lại tiêu đề','Hãy mở khóa tiêu đề']
  })[document.documentElement.lang] || ['Title clip','Randomize title style','Reset title style','Unlock the title first'];
  let selected = false;
  const titleCut = () => S.plan?.cuts.find(c=>c.line===-1 && c.layout==='title') || null;
  const titleStyle = () => S.project.overrides?.title?.style || {};
  const isTitle = c => c && c.line===-1 && c.layout==='title';
  const cutHandleCore=tlCutHandleAt;
  tlCutHandleAt=e=>isTitle(J.cutAt(S.plan,tlTime(e))) ? null : cutHandleCore(e);
  function decorate(rng,key) {
    return {id:key,seed:rng.int(1,1e9),n:rng.int(1,3)+(key==='shapes'?3:key==='sparks'?4:0),
      right:rng.chance(.5),low:rng.chance(.5),accent:rng.chance(.4),corner:rng.chance(.5),
      big:rng.chance(.4),mode:rng.pick(['count','index']),from:rng.int(0,20),to:rng.int(30,999),v:rng.int(0,5),r:rng()};
  }
  const planCore=J.plan;
  J.plan=function(project,audio) {
    const plan=planCore(project,audio), cut=plan.cuts.find(isTitle), style=project.overrides?.title?.style;
    if (!cut || !style) return plan;
    for (const g of ['enter','hold','exit']) if (style[g] && J.registry(g)[style[g]]) cut[g]=style[g];
    if (style.bg && J.BG[style.bg]) {
      cut.bg=style.bg;
      cut.bgP=J.BG[cut.bg].plan ? J.BG[cut.bg].plan(J.rng(J.h(cut.seed,481)),plan.style) : {};
    }
    if (style.cam && J.CAMERA[style.cam]) {
      cut.cam=style.cam;
      cut.camP=J.CAMERA[cut.cam].plan ? J.CAMERA[cut.cam].plan(J.rng(J.h(cut.seed,482)),plan.style) : {};
    }
    if (style.decor) cut.decor=style.decor==='none' ? [] :
      J.DECOR[style.decor] ? [decorate(J.rng(J.h(cut.seed,483)),style.decor)] : cut.decor;
    return plan;
  };
  function saveStyle(style) {
    setOv('title',{style:Object.keys(style).length?style:undefined});
    replan(); commit(); flushSave();
  }
  function mark() {
    if (S.titleEl) {
      S.titleEl.classList.toggle('selected-line',selected);
      S.titleEl.setAttribute('aria-selected',String(selected));
    }
    if (selected) {
      $('tlSelectionCount').textContent=labels[0];
      $('tlSelectionCount').hidden=false; $('tlClear').hidden=false;
    }
  }
  function selectTitle() {
    const cut=titleCut(); if (!cut || S.tap || S.exporting) return;
    if (cutPick.g && cutPick.k!==TITLE_K) closeCutPick();
    window.__jzClearInterlude?.();
    selected=true; S.selLines=new Set(); S.lastSelLine=-1;
    seek(cut.start+.001); syncSelection(); lastCutIdx=-2; updateCutInfo(); drawTimeline();
  }
  const syncCore=syncSelection;
  syncSelection=function(...args) {
    if (S.selLines.size) selected=false;
    const result=syncCore(...args); mark(); return result;
  };
  const renderLinesCore=renderLines;
  function bindTitleRow() {
    if (!S.titleEl) return;
    S.titleEl.querySelector('.txt')?.addEventListener('click',selectTitle);
    mark();
  }
  renderLines=function(...args) {
    const result=renderLinesCore(...args); bindTitleRow(); return result;
  };
  bindTitleRow();
  $('lineList').addEventListener('click',e=>{
    if (!selected || e.target.closest('.is-title')) return;
    selected=false;
    if (cutPick.k===TITLE_K) closeCutPick();
    syncSelection(); lastCutIdx=-2; updateCutInfo(); drawTimeline();
  });
  const selectCore=window.__jzSelectInterlude;
  window.__jzSelectInterlude=function(hit,e) {
    const cut=J.cutAt(S.plan,tlTime(e));
    if (isTitle(cut)) {
      selectCore?.(hit,e); selectTitle(); return true;
    }
    if (selected) { selected=false; if (cutPick.k===TITLE_K) closeCutPick(); mark(); }
    return selectCore ? selectCore(hit,e) : false;
  };
  const editCore=editCut;
  editCut=function() { return selected && !S.selLines.size && titleCut() || editCore(); };
  const slotCore=cutTechSlot;
  cutTechSlot=function(line,k) { return k===TITLE_K ? titleStyle() : slotCore(line,k); };
  const mixedCore=mixedGroup;
  mixedGroup=function(g) { return cutPick.k===TITLE_K ? false : mixedCore(g); };
  const applyCore=applyTechnique;
  applyTechnique=function(line,k,g,key) {
    if (k!==TITLE_K) return applyCore(line,k,g,key);
    if (S.tap || S.exporting || S.project.overrides?.title?.lock || !titleCut()) return toast(labels[3]);
    const style={...titleStyle()};
    if (!key || key==='auto') delete style[g]; else style[g]=key;
    remember(); saveStyle(style);
  };
  function randomTitle() {
    if (S.tap || S.exporting || S.project.overrides?.title?.lock) return toast(labels[3]);
    const cut=titleCut(); if (!cut) return;
    const style={};
    for (const g of groups) {
      const key=pickEnabledTech(g,{avoid:cutGroupVal(cut,g),allowNone:g==='decor'||g==='bg'});
      if (key) style[g]=key;
    }
    remember(); saveStyle(style);
  }
  rerollTitle=randomTitle;
  function open(g) {
    if (S.project.overrides?.title?.lock) return toast(labels[3]);
    if (cutPick.g===g && cutPick.k===TITLE_K && !picker.hidden) { closeCutPick(); lastCutIdx=-2; updateCutInfo(); return; }
    cutPick.g=g; cutPick.line=-1; cutPick.k=TITLE_K; cutPick.tag=null;
    picker.classList.remove('pro-only'); picker.hidden=false; fillCutPick(true);
    renderTitle(titleCut());
  }
  function renderTitle(cut) {
    if (!cut) return;
    lastEditorCut=selectedCuts;
    const el=$('cutInfo'), locked=!!S.project.overrides?.title?.lock;
    const badge=document.createElement('span'); badge.className='chip mono'; badge.textContent=labels[0];
    el.replaceChildren(badge);
    for (const g of groups) {
      const b=document.createElement('button'); b.type='button'; b.className='chip title-style-chip';
      b.dataset.g=g; b.disabled=locked;
      b.setAttribute('aria-pressed',String(cutPick.k===TITLE_K && cutPick.g===g));
      const name=document.createElement('b'); name.textContent=groupLabel(g);
      b.append(name,groupName(g,cutGroupVal(cut,g))); b.onclick=()=>open(g); el.append(b);
    }
    for (const [label,fn] of [[labels[1],randomTitle],[labels[2],()=>{
      if (locked) return toast(labels[3]);
      remember(); setOv('title',{style:undefined,keptCut:undefined,lockedCut:undefined,reroll:undefined});
      replan(); commit(); flushSave(); closeCutPick();
    }]]) {
      const b=document.createElement('button'); b.type='button'; b.className='ghost small';
      b.textContent=label; b.disabled=locked; b.onclick=fn; el.append(b);
    }
  }
  const renderCore=renderCutEditor;
  renderCutEditor=function(cut) {
    if (isTitle(cut)) {
      if (cutPick.g && cutPick.k!==TITLE_K) closeCutPick();
      renderTitle(cut);
      if (cutPick.k===TITLE_K && cutPick.g && !picker.hidden) fillCutPick();
      return;
    }
    if (cutPick.k===TITLE_K) closeCutPick();
    return renderCore(cut);
  };
  const drawCore=drawTimeline;
  drawTimeline=function(...args) {
    const result=drawCore(...args), cut=titleCut();
    if (selected && cut) {
      const c=track, ctx=c.getContext('2d'), {vd,off}=tlView(), dpr=Math.min(2,devicePixelRatio||1);
      const a=(cut.start-off)/vd*c.width, b=(cut.end-off)/vd*c.width, top=c.height*.3, bot=c.height-8*dpr;
      ctx.save(); ctx.fillStyle='rgba(245,165,12,.22)'; ctx.fillRect(a,top,b-a,bot-top);
      ctx.strokeStyle='#f5a50c'; ctx.lineWidth=2*dpr;
      ctx.strokeRect(a+dpr,top+dpr,Math.max(1,b-a-2*dpr),bot-top-2*dpr); ctx.restore();
    }
    return result;
  };
  $('tlClear').addEventListener('click',()=>{
    if (selected) { selected=false; if (cutPick.k===TITLE_K) closeCutPick(); }
  },true);
  window.addEventListener('jizura-project-restored',()=>{
    selected=false; if (cutPick.k===TITLE_K) closeCutPick(); mark(); drawTimeline();
  });
})();
