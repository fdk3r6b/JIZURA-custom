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
  const blankLabel = ({
    'zh-Hant':'空白（無樣式）', 'zh-Hans':'空白（无样式）', ja:'空白（効果なし）',
    ko:'빈 화면 (효과 없음)', 'id-ID':'Kosong (tanpa gaya)', vi:'Trống (không hiệu ứng)'
  })[document.documentElement.lang] || 'Blank (no style)';

  function interludeCut(line) {
    return S.plan.cuts.find(c => c.layout === 'interlude' && c.line === line) || null;
  }
  function targets(fallback) {
    const lines = selected.size ? [...selected] : [fallback == null ? focusedLine : fallback];
    return [...new Set(lines)].filter(i => interludeCut(i));
  }
  function styleLocation(line, plan = S.plan) {
    const gap = plan?.cuts.find(c => c.line === line && c.gapInfo)?.gapInfo;
    return gap ? {owner:gap.line, key:gap.key} : {owner:line};
  }
  function readStyle(overrides, line, plan) {
    const {owner, key} = styleLocation(line, plan);
    const ov = overrides[owner] || {};
    return (key == null ? ov.interludeStyle : ov.gapStyles?.[key]) || {};
  }
  function styleFor(line) {
    return readStyle(S.project.overrides || {}, line, S.plan);
  }
  function locked(line) {
    return !!S.project.overrides?.[styleLocation(line).owner]?.lock;
  }
  function saveStyle(line, style) {
    const {owner, key} = styleLocation(line);
    const all = S.project.overrides || (S.project.overrides = {});
    const ov = {...all[owner]};
    if (key == null) {
      if (Object.keys(style).length) ov.interludeStyle = style;
      else delete ov.interludeStyle;
    } else {
      const gaps = {...ov.gapStyles};
      if (Object.keys(style).length) gaps[key] = style;
      else delete gaps[key];
      if (Object.keys(gaps).length) ov.gapStyles = gaps;
      else delete ov.gapStyles;
    }
    if (Object.keys(ov).length) all[owner] = ov;
    else delete all[owner];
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
    const blank = targets(cut.line).map(i => !!styleFor(i).blank);
    const blankOn = blank.length > 0 && blank.every(Boolean);
    bits.push('<button type="button" class="chip interlude-blank" aria-pressed="' + blankOn + '">' + escapeHtml(blankLabel) + '</button>');
    bits.push('<button type="button" class="ghost small cut-roll accent" data-roll="omakase">' + randomLabel + '</button>');
    el.innerHTML = bits.join('');
    el.querySelectorAll('[data-interlude-group]').forEach(button => {
      button.addEventListener('click', () => openPicker(button.dataset.interludeGroup, cut));
    });
    el.querySelectorAll('button.cut-roll').forEach(button => {
      button.addEventListener('click', () => rerollCurrentCut(button.dataset.roll));
    });
    el.querySelector('.interlude-blank').onclick = () => {
      const eligible = targets(cut.line).filter(i => !locked(i));
      if (S.tap || S.exporting || !eligible.length) return;
      remember();
      for (const i of eligible) {
        const style = {...styleFor(i)};
        if (blankOn) delete style.blank;
        else style.blank = true;
        saveStyle(i, style);
      }
      replan(); commit(); flushSave();
    };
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
    const eligible = targets(focusedLine).filter(i => !locked(i));
    if (!eligible.length) return toast(lockedLabel);
    remember();
    if (!S.project.overrides) S.project.overrides = {};
    for (const i of eligible) {
      const cut = interludeCut(i);
      const style = {...styleFor(i)};
      delete style.blank;
      for (const g of CUT_GROUPS) {
        const key = pickEnabledTech(g, { allowNone: g === 'decor' || g === 'fx', avoid: cutGroupVal(cut, g) });
        if (key) style[g] = key;
        else delete style[g];
      }
      saveStyle(i, style);
    }
    replan();
    commit();
    flushSave();
    toast(appliedLabel + ' ' + eligible.length + ' ' + interludePlural);
  }
  // Materialize only gaps explicitly created on the timeline. Their negative
  // IDs keep them separate from lyric lines and from the other gaps on a line.
  function addTimelineGaps(plan, project) {
    const additions = [], overrides = project.overrides || {};
    function add(line, k, start, end) {
      if (!(end > start + 0.00001)) return;
      const key = k ? 'cut:' + k : 'line';
      const id = -1000000 - (line + k) * (line + k + 1) / 2 - k;
      const seed = J.h(project.seed, line + 1, k, 1405);
      const rng = J.rng(seed);
      const enabled = project.enabled?.decor || {};
      const choices = Object.keys(J.DECOR).filter(d => !J.DECOR[d].special && enabled[d] !== false &&
        (!J.randomOk || J.randomOk(project, 'decor', d)));
      const decor = choices.length ? [makeDecorParams(seed, rng.pick(choices))] : [];
      const prev = plan.cuts.find(c => c.line === line && c.start < start && c.end >= start - 0.00001);
      additions.push({
        line:id, gapInfo:{line,key}, start, end, dur:end-start, seed,
        text:project.title || '', lineText:'', layout:'interlude', params:J.LAYOUTS.interlude.plan(rng),
        enter:'blur', exit:'blur', hold:'still', inDur:Math.min(0.3,(end-start)/3),
        outDur:Math.min(0.3,(end-start)/3), stagger:0.04, decor, words:[], note:null,
        bg:'none', bgP:{}, cam:'push', camP:{}, treat:'none', treatP:{},
        scheme:prev?.scheme || 0, emph:false
      });
    }
    for (let i = 0; i + 1 < plan.lines.length; i++) {
      if (Number.isFinite(project.timing?.lineEnds?.[i]))
        add(i, 0, plan.lines[i].visEnd, plan.lines[i+1].start);
    }
    for (let i = 0; i < plan.lines.length; i++) {
      const gaps = overrides[i]?.cutGap;
      if (!gaps) continue;
      const cuts = plan.cuts.filter(c => c.line === i && J.LAYOUTS[c.layout] && !J.LAYOUTS[c.layout].special);
      for (let k = 1; k < cuts.length; k++)
        if (+gaps[k] > 0) add(i, k, cuts[k-1].end, cuts[k].start);
    }
    plan.cuts.push(...additions);
    plan.cuts.sort((a,b) => a.start-b.start);
    plan.cuts.forEach((c,i) => { c.index = i; });
    return plan;
  }

  function applyStylesToPlan(plan, project) {
    const overrides = project.overrides || {};
    for (const cut of plan.cuts) {
      if (cut.layout !== 'interlude') continue;
      const style = readStyle(overrides, cut.line, plan);
      if (style.blank) {
        cut.blankInterlude = true;
        cut.bg = 'none'; cut.decor = []; cut.cam = 'push'; cut.camP = {};
        if (plan.evOwner) plan.events = plan.events.filter(event => plan.evOwner.get(event) !== cut);
        continue;
      }
      if (!Object.keys(style).length) continue;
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
    return applyStylesToPlan(addTimelineGaps(planCore(project, audio), project), project);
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
    const eligible = targets(line).filter(i => !locked(i));
    if (!eligible.length) return toast(lockedLabel);
    remember();
    if (!S.project.overrides) S.project.overrides = {};
    for (const i of eligible) {
      const style = {...styleFor(i)};
      delete style.blank;
      if (!key) delete style[g];
      else style[g] = key;
      saveStyle(i, style);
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
    for (const cut of S.plan.cuts) if (cut.layout==='interlude' && cut.start<hi && cut.end>lo) {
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
  // A blank interlude is a flat frame. This also skips camera, beat, HUD and
  // post effects for this interval, including transparent layer exports.
  const renderer = J.Renderer.prototype;
  const frameCore = renderer.frame;
  renderer.frame = function(ctx, plan, time, opt = {}) {
    const step = J.stepDur(plan.fx, plan.fps);
    const t = Math.floor(time / step + 1e-6) * step;
    const cut = J.cutAt(plan, t);
    if (!cut?.blankInterlude) return frameCore.call(this, ctx, plan, time, opt);
    const schemes = plan.style.schemes;
    const sc = schemes[cut.scheme % schemes.length] || schemes[0];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.filter = 'none';
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    if (!opt.transparent) {
      ctx.fillStyle = J.KEY_BG[plan.keyBg] || sc.bg;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    ctx.restore();
    if (!opt.noPost && plan.fadeOut?.video > 0) this.fadeFinish(ctx, plan, time, plan.keyBg, opt);
  };

  drawTimeline();
  replan();
})();
