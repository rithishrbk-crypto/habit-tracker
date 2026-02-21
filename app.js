/**
 * HabitFlow — Main App (ES Module with Firebase Auth)
 * Habits stored in localStorage per user UID
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import {
    getAuth,
    onAuthStateChanged,
    signOut
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';

// ─── Firebase Config ──────────────────────────────────────────
const firebaseConfig = {
    apiKey: "AIzaSyAE_4_yZczBXqlzvyn7Y4lxjbpo5O6vANk",
    authDomain: "food-drive-tracker.firebaseapp.com",
    projectId: "food-drive-tracker",
    storageBucket: "food-drive-tracker.firebasestorage.app",
    messagingSenderId: "12036301543",
    appId: "1:12036301543:web:34895fa6ce93f0167f7842"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// ─── Auth Guard ───────────────────────────────────────────────
// Redirect to auth page if not signed in
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = 'auth.html';
    } else {
        currentUser = user;
        init(user);
    }
});

// ─── Constants ────────────────────────────────────────────────
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ─── State ────────────────────────────────────────────────────
let habits = [];
let selectedEmoji = '😊';
let deleteTargetId = null;
let currentUser = null;

// ─── Per-user storage key ─────────────────────────────────────
function storageKey() {
    return `habitflow_${currentUser.uid}`;
}

// ─── Utility ──────────────────────────────────────────────────
function getTodayStr() {
    return new Date().toISOString().slice(0, 10);
}

function getDateStr(daysAgo = 0) {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toISOString().slice(0, 10);
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function saveData() {
    localStorage.setItem(storageKey(), JSON.stringify(habits));
}

function loadData() {
    const raw = localStorage.getItem(storageKey());
    habits = raw ? JSON.parse(raw) : [];
}

// ─── Streak Calculation ───────────────────────────────────────
function calculateStreak(habit) {
    let streak = 0;
    const date = new Date();
    const todayStr = getTodayStr();
    const completedToday = habit.completions.includes(todayStr);
    if (!completedToday) date.setDate(date.getDate() - 1);
    while (true) {
        const ds = date.toISOString().slice(0, 10);
        if (habit.completions.includes(ds)) {
            streak++;
            date.setDate(date.getDate() - 1);
        } else break;
    }
    return streak;
}

// ─── Week Completions (last 7 days) ───────────────────────────
function getWeekCompletions(habit) {
    return Array.from({ length: 7 }, (_, i) => {
        const ds = getDateStr(6 - i);
        return habit.completions.includes(ds);
    });
}

// ─── Render ───────────────────────────────────────────────────
function render() {
    const grid = document.getElementById('habitsGrid');
    const emptyState = document.getElementById('emptyState');
    const weeklySection = document.getElementById('weeklySection');
    const today = getTodayStr();

    grid.innerHTML = '';

    if (habits.length === 0) {
        emptyState.classList.add('visible');
        weeklySection.style.display = 'none';
    } else {
        emptyState.classList.remove('visible');
        weeklySection.style.display = 'block';
    }

    habits.forEach(habit => {
        const isCompleted = habit.completions.includes(today);
        const streak = calculateStreak(habit);
        const weekDone = getWeekCompletions(habit);
        const streakHot = streak >= 7;

        const weekDotsHTML = weekDone.map((done, i) => {
            const isToday = i === 6;
            return `
        <div class="week-dot-wrap">
          <div class="week-dot${done ? ' filled' : ''}${isToday ? ' today' : ''}"></div>
        </div>`;
        }).join('');

        const card = document.createElement('div');
        card.className = `habit-card${isCompleted ? ' completed' : ''}`;
        card.id = `card-${habit.id}`;
        card.innerHTML = `
      <div class="card-header">
        <div class="habit-identity">
          <div class="habit-emoji">${habit.emoji}</div>
          <div>
            <div class="habit-name">${escapeHTML(habit.name)}</div>
            <div class="habit-sub">Added ${formatDate(habit.createdAt)}</div>
          </div>
        </div>
        <div class="streak-badge${streakHot ? ' hot' : ''}">
          ${streak > 0 ? '🔥' : '✨'} ${streak}d
        </div>
      </div>
      <div class="week-dots-row">${weekDotsHTML}</div>
      <div class="card-footer">
        <button class="check-btn" id="check-${habit.id}" onclick="toggleDone('${habit.id}')">
          <span class="check-icon">${isCompleted ? '✓' : ''}</span>
          <span>${isCompleted ? 'Completed!' : 'Mark Done'}</span>
        </button>
        <button class="delete-btn" onclick="openDeleteModal('${habit.id}')" title="Delete habit">🗑</button>
      </div>`;
        grid.appendChild(card);
    });

    updateStats();
    updateWeeklyChart();
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
}

function formatDate(isoStr) {
    return new Date(isoStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ─── Stats ────────────────────────────────────────────────────
function updateStats() {
    const today = getTodayStr();
    const total = habits.length;
    const completed = habits.filter(h => h.completions.includes(today)).length;
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
    document.getElementById('completedCount').textContent = completed;
    document.getElementById('totalCount').textContent = total;
    document.getElementById('progressPct').textContent = pct + '%';
    document.getElementById('progressBarFill').style.width = pct + '%';
}

// ─── Weekly Chart ─────────────────────────────────────────────
function updateWeeklyChart() {
    const weeklyGrid = document.getElementById('weeklyGrid');
    weeklyGrid.innerHTML = '';
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const ds = d.toISOString().slice(0, 10);
        const dayName = DAYS[d.getDay()];
        const dayNum = d.getDate();
        const isToday = i === 0;
        const total = habits.length;
        const done = habits.filter(h => h.completions.includes(ds)).length;
        const pct = total === 0 ? 0 : (done / total) * 100;
        const col = document.createElement('div');
        col.className = `weekly-day-col${isToday ? ' today' : ''}`;
        col.innerHTML = `
      <div class="weekly-day-name">${dayName}</div>
      <div class="weekly-day-bar-wrap">
        <div class="weekly-day-bar" style="height:${pct}%"></div>
      </div>
      <div class="weekly-day-num">${dayNum}</div>`;
        weeklyGrid.appendChild(col);
    }
}

// ─── Add Habit ────────────────────────────────────────────────
function addHabit(name, emoji) {
    habits.unshift({
        id: generateId(),
        name: name.trim(),
        emoji,
        completions: [],
        createdAt: new Date().toISOString(),
    });
    saveData();
    render();
}

// ─── Toggle Done ──────────────────────────────────────────────
window.toggleDone = function (id) {
    const today = getTodayStr();
    const habit = habits.find(h => h.id === id);
    if (!habit) return;
    const idx = habit.completions.indexOf(today);
    if (idx === -1) {
        habit.completions.push(today);
        const card = document.getElementById(`card-${id}`);
        if (card) {
            card.style.transform = 'scale(1.02)';
            setTimeout(() => { card.style.transform = ''; }, 200);
        }
    } else {
        habit.completions.splice(idx, 1);
    }
    saveData();
    render();
};

// ─── Delete ───────────────────────────────────────────────────
window.openDeleteModal = function (id) {
    deleteTargetId = id;
    const habit = habits.find(h => h.id === id);
    if (!habit) return;
    document.getElementById('modalHabitName').textContent = `"${habit.emoji} ${habit.name}"`;
    document.getElementById('modalOverlay').classList.add('open');
};

function closeDeleteModal() {
    deleteTargetId = null;
    document.getElementById('modalOverlay').classList.remove('open');
}

function confirmDelete() {
    if (!deleteTargetId) return;
    habits = habits.filter(h => h.id !== deleteTargetId);
    saveData();
    render();
    closeDeleteModal();
}

// ─── Emoji Picker ─────────────────────────────────────────────
function setupEmojiPicker() {
    const btn = document.getElementById('emojiBtn');
    const dropdown = document.getElementById('emojiDropdown');
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('open');
    });
    dropdown.querySelectorAll('.emoji-opt').forEach(opt => {
        opt.addEventListener('click', () => {
            selectedEmoji = opt.dataset.emoji;
            btn.textContent = selectedEmoji;
            dropdown.classList.remove('open');
        });
    });
    document.addEventListener('click', () => dropdown.classList.remove('open'));
}

// ─── Header Date ──────────────────────────────────────────────
function updateHeaderDate() {
    const el = document.getElementById('headerDate');
    el.textContent = new Date().toLocaleDateString('en-US', {
        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    });
}

// ─── User Menu ────────────────────────────────────────────────
function setupUserMenu(user) {
    const avatar = document.getElementById('userAvatar');
    const signoutBtn = document.getElementById('signoutBtn');

    // Show initials or photo
    if (user.photoURL) {
        avatar.style.backgroundImage = `url(${user.photoURL})`;
        avatar.style.backgroundSize = 'cover';
        avatar.style.backgroundPosition = 'center';
    } else {
        const name = user.displayName || user.email || '?';
        avatar.textContent = name.charAt(0).toUpperCase();
        avatar.title = user.displayName || user.email;
    }

    signoutBtn.addEventListener('click', async () => {
        await signOut(auth);
        window.location.href = 'auth.html';
    });
}

// ─── Form Submit ──────────────────────────────────────────────
function setupForm() {
    const form = document.getElementById('addHabitForm');
    const input = document.getElementById('habitInput');
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) {
            input.focus();
            input.style.borderColor = 'var(--danger)';
            setTimeout(() => { input.style.borderColor = ''; }, 1200);
            return;
        }
        addHabit(name, selectedEmoji);
        input.value = '';
        input.focus();
    });
}

// ─── Modal ────────────────────────────────────────────────────
function setupModal() {
    document.getElementById('modalCancel').addEventListener('click', closeDeleteModal);
    document.getElementById('modalConfirm').addEventListener('click', confirmDelete);
    document.getElementById('modalOverlay').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeDeleteModal();
    });
}

// ─── Init ─────────────────────────────────────────────────────
function init(user) {
    loadData();
    updateHeaderDate();
    setupForm();
    setupEmojiPicker();
    setupModal();
    setupUserMenu(user);

    // Seed sample habits only on first-ever login for this user
    if (habits.length === 0) {
        const samples = [
            { name: 'Morning Workout', emoji: '🏃' },
            { name: 'Read 20 Pages', emoji: '📚' },
            { name: 'Drink 8 Glasses of Water', emoji: '💧' },
        ];
        samples.forEach(s => {
            habits.push({ id: generateId(), name: s.name, emoji: s.emoji, completions: [], createdAt: new Date().toISOString() });
        });
        saveData();
    }

    render();
}
