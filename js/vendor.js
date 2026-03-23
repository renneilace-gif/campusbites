// ─────────────────────────────────────────────
//  vendor.js — Vendor Dashboard Logic
// ─────────────────────────────────────────────

// ── State ─────────────────────────────────────
let vendorMenu = [];
let currentVendor = null;

const LIVE_ORDERS = [
  { id:'CB-2041', student:'Arjun S.',    items:'Dal Makhani + Roti x2', amount:'₱110', zone:'Main Gate', status:'preparing', elapsed:'8 min' },
  { id:'CB-2040', student:'Priya P.',    items:'Full Thali',            amount:'₱150', zone:'Hostel A',  status:'pending',   elapsed:'2 min' },
  { id:'CB-2039', student:'Meera S.',    items:'Kheer + Dal',           amount:'₱130', zone:'Library',   status:'pending',   elapsed:'1 min' },
];

const FORECAST_DATA = [
  { label:'6–8 AM',   meals:12 }, { label:'8–10 AM', meals:28 },
  { label:'10–12 PM', meals:18 }, { label:'12–2 PM',  meals:45 },
  { label:'2–4 PM',   meals:10 }, { label:'4–6 PM',   meals:22 },
  { label:'6–8 PM',   meals:38 }, { label:'8–10 PM',  meals:15 },
];

const WEEKLY_DATA = [
  { label:'Mon', meals:82 }, { label:'Tue', meals:68 }, { label:'Wed', meals:95 },
  { label:'Thu', meals:72 }, { label:'Fri', meals:110 }, { label:'Sat', meals:48 }, { label:'Sun', meals:35 },
];

const ZONES_VENDOR = [
  { name:'Main Gate Bench',   active:true,  peakHours:'12–2 PM, 6–8 PM'  },
  { name:'Library Lobby',     active:true,  peakHours:'9–11 AM, 4–6 PM'  },
  { name:'Hostel A Entrance', active:false, peakHours:'7–9 AM, 7–9 PM'   },
  { name:'Hostel B Entrance', active:true,  peakHours:'7–9 AM, 7–9 PM'   },
];

// ── Boot ───────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  const session = await requireAuth();
  if (!session) return;

  const role = await getUserRole(session.user.id);
  if (role !== 'vendor' && role !== 'admin') {
    window.location.href = 'dashboard.html'; return;
  }

  const name = session.user.user_metadata?.full_name || 'Vendor';
  const email = session.user.email || 'vendor@campus.edu';
  document.getElementById('vendorAvatar').textContent = name[0].toUpperCase();
  if (document.getElementById('pageVendorName')) document.getElementById('pageVendorName').textContent = name;
  if (document.getElementById('pageVendorEmail')) document.getElementById('pageVendorEmail').textContent = email;
  if (document.getElementById('profileAvatarBig')) document.getElementById('profileAvatarBig').textContent = name[0].toUpperCase();

  // Load real data
  await loadVendorData(session.user.id);
  
  populateVendorStats();
  renderRecentOrders();
  renderLiveOrders();
  renderVendorMenu();
  renderForecast();
  renderZoneToggles();
  renderEarningsChart();

  // Listen for live orders
  SupabaseClient
    .channel('orders-channel')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `vendor_id=eq.${currentVendor?.id}` }, payload => {
       console.log('Order Change:', payload);
       renderLiveOrders();
       showToast('New order received! 📦', '🔔');
    })
    .subscribe();
});

async function loadVendorData(userId) {
  try {
    const { data: vendor, error } = await SupabaseClient
      .from('vendors')
      .select('*')
      .eq('owner_id', userId)
      .single();
    
    if (error) throw error;
    currentVendor = vendor;

    const { data: items, error: menuErr } = await SupabaseClient
      .from('menu_items')
      .select('*')
      .eq('vendor_id', vendor.id);
    
    if (menuErr) throw menuErr;
    vendorMenu = items;
  } catch (err) {
    console.error('Error loading vendor data:', err);
    showToast('Error loading menu. Using backup.', '⚠️');
  }
}

// ── Stats ─────────────────────────────────────────────────────────
function populateVendorStats() {
  document.getElementById('v-orders').textContent  = '34';
  document.getElementById('v-revenue').textContent = '₱2,840';
  document.getElementById('v-rating').textContent  = '4.8';
}

// ── Section Nav ───────────────────────────────────────────────────
const VENDOR_SECTIONS = ['overview','orders','menu','forecast','zones','earnings','profile'];
const VENDOR_TITLES = {
  overview: ['Your Dashboard 📊',      'Welcome back, manage your campus orders'],
  orders:   ['Live Orders 📦',          'Real-time incoming orders from students'],
  menu:     ['My Menu 🍽️',            'Add, edit, and manage your food items'],
  forecast: ['Order Forecast 📈',       '24-hour demand prediction to minimize waste'],
  zones:    ['Zone & Hours Management 📍','Toggle your availability per campus zone'],
  earnings: ['Earnings 💰',             'Revenue, commissions, and payout overview'],
  profile:  ['Vendor Profile 🍽️',       'Manage your vendor details and settings'],
};

function showVendorSection(id) {
  VENDOR_SECTIONS.forEach(s => {
    const el = document.getElementById(`vendor-${s}`);
    if (el) el.style.display = s === id ? 'block' : 'none';
  });
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  event?.currentTarget?.classList.add('active');
  const [title, sub] = VENDOR_TITLES[id] || ['Dashboard',''];
  document.getElementById('vendorSectionTitle').textContent = title;
  document.getElementById('vendorSectionSub').textContent = sub;
}

// ── Shop Toggle ───────────────────────────────────────────────────
function toggleShop(checkbox) {
  const label = document.getElementById('shopStatusLabel');
  if (checkbox.checked) {
    label.textContent = 'Shop Open';
    label.style.color = 'var(--green)';
    showToast('Shop is now OPEN for orders! 🟢','🍽️');
  } else {
    label.textContent = 'Shop Closed';
    label.style.color = 'var(--red)';
    showToast('Shop is now CLOSED. No new orders.','🔴');
  }
}

// ── Recent Orders (overview) ──────────────────────────────────────
function renderRecentOrders() {
  const container = document.getElementById('vendorRecentOrders');
  container.innerHTML = LIVE_ORDERS.map(o => `
    <div class="order-live-item">
      <div class="order-live-num">${o.id.split('-')[1]}</div>
      <div style="flex:1;">
        <div style="font-weight:600;font-size:.9rem;">${o.student}</div>
        <div style="font-size:.8rem;color:var(--text-muted);">${o.items}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-weight:700;color:var(--accent);">${o.amount}</div>
        <div style="font-size:.75rem;color:var(--text-muted);">📍 ${o.zone}</div>
      </div>
    </div>
  `).join('');
}

// ── Live Orders ───────────────────────────────────────────────────
function renderLiveOrders() {
  const container = document.getElementById('liveOrdersList');
  container.innerHTML = LIVE_ORDERS.map(o => `
    <div class="order-live-item" style="padding:16px 20px;">
      <div class="order-live-num">${o.id.split('-')[1]}</div>
      <div style="flex:1;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
          <strong>${o.id}</strong>${statusBadge(o.status)}
        </div>
        <div style="font-size:.85rem;color:var(--text-secondary);">${o.student} · ${o.items}</div>
        <div style="font-size:.78rem;color:var(--text-muted);margin-top:2px;">📍 ${o.zone} · ⏱️ ${o.elapsed} ago</div>
      </div>
      <div style="text-align:right;display:flex;flex-direction:column;gap:6px;align-items:flex-end;">
        <strong style="color:var(--accent)">${o.amount}</strong>
        <div style="display:flex;gap:6px;">
          ${o.status === 'pending' ? `<button class="btn btn-primary btn-sm" onclick="acceptOrder('${o.id}')">✓ Accept</button>` : ''}
          ${o.status === 'preparing' ? `<button class="btn btn-secondary btn-sm" onclick="markReady('${o.id}')">Ready</button>` : ''}
          ${o.status === 'ready' ? `<button class="btn btn-primary btn-sm" style="background:var(--green);border-color:var(--green);color:#000;" onclick="deliverOrder('${o.id}')">Deliver</button>` : ''}
        </div>
      </div>
    </div>
  `).join('');
  document.getElementById('pendingCount').textContent = LIVE_ORDERS.filter(o=>o.status==='pending').length + ' Pending';
  document.getElementById('preparingCount').textContent = LIVE_ORDERS.filter(o=>o.status==='preparing').length + ' Preparing';
  document.getElementById('liveOrderBadge').textContent = LIVE_ORDERS.length;
}

function acceptOrder(id) {
  const o = LIVE_ORDERS.find(o=>o.id===id);
  if (o) { 
    o.status = 'preparing'; 
    renderLiveOrders(); 
    showToast(`Order ${id} accepted — start preparing!`,'🍳'); 
  }
}

function markReady(id) {
  const o = LIVE_ORDERS.find(o=>o.id===id);
  if (o) {
    o.status = 'ready';
    renderLiveOrders();
    showToast(`Order ${id} is ready for pickup! Student notified 🛵`, '✅');
  }
}

function deliverOrder(id) {
  const o = LIVE_ORDERS.find(o=>o.id===id);
  if (o) {
    o.status = 'delivered';
    renderLiveOrders();
    showToast(`Order ${id} delivered! 🥡`, '🛍️');
  }
}

// ── Vendor Menu ───────────────────────────────────────────────────
function renderVendorMenu() {
  const grid = document.getElementById('vendorMenuGrid');
  grid.innerHTML = vendorMenu.map(item => `
    <div class="glass menu-item-card">
      <div class="menu-item-header">
        <div class="menu-item-emoji">${item.emoji}</div>
        <div style="flex:1;">
          <div style="font-weight:700;">${item.name}</div>
          <div style="font-size:.8rem;color:var(--text-muted);">${item.category}</div>
        </div>
        <div class="toggle-wrap">
          <label class="toggle-switch">
            <input type="checkbox" ${item.available?'checked':''} onchange="toggleItem(${item.id},this)">
            <span class="toggle-slider"></span>
          </label>
        </div>
      </div>
      <div class="menu-item-body">
        <div style="font-size:1.2rem;font-weight:800;color:var(--accent);margin-bottom:8px;">₱${item.price}</div>
        <div class="menu-item-tags">
          ${item.tags.map(t => `<span class="badge badge-teal" style="font-size:0.6rem;">${t}</span>`).join('')}
        </div>
        <div style="display:flex; gap:10px; margin-top:16px;">
          <button class="btn btn-secondary btn-sm" style="flex:1; justify-content:center;" onclick="openEditItemModal(${item.id})">✏️ Edit</button>
          <button class="btn btn-primary btn-sm" style="flex:1; justify-content:center;" onclick="toggleItemAvailability(${item.id})">
            ${item.available ? '🛑 Disable' : '✅ Enable'}
          </button>
        </div>
        <div style="display:flex;gap:8px;margin-top:14px;">
          <button class="btn btn-ghost btn-sm" style="border-color:var(--red);color:var(--red);" onclick="deleteItem(${item.id})">🗑️</button>
        </div>
      </div>
    </div>
  `).join('');
}

function toggleItemAvailability(id) {
  const item = vendorMenu.find(m=>m.id===id);
  if (item) { 
    item.available = !item.available;
    if (currentVendor) {
       SupabaseClient.from('menu_items').update({ available: item.available }).eq('id', id).then();
    }
    renderVendorMenu();
    showToast(`${item.name} is now ${item.available ? 'Available' : 'Unavailable'}`, '🔄');
  }
}

function openEditItemModal(id) {
  const item = vendorMenu.find(m => m.id === id);
  if (!item) return;
  document.getElementById('editItemId').value = item.id;
  document.getElementById('editItemName').value = item.name;
  document.getElementById('editItemCategory').value = item.category;
  document.getElementById('editItemPrice').value = item.price;
  document.getElementById('editItemEmoji').value = item.emoji;
  
  // Reset and set tags
  const tags = document.querySelectorAll('#editItemTags .tag');
  tags.forEach(t => {
    const isMatched = item.tags.some(it => t.textContent.toLowerCase().includes(it.toLowerCase()));
    if (isMatched) t.classList.add('active');
    else t.classList.remove('active');
  });

  document.getElementById('editItemModal').classList.add('open');
}

async function saveMenuItem() {
  const id = document.getElementById('editItemId').value;
  const name = document.getElementById('editItemName').value;
  const cat = document.getElementById('editItemCategory').value;
  const price = parseFloat(document.getElementById('editItemPrice').value);
  const emoji = document.getElementById('editItemEmoji').value;
  const tags = Array.from(document.querySelectorAll('#editItemTags .tag.active')).map(t => t.textContent.split(' ')[1].toLowerCase());

  if (currentVendor) {
    try {
      const { error } = await SupabaseClient
        .from('menu_items')
        .update({ name, category: cat, price, emoji, tags })
        .eq('id', id);
      
      if (error) throw error;
      
      const idx = vendorMenu.findIndex(m => m.id === id);
      if (idx !== -1) {
        vendorMenu[idx] = { ...vendorMenu[idx], name, category: cat, price, emoji, tags };
        renderVendorMenu();
      }
      closeModal('editItemModal');
      showToast('Menu item updated!', '✅');
    } catch (err) {
      showToast('Error saving changes', '❌');
    }
  }
}

// ── Add Menu Item Modal ───────────────────────────────────────────
function openAddItemModal() { document.getElementById('addItemModal').classList.add('open'); }
function closeModal(id)     { document.getElementById(id).classList.remove('open'); }

async function deleteItem(id) {
  if (confirm('Are you sure you want to delete this item?')) {
    try {
      if (currentVendor) {
        const { error } = await SupabaseClient.from('menu_items').delete().eq('id', id);
        if (error) throw error;
      }
      vendorMenu = vendorMenu.filter(m => m.id !== id);
      renderVendorMenu();
      showToast('Item deleted from menu', '🗑️');
    } catch (err) {
      showToast('Error deleting item', '❌');
    }
  }
}

async function addMenuItem() {
  const name = document.getElementById('newItemName').value;
  const cat = document.getElementById('newItemCategory').value;
  const price = parseFloat(document.getElementById('newItemPrice').value);
  const emoji = document.getElementById('newItemEmoji').value || '🍛';
  const tags = Array.from(document.querySelectorAll('#newItemTags .tag.active')).map(t => t.textContent.split(' ')[1].toLowerCase());

  if (!name || isNaN(price)) {
    showToast('Please fill name and price', '⚠️');
    return;
  }

  if (currentVendor) {
    try {
      const { data, error } = await SupabaseClient
        .from('menu_items')
        .insert({
          vendor_id: currentVendor.id,
          name, category: cat, price, emoji, tags, available: true
        }).select().single();
      
      if (error) throw error;
      
      vendorMenu.push(data);
      renderVendorMenu();
      closeModal('addItemModal');
      showToast(`${name} added to menu!`, '✅');
      
      // Clear form
      document.getElementById('newItemName').value = '';
      document.getElementById('newItemPrice').value = '';
    } catch (err) {
      showToast('Error adding item', '❌');
    }
  }
}

function toggleTag(el) { el.classList.toggle('active'); }

// ── Forecast Chart ────────────────────────────────────────────────
function renderForecast() {
  const max = Math.max(...FORECAST_DATA.map(d=>d.meals));
  document.getElementById('forecastChart').innerHTML = FORECAST_DATA.map(d => `
    <div class="forecast-row">
      <div class="forecast-label">${d.label}</div>
      <div class="forecast-track">
        <div class="forecast-fill" style="width:${Math.round(d.meals/max*100)}%">${d.meals} meals</div>
      </div>
      <div class="forecast-val">${d.meals}</div>
    </div>
  `).join('');

  const maxW = Math.max(...WEEKLY_DATA.map(d=>d.meals));
  document.getElementById('weeklyChart').innerHTML = WEEKLY_DATA.map(d => `
    <div class="forecast-row">
      <div class="forecast-label">${d.label}</div>
      <div class="forecast-track">
        <div class="forecast-fill" style="width:${Math.round(d.meals/maxW*100)}%;background:linear-gradient(90deg,var(--teal),var(--purple))">${d.meals}</div>
      </div>
      <div class="forecast-val">${d.meals}</div>
    </div>
  `).join('');
}

// ── Zone Toggles ──────────────────────────────────────────────────
function renderZoneToggles() {
  document.getElementById('zoneToggles').innerHTML = ZONES_VENDOR.map((z,i) => `
    <div class="glass zone-toggle-card">
      <div class="zone-toggle-header">
        <h4>📍 ${z.name}</h4>
        <div class="badge ${z.active?'badge-green':'badge-red'}">${z.active?'Active':'Off'}</div>
      </div>
      <p style="font-size:.78rem;color:var(--text-muted);margin-bottom:12px;">⏰ Peak: ${z.peakHours}</p>
      <div class="toggle-wrap">
        <label class="toggle-switch">
          <input type="checkbox" ${z.active?'checked':''} onchange="toggleZone(${i},this)">
          <span class="toggle-slider"></span>
        </label>
        <span style="font-size:.85rem;">${z.active?'Taking orders':'Paused'}</span>
      </div>
    </div>
  `).join('');
}

function toggleZone(idx, checkbox) {
  ZONES_VENDOR[idx].active = checkbox.checked;
  showToast(`${ZONES_VENDOR[idx].name} ${checkbox.checked?'activated':'paused'}!`,'📍');
  renderZoneToggles();
}

// ── Earnings Chart ────────────────────────────────────────────────
function renderEarningsChart() {
  const data = [
    { label:'Dal Makhani', pct:42, amount:'₱2,310' },
    { label:'Full Thali',  pct:28, amount:'₱1,540' },
    { label:'Roti',        pct:15, amount:'₱820' },
    { label:'Kheer',       pct:10, amount:'₱550' },
    { label:'Others',      pct:5,  amount:'₱280' },
  ];
  document.getElementById('topSellingChart').innerHTML = data.map(d => `
    <div class="forecast-row">
      <div class="forecast-label" style="width:110px;">${d.label}</div>
      <div class="forecast-track">
        <div class="forecast-fill" style="width:${d.pct}%">${d.amount}</div>
      </div>
      <div class="forecast-val">${d.pct}%</div>
    </div>
  `).join('');
}

// ── Helpers ───────────────────────────────────────────────────────
function tagLabel(tag) {
  const map = { veg:'🌱 Veg', nonveg:'🍗 Non-Veg', 'high-protein':'💪 High-Protein', 'gluten-free':'🌾 GF', vegan:'🥦 Vegan', jain:'🙏 Jain' };
  return map[tag] || tag;
}

function statusBadge(status) {
  const map = { 
    pending:   { cls:'badge-yellow', label:'⏳ Pending' }, 
    preparing: { cls:'badge-teal',   label:'🍳 Preparing' }, 
    ready:     { cls:'badge-accent', label:'🥡 Ready' },
    delivered: { cls:'badge-green',  label:'✅ Delivered' } 
  };
  const config = map[status] || map.pending;
  return `<span class="badge ${config.cls}">${config.label}</span>`;
}

function showToast(message, icon = '✅') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span style="font-size:1.2rem">${icon}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; toast.style.transform='translateY(20px)'; toast.style.transition='.3s'; setTimeout(()=>toast.remove(),300); }, 3000);
}

window.showToast = showToast;
