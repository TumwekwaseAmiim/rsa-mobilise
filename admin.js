/*
=========================================================
RSA MOBILISE — ADMIN MODULE
Authentication · Announcements · Visitor statistics
Community comment moderation
=========================================================
*/

import { firebaseConfig } from './firebase-config.js';

const $ = id => document.getElementById(id);
const status = $('status');
const login = $('login');
const dashboard = $('dashboard');
const loginForm = $('loginForm');
const announcementForm = $('announcementForm');
const emailInput = $('email');
const passwordInput = $('password');
const announcementInput = $('announcement');
const loginBtn = $('loginBtn');
const saveBtn = $('saveBtn');
const logoutBtn = $('logoutBtn');
const who = $('who');

function showStatus(message, type = 'info') {
  if (!status) return;
  status.textContent = message;
  status.className = `admin-status show ${type}`;
}
function clearStatus() {
  if (!status) return;
  status.textContent = '';
  status.className = 'admin-status';
}
function showLogin() {
  login.style.display = 'block';
  dashboard.style.display = 'none';
}
function showDashboard(user) {
  login.style.display = 'none';
  dashboard.style.display = 'block';
  who.textContent = `Signed in as ${user.email || 'Administrator'}`;
}
function isFirebaseConfigured() {
  return !!firebaseConfig &&
    ['apiKey', 'authDomain', 'projectId', 'appId'].every(key =>
      typeof firebaseConfig[key] === 'string' &&
      firebaseConfig[key].trim() &&
      !firebaseConfig[key].includes('YOUR_') &&
      !firebaseConfig[key].includes('PASTE_')
    );
}

if (!isFirebaseConfigured()) {
  showLogin();
  showStatus('Firebase configuration is incomplete. Check firebase-config.js.', 'error');
  throw new Error('Firebase configuration is missing.');
}

let app, auth, db;
let signInWithEmailAndPassword, onAuthStateChanged, signOut;
let doc, getDoc, setDoc, serverTimestamp;
let collection, getDocs, query, where, orderBy, limit;
let updateDoc, deleteDoc;

try {
  const [firebaseApp, firebaseAuth, fs] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js'),
    import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js')
  ]);

  app = firebaseApp.getApps().length
    ? firebaseApp.getApps()[0]
    : firebaseApp.initializeApp(firebaseConfig);
  auth = firebaseAuth.getAuth(app);
  db = fs.getFirestore(app);

  ({ signInWithEmailAndPassword, onAuthStateChanged, signOut } = firebaseAuth);
  ({ doc, getDoc, setDoc, serverTimestamp, collection, getDocs,
     query, where, orderBy, limit, updateDoc, deleteDoc } = fs);
} catch (error) {
  console.error('Firebase initialisation error:', error);
  showStatus('Unable to connect to Firebase. Check your configuration and internet connection.', 'error');
  throw error;
}

async function verifyAdministrator(user) {
  try {
    const token = await user.getIdTokenResult(true);
    return token.claims.admin === true;
  } catch (error) {
    console.error('Admin verification failed:', error);
    return false;
  }
}

async function loadAnnouncement() {
  try {
    const snap = await getDoc(doc(db, 'site', 'public'));
    announcementInput.value = snap.exists() ? (snap.data().announcement || '') : '';
  } catch (error) {
    console.error('Announcement loading error:', error);
    showStatus('Admin access is confirmed, but the announcement could not be loaded.', 'error');
  }
}

/* VISITOR STATISTICS */
async function loadVisitorStats() {
  const totalEl = $('totalVisits');
  const uniqueEl = $('uniqueVisitors');
  const todayEl = $('todayVisits');
  if (!totalEl || !uniqueEl || !todayEl) return;

  totalEl.textContent = uniqueEl.textContent = todayEl.textContent = '…';

  try {
    const snap = await getDocs(collection(db, 'visits'));
    const unique = new Set();
    let todayCount = 0;
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Kampala', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date());

    snap.forEach(item => {
      const data = item.data();
      if (data.visitorId) unique.add(data.visitorId);
      if (data.day === today) todayCount++;
    });

    totalEl.textContent = snap.size.toLocaleString();
    uniqueEl.textContent = unique.size.toLocaleString();
    todayEl.textContent = todayCount.toLocaleString();
  } catch (error) {
    console.error('Visitor statistics error:', error);
    totalEl.textContent = uniqueEl.textContent = todayEl.textContent = '—';
    showStatus('Could not load visitor statistics. Check Firestore rules.', 'error');
  }
}

const excludeCheckbox = $('excludeMyVisits');
if (excludeCheckbox) {
  excludeCheckbox.checked = localStorage.getItem('rsa_exclude_this_browser') !== 'false';
  excludeCheckbox.addEventListener('change', () => {
    localStorage.setItem('rsa_exclude_this_browser', excludeCheckbox.checked ? 'true' : 'false');
    showStatus(
      excludeCheckbox.checked
        ? 'This browser will be excluded from future visitor counts.'
        : 'This browser may now be included in future visitor counts.',
      'success'
    );
  });
}
$('refreshStatsBtn')?.addEventListener('click', loadVisitorStats);

/* COMMENT MODERATION */
async function loadAdminComments() {
  const list = $('adminComments');
  const summary = $('commentSummary');
  if (!list || !summary) return;

  list.replaceChildren();
  summary.textContent = 'Loading comments…';

  try {
    const q = query(collection(db, 'comments'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    const pending = [];
    let approved = 0;
    let rejected = 0;

    snap.forEach(docSnap => {
      const data = docSnap.data();
      if (data.status === 'pending') pending.push({ id: docSnap.id, ...data });
      else if (data.status === 'approved') approved++;
      else if (data.status === 'rejected') rejected++;
    });

    summary.textContent =
      `${pending.length} pending · ${approved} approved · ${rejected} rejected (latest 100 submissions)`;

    if (!pending.length) {
      const empty = document.createElement('p');
      empty.className = 'admin-note';
      empty.textContent = 'There are no comments awaiting approval.';
      list.append(empty);
      return;
    }

    pending.forEach(comment => {
      const card = document.createElement('article');
      card.className = 'admin-comment';

      const head = document.createElement('div');
      head.className = 'admin-comment-head';
      const name = document.createElement('strong');
      name.textContent = comment.name || 'Unnamed visitor';
      const date = document.createElement('small');
      date.textContent = comment.createdAt?.toDate
        ? comment.createdAt.toDate().toLocaleString('en-UG')
        : 'Recently submitted';
      head.append(name, date);

      const message = document.createElement('p');
      message.textContent = comment.message || '';

      const actions = document.createElement('div');
      actions.className = 'admin-comment-actions';

      const approve = document.createElement('button');
      approve.className = 'btn primary';
      approve.type = 'button';
      approve.textContent = 'Approve';
      approve.addEventListener('click', () => moderateComment(comment.id, 'approved', approve));

      const reject = document.createElement('button');
      reject.className = 'btn reject';
      reject.type = 'button';
      reject.textContent = 'Reject';
      reject.addEventListener('click', () => moderateComment(comment.id, 'rejected', reject));

      const remove = document.createElement('button');
      remove.className = 'btn outline';
      remove.type = 'button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', () => removeComment(comment.id, remove));

      actions.append(approve, reject, remove);
      card.append(head, message, actions);
      list.append(card);
    });
  } catch (error) {
    console.error('Comment moderation load failed:', error);
    summary.textContent = 'Unable to load comments. Check Firestore rules.';
  }
}

async function moderateComment(id, newStatus, button) {
  button.disabled = true;
  try {
    const user = auth.currentUser;
    if (!user || !(await verifyAdministrator(user))) throw new Error('Administrator verification failed.');
    await updateDoc(doc(db, 'comments', id), {
      status: newStatus,
      moderatedAt: serverTimestamp(),
      moderatedBy: user.uid
    });
    showStatus(`Comment ${newStatus}.`, 'success');
    await loadAdminComments();
  } catch (error) {
    console.error('Comment moderation failed:', error);
    showStatus('Could not update this comment. Check administrator permissions and Firestore rules.', 'error');
    button.disabled = false;
  }
}

async function removeComment(id, button) {
  if (!confirm('Permanently delete this comment?')) return;
  button.disabled = true;
  try {
    const user = auth.currentUser;
    if (!user || !(await verifyAdministrator(user))) throw new Error('Administrator verification failed.');
    await deleteDoc(doc(db, 'comments', id));
    showStatus('Comment deleted.', 'success');
    await loadAdminComments();
  } catch (error) {
    console.error('Comment deletion failed:', error);
    showStatus('Could not delete this comment. Check administrator permissions.', 'error');
    button.disabled = false;
  }
}
$('refreshCommentsBtn')?.addEventListener('click', loadAdminComments);

/* SIGN IN */
loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  clearStatus();
  loginBtn.disabled = true;
  loginBtn.textContent = 'Signing in…';

  try {
    await signInWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
    showStatus('Sign-in successful. Verifying administrator access…', 'info');
  } catch (error) {
    console.error('Login error:', error);
    let message = 'Sign-in failed. Check your email and password.';
    if (error.code === 'auth/too-many-requests') message = 'Too many unsuccessful attempts. Try again later.';
    if (error.code === 'auth/network-request-failed') message = 'Network error. Check your internet connection.';
    if (error.code === 'auth/invalid-email') message = 'Enter a valid email address.';
    showStatus(message, 'error');
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Sign in securely';
  }
});

/* AUTH STATE */
onAuthStateChanged(auth, async user => {
  clearStatus();
  if (!user) {
    showLogin();
    who.textContent = '';
    return;
  }

  showStatus('Verifying administrator permissions…', 'info');
  const authorised = await verifyAdministrator(user);
  if (!authorised) {
    showLogin();
    showStatus('Access denied. This account does not have admin: true permission.', 'error');
    try { await signOut(auth); } catch (error) { console.error(error); }
    return;
  }

  // Automatically exclude the signed-in admin's browser from future visit counts.
  localStorage.setItem('rsa_exclude_this_browser', 'true');
  if (excludeCheckbox) excludeCheckbox.checked = true;

  showDashboard(user);
  showStatus('Administrator access confirmed.', 'success');
  await Promise.allSettled([loadAnnouncement(), loadVisitorStats(), loadAdminComments()]);
});

/* PUBLISH ANNOUNCEMENT */
announcementForm.addEventListener('submit', async event => {
  event.preventDefault();
  clearStatus();
  const user = auth.currentUser;
  if (!user || !(await verifyAdministrator(user))) {
    showLogin();
    showStatus('Your administrator session is invalid. Please sign in again.', 'error');
    return;
  }

  const announcement = announcementInput.value.trim();
  if (announcement.length > 1000) {
    showStatus('Maximum announcement length is 1,000 characters.', 'error');
    return;
  }

  saveBtn.disabled = true;
  saveBtn.textContent = 'Publishing…';
  try {
    await setDoc(doc(db, 'site', 'public'), {
      announcement,
      updatedAt: serverTimestamp(),
      updatedBy: user.uid
    }, { merge: true });
    showStatus('Announcement published successfully.', 'success');
  } catch (error) {
    console.error('Announcement publishing error:', error);
    showStatus('Could not publish. Check Firestore permissions and your connection.', 'error');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = 'Publish announcement';
  }
});

/* SIGN OUT */
logoutBtn.addEventListener('click', async () => {
  logoutBtn.disabled = true;
  try {
    await signOut(auth);
    announcementInput.value = '';
    showLogin();
    showStatus('You have successfully signed out.', 'success');
  } catch (error) {
    console.error('Sign-out error:', error);
    showStatus('Unable to sign out. Please try again.', 'error');
  } finally {
    logoutBtn.disabled = false;
  }
});

showLogin();
console.log('RSA Mobilise administration module initialised.');
