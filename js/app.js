// ─────────────────────────────────────────────
//  app.js — Student Dashboard Logic
// ─────────────────────────────────────────────

// ── Mock menu data (replace with Supabase fetch) ──────────────────
const MENU_ITEMS = [
  { id:1, name:'Dal Makhani + Rice',    vendor:"Raj's Home Mess", price:80,  image:'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80', tags:['veg','high-protein'],            prepTime:12, rating:4.8, featured:true },
  { id:2, name:'Chicken Wrap',          vendor:'The Snack Shack',  price:120, image:'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&q=80', tags:['nonveg','high-protein'],         prepTime:8,  rating:4.6 },
  { id:3, name:'Paneer Butter Masala',  vendor:'Campus Tiffins',   price:95,  image:'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=400&q=80', tags:['veg','gluten-free'],             prepTime:15, rating:4.7 },
  { id:4, name:'Protein Smoothie',      vendor:'FitBites Cafe',    price:60,  image:'https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=400&q=80', tags:['veg','vegan','high-protein'],    prepTime:5,  rating:4.9 },
  { id:5, name:'Grilled Sandwich',      vendor:'The Snack Shack',  price:65,  image:'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&q=80', tags:['veg'],                           prepTime:7,  rating:4.5 },
  { id:6, name:'Egg Bhurji Roll',       vendor:"Raj's Home Mess",  price:70,  image:'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400&q=80', tags:['nonveg','high-protein'],         prepTime:10, rating:4.4 },
  { id:7, name:'Vegan Bowl',            vendor:'FitBites Cafe',    price:110, image:'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400&q=80', tags:['vegan','gluten-free','jain'],    prepTime:12, rating:4.8 },
  { id:8, name:'Masala Chai + Biscuits',vendor:'Campus Tiffins',   price:30,  image:'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&q=80', tags:['veg'],                           prepTime:3,  rating:4.3 },
];

const MESS_PLANS = [
  { id:1, name:"Raj's Home Mess", price:1800, meals:30, image:'https://images.unsplash.com/photo-1567337710282-00832b415979?w=400&q=80', tags:['veg'], rating:4.8 },
  { id:2, name:"Priya's Tiffin",  price:1600, meals:26, image:'https://images.unsplash.com/photo-1593559050592-eab46ab35614?w=400&q=80', tags:['veg','jain'], rating:4.6 },
  { id:3, name:"FitMeals Mess",   price:2200, meals:30, image:'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=400&q=80', tags:['high-protein','nonveg'], rating:4.7 },
  { id:4, name:"Sanjay's Dabba",  price:1500, meals:24, image:'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=400&q=80', tags:['veg','gluten-free'], rating:4.5 },
];

const EXAM_KITS = [
  { id:1, name:'Midnight Warrior Kit', price:199, image:'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80', items:['Energy Drink x2','Dark Chocolate','Trail Mix','Chips'], desc:'Keep going until 3 AM' },
  { id:2, name:'Brain Booster Pack',   price:149, image:'https://images.unsplash.com/photo-1542292863-d0c5a5b3e2c0?w=400&q=80', items:['Almonds','Walnuts','Green Tea','Protein Bar'], desc:'Focus & memory fuel' },
  { id:3, name:'Sugar Rush Bundle',    price:99,  image:'https://images.unsplash.com/photo-1548907040-4baa42d10919?w=400&q=80', items:['Chocolate x3','Gummy Bears','Juice Box'], desc:'Instant energy burst' },
  { id:4, name:'Hydration Station',    price:120, image:'https://images.unsplash.com/photo-1560023907-5f339617ea30?w=400&q=80', items:['Water Bottle','Electrolyte Powder x2','Green Tea'], desc:'Stay hydrated, stay sharp' },
];

// ── State ──────────────────────────────────────────────────────────
let cart = [];
let activeFilter = 'all';
let activeDropZone = 'Main Gate Bench';
let currentUser = null;
let cropper = null;
let ecoPoints = 340; // Default mock

// Dynamic State
let availableGroups = [
  { code:'HOSTA-4821', building:'Hostel A', members:3, saving:'₱36', items:7, timeLeft:'12 min' },
  { code:'LIB-0934',   building:'Library Block', members:5, saving:'₱48', items:14, timeLeft:'5 min' },
];
let groupMessages = {}; // { groupCode: [messages] }

// ── Boot ───────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  const session = await requireAuth();
  if (!session) return;

  currentUser = session.user;
  await syncUserProfile();
  
  const name = currentUser.user_metadata?.full_name || 'Student';
  const avatar = currentUser.user_metadata?.avatar || null;
  
  if (avatar) {
    document.getElementById('userAvatar').innerHTML = `<img src="${avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
  } else {
    document.getElementById('userAvatar').textContent = name[0].toUpperCase();
  }

  renderMenu(MENU_ITEMS);
  renderMess();
  renderOrders();
  buildGroupCarts();
  renderExamKits();
  buildPunchCard();
  updateWalletUI();
});

async function syncUserProfile() {
  try {
    const { data, error } = await SupabaseClient.from('profiles').select('*').eq('id', currentUser.id).single();
    if (data) {
      currentUser.profile = data;
      const name = currentUser.user_metadata?.full_name || 'Student';
      const chN = document.getElementById('card-holder-name');
      if (chN) chN.textContent = name;
    }
  } catch (e) {}
}

function updateWalletUI() {
  const wallet = currentUser?.profile?.wallet || 0;
  const proPass = currentUser?.profile?.pro_pass || false;
  const display = document.getElementById('walletBalanceDisplay');
  if (display) display.textContent = `₱${parseFloat(wallet).toFixed(2)}`;
  const status = document.getElementById('proPassStatus');
  if (status) status.textContent = proPass ? 'Active 🟢' : 'Inactive ⚪';
}

// ── Section Navigation ─────────────────────────────────────────────
const SECTIONS = ['browse','mess','orders','groupcart','examkit','profile','eco'];
const TITLES = {
  browse:    ['Browse Food',    'What are you craving today?'],
  mess:      ['Mess Plan',      'Your monthly subscription & daily menu'],
  orders:    ['My Orders',      'Track all your past and current orders'],
  groupcart: ['Group Cart',     'Split delivery fees with your dorm friends'],
  examkit:   ['Exam Kits',      'Late-night bundles for the ultimate study session'],
  profile:   ['My Profile',     'Manage your account, wallet, and settings'],
  eco:       ['Eco Points',     'Your green footprint on campus'],
};

function showSection(id) {
  SECTIONS.forEach(s => {
    const el = document.getElementById(`section-${s}`);
    if (el) el.style.display = s === id ? 'block' : 'none';
  });
  document.querySelectorAll('.nav-item').forEach(btn => btn.classList.remove('active'));
  event?.currentTarget?.classList.add('active');
  const [title, sub] = TITLES[id] || ['CampusBites', ''];
  document.getElementById('sectionTitle').textContent = title;
  document.getElementById('sectionSub').textContent = sub;

  // If opening profile, populate data
  if (id === 'profile' && currentUser) {
    const name = currentUser.user_metadata?.full_name || 'Student';
    const role = currentUser.user_metadata?.role || 'student';
    const avatar = currentUser.user_metadata?.avatar || null;

    document.getElementById('profileName').textContent = name;
    document.getElementById('profileEmail').textContent = currentUser.email || 'No email provided';
    
    if (avatar) {
      document.getElementById('profileAvatarBig').innerHTML = `<img src="${avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    } else {
      document.getElementById('profileAvatarBig').textContent = name[0].toUpperCase();
    }
    
    // Set appropriate badge for role
    const roleBadge = document.getElementById('profileRoleBadge');
    if (role === 'admin') {
      roleBadge.textContent = '🛡️ Admin';
      roleBadge.className = 'badge badge-yellow';
    } else if (role === 'vendor') {
      roleBadge.textContent = '🍽️ Vendor';
      roleBadge.className = 'badge badge-teal';
    } else {
      roleBadge.textContent = '🎓 Student';
      roleBadge.className = 'badge badge-purple';
    }

    // Sync Virtual Card Holder
    const cardHolder = document.getElementById('card-holder-name');
    if (cardHolder) cardHolder.textContent = name;

    updateWalletUI();
  }
}

function toggleNotifications(e) {
  e.stopPropagation();
  document.getElementById('notifDropdown').classList.toggle('open');
  // Hide dot when opened
  document.querySelector('.notif-dot').style.display = 'none';
}

document.addEventListener('click', () => {
  document.getElementById('notifDropdown')?.classList.remove('open');
});

// ── Menu Render ───────────────────────────────────────────────────
function renderMenu(items) {
  const grid = document.getElementById('menuGrid');
  if (!items.length) { grid.innerHTML = '<p style="color:var(--text-muted)">No items match your filters.</p>'; return; }
  grid.innerHTML = items.map(item => `
    <div class="glass food-card" onclick="addToCart(${item.id})">
      <div class="food-card-img" style="padding:0;background:none;">
        <img src="${item.image}" alt="${item.name}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" onerror="this.parentElement.style.background='linear-gradient(135deg,rgba(212,175,55,.15),rgba(6,93,70,.15))';this.style.display='none'">
      </div>
      <div class="food-card-body">
        ${item.featured ? '<div class="badge badge-accent" style="margin-bottom:8px;">★ Featured</div>' : ''}
        <div class="food-card-title">${item.name}</div>
        <div class="food-card-sub">${item.vendor}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          ${item.tags.map(t => `<span class="badge badge-purple" style="font-size:.7rem;">${tagLabel(t)}</span>`).join('')}
        </div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:.8rem;color:var(--text-muted);">
          <span>★ ${item.rating}</span> · <span>~${item.prepTime} min</span>
        </div>
        <div class="food-card-footer">
          <span class="food-price">₱${item.price}</span>
          <button class="btn btn-primary btn-sm" onclick="event.stopPropagation();addToCart(${item.id})">+ Add</button>
        </div>
      </div>
    </div>
  `).join('');
}

function tagLabel(tag) {
  const map = { veg:'Veg', nonveg:'Non-Veg', 'high-protein':'High-Protein', 'gluten-free':'Gluten-Free', vegan:'Vegan', jain:'Jain' };
  return map[tag] || tag;
}

// ── Filters ───────────────────────────────────────────────────────
function toggleFilter(pill, filter) {
  document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
  pill.classList.add('active');
  activeFilter = filter;
  filterMenu();
}

function filterMenu() {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const sort = document.getElementById('sortSelect').value;
  let items = MENU_ITEMS.filter(item => {
    const matchFilter = activeFilter === 'all' || item.tags.includes(activeFilter);
    const matchSearch = !q || item.name.toLowerCase().includes(q) || item.vendor.toLowerCase().includes(q);
    return matchFilter && matchSearch;
  });
  if (sort === 'price-asc')  items.sort((a,b) => a.price - b.price);
  if (sort === 'price-desc') items.sort((a,b) => b.price - a.price);
  if (sort === 'rating')     items.sort((a,b) => b.rating - a.rating);
  if (sort === 'prep')       items.sort((a,b) => a.prepTime - b.prepTime);
  renderMenu(items);
}

// ── Drop Zone ─────────────────────────────────────────────────────
function selectDZ(el, zoneName) {
  document.querySelectorAll('.dropzone-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  activeDropZone = zoneName;
  showToast(`Drop zone set: ${zoneName}`, '📍');
}

// ── Cart ──────────────────────────────────────────────────────────
function addToCart(itemId) {
  const item = MENU_ITEMS.find(m => m.id === itemId);
  if (!item) return;
  const existing = cart.find(c => c.id === itemId);
  if (existing) { existing.qty++; }
  else { cart.push({ ...item, qty: 1 }); }
  renderCart();
  showToast(`${item.emoji} ${item.name} added to cart!`, '🛒');
}

function changeQty(id, delta) {
  const idx = cart.findIndex(c => c.id === id);
  if (idx < 0) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  renderCart();
}

function renderCart() {
  const list = document.getElementById('cartItemsList');
  const summary = document.getElementById('cartSummary');
  const badge = document.getElementById('cartCountBadge');
  const totalItems = cart.reduce((s,c) => s+c.qty, 0);
  badge.textContent = `${totalItems} item${totalItems !== 1 ? 's' : ''}`;

  if (!cart.length) {
    list.innerHTML = '<p style="text-align:center;color:var(--text-muted);margin-top:40px;font-size:.9rem;">Your cart is empty<br/>Browse and add items!</p>';
    summary.style.display = 'none';
    return;
  }

  const ecoOptOutSection = `
    <div class="glass" style="padding:12px; margin-bottom:12px; border:1px solid rgba(16,185,129,0.3); background:rgba(16,185,129,0.05);">
      <label style="display:flex; align-items:center; gap:10px; cursor:pointer; font-size:0.85rem;">
        <input type="checkbox" id="ecoOptOut" checked onchange="renderCart()">
        <span>Opt out of plastic cutlery (+10 Eco Points)</span>
      </label>
    </div>
  `;

  list.innerHTML = ecoOptOutSection + cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-emoji" style="width:44px;height:44px;border-radius:8px;overflow:hidden;flex-shrink:0;background:rgba(212,175,55,.1);">
        ${item.image ? `<img src="${item.image}" style="width:100%;height:100%;object-fit:cover;" loading="lazy">` : '<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:1.4rem;">🍽</div>'}
      </div>
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">₱${item.price} each</div>
      </div>
      <div class="qty-controls">
        <button class="qty-btn" onclick="changeQty(${item.id},-1)">−</button>
        <span class="qty-display">${item.qty}</span>
        <button class="qty-btn" onclick="changeQty(${item.id},1)">+</button>
      </div>
    </div>
  `).join('');

  const subtotal = cart.reduce((s,c) => s + c.price * c.qty, 0);
  const delivery = 0; 
  const discount = 5; 
  let total = subtotal + delivery - discount;

  document.getElementById('cartSubtotal').textContent = `₱${subtotal}`;
  const ecoOptChecked = document.getElementById('ecoOptOut')?.checked || false;
  
  if (ecoOptChecked) {
      total = total - 5; // Additional eco discount
  }
  document.getElementById('cartTotal').textContent = `₱${Math.max(0, total)}`;

  summary.style.display = 'block';
}

// ── Place Order ───────────────────────────────────────────────────
async function placeOrder() {
  if (!cart.length) return;
  const dropzone = document.getElementById('cartDropzone').value;
  const subtotal = cart.reduce((s,c) => s + c.price * c.qty, 0);
  const ecoOptChecked = document.getElementById('ecoOptOut')?.checked || false;
  const total = Math.max(0, (subtotal - 5) - (ecoOptChecked ? 5 : 0));

  // Check balance
  const currentWallet = parseFloat(currentUser?.profile?.wallet || 0);
  if (currentWallet < total) {
    showToast('Insufficient balance! Please add funds.', '⚠️');
    showSection('profile');
    return;
  }

  // Deduct funds
  const newBalance = currentWallet - total;
  try {
    if (!IS_DEMO) {
      const { data: order, error: orderErr } = await SupabaseClient.from('orders').insert({
        user_id: currentUser.id,
        items: JSON.stringify(cart),
        total: total,
        drop_zone: dropzone,
        status: 'pending',
      }).select().single();

      if (orderErr) throw orderErr;

      await SupabaseClient.from('profiles').update({ wallet: newBalance }).eq('id', currentUser.id);
    }
    
    // Manage Eco Points
    if (ecoOptChecked) {
      await addEcoPoints(10, 'Opted out of cutlery');
    }

    // Refresh UI
    if (currentUser.profile) {
        currentUser.profile.wallet = newBalance;
        currentUser.profile.eco_points = ecoPoints;
    }
    updateWalletUI();
    updateEcoUI();
    
    cart = [];
    renderCart();
    renderOrders();
    showToast('Order placed successfully! 🚀', '✅');
  } catch(err) {
    console.error('Order error:', err);
    showToast('Error placing order. Please try again.', '❌');
  }
}

// ── Mess Plan ─────────────────────────────────────────────────────
function renderMess() {
  buildPunchCard();
  const list = document.getElementById('messList');
  list.innerHTML = MESS_PLANS.map(m => `
    <div class="glass food-card">
      <div class="food-card-img" style="padding:0;background:none;">
        <img src="${m.image}" alt="${m.name}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" onerror="this.parentElement.style.background='linear-gradient(135deg,rgba(212,175,55,.15),rgba(6,93,70,.15))';this.style.display='none'">
      </div>
      <div class="food-card-body">
        <div class="food-card-title">${m.name}</div>
        <div class="food-card-sub">${m.meals} meals/month</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          ${m.tags.map(t => `<span class="badge badge-teal" style="font-size:.7rem;">${tagLabel(t)}</span>`).join('')}
        </div>
        <div class="food-card-footer">
          <span class="food-price">₱${m.price}</span>
          <button class="btn btn-primary btn-sm" onclick="showToast('Subscribed to ${m.name}!','✓')">Subscribe</button>
        </div>
      </div>
    </div>
  `).join('');
}

function buildPunchCard() {
  const used = 14; const total = 30;
  const dots = document.getElementById('punchDots');
  if (!dots) return;
  dots.innerHTML = Array.from({length: total}, (_,i) => {
    const cls = i < used-1 ? 'used' : i === used-1 ? 'today' : '';
    const clickAttr = i === used-1 && !messCheckedIn ? `onclick="checkInMess()"` : '';
    return `<div class="punch-dot ${cls}" ${clickAttr} style="${i === used-1 && !messCheckedIn ? 'cursor:pointer; border:2px solid var(--accent);' : ''}">${i < used ? '✓' : i+1}</div>`;
  }).join('');

  // Sync Meal Credits Card
  const mealVal = document.getElementById('mealCreditsBalance');
  if (mealVal) mealVal.textContent = `${used} / ${total}`;
}

let messCheckedIn = false;
async function checkInMess() {
  if (messCheckedIn) { showToast('Already checked in today!','✅'); return; }
  
  try {
    if (!IS_DEMO && currentUser) {
      // 1. Find active subscription
      const { data: sub, error: subErr } = await SupabaseClient
        .from('mess_subscriptions')
        .select('*')
        .eq('student_id', currentUser.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      
      if (subErr || !sub) {
        showToast('No active mess subscription found.', '⚠️');
        return;
      }

      // 2. Insert check-in
      const { error: checkErr } = await SupabaseClient.from('mess_checkins').insert({
        sub_id: sub.id,
        date: new Date().toISOString().split('T')[0]
      });
      
      if (checkErr) {
        if (checkErr.code === '23505') showToast('Already checked in today!', '✅');
        else throw checkErr;
        messCheckedIn = true;
        updateMessUI(sub.meals_used + 1, sub.total_meals);
        return;
      }

      // 3. Update subscription count
      const { error: updErr } = await SupabaseClient
        .from('mess_subscriptions')
        .update({ meals_used: sub.meals_used + 1 })
        .eq('id', sub.id);
      
      if (updErr) throw updErr;

      updateMessUI(sub.meals_used + 1, sub.total_meals);
    } else {
        // Demo mode
        updateMessUI(15, 30);
    }
    
    messCheckedIn = true;
  } catch(e) {
    showToast('Check-in failed. Try again later.', '❌');
  }
}

// ── Orders ────────────────────────────────────────────────────────
const mockOrders = [
  { id:'CB-2034', items:'Dal Makhani, Roti x2', amount:'₱110', zone:'Main Gate Bench', status:'delivered', time:'2h ago' },
  { id:'CB-2033', items:'Chicken Wrap',          amount:'₱120', zone:'Library Lobby',   status:'preparing', time:'15 min ago' },
];

function renderOrders() {
  const tbody = document.getElementById('ordersBody');
  if (!tbody) return;
  tbody.innerHTML = mockOrders.map(o => `
    <tr>
      <td><strong>${o.id}</strong></td>
      <td>${o.items}</td>
      <td><strong style="color:var(--accent)">${o.amount}</strong></td>
      <td>📍 ${o.zone}</td>
      <td>${statusBadge(o.status)}</td>
      <td style="color:var(--text-muted)">${o.time}</td>
    </tr>
  `).join('');
}

function addMockOrder(total, zone, items) {
  const newOrder = { 
    id: `CB-${Math.floor(2040 + Math.random() * 1000)}`, 
    items: items || 'Items', 
    amount: `₱${total}`, 
    zone, 
    status: 'pending', 
    time: 'Just now' 
  };
  mockOrders.unshift(newOrder);
  renderOrders();
  if (document.getElementById('orderBadge')) {
    document.getElementById('orderBadge').textContent = mockOrders.filter(o=>o.status==='preparing'||o.status==='pending').length;
  }
}

function statusBadge(status) {
  const map = { 
    pending:   { cls:'badge-yellow', label:'⏳ Pending' }, 
    preparing: { cls:'badge-teal',   label:'🍳 Preparing' }, 
    delivered: { cls:'badge-green',  label:'✅ Delivered' }, 
    cancelled: { cls:'badge-red',    label:'❌ Cancelled' } 
  };
  const config = map[status] || map.pending;
  return `<span class="badge ${config.cls}">${config.label}</span>`;
}

// ── Group Cart ─────────────────────────────────────────────────────
function buildGroupCarts() {
  const container = document.getElementById('activeGroupCarts');
  if (!container) return;
  
  if (availableGroups.length === 0) {
    container.innerHTML = '<p style="text-align:center;color:var(--text-muted);width:100%;">No active group carts in your area. Create one!</p>';
    return;
  }

  container.innerHTML = availableGroups.map(g => `
    <div class="glass" style="padding:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <h4>${g.building}</h4>
        <div class="badge badge-green">🟢 Active</div>
      </div>
      <div style="font-size:.82rem;color:var(--text-muted);margin-bottom:12px;">
        Code: <strong style="color:var(--accent)">${g.code}</strong>
      </div>
      <div style="display:flex;gap:16px;font-size:.85rem;margin-bottom:16px;">
        <span>👥 ${g.members} members</span>
        <span>🛒 ${g.items} items</span>
        <span style="color:var(--green);">💰 Save ${g.saving}</span>
        <span style="color:var(--yellow);">⏱️ ${g.timeLeft} left</span>
      </div>
      <button class="btn btn-primary btn-sm" onclick="joinGroup('${g.code}')">Join Group</button>
    </div>
  `).join('');
}

function joinGroup(code) {
  document.getElementById('activeGroupCarts').style.display = 'none';
  const chatSection = document.getElementById('groupChatSection');
  chatSection.style.display = 'block';
  document.getElementById('chatGroupName').textContent = code;
  
  // Render existing messages for this group
  renderChatMessages(code);
  showToast(`Joined group ${code}!`, '👥');
}

function renderChatMessages(code) {
  const msgContainer = document.getElementById('chatMessages');
  const msgs = groupMessages[code] || [];
  
  if (msgs.length === 0) {
    msgContainer.innerHTML = '<p style="text-align:center;color:var(--text-muted);font-size:0.8rem;margin-top:20px;">No messages yet. Say hi! 👋</p>';
  } else {
    msgContainer.innerHTML = msgs.map(m => `
      <div class="chat-bubble ${m.userId === currentUser.id ? 'sent' : 'received'}">
        <div style="font-size:0.7rem; opacity:0.8; margin-bottom:2px;">${m.userName}</div>
        ${m.text}
      </div>
    `).join('');
  }
  msgContainer.scrollTop = msgContainer.scrollHeight;
}

function closeChat() {
  document.getElementById('groupChatSection').style.display = 'none';
  document.getElementById('activeGroupCarts').style.display = 'grid';
}

function sendChatMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;
  
  const groupCode = document.getElementById('chatGroupName').textContent;
  if (!groupMessages[groupCode]) groupMessages[groupCode] = [];
  
  const newMessage = {
    userId: currentUser.id,
    userName: currentUser.user_metadata?.full_name || 'Me',
    text: text,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };
  
  groupMessages[groupCode].push(newMessage);
  renderChatMessages(groupCode);
  input.value = '';

  // Simulate a response for demo purposes
  setTimeout(() => {
    if (Math.random() > 0.5) {
      const response = {
        userId: 'other',
        userName: 'UV Student',
        text: 'Great! I am adding some snacks to the cart too.',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      if (groupMessages[groupCode]) {
        groupMessages[groupCode].push(response);
        if (document.getElementById('chatGroupName').textContent === groupCode) {
          renderChatMessages(groupCode);
        }
      }
    }
  }, 2000);
}

function createGroupCart() {
  const building = document.getElementById('gcBuilding').value;
  const code = building.toUpperCase().replace(/\s/g,'').slice(0,6) + '-' + Math.floor(1000+Math.random()*9000);
  
  const newGroup = { 
    code: code, 
    building: building, 
    members: 1, 
    saving: '₱12', 
    items: 0, 
    timeLeft: '30 min' 
  };
  
  availableGroups.unshift(newGroup);
  showToast(`Group cart created! Code: ${code}`, '👥');
  buildGroupCarts();
  
  // Automatically join the newly created group
  joinGroup(code);
}

function joinGroupCart() {
  const code = document.getElementById('gcCode').value.trim().toUpperCase();
  if (!code) { showToast('Please enter a cart code!','⚠️'); return; }
  
  const group = availableGroups.find(g => g.code === code);
  if (group) {
    joinGroup(code);
  } else {
    showToast('Group code not found!','❌');
  }
}

// ── Exam Kits ─────────────────────────────────────────────────────
function renderExamKits() {
  const grid = document.getElementById('examKitGrid');
  grid.innerHTML = EXAM_KITS.map(kit => `
    <div class="glass food-card">
      <div class="food-card-img" style="padding:0;background:none;">
        <img src="${kit.image}" alt="${kit.name}" style="width:100%;height:100%;object-fit:cover;" loading="lazy" onerror="this.parentElement.style.background='linear-gradient(135deg,rgba(234,179,8,.15),rgba(212,175,55,.15))';this.style.display='none'">
      </div>
      <div class="food-card-body">
        <div class="food-card-title">${kit.name}</div>
        <div class="food-card-sub">${kit.desc}</div>
        <div style="font-size:.8rem;color:var(--text-muted);margin-bottom:10px;">${kit.items.join(' · ')}</div>
        <div class="food-card-footer">
          <span class="food-price">₱${kit.price}</span>
          <button class="btn btn-primary btn-sm" onclick="showToast('${kit.name} added to cart!','✓');addExamKit(${kit.id})">Add Kit</button>
        </div>
      </div>
    </div>
  `).join('');
}

function addExamKit(id) {
  const kit = EXAM_KITS.find(k => k.id === id);
  if (!kit) return;
  cart.push({ id: 100+id, name: kit.name, vendor: 'CampusBites', price: kit.price, emoji: kit.emoji, qty: 1 });
  renderCart();
}

// ── Toast ─────────────────────────────────────────────────────────
function showToast(message, icon = '✅') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span style="font-size:1.2rem">${icon}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateY(20px)'; toast.style.transition = '.3s'; setTimeout(() => toast.remove(), 300); }, 1500);
}

// ── Profile Modals & Cropper ──────────────────────────────────────
function openEditProfileModal() {
  const name = currentUser?.user_metadata?.full_name || 'Student Name';
  document.getElementById('editNameInput').value = name;
  
  // Reset Upload/Cropper UI
  document.getElementById('editAvatarInput').value = '';
  document.getElementById('uploadZone').style.display = 'block';
  document.getElementById('cropperWrapper').style.display = 'none';
  document.getElementById('reselectBtnWrap').style.display = 'none';
  if (cropper) { cropper.destroy(); cropper = null; }
  
  document.getElementById('editProfileModal').classList.add('open');
  initDragAndDrop();
}

function closeEditProfileModal() {
  document.getElementById('editProfileModal').classList.remove('open');
  if (cropper) { cropper.destroy(); cropper = null; }
}

function initDragAndDrop() {
  const dropZone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('editAvatarInput');
  
  // Prevent defaults
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, preventDefaults, false);
  });
  function preventDefaults(e) { e.preventDefault(); e.stopPropagation(); }

  // Highlight drop zone
  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.add('dragover'), false);
  });
  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => dropZone.classList.remove('dragover'), false);
  });

  // Handle dropped files
  dropZone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files && files.length) {
      fileInput.files = files; // Assign dropped file to input
      handleImageSelect({ target: fileInput }); // Trigger crop flow
    }
  }, false);

  // Handle standard click/select
  fileInput.addEventListener('change', handleImageSelect);
}

function handleImageSelect(e) {
  const file = e.target.files[0];
  if (!file || !file.type.startsWith('image/')) return;
  
  const reader = new FileReader();
  reader.onload = (event) => {
    // Hide upload zone, show cropper
    document.getElementById('uploadZone').style.display = 'none';
    const cropperWrapper = document.getElementById('cropperWrapper');
    cropperWrapper.style.display = 'block';
    document.getElementById('reselectBtnWrap').style.display = 'block';
    
    const image = document.getElementById('cropperImage');
    image.src = event.target.result;
    
    // Init cropper
    if (cropper) cropper.destroy();
    cropper = new Cropper(image, {
      aspectRatio: 1, // Square for profile pics
      viewMode: 1,
      dragMode: 'move',
      autoCropArea: 0.9,
      restore: false,
      guides: false,
      center: true,
      highlight: false,
      cropBoxMovable: true,
      cropBoxResizable: true,
      toggleDragModeOnDblclick: false,
    });
  };
  reader.readAsDataURL(file);
}

function saveProfile() {
  const newName = document.getElementById('editNameInput').value.trim();

  if (!newName) {
    showToast('Name cannot be empty', '⚠️');
    return;
  }
  
  // Update local UI immediately for Name
  if (currentUser) {
    if (!currentUser.user_metadata) currentUser.user_metadata = {};
    currentUser.user_metadata.full_name = newName;
  }
  document.getElementById('profileName').textContent = newName;

  // Process and update avatar if user cropped a new image
  if (cropper) {
    // Get cropped canvas as base64
    const canvas = cropper.getCroppedCanvas({ width: 256, height: 256 });
    const base64Image = canvas.toDataURL('image/jpeg', 0.8);
    
    if (currentUser) currentUser.user_metadata.avatar = base64Image;
    
    const imgTag = `<img src="${base64Image}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    document.getElementById('profileAvatarBig').innerHTML = imgTag;
    document.getElementById('userAvatar').innerHTML = imgTag;

    // Try to update in Supabase
    try {
      if (!IS_DEMO) {
        SupabaseClient.auth.updateUser({ data: { full_name: newName, avatar: base64Image } }).then(() => {});
        SupabaseClient.from('profiles').update({ full_name: newName, avatar_url: base64Image }).eq('id', currentUser.id).then(() => {});
      }
    } catch(err) { }
  } else {
    // If no new image, just update the initials (fallback)
    const avatar = currentUser?.user_metadata?.avatar;
    if (!avatar) {
      document.getElementById('profileAvatarBig').textContent = newName.charAt(0).toUpperCase();
      document.getElementById('userAvatar').textContent = newName.charAt(0).toUpperCase();
    }
    
    // Try to update in Supabase (Name only)
    try {
      if (!IS_DEMO) {
        SupabaseClient.auth.updateUser({ data: { full_name: newName } }).then(() => {});
        SupabaseClient.from('profiles').update({ full_name: newName }).eq('id', currentUser.id).then(() => {});
      }
    } catch(err) { }
  }

  closeEditProfileModal();
  // Sync Virtual Card Name immediately
  const cardHolder = document.getElementById('card-holder-name');
  if (cardHolder) cardHolder.textContent = newName;
  
  showToast('Profile updated successfully!', '✅');
}

// ── Eco Points ─────────────────────────────────────
async function addEcoPoints(amt, reason) {
  ecoPoints += amt;
  if (!IS_DEMO && currentUser) {
    try {
      await SupabaseClient.from('profiles')
        .update({ eco_points: ecoPoints })
        .eq('id', currentUser.id);
    } catch (err) { console.error('Error syncing eco points:', err); }
  }
  updateEcoUI();
  if (amt > 0) showToast(`+${amt} Eco Points: ${reason} 🌱`, '🌿');
}

function updateEcoUI() {
  const display = document.getElementById('ecoPointsDisplay');
  if (display) display.textContent = `${ecoPoints} pts`;
  const bar = document.getElementById('ecoProgressBar');
  if (bar) bar.style.width = `${Math.min((ecoPoints/500)*100, 100)}%`;
  const sub = document.getElementById('ecoProgressSub');
  if (sub) sub.textContent = `${ecoPoints} / 500 pts until next reward tier`;
}

// ── Wallet / Funds Logic ───────────────────────────
function openAddFundsModal() {
  document.getElementById('addFundsModal').classList.add('open');
}
function closeAddFundsModal() {
  document.getElementById('addFundsModal').classList.remove('open');
}
function setFundAmount(amt) {
  document.getElementById('fundAmountInput').value = amt;
}
async function confirmAddFunds() {
  const amt = parseFloat(document.getElementById('fundAmountInput').value);
  if (isNaN(amt) || amt <= 0) { showToast('Please enter a valid amount','⚠️'); return; }
  
  const currentWallet = parseFloat(currentUser?.profile?.wallet || 0);
  const newBalance = currentWallet + amt;
  
  try {
    if (!IS_DEMO) {
      const { error } = await SupabaseClient.from('profiles').update({ wallet: newBalance }).eq('id', currentUser.id);
      if (error) throw error;
    }
    
    if (!currentUser.profile) currentUser.profile = {};
    currentUser.profile.wallet = newBalance;
    updateWalletUI();
    closeAddFundsModal();
    showToast(`Successfully added ₱${amt.toFixed(2)} to wallet!`, '💳');
  } catch(e) {
    showToast('Failed to add funds', '❌');
  }
}

window.showToast = showToast;
window.openEditProfileModal = openEditProfileModal;
window.closeEditProfileModal = closeEditProfileModal;
window.saveProfile = saveProfile;

window.toggleNotifications = toggleNotifications;
window.openAddFundsModal = openAddFundsModal;
window.closeAddFundsModal = closeAddFundsModal;
window.setFundAmount = setFundAmount;
window.confirmAddFunds = confirmAddFunds;
window.joinGroup = joinGroup;
window.closeChat = closeChat;
window.sendChatMessage = sendChatMessage;
window.checkInMess = checkInMess;
