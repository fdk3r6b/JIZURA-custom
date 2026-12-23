# 歌詞搜尋與替換

在歌詞輸入框下方點「搜尋與替換」，或在框中按 Ctrl+H。選取的單行文字會自動帶入搜尋欄。搜尋區分大小寫，以字面比對，範圍為整份歌詞，略過時間戳、註解行、間奏行及 LRC 資訊行。歌詞內的排版符號也可搜尋。

- 按上一筆或下一筆檢視目前命中位置與單筆預覽，再按「替換這筆」或「全部替換」。
- 替換欄留空即刪除。勾選「替換成換行」會移除命中的字串並換行。例：搜尋「，」即可將「春，雨」變成兩行。
- 支援原編輯器的復原與重做。分行時，原句的個別樣式留在第一段，手動句尾留在最後一段，原句若已選取則分出的各段一併選取。有時間標記的歌曲會在原句時段內均分新起點，遇到無法保留既有起點的狀況會拒絕寫入。無時間標記的歌詞使用原本自動計時。

## 核心更新

此擴充以 JIZURA v0.14.0 加上時間軸客製 r1 為基準。更新時先參考 customizations/timeline/README.md 將時間軸移植至新核心，再將本包的 build_custom.py 和 extensions/ 複製到移植完成的目錄。不要覆蓋新版 src 或 app。從該目錄執行：

~~~powershell
python -X utf8 build_custom.py
python -X utf8 extensions/lyric-replace/test_editor.py
python -X utf8 customizations/timeline/test_timeline.py
~~~

若使用獨立的時間軸還原包，最後一行改用還原包內測試腳本的實際路徑。需要 Python、Node.js；測試需要 Python Playwright 與 Chrome。建置會先在暫存副本執行原版 build.py，檢查入口後將 editor.js 與 editor.css 注入各語系 HTML，保留原始碼。只執行原版 build.py 會產生不含此擴充的版本，重新執行 build_custom.py 即可恢復。

相依介面包含 boot、S、J.parseLyrics、J.computeTiming、J.plan、LRC_PREFIX、ED、edSnap、replan、flushSave。核心重構若變更上述介面，先調整擴充與建置檢查再發布。
