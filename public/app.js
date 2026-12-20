/*
=========================================================
RSA MOBILISE — PUBLIC WEBSITE APPLICATION
Countdown · Navigation · Firebase announcements
Visitor statistics · Community comments · PWA · Reveals
=========================================================
*/

const $ = id => document.getElementById(id);

/* AGM COUNTDOWN — live countdown to 30 DECEMBER 2026, 09:00 EAT */
const AGM_DATE = new Date('2026-12-30T09:00:00+03:00').getTime();
function kampalaDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Kampala', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(date);
  return Object.fromEntries(parts.filter(p => p.type !== 'literal').map(p => [p.type, Number(p.value)]));
}
function updateCountdown() {
  const now = new Date();
  const p = kampalaDateParts(now);
  const today = Date.UTC(p.year, p.month - 1, p.day);
  const eventDay = Date.UTC(2026, 11, 30);
  const calendarDaysLeft = Math.max(0, Math.round((eventDay - today) / 86400000));
  const status = $('countdownStatus');
  const ids = ['days', 'hours', 'minutes', 'seconds'];
  const remaining = Math.max(0, AGM_DATE - now.getTime());
  const values = now.getTime() >= AGM_DATE ? [0, 0, 0, 0] : [
    Math.floor(remaining / 86400000),
    Math.floor((remaining % 86400000) / 3600000),
    Math.floor((remaining % 3600000) / 60000),
    Math.floor((remaining % 60000) / 1000)
  ];

  ids.forEach((id, i) => {
    if ($(id)) $(id).textContent = String(values[i]).padStart(2, '0');
  });

  if (!status) return;
  status.classList.remove('now');
  if (now.getTime() >= AGM_DATE) {
    status.textContent = 'AGM IS NOW! The RSA AGM 2026 is officially underway.';
    status.classList.add('now');
  } else if (calendarDaysLeft === 0) {
    status.textContent = 'AGM TODAY! The meeting begins at 9:00 AM. Let us get ready!';
  } else if (calendarDaysLeft === 1) {
    status.textContent = 'TOMORROW IS THE DAY! Get ready for the RSA AGM 2026.';
  } else if (calendarDaysLeft >= 2 && calendarDaysLeft <= 5) {
    const daily = {
      5: 'Students and graduates, your participation matters. Come together and contribute to our community.',
      4: 'Every inspiration matters. Your ideas and experiences can inspire positive change.',
      3: 'Share ideas and experiences. Let us learn from one another.',
      2: 'Love of our area brings us together. Let us show it through participation and meaningful contributions.'
    };
    status.textContent = daily[calendarDaysLeft];
  } else {
    status.textContent = 'Students should arrive at Nyumbani Social Hall by 9:00 AM. The countdown updates every second.';
  }
}
updateCountdown();
setInterval(updateCountdown, 1000);

if ($('year')) $('year').textContent = new Date().getFullYear();

/* MOBILE NAVIGATION */
const menuToggle = $('menuToggle');
const nav = $('nav');

function closeMenu() {
  if (!nav || !menuToggle) return;
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Open navigation');
  menuToggle.textContent = '☰';
}
function openMenu() {
  if (!nav || !menuToggle) return;
  nav.classList.add('open');
  menuToggle.setAttribute('aria-expanded', 'true');
  menuToggle.setAttribute('aria-label', 'Close navigation');
  menuToggle.textContent = '×';
}
if (menuToggle && nav) {
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.addEventListener('click', () =>
    nav.classList.contains('open') ? closeMenu() : openMenu()
  );
  document.querySelectorAll('#nav a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('click', e => {
    if (nav.classList.contains('open') &&
        !nav.contains(e.target) && !menuToggle.contains(e.target)) closeMenu();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  window.addEventListener('resize', () => { if (innerWidth > 760) closeMenu(); });
}

/* FIREBASE FEATURES */
async function initialisePublicFirebase() {
  try {
    const { firebaseConfig } = await import('./firebase-config.js');
    if (!firebaseConfig?.apiKey || firebaseConfig.apiKey.includes('YOUR_')) return;

    const firebaseApp = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js');
    const firestore = await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js');

    const app = firebaseApp.getApps().length
      ? firebaseApp.getApps()[0]
      : firebaseApp.initializeApp(firebaseConfig);
    const db = firestore.getFirestore(app);

    await Promise.allSettled([
      loadPublicAnnouncement(db, firestore),
      recordVisit(db, firestore),
      loadApprovedComments(db, firestore),
      setupCommentForm(db, firestore)
    ]);
  } catch (error) {
    console.warn('RSA public Firebase features could not be initialised:', error);
    if ($('commentFeedback')) $('commentFeedback').textContent =
      'The comment service is temporarily unavailable. Please try again later.';
  }
}

async function loadPublicAnnouncement(db, fs) {
  try {
    const snap = await fs.getDoc(fs.doc(db, 'site', 'public'));
    if (!snap.exists()) return;
    const message = snap.data().announcement;
    if (!message || document.querySelector('.announcement')) return;
    const banner = document.createElement('div');
    banner.className = 'announcement';
    banner.setAttribute('role', 'status');
    banner.textContent = message;
    const eventStrip = document.querySelector('.event-strip');
    if (eventStrip) eventStrip.before(banner);
    else document.body.prepend(banner);
  } catch (error) {
    console.warn('RSA announcement could not be loaded:', error.message);
  }
}

/* PRIVACY-FRIENDLY VISIT COUNTING
   One count per browser per day. No IP address or personal details collected.
   Admin portal marks the current browser as excluded after administrator sign-in.
*/
function getVisitorId() {
  let id = localStorage.getItem('rsa_visitor_id');
  if (!id) {
    id = (crypto.randomUUID ? crypto.randomUUID() :
      'v-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2));
    localStorage.setItem('rsa_visitor_id', id);
  }
  return id;
}
async function recordVisit(db, fs) {
  try {
    if (localStorage.getItem('rsa_exclude_this_browser') === 'true') return;
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Africa/Kampala', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date());
    const visitorId = getVisitorId();
    const visitKey = `${visitorId}_${today}`;
    const lastVisit = localStorage.getItem('rsa_last_visit_day');
    if (lastVisit === today) return;

    await fs.setDoc(fs.doc(db, 'visits', visitKey), {
      visitorId,
      day: today,
      page: 'home',
      createdAt: fs.serverTimestamp()
    });
    localStorage.setItem('rsa_last_visit_day', today);
  } catch (error) {
    // Permission-denied can occur if the visit already exists for that day.
    if (error.code !== 'permission-denied') {
      console.warn('RSA visit could not be recorded:', error.message);
    }
  }
}

/* COMMUNITY COMMENTS — REAL-TIME PUBLIC DISPLAY
   Only approved comments are readable by the public. onSnapshot keeps
   the feed live, so an admin approval appears without a page refresh.
*/
let stopApprovedCommentsListener = null;

function renderApprovedComments(container, snapshot) {
  container.replaceChildren();

  if (snapshot.empty) {
    const empty = document.createElement('p');
    empty.className = 'comment-empty';
    empty.textContent = 'No comments have been published yet. Be the first to contribute.';
    container.append(empty);
    return;
  }

  const comments = snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));

  // Sort newest first without requiring a composite Firestore index.
  comments.sort((a, b) => {
    const aTime = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const bTime = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return bTime - aTime;
  });

  comments.forEach(data => {
    const card = document.createElement('article');
    card.className = 'public-comment';

    const name = document.createElement('strong');
    name.textContent = data.name || 'RSA Community Member';

    const message = document.createElement('p');
    message.textContent = data.message || '';

    const date = document.createElement('small');
    date.textContent = data.createdAt?.toDate
      ? data.createdAt.toDate().toLocaleDateString('en-UG', {
          day: 'numeric', month: 'short', year: 'numeric'
        })
      : 'Recently published';

    card.append(name, message, date);
    container.append(card);
  });
}

function loadApprovedComments(db, fs) {
  const container = $('publicComments');
  if (!container) return;

  // Avoid duplicate listeners if initialisation is ever repeated.
  if (stopApprovedCommentsListener) {
    stopApprovedCommentsListener();
    stopApprovedCommentsListener = null;
  }

  const approvedQuery = fs.query(
    fs.collection(db, 'comments'),
    fs.where('status', '==', 'approved'),
    fs.limit(100)
  );

  stopApprovedCommentsListener = fs.onSnapshot(
    approvedQuery,
    snapshot => renderApprovedComments(container, snapshot),
    error => {
      console.warn('Approved RSA comments could not be loaded:', error);
      container.replaceChildren();
      const message = document.createElement('p');
      message.className = 'comment-empty';
      message.textContent = 'Comments are temporarily unavailable.';
      container.append(message);
    }
  );
}

async function setupCommentForm(db, fs) {
  const form = $('commentForm');
  if (!form) return;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const name = $('commentName').value.trim();
    const message = $('commentMessage').value.trim();
    const feedback = $('commentFeedback');
    const button = $('commentSubmit');

    if (name.length < 2 || message.length < 3) {
      feedback.textContent = 'Please enter your name and a meaningful comment.';
      return;
    }
    if (name.length > 60 || message.length > 1000) {
      feedback.textContent = 'Your name or comment exceeds the allowed length.';
      return;
    }

    button.disabled = true;
    button.textContent = 'Submitting…';
    feedback.textContent = 'Submitting your comment for review…';

    try {
      await fs.addDoc(fs.collection(db, 'comments'), {
        name,
        message,
        status: 'pending',
        createdAt: fs.serverTimestamp()
      });
      form.reset();
      feedback.textContent = 'Thank you! Your comment has been submitted and will appear after administrator approval.';
    } catch (error) {
      console.error('RSA comment submission failed:', error);
      feedback.textContent = 'Your comment could not be submitted. Please try again later.';
    } finally {
      button.disabled = false;
      button.textContent = 'Submit comment';
    }
  });
}

initialisePublicFirebase();


/* PWA SERVICE WORKER — AUTOMATIC UPDATES */
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  let refreshing = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(
        './service-worker.js',
        { scope: './', updateViaCache: 'none' }
      );

      console.log('RSA service worker registered:', registration.scope);

      await registration.update();

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          registration.update().catch(console.warn);
        }
      });
    } catch (error) {
      console.error('RSA service worker update failed:', error);
    }
  });
}


/* SCROLL REVEAL */
const revealTargets = document.querySelectorAll([
  '.section-intro', '.program-card', '.patron-image', '.patron-copy',
  '.about-points>div', '.activity-card', '.impact-band', '.story-feature',
  '.gallery-grid figure', '.contact-card', '.comment-form', '.community-feed'
].join(','));

if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  revealTargets.forEach(el => el.classList.add('is-visible'));
} else {
  revealTargets.forEach(el => el.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealTargets.forEach(el => observer.observe(el));
  } else {
    revealTargets.forEach(el => el.classList.add('is-visible'));
  }
}

console.log("RSA Mobilise initialised. Share Ideas. Inspire One Another. Learn Together. Make a Difference.");
