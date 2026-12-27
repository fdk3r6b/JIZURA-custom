(() => {
  const labels = ({
    'zh-Hant':['刪除歌詞','已刪除歌詞','請先解鎖選取的歌詞','無法安全對應歌詞，請先編輯該行'],
    'zh-Hans':['删除歌词','已删除歌词','请先解锁所选歌词','无法安全对应歌词，请先编辑该行'],
    ja:['歌詞を削除','歌詞を削除しました','ロックを解除してください','歌詞を安全に特定できません'],
    ko:['가사 삭제','가사를 삭제했습니다','잠금을 해제하세요','가사를 확인할 수 없습니다'],
    'id-ID':['Hapus lirik','Lirik dihapus','Buka kunci lirik dahulu','Lirik tidak dapat dipetakan dengan aman'],
    vi:['Xóa lời','Đã xóa lời','Hãy mở khóa lời trước','Không thể xác định chính xác lời']
  })[document.documentElement.lang] || ['Delete lyrics','Lyrics deleted','Unlock the lyrics first','Cannot safely match the lyric text'];
  window.__jzDeleteLyricLabel = labels[0];
  function fragmentTokens(row, text) {
    const prefix = (row.match(LRC_PREFIX) || [''])[0];
    let body = row.slice(prefix.length).split('|')[0].trim();
    if (body.length > 1 && body.endsWith('!')) body = body.slice(0,-1).trimEnd();
    const marks = new Set(), emphasis = new Set();
    for (const m of body.matchAll(/\*([^*]+)\*/g)) {
      marks.add(m.index); marks.add(m.index + m[0].length - 1);
      for (let i=m.index+1;i<m.index+m[0].length-1;i++) emphasis.add(i);
    }
    const tokens = [];
    for (let i=0;i<body.length;i++) {
      const ch = body[i];
      if (!marks.has(i) && ch !== '/' && !/\s/.test(ch)) tokens.push({ch,em:emphasis.has(i)});
    }
    if (tokens.map(t=>t.ch).join('') !== text.replace(/\s/g,'')) throw Error('text');
    return tokens;
  }
  function markedText(text, tokens) {
    let out = '', on = false, i = 0;
    for (const ch of text.split('')) {
      if (/\s/.test(ch)) { out += ch; continue; }
      const em = tokens[i++]?.em || false;
      if (em !== on) { out += '*'; on = em; }
      out += ch;
    }
    return out + (on ? '*' : '');
  }
  function deleteLyrics(line, k) {
    if (S.tap || S.exporting || !S.plan) return;
    const items = lyricItems(), target = k == null ? null : line+'.'+k;
    const selection = S.selLines;
    const useSelection = line == null || (target && selection.cutKeys ? selection.cutKeys.has(target) : selection.has(line));
    const whole = new Set(), cuts = new Set();
    if (useSelection) {
      if (selection.cutKeys) for (const key of selection.cutKeys) cuts.add(key);
      else for (const i of selection) whole.add(i);
    } else if (target) cuts.add(target);
    else if (line != null) whole.add(line);
    if (!whole.size && !cuts.size) return;
    const affected = new Set([...whole, ...[...cuts].map(key=>+key.split('.')[0])]);
    if ([...affected].some(i=>S.project.overrides?.[i]?.lock)) return toast(labels[2]);
    const P = S.project, parsed = J.parseLyrics(P.lyrics), rows = String(P.lyrics).replace(/\r/g,'').split('\n');
    const clock = J.computeTiming(P,parsed,audioLike());
    const byRow = new Map(), byLine = new Map();
    parsed.lines.forEach((l,i) => {
      if (!byRow.has(l.src)) byRow.set(l.src,[]);
      byRow.get(l.src).push(i);
    });
    for (const item of items) {
      if (!byLine.has(item.cut.line)) byLine.set(item.cut.line,[]);
      byLine.get(item.cut.line).push(item);
    }
    const output = [], origins = [], fragments = new Map();
    function emit(row, ids, fragment) {
      output.push(row); origins.push(ids);
      if (fragment) fragments.set(output.length-1,fragment);
    }
    try {
      rows.forEach((row,r) => {
        const ids = byRow.get(r) || [];
        if (!ids.some(i=>affected.has(i))) return emit(row,ids.slice());
        const prefix = (row.match(LRC_PREFIX) || [''])[0];
        const tags = prefix.match(/\[\d+:\d+(?:[.:]\d+)?\]/g) || [];
        const body = row.slice(prefix.length);
        const unused = tags.slice();
        for (const i of ids) {
          const ln = parsed.lines[i];
          let tag = '';
          if (ln.lrc != null) {
            const ti = unused.findIndex(t => {
              const m=t.match(/\[(\d+):(.+)\]/);
              return +m[1]*60 + parseFloat(m[2].replace(':','.')) === ln.lrc;
            });
            if (ti < 0) throw Error('tag');
            tag = unused.splice(ti,1)[0];
          }
          if (whole.has(i)) continue;
          const lineItems = byLine.get(i) || [];
          if (!lineItems.some(t=>cuts.has(t.key))) { emit(tag+body,[i]); continue; }
          if (lineItems.some(t=>t.cut.recap && cuts.has(t.key))) continue;
          const tokens = fragmentTokens(row,ln.text);
          const snaps = J.lineSnapshot(S.plan,i);
          if (!snaps) throw Error('snapshot');
          let cursor = 0;
          const plain = ln.text.replace(/\s/g,'');
          let first = true;
          for (let k=0;k<lineItems.length;k++) {
            const item = lineItems[k], cut = item.cut;
            if (cut.recap) continue;
            const part = String(cut.utext || '').replace(/\s/g,'');
            if (!part || plain.slice(cursor,cursor+part.length) !== part) throw Error('cut');
            const partTokens = tokens.slice(cursor,cursor+part.length);
            cursor += part.length;
            if (cuts.has(item.key)) continue;
            let text = markedText(cut.utext,partTokens);
            if (first && ln.impact) text += '!';
            if (first && ln.note) text += ' | ' + ln.note;
            emit(tag+text,[i],{old:i,k,cut,snap:snaps[k]});
            first = false;
          }
          if (cursor !== plain.length) throw Error('length');
        }
      });
      const lyrics = output.join('\n'), after = J.parseLyrics(lyrics).lines;
      const timing = P.timing, lineTimes = {}, lineEnds = {}, overrides = {};
      for (const [key,v] of Object.entries(P.overrides || {})) if (!/^\d+$/.test(key)) overrides[key] = v;
      const mapped = [], remaining = origins.map(ids=>ids.slice());
      const lead = P.typeset ? 0.2 : 0;
      after.forEach((ln,j) => {
        const ids = remaining[ln.src];
        const at = ids.findIndex(i=>parsed.lines[i].lrc === ln.lrc);
        const i = ids.splice(at >= 0 ? at : 0,1)[0];
        if (i == null) throw Error('mapping');
        const f = fragments.get(ln.src), old = S.plan.lines[i], ov = P.overrides?.[i];
        if (!old) throw Error('line');
        mapped.push(i);
        lineTimes[j] = f ? f.cut.start + lead : clock.starts[i];
        const end = f ? f.cut.end : old.visEnd;
        lineEnds[j] = end;
        if (f) {
          const copy = {...(ov || {})};
          for (const key of ['cuts','cutTime','cutGap','cutTech','cutLayouts','cutQuiet','keptCuts','lockedCuts','lockedSeed','keptInter']) delete copy[key];
          for (const key of ['cutTech','cutLayouts','cutQuiet']) if (ov?.[key]?.[f.k] != null) copy[key] = {0:ov[key][f.k]};
          copy.single = true;
          copy.keptCuts = [{...f.snap,utext:ln.text,recap:false}];
          overrides[j] = copy;
        } else if (ov) overrides[j] = ov;
      });
      const last = after.length - 1;
      const lastDur = last >= 0 ? Math.max(0.35,lineEnds[last] - (lineTimes[last] - lead)) : 0;
      const nextTiming = {...timing,lineTimes,lineEnds,lastDur};
      const check = J.computeTiming({...P,lyrics,timing:nextTiming},{lines:after},audioLike());
      if (check.starts.some((t,j)=>Math.abs(t-lineTimes[j])>1e-6)) throw Error('timing');
      const range = P.exportRange && mapped.map((i,j)=>i>=P.exportRange.from && i<=P.exportRange.to ? j : -1).filter(j=>j>=0);
      remember();
      P.lyrics = lyrics; P.timing = nextTiming; P.overrides = overrides;
      P.exportRange = range?.length ? {from:range[0],to:range[range.length-1]} : null;
      S.selLines = new Set(); S.lastSelLine = -1;
      $('lyrics').value = lyrics;
      replan(); commit(); flushSave(); toast(labels[1]);
    } catch (err) { toast(labels[3]); }
  }
  window.__jzDeleteLyrics = deleteLyrics;
  document.addEventListener('keydown', e => {
    if (e.key !== 'Delete' || e.ctrlKey || e.metaKey || e.altKey || e.isComposing ||
        document.querySelector('dialog[open], #styleMenu:not([hidden])') || !$('ctPageLyrics') || $('ctPageLyrics').hidden ||
        e.target?.isContentEditable || e.target?.closest?.('input,textarea,select') || !S.selLines.size) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) deleteLyrics(null,null);
  },true);
})();
