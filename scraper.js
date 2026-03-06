/**
 * D2R 交易行情自動爬蟲
 * 從 PTT DIABLO 板抓取最新交易文章，解析物品行情，更新 items.json
 *
 * 使用方式: node scraper.js
 */

const https = require('https');
const http = require('http');
const { parse } = require('node-html-parser');
const fs = require('fs');
const path = require('path');

// ── 設定 ──
const PTT_BASE = 'https://www.ptt.cc';
const BOARD_URL = '/bbs/DIABLO/index.html';
const PAGES_TO_SCAN = 5;          // 掃描最新幾頁
const MAX_ARTICLES = 80;          // 最多讀取幾篇文章
const ITEMS_JSON = path.join(__dirname, 'items.json');

// ── 符文價值表 (用於比較和排序) ──
const RUNE_VALUES = {
    'PG': 1, '完紫': 1, '完美寶石': 1,
    'Eld': 2, 'Tir': 3, 'Nef': 4, 'Eth': 5, 'Ith': 6,
    'Tal': 7, 'Ral': 8, 'Ort': 9, 'Thul': 10,
    'Amn': 12, 'Sol': 14, 'Shael': 16, 'Dol': 18,
    'Hel': 20, 'Io': 22, 'Lum': 24, 'Ko': 28,
    'Fal': 32, 'Lem': 40, 'Pul': 60, 'Um': 100,
    'Mal': 170, 'Ist': 280, 'Gul': 450, 'Vex': 750,
    'Ohm': 1200, 'Lo': 2000, 'Sur': 3400, 'Ber': 5500,
    'Jah': 6000, 'Cham': 1500, 'Zod': 3000,
};

// ── 物品關鍵字資料庫 ──
// 每組: { keywords: [中英文關鍵字], category, subCategory, d2rWorldUrl }
const ITEM_KEYWORDS = [
    // === 護甲 ===
    { keywords: ['法師鎧甲', 'Mage Plate', '法師鎧'], category: 'armor', subCategory: '鎧甲', traderie: 'mage+plate' },
    { keywords: ['執政官鎧甲', 'Archon Plate', '執政官'], category: 'armor', subCategory: '鎧甲', traderie: 'archon+plate' },
    { keywords: ['灰暮壽衣', 'Dusk Shroud', '灰暮'], category: 'armor', subCategory: '鎧甲', traderie: 'dusk+shroud' },
    { keywords: ['編織銀甲', 'Wire Fleece'], category: 'armor', subCategory: '鎧甲', traderie: 'wire+fleece' },
    { keywords: ['大神盔甲', 'Great Hauberk'], category: 'armor', subCategory: '鎧甲', traderie: 'great+hauberk' },
    { keywords: ['漆甲', 'Lacquered Plate'], category: 'armor', subCategory: '鎧甲', traderie: 'lacquered+plate' },
    { keywords: ['神聖盔甲', 'Sacred Armor'], category: 'armor', subCategory: '鎧甲', traderie: 'sacred+armor' },
    { keywords: ['影皮甲', 'Shadow Plate'], category: 'armor', subCategory: '鎧甲', traderie: 'shadow+plate' },
    { keywords: ['符文鎧甲', 'Loricated Mail'], category: 'armor', subCategory: '鎧甲', traderie: 'loricated+mail' },
    { keywords: ['蛇皮甲', 'Serpentskin Armor', '蛇皮'], category: 'armor', subCategory: '鎧甲', traderie: 'serpentskin+armor' },

    // === 盾牌 ===
    { keywords: ['君主盾', 'Monarch', '統盾', '白統'], category: 'armor', subCategory: '盾牌', traderie: 'monarch' },
    { keywords: ['朝聖骨盾', 'Troll Nest'], category: 'armor', subCategory: '盾牌', traderie: 'troll+nest' },
    { keywords: ['神聖小盾', 'Sacred Targe', '聖騎盾'], category: 'armor', subCategory: '盾牌', traderie: 'sacred+targe' },
    { keywords: ['神聖圓盾', 'Sacred Rondache'], category: 'armor', subCategory: '盾牌', traderie: 'sacred+rondache' },
    { keywords: ['異教圓盾', 'Heraldic Shield', '異教盾'], category: 'armor', subCategory: '盾牌', traderie: 'heraldic+shield' },
    { keywords: ['尊貴盾', 'Vortex Shield', '旋盾'], category: 'armor', subCategory: '盾牌', traderie: 'vortex+shield' },

    // === 頭盔 ===
    { keywords: ['骸骨面罩', 'Bone Visage'], category: 'armor', subCategory: '頭盔', traderie: 'bone+visage' },
    { keywords: ['暗金破壞者', 'Demonhead'], category: 'armor', subCategory: '頭盔', traderie: 'demonhead' },
    { keywords: ['尊冠', 'Diadem', '皇冠'], category: 'armor', subCategory: '頭盔', traderie: 'diadem' },
    { keywords: ['環形冠', 'Circlet', '頭環'], category: 'armor', subCategory: '頭盔', traderie: 'circlet' },
    { keywords: ['追隨者面甲', 'Shako'], category: 'armor', subCategory: '頭盔', traderie: 'shako' },

    // === 腰帶 ===
    { keywords: ['食人魔腰帶', 'Vampirefang Belt'], category: 'armor', subCategory: '腰帶', traderie: 'vampirefang+belt' },
    { keywords: ['巨魔腰帶', 'Troll Belt'], category: 'armor', subCategory: '腰帶', traderie: 'troll+belt' },
    { keywords: ['密思利腰帶', 'Mithril Coil'], category: 'armor', subCategory: '腰帶', traderie: 'mithril+coil' },

    // === 手套 ===
    { keywords: ['吸血鬼手套', 'Vampirebone Gloves'], category: 'armor', subCategory: '手套', traderie: 'vampirebone+gloves' },
    { keywords: ['粉碎護手', 'Crusader Gauntlets'], category: 'armor', subCategory: '手套', traderie: 'crusader+gauntlets' },
    { keywords: ['食人魔護手', 'Ogre Gauntlets'], category: 'armor', subCategory: '手套', traderie: 'ogre+gauntlets' },

    // === 鞋子 ===
    { keywords: ['密語之靴', 'Mirrored Boots'], category: 'armor', subCategory: '鞋子', traderie: 'mirrored+boots' },
    { keywords: ['刺客靴', 'Shadow Dancers'], category: 'armor', subCategory: '鞋子', traderie: 'shadow+dancers' },

    // === 刀劍 ===
    { keywords: ['幻化之刃', 'Phase Blade', '幻化'], category: 'weapon', subCategory: '刀劍', traderie: 'phase+blade' },
    { keywords: ['水晶劍', 'Crystal Sword'], category: 'weapon', subCategory: '刀劍', traderie: 'crystal+sword' },
    { keywords: ['闊劍', 'Broad Sword'], category: 'weapon', subCategory: '刀劍', traderie: 'broad+sword' },
    { keywords: ['巨神之刃', 'Colossus Blade', '巨神刃'], category: 'weapon', subCategory: '刀劍', traderie: 'colossus+blade' },
    { keywords: ['巨神劍', 'Colossus Sword'], category: 'weapon', subCategory: '刀劍', traderie: 'colossus+sword' },
    { keywords: ['炎魔之刃', 'Balrog Blade'], category: 'weapon', subCategory: '刀劍', traderie: 'balrog+blade' },
    { keywords: ['征服劍', 'Conquest Sword'], category: 'weapon', subCategory: '刀劍', traderie: 'conquest+sword' },
    { keywords: ['幽靈寬劍', 'Phantom Blade'], category: 'weapon', subCategory: '刀劍', traderie: 'phantom+blade' },

    // === 斧 ===
    { keywords: ['狂戰士斧', 'Berserker Axe', '狂戰斧'], category: 'weapon', subCategory: '斧', traderie: 'berserker+axe' },
    { keywords: ['幽靈之斧', 'Ghost Axe'], category: 'weapon', subCategory: '斧', traderie: 'ghost+axe' },
    { keywords: ['冠軍之斧', 'Champion Axe'], category: 'weapon', subCategory: '斧', traderie: 'champion+axe' },
    { keywords: ['暗金之斧', 'Glorious Axe'], category: 'weapon', subCategory: '斧', traderie: 'glorious+axe' },

    // === 長柄武器 ===
    { keywords: ['銳利之斧', 'Thresher', '銳利'], category: 'weapon', subCategory: '長柄武器', traderie: 'thresher' },
    { keywords: ['巨型斬鐮', 'Giant Thresher', '巨斬鐮'], category: 'weapon', subCategory: '長柄武器', traderie: 'giant+thresher' },
    { keywords: ['神祕之斧', 'Cryptic Axe'], category: 'weapon', subCategory: '長柄武器', traderie: 'cryptic+axe' },
    { keywords: ['巨神之斧', 'Colossus Voulge'], category: 'weapon', subCategory: '長柄武器', traderie: 'colossus+voulge' },
    { keywords: ['大神之斧', 'Great Poleaxe'], category: 'weapon', subCategory: '長柄武器', traderie: 'great+poleaxe' },
    { keywords: ['戰鎚', 'Ogre Axe'], category: 'weapon', subCategory: '長柄武器', traderie: 'ogre+axe' },

    // === 長矛 ===
    { keywords: ['捕人叉', 'Mancatcher'], category: 'weapon', subCategory: '長矛', traderie: 'mancatcher' },
    { keywords: ['幽靈長矛', 'Ghost Spear'], category: 'weapon', subCategory: '長矛', traderie: 'ghost+spear' },

    // === 釘鎚 / 連枷 ===
    { keywords: ['連枷', 'Flail'], category: 'weapon', subCategory: '釘鎚', traderie: 'flail' },
    { keywords: ['飛輪頭鎚', 'Knout'], category: 'weapon', subCategory: '釘鎚', traderie: 'knout' },
    { keywords: ['暗殺之星', 'Scourge'], category: 'weapon', subCategory: '釘鎚', traderie: 'scourge' },

    // === 重槌 ===
    { keywords: ['雷霆重鎚', 'Thunder Maul', '雷鎚'], category: 'weapon', subCategory: '重槌', traderie: 'thunder+maul' },
    { keywords: ['食人魔之錘', 'Ogre Maul', '食人魔錘'], category: 'weapon', subCategory: '重槌', traderie: 'ogre+maul' },
    { keywords: ['傳世重鎚', 'Legendary Mallet'], category: 'weapon', subCategory: '重槌', traderie: 'legendary+mallet' },

    // === 權杖 ===
    { keywords: ['統治權杖', 'Caduceus'], category: 'weapon', subCategory: '權杖', traderie: 'caduceus' },

    // === 法杖 ===
    { keywords: ['大法師之杖', 'Archon Staff'], category: 'weapon', subCategory: '法杖', traderie: 'archon+staff' },

    // === 弓 ===
    { keywords: ['鑽石弓', 'Diamond Bow'], category: 'weapon', subCategory: '弓', traderie: 'diamond+bow' },
    { keywords: ['幽靈弓', 'Shadow Bow'], category: 'weapon', subCategory: '弓', traderie: 'shadow+bow' },
    { keywords: ['十字弓', 'Crusader Bow'], category: 'weapon', subCategory: '弓', traderie: 'crusader+bow' },
    { keywords: ['巨砲弓', 'Grand Matron Bow'], category: 'weapon', subCategory: '弓', traderie: 'grand+matron+bow' },
    { keywords: ['信仰之弓', 'Matriarchal Bow'], category: 'weapon', subCategory: '弓', traderie: 'matriarchal+bow' },

    // === 弩 ===
    { keywords: ['惡魔弩', 'Demon Crossbow'], category: 'weapon', subCategory: '弩', traderie: 'demon+crossbow' },
    { keywords: ['歌利亞弩', 'Colossus Crossbow'], category: 'weapon', subCategory: '弩', traderie: 'colossus+crossbow' },

    // === 拳刃 (刺客) ===
    { keywords: ['影殺者', 'Suwayyah'], category: 'weapon', subCategory: '拳刃', traderie: 'suwayyah' },
    { keywords: ['征服者拳刃', 'Runic Talons'], category: 'weapon', subCategory: '拳刃', traderie: 'runic+talons' },

    // === 標槍 ===
    { keywords: ['泰坦之矛', 'Matriarchal Javelin'], category: 'weapon', subCategory: '標槍', traderie: 'matriarchal+javelin' },
    { keywords: ['雷霆之矛', 'Thunderstroke'], category: 'weapon', subCategory: '標槍', traderie: 'thunderstroke' },
];

// ── 符文之語關鍵字 (用於輔助辨識物品) ──
const RUNEWORD_KEYWORDS = {
    '謎團': ['法師鎧甲', '執政官鎧甲', '灰暮壽衣', 'Mage Plate', 'Archon Plate', 'Dusk Shroud'],
    'Enigma': ['法師鎧甲', '執政官鎧甲', '灰暮壽衣', 'Mage Plate', 'Archon Plate', 'Dusk Shroud'],
    '剛毅': ['執政官鎧甲', '漆甲', '神聖盔甲', 'Archon Plate', 'Lacquered Plate', 'Sacred Armor'],
    'Fortitude': ['執政官鎧甲', '漆甲', '神聖盔甲'],
    '精神': ['君主盾', '水晶劍', 'Monarch', 'Crystal Sword'],
    'Spirit': ['君主盾', '水晶劍', 'Monarch', 'Crystal Sword'],
    '悔恨': ['幻化之刃', '狂戰士斧', '巨神之刃', 'Phase Blade', 'Berserker Axe'],
    'Grief': ['幻化之刃', '狂戰士斧', '巨神之刃', 'Phase Blade', 'Berserker Axe'],
    '無限': ['銳利之斧', '巨型斬鐮', '神祕之斧', '捕人叉', 'Thresher', 'Giant Thresher', 'Cryptic Axe'],
    'Infinity': ['銳利之斧', '巨型斬鐮', '神祕之斧', '捕人叉'],
    '眼光': ['銳利之斧', '巨型斬鐮', '神祕之斧', '巨神之斧', 'Thresher', 'Cryptic Axe'],
    'Insight': ['銳利之斧', '巨型斬鐮', '神祕之斧', '巨神之斧'],
    '橡樹之心': ['連枷', 'Flail'],
    'HOTO': ['連枷', 'Flail'],
    '死亡呼吸': ['巨神劍', '雷霆重鎚', '狂戰士斧', 'Colossus Sword', 'Thunder Maul'],
    'EBOTD': ['巨神劍', '雷霆重鎚', '狂戰士斧'],
    'CTA': ['連枷', '水晶劍', 'Crystal Sword', 'Flail'],
    '戰爭召喚': ['連枷', '水晶劍'],
    '靈光': ['銳利之斧', '巨型斬鐮', '巨神之斧', 'Thresher', 'Giant Thresher'],
};

// ── HTTP 請求工具 ──
function httpGet(url) {
    return new Promise((resolve, reject) => {
        const client = url.startsWith('https') ? https : http;
        const options = {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Cookie': 'over18=1',
            }
        };
        client.get(url, options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve(data));
        }).on('error', reject);
    });
}

// ── PTT 解析 ──

// 取得文章列表
async function getPttArticleList(pages) {
    const articles = [];
    let currentUrl = PTT_BASE + BOARD_URL;

    for (let p = 0; p < pages; p++) {
        console.log(`📄 讀取 PTT 第 ${p + 1} 頁...`);
        try {
            const html = await httpGet(currentUrl);
            const root = parse(html);

            // 找所有文章連結
            const entries = root.querySelectorAll('.r-ent');
            for (const entry of entries) {
                const titleEl = entry.querySelector('.title a');
                if (!titleEl) continue;

                const title = titleEl.text.trim();
                const href = titleEl.getAttribute('href');

                // 只收 [交易] 或 [競標] 的 D2R 文章
                if ((title.includes('[交易]') || title.includes('[競標]')) &&
                    (title.includes('D2R') || title.includes('D2r') || title.includes('d2r'))) {
                    const dateEl = entry.querySelector('.date');
                    articles.push({
                        title,
                        url: PTT_BASE + href,
                        date: dateEl ? dateEl.text.trim() : '',
                    });
                }
            }

            // 找上一頁連結
            const prevLink = root.querySelectorAll('.btn-group-paging a')[1];
            if (prevLink) {
                currentUrl = PTT_BASE + prevLink.getAttribute('href');
            } else {
                break;
            }
        } catch (err) {
            console.error(`  ❌ 讀取頁面失敗: ${err.message}`);
            break;
        }
    }

    console.log(`  ✅ 共找到 ${articles.length} 篇交易文章\n`);
    return articles.slice(0, MAX_ARTICLES);
}

// 讀取單篇文章內容
async function getPttArticleContent(url) {
    try {
        const html = await httpGet(url);
        const root = parse(html);

        // 取得主要內容
        const mainContent = root.querySelector('#main-content');
        if (!mainContent) return null;

        // 移除推文以外的 meta 資訊
        const text = mainContent.text;

        // 取得發文日期
        const metas = root.querySelectorAll('.article-metaline');
        let dateStr = '';
        for (const meta of metas) {
            const tag = meta.querySelector('.article-meta-tag');
            if (tag && tag.text === '時間') {
                dateStr = meta.querySelector('.article-meta-value')?.text || '';
            }
        }

        return { text, dateStr, url };
    } catch (err) {
        return null;
    }
}

// ── 價格解析 ──

// 從文字中提取價格資訊
function extractPrices(text) {
    const prices = [];

    // 匹配 p 幣價格: 數字+p 或 數字+P
    const pPriceRegex = /(\d[\d,]*)\s*[pP](?:\b|幣)/g;
    let match;
    while ((match = pPriceRegex.exec(text)) !== null) {
        const value = parseInt(match[1].replace(/,/g, ''));
        if (value > 0 && value < 1000000) {
            prices.push({ type: 'p', value, raw: match[0] });
        }
    }

    // 匹配符文名稱
    const runeNames = Object.keys(RUNE_VALUES).filter(r => r.length > 2);
    for (const rune of runeNames) {
        const runeRegex = new RegExp(`(\\d+)?\\s*${rune}(?:\\b|符)`, 'gi');
        while ((match = runeRegex.exec(text)) !== null) {
            const qty = match[1] ? parseInt(match[1]) : 1;
            prices.push({
                type: 'rune',
                rune,
                qty,
                value: RUNE_VALUES[rune] * qty,
                raw: match[0],
            });
        }
    }

    return prices;
}

// 將價格轉為顯示字串
function priceToString(prices) {
    if (prices.length === 0) return null;

    // 找出最有代表性的價格
    const runePrices = prices.filter(p => p.type === 'rune');
    const pPrices = prices.filter(p => p.type === 'p');

    const parts = [];
    if (runePrices.length > 0) {
        // 去重
        const unique = [...new Set(runePrices.map(r => r.rune))];
        parts.push(unique.join(' ~ '));
    }
    if (pPrices.length > 0) {
        const vals = pPrices.map(p => p.value);
        const min = Math.min(...vals);
        const max = Math.max(...vals);
        if (min === max) {
            parts.push(`${min}p`);
        } else {
            parts.push(`${min}p ~ ${max}p`);
        }
    }

    return parts.join(' / ') || null;
}

// ── 物品匹配 ──

function findMatchingItems(title, content) {
    const fullText = title + ' ' + content;
    const matches = [];

    for (const itemDef of ITEM_KEYWORDS) {
        for (const kw of itemDef.keywords) {
            if (fullText.includes(kw)) {
                matches.push(itemDef);
                break;
            }
        }
    }

    // 也透過符文之語名稱匹配
    for (const [rwName, relatedItems] of Object.entries(RUNEWORD_KEYWORDS)) {
        if (fullText.includes(rwName)) {
            for (const relItem of relatedItems) {
                for (const itemDef of ITEM_KEYWORDS) {
                    if (itemDef.keywords.includes(relItem) && !matches.includes(itemDef)) {
                        matches.push(itemDef);
                    }
                }
            }
        }
    }

    return matches;
}

// ── 主程式 ──

async function runScraper() {
    console.log('🔍 D2R 交易行情爬蟲啟動...\n');
    const log = [];

    // 1. 讀取現有 items.json
    let items = [];
    try {
        items = JSON.parse(fs.readFileSync(ITEMS_JSON, 'utf-8'));
        console.log(`📦 現有物品: ${items.length} 筆\n`);
        log.push(`現有物品: ${items.length} 筆`);
    } catch (err) {
        console.error('❌ 無法讀取 items.json:', err.message);
        return { success: false, error: '無法讀取 items.json', log };
    }

    // 2. 取得 PTT 文章列表
    const articles = await getPttArticleList(PAGES_TO_SCAN);
    log.push(`PTT 找到 ${articles.length} 篇交易文章`);
    if (articles.length === 0) {
        return { success: true, updated: 0, articles: 0, log };
    }

    // 3. 逐篇讀取文章並匹配
    const priceData = new Map();
    let processed = 0;

    for (const article of articles) {
        processed++;
        process.stdout.write(`\r  📖 讀取文章 ${processed}/${articles.length}...`);

        const content = await getPttArticleContent(article.url);
        if (!content) continue;

        const matches = findMatchingItems(article.title, content.text);
        if (matches.length === 0) continue;

        const prices = extractPrices(content.text);

        // 擷取文章中相關的備註片段
        const noteSnippet = extractNoteSnippet(content.text, matches);

        for (const matchedItem of matches) {
            const key = matchedItem.keywords[0];
            if (!priceData.has(key)) priceData.set(key, []);

            priceData.get(key).push({
                prices,
                source: 'PTT',
                url: article.url,
                title: article.title,
                date: content.dateStr || article.date,
                noteSnippet,
            });
        }

        await new Promise(r => setTimeout(r, 200));
    }

    console.log(`\n\n📊 匹配結果: ${priceData.size} 種物品有新資料\n`);
    log.push(`匹配到 ${priceData.size} 種物品`);

    // 4. 更新 items.json
    const today = new Date();
    const todayStr = `${today.getMonth() + 1}/${today.getDate()}`;
    let updatedCount = 0;
    const updatedItems = [];

    for (const item of items) {
        let matchKey = null;
        for (const itemDef of ITEM_KEYWORDS) {
            for (const kw of itemDef.keywords) {
                if (item.name.includes(kw)) {
                    matchKey = itemDef.keywords[0];
                    break;
                }
            }
            if (matchKey) break;
        }

        if (!matchKey || !priceData.has(matchKey)) continue;

        const data = priceData.get(matchKey);
        if (data.length === 0) continue;

        const allPrices = data.flatMap(d => d.prices);
        const priceStr = priceToString(allPrices);

        // 來源連結 (最多3個)
        const newLinks = data
            .slice(0, 3)
            .map(d => ({
                label: `PTT ${d.title.substring(0, 25)}...`,
                url: d.url,
            }));

        // 保留 Traderie/diablo2.io 連結
        const extLinks = (item.sourceLinks || []).filter(l =>
            l.url.includes('traderie.com') || l.url.includes('diablo2.io')
        );

        // 更新價格
        if (priceStr) {
            item.price = priceStr;
        }
        item.priceSource = `PTT ${todayStr}` + (extLinks.length ? ', Traderie, diablo2.io' : '');
        item.priceAge = '2日內';
        item.sourceLinks = [...newLinks, ...extLinks.slice(0, 2)];

        // 更新備註：加入最新交易摘要
        const noteSnippets = data
            .filter(d => d.noteSnippet)
            .map(d => d.noteSnippet)
            .slice(0, 2);
        if (noteSnippets.length > 0) {
            // 保留原始備註的前半段，加上最新交易摘要
            const baseNote = (item.notes || '').split('【')[0].split('PTT近期')[0].trim();
            item.notes = baseNote + ' PTT近期: ' + noteSnippets.join('; ');
        }

        updatedCount++;
        updatedItems.push({ name: item.name, price: priceStr || '(未變)' });
        console.log(`  ✅ ${item.name} → ${priceStr || '(價格未變)'}`);
    }

    // 5. 寫回 items.json
    if (updatedCount > 0) {
        fs.writeFileSync(ITEMS_JSON, JSON.stringify(items, null, 2), 'utf-8');
        console.log(`\n💾 已更新 ${updatedCount} 筆物品至 items.json`);
    } else {
        console.log('\n⚠️ 沒有物品需要更新');
    }

    log.push(`已更新 ${updatedCount} 筆物品`);
    console.log('\n🏁 爬蟲完成！');

    return {
        success: true,
        updated: updatedCount,
        articles: articles.length,
        items: updatedItems,
        log,
        timestamp: today.toISOString(),
    };
}

// 從文章內容擷取與物品相關的備註片段
function extractNoteSnippet(text, matches) {
    const lines = text.split('\n');
    for (const match of matches) {
        for (const kw of match.keywords) {
            for (const line of lines) {
                if (line.includes(kw) && line.length > 5 && line.length < 100) {
                    return line.trim().substring(0, 60);
                }
            }
        }
    }
    return null;
}

// 模組匯出
module.exports = { runScraper };

// 直接執行時跑主程式
if (require.main === module) {
    runScraper().catch(err => {
        console.error('❌ 爬蟲錯誤:', err);
        process.exit(1);
    });
}
