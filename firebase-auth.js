// firebase-auth.js — HabitFlow Firebase Authentication
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import {
    getAuth,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    sendPasswordResetEmail,
    onAuthStateChanged,
    updateProfile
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
const googleProvider = new GoogleAuthProvider();

// ─── Auth State Guard ─────────────────────────────────────────
// If already logged in, redirect to main app
onAuthStateChanged(auth, (user) => {
    if (user) {
        window.location.href = 'index.html';
    }
});

// ─── Tab Switcher ─────────────────────────────────────────────
window.switchTab = function (tab) {
    const signinForm = document.getElementById('signinForm');
    const signupForm = document.getElementById('signupForm');
    const tabSignIn = document.getElementById('tabSignIn');
    const tabSignUp = document.getElementById('tabSignUp');

    hideError();

    if (tab === 'signin') {
        signinForm.style.display = 'flex';
        signupForm.style.display = 'none';
        tabSignIn.classList.add('active');
        tabSignUp.classList.remove('active');
    } else {
        signinForm.style.display = 'none';
        signupForm.style.display = 'flex';
        tabSignIn.classList.remove('active');
        tabSignUp.classList.add('active');
    }
};

// ─── Error Banner ─────────────────────────────────────────────
function showError(msg) {
    const banner = document.getElementById('errorBanner');
    banner.textContent = msg;
    banner.style.display = 'block';
}

function hideError() {
    const banner = document.getElementById('errorBanner');
    banner.style.display = 'none';
}

function setLoading(btnId, loading) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.disabled = loading;
    btn.querySelector('.btn-text').style.display = loading ? 'none' : 'inline';
    btn.querySelector('.btn-spinner').style.display = loading ? 'inline' : 'none';
}

function friendlyError(code) {
    const map = {
        'auth/invalid-email': 'Please enter a valid email address.',
        'auth/user-not-found': 'No account found with this email.',
        'auth/wrong-password': 'Incorrect password. Please try again.',
        'auth/invalid-credential': 'Incorrect email or password.',
        'auth/email-already-in-use': 'An account with this email already exists.',
        'auth/weak-password': 'Password must be at least 6 characters.',
        'auth/popup-closed-by-user': 'Sign-in popup was closed. Please try again.',
        'auth/network-request-failed': 'Network error. Check your connection.',
        'auth/too-many-requests': 'Too many attempts. Please try again later.',
    };
    return map[code] || 'Something went wrong. Please try again.';
}

// ─── Sign In ──────────────────────────────────────────────────
window.handleSignIn = async function (e) {
    e.preventDefault();
    hideError();
    const email = document.getElementById('siEmail').value.trim();
    const password = document.getElementById('siPassword').value;

    setLoading('signinBtn', true);
    try {
        await signInWithEmailAndPassword(auth, email, password);
        // onAuthStateChanged will redirect
    } catch (err) {
        showError(friendlyError(err.code));
        setLoading('signinBtn', false);
    }
};

// ─── Sign Up ──────────────────────────────────────────────────
window.handleSignUp = async function (e) {
    e.preventDefault();
    hideError();
    const name = document.getElementById('suName').value.trim();
    const email = document.getElementById('suEmail').value.trim();
    const password = document.getElementById('suPassword').value;

    setLoading('signupBtn', true);
    try {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(cred.user, { displayName: name });
        // onAuthStateChanged will redirect
    } catch (err) {
        showError(friendlyError(err.code));
        setLoading('signupBtn', false);
    }
};

// ─── Google Sign In ───────────────────────────────────────────
window.handleGoogleSignIn = async function () {
    hideError();
    document.getElementById('googleBtn').disabled = true;
    try {
        await signInWithPopup(auth, googleProvider);
        // onAuthStateChanged will redirect
    } catch (err) {
        showError(friendlyError(err.code));
        document.getElementById('googleBtn').disabled = false;
    }
};

// ─── Forgot Password ──────────────────────────────────────────
window.handleForgotPassword = async function () {
    const email = document.getElementById('siEmail').value.trim();
    if (!email) {
        showError('Please enter your email address first.');
        return;
    }
    try {
        await sendPasswordResetEmail(auth, email);
        showError('✅ Password reset email sent! Check your inbox.');
        document.getElementById('errorBanner').style.background = 'rgba(0, 229, 160, 0.1)';
        document.getElementById('errorBanner').style.borderColor = 'rgba(0, 229, 160, 0.3)';
        document.getElementById('errorBanner').style.color = '#00e5a0';
    } catch (err) {
        showError(friendlyError(err.code));
    }
};
