(() => {
  'use strict';

  const timeline = $('timeline');
  if (!timeline || timeline.dataset.cameraTrackHook !== 'v1') {
    console.error('[camera-track] timeline hook is missing; rebuild against the updated core.');
    return;
  }
  const stage = timeline.closest('.col-stage');
  const timelineBar = stage && stage.querySelector('.tl-bar');
  const cutInfo = $('cutInfo'), cutPicker = $('cutPick');
  if (!stage || !timelineBar || !cutInfo || !cutPicker) {
    console.error('[camera-track] subtitle workspace anchors are missing; rebuild against the updated core.');
    return;
  }

  const TXT = {
    'zh-Hant': {
      title:'畫面軌', lyricTab:'字幕軌與參數', studioTab:'畫面編輯室', sensitivity:'節奏敏感度', sensitivityHint:'依偵測到的節奏自動切分；拖動時即時重切，數值越高區塊越細。', sensitivityAudio:'請先載入歌曲並完成節奏偵測', sensitivityNext:'已依目前敏感度即時重切區塊。', spaceMode:'留白位置', spaceOptions:['不留白','中央留白','左側留白','右側留白','上方留白','下方留白'], spaceHint:'拖曳留白框線即可調整尺寸，背景仍維持全畫面。', random:'隨機編排', merge:'合併', enabled:'啟用畫面軌', accentHint:'節拍點綴與分段共用同一組音訊拍點，只在該區塊內觸發；每四拍從區塊第一個拍點起算。',
      move:'鏡頭', comp:'構圖', accent:'節拍點綴', pulse:'點綴時機', trans:'入場', strength:'強度', speed:'速度', transDur:'入場時間', selected:'已選', empty:'先載入歌曲偵測節奏，畫面軌便會自動建立區塊', noBeat:'請先載入歌曲或設定 BPM，再依節奏建立區塊', noSel:'點選分段；Ctrl/⌘ 跳選、Shift 連選', copied:'已複製樣式', pasted:'已套用樣式', needAdjacent:'請選取相鄰分段，或選一段再按合併', status:'目前位置',
      mixed:'混合', none:'無', moveOpts:['無','推近','拉遠','左移','右移','環繞','手持晃動','甩鏡'], compOpts:['原畫面','左右雙格','上下雙格','四格','左右鏡像'], accentOpts:['無','閃光','震動','縮放脈衝','故障切片'], pulseOpts:['每區開頭','每一拍','每四拍（段內起算）'], transOpts:['直接切換','縮放入場','擦入','分割入場','閃光入場'], randStyles:['電影感','強節奏','圖像感'], ctxCopy:'複製樣式', ctxPaste:'貼上樣式', sectionRow:'分段', segmentRow:'分段', hint:'依拍點與音訊強度自動分段；拖曳邊界調整長度，雙擊可再切分。',
    },
    'zh-Hans': {
      title:'画面轨', lyricTab:'字幕轨与参数', studioTab:'画面编辑室', sensitivity:'节奏敏感度', sensitivityHint:'根据检测到的节奏自动切分；拖动时即时重切，数值越高区块越细。', sensitivityAudio:'请先载入歌曲并完成节奏检测', sensitivityNext:'已按当前敏感度即时重切区块。', spaceMode:'留白位置', spaceOptions:['不留白','中央留白','左侧留白','右侧留白','上方留白','下方留白'], spaceHint:'拖动留白边框即可调整尺寸，背景保持全画面。', random:'随机编排', merge:'合并', enabled:'启用画面轨', accentHint:'节拍点缀与分段共用同一组音频拍点，只在该区块内触发；每四拍从区块第一个拍点起算。',
      move:'镜头', comp:'构图', accent:'节拍点缀', pulse:'点缀时机', trans:'入场', strength:'强度', speed:'速度', transDur:'入场时间', selected:'已选', empty:'先载入歌曲检测节奏，画面轨道会自动建立区块', noBeat:'请先载入歌曲或设置 BPM，再按节奏建立区块', noSel:'点击分段；Ctrl/⌘ 跳选、Shift 连选', copied:'已复制样式', pasted:'已应用样式', needAdjacent:'请选择相邻分段，或选中一段后按合并', status:'当前位置',
      mixed:'混合', none:'无', moveOpts:['无','推近','拉远','左移','右移','环绕','手持晃动','甩镜'], compOpts:['原画面','左右双格','上下双格','四格','左右镜像'], accentOpts:['无','闪光','震动','缩放脉冲','故障切片'], pulseOpts:['每区开头','每一拍','每四拍（段内起算）'], transOpts:['直接切换','缩放入场','擦入','分割入场','闪光入场'], randStyles:['电影感','强节奏','图像感'], ctxCopy:'复制样式', ctxPaste:'粘贴样式', sectionRow:'外层分段', segmentRow:'拍点子段', hint:'根据拍点与音频强度自动分段；拖动边界调整长度，双击切分。',
    },
    ja: {
      title:'画面トラック', lyricTab:'字幕トラック・パラメーター', studioTab:'画面編集室', sensitivity:'リズム感度', sensitivityHint:'検出したリズムに合わせて自動分割します。ドラッグ中に即時再分割し、数値が高いほど細かくなります。', sensitivityAudio:'曲を読み込み、リズムを検出してください', sensitivityNext:'感度に合わせて区間を再分割しました。', spaceMode:'余白位置', spaceOptions:['余白なし','中央に余白','左側に余白','右側に余白','上に余白','下に余白'], spaceHint:'点線の境界をドラッグして余白の大きさを調整できます。背景は全画面のままです。', random:'ランダム構成', merge:'結合', enabled:'画面トラックを有効にする', accentHint:'アクセントと分割は同じ検出拍を使用し、区間内だけで再生します。4拍ごとは区間の最初の拍から数えます。',
      move:'カメラ', comp:'構図', accent:'拍アクセント', pulse:'アクセントのタイミング', trans:'開始', strength:'強さ', speed:'速度', transDur:'開始時間', selected:'選択', empty:'曲を読み込むとリズムに合わせて区間を自動生成します', noBeat:'曲を読み込むか BPM を設定してください', noSel:'上段は区間、下段は拍ごとの小区間を選択。Ctrl/⌘ で追加、Shift で範囲選択', copied:'スタイルをコピーしました', pasted:'スタイルを適用しました', needAdjacent:'隣接する区間を選択してください', status:'現在位置',
      mixed:'混在', none:'なし', moveOpts:['なし','ズームイン','ズームアウト','左へ移動','右へ移動','回り込み','手持ち揺れ','振り切り'], compOpts:['通常','左右2分割','上下2分割','4分割','左右ミラー'], accentOpts:['なし','フラッシュ','揺れ','ズームヒット','スライスグリッチ'], pulseOpts:['区間の開始','毎拍','4拍ごと（区間内で計測）'], transOpts:['カット','ズームイン','ワイプ','分割','フラッシュ'], randStyles:['シネマ','ビート','グラフィック'], ctxCopy:'スタイルをコピー', ctxPaste:'スタイルを貼り付け', sectionRow:'外側', segmentRow:'拍の小区間', hint:'拍と音量に合わせて区間を生成します。',
    },
    ko: {
      title:'화면 트랙', lyricTab:'자막 트랙 및 설정', studioTab:'화면 편집실', sensitivity:'리듬 민감도', sensitivityHint:'감지된 리듬에 맞춰 자동 분할합니다. 드래그 중 즉시 다시 나누며 값이 높을수록 더 세밀해집니다.', sensitivityAudio:'먼저 곡을 불러와 리듬을 감지하세요', sensitivityNext:'현재 민감도에 맞춰 구간을 다시 나눴습니다.', spaceMode:'여백 위치', spaceOptions:['여백 없음','중앙 여백','왼쪽 여백','오른쪽 여백','위쪽 여백','아래쪽 여백'], spaceHint:'점선 경계를 드래그해 여백 크기를 조절할 수 있습니다. 배경은 전체 화면을 유지합니다.', random:'랜덤 구성', merge:'병합', enabled:'화면 트랙 사용', accentHint:'강조와 분할은 같은 감지 박자를 사용하며 해당 구간에서만 재생됩니다. 4박 주기는 구간의 첫 박부터 셉니다.',
      move:'카메라', comp:'구도', accent:'박자 강조', pulse:'강조 시점', trans:'진입', strength:'강도', speed:'속도', transDur:'진입 시간', selected:'선택됨', empty:'곡을 불러오면 감지된 리듬에 맞춰 구간을 자동으로 만듭니다', noBeat:'곡을 불러오거나 BPM을 설정하세요', noSel:'위쪽은 구간, 아래쪽은 박자 세부 구간을 선택 · Ctrl/⌘ 추가 · Shift 범위 선택', copied:'스타일을 복사했습니다', pasted:'스타일을 적용했습니다', needAdjacent:'인접한 구간을 선택하세요', status:'현재 위치',
      mixed:'혼합', none:'없음', moveOpts:['없음','줌 인','줌 아웃','왼쪽 이동','오른쪽 이동','회전 이동','핸드헬드 흔들림','빠른 팬'], compOpts:['원본','좌우 2분할','상하 2분할','4분할','좌우 미러'], accentOpts:['없음','플래시','흔들림','줌 히트','슬라이스 글리치'], pulseOpts:['구간 시작','매 박자','4박마다(구간 기준)'], transOpts:['컷','줌 인','와이프','분할','플래시'], randStyles:['시네마틱','비트','그래픽'], ctxCopy:'스타일 복사', ctxPaste:'스타일 붙여넣기', sectionRow:'외부 구간', segmentRow:'박자 세부 구간', hint:'박자와 음량에 맞춰 구간을 생성합니다.',
    },
    'id-ID': {
      title:'Track visual', lyricTab:'Track subtitle & pengaturan', studioTab:'Studio visual', sensitivity:'Sensitivitas ritme', sensitivityHint:'Segmen dibuat otomatis mengikuti ketukan yang terdeteksi. Tarik untuk membagi ulang langsung; nilai lebih tinggi menghasilkan segmen yang lebih rapat.', sensitivityAudio:'Muat lagu terlebih dahulu agar ketukan dapat dideteksi', sensitivityNext:'Segmen diperbarui mengikuti sensitivitas.', spaceMode:'Posisi ruang kosong', spaceOptions:['Tanpa ruang kosong','Tengah','Kiri','Kanan','Atas','Bawah'], spaceHint:'Seret garis batas untuk mengubah ukuran ruang kosong. Latar tetap memenuhi layar.', random:'Acak susunan', merge:'Gabung', enabled:'Aktifkan track visual', accentHint:'Aksen dan segmen memakai ketukan terdeteksi yang sama dan hanya aktif di segmennya. Hitungan 4 ketukan dimulai dari ketukan pertama segmen.',
      move:'Kamera', comp:'Komposisi', accent:'Aksen ketukan', pulse:'Waktu aksen', trans:'Masuk', strength:'Kekuatan', speed:'Kecepatan', transDur:'Durasi masuk', selected:'Dipilih', empty:'Muat lagu untuk mendeteksi ketukan dan membuat segmen otomatis', noBeat:'Muat lagu atau atur BPM terlebih dahulu', noSel:'Baris atas memilih segmen utama, baris bawah memilih subsegmen ketukan · Ctrl/⌘ tambah · Shift rentang', copied:'Gaya disalin', pasted:'Gaya diterapkan', needAdjacent:'Pilih segmen yang bersebelahan', status:'Posisi kini',
      mixed:'Campuran', none:'Tidak ada', moveOpts:['Tidak ada','Zoom masuk','Zoom keluar','Geser kiri','Geser kanan','Orbit','Goyang kamera','Pan cepat'], compOpts:['Asli','Dua panel kiri-kanan','Dua panel atas-bawah','Empat panel','Cermin kiri-kanan'], accentOpts:['Tidak ada','Kilat','Goyang','Hentakan zoom','Glitch irisan'], pulseOpts:['Awal segmen','Setiap ketukan','Setiap 4 ketukan (dari awal segmen)'], transOpts:['Potong','Zoom masuk','Sapuan','Pecah panel','Kilat'], randStyles:['Sinematik','Beat kuat','Grafis'], ctxCopy:'Salin gaya', ctxPaste:'Tempel gaya', sectionRow:'Segmen utama', segmentRow:'Subsegmen ketukan', hint:'Segmen mengikuti ketukan dan energi audio.',
    },
    vi: {
      title:'Rãnh hình ảnh', lyricTab:'Rãnh phụ đề và thông số', studioTab:'Phòng chỉnh sửa hình ảnh', sensitivity:'Độ nhạy nhịp', sensitivityHint:'Các đoạn tự chia theo nhịp đã phát hiện. Kéo để chia lại ngay; giá trị cao tạo các đoạn ngắn hơn.', sensitivityAudio:'Hãy tải bài hát để phát hiện nhịp trước', sensitivityNext:'Đã chia lại các đoạn theo độ nhạy hiện tại.', spaceMode:'Vị trí khoảng trống', spaceOptions:['Không để trống','Ở giữa','Bên trái','Bên phải','Phía trên','Phía dưới'], spaceHint:'Kéo đường viền để điều chỉnh kích thước khoảng trống. Nền vẫn phủ toàn màn hình.', random:'Tạo chuỗi ngẫu nhiên', merge:'Gộp', enabled:'Bật rãnh hình ảnh', accentHint:'Điểm nhấn và phân đoạn dùng cùng nhịp đã phát hiện, chỉ chạy trong đoạn đang chọn. Nhịp 4 lần bắt đầu từ phách đầu tiên của đoạn.',
      move:'Máy quay', comp:'Bố cục', accent:'Nhấn theo nhịp', pulse:'Thời điểm nhấn', trans:'Mở đầu', strength:'Cường độ', speed:'Tốc độ', transDur:'Thời lượng mở đầu', selected:'Đã chọn', empty:'Tải bài hát để tự động tạo các đoạn theo nhịp đã phát hiện', noBeat:'Hãy tải bài hát hoặc đặt BPM trước', noSel:'Hàng trên chọn đoạn chính, hàng dưới chọn đoạn nhịp nhỏ · Ctrl/⌘ thêm · Shift chọn liên tiếp', copied:'Đã sao chép kiểu', pasted:'Đã áp dụng kiểu', needAdjacent:'Hãy chọn các đoạn liền kề', status:'Vị trí hiện tại',
      mixed:'Khác nhau', none:'Không', moveOpts:['Không','Phóng to','Thu nhỏ','Lia trái','Lia phải','Quay quanh','Rung máy','Lia nhanh'], compOpts:['Gốc','Chia đôi trái-phải','Chia đôi trên-dưới','Bốn ô','Đối xứng trái-phải'], accentOpts:['Không','Chớp sáng','Rung','Nhấn zoom','Lỗi lát cắt'], pulseOpts:['Đầu mỗi đoạn','Mỗi phách','Mỗi 4 phách (tính từ đầu đoạn)'], transOpts:['Cắt thẳng','Zoom vào','Lau khung','Tách khung','Chớp sáng'], randStyles:['Điện ảnh','Nhịp mạnh','Đồ họa'], ctxCopy:'Sao chép kiểu', ctxPaste:'Dán kiểu', sectionRow:'Đoạn chính', segmentRow:'Đoạn nhịp nhỏ', hint:'Các đoạn theo nhịp và năng lượng âm thanh.',
    },
    en: {
      title:'Visual track', lyricTab:'Subtitle track & parameters', studioTab:'Visual studio', sensitivity:'Rhythm sensitivity', sensitivityHint:'Sections follow detected beats automatically. Drag to rebuild them live; higher values create finer sections.', sensitivityAudio:'Load a song to detect its rhythm first', sensitivityNext:'Sections rebuilt for the current sensitivity.', spaceMode:'Empty space', spaceOptions:['None','Center','Left','Right','Top','Bottom'], spaceHint:'Drag the dashed boundary to resize the empty area. The background remains full-screen.', random:'Random sequence', merge:'Merge', enabled:'Enable visual track', accentHint:'Accents and section cuts use the same detected beat list. Accents only run inside the selected section, and every four beats count from its first beat.',
      move:'Camera', comp:'Composition', accent:'Beat accent', pulse:'Accent timing', trans:'Entrance', strength:'Strength', speed:'Speed', transDur:'Entrance time', selected:'Selected', empty:'Load a song and sections will be created from its detected rhythm', noBeat:'Load a song or set BPM first', noSel:'Click a section · Ctrl/⌘ add · Shift range', copied:'Style copied', pasted:'Style applied', needAdjacent:'Select adjacent segments to merge', status:'Playhead',
      mixed:'Mixed', none:'None', moveOpts:['None','Push in','Pull out','Pan left','Pan right','Orbit','Handheld shake','Whip pan'], compOpts:['Original','Two panels side by side','Two panels stacked','Four panels','Mirror split'], accentOpts:['None','Flash','Shake','Zoom hit','Slice glitch'], pulseOpts:['Section start','Every beat','Every 4 beats (from section start)'], transOpts:['Cut','Zoom in','Wipe','Split reveal','Flash'], randStyles:['Cinematic','Beat driven','Graphic'], ctxCopy:'Copy style', ctxPaste:'Paste style', sectionRow:'Main section', segmentRow:'Beat sub-segment', hint:'Sections follow beats and audio energy.',
    }
  };
  const lang = document.documentElement.lang || 'en';
  const L = TXT[lang] || TXT.en;
  const html = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const values = (names, labels, mixed) => `<option value="">${html(mixed)}</option>` + names.map((v,i) => `<option value="${html(v)}">${html(labels[i])}</option>`).join('');

  const box = document.createElement('section');
  box.id = 'cameraTrack';
  box.innerHTML = `<div class="ct-head">
    <strong>${html(L.title)}</strong>
    <label class="ct-enabled"><input id="ctEnabled" type="checkbox" checked><span>${html(L.enabled)}</span></label>
    <label class="ct-range ct-sensitivity" title="${html(L.sensitivityHint)}">${html(L.sensitivity)}<input id="ctSensitivity" type="range" min="0" max="100" step="1"><output>50%</output></label>
    <select id="ctRandomStyle" aria-label="random style"></select>
    <button id="ctRandom" type="button" class="accent small">${html(L.random)}</button>
    <button id="ctMerge" type="button" class="ghost small">${html(L.merge)}</button>
  </div>
  <canvas id="cameraTrackCanvas" tabindex="0" aria-label="${html(L.title)}"></canvas>
  <div class="ct-tools">
    <label>${html(L.move)}<select id="ctMotion"></select></label>
    <label>${html(L.comp)}<select id="ctComposition"></select></label>
    <label title="${html(L.accentHint)}">${html(L.accent)}<select id="ctAccent"></select></label>
    <label title="${html(L.accentHint)}">${html(L.pulse)}<select id="ctPulse"></select></label>
    <label>${html(L.trans)}<select id="ctTransition"></select></label>
    <label class="ct-range">${html(L.strength)}<input id="ctIntensity" type="range" min="0" max="100" step="1"><output></output></label>
    <label class="ct-range">${html(L.speed)}<input id="ctSpeed" type="range" min="25" max="200" step="1"><output></output></label>
    <label class="ct-range">${html(L.transDur)}<input id="ctTransitionDuration" type="range" min="10" max="80" step="1"><output></output></label>
    <span id="ctSelection" class="ct-selection">${html(L.noSel)}</span>
  </div>
  <div id="ctStatus" class="ct-status" aria-live="polite">${html(L.hint)}</div>`;

  const workspace = document.createElement('section');
  workspace.id = 'cameraWorkspace';
  workspace.innerHTML = `<div class="ct-workspace-tabs" role="tablist" aria-label="${html(L.title)}">
    <button id="ctTabLyrics" class="ct-workspace-tab" type="button" role="tab" aria-selected="true" aria-controls="ctPageLyrics" tabindex="0">${html(L.lyricTab)}</button>
    <button id="ctTabStudio" class="ct-workspace-tab" type="button" role="tab" aria-selected="false" aria-controls="ctPageStudio" tabindex="-1">${html(L.studioTab)}</button>
  </div>
  <div id="ctPageLyrics" class="ct-workspace-page" role="tabpanel" aria-labelledby="ctTabLyrics"></div>
  <div id="ctPageStudio" class="ct-workspace-page" role="tabpanel" aria-labelledby="ctTabStudio" hidden></div>`;
  timelineBar.before(workspace);
  const lyricPage = $('ctPageLyrics'), studioPage = $('ctPageStudio');
  lyricPage.append(timelineBar, timeline, cutInfo, cutPicker);
  const lyricRuler = document.createElement('canvas');
  lyricRuler.className = 'ct-time-ruler'; lyricRuler.setAttribute('aria-hidden', 'true');
  timeline.before(lyricRuler);
  studioPage.append(box);

  const lane = $('cameraTrackCanvas');
  const cameraRuler = document.createElement('canvas');
  cameraRuler.className = 'ct-time-ruler'; cameraRuler.setAttribute('aria-hidden', 'true');
  lane.before(cameraRuler);
  const status = $('ctStatus');
  const cameraTabs = Array.from(workspace.querySelectorAll('[role="tab"]'));
  function activateTab(button, focus = false) {
    $('app').classList.toggle('camera-editor-mode', button.id === 'ctTabStudio');
    cameraTabs.forEach(tab => {
      const active = tab === button;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      $(tab.getAttribute('aria-controls')).hidden = !active;
    });
    if (focus) button.focus();
    if (button.id === 'ctTabStudio') { drawTrack(); renderControls(); }
    else drawTimeline();
  }
  cameraTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(tab));
    tab.addEventListener('keydown', e => {
      let next = index;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + 1) % cameraTabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (index + cameraTabs.length - 1) % cameraTabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = cameraTabs.length - 1;
      else return;
      e.preventDefault(); e.stopPropagation(); activateTab(cameraTabs[next], true);
    });
  });
  const selected = new Set();
  let anchorId = null, focusedId = null, drag = null, controlEdit = false, clipboard = null, serial = 0;
  const SPACE_MODES = ['off','center','left','right','top','bottom'];
  const MOTION_VALUES = ['none','push','pull','panL','panR','orbit','handheld','whip'];
  const COMP_VALUES = ['none','splitV','splitH','quad','mirror'];
  const ACCENT_VALUES = ['none','flash','shake','zoom','glitch'];
  const PULSE_VALUES = ['start','beat','bar'];
  const TRANS_VALUES = ['cut','zoom','wipe','split','flash'];
  const RANDOM_VALUES = ['cinematic','beat','graphic'];
  const DEFAULT_BLOCK = { motion:'none', composition:'none', accent:'none', pulse:'start', transition:'cut', intensity:0.62, speed:1, transitionDuration:0.32, accentDuration:0.22 };
  const STYLE_FIELDS = Object.keys(DEFAULT_BLOCK);
  const valid = (v, set) => set.includes(v) ? v : set[0];
  const num = (v, fallback) => Number.isFinite(+v) ? +v : fallback;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const newId = () => `ct${Date.now().toString(36)}_${(++serial).toString(36)}`;
  function cleanStyleField(field, value, fallback=DEFAULT_BLOCK[field]) {
    if(field==='motion') return valid(value||fallback,MOTION_VALUES);
    if(field==='composition') return valid(value||fallback,COMP_VALUES);
    if(field==='accent') return valid(value||fallback,ACCENT_VALUES);
    if(field==='pulse') return valid(value||fallback,PULSE_VALUES);
    if(field==='transition') return valid(value||fallback,TRANS_VALUES);
    if(field==='intensity') return clamp(num(value,fallback),0,1);
    if(field==='speed') return clamp(num(value,fallback),0.25,2);
    if(field==='transitionDuration') return clamp(num(value,fallback),0.1,0.8);
    if(field==='accentDuration') return clamp(num(value,fallback),0.06,0.8);
    return fallback;
  }
  function cleanOverrides(source) {
    if(!source||typeof source!=='object'||Array.isArray(source)) return {};
    const result={};
    for(const field of STYLE_FIELDS) if(Object.prototype.hasOwnProperty.call(source,field)) result[field]=cleanStyleField(field,source[field]);
    return result;
  }
  function cleanStyleObject(source,fallback=DEFAULT_BLOCK) {
    const result={};
    for(const field of STYLE_FIELDS) result[field]=cleanStyleField(field,source&&Object.prototype.hasOwnProperty.call(source,field)?source[field]:fallback?.[field]);
    return result;
  }
  function childAt(children,time) { return (children||[]).find(segment=>time>=segment.start&&time<segment.end)||null; }
  function trackFor(project, duration, beats) {
    if (!project.extensions || typeof project.extensions !== 'object' || Array.isArray(project.extensions)) project.extensions = {};
    let track = project.extensions.cameraTrack;
    if (!track || typeof track !== 'object' || Array.isArray(track)) track = project.extensions.cameraTrack = {};
    if(track.version===2 && Array.isArray(track.blocks) && track.blocks.some(b=>b?.segments?.length)) track.needsAdaptiveRebuild=true;
    track.version = 3;
    track.enabled = track.enabled !== false;
    track.mode = 'adaptive';
    track.randomStyle = valid(track.randomStyle || 'cinematic', RANDOM_VALUES);
    track.sensitivity = clamp(num(track.sensitivity, 0.5), 0, 1);
    delete track.autoStyleVersion;
    track.spaceMode = SPACE_MODES.includes(track.spaceMode) ? track.spaceMode : project.centerFree ? 'center' : 'off';
    if (track.spaceFraction != null && Number.isFinite(+track.spaceFraction)) track.spaceFraction = clamp(+track.spaceFraction, 0.1, 0.7);
    else delete track.spaceFraction;
    project.centerFree = track.spaceMode !== 'off';
    const beatList = Array.isArray(beats) ? beats : [];
    const firstBeat = beatList.find(b => Number.isFinite(+b) && +b >= 0);
    track.anchor = clamp(num(firstBeat, 0), 0, Math.max(0, duration));
    const raw = Array.isArray(track.blocks) ? track.blocks.slice(0, 2000) : [];
    const ids = new Set();
    const flattened=[];
    for(const b of raw.filter(b=>b&&typeof b==='object')) {
      const start=clamp(num(b.start,0),0,Math.max(0,duration));
      const end=clamp(num(b.end,start),start,Math.max(0,duration));
      const base=cleanStyleObject(b.autoStyle===true?DEFAULT_BLOCK:b);
      const children=Array.isArray(b.segments)&&b.segments.length?b.segments:[null];
      for(const child of children) {
        const a=child?clamp(num(child.start,start),start,end):start;
        const z=child?clamp(num(child.end,end),a,end):end;
        if(z-a<0.08)continue;
        let id=child?.id||b.id;
        if(typeof id!=='string'||id.length>=80||ids.has(id)){do{id=newId();}while(ids.has(id));}
        ids.add(id);
        flattened.push(Object.assign({},cleanStyleObject(Object.assign({},base,child?.style||child?.overrides||{}),base),{id,start:a,end:z}));
      }
    }
    let end=0;
    track.blocks=flattened.sort((a,b)=>a.start-b.start||a.end-b.end).map(b=>{
      const next=Object.assign({},b,{start:Math.max(end,b.start)});
      end=Math.max(end,next.end);return next;
    }).filter(b=>b.end-b.start>=0.08);
    return track;
  }

  // Keep extension settings in the core's look history so its existing undo/redo controls work.
  trackFor(S.project, S.plan ? S.plan.duration : 0, S.plan && S.plan.beats);
  if (typeof HKEYS !== 'undefined' && Array.isArray(HKEYS) && !HKEYS.includes('extensions')) HKEYS.push('extensions');
  if (typeof H !== 'undefined' && H && Array.isArray(H.list)) {
    const extensionState = JSON.parse(JSON.stringify(S.project.extensions));
    H.list = H.list.map(value => {
      try {
        const snapshot = JSON.parse(value);
        if (!Object.prototype.hasOwnProperty.call(snapshot, 'extensions')) {
          snapshot.extensions = extensionState;
          return JSON.stringify(snapshot);
        }
      } catch (e) {}
      return value;
    });
  }

  function rhythmSignature(plan) {
    const beats=plan.beats||[], energy=plan.energy||[];
    let hash=2166136261;
    const mix=value=>{hash=Math.imul(hash^(Math.round((+value||0)*1000)|0),16777619);};
    mix(plan.duration); mix(plan.energyRate||0);
    for(const beat of beats) mix(beat);
    const stride=Math.max(1,Math.floor(energy.length/4096));
    for(let i=0;i<energy.length;i+=stride) mix(energy[i]);
    return `${beats.length}:${energy.length}:${hash>>>0}`;
  }
  const planCore = J.plan;
  J.plan = function(project, audio) {
    const spaceMode = SPACE_MODES.includes(project.extensions?.cameraTrack?.spaceMode)
      ? project.extensions.cameraTrack.spaceMode : project.centerFree ? 'center' : 'off';
    const planProject = Object.assign({}, project, { centerFree: spaceMode !== 'off' });
    const oneSided = ['left','right','top','bottom'].includes(spaceMode);
    if (spaceMode === 'left' || spaceMode === 'right') planProject.centerDir = 'lr';
    else if (spaceMode === 'top' || spaceMode === 'bottom') planProject.centerDir = 'tb';
    const plan = planCore(planProject, audio);
    const T=trackFor(project, plan.duration, plan.beats);
    if(project===S.project) {
      const signature=rhythmSignature(plan), hasSignature=typeof T.autoBeatSignature==='string';
      const hasBeats=Array.isArray(plan.beats)&&plan.beats.length>0;
      const shouldRebuild=hasBeats&&(!T.blocks.length||T.needsAdaptiveRebuild||(hasSignature&&T.autoBeatSignature!==signature));
      T.autoBeatSignature=signature;
      if(shouldRebuild) {
        const blocks=createBeatBlocks(T,plan,T.blocks);
        if(blocks) {
          T.blocks=blocks; delete T.needsAdaptiveRebuild; selected.clear(); focusedId=anchorId=null;
          if(typeof flushSave==='function') flushSave();
        }
      }
    }
    plan.cameraTrack = T;
    return plan;
  };

  const gapModeFor = project => SPACE_MODES.includes(project.extensions?.cameraTrack?.spaceMode)
    ? project.extensions.cameraTrack.spaceMode : project.centerFree ? 'center' : 'off';
  const drawCenterGuideCore = drawCenterGuide;
  const previewCanvas = $('view');
  let spaceDrag = null;
  function spaceGeometry() {
    const mode = gapModeFor(S.project), plan = S.plan, zones = plan && plan.zones;
    if (!zones || mode === 'off') return null;
    const centered = mode === 'center';
    const vertical = mode === 'top' || mode === 'bottom' || centered && (zones[0]?.side === 'top' || zones[0]?.side === 'bottom');
    const axis = vertical ? 'y' : 'x', extent = vertical ? plan.H : plan.W;
    if (centered) {
      if (zones.length < 2) return null;
      const a = vertical ? zones[0].y + zones[0].h : zones[0].x + zones[0].w;
      const b = vertical ? zones[1].y : zones[1].x;
      return { mode, axis, extent, edges: [Math.min(a, b), Math.max(a, b)] };
    }
    if (!['left','right','top','bottom'].includes(mode) || zones.length !== 1) return null;
    const zone = zones[0];
    const edge = mode === 'left' ? zone.x : mode === 'right' ? zone.x + zone.w : mode === 'top' ? zone.y : zone.y + zone.h;
    return { mode, axis, extent, edges: [edge] };
  }
  function drawSpaceGrip(ctx, axis, x, y, scale) {
    const dpr = Math.min(2, window.devicePixelRatio || 1), px = x * scale, py = y * scale;
    const width = (axis === 'x' ? 18 : 28) * dpr, height = (axis === 'x' ? 28 : 18) * dpr;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(16,18,22,0.94)'; ctx.strokeStyle = '#4dd6cd'; ctx.lineWidth = 1.5 * dpr;
    ctx.fillRect(px - width / 2, py - height / 2, width, height); ctx.strokeRect(px - width / 2, py - height / 2, width, height);
    ctx.strokeStyle = 'rgba(238,236,242,0.9)'; ctx.lineWidth = 1.5 * dpr; ctx.beginPath();
    for (let i = -1; i <= 1; i++) {
      if (axis === 'x') { ctx.moveTo(px + i * 4 * dpr, py - 5 * dpr); ctx.lineTo(px + i * 4 * dpr, py + 5 * dpr); }
      else { ctx.moveTo(px - 5 * dpr, py + i * 4 * dpr); ctx.lineTo(px + 5 * dpr, py + i * 4 * dpr); }
    }
    ctx.stroke(); ctx.restore();
  }
  drawCenterGuide = function(ctx, scale) {
    const mode = gapModeFor(S.project), plan = S.plan;
    if (['left','right','top','bottom'].includes(mode) && plan?.zones?.length === 1) {
      const zone = plan.zones[0];
      const x = mode === 'left' ? 0 : mode === 'right' ? zone.x + zone.w : 0;
      const y = mode === 'top' ? 0 : mode === 'bottom' ? zone.y + zone.h : 0;
      const width = mode === 'left' ? zone.x : mode === 'right' ? plan.W - x : plan.W;
      const height = mode === 'top' ? zone.y : mode === 'bottom' ? plan.H - y : plan.H;
      if (width <= 8 || height <= 8) return;
      ctx.save(); ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.setLineDash([14, 10]); ctx.lineWidth = 2 / scale * 1.5; ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.strokeRect(x + 4, y + 4, width - 8, height - 8);
      ctx.setLineDash([]); ctx.restore();
      drawSpaceGrip(ctx, mode === 'left' || mode === 'right' ? 'x' : 'y', mode === 'left' ? zone.x : mode === 'right' ? zone.x + zone.w : plan.W / 2, mode === 'top' ? zone.y : mode === 'bottom' ? zone.y + zone.h : plan.H / 2, scale);
      return;
    }
    if (mode !== 'center' || !plan?.zones || plan.zones.length < 2) return drawCenterGuideCore(ctx, scale);
    drawCenterGuideCore(ctx, scale);
    const geometry = spaceGeometry();
    if (!geometry) return;
    for (const edge of geometry.edges) drawSpaceGrip(ctx, geometry.axis, geometry.axis === 'x' ? edge : plan.W / 2, geometry.axis === 'y' ? edge : plan.H / 2, scale);
  };

  function spaceHit(e) {
    if (!previewCanvas || !S.plan || S.tap || S.exporting) return null;
    const geometry = spaceGeometry();
    if (!geometry) return null;
    const rect = previewCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const client = geometry.axis === 'x' ? e.clientX - rect.left : e.clientY - rect.top;
    const displayExtent = geometry.axis === 'x' ? rect.width : rect.height;
    const coordinate = client / displayExtent * geometry.extent;
    let index = 0, distance = Infinity;
    geometry.edges.forEach((edge, i) => {
      const d = Math.abs(edge - coordinate) * displayExtent / geometry.extent;
      if (d < distance) { distance = d; index = i; }
    });
    return distance <= 16 ? { geometry, index, rect } : null;
  }
  function spaceFractionAt(coordinate, geometry) {
    if (geometry.mode === 'center') return clamp(2 * Math.abs(coordinate - geometry.extent / 2) / geometry.extent, 0.1, 0.7);
    const edge = geometry.mode === 'left' || geometry.mode === 'top' ? coordinate : geometry.extent - coordinate;
    return clamp(edge / geometry.extent, 0.1, 0.7);
  }
  if (previewCanvas) {
    previewCanvas.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary) return;
      const hit = spaceHit(e);
      if (!hit) return;
      const T = track(), fraction = Number.isFinite(+T.spaceFraction) ? clamp(+T.spaceFraction, 0.1, 0.7) : spaceFractionAt(hit.geometry.edges[hit.index], hit.geometry);
      remember();
      spaceDrag = { id: e.pointerId, mode: hit.geometry.mode, axis: hit.geometry.axis, extent: hit.geometry.extent, startFraction: fraction, hadFraction: T.spaceFraction != null, originalFraction: T.spaceFraction, changed: false };
      previewCanvas.setPointerCapture(e.pointerId); previewCanvas.style.cursor = hit.geometry.axis === 'x' ? 'ew-resize' : 'ns-resize';
      e.preventDefault(); e.stopPropagation();
    });
    previewCanvas.addEventListener('pointermove', e => {
      if (spaceDrag && e.pointerId === spaceDrag.id) {
        const rect = previewCanvas.getBoundingClientRect(), g = { mode: spaceDrag.mode, axis: spaceDrag.axis, extent: spaceDrag.extent };
        const client = g.axis === 'x' ? e.clientX - rect.left : e.clientY - rect.top;
        const displayExtent = g.axis === 'x' ? rect.width : rect.height;
        const coordinate = client / Math.max(1, displayExtent) * g.extent;
        const fraction = spaceFractionAt(coordinate, g);
        const current = track().spaceFraction;
        if (Math.abs((current != null ? +current : spaceDrag.startFraction) - fraction) < 0.001) return;
        track().spaceFraction = fraction; spaceDrag.changed = true;
        replan();
        return;
      }
      const hit = spaceHit(e);
      previewCanvas.style.cursor = hit ? hit.geometry.axis === 'x' ? 'ew-resize' : 'ns-resize' : '';
    });
    const finishSpaceDrag = e => {
      if (!spaceDrag || e.pointerId !== spaceDrag.id) return;
      const d = spaceDrag; spaceDrag = null; previewCanvas.style.cursor = '';
      if (e.type !== 'pointerup' && d.changed) {
        const T = track();
        if (d.hadFraction) T.spaceFraction = d.originalFraction; else delete T.spaceFraction;
        replan(); flushSave();
      } else if (d.changed) { commit(); flushSave(); }
    };
    previewCanvas.addEventListener('pointerup', finishSpaceDrag);
    previewCanvas.addEventListener('pointercancel', finishSpaceDrag);
    previewCanvas.addEventListener('lostpointercapture', finishSpaceDrag);
    previewCanvas.addEventListener('pointerleave', () => { if (!spaceDrag) previewCanvas.style.cursor = ''; });
  }

  function track() {
    return S.plan && S.plan.cameraTrack ? S.plan.cameraTrack : trackFor(S.project, S.plan ? S.plan.duration : 0, S.plan && S.plan.beats);
  }
  const spaceModeControls = [];
  function syncSpaceModeUI() {
    const mode = gapModeFor(S.project), size = J.designSize(S.project.aspect), tall = size[1] > size[0] * 1.1;
    spaceModeControls.forEach(select => { select.value = mode; });
    document.querySelectorAll('.center-dir').forEach(el => { el.hidden = !(mode === 'center' && tall); });
    if (previewCanvas) previewCanvas.style.touchAction = mode === 'off' ? '' : 'none';
  }
  function setSpaceMode(value) {
    if (!SPACE_MODES.includes(value) || S.exporting || S.tap) { syncSpaceModeUI(); return; }
    track().spaceMode = value;
    S.project.centerFree = value !== 'off';
    syncOut(); replan(); flushSave();
  }
  for (const [checkboxId, selectId] of [['eCenter','eSpaceMode'],['outCenter','outSpaceMode']]) {
    const oldLabel = $(checkboxId)?.closest('.center-free');
    if (!oldLabel) continue;
    const row = document.createElement('div'); row.className = 'row wrap camera-space-mode'; row.title = L.spaceHint;
    row.innerHTML = `<label>${html(L.spaceMode)}<select id="${selectId}" aria-label="${html(L.spaceMode)}">${SPACE_MODES.map((mode,i)=>`<option value="${mode}">${html(L.spaceOptions[i])}</option>`).join('')}</select></label><small>${html(L.spaceHint)}</small>`;
    oldLabel.hidden = true; oldLabel.after(row);
    const select = row.querySelector('select'); spaceModeControls.push(select);
    select.addEventListener('change', () => setSpaceMode(select.value));
  }
  const syncOutCore = syncOut;
  syncOut = function(...args) { const result = syncOutCore(...args); syncSpaceModeUI(); return result; };
  syncSpaceModeUI();
  function blockTarget(block) { return {id:block.id,kind:'section',block,segment:null}; }
  function allTargets() { return track().blocks.map(blockTarget); }
  function targetById(id) { return allTargets().find(t=>t.id===id)||null; }
  function targetValue(t,field) { return t?.block?.[field]; }
  function targetSet(t,field,value) { if(t)t.block[field]=cleanStyleField(field,value); }
  function targetStyle(t) { return cleanStyleObject(t?.block); }
  function activeTargets() {
    const ids=selected.size?selected:new Set(focusedId?[focusedId]:[]);
    return allTargets().filter(t=>ids.has(t.id));
  }
  function syncPlan() {
    if (S.plan) S.plan.cameraTrack = track();
    S.need = true;
    drawTimeline();
  }
  function persistEdit(alreadyRemembered = false) {
    if (!alreadyRemembered) remember();
    syncPlan();
    commit();
    flushSave();
    renderControls();
  }
  function toastText(message) { status.textContent = message; }

  const renderer = J.Renderer && J.Renderer.prototype;
  if (renderer && typeof renderer.frame === 'function' && !renderer.__cameraTrackPatched) {
    const frameCore = renderer.frame;
    renderer.frame = function(ctx, plan, time, opt = {}) {
      this.__cameraTrackDepth = (this.__cameraTrackDepth || 0) + 1;
      const topLevel = this.__cameraTrackDepth === 1;
      let result;
      try { result = frameCore.call(this, ctx, plan, time, opt); }
      finally { this.__cameraTrackDepth--; }
      if (topLevel && plan && plan.cameraTrack && !opt.glyphLog) renderFrame(this, ctx, plan, time, opt);
      return result;
    };
    renderer.__cameraTrackPatched = true;
  } else {
    console.error('[camera-track] Renderer.frame is unavailable; visual effects cannot render.');
    toastText('Renderer hook unavailable');
  }

  function nearestBeatIndex(beats, time) {
    if (!beats || !beats.length || !Number.isFinite(+time)) return -1;
    let lo = 0, hi = beats.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (beats[mid] < time) lo = mid + 1; else hi = mid;
    }
    if (lo <= 0) return 0;
    if (lo >= beats.length) return beats.length - 1;
    return time - beats[lo - 1] <= beats[lo] - time ? lo - 1 : lo;
  }
  function nearestBeat(beats, time, tolerance = Infinity) {
    const i = nearestBeatIndex(beats, time);
    if (i < 0 || Math.abs(beats[i] - time) >= tolerance) return null;
    return beats[i];
  }
  function timeAt(e) {
    const rect = lane.getBoundingClientRect(), view = tlView();
    return view.off + clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1) * view.vd;
  }
  function indexAt(time) { return track().blocks.findIndex(b => time >= b.start && time < b.end); }
  function targetAt(e) {
    const block=track().blocks[indexAt(timeAt(e))];
    return block?blockTarget(block):null;
  }
  function edgeAt(e) {
    const rect=lane.getBoundingClientRect(),view=tlView(),x=e.clientX-rect.left;
    let best=null,distance=8;
    for(let i=0;i<track().blocks.length-1;i++) {
      const d=Math.abs((track().blocks[i].end-view.off)*rect.width/view.vd-x);
      if(d<distance){best={kind:'section',index:i};distance=d;}
    }
    return best;
  }
  function selectTarget(target,e) {
    if(!target){if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){selected.clear();focusedId=anchorId=null;}renderControls();return;}
    const peers=allTargets(),i=peers.findIndex(t=>t.id===target.id),a=peers.findIndex(t=>t.id===anchorId);
    if(e.shiftKey&&a>=0){
      if(!e.ctrlKey&&!e.metaKey)selected.clear();
      for(let j=Math.min(a,i);j<=Math.max(a,i);j++)selected.add(peers[j].id);
    } else if(e.ctrlKey||e.metaKey){
      if(selected.has(target.id))selected.delete(target.id);else selected.add(target.id);
      anchorId=target.id;
    } else {selected.clear();selected.add(target.id);anchorId=target.id;}
    focusedId=target.id;renderControls();
  }

  function drawTimeRuler(ctx, width, height, view, projectScale) {
    const targetGap = 82 * projectScale;
    const raw = Math.max(0.01, view.vd * targetGap / width);
    const base = Math.pow(10, Math.floor(Math.log10(raw))), ratio = raw / base;
    const step = (ratio <= 1 ? 1 : ratio <= 2 ? 2 : ratio <= 5 ? 5 : 10) * base;
    const first = Math.ceil((view.off - 1e-9) / step) * step;
    const axisY = 15 * projectScale;
    ctx.save();
    ctx.font = `${9 * projectScale}px ${getComputedStyle(document.body).getPropertyValue('--mono') || 'monospace'}`;
    ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#aaa6b0';
    ctx.strokeStyle = 'rgba(170,166,176,0.5)'; ctx.lineWidth = Math.max(1, projectScale);
    ctx.beginPath(); ctx.moveTo(0, axisY); ctx.lineTo(width, axisY); ctx.stroke();
    const limit = Math.min(view.off + view.vd + step * 1e-6, view.D + step * 1e-6);
    for (let time = first, count = 0; time <= limit && count < 2000; time += step, count++) {
      const px = (time - view.off) / view.vd * width;
      if (px < 0 || px > width) continue;
      const x = Math.round(px);
      ctx.fillStyle = '#c0bcc6';
      ctx.fillRect(x, 5 * projectScale, Math.max(1, projectScale), 10 * projectScale);
      const label = J.fmtTime(Math.max(0, time));
      const labelWidth = ctx.measureText(label).width;
      const labelX = clamp(x + 3 * projectScale, 2 * projectScale, Math.max(2 * projectScale, width - labelWidth - 2 * projectScale));
      ctx.fillText(label, labelX, 10 * projectScale);
    }
    ctx.restore();
  }

  function renderTimeRuler(canvas, view, dpr) {
    const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#131316'; ctx.fillRect(0, 0, width, height);
    drawTimeRuler(ctx, width, height, view, dpr);
  }

  function drawTrack() {
    if (!lane || !S.plan) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(lane.clientWidth * dpr));
    const height = Math.max(1, Math.round(lane.clientHeight * dpr));
    if (lane.width !== width || lane.height !== height) { lane.width = width; lane.height = height; }
    const ctx = lane.getContext('2d');
    const view = tlView(), T = track(), X = t => (t - view.off) / view.vd * width, Time = px => view.off + px / width * view.vd;
    ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,width,height);
    ctx.fillStyle = '#131316'; ctx.fillRect(0,0,width,height);
    if(S.audio&&S.audio.peaks&&S.audio.peaks.length&&S.audio.duration>0) {
      const peaks=S.audio.peaks,n=peaks.length,duration=S.audio.duration;
      ctx.fillStyle='#2b2b33';
      for(let x=0;x<width;x+=2*dpr) {
        const time=Time(x); if(time>duration) break; if(time<0) continue;
        const value=peaks[Math.min(n-1,Math.floor(time/duration*n))],amp=value*height*0.8;
        ctx.fillRect(x,height*0.6-amp/2,1.5*dpr,amp);
      }
    }
    const beats = S.plan.beats || [];
    ctx.fillStyle='#3a3a44';
    for (let i = 0; i < beats.length; i++) {
      const x = Math.round(X(beats[i])); if (x < 0 || x > width) continue;
      ctx.fillRect(x, height-6*dpr, Math.max(1,dpr), 6*dpr);
    }
    renderTimeRuler(cameraRuler, view, dpr);
    const top=height*0.25,bottom=height-8*dpr,range=exportRange();
    if(range){ctx.fillStyle='rgba(245,165,12,0.10)';ctx.fillRect(X(range.t0),0,X(range.t1)-X(range.t0),height);}
    for(const b of T.blocks) {
      const a=X(b.start),z=X(b.end),l=Math.max(0,a),r=Math.min(width,z);if(r<=l)continue;
      const cut=J.cutAt(S.plan,(b.start+b.end)/2),hue=cut?layoutHue(cut.layout):layoutHue(J.LAYOUT_ORDER[0]);
      ctx.fillStyle=T.enabled?`hsla(${hue},70%,58%,0.28)`:'rgba(100,105,115,0.25)';
      ctx.fillRect(l,top,Math.max(1,r-l-1),bottom-top);
      ctx.fillStyle=`hsla(${hue},80%,62%,0.95)`;ctx.fillRect(a-dpr,top,2*dpr,bottom-top);
      if(selected.has(b.id)){
        ctx.fillStyle='rgba(245,165,12,0.22)';ctx.fillRect(l,top,r-l,bottom-top);
        ctx.strokeStyle='#f5a50c';ctx.lineWidth=2*dpr;ctx.strokeRect(l+dpr,top+dpr,Math.max(1,r-l-2*dpr),bottom-top-2*dpr);
      }
      if(r-l>42*dpr){
        const labels=[b.motion!=='none'?L.moveOpts[MOTION_VALUES.indexOf(b.motion)]:'',b.composition!=='none'?L.compOpts[COMP_VALUES.indexOf(b.composition)]:'',b.accent!=='none'?L.accentOpts[ACCENT_VALUES.indexOf(b.accent)]:''].filter(Boolean);
        ctx.save();ctx.beginPath();ctx.rect(l,top,Math.max(0,r-l-3*dpr),bottom-top);ctx.clip();
        ctx.fillStyle='#ece7e1';ctx.font=`${10*dpr}px monospace`;ctx.textBaseline='middle';
        ctx.fillText(labels.join(' · ')||L.none,l+4*dpr,(top+bottom)/2);ctx.restore();
      }
    }
    if(!T.blocks.length){ctx.fillStyle='#9aa0aa';ctx.font=`${11*dpr}px sans-serif`;ctx.fillText(L.empty,10*dpr,top+13*dpr);}
    if(TL.z>1) {
      ctx.fillStyle='rgba(255,255,255,0.18)';ctx.fillRect(0,height-2*dpr,width,2*dpr);
      ctx.fillStyle='#f5a50c';ctx.fillRect(view.off/view.D*width,height-2*dpr,Math.max(4,view.vd/view.D*width),2*dpr);
    }
    if(S.loop==='line'||S.loop==='cut') { const loop=activeLoopRange();ctx.fillStyle='rgba(245,165,12,0.16)';ctx.fillRect(X(loop.start),0,Math.max(2*dpr,X(loop.end)-X(loop.start)),height); }
    const px = X(S.t); ctx.fillStyle = '#f5a50c'; ctx.fillRect(Math.round(px)-dpr,0,2*dpr,height);
  }

  const drawCore = drawTimeline;
  drawTimeline = function() {
    drawCore(); drawTrack();
    renderTimeRuler(lyricRuler, tlView(), Math.min(2, window.devicePixelRatio || 1));
  };

  lane.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || S.tap || S.exporting) return;
    e.preventDefault(); lane.focus({preventScroll:true});
    const time=timeAt(e),target=targetAt(e),before=new Set(selected),beforeFocus=focusedId,beforeAnchor=anchorId;
    const edge = edgeAt(e);
    selectTarget(target,e);seek(time);
    if (edge) {
      const blocks=track().blocks,left=blocks[edge.index],right=blocks[edge.index+1];
      if(left&&right){
        drag={type:'edge',leftId:left.id,rightId:right.id,id:e.pointerId,x:e.clientX,y:e.clientY,original:left.end,changed:false};
        lane.setPointerCapture(e.pointerId);return;
      }
    }
    if (e.shiftKey && target) {
      const peers=allTargets(target.kind),index=peers.findIndex(item=>item.id===target.id);
      drag = { type:'range', kind:target.kind, id:e.pointerId, index, start:index, x:e.clientX, original:before, originalFocus:beforeFocus, originalAnchor:beforeAnchor, changed:false };
      lane.setPointerCapture(e.pointerId);
    }
  });
  lane.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id && drag.id != null) return;
    if (drag.type === 'edge') {
      if (Math.hypot(e.clientX-drag.x,e.clientY-(drag.y??e.clientY)) < 3) return;
      const blocks = track().blocks, view = tlView(), rect = lane.getBoundingClientRect();
      const raw = view.off + clamp((e.clientX-rect.left)/Math.max(1,rect.width),0,1)*view.vd;
      const snap = e.shiftKey ? raw : (nearestBeat(S.plan.beats,raw,0.14) ?? raw);
      const left=blocks.find(b=>b.id===drag.leftId),right=blocks.find(b=>b.id===drag.rightId);
      if(!left||!right)return;
      const min=Math.max(0.08,Math.min(0.25,(right.end-left.start)*0.08));
      const boundary=clamp(snap,left.start+min,right.end-min);
      if(!drag.changed){remember();drag.changed=true;}
      left.end=boundary;right.start=boundary;
      syncPlan();
    } else if (drag.type === 'range') {
      const target=targetAt(e); if(!target||target.kind!==drag.kind)return;
      const peers=allTargets(drag.kind),index=peers.findIndex(item=>item.id===target.id); if(index<0)return;
      if (index === drag.index) return;
      selected.clear();
      if(e.ctrlKey||e.metaKey)drag.original.forEach(id=>selected.add(id));
      for (let i=Math.min(drag.start,index); i<=Math.max(drag.start,index); i++) selected.add(peers[i].id);
      focusedId = peers[index].id; drag.index = index;
      renderControls(); drawTrack();
    }
  });
  function endPointer(e) {
    if (!drag) return;
    const d = drag; drag = null;
    if (d.type === 'edge' && d.changed) {
      if (e.type === 'pointerup') { commit(); flushSave(); renderControls(); }
      else {
        const blocks = track().blocks;
        const left=blocks.find(b=>b.id===d.leftId),right=blocks.find(b=>b.id===d.rightId);
        if(left&&right){left.end=d.original;right.start=d.original;syncPlan();}
        updateHist();
      }
    }
    if (d.type === 'range' && e.type !== 'pointerup') { selected.clear(); d.original.forEach(id => selected.add(id));focusedId=d.originalFocus;anchorId=d.originalAnchor;renderControls();drawTrack(); }
  }
  lane.addEventListener('pointerup', endPointer);
  lane.addEventListener('pointercancel', endPointer);
  lane.addEventListener('lostpointercapture', endPointer);
  lane.addEventListener('dblclick',e=>{
    const time=timeAt(e),target=targetAt(e),block=target?.block;
    if(!block||S.tap||S.exporting)return;
    const splitAt=nearestBeat(S.plan.beats,time,0.14)??time;
    if(splitAt<=block.start+0.08||splitAt>=block.end-0.08)return;
    remember();
    const second=Object.assign({},block,{id:newId(),start:splitAt});
    block.end=splitAt;track().blocks.splice(track().blocks.indexOf(block)+1,0,second);
    selected.clear();selected.add(second.id);focusedId=anchorId=second.id;
    persistEdit(true);e.preventDefault();
  });
  lane.addEventListener('wheel', e => {
    e.preventDefault();
    const view = tlView();
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      TL.off += (e.shiftKey ? e.deltaY : e.deltaX) / Math.max(1,lane.clientWidth) * view.vd;
      tlView(); drawTimeline();
    } else {
      const rect = lane.getBoundingClientRect(), time = view.off + clamp((e.clientX-rect.left)/Math.max(1,rect.width),0,1)*view.vd;
      tlZoom(Math.exp(-e.deltaY*(e.ctrlKey ? 0.01 : 0.0025)),time);
    }
  }, {passive:false});
  function selectAllCameraTargets() {
    const targets = allTargets();
    selected.clear();
    targets.forEach(target => selected.add(target.id));
    focusedId = anchorId = targets[0]?.id || null;
    renderControls(); drawTrack();
  }
  lane.addEventListener('jizura-select-all', selectAllCameraTargets);
  lane.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'KeyA') { e.preventDefault(); e.stopPropagation(); selectAllCameraTargets(); }
    if (e.key === 'Escape') { selected.clear(); focusedId=anchorId=null; renderControls(); drawTrack(); }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); mergeSelected(); }
  });
  lane.addEventListener('contextmenu', e => {
    e.preventDefault();
    const target=targetAt(e);if(!target)return;
    if(!selected.has(target.id))selectTarget(target,{ctrlKey:false,metaKey:false,shiftKey:false});
    else if(focusedId!==target.id){focusedId=target.id;renderControls();drawTrack();}
    showContext(e.clientX,e.clientY);
  });

  function beatEnergy(plan, a, b) {
    const arr=plan.energy, rate=plan.energyRate;
    if (!arr || !rate || !arr.length) return null;
    const lo=clamp(Math.floor(a*rate),0,arr.length-1), hi=clamp(Math.ceil(b*rate),lo+1,arr.length);
    let sum=0,n=0; const step=Math.max(1,Math.floor((hi-lo)/80));
    for(let i=lo;i<hi;i+=step){sum+=arr[i];n++;}
    return n ? sum/n : null;
  }
  function overallEnergy(plan) {
    const arr=plan.energy; if(!arr || !arr.length) return null;
    let sum=0,n=0; const step=Math.max(1,Math.floor(arr.length/500));
    for(let i=0;i<arr.length;i+=step){sum+=arr[i];n++;}
    return n ? sum/n : null;
  }
  function boundariesFor(plan, mode, anchorTime, sensitivity = 0.5) {
    const duration=Math.max(0.1,plan.duration), beats=(plan.beats||[]).filter((b,i,a)=>Number.isFinite(+b)&&b>=0&&b<duration&&(i===0||b-a[i-1]>0.05)).map(Number);
    if(!beats.length) return [];
    const anchor=Math.max(0,nearestBeatIndex(beats,anchorTime));
    const edges=[0,duration];
    if(mode==='adaptive') {
      const mean=overallEnergy(plan);
      const level=clamp(num(sensitivity,0.5),0,1);
      const highThreshold=1.35+(0.5-level)*0.6, lowThreshold=0.7+(level-0.5)*0.3;
      const strongStep=clamp(Math.round(2+(0.5-level)*2),1,8);
      const normalStep=clamp(Math.round(4+(0.5-level)*4),1,8);
      const weakStep=clamp(Math.round(8+(0.5-level)*4),1,8);
      const stepFor=(startIndex,endIndex)=>{
        const start=beats[startIndex], end=beats[Math.min(beats.length-1,endIndex)] ?? duration;
        const energy=mean==null?null:beatEnergy(plan,start,Math.max(end,start+0.1));
        return energy==null?normalStep:energy>mean*highThreshold?strongStep:energy<mean*lowThreshold?weakStep:normalStep;
      };
      let i=anchor;
      while(i<beats.length) {
        if(beats[i]>0.04) edges.push(beats[i]);
        i+=stepFor(i,i+3);
      }
      i=anchor;
      while(i>0) {
        const step=stepFor(Math.max(0,i-3),i);
        i=Math.max(0,i-step);
        if(beats[i]>0.04) edges.push(beats[i]);
      }
    } else {
      const step=clamp(parseInt(mode,10)||4,1,8);
      for(let i=anchor;i<beats.length;i+=step) if(beats[i]>0.04) edges.push(beats[i]);
      for(let i=anchor-step;i>0;i-=step) edges.push(beats[i]);
    }
    edges.sort((a,b)=>a-b);
    return edges.filter((v,i,a)=>i===0||v-a[i-1]>0.08);
  }
  function styleAt(blocks,time) { return blocks.find(b=>time>=b.start&&time<b.end)||null; }
  function createBeatBlocks(T,plan=S.plan,sourceBlocks=T.blocks) {
    if(!plan) return null;
    const anchor=plan.beats&&plan.beats.length?plan.beats[0]:0;
    const edges=boundariesFor(plan,'adaptive',anchor,T.sensitivity);
    if(edges.length<2) return null;
    const old=Array.isArray(sourceBlocks)?sourceBlocks.slice():[], blocks=[];
    for(let i=0;i<edges.length-1;i++) {
      const start=edges[i], end=edges[i+1]; if(end-start<0.08) continue;
      const prior=styleAt(old,(start+end)/2), style=prior?Object.fromEntries(Object.keys(DEFAULT_BLOCK).map(k=>[k,prior[k]])):{};
      const block=Object.assign({},DEFAULT_BLOCK,style,{id:newId(),start,end});
      blocks.push(block);
    }
    return blocks;
  }
  function mergeSelected() {
    const blocks=track().blocks;
    let indices=blocks.map((b,i)=>selected.has(b.id)?i:-1).filter(i=>i>=0);
    if(indices.length===1){const i=indices[0];if(blocks.length>1)indices.push(i===blocks.length-1?i-1:i+1);}
    indices.sort((a,b)=>a-b);
    const groups=[];
    for(const i of indices){const g=groups[groups.length-1];if(g&&i===g[g.length-1]+1)g.push(i);else groups.push([i]);}
    const mergeable=groups.filter(g=>g.length>1);
    if(!mergeable.length){toastText(L.needAdjacent);return;}
    remember();const ids=[];
    for(const g of mergeable.reverse()){
      const first=blocks[g[0]];first.end=blocks[g[g.length-1]].end;
      for(let j=g.length-1;j>0;j--)blocks.splice(g[j],1);
      ids.push(first.id);
    }
    selected.clear();ids.forEach(id=>selected.add(id));focusedId=anchorId=ids[0];persistEdit(true);
  }

  function randomize() {
    if(S.tap||S.exporting) return;
    const T=track(), active=activeTargets();
    let targets=active.length?active:allTargets(), created=null;
    if(!targets.length) {
      created=createBeatBlocks(T);
      if(!created) { toastText(L.noBeat); return; }
      targets=created.map(blockTarget);
    }
    remember();
    if(created) { T.blocks=created;selected.clear();focusedId=anchorId=null;targets=allTargets(); }
    const style=$('ctRandomStyle').value||T.randomStyle;
    T.randomStyle=valid(style,RANDOM_VALUES);
    const seed=J.h(S.project.seed||1,Date.now()|0,targets.length);
    targets.forEach((target,i)=>{
      const start=target.segment?target.segment.start:target.block.start,end=target.segment?target.segment.end:target.block.end;
      const rng=J.rng(J.h(seed,i,Math.round(start*1000)));
      const energy=beatEnergy(S.plan,start,end)||0.4;
      const motionPool=style==='cinematic'?['push','pull','panL','panR','orbit','none']:style==='beat'?['push','whip','handheld','panL','panR']:['orbit','panL','panR','push','pull'];
      const pair=i%2?['pull','panR']:['push','panL'];
      targetSet(target,'motion',rng.chance(0.62)?rng.pick(style==='cinematic'?pair:motionPool):rng.pick(motionPool));
      targetSet(target,'composition',rng.chance(style==='graphic'?0.38:energy>0.55?0.20:0.08)?rng.pick(['splitV','splitH','quad','mirror']):'none');
      targetSet(target,'accent',rng.chance(energy>0.55?0.36:0.16)?rng.pick(['flash','shake','zoom','glitch']):'none');
      targetSet(target,'pulse',energy>0.55?'bar':rng.pick(['start','beat','bar']));
      targetSet(target,'transition',rng.chance(0.26)?rng.pick(['zoom','wipe','split','flash']):'cut');
      targetSet(target,'intensity',clamp(0.38+energy*0.42+rng.range(-0.08,0.08),0.25,0.88));
      targetSet(target,'speed',rng.pick([0.65,0.8,1,1.15,1.35]));
      targetSet(target,'transitionDuration',rng.range(0.18,0.48));
    });
    T.enabled=true; persistEdit(true);
  }

  function copyStyle() {
    const target=targetById(focusedId)||activeTargets()[0]; if(!target) return;
    clipboard=targetStyle(target);
    toastText(L.copied);
  }
  function pasteStyle() {
    if(!clipboard) return;
    const targets=activeTargets(); if(!targets.length) return;
    remember();targets.forEach(target=>{for(const field of STYLE_FIELDS)targetSet(target,field,clipboard[field]);});persistEdit(true);toastText(L.pasted);
  }
  const menu=document.createElement('div'); menu.id='ctMenu'; menu.hidden=true;
  menu.innerHTML=`<button type="button" id="ctCopy">${html(L.ctxCopy)}</button><button type="button" id="ctPaste">${html(L.ctxPaste)}</button>`;
  document.body.appendChild(menu);
  function closeMenu(){menu.hidden=true;}
  function showContext(x,y){menu.hidden=false; menu.style.left=Math.max(8,Math.min(x,innerWidth-menu.offsetWidth-8))+'px'; menu.style.top=Math.max(8,Math.min(y,innerHeight-menu.offsetHeight-8))+'px'; $('ctCopy').disabled=!focusedId; $('ctPaste').disabled=!clipboard;}
  $('ctCopy').addEventListener('click',()=>{copyStyle();closeMenu();}); $('ctPaste').addEventListener('click',()=>{pasteStyle();closeMenu();});
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target))closeMenu();},true);
  window.addEventListener('scroll',closeMenu,true); window.addEventListener('resize',closeMenu);

  function addOptions(select, keys, labels, includeMixed=true) {
    select.replaceChildren();
    if(includeMixed) select.add(new Option(L.mixed,''));
    keys.forEach((key,i)=>select.add(new Option(labels[i],key)));
  }
  const styleEl=$('ctRandomStyle'), sensitivityEl=$('ctSensitivity');
  addOptions(styleEl,RANDOM_VALUES,L.randStyles,false);
  addOptions($('ctMotion'),MOTION_VALUES,L.moveOpts); addOptions($('ctComposition'),COMP_VALUES,L.compOpts);
  addOptions($('ctAccent'),ACCENT_VALUES,L.accentOpts); addOptions($('ctPulse'),PULSE_VALUES,L.pulseOpts); addOptions($('ctTransition'),TRANS_VALUES,L.transOpts);
  function targetsForField() { return activeTargets(); }
  function syncSelect(id,field) {
    const el=$(id), targets=targetsForField(); el.disabled=!targets.length;
    const vals=new Set(targets.map(target=>targetValue(target,field))); el.value=vals.size===1?[...vals][0]:'';
  }
  function syncRange(id,field,multiplier,suffix) {
    const el=$(id), out=el.parentElement.querySelector('output'), targets=targetsForField(); el.disabled=!targets.length;
    const vals=targets.map(target=>targetValue(target,field)); const same=vals.length&&vals.every(v=>Math.abs(v-vals[0])<0.001);
    const v=same?vals[0]:vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:DEFAULT_BLOCK[field];
    el.value=String(Math.round(v*multiplier));
    const formatted=field==='speed'?v.toFixed(2)+'×':field==='transitionDuration'?v.toFixed(2)+'s':(v*multiplier).toFixed(0)+suffix;
    out.textContent=vals.length?(same?'':L.mixed+' ')+formatted:'—';
  }
  function renderControls() {
    const T=track(), targets=activeTargets();
    $('ctEnabled').checked=!!T.enabled; styleEl.value=T.randomStyle;
    sensitivityEl.value=String(Math.round(T.sensitivity*100));
    const hasBeats=!!(S.plan.beats&&S.plan.beats.length);
    sensitivityEl.disabled=!hasBeats || S.tap || S.exporting;
    sensitivityEl.parentElement.title=hasBeats?L.sensitivityHint:L.sensitivityAudio;
    sensitivityEl.parentElement.querySelector('output').textContent=`${Math.round(T.sensitivity*100)}%`;
    syncSelect('ctMotion','motion'); syncSelect('ctComposition','composition'); syncSelect('ctAccent','accent'); syncSelect('ctPulse','pulse'); syncSelect('ctTransition','transition');
    syncRange('ctIntensity','intensity',100,'%'); syncRange('ctSpeed','speed',100,'%'); syncRange('ctTransitionDuration','transitionDuration',100,'s');
    // the transition control displays hundredths of a second rather than a percent
    if(targets.length) { const vals=targets.map(target=>targetValue(target,'transitionDuration')),val=vals.reduce((a,b)=>a+b,0)/vals.length; $('ctTransitionDuration').parentElement.querySelector('output').textContent=(vals.every(v=>Math.abs(v-vals[0])<.001)?'':L.mixed+' ')+(val.toFixed(2)+'s'); }
    const scope='';
    $('ctSelection').textContent=targets.length?`${L.selected} ${scope}${targets.length}`:L.noSel;
    $('ctMerge').disabled=!targets.length && !T.blocks.length;
    drawTrack();
  }
  function editTargets(field,value,rememberFirst=true) {
    const targets=targetsForField(); if(!targets.length||S.tap||S.exporting) return;
    if(rememberFirst) remember();targets.forEach(target=>targetSet(target,field,value));persistEdit(true);
  }
  const selectFields=[['ctMotion','motion'],['ctComposition','composition'],['ctAccent','accent'],['ctPulse','pulse'],['ctTransition','transition']];
  selectFields.forEach(([id,field])=>$(id).addEventListener('change',e=>{if(e.target.value!=='')editTargets(field,e.target.value);}));
  let sensitivityEdit=false, sensitivitySourceBlocks=null;
  const finishSensitivity=()=>{
    if(!sensitivityEdit) return;
    sensitivityEdit=false; sensitivitySourceBlocks=null; controlEdit=false; commit(); flushSave(); renderControls(); toastText(L.sensitivityNext);
  };
  sensitivityEl.addEventListener('input',()=>{
    if(sensitivityEl.disabled) return;
    const T=track();
    if(!sensitivityEdit){remember();controlEdit=true;sensitivityEdit=true;sensitivitySourceBlocks=T.blocks.slice();}
    T.sensitivity=clamp((+sensitivityEl.value)/100,0,1);
    const blocks=createBeatBlocks(T,S.plan,sensitivitySourceBlocks);
    if(blocks){T.blocks=blocks;selected.clear();focusedId=anchorId=null;}
    syncPlan(); renderControls();
  });
  sensitivityEl.addEventListener('change',finishSensitivity);
  sensitivityEl.addEventListener('pointerup',finishSensitivity);
  sensitivityEl.addEventListener('pointercancel',finishSensitivity);
  sensitivityEl.addEventListener('blur',finishSensitivity);
  styleEl.addEventListener('change',()=>{const T=track();remember();T.randomStyle=valid(styleEl.value,RANDOM_VALUES);persistEdit(true);});
  $('ctEnabled').addEventListener('change',e=>{const T=track();remember();T.enabled=e.target.checked;persistEdit(true);});
  $('ctRandom').addEventListener('click',randomize); $('ctMerge').addEventListener('click',mergeSelected);
  function bindRange(id,field,min,max,multiplier,suffix) {
    const el=$(id);
    el.addEventListener('input',()=>{
      if(!targetsForField().length) return;
      if(!controlEdit){remember();controlEdit=true;}
      const value=clamp((+el.value)/multiplier,min,max); targetsForField().forEach(target=>targetSet(target,field,value));
      syncPlan(); renderControls();
    });
    const finish=()=>{if(controlEdit){controlEdit=false;commit();flushSave();renderControls();}};
    el.addEventListener('change',finish); el.addEventListener('pointerup',finish); el.addEventListener('pointercancel',finish); el.addEventListener('blur',finish);
  }
  bindRange('ctIntensity','intensity',0,1,100,'%'); bindRange('ctSpeed','speed',0.25,2,100,'%'); bindRange('ctTransitionDuration','transitionDuration',0.1,0.8,100,'s');
  $('ctRandomStyle').setAttribute('aria-label',L.random);
  window.addEventListener('jizura-project-restored', () => {
    syncSpaceModeUI(); renderControls(); drawTrack();
  });

  // Re-render the lane whenever the core timeline redraws; it shares the same zoom and pan.
  const observer = window.ResizeObserver ? new ResizeObserver(drawTrack) : null;
  if(observer) observer.observe(box);
  drawTrack(); renderControls();
  replan();

  function findBlockAt(blocks,time) {
    let lo=0,hi=blocks.length-1;
    while(lo<=hi){const m=(lo+hi)>>1,b=blocks[m];if(time<b.start)hi=m-1;else if(time>=b.end)lo=m+1;else return b;}
    return null;
  }
  function ease(x){x=clamp(x,0,1);return x*x*(3-2*x);}
  function accentPulse(block,plan,time,sectionStart=block.start) {
    if(block.accent==='none') return 0;
    let event=block.start;
    if(block.pulse!=='start'&&plan.beats&&plan.beats.length) {
      let lo=0,hi=plan.beats.length;
      while(lo<hi){const mid=(lo+hi)>>1;if(plan.beats[mid]<=time)lo=mid+1;else hi=mid;}
      let index=lo-1;
      if(index<0) return 0;
      if(block.pulse==='bar') {
        let start=0,end=plan.beats.length;
        while(start<end){const mid=(start+end)>>1;if(plan.beats[mid]<sectionStart-1e-4)start=mid+1;else end=mid;}
        if(index<start) return 0;
        index=start+Math.floor((index-start)/4)*4;
      }
      event=plan.beats[index];
    }
    if(event<block.start-1e-4||event>time) return 0;
    const dt=time-event, dur=clamp(block.accentDuration||0.22,0.06,0.8)/(block.speed||1);
    return dt>=dur?0:Math.pow(1-dt/dur,2);
  }
  function motionFor(block,local,pulse,rect,time,intensity=block.intensity) {
    const strength=intensity, progress=ease(local*clamp(block.speed,0.25,2));
    let scale=1, rot=0, x=0, y=0;
    if(block.motion==='push') scale=1+0.09*strength*progress;
    else if(block.motion==='pull') scale=1+0.09*strength*(1-progress);
    else if(block.motion==='panL'||block.motion==='panR') { scale=1+0.12*strength; x=(block.motion==='panL'?1:-1)*rect.w*0.06*strength*(1-2*progress); }
    else if(block.motion==='orbit') { const a=local*Math.PI*2*block.speed; scale=1+0.12*strength; x=Math.sin(a)*rect.w*0.035*strength; y=Math.cos(a*0.8)*rect.h*0.026*strength; rot=Math.sin(a)*0.035*strength; }
    else if(block.motion==='handheld') { scale=1+0.09*strength; x=Math.sin(time*31)*rect.w*0.012*strength; y=Math.cos(time*37)*rect.h*0.01*strength; rot=Math.sin(time*17)*0.012*strength; }
    else if(block.motion==='whip') { scale=1+0.18*strength; const q=local<0.18?local/0.18:1-(local-0.18)/0.82; x=(block.start%2?1:-1)*rect.w*0.12*strength*(1-2*ease(q)); rot=(block.start%2?1:-1)*0.025*strength*(1-ease(q)); }
    if(block.accent==='zoom') scale*=1+0.14*pulse*strength;
    if(block.accent==='shake'&&pulse>0){x+=Math.sin(time*150)*rect.w*0.018*pulse*strength;y+=Math.cos(time*173)*rect.h*0.015*pulse*strength;rot+=Math.sin(time*79)*0.012*pulse*strength;}
    // Keep translated and rotated frames covering the viewport, including alpha exports.
    scale=Math.max(scale,1+2*Math.max(Math.abs(x)/Math.max(1,rect.w),Math.abs(y)/Math.max(1,rect.h))+Math.abs(rot)*0.7);
    return {scale:Math.max(1,scale),rot,x,y};
  }
  function panelRects(comp,rect) {
    const {x,y,w,h}=rect;
    if(comp==='splitV') return [{x,y,w:w/2,h},{x:x+w/2,y,w:w/2,h}];
    if(comp==='splitH') return [{x,y,w,h:h/2},{x,y:y+h/2,w,h:h/2}];
    if(comp==='quad') return [{x,y,w:w/2,h:h/2},{x:x+w/2,y,w:w/2,h:h/2},{x,y:y+h/2,w:w/2,h:h/2},{x:x+w/2,y:y+h/2,w:w/2,h:h/2}];
    if(comp==='mirror') return [{x,y,w:w/2,h,mirror:false},{x:x+w/2,y,w:w/2,h,mirror:true}];
    return [rect];
  }
  function drawScene(ctx,source,block,plan,time,rect,sourceRect,composition,intensity,pulse) {
    const local=clamp((time-block.start)/Math.max(0.08,block.end-block.start),0,1),M=motionFor(block,local,pulse,rect,time,intensity);
    const panels=panelRects(composition,rect), dpr=source.width/Math.max(1,plan.W);
    for(const p of panels) {
      ctx.save(); ctx.beginPath(); ctx.rect(p.x,p.y,p.w,p.h); ctx.clip();
      const src=sourceRect||{x:0,y:0,w:source.width,h:source.height};
      const fit=Math.max(p.w/src.w,p.h/src.h)*M.scale;
      const dw=src.w*fit,dh=src.h*fit,cx=p.x+p.w/2+M.x,cy=p.y+p.h/2+M.y;
      ctx.translate(cx,cy);ctx.rotate(M.rot);if(p.mirror)ctx.scale(-1,1);
      ctx.drawImage(source,src.x,src.y,src.w,src.h,-dw/2,-dh/2,dw,dh);
      ctx.restore();
    }
    if(composition!=='none') {
      ctx.save();ctx.strokeStyle='rgba(255,255,255,'+(0.25+0.45*intensity)+')';ctx.lineWidth=Math.max(1,2*dpr);ctx.beginPath();
      if(composition==='splitV'||composition==='mirror') {ctx.moveTo(rect.x+rect.w/2,rect.y);ctx.lineTo(rect.x+rect.w/2,rect.y+rect.h);}
      else if(composition==='splitH') {ctx.moveTo(rect.x,rect.y+rect.h/2);ctx.lineTo(rect.x+rect.w,rect.y+rect.h/2);}
      else if(composition==='quad') {ctx.moveTo(rect.x+rect.w/2,rect.y);ctx.lineTo(rect.x+rect.w/2,rect.y+rect.h);ctx.moveTo(rect.x,rect.y+rect.h/2);ctx.lineTo(rect.x+rect.w,rect.y+rect.h/2);}
      ctx.stroke();ctx.restore();
    }
  }
  function renderFrame(instance,ctx,plan,time,opt) {
    const T=plan.cameraTrack;
    if(!T.enabled||!T.blocks||!T.blocks.length) return;
    const section=findBlockAt(T.blocks,time); if(!section) return;
    const block=section,motionBlock=section,transitionStart=section.start;
    const pulseBlock=section;
    if(block.motion==='none'&&block.composition==='none'&&block.accent==='none'&&block.transition==='cut') return;
    const pulse=accentPulse(pulseBlock,plan,time,section.start),transDur=clamp(block.transitionDuration||0.32,0.1,0.8);
    const transitionActive=time>=transitionStart&&time<transitionStart+transDur,entering=block.transition!=='cut'&&transitionActive;
    if(block.motion==='none'&&block.composition==='none'&&pulse===0&&!entering) return;
    const canvas=ctx.canvas,cw=canvas.width,ch=canvas.height;
    let source=instance.__cameraTrackSource;
    if(!source) source=instance.__cameraTrackSource=document.createElement('canvas');
    if(source.width!==cw||source.height!==ch){source.width=cw;source.height=ch;}
    const sx=source.getContext('2d');sx.setTransform(1,0,0,1,0,0);sx.globalAlpha=1;sx.globalCompositeOperation='copy';sx.filter='none';sx.drawImage(canvas,0,0);sx.globalCompositeOperation='source-over';
    const duration=Math.max(0.08,motionBlock.end-motionBlock.start),local=clamp((time-motionBlock.start)/duration);
    const transProgress=ease((time-transitionStart)/transDur);
    let intensity=block.intensity;
    if(block.transition==='zoom') intensity*=transProgress;
    const rects=[];
    if(plan.centerFree&&Array.isArray(plan.zones)&&plan.zones.length) {
      for(const z of plan.zones) rects.push({rect:{x:z.x*cw/plan.W,y:z.y*ch/plan.H,w:z.w*cw/plan.W,h:z.h*ch/plan.H},src:{x:z.x*cw/plan.W,y:z.y*ch/plan.H,w:z.w*cw/plan.W,h:z.h*ch/plan.H}});
    } else rects.push({rect:{x:0,y:0,w:cw,h:ch},src:{x:0,y:0,w:cw,h:ch}});
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.filter='none';
    const wipe=block.transition==='wipe'&&transitionActive;
    if(plan.centerFree||wipe||block.transition==='zoom'||block.transition==='flash') ctx.drawImage(source,0,0);
    else ctx.clearRect(0,0,cw,ch);
    for(const {rect,src} of rects) {
      let comp=block.composition;
      if(block.transition==='split'&&transitionActive) comp='splitV';
      ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,rect.w,rect.h);ctx.clip();
      if(wipe) {
        const p=clamp((time-transitionStart)/transDur);ctx.beginPath();ctx.rect(rect.x,rect.y,rect.w*p,rect.h);ctx.clip();
      }
      drawScene(ctx,source,motionBlock,plan,time,rect,src,comp,intensity,pulse);
      ctx.restore();
    }
    if(block.transition==='flash'&&transitionActive) {
      ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=(1-clamp((time-transitionStart)/transDur))*intensity*0.85;ctx.fillStyle='#fff';ctx.fillRect(0,0,cw,ch);
    }
    if(block.accent==='flash'&&pulse>0) {
      ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=pulse*intensity*0.72;ctx.fillStyle='#fff';ctx.fillRect(0,0,cw,ch);
    }
    if(block.accent==='glitch'&&pulse>0) {
      ctx.globalCompositeOperation='source-atop';ctx.globalAlpha=pulse*intensity*0.8;
      const strips=9, phase=Math.floor(time*24), shift=(Math.sin(phase*12.9898+block.start*78.233)*0.5+0.5)*cw*0.07*intensity;
      for(let i=0;i<strips;i++) {const y=Math.floor((i+0.5)*ch/strips),h=Math.max(1,Math.floor(ch/(strips*2)));ctx.drawImage(source,0,y,cw,h,(i%2?shift:-shift),y,cw,h);}
    }
    ctx.restore();
  }

})();
