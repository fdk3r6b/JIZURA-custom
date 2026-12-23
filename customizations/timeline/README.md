# JIZURA 時間軸客製還原包

版本 1，2026-12-14。官方基準為 [JIZURA v0.14.0](https://github.com/852wa/JIZURA/commit/46a33b7efda08eab72c14e458394f6350959a798)。此包涵蓋當日的瀏覽器版客製，未包含輸出效能實驗、個人歌詞、音訊、瀏覽器儲存資料或 CodeGraph 資料庫。

## 核心更新

請先保留本包及舊版目錄，將官方新版原始碼解壓到另一個資料夾。若要整個換掉工作區，請先將本包 ZIP 移到工作區以外。更新前另存使用中的歌曲專案與音訊，換目錄開啟本機 HTML 時瀏覽器不一定共用舊資料。

需要 Python 3、Git、Node.js、Chrome 和 Python 的 playwright 套件。工具不會自動安裝依賴。請使用可信任的官方原始碼，因為工具會執行新版的 build.py。下列 PowerShell 指令在本說明檔所在目錄執行，兩個路徑換成實際位置，輸出資料夾必須尚未存在。

~~~powershell
$core = 'D:\AI 專案\JIZURA-new'
$out = 'D:\AI 專案\JIZURA-new-timeline'
python -X utf8 .\reapply.py $core $out
~~~

工具以 base.zip 中的官方三個檔案和 timeline.patch 重建客製版本，核對 manifest.json 的 SHA-256，再用 git merge-file 逐檔三方合併。只寫入新副本，略過 .git、.codegraph、node_modules、__pycache__。新副本不含 Git 歷史。若要保留 Git 歷史，可在驗證後把合併過的三個來源檔移植到新版分支，再執行建置與測試。

- 出現 Verified 才表示通過語法、建置和瀏覽器測試。開啟輸出目錄的 zh-hant/index.html 驗收。確認前保留舊版。
- 出現 CONFLICT 就在輸出副本內檢查標記。NEW CORE 是新版，中央是官方舊版，TIMELINE 是客製版。逐處保留新版邏輯並整合客製行為，移除衝突標記。此時副本內原有 HTML 尚未重建。
- 若檔案改名、編輯器架構更換或測試定位失效，依下面的功能對照手動移植及調整測試。未來版本無法保證自動合併成功。
- 解決衝突或修正建置、測試後，執行下列指令。它會直接在指定輸出副本建置及測試，不會再套一次補丁。

~~~powershell
python -X utf8 .\reapply.py $core $out --resume
~~~

回退時回到原本保留的專案目錄即可。原版輸入和舊版專案不會被工具改寫。已完整套用的來源會提示 Already applied。不要把舊的 index.html、整份 JS 或 CSS 直接蓋回新版。

## 功能對照與驗收

| 檔案 | 需保留的行為與定位 |
| --- | --- |
| src/12_ui.js | tlDragTo、tlCutDragTo、TL.resize。句首與句尾能互推、留空，最短 0.35 秒，句內分鏡間距 0.22 秒。拖曳期間指針固定，若片尾縮到指針之前則放開時才限制在新片尾。 |
| src/12_ui.js | insertAtTime、insertedLyrics。雙擊插詞保留後句時間、LRC、覆寫、選取和輸出範圍。既有手動分鏡標記的雙擊重設優先。 |
| src/12_ui.js | bindSelection、selectClip、syncSelection、editCut、applyTechnique。單擊、Ctrl 跳選、Shift 連選、Ctrl+Shift 追加、Ctrl+A 全選、Esc 取消。輸入框保留文字快捷鍵。 |
| src/12_ui.js | 直接在原工具編輯所選句的所有分鏡，混合值提示、鎖定略過、指針與選取分離。版面、進場、停留、退場、裝飾、文字效果、背景、運鏡、畫面效果及轉場。全域專案設定與歌詞文字仍有各自作用範圍。 |
| src/08_planner.js | timing.lineEnds、lastDur、visEnd、cutTech 的 batchFields、preferJoin、joinBoth、manualFx。保留重複歌詞隔離及轉場優先順序。讀取舊專案需容許缺少新增欄位。 |
| app/style.css | tl-selection、selected-line、editing-selection。時間軸選取數量、清單高亮與手法卡片狀態。 |

測試腳本會使用隔離 Chrome 工作階段載入繁中版，在記憶體加入狀態讀取入口，封鎖外部資源。select 驗證選取、套用、復原與重載，push 驗證拖曳、指針與邊界，insert 驗證插詞、LRC、首尾及復原。另以實際歌曲確認音訊同步、儲存後再載入、短段 MP4 和各語系介面。自動測試未涵蓋完整輸出和 AE。

## 後續維護

更新成功後，保留此包作為歷史基準。要為下一版另製還原包，以同一新版的乾淨官方提交建立 base.zip，僅取上述三個檔案。以該提交和通過驗證的客製來源產生 git diff --full-index，更新 manifest.json 的提交、版本與正規化為 LF 的客製檔案 SHA-256。於乾淨副本重跑 reapply.py，核對七版 HTML 與來源檔後再封裝。sitemap.xml 的日期由 build.py 產生，不納入補丁。此包為固定快照，不會自動吸收後續修改。
