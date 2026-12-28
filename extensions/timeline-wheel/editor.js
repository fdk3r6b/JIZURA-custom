(() => {
  // Wheel deltas may be pixels, lines or pages depending on the device.
  function pixels(e, value, page) {
    return value * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? page : 1);
  }
  function timelineWheel(e) {
    if (!S.plan || !e.deltaX && !e.deltaY) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const lane = e.currentTarget, view = tlView();
    const dx = pixels(e, e.deltaX, lane.clientWidth || 800);
    const dy = pixels(e, e.deltaY, lane.clientWidth || 800);
    if (e.ctrlKey || e.metaKey) {
      const r = lane.getBoundingClientRect();
      const time = view.off + J.clamp((e.clientX-r.left)/Math.max(1,r.width),0,1)*view.vd;
      tlZoom(Math.exp(-J.clamp(dy || dx,-300,300)*0.0025), time);
    } else {
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      TL.off += delta / Math.max(1,lane.clientWidth) * view.vd;
      tlView();
      drawTimeline();
    }
  }
  for (const id of ['timeline','cameraTrackCanvas']) {
    const lane = $(id);
    if (lane) lane.addEventListener('wheel', timelineWheel, {capture:true, passive:false});
  }

  const preview = $('view');
  const labels = ({
    'zh-Hant':['Ctrl／⌘＋滾輪縮放時間軸','滾輪逐幀移動'],
    'zh-Hans':['Ctrl／⌘＋滚轮缩放时间轴','滚轮逐帧移动'],
    ja:['Ctrl／⌘＋ホイールで拡大縮小','ホイールでコマ送り'],
    ko:['Ctrl／⌘+휠로 확대 및 축소','휠로 프레임 이동'],
    'id-ID':['Ctrl／⌘ + roda untuk zoom','Roda untuk berpindah bingkai'],
    vi:['Ctrl／⌘ + con lăn để thu phóng','Cuộn để chuyển từng khung hình']
  })[document.documentElement.lang] || ['Ctrl/⌘ + wheel to zoom','Scroll to step frames'];
  $('tlIn').title = labels[0];
  preview.title = labels[1];
  let remainder = 0, lastWheel = 0;
  preview.addEventListener('wheel', e => {
    if (!S.plan || S.tap || e.ctrlKey || e.metaKey || !e.deltaY) return;
    e.preventDefault();
    const now = performance.now();
    if (now-lastWheel > 180 || Math.sign(e.deltaY) !== Math.sign(remainder)) remainder = 0;
    lastWheel = now;
    const dy = pixels(e, e.deltaY, preview.clientHeight || 600);
    // A wheel notch advances one frame; small trackpad deltas accumulate.
    let frames;
    if (e.deltaMode === 1 || Math.abs(dy) >= 80) {
      frames = Math.sign(dy) * Math.max(1, Math.round(Math.abs(dy)/100));
      remainder = 0;
    } else {
      remainder += dy;
      frames = Math.trunc(remainder/40);
      remainder -= frames*40;
    }
    if (!frames) return;
    if (S.playing) pause();
    const fps = Math.max(1,S.plan.fps || 24), position = S.t*fps;
    const frame = frames > 0 ? Math.floor(position+1e-6) : Math.ceil(position-1e-6);
    seek((frame+frames)/fps);
    updateTimeUI();
    updateCutInfo();
    drawTimeline();
  }, {passive:false});
})();
