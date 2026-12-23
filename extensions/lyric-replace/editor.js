// Injected inside the editor closure after its initial plan is ready.
(() => {
  const labels = {
    'zh-Hant': '搜尋與替換|搜尋字串|替換成（留空即刪除）|替換成換行|上一筆|下一筆|替換這筆|全部替換|取消|替換預覽|無法安全保留時間標記，請調整替換內容。',
    'zh-Hans': '搜索与替换|搜索字符串|替换为（留空删除）|替换为换行|上一个|下一个|替换当前|全部替换|取消|替换预览|无法保留时间标记，请调整替换内容。',
    ja: '検索と置換|検索文字列|置換文字列（空欄で削除）|改行に置換|前へ|次へ|置換|すべて置換|キャンセル|置換プレビュー|時刻を維持できません。置換内容を変更してください。',
    ko: '찾기 및 바꾸기|찾을 문자열|바꿀 문자열 (비우면 삭제)|줄바꿈으로 바꾸기|이전|다음|바꾸기|모두 바꾸기|취소|미리보기|시간을 유지할 수 없습니다.',
    'id-ID': 'Cari dan ganti|Cari|Ganti (kosong untuk menghapus)|Ganti dengan baris baru|Sebelumnya|Berikutnya|Ganti|Ganti semua|Batal|Pratinjau|Waktu tidak dapat dipertahankan.',
    vi: 'Tìm và thay thế|Tìm|Thay bằng (trống để xóa)|Thay bằng xuống dòng|Trước|Tiếp|Thay thế|Thay tất cả|Hủy|Xem trước|Không thể giữ mốc thời gian.',
    en: 'Find and replace|Find text|Replace with (blank deletes)|Replace with line break|Previous|Next|Replace|Replace all|Cancel|Preview|Cannot preserve timing. Check the replacement.'
  };
  const [title, find, replace, newline, prev, next, one, all, cancel, preview, invalid] =
    (labels[document.documentElement.lang] || labels.en).split('|');
  const area = $('lyrics'), trigger = document.createElement('button');
  trigger.id = 'lyricFindOpen'; trigger.type = 'button'; trigger.className = 'ghost small';
  trigger.textContent = title; trigger.title = title + ' (Ctrl+H)';
  area.after(trigger);

  // Map new physical rows back to original logical lines, including sorted LRC.
  function remap(P, rows, parsed, replacements) {
    const output = [], origins = [], groups = new Map();
    parsed.lines.forEach((l,i) => {
      if (!groups.has(l.src)) groups.set(l.src, []);
      groups.get(l.src).push(i);
    });
    function emit(row, ids) { output.push(row); origins.push(ids.slice()); }
    rows.forEach((row,r) => {
      const ids = groups.get(r) || [];
      if (!replacements.has(r)) return emit(row, ids);
      const prefix = row.match(LRC_PREFIX)[0];
      const parts = replacements.get(r).split('\n');
      const tags = prefix.match(/\[\d+:\d+(?:[.:]\d+)?\]/g) || [];
      function split(tag, owners) {
        let pending = tag;
        for (const part of parts) {
          const text = part.trim() ? pending + part : part;
          if (part.trim()) pending = '';
          emit(text, owners);
        }
        if (pending.trim()) output[output.length - 1] = pending;
      }
      if (parts.length === 1) emit(prefix + parts[0], ids);
      else if (tags.length < 2) split(prefix, ids);
      else {
        const rest = ids.slice();
        for (const tag of tags) {
          const m = tag.match(/\[(\d+):(.+)\]/);
          const seconds = +m[1] * 60 + parseFloat(m[2].replace(':','.'));
          const pos = rest.findIndex(i => parsed.lines[i].lrc === seconds);
          if (pos < 0) throw Error(invalid);
          split(tag, rest.splice(pos,1));
        }
      }
    });
    const lyrics = output.join('\n'), after = J.parseLyrics(lyrics).lines;
    const map = parsed.lines.map(() => []);
    after.forEach((line,j) => {
      const ids = origins[line.src];
      const pos = ids.findIndex(i => parsed.lines[i].lrc === line.lrc);
      const i = ids.splice(pos >= 0 ? pos : 0,1)[0];
      if (i == null || (line.lrc != null && parsed.lines[i].lrc !== line.lrc)) throw Error(invalid);
      map[i].push(j);
    });
    if (map.every((ids,i) => ids.length === 1 && ids[0] === i)) return {lyrics};
    const T = P.timing, lineTimes = {}, lineEnds = {}, overrides = {}, selected = new Set(), range = [];
    // Plain pasted lyrics use natural durations. Timed projects preserve the
    // original anchors and divide only the intervals that were split.
    const timed = T.lastDur > 0 || parsed.lines.some((l,i) =>
      l.lrc != null || T.lineTimes?.[i] != null || T.lineEnds?.[i] != null);
    const clock = timed && J.computeTiming(P, parsed, audioLike());
    const plan = timed && J.plan(P, audioLike());
    const lead = P.typeset ? 0.2 : 0;
    let lastDur = 0;
    for (const [key,v] of Object.entries(P.overrides || {})) if (!/^\d+$/.test(key)) overrides[key] = v;
    map.forEach((ids,i) => {
      if (!ids.length) return;
      const first = ids[0], last = ids[ids.length - 1], old = timed && plan.lines[i];
      if (P.overrides?.[i]) overrides[first] = P.overrides[i];
      if (T.lineTimes?.[i] != null) lineTimes[first] = T.lineTimes[i];
      if (T.lineEnds?.[i] != null) lineEnds[last] = T.lineEnds[i];
      if (i === map.length-1 && last === after.length-1) lastDur = T.lastDur || 0;
      if (timed && ids.length > 1) {
        const step = (old.visEnd - old.start) / ids.length;
        if (step < 0.05) throw Error(invalid);
        ids.forEach((j,k) => {
          if (k) lineTimes[j] = old.start + lead + step*k;
          else if (old.lrc == null) lineTimes[j] = clock.starts[i];
        });
        if (last === after.length-1) lastDur = Math.max(0.35,step);
      }
      if (S.selLines.has(i)) ids.forEach(j => selected.add(j));
      if (P.exportRange && i >= P.exportRange.from && i <= P.exportRange.to) range.push(...ids);
    });
    if (timed) {
      const trial = {...P, lyrics, timing:{...T,lineTimes,lineEnds,lastDur}};
      const check = J.computeTiming(trial, {lines:after}, audioLike());
      map.forEach((ids,i) => {
        if (ids.length && (parsed.lines[i].lrc != null || T.lineTimes?.[i] != null) &&
            Math.abs(check.starts[ids[0]] - clock.starts[i]) > 1e-6) throw Error(invalid);
      });
    }
    return {lyrics, overrides, selected, anchor:map[S.lastSelLine]?.[0] ?? -1,
      exportRange:range.length ? {from:range[0],to:range[range.length-1]} : null,
      timing:{...T,lineTimes,lineEnds,lastDur}};
  }

  trigger.onclick = () => {
    if (S.exporting || S.tap || $('lyricFind')) return;
    const P = S.project, rows = area.value.split('\n'), parsed = J.parseLyrics(area.value);
    const sources = [...new Set(parsed.lines.filter(l => !l.interlude).map(l => l.src))].sort((a,b)=>a-b);
    const dlg = document.createElement('dialog');
    dlg.id = 'lyricFind'; dlg.className = 'terms';
    dlg.innerHTML = `<h2>${title}</h2>
      <div class="fr-row"><input id="frQuery" type="text" autofocus placeholder="${find}" aria-label="${find}"></div>
      <div class="fr-row"><input id="frValue" type="text" placeholder="${replace}" aria-label="${replace}">
      <label><input id="frBreak" type="checkbox"> ${newline}</label></div>
      <div class="fr-row"><output aria-live="polite"></output><button id="frPrev">${prev}</button><button id="frNext">${next}</button></div>
      <pre></pre><div class="muted">${preview}</div><pre></pre>
      <footer><button id="frCancel">${cancel}</button><button id="frOne">${one}</button><button id="frAll" class="primary">${all}</button></footer>`;
    document.body.appendChild(dlg);
    const q = $('frQuery'), value = $('frValue'), br = $('frBreak'), status = dlg.querySelector('output');
    const [original, result] = dlg.querySelectorAll('pre');
    const selection = area.value.slice(area.selectionStart, area.selectionEnd);
    if (!selection.includes('\n')) q.value = selection;
    let hits = [], current = 0;
    const replacement = () => br.checked ? '\n' : value.value;
    function show() {
      value.disabled = br.checked;
      status.textContent = (hits.length ? current+1 : 0) + ' / ' + hits.length;
      for (const id of ['frOne','frAll','frNext','frPrev']) $(id).disabled = !hits.length;
      original.replaceChildren(); result.textContent = '';
      if (!hits.length) return;
      const {r, pos} = hits[current], row = rows[r];
      const mark = document.createElement('mark');
      mark.className = 'current'; mark.textContent = q.value;
      original.append(row.slice(0,pos), mark, row.slice(pos+q.value.length));
      result.textContent = row.slice(0,pos) + replacement() + row.slice(pos+q.value.length);
      original.scrollTop = Math.max(0, mark.offsetTop - original.offsetTop - original.clientHeight/2);
      result.scrollTop = original.scrollTop;
    }
    function search() {
      current = 0; hits = [];
      if (q.value) for (const r of sources) {
        const start = rows[r].match(LRC_PREFIX)[0].length;
        for (let pos = rows[r].indexOf(q.value,start); pos >= 0; pos = rows[r].indexOf(q.value,pos+q.value.length))
          hits.push({r,pos});
      }
      show();
    }
    function apply(every) {
      if (!hits.length) return;
      const changes = new Map();
      for (const {r,pos} of every ? hits : [hits[current]]) {
        if (changes.has(r)) continue;
        const start = rows[r].match(LRC_PREFIX)[0].length;
        const body = rows[r].slice(start);
        changes.set(r, every ? body.split(q.value).join(replacement())
          : rows[r].slice(start,pos) + replacement() + rows[r].slice(pos+q.value.length));
      }
      let edit;
      try { edit = remap(P, rows, parsed, changes); }
      catch (err) { status.textContent = invalid; console.error(err); return; }
      if (edit.lyrics === P.lyrics) return dlg.close();
      pause(); clearTimeout(replanTimer);
      const snap = {...JSON.parse(edSnap()), ov:P.overrides || {}, range:P.exportRange || null,
        selected:[...S.selLines], anchor:S.lastSelLine};
      ED.undo.push(JSON.stringify(snap)); if (ED.undo.length > 60) ED.undo.shift(); ED.redo = [];
      const {selected,anchor,...patch} = edit;
      Object.assign(P,patch);
      if (selected) { S.selLines = selected; S.lastSelLine = anchor; }
      area.value = P.lyrics;
      replan(); flushSave(); updateEditBtns(); dlg.close();
    }
    q.oninput = search; value.oninput = br.onchange = show;
    $('frNext').onclick = () => { current = (current+1)%hits.length; show(); };
    $('frPrev').onclick = () => { current = (current+hits.length-1)%hits.length; show(); };
    $('frOne').onclick = () => apply(false); $('frAll').onclick = () => apply(true);
    $('frCancel').onclick = () => dlg.close();
    dlg.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter' && !e.isComposing && e.target === q) $('frNext').click();
      if (e.key === 'Enter' && !e.isComposing && e.target === value) apply(false);
    };
    dlg.onclose = () => dlg.remove();
    dlg.showModal(); search(); q.select();
  };
  area.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyH') { e.preventDefault(); trigger.click(); }
  });
})();
