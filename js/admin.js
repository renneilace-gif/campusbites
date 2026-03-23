// ─────────────────────────────────────────────
//  admin.js — Admin Panel Logic
// ─────────────────────────────────────────────

// ── Mock Data ─────────────────────────────────
let MOCK_USERS = [
  { name:'Arjun Sharma',   email:'arjun@univ.edu',   password: 'password123', role:'student', joined:'Mar 1',  orders:12, status:'active' },
  { name:'Priya Patel',    email:'priya@univ.edu',   password: 'password123', role:'student', joined:'Feb 15', orders: 8, status:'active' },
  { name:'Raj Kumar',      email:'raj@mess.com',     password: 'password123', role:'vendor',  joined:'Jan 10', orders:0,  status:'active' },
  { name:'Meera Singh',    email:'meera@univ.edu',   password: 'password123', role:'student', joined:'Mar 5',  orders: 3, status:'suspended' },
  { name:'Admin User',     email:'admin@campus.edu', password: 'password123', role:'admin',   joined:'Jan 1',  orders:0,  status:'active' },
  { name:'Fatima Khan',    email:'fatima@univ.edu',  password: 'password123', role:'student', joined:'Mar 7',  orders: 5, status:'active' },
  { name:'Arun Nair',      email:'arun@cafe.com',    password: 'password123', role:'vendor',  joined:'Feb 20', orders:0,  status:'active' },
];

const MOCK_VENDORS = [
  { name:"Raj's Home Mess",   type:'Tiffin Service',  status:'open',   rating:4.8, orders:34, commission:12, eco:true },
  { name:'The Snack Shack',   type:'Campus Cafe',     status:'open',   rating:4.5, orders:18, commission:15, eco:false},
  { name:'FitBites Cafe',     type:'Health Cafe',     status:'closed', rating:4.9, orders:0,  commission:12, eco:true },
  { name:'Campus Tiffins',    type:'Tiffin Service',  status:'open',   rating:4.6, orders:22, commission:10, eco:true },
  { name:'Sanjay\'s Dabba',  type:'Home Cook',       status:'pending',rating:0,   orders:0,  commission:10, eco:false},
];

const MOCK_ORDERS = [
  { id:'CB-2041', student:'Arjun Sharma',  vendor:"Raj's Mess",  items:'Dal + Rice',       amount:'₱80',  zone:'Main Gate',    status:'preparing', time:'5 min ago' },
  { id:'CB-2040', student:'Priya Patel',   vendor:'Snack Shack', items:'Chicken Wrap x2',  amount:'₱240', zone:'Library',      status:'pending',   time:'2 min ago' },
  { id:'CB-2039', student:'Meera Singh',   vendor:'FitBites',    items:'Protein Smoothie',  amount:'₱60',  zone:'Hostel A',     status:'delivered', time:'1h ago'    },
  { id:'CB-2038', student:'Fatima Khan',   vendor:'Campus Tiff', items:'Paneer Masala+Roti',amount:'₱95',  zone:'Hostel B',     status:'delivered', time:'2h ago'    },
  { id:'CB-2037', student:'Arjun Sharma',  vendor:'Snack Shack', items:'Grilled Sandwich',  amount:'₱65',  zone:'Main Gate',    status:'cancelled', time:'3h ago'    },
];

const DROP_ZONES = [
  { name:'Main Gate Bench',   orders:42, status:'active'   },
  { name:'Library Lobby',     orders:38, status:'active'   },
  { name:'Hostel A Entrance', orders:21, status:'active'   },
  { name:'Hostel B Entrance', orders:15, status:'active'   },
  { name:'Main Cafeteria',    orders:8,  status:'inactive' },
  { name:'Engineering Block', orders:6,  status:'active'   },
];

// ── Boot ───────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  const session = await requireAuth();
  if (!session) return;

  const role = await getUserRole(session.user.id);
  if (role !== 'admin') { window.location.href = 'dashboard.html'; return; }

  // Mix local registered users into MOCK_USERS
  if (window.getMockUsers) {
    const localUsers = window.getMockUsers();
    // Prevent duplicate mock injection
    localUsers.forEach(lu => {
      if (!MOCK_USERS.find(m => m.email === lu.email)) {
        MOCK_USERS.unshift(lu); // Add to top of list
      }
    });
  }

  // Populate Sidebar Profile
  const name = session.user.user_metadata?.full_name || 'Admin User';
  const email = session.user.email || 'admin@uv.edu';
  const avatar = session.user.user_metadata?.avatar;

  document.getElementById('adminName').textContent = name;
  document.getElementById('adminEmail').textContent = email;
  if (document.getElementById('pageAdminName')) document.getElementById('pageAdminName').textContent = name;
  if (document.getElementById('pageAdminEmail')) document.getElementById('pageAdminEmail').textContent = email;

  if (avatar) {
    const imgHtml = `<img src="${avatar}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
    document.getElementById('adminAvatar').innerHTML = imgHtml;
    if (document.getElementById('topAdminAvatar')) document.getElementById('topAdminAvatar').innerHTML = imgHtml;
    if (document.getElementById('profileAvatarBig')) document.getElementById('profileAvatarBig').innerHTML = imgHtml;
  } else {
    const initial = name[0].toUpperCase();
    document.getElementById('adminAvatar').textContent = initial;
    if (document.getElementById('topAdminAvatar')) document.getElementById('topAdminAvatar').textContent = initial;
    if (document.getElementById('profileAvatarBig')) document.getElementById('profileAvatarBig').textContent = initial;
  }

  populateStats();
  renderRevenueChart();
  renderRecentOrders();
  renderUsersTable(MOCK_USERS);
  renderVendorsTable(MOCK_VENDORS);
  renderAllOrders(MOCK_ORDERS);
  renderRevBreakdown();
  renderZones();
});

// ── Stats ─────────────────────────────────────────────────────────
function populateStats() {
  document.getElementById('stat-orders').textContent  = '284';
  document.getElementById('stat-users').textContent   = MOCK_USERS.length;
  document.getElementById('stat-vendors').textContent = MOCK_VENDORS.filter(v=>v.status==='open').length;
  document.getElementById('stat-revenue').textContent = '₱18,420';
}

// ── Section Nav ───────────────────────────────────────────────────
const ADMIN_SECTIONS = ['overview','users','vendors','orders','revenue','zones','notifications','profile'];
const ADMIN_TITLES = {
  overview:      ['Platform Overview 📊', 'Live stats across the entire CampusBites platform'],
  users:         ['User Management 👤',   'Manage students, vendors, and admins'],
  vendors:       ['Vendor Management 🍽️','Approve, monitor, and manage food vendors'],
  orders:        ['All Orders 📦',        'Track every order across the platform'],
  revenue:       ['Revenue Analytics 💰', 'Income breakdown across all monetization models'],
  zones:         ['Drop Zones 📍',        'Manage campus pickup points'],
  notifications: ['Notifications 🔔',     'Broadcast alerts and messages to users'],
  profile:       ['My Profile 🛡️',        'View and manage your administrator account'],
};

function showAdminSection(id) {
  ADMIN_SECTIONS.forEach(s => {
    const el = document.getElementById(`admin-${s}`);
    if (el) el.style.display = s === id ? 'block' : 'none';
  });
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  event?.currentTarget?.classList.add('active');
  const [title, sub] = ADMIN_TITLES[id] || ['Admin',''];
  document.getElementById('adminSectionTitle').textContent = title;
  document.getElementById('adminSectionSub').textContent = sub;
}

function toggleTag(el) { el.classList.toggle('active'); }

// ── Revenue Chart ─────────────────────────────────────────────────
function renderRevenueChart() {
  const data = [
    { label:'Mess Comm.', value:38, color:'var(--accent)' },
    { label:'Pro Pass',   value:28, color:'var(--purple)' },
    { label:'Featured',   value:22, color:'var(--teal)' },
    { label:'Delivery',   value:12, color:'var(--green)' },
  ];
  document.getElementById('revenueChart').innerHTML = data.map(d => `
    <div class="chart-bar-row">
      <div class="chart-bar-label">${d.label}</div>
      <div class="chart-bar-track">
        <div class="chart-bar-fill" style="width:${d.value}%;background:${d.color}">${d.value}%</div>
      </div>
      <div class="chart-bar-val">${d.value}%</div>
    </div>
  `).join('');
}

function renderRevBreakdown() {
  const data = [
    { label:'Mess Commission', value:63, amount:'₱4,200' },
    { label:'Pro Pass Subs',   value:60, amount:'₱3,960' },
    { label:'Featured Slots',  value:65, amount:'₱4,290' },
    { label:'Misc / Delivery', value:0,  amount:'₱0' },
  ];
  document.getElementById('revBreakdownChart').innerHTML = data.map(d => `
    <div class="forecast-row">
      <div class="forecast-label">${d.label}</div>
      <div class="forecast-track">
        <div class="forecast-fill" style="width:${d.value}%">${d.amount}</div>
      </div>
    </div>
  `).join('');
}

// ── Recent Orders ─────────────────────────────────────────────────
function renderRecentOrders() {
  document.getElementById('recentOrdersBody').innerHTML = MOCK_ORDERS.slice(0,4).map(o => `
    <tr>
      <td><strong>${o.id}</strong></td>
      <td>${o.student}</td>
      <td>${o.vendor}</td>
      <td style="color:var(--text-accent);font-weight:700;">${o.amount}</td>
      <td>📍 ${o.zone}</td>
      <td>${statusBadge(o.status)}</td>
      <td style="color:var(--text-muted);font-size:.8rem;">${o.time}</td>
      <td>
        <select class="form-control btn-sm" style="width:110px;height:30px;padding:2px 8px;font-size:0.75rem;"
          onchange="updateOrderStatus('${o.id}', this.value)">
          <option value="pending" ${o.status==='pending'?'selected':''}>Pending</option>
          <option value="preparing" ${o.status==='preparing'?'selected':''}>Preparing</option>
          <option value="delivered" ${o.status==='delivered'?'selected':''}>Delivered</option>
          <option value="cancelled" ${o.status==='cancelled'?'selected':''}>Cancelled</option>
        </select>
      </td>
    </tr>
  `).join('');
}

// ── Users Table ───────────────────────────────────────────────────
function renderUsersTable(users) {
  document.getElementById('usersTableBody').innerHTML = users.map(u => `
    <tr style="${u.status === 'suspended' ? 'opacity:0.6;' : ''}">
      <td>
        <div style="display:flex;align-items:center;gap:8px;">
          <strong>${u.name}</strong>
          ${u.status === 'suspended' ? '<span class="badge badge-red" style="font-size:0.6rem;">Suspended</span>' : ''}
        </div>
      </td>
      <td style="color:var(--text-muted)">${u.email}</td>
      <td style="font-family:monospace; color:var(--text-accent)">${u.password || '••••••••'}</td>
      <td>${roleBadge(u.role)}</td>
      <td style="color:var(--text-muted)">${u.joined}</td>
      <td>${u.orders || '—'}</td>
      <td>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-secondary btn-sm" onclick="editUser('${u.email}')">Edit</button>
          <button class="btn btn-ghost btn-sm" style="border-color:${u.status === 'suspended' ? 'var(--green)' : 'var(--red)'};color:${u.status === 'suspended' ? 'var(--green)' : 'var(--red)'};" 
            onclick="toggleSuspend('${u.email}')">
            ${u.status === 'suspended' ? 'Reactivate' : 'Suspend'}
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function filterUsers() {
  const q    = document.getElementById('userSearch').value.toLowerCase();
  const role = document.getElementById('userRoleFilter').value;
  renderUsersTable(MOCK_USERS.filter(u =>
    (!q    || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)) &&
    (!role || u.role === role)
  ));
}

// ── Vendors Table ─────────────────────────────────────────────────
function renderVendorsTable(vendors) {
  document.getElementById('vendorsTableBody').innerHTML = vendors.map(v => `
    <tr>
      <td>
        <div style="display:flex;align-items:center;gap:8px;">
          ${v.eco ? '<span class="badge badge-green" style="font-size:.7rem;">🌿</span>' : ''}
          <strong>${v.name}</strong>
        </div>
      </td>
      <td style="color:var(--text-muted)">${v.type}</td>
      <td><div class="vendor-status"><div class="dot ${v.status==='open'?'dot-green':v.status==='pending'?'dot-yellow':'dot-red'}"></div>${v.status}</div></td>
      <td>${v.rating ? '⭐ '+v.rating : '—'}</td>
      <td>${v.orders}</td>
      <td>${v.commission}</td>
      <td>
        <div style="display:flex;gap:6px;">
          ${v.status==='pending'?`<button class="btn btn-primary btn-sm" onclick="approveVendor('${v.name}')">Approve</button>`:''}
          <button class="btn btn-secondary btn-sm" onclick="editVendor('${v.name}')">Edit</button>
          <button class="btn btn-ghost btn-sm" style="border-color:${v.status==='open'?'var(--red)':'var(--green)'};color:${v.status==='open'?'var(--red)':'var(--green)'};" 
            onclick="toggleVendorStatus('${v.name}')">
            ${v.status==='open'?'Deactivate':'Activate'}
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

// ── All Orders ────────────────────────────────────────────────────
function renderAllOrders(orders) {
  document.getElementById('allOrdersBody').innerHTML = orders.map(o => `
    <tr>
      <td><strong>${o.id}</strong></td>
      <td>${o.student}</td>
      <td>${o.vendor}</td>
      <td style="max-width:160px;font-size:.85rem;">${o.items}</td>
      <td><strong style="color:var(--accent)">${o.amount}</strong></td>
      <td>📍 ${o.zone}</td>
      <td>${statusBadge(o.status)}</td>
      <td>
        <select class="form-control" style="padding:6px 10px;font-size:.8rem;" onchange="showToast('Order ${o.id} status updated!','📦')">
          <option>pending</option><option>preparing</option><option>delivered</option><option>cancelled</option>
        </select>
      </td>
    </tr>
  `).join('');
}

function filterAllOrders() {
  const status = document.getElementById('orderStatusFilter').value;
  renderAllOrders(MOCK_ORDERS.filter(o => !status || o.status === status));
}

// ── Drop Zones ────────────────────────────────────────────────────
function renderZones() {
  document.getElementById('zonesGrid').innerHTML = DROP_ZONES.map(z => `
    <div class="glass zone-toggle-card">
      <div class="zone-toggle-header">
        <h4>📍 ${z.name}</h4>
        <div class="badge ${z.status==='active'?'badge-green':'badge-red'}">${z.status}</div>
      </div>
      <p style="font-size:.82rem;color:var(--text-muted);margin-bottom:12px;">${z.orders} orders today</p>
      <div class="toggle-wrap">
        <label class="toggle-switch">
          <input type="checkbox" ${z.status==='active'?'checked':''} onchange="showToast('${z.name} status updated!','📍')">
          <span class="toggle-slider"></span>
        </label>
        <span style="font-size:.85rem;">${z.status==='active'?'Active':'Inactive'}</span>
      </div>
    </div>
  `).join('');
}

// ── Modals ────────────────────────────────────────────────────────
// ── Modals ────────────────────────────────────────────────────────
function openAddVendorModal() { document.getElementById('addVendorModal').classList.add('open'); }
function closeModal(id)        { document.getElementById(id).classList.remove('open'); }

async function approveVendor(name) {
  const v = MOCK_VENDORS.find(v => v.name === name);
  if (v) {
    v.status = 'open';
    try {
      if (!IS_DEMO) {
        await SupabaseClient.from('vendors').update({ status: 'open' }).eq('name', name);
      }
      showToast(`${name} approved!`, '✅');
      renderVendorsTable(MOCK_VENDORS);
      populateStats();
    } catch (err) {
      showToast('Error approving vendor', '❌');
    }
  }
}

function handleAddVendor() {
  const name = document.getElementById('avName').value.trim();
  const type = document.getElementById('avType').value;
  const email = document.getElementById('avEmail').value.trim();
  const comm = parseInt(document.getElementById('avComm').value) || 12;

  if (!name || !email) { showToast('Please fill all fields', '⚠️'); return; }

  MOCK_VENDORS.unshift({
    name, type, email, status: 'open', rating: 0, orders: 0, commission: comm, eco: false
  });

  renderVendorsTable(MOCK_VENDORS);
  populateStats();
  closeModal('addVendorModal');
  showToast('Vendor added and invite sent!', '🍽️');
}

function editUser(email) {
  const u = MOCK_USERS.find(u => u.email === email);
  if (!u) return;
  document.getElementById('euOriginalEmail').value = email;
  document.getElementById('euName').value = u.name;
  document.getElementById('euEmail').value = u.email;
  document.getElementById('euRole').value = u.role;
  document.getElementById('editUserModal').classList.add('open');
}

function handleSaveUser() {
  const origEmail = document.getElementById('euOriginalEmail').value;
  const name = document.getElementById('euName').value.trim();
  const email = document.getElementById('euEmail').value.trim();
  const role = document.getElementById('euRole').value;

  const u = MOCK_USERS.find(u => u.email === origEmail);
  if (u) {
    u.name = name;
    u.email = email;
    u.role = role;
    renderUsersTable(MOCK_USERS);
    closeModal('editUserModal');
    showToast('User updated successfully!', '✅');
  }
}

function editVendor(name) {
  const v = MOCK_VENDORS.find(v => v.name === name);
  if (!v) return;
  document.getElementById('evOriginalName').value = name;
  document.getElementById('evName').value = v.name;
  document.getElementById('evType').value = v.type;
  document.getElementById('evStatus').value = v.status;
  document.getElementById('evComm').value = v.commission;
  document.getElementById('editVendorModal').classList.add('open');
}

function handleSaveVendor() {
  const origName = document.getElementById('evOriginalName').value;
  const name = document.getElementById('evName').value.trim();
  const type = document.getElementById('evType').value.trim();
  const status = document.getElementById('evStatus').value;
  const comm = parseInt(document.getElementById('evComm').value) || 12;

  const v = MOCK_VENDORS.find(v => v.name === origName);
  if (v) {
    v.name = name;
    v.type = type;
    v.status = status;
    v.commission = comm;
    renderVendorsTable(MOCK_VENDORS);
    closeModal('editVendorModal');
    showToast('Vendor updated successfully!', '✅');
  }
}

function openInviteModal() {
  document.getElementById('inviteUserModal').classList.add('open');
}

function handleInviteUser() {
  const name = document.getElementById('invName').value.trim();
  const email = document.getElementById('invEmail').value.trim();
  const role = document.getElementById('invRole').value;

  if (!name || !email) { showToast('Please fill all fields', '⚠️'); return; }

  // Simulate invitation
  MOCK_USERS.unshift({
    name, email, password: 'pending...', role, joined: 'Pending', orders: 0, status: 'active'
  });

  renderUsersTable(MOCK_USERS);
  closeModal('inviteUserModal');
  showToast(`Invitation sent to ${email}!`, '✉️');
}

function toggleSuspend(email) {
  const u = MOCK_USERS.find(u => u.email === email);
  if (u) {
    u.status = (u.status === 'suspended' ? 'active' : 'suspended');
    
    // Persist suspended state so auth flow can block them
    const suspended = JSON.parse(localStorage.getItem('cb_suspended_emails') || '["meera@univ.edu"]');
    if (u.status === 'suspended') {
      if (!suspended.includes(email)) suspended.push(email);
    } else {
      const idx = suspended.indexOf(email);
      if (idx > -1) suspended.splice(idx, 1);
    }
    localStorage.setItem('cb_suspended_emails', JSON.stringify(suspended));

    renderUsersTable(MOCK_USERS);
    showToast(`User ${u.name} ${u.status === 'suspended' ? 'suspended' : 'reactivated'}!`, u.status === 'suspended' ? '⛔' : '✅');
  }
}

function toggleVendorStatus(name) {
  const v = MOCK_VENDORS.find(v => v.name === name);
  if (v) {
    v.status = (v.status === 'open' ? 'closed' : 'open');
    renderVendorsTable(MOCK_VENDORS);
    populateStats();
    showToast(`Vendor ${name} ${v.status === 'open' ? 'activated' : 'deactivated'}!`, v.status === 'open' ? '✅' : '⛔');
  }
}

window.updateOrderStatus = updateOrderStatus;
window.statusBadge = statusBadge;
window.roleBadge = roleBadge;
window.toggleVendorStatus = toggleVendorStatus;
window.openInviteModal = openInviteModal;
window.handleInviteUser = handleInviteUser;
window.toggleSuspend = toggleSuspend;
window.handleAddVendor = handleAddVendor;
window.handleSaveUser = handleSaveUser;
window.handleSaveVendor = handleSaveVendor;
window.approveVendor = approveVendor;
window.editVendor = editVendor;
window.editUser = editUser;
window.closeModal = closeModal;
window.openAddVendorModal = openAddVendorModal;
window.showAdminSection = showAdminSection;
window.filterUsers = filterUsers;
window.filterAllOrders = filterAllOrders;
window.broadcastNotif = broadcastNotif;
window.exportData = exportData;

// ── Helpers ───────────────────────────────────────────────────────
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

function updateOrderStatus(id, newStatus) {
  const o = MOCK_ORDERS.find(o => o.id === id);
  if (o) {
    o.status = newStatus;
    renderAllOrders(MOCK_ORDERS);
    renderRecentOrders();
    showToast(`Order ${id} status: ${newStatus}`, '📦');
  }
}

function roleBadge(role) {
  const map = { student:'badge-accent 🎓 Student', vendor:'badge-teal 🍽️ Vendor', admin:'badge-purple 🛡️ Admin' };
  const parts = (map[role]||'badge-accent Student').split(' ');
  return `<span class="badge ${parts[0]}">${parts.slice(1).join(' ')}</span>`;
}

function broadcastNotif() { showAdminSection('notifications'); }
function exportData()      { showToast('Report exported as CSV!','📤'); }

function showToast(message, icon = '✅') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span style="font-size:1.2rem">${icon}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity='0'; toast.style.transform='translateY(20px)'; toast.style.transition='.3s'; setTimeout(()=>toast.remove(),300); }, 3000);
}

window.showToast = showToast;
