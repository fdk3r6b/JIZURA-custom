# JIZURA 自訂版部署

此為 [JIZURA 上游專案](https://github.com/852wa/JIZURA) 的非官方修改版。原始程式採 MIT 授權，版權與授權聲明保留在 `LICENSE`。客製版已合併 v0.14.2 主分支提交 `4e308ab`。原本的快照歷史與上游歷史各自起始，合併時以 v0.14.0 為檔案比對基準。

本機可透過 `git fetch upstream` 取得上游更新，再核對核心接點與擴充。若尚未設定 upstream，執行 `git remote add upstream https://github.com/852wa/JIZURA.git`。

GitHub Pages 透過 `.github/workflows/custom-pages.yml` 自動建置並部署。推送到 main 後，工作流程會執行 `build_custom.py`，再將七種語系的網頁部署到 Pages。

繁體中文入口為 https://fdk3r6b.github.io/JIZURA-custom/zh-hant/ 。

擴充功能位於 `extensions/`。核心更新時，請先依 `extensions/README.md` 與 `customizations/timeline/README.md` 核對接點並重建。若更改儲存庫名稱，請同步更新工作流程的 `PAGES_BASE_URL`。
