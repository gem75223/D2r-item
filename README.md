# D2R 基礎裝備交易指南（GitHub Pages）

這個專案現在可直接部署成靜態網頁，並讀取 `items.json` 顯示交易底材資料。

## 專案結構
- `index.html`：網頁入口
- `style.css`：畫面樣式
- `script.js`：載入與篩選 `items.json`
- `d2r_bases_trade_guide_split.md`：人工維護的資料來源（Markdown 表格）
- `generate_json.js`：將 Markdown 轉成 `items.json`
- `items.json`：前端讀取的資料檔
- `.github/workflows/deploy-pages.yml`：GitHub Pages 自動部署流程

## 更新資料
```bash
node generate_json.js
```

## 本地測試
```bash
python -m http.server 8000
# 開啟 http://localhost:8000
```

## 部署到 GitHub Pages
1. 把專案推到 GitHub 的 `main` 分支。
2. 到 GitHub 專案設定：`Settings` → `Pages`。
3. 在 `Build and deployment` 選擇 `Source: GitHub Actions`。
4. 之後每次 push 到 `main`，`Deploy static site to GitHub Pages` workflow 都會自動部署。
5. 部署完成後，網址會是：
   - `https://<你的帳號>.github.io/<repo-name>/`

## Markdown 表格欄位格式
| 類別 | 底材 | 洞數 | 無形 | ED | 交易備註 |
|---|---|---|---|---|---|
| 武器 | 水晶劍 | 4 | 否 | 0 | 靈魂常用底材 |

欄位轉換規則：
- `洞數`、`ED` 轉為數字
- `無形` 只有 `是` 會轉成 `true`
- 去重鍵：`類別 + 底材 + 洞數 + 無形 + ED`
