(() => {
  const INTERLUDE_K = -900001;
  const CUT_GROUPS = ['bg', 'decor', 'cam', 'fx'];
  const selected = new Set();
  let anchor = null, focusedLine = -1;
  const track = $('timeline');
  const copy = {
    'zh-Hant': ['間奏', '選取', '已套用至', '段間奏', '隨機生成'],
    'zh-Hans': ['间奏', '选择', '已应用到', '段间奏', '随机生成'],
    ja: ['間奏', '選択', '適用', '個の間奏', 'おまかせ'],
    ko: ['간주', '선택', '적용', '개 간주', '랜덤 생성'],
    'id-ID': ['Interlude', 'Dipilih', 'Diterapkan ke', 'interlude', 'Acak'],
    vi: ['Gian tấu', 'Đã chọn', 'Đã áp dụng cho', 'gian tấu', 'Ngẫu nhiên'],
    en: ['Interlude', 'Selected', 'Applied to', 'interludes', 'Omakase']
  };
  const [interludeLabel, selectedLabel, appliedLabel, interludePlural, randomLabel] =
    copy[document.documentElement.lang] || copy.en;
  const picker = $('cutPick');
  const pickerWasProOnly = picker.classList.contains('pro-only');

  function interludeCut(line) {
    return S.plan.cuts.find(c => c.layout === 'interlude' && c.line === line) || null;
  }
  function targets(fallback) {
    const lines = selected.size ? [...selected] : [fallback == null ? focusedLine : fallback];
    return [...new Set(lines)].filter(i => i >= 0 && interludeCut(i));
  }
  function styleFor(line) {
    return (S.project.overrides?.[line]?.interludeStyle) || {};
  }
  function makeDecorParams(seed, key) {
    const rng = J.rng(J.h(seed, 483));
    return {
      id: key, seed: rng.int(1, 1e9),
      n: rng.int(1, 3) + (key === 'shapes' ? 3 : 0) + (key === 'sparks' ? 4 : 0),
      right: rng.chance(0.5), low: rng.chance(0.5), accent: rng.chance(0.4),
      corner: rng.chance(0.5), big: rng.chance(0.4), mode: rng.pick(['count', 'index']),
      from: rng.int(0, 20), to: rng.int(30, 999), v: rng.int(0, 5), r: rng()
    };
  }
  function mixed(g) {
    const values = targets(focusedLine).map(i => cutGroupVal(interludeCut(i), g));
    return new Set(values).size > 1;
  }
  function display(g, value) {
    if (g === 'fx' && value === 'none') return groupName(g, '');
    return groupName(g, value);
  }
  function renderInterlude(cut) {
    if (cutPick.g && cutPick.k !== INTERLUDE_K) window.__jzSuspendPicker?.();
    focusedLine = cut.line;
    if (cutPick.g && cutPick.k === INTERLUDE_K) {
      cutPick.line = cut.line;
      window.__jzResumePicker?.();
      fillCutPick();
    }
    const el = $('cutInfo');
    const count = targets(cut.line).length || 1;
    const bits = ['<span class="chip mono">' + interludeLabel + ' #' + String(cut.index + 1).padStart(2, '0') + '</span>'];
    if (selected.size) bits.push('<span class="chip mono interlude-selection-count">' + selectedLabel + ' ' + selected.size + '</span>');
    for (const g of CUT_GROUPS) {
      const label = groupLabel(g);
      const value = mixed(g) ? mixedLabel : display(g, cutGroupVal(cut, g));
      bits.push('<button type="button" class="chip c interlude-style-chip" data-g="' + g + '" data-interlude-group="' + g +
        '" aria-pressed="' + String(cutPick.g === g && cutPick.k === INTERLUDE_K) + '"><b>' + escapeHtml(label) +
        '</b>' + escapeHtml(value) + '</button>');
    }
    bits.push('<button type="button" class="ghost small cut-roll accent" data-roll="omakase">' + randomLabel + '</button>');
    el.innerHTML = bits.join('');
    el.querySelectorAll('[data-interlude-group]').forEach(button => {
      button.addEventListener('click', () => openPicker(button.dataset.interludeGroup, cut));
    });
    el.querySelectorAll('button.cut-roll').forEach(button => {
      button.addEventListener('click', () => rerollCurrentCut(button.dataset.roll));
    });
    el.dataset.interludeTargets = String(count);
  }
  function openPicker(g, cut) {
    if (cutPick.g === g && cutPick.k === INTERLUDE_K && !$('cutPick').hidden) {
      window.__jzResumePicker?.();
      fillCutPick(true);
      return;
    }
    cutPick.tag = null;
    cutPick.g = g;
    cutPick.line = cut.line;
    cutPick.k = INTERLUDE_K;
    picker.classList.remove('pro-only');
    picker.hidden = false;
    window.__jzResumePicker?.();
    fillCutPick(true);
    renderInterlude(cut);
  }
  function randomizeInterludes() {
    if (S.tap || S.exporting) return;
    const eligible = targets(focusedLine).filter(i => !S.project.overrides?.[i]?.lock);
    if (!eligible.length) return toast(lockedLabel);
    remember();
    if (!S.project.overrides) S.project.overrides = {};
    for (const i of eligible) {
      const cut = interludeCut(i);
      const ov = Object.assign({}, S.project.overrides[i] || {});
      const style = Object.assign({}, ov.interludeStyle || {});
      for (const g of CUT_GROUPS) {
        const key = pickEnabledTech(g, { allowNone: g === 'decor' || g === 'fx', avoid: cutGroupVal(cut, g) });
        if (key) style[g] = key;
        else delete style[g];
      }
      ov.interludeStyle = Object.keys(style).length ? style : undefined;
      for (const field of Object.keys(ov)) if (ov[field] === undefined) delete ov[field];
      if (Object.keys(ov).length) S.project.overrides[i] = ov;
      else delete S.project.overrides[i];
    }
    replan();
    commit();
    flushSave();
    toast(appliedLabel + ' ' + eligible.length + ' ' + interludePlural);
  }
  function applyStylesToPlan(plan, project) {
    const overrides = project.overrides || {};
    for (const cut of plan.cuts) {
      if (cut.layout !== 'interlude') continue;
      const style = overrides[cut.line]?.interludeStyle;
      if (!style) continue;
      if (style.bg != null) {
        cut.bg = style.bg || 'none';
        cut.bgP = cut.bg !== 'none' && J.BG[cut.bg]?.plan
          ? J.BG[cut.bg].plan(J.rng(J.h(cut.seed, 481)), plan.style) : {};
      }
      if (style.cam != null) {
        cut.cam = style.cam || 'push';
        cut.camP = J.CAMERA[cut.cam]?.plan ? J.CAMERA[cut.cam].plan(J.rng(J.h(cut.seed, 482)), plan.style) : {};
      }
      if (style.decor != null) {
        cut.decor = style.decor === 'none' ? [] : [makeDecorParams(cut.seed, style.decor)];
      }
      if (style.fx != null) {
        cut.manualFx = style.fx;
        const owned = plan.evOwner && (event => plan.evOwner.get(event) === cut);
        plan.events = owned ? plan.events.filter(event => !owned(event)) : plan.events;
        if (style.fx !== 'none' && J.FXE[style.fx]) {
          const def = J.FXE[style.fx], dur = cut.end - cut.start;
          const step = J.clamp(dur / 3, 1.2, 3.2);
          for (let t = cut.start + Math.min(0.25, dur * 0.15); t < cut.end - 0.05; t += step) {
            const event = { t, type: style.fx, amp: (def.amp || 1) * 0.6, dur: (def.dur || 3) / 24 };
            plan.events.push(event);
            if (plan.evOwner) plan.evOwner.set(event, cut);
          }
        }
      }
    }
    for (const line of [...selected]) if (!plan.cuts.some(c => c.layout === 'interlude' && c.line === line)) selected.delete(line);
    plan.events.sort((a, b) => a.t - b.t);
    return plan;
  }
  const planCore = J.plan;
  J.plan = function(project, audio) {
    return applyStylesToPlan(planCore(project, audio), project);
  };

  const cutTechCore = cutTechSlot;
  cutTechSlot = function(line, k) {
    return k === INTERLUDE_K ? styleFor(line) : cutTechCore(line, k);
  };
  const editCore = editCut;
  editCut = function() {
    if (selected.size && !S.selLines.size) {
      const line = selected.has(focusedLine) ? focusedLine : [...selected][0];
      const cut = interludeCut(line);
      if (cut) return cut;
    }
    return editCore();
  };
  const mixedCore = mixedGroup;
  mixedGroup = function(g) {
    return cutPick.k === INTERLUDE_K ? mixed(g) : mixedCore(g);
  };
  const renderCore = renderCutEditor;
  renderCutEditor = function(cut) {
    if (cut && cut.layout === 'interlude') return renderInterlude(cut);
    if (selected.size) { selected.clear(); anchor = null; focusedLine = -1; }
    return renderCore(cut);
  };
  const applyCore = applyTechnique;
  applyTechnique = function(line, k, g, key) {
    if (k !== INTERLUDE_K) return applyCore(line, k, g, key);
    if (S.tap || S.exporting) return;
    const eligible = targets(line).filter(i => !S.project.overrides?.[i]?.lock);
    if (!eligible.length) return toast(lockedLabel);
    remember();
    if (!S.project.overrides) S.project.overrides = {};
    for (const i of eligible) {
      const ov = Object.assign({}, S.project.overrides[i] || {});
      const style = Object.assign({}, ov.interludeStyle || {});
      if (!key) delete style[g];
      else style[g] = key;
      ov.interludeStyle = Object.keys(style).length ? style : undefined;
      for (const field of Object.keys(ov)) if (ov[field] === undefined) delete ov[field];
      if (Object.keys(ov).length) S.project.overrides[i] = ov;
      else delete S.project.overrides[i];
    }
    replan();
    commit();
    flushSave();
    toast(appliedLabel + ' ' + eligible.length + ' ' + interludePlural);
  };
  const rerollCore = rerollCurrentCut;
  rerollCurrentCut = function(kind) {
    const cut = editCut();
    if (cut && cut.layout === 'interlude') return randomizeInterludes();
    return rerollCore(kind);
  };
  const closePickerCore = closeCutPick;
  closeCutPick = function() {
    const result = closePickerCore();
    if (pickerWasProOnly) picker.classList.add('pro-only');
    return result;
  };

  window.__jzSelectInterlude = (hit, e) => {
    const time = tlTime(e), cut = J.cutAt(S.plan, time);
    if (!cut || cut.layout !== 'interlude') {
      if (selected.size && !(window.__jzTitleIsSelected?.() && (hit.additive || hit.range))) {
        selected.clear(); anchor = null; focusedLine = -1;
        updateCutInfo();
        drawTimeline();
      }
      return false;
    }
    const intervals = S.plan.cuts.filter(c => c.layout === 'interlude').sort((a, b) => a.start - b.start);
    const index = intervals.findIndex(c => c.line === cut.line);
    if (e.shiftKey && anchor != null) {
      const anchorIndex = intervals.findIndex(c => c.line === anchor);
      const from = Math.min(index, anchorIndex < 0 ? index : anchorIndex);
      const to = Math.max(index, anchorIndex < 0 ? index : anchorIndex);
      selected.clear();
      for (let i = from; i <= to; i++) selected.add(intervals[i].line);
    } else if (hit.additive) {
      if (selected.has(cut.line)) selected.delete(cut.line); else selected.add(cut.line);
      if (anchor == null) anchor = cut.line;
    } else {
      selected.clear();
      selected.add(cut.line);
      anchor = cut.line;
    }
    focusedLine = cut.line;
    if (!(window.__jzTitleIsSelected?.() && (hit.additive || hit.range))) {
      S.selLines.clear(); S.lastSelLine = -1;
    }
    seek(time);
    syncSelection();
    updateCutInfo();
    drawTimeline();
    return true;
  };
  window.__jzClearInterlude = () => {
    selected.clear(); anchor=null; focusedLine=-1;
  };
  window.__jzSelectedInterludeCuts = () => [...selected].map(interludeCut).filter(Boolean);
  window.__jzInterludeSelection = () => ({lines:[...selected],anchor,focusedLine});
  window.__jzRestoreInterludeSelection = state => {
    selected.clear();
    for (const i of state?.lines || []) if (interludeCut(i)) selected.add(i);
    anchor=state?.anchor??null; focusedLine=state?.focusedLine??-1;
  };
  window.__jzInterludeBoxSelect = (lo,hi,additive,original) => {
    window.__jzRestoreInterludeSelection(additive ? original : null);
    for (const cut of S.plan.cuts) if (cut.layout==='interlude' && cut.line>=0 && cut.start<hi && cut.end>lo) {
      selected.add(cut.line); focusedLine=cut.line;
      if (anchor==null) anchor=cut.line;
    }
  };

  const drawCore = drawTimeline;
  drawTimeline = function() {
    drawCore();
    if (!selected.size || !track.width) return;
    const ctx = track.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    const view = tlView(), top = track.height * 0.3, bot = track.height - 8 * dpr;
    ctx.save();
    ctx.lineWidth = 2 * dpr;
    for (const line of selected) {
      const cut = interludeCut(line);
      if (!cut) continue;
      const x0 = (cut.start - view.off) / view.vd * track.width, x1 = (cut.end - view.off) / view.vd * track.width;
      if (x1 <= 0 || x0 >= track.width) continue;
      ctx.fillStyle = 'rgba(77, 214, 205, 0.12)';
      ctx.fillRect(x0, top, x1 - x0, bot - top);
      ctx.strokeStyle = '#4dd6cd';
      ctx.strokeRect(x0 + dpr, top + dpr, Math.max(1, x1 - x0 - 2 * dpr), bot - top - 2 * dpr);
    }
    ctx.restore();
  };
  drawTimeline();
  replan();
})();
