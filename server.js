const express = require('express');
const cors = require('cors');
const path = require('path');
const { runScraper } = require('./scraper');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 9090;

// Middleware
app.use(cors());
app.use(express.json());

// 靜態檔案服務 (前端)
app.use(express.static(path.join(__dirname)));

// 取得當前物品清單 API
app.get('/api/items', (req, res) => {
    try {
        const itemsPath = path.join(__dirname, 'items.json');
        const itemsStr = fs.readFileSync(itemsPath, 'utf8');
        res.json(JSON.parse(itemsStr));
    } catch (err) {
        res.status(500).json({ error: '無法讀取行情資料' });
    }
});

// 手動觸發爬蟲 API
app.post('/api/scrape', async (req, res) => {
    try {
        console.log('API trigger: /api/scrape');
        const result = await runScraper();
        if (result.success) {
            res.json(result);
        } else {
            res.status(500).json(result);
        }
    } catch (error) {
        console.error('API Error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// 啟動 Server
app.listen(PORT, () => {
    console.log(`✅ 伺服器啟動於 http://localhost:${PORT}`);
    console.log(`   請開啟瀏覽器或是按 Ctrl+C 停止`);
});
