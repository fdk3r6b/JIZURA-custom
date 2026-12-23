# 時間軸框選及右鍵樣式

適用於 JIZURA v0.14.0 加上 timeline r1。完整擴充包包含 build_custom.py、歌詞搜尋替換、樣式剪貼簿和框選。先使用 customizations/timeline/README.md 的步驟還原時間軸，然後將本包解壓到該專案根目錄，執行下列指令。

~~~powershell
python -X utf8 build_custom.py
python -X utf8 extensions/style-clipboard/test_track.py
python -X utf8 extensions/lyric-replace/test_editor.py
python -X utf8 customizations/timeline/test_timeline.py
~~~

最後一項使用時間軸還原包中的測試檔，如未放入專案，請改用該檔案的實際路徑。需要 Python、Node.js、Chrome 和 Python Playwright。建置只更新各語系 HTML。停用個別擴充時將該擴充目錄移出 extensions 再建置。hooks.json 在建置副本中插入必要邏輯，若新版核心接點不唯一，工具會停止發布。

- 在時間軸片段區按住左鍵橫向拖曳，選取範圍碰到的歌詞句。Ctrl 或 Cmd 拖曳追加，Esc 取消這次框選。上方時間刻度仍可移動指針。句首、尾、分鏡把手維持拖曳調整時間。
- 右鍵點時間軸分鏡複製該分鏡，點歌詞清單文字複製整句分鏡。文字輸入框保留原生選單。樣式暫存在當前分頁，重新載入會清空剪貼簿。
- 右鍵點已多選的句子貼上時，套用至選取中的未鎖定歌詞。點選取範圍外則只貼上到右鍵所在目標。單一時間軸分鏡取來源第一個樣式，整句或多選則按來源順序循環套用，不新增或刪除分鏡。
- 樣式包含排版、進場、停留、退場、文字效果、裝飾、背景、運鏡、畫面效果和適用的轉場。保留目標文字和時長。動態參數會依目標內容重新排版，轉場須有相接的前一鏡。全曲字體、配色、輸出設定不在複製範圍。用原本的樣式上一步、下一步復原及重做。
