(() => {
  const panel = $('cutPick'), head = panel.querySelector('.cut-pick-h');
  panel.classList.add('floating-picker');
  panel.setAttribute('role','dialog');
  panel.setAttribute('aria-labelledby','cutPickTitle');
  // Keep the existing picker, observers and selection handlers. Its viewport
  // is independent of the editor columns and the main preview.
  document.body.appendChild(panel);
  const grid = $('cutPickGrid'), size = document.createElement('label');
  const label = ({'zh-Hant':'縮圖大小','zh-Hans':'缩略图大小',ja:'サムネイルサイズ',
    ko:'미리보기 크기','id-ID':'Ukuran pratinjau',vi:'Cỡ xem trước'})[document.documentElement.lang] || 'Thumbnail size';
  size.className = 'picker-size';
  size.innerHTML = `${label}<input id="pickerSize" aria-label="${label}" type="range" min="104" max="344" step="8" value="168"><output for="pickerSize"></output>`;
  head.after(size);
  const slider = $('pickerSize'), readout = size.querySelector('output');
  const storageKey = 'jizura.pickerSize.v1';
  try {
    const saved = Number(localStorage.getItem(storageKey));
    if (saved >= 104 && saved <= 344) slider.value = saved;
  } catch {}
  function resizeCards() {
    grid.style.setProperty('--card-size',slider.value+'px');
    readout.textContent = slider.value + ' px';
  }
  resizeCards();
  slider.oninput = resizeCards;
  slider.onchange = () => { try { localStorage.setItem(storageKey,slider.value); } catch {} };
  slider.onpointerup = slider.onpointercancel = () => slider.blur();
  let drag = null, positioned = false;
  const positionKey = 'jizura.pickerPosition.v1';
  const windowSizeKey = 'jizura.pickerWindowSize.v1';
  try {
    const saved = JSON.parse(localStorage.getItem(windowSizeKey));
    if (Number.isFinite(saved?.width) && Number.isFinite(saved?.height) && saved.width > 0 && saved.height > 0) {
      panel.style.width = saved.width + 'px';
      panel.style.height = saved.height + 'px';
    }
  } catch {}
  let position = null;
  try {
    const saved = JSON.parse(localStorage.getItem(positionKey));
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) position = saved;
  } catch {}
  function place(x,y) {
    const w = panel.offsetWidth, h = panel.offsetHeight;
    panel.style.right = 'auto';
    panel.style.left = Math.max(8,Math.min(x,innerWidth-w-8))+'px';
    panel.style.top = Math.max(8,Math.min(y,innerHeight-h-8))+'px';
  }
  function constrain() {
    if (panel.hidden) return;
    const r = panel.getBoundingClientRect();
    place(r.left,r.top);
  }
  new MutationObserver(() => {
    if (panel.hidden) { drag = null; positioned = false; return; }
    if (!positioned) {
      place(position?.x ?? (innerWidth-panel.offsetWidth)/2, position?.y ?? (innerHeight-panel.offsetHeight)/2);
      positioned = true;
    } else constrain();
  }).observe(panel,{attributes:true,attributeFilter:['hidden']});
  new ResizeObserver(constrain).observe(panel);
  window.addEventListener('resize',constrain);
  // Keep the resize target outside the list's native scrollbar.
  const grip = document.createElement('div');
  grip.className = 'picker-grip';
  panel.appendChild(grip);
  let resize = null;
  grip.addEventListener('pointerdown', e => {
    if (e.button !== 0 || resize) return;
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    resize = {id:e.pointerId, x:e.clientX, y:e.clientY, rect:panel.getBoundingClientRect()};
  });
  grip.addEventListener('pointermove', e => {
    if (resize?.id !== e.pointerId) return;
    const {rect,x,y} = resize;
    panel.style.width = Math.max(0,Math.min(innerWidth-rect.left-8,rect.width+e.clientX-x))+'px';
    panel.style.height = Math.max(0,Math.min(innerHeight-rect.top-8,rect.height+e.clientY-y))+'px';
    resize.moved = true;
  });
  grip.addEventListener('lostpointercapture', () => {
    if (resize?.moved && !panel.hidden) {
      const {width,height} = panel.getBoundingClientRect();
      try { localStorage.setItem(windowSizeKey,JSON.stringify({width,height})); } catch {}
    }
    resize = null;
  });
  head.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button')) return;
    const r = panel.getBoundingClientRect();
    drag = {id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove', e => {
    if (drag?.id !== e.pointerId) return;
    place(e.clientX-drag.x,e.clientY-drag.y);
    drag.moved = true;
  });
  head.addEventListener('lostpointercapture', e => {
    if (drag?.id !== e.pointerId) return;
    if (drag.moved && !panel.hidden) {
      const {left:x,top:y} = panel.getBoundingClientRect();
      position = {x,y};
      try { localStorage.setItem(positionKey,JSON.stringify(position)); } catch {}
    }
    drag = null;
  });
  function dismiss() {
    closeCutPick();
    updateCutInfo();
  }
  const notice = document.createElement('div');
  notice.className = 'picker-notice';
  notice.textContent = ({'zh-Hant':'目前位置沒有可編輯片段','zh-Hans':'当前位置没有可编辑片段',
    ja:'現在の位置に編集可能なカットがありません'})[document.documentElement.lang] || 'No editable segment at this position';
  notice.hidden = true;
  grid.before(notice);
  window.__jzSuspendPicker = () => {
    if (panel.hidden) return;
    grid.inert = true;
    notice.hidden = false;
  };
  window.__jzResumePicker = () => {
    grid.inert = false;
    notice.hidden = true;
  };
  const followCore = followCutPick;
  followCutPick = function(cut, k) {
    if (cutPick.g && (!cut || k < 0)) {
      window.__jzSuspendPicker();
      return;
    }
    const result = followCore(cut, k);
    window.__jzResumePicker();
    return result;
  };
  document.addEventListener('keydown', e => {
    if (panel.hidden || e.key !== 'Escape' || e.isComposing) return;
    e.preventDefault(); e.stopPropagation();
    const g = cutPick.g;
    dismiss();
    $('cutInfo').querySelector('[data-g="'+g+'"]')?.focus({preventScroll:true});
  },true);
})();
