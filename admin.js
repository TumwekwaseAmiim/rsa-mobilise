
/*
=========================================================
RSA MOBILISE — ADMIN MODULE
Authentication
Announcements
Visitor statistics
Community comment moderation
Pending · Published · Rejected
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


/* =====================================================
   STATUS AND DASHBOARD
===================================================== */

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
    if (login) login.style.display = 'block';
    if (dashboard) dashboard.style.display = 'none';
}

function showDashboard(user) {
    if (login) login.style.display = 'none';
    if (dashboard) dashboard.style.display = 'block';

    if (who) {
        who.textContent = `Signed in as ${user.email || 'Administrator'}`;
    }
}


/* =====================================================
   FIREBASE CONFIGURATION
===================================================== */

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
    showStatus(
        'Firebase configuration is incomplete. Check firebase-config.js.',
        'error'
    );
    throw new Error('Firebase configuration is missing.');
}

let app;
let auth;
let db;

let signInWithEmailAndPassword;
let onAuthStateChanged;
let signOut;

let doc;
let getDoc;
let setDoc;
let serverTimestamp;

let collection;
let getDocs;
let query;
let orderBy;
let limit;

let updateDoc;
let deleteDoc;


/* =====================================================
   INITIALISE FIREBASE
===================================================== */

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

    ({
        signInWithEmailAndPassword,
        onAuthStateChanged,
        signOut
    } = firebaseAuth);

    ({
        doc,
        getDoc,
        setDoc,
        serverTimestamp,
        collection,
        getDocs,
        query,
        orderBy,
        limit,
        updateDoc,
        deleteDoc
    } = fs);

} catch (error) {
    console.error('Firebase initialisation error:', error);

    showStatus(
        'Unable to connect to Firebase. Check your configuration and internet connection.',
        'error'
    );

    throw error;
}


/* =====================================================
   ADMINISTRATOR VERIFICATION
===================================================== */

async function verifyAdministrator(user) {
    try {
        const token = await user.getIdTokenResult(true);
        return token.claims.admin === true;

    } catch (error) {
        console.error('Admin verification failed:', error);
        return false;
    }
}


/* =====================================================
   ANNOUNCEMENTS
===================================================== */

async function loadAnnouncement() {
    try {
        const snap = await getDoc(doc(db, 'site', 'public'));

        if (announcementInput) {
            announcementInput.value = snap.exists()
                ? (snap.data().announcement || '')
                : '';
        }

    } catch (error) {
        console.error('Announcement loading error:', error);

        showStatus(
            'Admin access is confirmed, but the announcement could not be loaded.',
            'error'
        );
    }
}


/* =====================================================
   VISITOR STATISTICS
===================================================== */

async function loadVisitorStats() {
    const totalEl = $('totalVisits');
    const uniqueEl = $('uniqueVisitors');
    const todayEl = $('todayVisits');

    if (!totalEl || !uniqueEl || !todayEl) return;

    totalEl.textContent = '…';
    uniqueEl.textContent = '…';
    todayEl.textContent = '…';

    try {
        const snap = await getDocs(collection(db, 'visits'));

        const unique = new Set();
        let todayCount = 0;

        const today = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Africa/Kampala',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(new Date());

        snap.forEach(item => {
            const data = item.data();

            if (data.visitorId) {
                unique.add(data.visitorId);
            }

            if (data.day === today) {
                todayCount++;
            }
        });

        totalEl.textContent = snap.size.toLocaleString();
        uniqueEl.textContent = unique.size.toLocaleString();
        todayEl.textContent = todayCount.toLocaleString();

    } catch (error) {
        console.error('Visitor statistics error:', error);

        totalEl.textContent = '—';
        uniqueEl.textContent = '—';
        todayEl.textContent = '—';

        showStatus(
            'Could not load visitor statistics. Check Firestore rules.',
            'error'
        );
    }
}


/* EXCLUDE ADMIN BROWSER FROM VISIT COUNTS */

const excludeCheckbox = $('excludeMyVisits');

if (excludeCheckbox) {
    excludeCheckbox.checked =
        localStorage.getItem('rsa_exclude_this_browser') !== 'false';

    excludeCheckbox.addEventListener('change', () => {
        localStorage.setItem(
            'rsa_exclude_this_browser',
            excludeCheckbox.checked ? 'true' : 'false'
        );

        showStatus(
            excludeCheckbox.checked
                ? 'This browser will be excluded from future visit counts.'
                : 'This browser may now be included in future visit counts.',
            'success'
        );
    });
}

$('refreshStatsBtn')?.addEventListener('click', loadVisitorStats);


/* =====================================================
   COMMENT MODERATION
   PENDING · APPROVED · REJECTED
===================================================== */

function createCommentButton(label, className, callback) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = className;
    button.textContent = label;

    button.addEventListener('click', () => callback(button));

    return button;
}


function createCommentCard(comment) {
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

    const statusLabel = document.createElement('small');
    statusLabel.className = 'comment-status-label';
    statusLabel.textContent = `Status: ${comment.status}`;

    const actions = document.createElement('div');
    actions.className = 'admin-comment-actions';

    if (comment.status === 'pending') {
        const approve = createCommentButton(
            'Approve',
            'btn primary',
            button => moderateComment(comment.id, 'approved', button)
        );

        const reject = createCommentButton(
            'Reject',
            'btn reject',
            button => moderateComment(comment.id, 'rejected', button)
        );

        actions.append(approve, reject);
    }

    if (comment.status === 'approved') {
        const published = document.createElement('small');
        published.textContent = 'Visible on public website';
        published.className = 'published-label';
        actions.append(published);
    }

    const remove = createCommentButton(
        'Delete',
        'btn outline',
        button => removeComment(comment.id, button)
    );

    actions.append(remove);

    card.append(head, message, statusLabel, actions);

    return card;
}


async function loadAdminComments() {
    const list = $('adminComments');
    const summary = $('commentSummary');

    if (!list || !summary) return;

    list.replaceChildren();
    summary.textContent = 'Loading comments…';

    try {
        const q = query(
            collection(db, 'comments'),
            orderBy('createdAt', 'desc'),
            limit(100)
        );

        const snap = await getDocs(q);

        const pending = [];
        const approved = [];
        const rejected = [];

        snap.forEach(docSnap => {
            const comment = {
                id: docSnap.id,
                ...docSnap.data()
            };

            if (comment.status === 'pending') {
                pending.push(comment);
            } else if (comment.status === 'approved') {
                approved.push(comment);
            } else if (comment.status === 'rejected') {
                rejected.push(comment);
            }
        });

        summary.textContent =
            `${pending.length} pending · ${approved.length} published · ${rejected.length} rejected (latest 100 submissions)`;

        const sections = [
            {
                title: 'Pending comments',
                comments: pending,
                empty: 'There are no comments awaiting approval.'
            },
            {
                title: 'Published comments',
                comments: approved,
                empty: 'There are no published comments.'
            },
            {
                title: 'Rejected comments',
                comments: rejected,
                empty: 'There are no rejected comments.'
            }
        ];

        sections.forEach(section => {
            const heading = document.createElement('h3');
            heading.className = 'admin-comment-section-title';
            heading.textContent =
                `${section.title} (${section.comments.length})`;

            list.append(heading);

            if (!section.comments.length) {
                const empty = document.createElement('p');
                empty.className = 'admin-note';
                empty.textContent = section.empty;
                list.append(empty);
                return;
            }

            section.comments.forEach(comment => {
                list.append(createCommentCard(comment));
            });
        });

    } catch (error) {
        console.error('Comment moderation load failed:', error);

        summary.textContent =
            'Unable to load comments. Check Firestore rules and indexes.';

        showStatus(
            'Could not load community comments.',
            'error'
        );
    }
}


/* =====================================================
   APPROVE OR REJECT COMMENT
===================================================== */

async function moderateComment(id, newStatus, button) {
    button.disabled = true;

    try {
        const user = auth.currentUser;

        if (!user || !(await verifyAdministrator(user))) {
            throw new Error('Administrator verification failed.');
        }

        await updateDoc(doc(db, 'comments', id), {
            status: newStatus,
            moderatedAt: serverTimestamp(),
            moderatedBy: user.uid
        });

        showStatus(
            newStatus === 'approved'
                ? 'Comment approved and published successfully.'
                : 'Comment rejected successfully.',
            'success'
        );

        await loadAdminComments();

    } catch (error) {
        console.error('Comment moderation failed:', error);

        showStatus(
            'Could not update this comment. Check administrator permissions and Firestore rules.',
            'error'
        );

        button.disabled = false;
    }
}


/* =====================================================
   DELETE ANY COMMENT
   INCLUDING ALREADY PUBLISHED COMMENTS
===================================================== */

async function removeComment(id, button) {
    const confirmed = confirm(
        'Permanently delete this comment?\n\n' +
        'It will be removed from the database and will no longer appear on the public website.'
    );

    if (!confirmed) return;

    button.disabled = true;
    button.textContent = 'Deleting…';

    try {
        const user = auth.currentUser;

        if (!user || !(await verifyAdministrator(user))) {
            throw new Error('Administrator verification failed.');
        }

        await deleteDoc(doc(db, 'comments', id));

        showStatus(
            'Comment permanently deleted.',
            'success'
        );

        await loadAdminComments();

    } catch (error) {
        console.error('Comment deletion failed:', error);

        showStatus(
            'Could not delete this comment. Check administrator permissions and Firestore rules.',
            'error'
        );

        button.disabled = false;
        button.textContent = 'Delete';
    }
}


/* REFRESH COMMENTS */

$('refreshCommentsBtn')?.addEventListener(
    'click',
    loadAdminComments
);


/* =====================================================
   SIGN IN
===================================================== */

if (loginForm) {
    loginForm.addEventListener('submit', async event => {
        event.preventDefault();

        clearStatus();

        loginBtn.disabled = true;
        loginBtn.textContent = 'Signing in…';

        try {
            await signInWithEmailAndPassword(
                auth,
                emailInput.value.trim(),
                passwordInput.value
            );

            showStatus(
                'Sign-in successful. Verifying administrator access…',
                'info'
            );

        } catch (error) {
            console.error('Login error:', error);

            let message =
                'Sign-in failed. Check your email and password.';

            if (error.code === 'auth/too-many-requests') {
                message =
                    'Too many unsuccessful attempts. Try again later.';
            }

            if (error.code === 'auth/network-request-failed') {
                message =
                    'Network error. Check your internet connection.';
            }

            if (error.code === 'auth/invalid-email') {
                message = 'Enter a valid email address.';
            }

            showStatus(message, 'error');

        } finally {
            loginBtn.disabled = false;
            loginBtn.textContent = 'Sign in securely';
        }
    });
}


/* =====================================================
   AUTHENTICATION STATE
===================================================== */

onAuthStateChanged(auth, async user => {
    clearStatus();

    if (!user) {
        showLogin();

        if (who) who.textContent = '';

        return;
    }

    showStatus(
        'Verifying administrator permissions…',
        'info'
    );

    const authorised = await verifyAdministrator(user);

    if (!authorised) {
        showLogin();

        showStatus(
            'Access denied. This account does not have admin: true permission.',
            'error'
        );

        try {
            await signOut(auth);
        } catch (error) {
            console.error(error);
        }

        return;
    }

    localStorage.setItem(
        'rsa_exclude_this_browser',
        'true'
    );

    if (excludeCheckbox) {
        excludeCheckbox.checked = true;
    }

    showDashboard(user);

    showStatus(
        'Administrator access confirmed.',
        'success'
    );

    await Promise.allSettled([
        loadAnnouncement(),
        loadVisitorStats(),
        loadAdminComments()
    ]);
});


/* =====================================================
   PUBLISH ANNOUNCEMENT
===================================================== */

if (announcementForm) {
    announcementForm.addEventListener('submit', async event => {
        event.preventDefault();

        clearStatus();

        const user = auth.currentUser;

        if (!user || !(await verifyAdministrator(user))) {
            showLogin();

            showStatus(
                'Your administrator session is invalid. Please sign in again.',
                'error'
            );

            return;
        }

        const announcement = announcementInput.value.trim();

        if (announcement.length > 1000) {
            showStatus(
                'Maximum announcement length is 1,000 characters.',
                'error'
            );

            return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = 'Publishing…';

        try {
            await setDoc(
                doc(db, 'site', 'public'),
                {
                    announcement,
                    updatedAt: serverTimestamp(),
                    updatedBy: user.uid
                },
                { merge: true }
            );

            showStatus(
                'Announcement published successfully.',
                'success'
            );

        } catch (error) {
            console.error('Announcement publishing error:', error);

            showStatus(
                'Could not publish. Check Firestore permissions and your connection.',
                'error'
            );

        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Publish announcement';
        }
    });
}


/* =====================================================
   SIGN OUT
===================================================== */

if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        logoutBtn.disabled = true;

        try {
            await signOut(auth);

            if (announcementInput) {
                announcementInput.value = '';
            }

            showLogin();

            showStatus(
                'You have successfully signed out.',
                'success'
            );

        } catch (error) {
            console.error('Sign-out error:', error);

            showStatus(
                'Unable to sign out. Please try again.',
                'error'
            );

        } finally {
            logoutBtn.disabled = false;
        }
    });
}


/* =====================================================
   INITIALISE ADMIN MODULE
===================================================== */

showLogin();

console.log(
    'RSA Mobilise administration module initialised.'
);
