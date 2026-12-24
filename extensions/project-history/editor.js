(() => {
  const labels = ({
    'zh-Hant':['還原','重做'], 'zh-Hans':['撤销','重做'], ja:['元に戻す','やり直す'],
    ko:['실행 취소','다시 실행'], 'id-ID':['Urungkan','Ulangi'], vi:['Hoàn tác','Làm lại']
  })[document.documentElement.lang] || ['Undo','Redo'];
  const undoTitle = labels[0] + ' (Ctrl/⌘+Z)';
  const redoTitle = labels[1] + ' (Ctrl/⌘+Shift+Z / Ctrl+Y)';
  const redoButton = document.createElement('button');
  redoButton.type = 'button'; redoButton.id = 'btnRedoEdit';
  redoButton.className = 'ghost small'; redoButton.textContent = labels[1];
  $('btnUndoEdit').after(redoButton);
  $('btnUndoEdit').textContent = labels[0];
  for (const id of ['btnPrev','btnPrev2','btnUndoEdit']) {
    $(id).title = undoTitle; $(id).setAttribute('aria-label', labels[0]);
  }
  for (const id of ['btnNext','btnNext2','btnRedoEdit']) {
    $(id).title = redoTitle; $(id).setAttribute('aria-label', labels[1]);
  }
  $('btnPrev').textContent = '↶'; $('btnNext').textContent = '↷';
  $('btnPrev2').textContent = '↶ ' + labels[0]; $('btnNext2').textContent = labels[1] + ' ↷';
  $('btnUndoEdit').setAttribute('aria-keyshortcuts','Control+Z Meta+Z');
  redoButton.setAttribute('aria-keyshortcuts','Control+Y Control+Shift+Z Meta+Shift+Z');

  function snapshot() {
    const {audioName, ...state} = S.project;
    return JSON.stringify(state);
  }
  let owner = S.project, entries = [snapshot()], index = 0;
  let timer = 0, restoring = false, pending = false;
  const pointers = new Set();
  function buttons() {
    const back = index > 0, forward = index < entries.length - 1;
    for (const id of ['btnPrev','btnPrev2','btnUndoEdit']) $(id).disabled = !back;
    for (const id of ['btnNext','btnNext2','btnRedoEdit']) $(id).disabled = !forward;
    $('histPos').textContent = entries.length > 1 ? (index + 1) + ' / ' + entries.length : '';
  }
  function record() {
    if (restoring || !S.project || pointers.size) return;
    clearTimeout(timer); timer = 0; pending = false;
    const current = snapshot();
    if (owner !== S.project) {
      owner = S.project; entries = [current]; index = 0; buttons(); return;
    }
    if (entries[index] === current) return;
    entries = entries.slice(0,index + 1);
    entries.push(current); index = entries.length - 1;
    let size = entries.reduce((sum, item) => sum + item.length, 0);
    while (entries.length > 2 && (entries.length > 80 || size > 16000000)) {
      size -= entries.shift().length; index--;
    }
    buttons();
  }
  function schedule(delay = 350) {
    if (restoring) return;
    pending = true;
    clearTimeout(timer);
    if (!pointers.size) timer = setTimeout(record,delay);
  }
  function travel(direction) {
    if (S.exporting || S.tap || restoring) return;
    pointers.clear();
    record();
    const next = index + direction;
    if (next < 0 || next >= entries.length) return;
    clearTimeout(timer); clearTimeout(replanTimer); pending = false;
    restoring = true;
    try {
      const state = JSON.parse(entries[next]);
      const audioName = S.project.audioName;
      if (state.lyrics !== S.project.lyrics) {
        S.selLines.clear(); S.lastSelLine = -1;
      }
      if (audioName != null) state.audioName = audioName;
      S.project = state; owner = state; index = next;
      fontKey = ''; syncUI(); replan(); flushSave();
      window.dispatchEvent(new Event('jizura-project-restored'));
      // Planning may normalize extension settings.
      entries[index] = snapshot();
    } finally { restoring = false; buttons(); }
    toast(labels[direction < 0 ? 0 : 1]);
  }
  // Existing controls and editing commands share one history.
  remember = function() { if (!restoring && !pointers.size) record(); };
  commit = function() { schedule(0); };
  pushEdit = function() { if (!restoring && !pointers.size) record(); };
  edGo = histGo = function(direction) { travel(direction); };
  updateHist = updateEditBtns = buttons;
  const replanCore = replan;
  replan = function(...args) {
    const result = replanCore(...args);
    schedule();
    return result;
  };
  redoButton.addEventListener('click', () => travel(1));
  document.addEventListener('pointerdown', e => {
    if (!pointers.size && pending) record();
    pointers.add(e.pointerId);
  }, true);
  function release(e) {
    if (!pointers.delete(e.pointerId) || pointers.size) return;
    schedule(0);
  }
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointercancel', release, true);
  window.addEventListener('blur', () => {
    if (pointers.size) { pointers.clear(); schedule(0); }
  });
  for (const event of ['input','change','click']) {
    document.addEventListener(event, () => schedule(), true);
  }
  document.addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.isComposing ||
        document.querySelector('dialog[open]') || S.tap || S.exporting) return;
    const target = e.target;
    if (target?.isContentEditable || (target?.matches?.('textarea,input[type="text"],input[type="search"],input:not([type])') &&
        !['lyrics','songTitle','songArtist'].includes(target.id))) return;
    const key = e.key?.toLowerCase();
    const direction = (key === 'z' || e.code === 'KeyZ') ? (e.shiftKey ? 1 : -1)
      : (key === 'y' || e.code === 'KeyY') && !e.shiftKey ? 1 : 0;
    if (!direction) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) travel(direction);
  }, true);
  buttons();
})();
