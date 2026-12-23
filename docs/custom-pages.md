# JIZURA 自訂版部署

GitHub Pages 透過 `.github/workflows/custom-pages.yml` 自動建置並部署。推送到 main 後，工作流程會執行 `build_custom.py`，再將七種語系的網頁部署到 Pages。

繁體中文入口為 https://fdk3r6b.github.io/JIZURA-custom/zh-hant/ 。

擴充功能位於 `extensions/`。核心更新時，請先依 `extensions/README.md` 與 `customizations/timeline/README.md` 核對接點並重建。若更改儲存庫名稱，請同步更新工作流程的 `PAGES_BASE_URL`。
