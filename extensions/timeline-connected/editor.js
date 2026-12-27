(() => {
  const track = $('timeline'), eps = .00001;
  let drag = null;
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); };
  const enabled = () => !S.tap && !S.exporting && S.plan && !$('ctPageLyrics')?.hidden;
  const locked = i => i != null && !!S.project.overrides?.[i]?.lock;
  const labels = ({
    'zh-Hant':'請先解鎖片段','zh-Hans':'请先解锁片段', ja:'区間のロックを解除してください',
    ko:'먼저 구간 잠금을 해제하세요','id-ID':'Buka kunci segmen dahulu',vi:'Hãy mở khóa đoạn trước'
  })[document.documentElement.lang] || 'Unlock the clips first';
  const hints = {
    'zh-Hant':'拖曳邊界預設連動，Ctrl／⌘＋拖曳建立空隙',
    'zh-Hans':'拖动边界默认联动，Ctrl／⌘＋拖动创建空隙',
    ja:'境界は連動します。Ctrl／⌘＋ドラッグで空白を作成',
    ko:'경계는 함께 이동합니다. Ctrl／⌘+드래그로 빈 구간 생성',
    'id-ID':'Batas terhubung. Ctrl／⌘ + seret untuk membuat celah',
    vi:'Kéo biên để nối đoạn. Ctrl／⌘ + kéo để tạo khoảng trống',
    en:'Drag boundaries together. Ctrl／⌘ + drag to create a gap'
  };
  const hint=document.querySelector('.tl-hint');
  if (hint) {
    const note=document.createElement('span'); note.className='timeline-connected-hint';
    note.textContent=' · '+(hints[document.documentElement.lang] || hints.en); hint.append(note);
  }
  function gaps(plan = S.plan) {
    const result = [], lines = plan.lines;
    for (let i=0;i+1<lines.length;i++) {
      const a=lines[i], b=lines[i+1];
      if (b.start-a.visEnd > eps) result.push({kind:'line',line:i,start:a.visEnd,end:b.start,plan});
    }
    const byLine = new Map();
    for (const {cut} of lyricItems()) {
      if (!byLine.has(cut.line)) byLine.set(cut.line,[]);
      byLine.get(cut.line).push(cut);
    }
    for (const [line,cuts] of byLine) for (let k=1;k<cuts.length;k++) {
      if (cuts[k].start-cuts[k-1].end > eps)
        result.push({kind:'cut',line,k,start:cuts[k-1].end,end:cuts[k].start,plan});
    }
    return result;
  }
  window.__jzTimelineGaps = gaps;
  const drawCore = drawTimeline;
  drawTimeline = function(...args) {
    const result = drawCore(...args), c=track, ctx=c.getContext('2d'), {vd,off}=tlView();
    const x=t=>(t-off)/vd*c.width, top=c.height*.3, bottom=c.height-8*Math.min(2,devicePixelRatio||1);
    ctx.save();
    for (const g of gaps()) {
      const a=x(g.start), b=x(g.end);
      if (b<0 || a>c.width || b-a<1) continue;
      const cut=J.cutAt(g.plan,(g.start+g.end)/2);
      const selected=!!window.__jzSelectedInterludeCuts?.().includes(cut);
      const dpr=Math.min(2,devicePixelRatio||1);
      ctx.fillStyle=cut?.blankInterlude?'#292d35':'#214443';
      ctx.fillRect(a,top,b-a,bottom-top);
      ctx.save(); ctx.beginPath(); ctx.rect(a,top,b-a,bottom-top); ctx.clip();
      if (b-a>38*dpr) {
        ctx.fillStyle='#a5e2d9'; ctx.font=(11*dpr)+'px sans-serif';
        ctx.textAlign='center'; ctx.textBaseline='middle';
        const label=({'zh-Hant':'間奏','zh-Hans':'间奏',ja:'間奏',ko:'간주',vi:'Gian tấu','id-ID':'Interlude'})[document.documentElement.lang] || 'Interlude';
        ctx.fillText(label,(Math.max(0,a)+Math.min(c.width,b))/2,(top+bottom)/2);
      }
      ctx.restore();
      ctx.strokeStyle=selected?'#f5a50c':'#4dada5'; ctx.lineWidth=(selected?2:1)*dpr;
      ctx.strokeRect(a+.5,top+.5,Math.max(0,b-a-1),bottom-top-1);
    }
    ctx.restore(); return result;
  };
  function handle(e) {
    const under=J.cutAt(S.plan,tlTime(e));
    if (under?.line===-1 && under.layout==='title') return null;
    const r=track.getBoundingClientRect(), y=e.clientY-r.top, {vd,off}=tlView();
    if (y<r.height*.3 || y>r.height-8) return null;
    let best=null, distance=7.5;
    for (let i=0;i<S.plan.lines.length;i++) {
      const ln=S.plan.lines[i], prev=S.plan.lines[i-1];
      for (const [time,h] of [
        [ln.start,{kind:'line',left:i?i-1:null,right:i,
          edge:prev && Math.abs(prev.visEnd-ln.start)<eps?'both':'start'}],
        [ln.visEnd,{kind:'line',left:i,right:i+1<S.plan.lines.length?i+1:null,
          edge:i+1<S.plan.lines.length && Math.abs(ln.visEnd-S.plan.lines[i+1].start)<eps?'both':'end'}]
      ]) {
        const d=Math.abs((time-off)/vd*r.width-(e.clientX-r.left));
        if (d<distance) { distance=d; best=h; }
      }
    }
    for (const ln of S.plan.lines) {
      if (ln.interlude) continue;
      const cuts=lyricLineCuts(ln.index);
      for (let k=1;k<cuts.length;k++) {
        for (const [time,edge] of [[cuts[k].start,'start'],[cuts[k-1].end,'end']]) {
          const d=Math.abs((time-off)/vd*r.width-(e.clientX-r.left));
          if (d<distance) { distance=d; best={kind:'cut',line:ln.index,k,edge}; }
        }
        if (Math.abs(cuts[k].start-cuts[k-1].end)<eps && best?.line===ln.index && best.k===k)
          best.edge='both';
      }
    }
    return best;
  }
  function lineCuts(plan,i) {
    return plan.cuts.filter(c=>c.line===i && J.LAYOUTS[c.layout] && !J.LAYOUTS[c.layout].special);
  }
  function lineMin(plan,i) {
    const ln=plan.lines[i], cuts=lineCuts(plan,i);
    return Math.max(ln.start+.35,cuts.length?cuts[cuts.length-1].start+.22:0);
  }
  function lineMax(plan,i) {
    const ln=plan.lines[i], cuts=lineCuts(plan,i);
    return Math.min(ln.visEnd-.35,cuts.length?cuts[0].end-.22:Infinity);
  }
  track.addEventListener('pointerdown',e=>{
    if (e.button!==0 || !e.isPrimary || !enabled()) return;
    const h=handle(e); if (!h) return;
    stop(e);
    const ids=h.kind==='cut'?[h.line]:[h.left,h.right].filter(i=>i!=null);
    if (ids.some(locked)) { toast(labels); return; }
    const plan=S.plan, P=S.project, rect=track.getBoundingClientRect(), view=tlView();
    let l,r,lo,hi;
    if (h.kind==='cut') {
      const cuts=lineCuts(plan,h.line), a=cuts[h.k-1], b=cuts[h.k];
      if (!a || !b) return;
      l=a.end; r=b.start; lo=a.start+.22; hi=b.end-.22;
    } else {
      l=h.left==null?plan.lines[h.right].start:plan.lines[h.left].visEnd;
      r=h.right==null?l:plan.lines[h.right].start;
      lo=h.left==null?0:lineMin(plan,h.left);
      hi=h.right==null?view.D:lineMax(plan,h.right);
    }
    if (hi<lo) return;
    const anchor=h.edge==='end'?l:r;
    drag={h,plan,P,rect,view,l,r,lo,hi,anchor,id:e.pointerId,x:e.clientX,
      timing:P.timing,overrides:P.overrides,starts:J.computeTiming(P,J.parseLyrics(P.lyrics),audioLike()).starts,
      lead:P.typeset ? .2 : 0,delta:false,signature:'',raf:0,pending:null};
    track.setPointerCapture(e.pointerId); track.focus({preventScroll:true}); pause();
    if (h.kind==='cut') TL.dragCut={line:h.line,k:h.k};
    else {
      TL.drag=h.edge==='end'?h.left:h.right;
      TL.resize={view}; TL.endDrag=h.edge==='end'?{index:h.left}:null;
    }
    track.style.cursor='ew-resize'; drawTimeline();
  },true);
  track.addEventListener('pointermove',e=>{
    if (!drag && enabled()) track.classList.toggle('timeline-edge-hover',!!handle(e));
  },true);
  track.addEventListener('pointerleave',()=>track.classList.remove('timeline-edge-hover'));
  function update(d,e) {
    const {h,plan,P}=d;
    let t=d.anchor+(e.x-d.x)/Math.max(1,d.rect.width)*d.view.vd;
    if (!e.shift) {
      let best=.12, snap=null;
      for (const b of plan.beats||[]) { const dist=Math.abs(b-t); if (dist<best) {best=dist;snap=b;} }
      if (snap!=null) t=snap;
    }
    t=Math.max(d.lo,Math.min(d.hi,t));
    let l=d.l, r=d.r;
    if (h.kind==='line' && h.left==null) l=r=t;
    else if (h.kind==='line' && h.right==null) l=r=t;
    else if (Math.abs(d.r-d.l)<eps) {
      if (!e.ctrl) l=r=t;
      else if (h.edge==='end') { l=t; r=Math.max(d.r,t); }
      else if (h.edge==='start') { r=t; l=Math.min(d.l,t); }
      else if (t<d.l) { l=t; r=d.r; }
      else { l=d.l; r=t; }
    } else if (h.edge==='end') { l=t; r=Math.max(d.r,t); }
    else { r=t; l=Math.min(d.l,t); }
    // Keep both adjacent cuts above their minimum when a boundary crosses a gap.
    l=Math.max(d.lo,Math.min(d.hi,l)); r=Math.max(l,Math.min(d.hi,r));
    const sig=l.toFixed(6)+'/'+r.toFixed(6);
    if (sig===d.signature) return;
    d.signature=sig;
    if (Math.abs(l-d.l)<eps && Math.abs(r-d.r)<eps) {
      P.timing=d.timing; P.overrides=d.overrides; d.delta=false; replan(); return;
    }
    d.delta=true;
    const timing={...d.timing,lineTimes:Object.fromEntries(d.starts.entries()),lineEnds:{...d.timing.lineEnds}};
    const overrides={...d.overrides};
    function setLine(i,start,end,isLeft=false) {
      if (i==null) return;
      const ln=plan.lines[i], cuts=lineCuts(plan,i), old=overrides[i]||{};
      if (start!==ln.start) timing.lineTimes[i]=start+d.lead;
      if (i===plan.lines.length-1) timing.lastDur=end-start;
      else if (isLeft && h.right!=null) {
        if (Math.abs(l-r)<eps) delete timing.lineEnds[i];
        else timing.lineEnds[i]=end;
      } else if (end!==ln.visEnd) timing.lineEnds[i]=end;
      if (!ln.interlude && cuts.length) {
        const ct={...old.cutTime}, cg={...old.cutGap};
        for (let k=1;k<cuts.length;k++) {
          ct[k]=cuts[k].start-start;
          cg[k]=Math.max(0,cuts[k].start-cuts[k-1].end);
        }
        const snap=old.keptCuts || J.lineSnapshot(plan,i);
        overrides[i]={...old,keptCuts:snap,cutTime:ct,cutGap:cg};
      }
    }
    if (h.kind==='line') {
      if (h.left!=null) setLine(h.left,plan.lines[h.left].start,l,true);
      if (h.right!=null) setLine(h.right,r,plan.lines[h.right].visEnd);
    } else {
      const ln=plan.lines[h.line], cuts=lineCuts(plan,h.line), old=overrides[h.line]||{};
      const ct={...old.cutTime}, cg={...old.cutGap};
      for (let k=1;k<cuts.length;k++) {
        ct[k]=cuts[k].start-ln.start; cg[k]=Math.max(0,cuts[k].start-cuts[k-1].end);
      }
      ct[h.k]=r-ln.start; cg[h.k]=r-l;
      overrides[h.line]={...old,keptCuts:old.keptCuts || J.lineSnapshot(plan,h.line),cutTime:ct,cutGap:cg};
    }
    P.timing=timing; P.overrides=overrides; replan();
  }
  function run(d) {
    if (d.raf) cancelAnimationFrame(d.raf);
    d.raf=0;
    if (d.pending) { const p=d.pending; d.pending=null; update(d,p); }
  }
  track.addEventListener('pointermove',e=>{
    if (!drag || e.pointerId!==drag.id) return;
    stop(e); const d=drag;
    if (!d.started && Math.abs(e.clientX-d.x)<3) return;
    if (!d.started) { remember(); d.started=true; }
    d.pending={x:e.clientX,shift:e.shiftKey,ctrl:e.ctrlKey||e.metaKey};
    if (!d.raf) d.raf=requestAnimationFrame(()=>run(d));
  },true);
  function finish(e,cancel) {
    if (!drag || e.pointerId!==drag.id) return;
    stop(e); const d=drag;
    if (!cancel && d.started) {
      d.pending={x:e.clientX,shift:e.shiftKey,ctrl:e.ctrlKey||e.metaKey}; run(d);
    } else if (d.raf) cancelAnimationFrame(d.raf);
    drag=null; TL.drag=-1; TL.resize=null; TL.endDrag=null; TL.dragCut=null;
    track.style.cursor='pointer';
    if (track.hasPointerCapture(d.id)) track.releasePointerCapture(d.id);
    if (cancel && d.started) { d.P.timing=d.timing; d.P.overrides=d.overrides; replan(); }
    else if (d.delta) { if (S.t>S.plan.duration) seek(S.plan.duration); commit(); flushSave(); renderLines(); }
    drawTimeline();
  }
  track.addEventListener('pointerup',e=>finish(e,false),true);
  track.addEventListener('pointercancel',e=>finish(e,true),true);
  track.addEventListener('lostpointercapture',e=>finish(e,true),true);
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && drag) {
      const d=drag; finish({pointerId:d.id,preventDefault(){},stopImmediatePropagation(){}},true);
      stop(e);
    }
  },true);
})();
