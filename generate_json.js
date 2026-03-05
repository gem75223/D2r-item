const fs = require('fs');

const sourcePath = process.argv[2] || 'd2r_bases_trade_guide_split.md';
const outputPath = process.argv[3] || 'items.json';

function parseMarkdownTable(md) {
  const lines = md.split(/\r?\n/);
  const rows = [];

  for (const line of lines) {
    if (!line.trim().startsWith('|')) continue;
    const cells = line.split('|').map((c) => c.trim()).slice(1, -1);
    if (cells.length < 6) continue;
    if (cells[0] === '類別' || cells.every((c) => /^-+$/.test(c))) continue;

    const [category, base, socketsRaw, ethRaw, edRaw, note] = cells;

    rows.push({
      category,
      base,
      sockets: Number(socketsRaw) || 0,
      ethereal: ethRaw === '是',
      ed: Number(edRaw) || 0,
      note,
    });
  }

  return rows;
}

function mergeItems(existing, incoming) {
  const byKey = new Map();
  for (const item of existing) {
    const key = `${item.category}::${item.base}::${item.sockets}::${item.ethereal}::${item.ed}`;
    byKey.set(key, item);
  }

  for (const item of incoming) {
    const key = `${item.category}::${item.base}::${item.sockets}::${item.ethereal}::${item.ed}`;
    byKey.set(key, item);
  }

  return [...byKey.values()];
}

if (!fs.existsSync(sourcePath)) {
  console.error(`找不到來源檔案: ${sourcePath}`);
  process.exit(1);
}

const markdown = fs.readFileSync(sourcePath, 'utf8');
const parsed = parseMarkdownTable(markdown);

let existing = [];
if (fs.existsSync(outputPath)) {
  try {
    existing = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
    if (!Array.isArray(existing)) existing = [];
  } catch {
    existing = [];
  }
}

const merged = mergeItems(existing, parsed);
fs.writeFileSync(outputPath, JSON.stringify(merged, null, 2) + '\n', 'utf8');

console.log(`已輸出 ${outputPath}，共 ${merged.length} 筆資料（本次從 MD 解析 ${parsed.length} 筆）。`);
