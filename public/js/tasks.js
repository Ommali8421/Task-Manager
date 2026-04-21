// ── Guards ───────────────────────────────────────────────────────────────────
const token = localStorage.getItem('tf_token');
const userRaw = localStorage.getItem('tf_user');
if (!token || !userRaw) { window.location.href = '/index.html'; }
const currentUser = JSON.parse(userRaw || '{}');

// ── State ─────────────────────────────────────────────────────────────────────
let allTasks = [];
let activeFilter = 'all';          // all | pending | completed
let activePriority = null;         // null | high | medium | low
let activeCategory = null;         // null | string
let editingTaskId = null;

// ── Init ──────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    // Set user info in sidebar
    document.getElementById('user-name').textContent = currentUser.username || 'User';
    document.getElementById('user-email').textContent = currentUser.email || '';
    document.getElementById('user-avatar').textContent = (currentUser.username || 'U')[0].toUpperCase();
    fetchTasks();
});

// ── API Helper ────────────────────────────────────────────────────────────────
async function api(path, method = 'GET', body = null) {
    const opts = {
        method,
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
    };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(path, opts);
    if (res.status === 401) { logout(); return null; }
    return res;
}

// ── Fetch Tasks ───────────────────────────────────────────────────────────────
async function fetchTasks() {
    const res = await api('/api/tasks');
    if (!res) return;
    allTasks = await res.json();
    updateSidebarCounts();
    renderTasks();
    updateStats();
    renderCategories();
}

// ── Render Tasks ──────────────────────────────────────────────────────────────
function renderTasks() {
    const grid = document.getElementById('tasks-grid');
    const search = document.getElementById('search-input').value.toLowerCase();

    let tasks = allTasks;

    // Status filter
    if (activeFilter !== 'all') tasks = tasks.filter(t => t.status === activeFilter);
    // Priority filter
    if (activePriority) tasks = tasks.filter(t => t.priority === activePriority);
    // Category filter
    if (activeCategory) tasks = tasks.filter(t => t.category === activeCategory);
    // Search
    if (search) tasks = tasks.filter(t =>
        t.title.toLowerCase().includes(search) ||
        (t.description || '').toLowerCase().includes(search) ||
        (t.category || '').toLowerCase().includes(search)
    );

    if (tasks.length === 0) {
        grid.innerHTML = `<div class="empty-state"><span class="icon">📭</span><p>No tasks found. Add one!</p></div>`;
        return;
    }

    grid.innerHTML = tasks.map(t => taskCard(t)).join('');
}

function taskCard(t) {
    const isOverdue = t.due_date && new Date(t.due_date) < new Date() && t.status === 'pending';
    const dueLabel = t.due_date ? formatDate(t.due_date) : '';
    const completedClass = t.status === 'completed' ? 'completed' : '';
    const checkSymbol = t.status === 'completed' ? '✓' : '';

    return `
    <div class="task-card priority-${t.priority} ${completedClass}" id="card-${t.id}">
      <div class="card-top">
        <div class="card-title">${escHtml(t.title)}</div>
        <div class="card-actions">
          <button class="icon-btn" onclick="openModal(${t.id})" title="Edit">✏️</button>
          <button class="icon-btn del" onclick="deleteTask(${t.id})" title="Delete">🗑️</button>
        </div>
      </div>
      ${t.description ? `<div class="card-desc">${escHtml(t.description)}</div>` : ''}
      <div class="card-meta">
        <span class="badge badge-priority-${t.priority}">${t.priority.toUpperCase()}</span>
        ${t.category ? `<span class="badge badge-category">${escHtml(t.category)}</span>` : ''}
        ${dueLabel ? `<span class="badge badge-due ${isOverdue ? 'overdue' : ''}">📅 ${dueLabel}${isOverdue ? ' · Overdue' : ''}</span>` : ''}
      </div>
      <div class="card-footer">
        <button class="status-toggle" onclick="toggleStatus(${t.id}, '${t.status}')">
          <div class="toggle-check">${checkSymbol}</div>
          ${t.status === 'completed' ? 'Completed' : 'Mark complete'}
        </button>
        <span class="card-date">${formatDate(t.created_at)}</span>
      </div>
    </div>`;
}

// ── Filters ───────────────────────────────────────────────────────────────────
function applyFilter(filter) {
    activeFilter = filter;
    activePriority = null;
    activeCategory = null;
    document.querySelectorAll('.filter-btn[data-filter]').forEach(b => b.classList.remove('active'));
    document.getElementById(`f-${filter}`).classList.add('active');
    const labels = { all: 'All <span>Tasks</span>', pending: 'Pending <span>Tasks</span>', completed: 'Completed <span>Tasks</span>' };
    document.getElementById('page-title').innerHTML = labels[filter];
    renderTasks();
}

function applyPriorityFilter(p) {
    activePriority = activePriority === p ? null : p;
    activeFilter = 'all';
    activeCategory = null;
    document.querySelectorAll('.filter-btn[data-filter]').forEach(b => b.classList.remove('active'));
    document.getElementById('f-all').classList.add('active');
    document.getElementById('page-title').innerHTML = activePriority ? `${capitalize(p)} <span>Priority</span>` : 'All <span>Tasks</span>';
    renderTasks();
}

function applyCategoryFilter(cat) {
    activeCategory = activeCategory === cat ? null : cat;
    activePriority = null;
    activeFilter = 'all';
    document.querySelectorAll('.filter-btn[data-filter]').forEach(b => b.classList.remove('active'));
    document.getElementById('f-all').classList.add('active');
    document.getElementById('page-title').innerHTML = activeCategory ? `${escHtml(cat)} <span>Tasks</span>` : 'All <span>Tasks</span>';
    renderTasks();
}

// ── Update Sidebar Counts ─────────────────────────────────────────────────────
function updateSidebarCounts() {
    document.getElementById('cnt-all').textContent = allTasks.length;
    document.getElementById('cnt-pending').textContent = allTasks.filter(t => t.status === 'pending').length;
    document.getElementById('cnt-completed').textContent = allTasks.filter(t => t.status === 'completed').length;
    document.getElementById('cnt-high').textContent = allTasks.filter(t => t.priority === 'high').length;
    document.getElementById('cnt-medium').textContent = allTasks.filter(t => t.priority === 'medium').length;
    document.getElementById('cnt-low').textContent = allTasks.filter(t => t.priority === 'low').length;
}

function updateStats() {
    document.getElementById('stat-total').textContent = allTasks.length;
    document.getElementById('stat-pending').textContent = allTasks.filter(t => t.status === 'pending').length;
    document.getElementById('stat-completed').textContent = allTasks.filter(t => t.status === 'completed').length;
    document.getElementById('stat-high').textContent = allTasks.filter(t => t.priority === 'high').length;
}

function renderCategories() {
    const cats = [...new Set(allTasks.map(t => t.category).filter(Boolean))];
    const el = document.getElementById('category-list');
    if (cats.length === 0) { el.innerHTML = '<div style="padding:0.4rem 0.75rem;font-size:0.78rem;color:var(--text-muted)">No categories yet</div>'; return; }
    el.innerHTML = cats.map(c => `
      <button class="filter-btn" onclick="applyCategoryFilter('${escHtml(c)}')">
        <span style="font-size:0.85rem">📁</span> ${escHtml(c)}
        <span class="filter-count">${allTasks.filter(t => t.category === c).length}</span>
      </button>`).join('');
}

// ── Modal ─────────────────────────────────────────────────────────────────────
function openModal(taskId = null) {
    editingTaskId = taskId;
    const modal = document.getElementById('modal-overlay');
    document.getElementById('modal-title').textContent = taskId ? 'Edit Task' : 'New Task';
    document.getElementById('btn-save').textContent = taskId ? 'Update Task' : 'Save Task';
    document.getElementById('task-form').reset();

    if (taskId) {
        const t = allTasks.find(x => x.id === taskId);
        if (t) {
            document.getElementById('t-title').value = t.title;
            document.getElementById('t-desc').value = t.description || '';
            document.getElementById('t-due').value = t.due_date ? t.due_date.split('T')[0] : '';
            document.getElementById('t-status').value = t.status;
            document.getElementById('t-priority').value = t.priority;
            document.getElementById('t-category').value = t.category || '';
        }
    }

    modal.classList.add('open');
}

function closeModal() { document.getElementById('modal-overlay').classList.remove('open'); editingTaskId = null; }
function closeModalOnBackdrop(e) { if (e.target.id === 'modal-overlay') closeModal(); }

// ── Save Task ─────────────────────────────────────────────────────────────────
async function saveTask(e) {
    e.preventDefault();
    const payload = {
        title: document.getElementById('t-title').value.trim(),
        description: document.getElementById('t-desc').value.trim() || null,
        due_date: document.getElementById('t-due').value || null,
        status: document.getElementById('t-status').value,
        priority: document.getElementById('t-priority').value,
        category: document.getElementById('t-category').value.trim() || null
    };

    const btn = document.getElementById('btn-save');
    btn.textContent = 'Saving…'; btn.disabled = true;

    try {
        let res;
        if (editingTaskId) {
            res = await api(`/api/tasks/${editingTaskId}`, 'PUT', payload);
        } else {
            res = await api('/api/tasks', 'POST', payload);
        }
        if (!res || !res.ok) { showToast('Failed to save task.', 'error'); return; }
        const saved = await res.json();
        if (editingTaskId) {
            allTasks = allTasks.map(t => t.id === editingTaskId ? saved : t);
        } else {
            allTasks.unshift(saved);
        }
        closeModal();
        renderTasks();
        updateSidebarCounts();
        updateStats();
        renderCategories();
        showToast(editingTaskId ? 'Task updated!' : 'Task created!', 'success');
    } catch {
        showToast('Network error.', 'error');
    } finally {
        btn.textContent = editingTaskId ? 'Update Task' : 'Save Task';
        btn.disabled = false;
    }
}

// ── Toggle Status ─────────────────────────────────────────────────────────────
async function toggleStatus(id, currentStatus) {
    const newStatus = currentStatus === 'pending' ? 'completed' : 'pending';
    const res = await api(`/api/tasks/${id}`, 'PUT', { status: newStatus });
    if (!res || !res.ok) { showToast('Failed to update status.', 'error'); return; }
    const updated = await res.json();
    allTasks = allTasks.map(t => t.id === id ? updated : t);
    renderTasks();
    updateSidebarCounts();
    updateStats();
    showToast(newStatus === 'completed' ? '✓ Task completed!' : 'Task reopened.', 'success');
}

// ── Delete Task ───────────────────────────────────────────────────────────────
async function deleteTask(id) {
    const res = await api(`/api/tasks/${id}`, 'DELETE');
    if (!res || !res.ok) { showToast('Failed to delete task.', 'error'); return; }
    allTasks = allTasks.filter(t => t.id !== id);
    renderTasks();
    updateSidebarCounts();
    updateStats();
    renderCategories();
    showToast('Task deleted.', 'success');
}

// ── Logout ────────────────────────────────────────────────────────────────────
function logout() {
    localStorage.removeItem('tf_token');
    localStorage.removeItem('tf_user');
    window.location.href = '/index.html';
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function escHtml(s) {
    return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function formatDate(ds) {
    if (!ds) return '';
    const d = new Date(ds);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : ''; }

let toastTimer;
function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = (type === 'success' ? '✓ ' : '✕ ') + msg;
    t.className = `toast ${type} show`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}
