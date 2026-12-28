# JIZURA 自訂版

以歌詞與音樂製作動態歌詞影片的瀏覽器編輯器。此版本基於 [JIZURA v0.14.2 主分支](https://github.com/852wa/JIZURA/commit/4e308abecd8d0fa0b85d0664218aea473aaed690)，加入時間軸與 R3.55 擴充功能。

**[開啟繁體中文編輯器](https://fdk3r6b.github.io/JIZURA-custom/zh-hant/)** · [其他語系](https://fdk3r6b.github.io/JIZURA-custom/) · [擴充功能說明](extensions/README.md)

## 主要改進

| 功能 | 使用方式 |
| --- | --- |
| 字幕分鏡 | 點選片段，使用 Ctrl／⌘ 跳選、Shift 連選或拖曳框選，批次調整樣式與動畫速率。 |
| 時間軸編輯 | 點選空檔按 Delete 延伸前段。複選片段後拖曳中央，可保持各段長度一起移動。 |
| 片段邊界 | 預設連動相鄰片段。按住 Ctrl／⌘ 拖曳邊界可建立空隙。 |
| 子片段顯示 | 子片段使用虛線外框，直接拖曳片段邊緣調整長度。 |
| 標題片段 | 點選時間軸開頭的標題或左側標題列，調整樣式。Ctrl／⌘ 跳選、Shift 連選與框選皆可包含標題，輸出範圍自動更新。 |
| 歌詞編輯 | 支援搜尋替換、插入換行，以及右鍵複製與貼上樣式。 |
| 左側歌詞 | 點擊歌詞卡片的行號、邊緣或空白處即可定位到該行。 |
| 畫面編輯室 | 依音訊節拍與強度建立畫面分段，調整節奏敏感度、鏡頭、構圖與節拍點綴。 |
| 參數浮窗 | 浮窗可移動、縮放，會記住位置與大小。套用樣式後保持開啟，切換片段時自動定位選中縮圖。 |
| 還原與重做 | 使用 Ctrl／⌘+Z 還原，Ctrl／⌘+Shift+Z 或 Ctrl+Y 重做。 |
| 間奏 | Ctrl／⌘ 拖曳建立的空隙會播放間奏畫面，可單獨選取、調整樣式或設為空白。 |
| 輸出範圍 | 多選字幕片段時自動更新輸出範圍，涵蓋最早至最晚選取片段之間的時間。 |
| 影片輸出 | 優先嘗試硬體編碼，支援背景輸出。實際可用性依瀏覽器及裝置而定。 |

## 快速開始

1. 開啟 [繁體中文編輯器](https://fdk3r6b.github.io/JIZURA-custom/zh-hant/)，載入音訊並輸入歌詞。
2. 調整時間軸上的片段，選取手法、動畫速率與畫面效果。
3. 在「畫面編輯室」調整節奏敏感度與鏡頭樣式。
4. 預覽後選擇輸出格式與範圍，開始匯出。

影片輸出建議使用支援 WebCodecs 的新版 Chrome 或 Edge。瀏覽器需允許本機儲存，才能保留專案及浮窗偏好。

## 本機建置

需要 Python 3 和 Node.js。在專案根目錄執行

```powershell
python -X utf8 build_custom.py
python -m http.server 8000
```

開啟 [本機繁體中文版](http://localhost:8000/zh-hant/)。建置會產生七種語系的網頁。請使用 `build_custom.py` 以載入擴充。

## 專案結構

- `src/`、`app/`、`vendor/` 為核心程式、介面與相依套件。
- `extensions/` 為自訂功能及核心接點，說明見 [擴充文件](extensions/README.md)。
- `customizations/` 保存時間軸與歷版擴充封裝。
- `.github/workflows/custom-pages.yml` 在推送至 `main` 後自動建置及部署 GitHub Pages。

更新核心時，請先核對時間軸與擴充接點，詳見 [部署與上游更新說明](docs/custom-pages.md)。

## 來源與授權

本儲存庫為非官方修改版。原始 JIZURA 由 [hakoniwa／852wa](https://github.com/852wa/JIZURA) 開發，原版說明保留於 [README.upstream.md](README.upstream.md)。自訂時間軸與擴充由本版本另外維護。

原始程式採用 [MIT 授權](LICENSE)，散布時請保留版權及授權聲明。第三方套件資訊見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
