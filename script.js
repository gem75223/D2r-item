async function loadItems() {
  const res = await fetch('items.json');
  if (!res.ok) throw new Error(`載入 items.json 失敗：${res.status}`);
  return res.json();
}

function render(items, category = '', keyword = '') {
  const grid = document.getElementById('grid');
  const summary = document.getElementById('summary');
  const tpl = document.getElementById('itemTemplate');

  const q = keyword.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const categoryMatch = !category || item.category === category;
    const text = `${item.category} ${item.base} ${item.note}`.toLowerCase();
    const keywordMatch = !q || text.includes(q);
    return categoryMatch && keywordMatch;
  });

  grid.innerHTML = '';
  for (const item of filtered) {
    const node = tpl.content.cloneNode(true);
    node.querySelector('.base').textContent = item.base;
    node.querySelector('.meta').textContent = `${item.category}｜${item.sockets}S｜${item.ethereal ? '無形' : '非無形'}｜ED ${item.ed}`;
    node.querySelector('.note').textContent = item.note || '—';
    grid.appendChild(node);
  }

  summary.textContent = `共 ${items.length} 筆，篩選後 ${filtered.length} 筆`;
}

function initCategoryFilter(items) {
  const select = document.getElementById('categoryFilter');
  const categories = [...new Set(items.map((i) => i.category))];
  categories.sort((a, b) => a.localeCompare(b, 'zh-Hant'));
  for (const c of categories) {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    select.appendChild(opt);
  }
}

(async function main() {
  try {
    const items = await loadItems();
    initCategoryFilter(items);

    const search = document.getElementById('search');
    const categoryFilter = document.getElementById('categoryFilter');

    const redraw = () => render(items, categoryFilter.value, search.value);
    search.addEventListener('input', redraw);
    categoryFilter.addEventListener('change', redraw);

    redraw();
  } catch (err) {
    const summary = document.getElementById('summary');
    summary.textContent = String(err.message || err);
  }
})();
