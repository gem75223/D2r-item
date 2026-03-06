// script.js – D2R Trade Guide: load items, render grid, handle tabs & modal
document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('item-grid');
  const subNav = document.getElementById('sub-nav');
  const modal = document.getElementById('modal');
  const modalClose = document.getElementById('modal-close');
  const modalImg = document.getElementById('modal-img');
  const modalName = document.getElementById('modal-name');
  const modalDets = document.getElementById('modal-details');

  let allItems = [];
  let currentCat = 'armor';
  let currentSub = null; // null = show all

  // ── Load data ──
  fetch('items.json')
    .then(r => r.json())
    .then(data => {
      allItems = data;
      initTabs();
      switchCategory('armor');
    })
    .catch(err => {
      grid.innerHTML = '<p style="color:#f66;text-align:center">載入 items.json 失敗</p>';
      console.error(err);
    });

  // ── Tab switching ──

  // ── Update Button Logic ──
  const updateBtn = document.getElementById('update-btn');
  if (updateBtn) {
    updateBtn.addEventListener('click', async () => {
      // Show loading state
      const originalText = updateBtn.innerText;
      updateBtn.innerText = '⏳ 抓取中...';
      updateBtn.disabled = true;

      try {
        const response = await fetch('/api/scrape', { method: 'POST' });
        const result = await response.json();

        if (result.success) {
          alert(`✅ 行情更新成功！\n- PTT 掃描了 ${result.articles} 篇文章\n- 更新了 ${result.updated} 筆物品`);

          // Re-fetch items
          const itemsRes = await fetch('/api/items');
          allItems = await itemsRes.json();

          // Re-render current view
          renderGrid(getFiltered());
        } else {
          alert('❌ 更新失敗：' + (result.error || '未知錯誤'));
        }
      } catch (err) {
        alert('❌ 無法連接伺服器：' + err.message);
      } finally {
        updateBtn.innerText = originalText;
        updateBtn.disabled = false;
      }
    });
  }
  function initTabs() {
    document.querySelectorAll('.tab').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        switchCategory(btn.dataset.category);
      });
    });
  }

  function switchCategory(cat) {
    currentCat = cat;
    currentSub = null;
    buildSubNav(cat);
    renderGrid(getFiltered());
  }

  // ── Sub-category chips ──
  function buildSubNav(cat) {
    const subs = [...new Set(allItems.filter(i => i.category === cat).map(i => i.subCategory))];
    subNav.innerHTML = '';

    // "All" chip
    const allChip = createChip('全部', null, true);
    subNav.appendChild(allChip);

    subs.forEach(s => subNav.appendChild(createChip(s, s, false)));
  }

  function createChip(label, value, isActive) {
    const el = document.createElement('button');
    el.className = 'chip' + (isActive ? ' active' : '');
    el.textContent = label;
    el.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      el.classList.add('active');
      currentSub = value;
      renderGrid(getFiltered());
    });
    return el;
  }

  // ── Filter helper ──
  function getFiltered() {
    return allItems.filter(i => {
      if (i.category !== currentCat) return false;
      if (currentSub && i.subCategory !== currentSub) return false;
      return true;
    });
  }

  // ── Render item cards ──
  function renderGrid(items) {
    grid.innerHTML = '';
    if (!items.length) {
      grid.innerHTML = '<p style="color:var(--text-dim);text-align:center;grid-column:1/-1">此分類目前沒有資料</p>';
      return;
    }
    items.forEach(item => {
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        <img src="${item.imageUrl}" alt="${item.name}" loading="lazy"
             onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2280%22 height=%2280%22><rect fill=%22%23222%22 width=%2280%22 height=%2280%22/><text x=%2240%22 y=%2245%22 fill=%22%23666%22 text-anchor=%22middle%22 font-size=%2212%22>No Img</text></svg>'" />
        <span class="card-name">${item.name}</span>
        <span class="card-sub">${item.conditions}</span>
      `;
      card.addEventListener('click', () => openModal(item));
      grid.appendChild(card);
    });
  }

  // ── Modal ──
  function openModal(item) {
    modalImg.src = item.imageUrl;
    modalImg.alt = item.name;
    modalName.textContent = item.name;

    const ageBadge = item.priceAge === '2日內'
      ? '<span style="background:#0a5;color:#fff;padding:2px 6px;border-radius:4px;font-size:0.7rem">🟢 2日內</span>'
      : item.priceAge === '1月內'
        ? '<span style="background:#b80;color:#fff;padding:2px 6px;border-radius:4px;font-size:0.7rem">🟡 1月內</span>'
        : '<span style="background:#888;color:#fff;padding:2px 6px;border-radius:4px;font-size:0.7rem">⚪ 從缺</span>';

    const rows = [
      { label: '條件 / 屬性', value: item.conditions },
      { label: '主要用途', value: item.runeWord },
      { label: '預估行情', value: item.price, cls: 'price' },
      { label: '資料來源', value: (item.priceSource || '—') + ' ' + ageBadge },
      { label: '備註', value: item.notes },
    ];

    modalDets.innerHTML = rows.map(r =>
      `<div class="detail-row">
        <span class="detail-label">${r.label}</span>
        <span class="detail-value${r.cls ? ' ' + r.cls : ''}">${r.value || '—'}</span>
      </div>`
    ).join('');

    // Render source links
    if (item.sourceLinks && item.sourceLinks.length) {
      const linksHtml = item.sourceLinks.map(link =>
        `<a href="${link.url}" target="_blank" rel="noopener noreferrer" class="source-link">🔗 ${link.label}</a>`
      ).join('');
      modalDets.innerHTML += `
        <div class="detail-row" style="flex-direction:column;align-items:flex-start;gap:6px">
          <span class="detail-label">📎 交易資料來源</span>
          <div style="display:flex;flex-wrap:wrap;gap:6px">${linksHtml}</div>
        </div>`;
    }

    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }

  modalClose.addEventListener('click', closeModal);
  modal.querySelector('.modal-backdrop').addEventListener('click', closeModal);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
});
