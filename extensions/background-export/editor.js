(() => {
  if (!window.J || J.__backgroundExportR310) return;
  J.__backgroundExportR310 = true;

  // MessageChannel yields to the browser without the background timer clamp.
  const channel = typeof MessageChannel === 'function' ? new MessageChannel() : null;
  const pendingYields = [];
  if (channel) {
    channel.port1.onmessage = () => {
      const resume = pendingYields.shift();
      if (resume) resume();
    };
  }
  J.exportYield = () => {
    // When the user is previewing, wait for a paint so the playhead and canvas
    // get a frame between export frames. Hidden pages use MessageChannel instead
    // because requestAnimationFrame is suspended there.
    if (!document.hidden && S.playing && typeof requestAnimationFrame === 'function') {
      return new Promise(resolve => requestAnimationFrame(() => resolve()));
    }
    return channel
      ? new Promise(resolve => { pendingYields.push(resolve); channel.port2.postMessage(0); })
      : new Promise(resolve => setTimeout(resolve, 0));
  };

  const timeoutCopy = {
    'zh-Hant': '編碼器沒有回應', 'zh-Hans': '编码器没有响应',
    ja: 'エンコーダーが応答しません', ko: '인코더가 응답하지 않습니다',
    en: 'The encoder stopped responding', 'id-ID': 'Encoder tidak merespons',
    vi: 'Bộ mã hóa không phản hồi'
  };
  const cancelCopy = {
    'zh-Hant': '已取消', 'zh-Hans': '已取消', ja: 'キャンセルしました',
    ko: '취소했습니다', en: 'Canceled', 'id-ID': 'Dibatalkan', vi: 'Đã hủy'
  };
  J.waitExportEncoder = (encoder, limit, signal) => new Promise((resolve, reject) => {
    let settled = false, timer = 0;
    const cleanup = () => {
      encoder.removeEventListener('dequeue', onDequeue);
      encoder.removeEventListener('jizura-export-error', onError);
      if (signal) signal.removeEventListener('abort', onAbort);
      if (timer) clearTimeout(timer);
    };
    const finish = error => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error); else resolve();
    };
    const onDequeue = () => {
      if (encoder.encodeQueueSize <= limit || encoder.state === 'closed') finish();
    };
    const onError = () => finish();
    const onAbort = () => finish(new Error(cancelCopy[document.documentElement.lang] || cancelCopy.en));
    if (typeof encoder.addEventListener !== 'function') {
      J.exportYield().then(resolve);
      return;
    }
    encoder.addEventListener('dequeue', onDequeue);
    encoder.addEventListener('jizura-export-error', onError);
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    if (signal && signal.aborted) { onAbort(); return; }
    onDequeue();
    if (!settled) {
      const message = timeoutCopy[document.documentElement.lang] || timeoutCopy.en;
      timer = setTimeout(() => finish(new Error(message)), 30000);
    }
  });

  // Ask WebCodecs to prefer a hardware encoder. Keep the existing automatic and
  // software candidates behind it so machines without a working GPU still export.
  const videoAttempts = J.videoAttempts;
  J.videoAttempts = async (...args) => {
    const attempts = await videoAttempts(...args);
    if (!attempts.length || typeof VideoEncoder === 'undefined') return attempts;
    const first = attempts[0];
    const cfg = Object.assign({}, first.cfg, { hardwareAcceleration: 'prefer-hardware' });
    try {
      const support = await VideoEncoder.isConfigSupported(cfg);
      if (support && support.supported) {
        return [Object.assign({}, first, { cfg: support.config || cfg, hw: 'prefer-hardware' }), ...attempts];
      }
    } catch (e) {}
    return attempts;
  };

  // The capability note used to say to keep the tab open. Switching windows is
  // now fine; closing the page still stops an in-browser export.
  if (typeof codecNote === 'function') {
    const originalCodecNote = codecNote;
    const keepOpenCopy = {
      'zh-Hant': ['匯出期間請勿關閉此分頁。', '匯出時可切換其他視窗；請勿關閉此頁。'],
      'zh-Hans': ['导出期间请不要关闭此标签页。', '导出时可切换到其他窗口；请勿关闭此页面。'],
      ja: ['書き出し中はタブを開いたままにしてください。', '書き出し中は別のウィンドウに切り替えられます。このページは閉じずにおいてください。'],
      ko: ['내보내는 동안 탭을 열어 두세요.', '내보내는 동안 다른 창으로 전환할 수 있습니다. 이 페이지는 닫지 마세요.'],
      en: ['Keep this tab open during export.', 'You can switch to another window during export; keep this page open.'],
      'id-ID': ['Biarkan tab ini tetap terbuka selama ekspor.', 'Anda dapat berpindah jendela saat ekspor; jangan tutup halaman ini.'],
      vi: ['Giữ tab này mở trong khi xuất.', 'Bạn có thể chuyển sang cửa sổ khác khi xuất; đừng đóng trang này.']
    };
    codecNote = async (...args) => {
      await originalCodecNote(...args);
      const el = $('codecNote'), pair = keepOpenCopy[document.documentElement.lang];
      if (el && pair) el.textContent = el.textContent.replace(pair[0], pair[1]);
    };
  }
})();
