// ─────────────────────────────────────────────
//  auth.js — Login & Registration Logic
// ─────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', async () => {
  // If already logged in, redirect appropriately
  await redirectIfLoggedIn();

  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const tabButtons = document.querySelectorAll('.tab-btn');
  const formPanels = document.querySelectorAll('.form-panel');
  const msgEl = document.getElementById('authMessage');

  // ── Tab switching ───────────────────────────
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      tabButtons.forEach(b => b.classList.remove('active'));
      formPanels.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.target).classList.add('active');
      if (msgEl) msgEl.textContent = '';
    });
  });

  // ── Login ───────────────────────────────────
  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = loginForm.querySelector('#loginEmail').value.trim();
    const password = loginForm.querySelector('#loginPassword').value;
    const btn = loginForm.querySelector('button[type="submit"]');

    btn.disabled = true;
    btn.textContent = 'Signing in…';

    const { data, error } = await SupabaseClient.auth.signInWithPassword({ email, password });

    if (error) {
      showMessage(error.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Sign In';
      return;
    }

    const role = await getUserRole(data.user.id);
    showMessage('Welcome back! Redirecting…', 'success');

    setTimeout(() => {
      if (role === 'admin') window.location.href = 'admin.html';
      else if (role === 'vendor') window.location.href = 'vendor.html';
      else window.location.href = 'dashboard.html';
    }, 800);
  });

  // ── Register ────────────────────────────────
  registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name     = registerForm.querySelector('#regName').value.trim();
    const email    = registerForm.querySelector('#regEmail').value.trim();
    const password = registerForm.querySelector('#regPassword').value;
    const role     = registerForm.querySelector('#regRole').value;
    const btn      = registerForm.querySelector('button[type="submit"]');

    if (password.length < 6) {
      showMessage('Password must be at least 6 characters.', 'error');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Creating account…';

    const { data, error } = await SupabaseClient.auth.signUp({
      email,
      password,
      options: { data: { full_name: name, role } }
    });

    if (error) {
      showMessage(error.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Create Account';
      return;
    }

    // Upsert profile row
    if (data.user) {
      await SupabaseClient.from('profiles').upsert({
        id: data.user.id,
        full_name: name,
        email,
        password,
        role,
        created_at: new Date().toISOString()
      });
    }

    showMessage('Account created! Check your email to confirm, then sign in.', 'success');
    btn.disabled = false;
    btn.textContent = 'Create Account';
  });

  // ── Helper ──────────────────────────────────
  function showMessage(msg, type) {
    if (!msgEl) return;
    msgEl.textContent = msg;
    msgEl.className = `auth-message ${type}`;
    msgEl.style.display = 'block';
  }

  // ── Password Visibility Toggle ─────────────
  document.querySelectorAll('.password-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      if (input.type === 'password') {
        input.type = 'text';
        btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
      } else {
        input.type = 'password';
        btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
      }
    });
  });

  // ── Forgot Password Navigation ──────────────
  function switchToForgot() {
    // Show the hidden Reset tab and activate it
    const forgotTab = document.getElementById('forgotTab');
    forgotTab.style.display = 'flex';
    tabButtons.forEach(b => b.classList.remove('active'));
    formPanels.forEach(p => p.classList.remove('active'));
    forgotTab.classList.add('active');
    document.getElementById('forgotPanel').classList.add('active');
    // Reset to form state
    document.getElementById('forgotFormState').style.display = 'block';
    document.getElementById('forgotSuccessState').style.display = 'none';
    document.getElementById('forgotEmail').value = '';
    if (msgEl) { msgEl.textContent = ''; }
  }

  function switchToLogin() {
    const forgotTab = document.getElementById('forgotTab');
    forgotTab.style.display = 'none';
    forgotTab.classList.remove('active');
    formPanels.forEach(p => p.classList.remove('active'));
    tabButtons.forEach(b => b.classList.remove('active'));
    // Activate Sign In tab
    const loginTabBtn = document.querySelector('[data-target="loginPanel"]');
    loginTabBtn.classList.add('active');
    document.getElementById('loginPanel').classList.add('active');
    if (msgEl) { msgEl.textContent = ''; }
  }

  document.getElementById('goToForgotBtn')?.addEventListener('click', switchToForgot);
  document.getElementById('backToLoginBtn')?.addEventListener('click', switchToLogin);

  // ── Forgot Password Submit ───────────────────
  document.getElementById('forgotForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('forgotEmail').value.trim();
    const btn = e.target.querySelector('button[type="submit"]');

    if (!email) {
      showMessage('Please enter your email address.', 'error');
      return;
    }

    btn.disabled = true;
    btn.textContent = 'Sending…';

    // Supabase sends the reset email; redirectTo is your app's reset page
    const { error } = await SupabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/index.html'
    });

    btn.disabled = false;
    btn.textContent = 'Send Reset Link →';

    if (error) {
      showMessage(error.message, 'error');
      return;
    }

    // Show success confirmation
    document.getElementById('forgotEmailSent').textContent = email;
    document.getElementById('forgotFormState').style.display = 'none';
    document.getElementById('forgotSuccessState').style.display = 'block';
  });
});
