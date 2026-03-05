# D2R 基礎裝備交易指南 (Mobile Webpage)

## 目錄
- `index.html` – 手機友善的入口頁面
- `style.css` – 深色主題與響應式布局
- `script.js` – 動態載入 `items.json`、卡片點擊彈窗
- `items.json` – 從 `d2r_bases_trade_guide_split.md` 轉換的資料檔（已包含示例條目）
- `d2r_bases_trade_guide_split.md` – 拆分「洞數、無形、ED」欄位的完整交易指南
- `README.md` – 本說明文件
- `.gitignore` – 忽略不需要上傳的檔案（如 `node_modules/`）

## 部署到 GitHub Pages
1. **建立 GitHub Repository**
   ```bash
   git init
   git remote add origin https://github.com/<your‑username>/<repo‑name>.git
   ```
2. **將檔案加入版本控制**
   ```bash
   git add .
   git commit -m "Initial commit – D2R mobile trade guide"
   ```
3. **推送至 GitHub**
   ```bash
   git push -u origin main
   ```
4. **啟用 GitHub Pages**
   - 前往 GitHub repo 設定頁面 → **Pages**。
   - 在 **Source** 選擇 `main` 分支的根目錄 (`/`)，點擊 **Save**。
   - 稍待片刻，即可在 `https://<your‑username>.github.io/<repo‑name>/` 看到手機版指南。

## 若要更新資料
- 修改 `d2r_bases_trade_guide_split.md` 或直接編輯 `items.json`（建議使用 `node generate_json.js` 重新產生完整 JSON）。
- 重新提交並推送即可，GitHub Pages 會自動刷新。

## 本地測試
```bash
# 只要有一個簡易 HTTP server 即可，例如使用 Python
python -m http.server 8000
# 然後在瀏覽器開啟 http://localhost:8000
```

## 其他說明
- **.gitignore** 已加入 `node_modules/`（若您使用 `npm` 產生 JSON）以及其他暫存檔。
- 若想使用 npm 管理腳本，可自行在根目錄建立 `package.json`，但此專案僅需靜態檔案即可。

---
*此檔案與其他資源已全部生成於 `C:\Users\Gem_Hsu.DOMAIN\.gemini\antigravity\brain\f14294db-26be-434e-8bec-d41582240dc7` 目錄下。*
