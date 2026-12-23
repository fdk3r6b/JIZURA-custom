(() => {
  const labels = {
    'zh-Hant':'動畫速率|全部動畫|持續時間|秒|重設|實際|無動畫|一併重設全部動畫的個別速率與秒數',
    'zh-Hans':'动画速率|全部动画|持续时间|秒|重置|实际|无动画|重置所有速率和时长',
    ja:'速度|全アニメ|長さ|秒|リセット|実際|動きなし|全ての速度と長さをリセット',
    ko:'속도|전체 동작|길이|초|초기화|실제|동작 없음|모든 속도와 길이 초기화',
    'id-ID':'Kecepatan|Semua animasi|Durasi|dtk|Atur ulang|Aktual|Tanpa animasi|Atur ulang semua',
    vi:'Tốc độ|Tất cả|Thời lượng|giây|Đặt lại|Thực tế|Không hoạt ảnh|Đặt lại tất cả',
    en:'Speed|All animations|Duration|s|Reset|Actual|No animation|Reset all rates and durations'
  };
  const [speed,all,length,sec,reset,actual,none,resetAll] = (labels[document.documentElement.lang] || labels.en).split('|');
  const rate = (m,g) => J.clamp(Number(m?.[g] ?? m?.all) || 1,0.1,4);
  const seconds = g => g === 'enter' ? 'inDur' : g === 'exit' ? 'outDur' : g === 'trans' ? 'transDur' : '';
  const baseTimes = new WeakMap(), baseEvents = new WeakMap();
  // A lock stores the unscaled timing. The next plan will apply the rate once.
  const snapshot = J.lineSnapshot;
  J.lineSnapshot = (plan,i) => {
    const specs = snapshot(plan,i);
    if (!specs) return specs;
    const cuts = plan.cuts.filter(c => c.line === i && c.utext != null);
    cuts.forEach((c,k) => {
      const raw = baseTimes.get(c);
      if (!raw) return;
      const spec = specs[k];
      spec.stagger = raw.stagger;
      if (spec.enter !== 'cut') spec.inDur = raw.inDur;
      if (spec.exit !== 'cut') spec.outDur = raw.outDur;
      if (spec.trans) spec.transDur = raw.transDur;
      if (spec.morph) spec.morph = raw.morph;
      const owned = plan.events.filter(ev => plan.evOwner?.get(ev) === c);
      spec.events.forEach((ev,j) => { ev.dur = baseEvents.get(owned[j]) ?? ev.dur; });
    });
    return specs;
  };
  J.applyMotion = (c,m) => {
    baseTimes.set(c,{inDur:c.inDur,outDur:c.outDur,transDur:c.transDur,morph:c.morph,stagger:c.stagger});
    c.motion = m;
    const active = g => c[g] && c[g] !== 'cut';
    const duration = g => {
      const key = seconds(g), normal = c[key];
      if (!active(g) || !normal) return normal;
      return m[key] > 0 ? Number(m[key]) : normal / rate(m,g);
    };
    const a = duration('enter'), b = duration('exit');
    const budget = c.dur * 0.92;
    // Leave the other phase untouched when the requested change fits.
    if (a !== c.inDur || b !== c.outDur) {
      const factor = Math.min(1,budget / Math.max(0.001,a+b));
      c.inDur = a * factor; c.outDur = b * factor;
    }
    if (c.trans) c.transDur = Math.min(duration('trans'),c.dur*0.92);
    if (c.morph) c.morph = {...c.morph,dur:Math.min(c.morph.dur/rate(m,'trans'),budget)};
    if (c.stagger && c.enter !== 'cut' && rate(m,'enter') !== 1) {
      const n = Math.max(1,[...c.text].length-1);
      c.stagger = Math.min(c.stagger/rate(m,'enter'),Math.max(0,c.dur-c.inDur-c.outDur)/n);
    }
  };
  J.timeAccents = (c,events,start) => {
    const r = rate(c.motion,'fx');
    if (r === 1) return;
    for (let i=start;i<events.length;i++) {
      const a = events[i];
      baseEvents.set(a,a.dur); a.motionRate = r;
      a.dur = Math.min(a.dur/r, Math.max(0,c.end-a.t));
    }
  };
  // Use local time for procedural movement; audio timing and clip boundaries stay real.
  J.rateEnv = (env,g) => {
    const r = rate(env.cut?.motion,g);
    if (r === 1) return env;
    const delta = env.lt*(r-1);
    const timed = {...env,lt:env.lt*r,ltb:env.ltb*r,t:env.t+delta,step:Math.floor((env.t+delta)*24)};
    if (g === 'layout') timed.motionSource = env;
    return timed;
  };

  const bar = document.createElement('div');
  bar.id = 'motionBar'; bar.hidden = true;
  bar.innerHTML = `<label>${speed}<select id="motionGroup"></select></label>
    <input type="range" min="0.1" max="4" step="0.05" aria-label="${speed}">
    <input id="motionRate" type="number" min="0.1" max="4" step="0.05" aria-label="${speed}">×
    <label hidden>${length}<input id="motionSeconds" type="number" min="0.01" step="0.05">${sec}</label>
    <output></output><button type="button" class="ghost small">${reset}</button>`;
  $('cutInfo').before(bar);
  const group = $('motionGroup'), slider = bar.querySelector('[type=range]'), num = $('motionRate');
  const duration = $('motionSeconds'), info = bar.querySelector('output'), clear = bar.querySelector('button');
  group.add(new Option(all,'all'));
  for (const [g,,name] of CHIP_GROUPS) group.add(new Option(name,g));
  group.add(new Option(groupLabel('fx'),'fx'));
  let targets = [];
  function render() {
    bar.hidden = !targets.length;
    if (!targets.length) return;
    const g = group.value, key = seconds(g);
    const common = fn => {
      const values = new Set(targets.map(fn));
      return values.size === 1 ? [...values][0] : '';
    };
    const val = common(({cut}) => rate(cut.motion,g));
    num.value = val; num.placeholder = mixedLabel; slider.value = val || 1;
    duration.parentElement.hidden = !key;
    info.textContent = '';
    clear.title = g === 'all' ? resetAll : reset;
    if (!key) return;
    const effective = common(({cut}) => cut[g] && cut[g] !== 'cut' ? +cut[key].toFixed(3) : 0);
    const requested = common(({cut}) => cut.motion?.[key] || 0);
    duration.value = requested || '';
    duration.placeholder = effective === '' ? mixedLabel : String(effective);
    if (requested) num.value = '';
    if (requested) num.placeholder = '—';
    info.textContent = effective === 0 ? none : effective === '' ? mixedLabel : actual+' '+effective+' '+sec;
  }
  J.showMotion = cut => {
    // Focusing a number pauses playback and schedules another draw. Preserve
    // uncommitted input when that draw still refers to the same selection.
    if ((document.activeElement === num || document.activeElement === duration) &&
        (S.selLines.size ? targets === selectedCuts : targets.length === 1 && targets[0].cut === cut)) return;
    const k = lyricCutK(cut);
    targets = S.selLines.size ? selectedCuts : k >= 0 && !S.project.overrides[cut.line]?.lock ? [{line:cut.line,k,cut}] : [];
    render();
  };
  function change(kind,input) {
    if (!targets.length || S.exporting || S.tap) return;
    const g = group.value, key = seconds(g);
    if (kind !== 'reset' && input.validity.badInput) { input.reportValidity(); return; }
    if (kind !== 'reset' && input.value !== '' && (!Number.isFinite(input.valueAsNumber) || input.validity.rangeUnderflow || input.validity.rangeOverflow)) {
      input.reportValidity(); return;
    }
    remember();
    for (const {line,k} of targets) {
      let m = {...cutTechSlot(line,k).motion};
      if (kind === 'reset' || input.value === '') {
        if (g === 'all') m = {};
        else { delete m[g]; delete m[key]; }
      } else if (kind === 'duration') m[key] = input.valueAsNumber;
      else {
        if (g === 'all') m = {};
        m[g] = input.valueAsNumber;
        delete m[key];
      }
      setCutTech(line,k,'motion',Object.keys(m).length ? m : null);
    }
    replan(); commit(); flushSave(); updateCutInfo();
  }
  group.onchange = render;
  // Release pointer focus even if the thumb ends outside the track or the value did not change.
  slider.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    const release = end => {
      if (end.pointerId !== e.pointerId) return;
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
      slider.blur();
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
  });
  slider.oninput = () => { num.value = slider.value; };
  slider.onchange = () => change('rate',slider);
  num.onchange = () => change('rate',num);
  duration.onchange = () => change('duration',duration);
  clear.onclick = () => change('reset',null);
  bar.addEventListener('focusin', e => { if (e.target.matches('input,select')) pause(); });
  bar.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' && e.target.type === 'number') e.target.blur();
  });
  replan();
})();
