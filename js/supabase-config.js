// ─────────────────────────────────────────────
//  Supabase Configuration
//  ⚠️  DEMO MODE: App works without Supabase.
//  To connect a real database, replace the two
//  constants below with your project credentials.
// ─────────────────────────────────────────────

const SUPABASE_URL     = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY_HERE';

// ── Detect demo mode (no real credentials set) ──
const IS_DEMO = SUPABASE_URL.includes('YOUR_PROJECT_ID') || !SUPABASE_ANON_KEY || SUPABASE_ANON_KEY === 'YOUR_ANON_KEY_HERE';

// ── Helper to manage mock users in localStorage ──
function getMockUsers() {
  try {
    const users = localStorage.getItem('cb_demo_users');
    return users ? JSON.parse(users) : [];
  } catch(e) { return []; }
}

function addMockUser(user) {
  try {
    const users = getMockUsers();
    // Prevent duplicates
    if (!users.find(u => u.email === user.email)) {
      users.push(user);
      localStorage.setItem('cb_demo_users', JSON.stringify(users));
    }
  } catch(e) {}
}

function isUserSuspended(email) {
  try {
    const defaultSuspended = ['meera@univ.edu'];
    const stored = localStorage.getItem('cb_suspended_emails');
    const suspended = stored ? JSON.parse(stored) : defaultSuspended;
    return suspended.includes(email);
  } catch(e) { return false; }
}

// ── Build a thin mock client for demo mode ───────
const _mockClient = {
  auth: {
    getSession:          async () => ({ data: { session: null }, error: null }),
    signInWithPassword:  async ({ email, password }) => {
      // Check if user exists in our local mock DB first
      const existingUser = getMockUsers().find(u => u.email === email);
      
      if (!existingUser) {
         return { data: null, error: { message: "Invalid login credentials" } };
      }

      if (isUserSuspended(email)) {
         return { data: null, error: { message: "Your account has been suspended. Please contact the administrator for assistance." } };
      }

      const userObj = { id: existingUser.id, email, user_metadata: { role: existingUser.role, full_name: existingUser.name } };
      setDemoSession({ user: userObj, session: { user: userObj } });
      return { data: { user: userObj, session: { user: userObj } }, error: null };
    },
    signUp:              async ({ email, password, options }) => {
      // Check if the email is already registered
      const existingUser = getMockUsers().find(u => u.email === email);
      if (existingUser) {
         return { data: null, error: { message: "User already registered" } };
      }

      // Create a mock user on sign up
      const role = options?.data?.role || 'student';
      const name = options?.data?.full_name || email.split('@')[0];
      const newId = 'demo-user-' + Date.now();
      const user = { id: newId, email, user_metadata: { role, full_name: name } };
      
      setDemoSession({ user, session: { user } });
      // Save to mock local database
      addMockUser({
        id: newId,
        name: name,
        email: email,
        password: password,
        role: role,
        joined: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        orders: 0
      });

      return { data: { user, session: { user } }, error: null };
    },
    signOut:             async () => {
      clearDemoRole();
    },
    resetPasswordForEmail: async (email, options) => {
      // Simulate network delay
      return new Promise(resolve => setTimeout(() => resolve({ data: {}, error: null }), 600));
    },
    onAuthStateChange:   () => ({ data: { subscription: { unsubscribe: ()=>{} } } }),
    updateUser:          async ({ data }) => { return { data: null, error: null }; }
  },
  from: () => ({
    select:  () => ({ eq: () => ({ single: async () => ({ data: null, error: null }) }) }),
    insert:  async () => ({ data: null, error: null }),
    upsert:  async (data) => {
       // If upserting a profile, we can make sure it's in local DB
       if (data && data.email) {
          addMockUser({
             id: data.id || 'demo-user-' + Date.now(),
             name: data.full_name,
             email: data.email,
             password: data.password || '••••••••',
             role: data.role,
             joined: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
             orders: 0
          });
       }
       return { data: null, error: null };
    },
    update:  () => ({ eq: async () => ({ data: null, error: null }) }),
    delete:  () => ({ eq: async () => ({ data: null, error: null }) }),
  }),
};

// ── Init real or mock client ─────────────────────
let _supabase;
try {
  _supabase = IS_DEMO ? _mockClient : supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} catch(e) {
  _supabase = _mockClient;
}

// ── Helper to safely get/set storage or URL params ──
function getDemoSession() {
  try {
    const session = sessionStorage.getItem('cb_demo_session');
    return session ? JSON.parse(session) : null;
  } catch(e) { return null; }
}

function setDemoSession(user) {
  try { sessionStorage.setItem('cb_demo_session', JSON.stringify(user)); } catch(e) {}
}

function clearDemoSession() {
  try { sessionStorage.removeItem('cb_demo_session'); } catch(e) {}
}

// ── Auth helpers ─────────────────────────────────
async function getSession() {
  if (IS_DEMO) {
    const session = getDemoSession();
    if (session && session.user && isUserSuspended(session.user.email)) {
      clearDemoSession();
      return null;
    }
    return session;
  }
  const { data: { session } } = await _supabase.auth.getSession();
  return session;
}

async function signOut() {
  clearDemoSession();
  if (!IS_DEMO) await _supabase.auth.signOut();
  window.location.href = 'index.html';
}

// Guard: redirect to login if not authenticated
async function requireAuth() {
  const session = await getSession();
  if (!session) { window.location.href = 'index.html'; return null; }
  return session;
}

// Guard: redirect away if already logged in
async function redirectIfLoggedIn() {
  const session = await getSession();
  if (!session) return;
  const role = session.user?.user_metadata?.role || 'student';
  if (role === 'admin')  { window.location.href = `admin.html?role=admin`; }
  else if (role === 'vendor') { window.location.href = `vendor.html?role=vendor`; }
  else { window.location.href = `dashboard.html?role=student`; }
}

async function getUserRole(userId) {
  if (IS_DEMO) {
    // Check mock users first to get the actual role
    const mockUser = getMockUsers().find(u => u.id === userId);
    if (mockUser) return mockUser.role;
    
    // Fallback to session metadata
    const session = getDemoSession();
    return session?.user?.user_metadata?.role || 'student';
  }
  const { data, error } = await _supabase.from('profiles').select('role').eq('id', userId).single();
  if (error || !data) return 'student';
  return data.role;
}

// ── Demo login shortcut (called from index.html) ──
function demoLogin(role) {
  setDemoRole(role);
  if (role === 'admin')  window.location.href = `admin.html?role=${role}`;
  else if (role === 'vendor') window.location.href = `vendor.html?role=${role}`;
  else window.location.href = `dashboard.html?role=${role}`;
}

// ── Expose globally ──────────────────────────────
window.SupabaseClient      = _supabase;
window.IS_DEMO             = IS_DEMO;
window.getSession          = getSession;
window.signOut             = signOut;
window.requireAuth         = requireAuth;
window.redirectIfLoggedIn  = redirectIfLoggedIn;
window.getUserRole         = getUserRole;
window.demoLogin           = demoLogin;
window.getMockUsers        = getMockUsers;

