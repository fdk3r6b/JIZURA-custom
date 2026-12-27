(() => {
  const labels = {
    'zh-Hant':'複製樣式|貼上樣式|已複製樣式|已貼上樣式|已鎖定',
    'zh-Hans':'复制样式|粘贴样式|已复制样式|已粘贴样式|已锁定',
    ja:'スタイルをコピー|スタイルを貼り付け|コピーしました|貼り付けました|ロック中',
    ko:'스타일 복사|스타일 붙여넣기|복사됨|붙여넣음|잠김',
    'id-ID':'Salin gaya|Tempel gaya|Gaya disalin|Gaya ditempel|Terkunci',
    vi:'Sao chép kiểu|Dán kiểu|Đã sao chép|Đã dán|Đã khóa',
    en:'Copy style|Paste style|Style copied|Style pasted|Locked'
  };
  const [copy,paste,copied,pasted,locked] = (labels[document.documentElement.lang] || labels.en).split('|');
  const menu = document.createElement('div');
  menu.id = 'styleMenu'; menu.hidden = true; menu.setAttribute('role','menu');
  menu.innerHTML = '<small></small><button role="menuitem"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H3V3H16V5"/></svg></button><button role="menuitem"><svg viewBox="0 0 24 24"><rect x="8" y="2" width="8" height="5" rx="1"/><path d="M8 5H4V22H20V5H16M8 12H16M8 16H14"/></svg></button>';
  const [copyBtn,pasteBtn] = menu.querySelectorAll('button');
  const count = document.createElement('span');
  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button'; deleteBtn.setAttribute('role','menuitem');
  deleteBtn.textContent = window.__jzDeleteLyricLabel || '';
  menu.appendChild(deleteBtn);
  copyBtn.append(copy); pasteBtn.append(paste,count);
  document.body.appendChild(menu);
  let clipboard = null;
  function close() { menu.hidden = true; copyBtn.onclick = pasteBtn.onclick = deleteBtn.onclick = null; }

  function snapshot(c) {
    const props = {};
    for (const [g] of CHIP_GROUPS) props[g] = cutGroupVal(c,g) || 'none';
    props.fx = c.manualFx || '';
    if (J.applyMotion) props.motion = c.motion || null;
    const events = S.plan.events.filter(a => S.plan.evOwner.get(a) === c)
      .map(a => ({type:a.type, offset:(a.t-c.start)/c.dur, amp:a.amp, dur:a.dur*(a.motionRate || 1)}));
    return JSON.parse(JSON.stringify({props, decor:c.decor || [], events}));
  }
  function apply(line,k,style) {
    for (const [g,v] of Object.entries(style.props)) setCutTech(line,k,g,v,true);
    const slot = S.project.overrides[line].cutTech[k];
    slot.styleDecor = style.decor;
    if (!style.props.fx) slot.styleEvents = style.events;
  }
  function open(e,line,k) {
    if (S.tap || S.exporting || line < 0 || S.plan.lines[line]?.interlude) return;
    const cuts = lyricLineCuts(line);
    if (!cuts.length || (k != null && !cuts[k])) return;
    e.preventDefault();
    const plan = S.plan;
    const exact = k!=null && S.selLines.cutKeys;
    const picked = exact && exact.has(line+'.'+k) ? selectedCuts.slice() : null;
    const multi = exact ? picked && picked.length>1 : S.selLines.has(line) && S.selLines.size > 1;
    const lines = multi ? [...S.selLines] : [line];
    const targets = lines.filter(i => !S.project.overrides[i]?.lock && !plan.lines[i]?.interlude);
    const source = k == null ? cuts : [cuts[k]];
    menu.querySelector('small').textContent = '#' + (line+1) + (k == null ? '' : '.'+(k+1)) + '  ' +
      (k == null ? plan.lines[line].text : cuts[k].text);
    count.textContent = !targets.length ? locked : multi ? targets.length + '/' + lines.length : '';
    pasteBtn.disabled = !clipboard || !targets.length;
    deleteBtn.hidden = !window.__jzDeleteLyrics;
    deleteBtn.disabled = !targets.length || S.tap || !!S.exporting;
    deleteBtn.onclick = () => {
      close();
      if (S.plan === plan) window.__jzDeleteLyrics?.(line,k);
    };
    copyBtn.onclick = () => {
      if (S.plan === plan) { clipboard = source.map(snapshot); toast(copied); }
      close();
    };
    pasteBtn.onclick = () => {
      close();
      if (!clipboard || S.plan !== plan || S.tap || S.exporting) return;
      remember();
      if(picked) picked.forEach(({line,k},j)=>apply(line,k,clipboard[j%clipboard.length]));
      else for (const i of targets) {
        if (!multi && k != null) apply(i,k,clipboard[0]);
        else lyricLineCuts(i).forEach((_,j) => apply(i,j,clipboard[j % clipboard.length]));
      }
      replan(); commit(); flushSave(); toast(pasted + ' · ' + targets.length);
    };
    menu.hidden = false;
    menu.style.left = Math.max(8, Math.min(e.clientX,innerWidth-menu.offsetWidth-8))+'px';
    menu.style.top = Math.max(8, Math.min(e.clientY,innerHeight-menu.offsetHeight-8))+'px';
    copyBtn.focus({preventScroll:true});
  }
  $('timeline').addEventListener('contextmenu', e => {
    const cut = J.cutAt(S.plan,tlTime(e));
    const k = lyricCutK(cut);
    if (k >= 0) open(e,cut.line,k);
  });
  $('lineList').addEventListener('contextmenu', e => {
    if (e.target.closest('input,textarea,select,button')) return;
    const i = S.lineEls.findIndex(el => el.contains(e.target));
    if (i >= 0) open(e,i,null);
  });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target)) close(); },true);
  window.addEventListener('scroll', () => { if (!menu.hidden) close(); },true);
  window.addEventListener('resize',close);
  window.addEventListener('blur',close);
  document.addEventListener('keydown', e => {
    if (menu.hidden) return;
    e.stopPropagation();
    if (e.key === 'Escape' || e.key === 'Tab') close();
    if (e.key === 'Delete' && !deleteBtn.disabled && !deleteBtn.hidden) {
      e.preventDefault(); deleteBtn.click(); return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const available = [copyBtn,pasteBtn,deleteBtn].filter(b=>!b.disabled && !b.hidden);
      const i = available.indexOf(document.activeElement);
      available[(i + (e.key === 'ArrowDown' ? 1 : -1) + available.length) % available.length].focus();
    }
  },true);
})();
