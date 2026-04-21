const API = '';

function switchTab(tab) {
    document.getElementById('login-form').style.display = tab === 'login' ? 'block' : 'none';
    document.getElementById('signup-form').style.display = tab === 'signup' ? 'block' : 'none';
    document.getElementById('tab-login').classList.toggle('active', tab === 'login');
    document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
    clearError();
}

function showError(msg) {
    const el = document.getElementById('auth-error');
    el.textContent = msg;
    el.classList.add('show');
}

function clearError() {
    document.getElementById('auth-error').classList.remove('show');
}

async function handleLogin(e) {
    e.preventDefault();
    clearError();
    const btn = document.getElementById('btn-login');
    btn.textContent = 'Signing in…';
    btn.disabled = true;
    try {
        const res = await fetch(`${API}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: document.getElementById('login-email').value,
                password: document.getElementById('login-password').value
            })
        });
        const data = await res.json();
        if (!res.ok) { showError(data.error || 'Login failed.'); return; }
        localStorage.setItem('tf_token', data.token);
        localStorage.setItem('tf_user', JSON.stringify(data.user));
        window.location.href = '/dashboard.html';
    } catch {
        showError('Network error. Please try again.');
    } finally {
        btn.textContent = 'Sign In →';
        btn.disabled = false;
    }
}

async function handleSignup(e) {
    e.preventDefault();
    clearError();
    const btn = document.getElementById('btn-signup');
    btn.textContent = 'Creating account…';
    btn.disabled = true;
    try {
        const res = await fetch(`${API}/api/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: document.getElementById('signup-name').value,
                email: document.getElementById('signup-email').value,
                password: document.getElementById('signup-password').value
            })
        });
        const data = await res.json();
        if (!res.ok) { showError(data.error || 'Signup failed.'); return; }
        localStorage.setItem('tf_token', data.token);
        localStorage.setItem('tf_user', JSON.stringify(data.user));
        window.location.href = '/dashboard.html';
    } catch {
        showError('Network error. Please try again.');
    } finally {
        btn.textContent = 'Create Account →';
        btn.disabled = false;
    }
}

// Redirect if already logged in
if (localStorage.getItem('tf_token')) {
    window.location.href = '/dashboard.html';
}
