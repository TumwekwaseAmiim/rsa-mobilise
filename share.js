/* RSA Mobilise — standalone, touch-safe AGM invitation sharing. */
(() => {
  const SITE_URL = 'https://rwamwanja-students-association.web.app/';
  const AGM_URL = `${SITE_URL}#agm`;
  const POSTER_URL = new URL('assets/rsa-agm-share-card.jpg', document.baseURI).href;
  const AGM_TIME = new Date('2026-12-30T09:00:00+03:00').getTime();
  const button = document.getElementById('shareSiteBtn');

  function countdownText() {
    const ms = Math.max(0, AGM_TIME - Date.now());
    if (ms === 0) return 'The AGM has started.';
    const days = Math.floor(ms / 86400000);
    const hours = Math.floor(ms % 86400000 / 3600000);
    const minutes = Math.floor(ms % 3600000 / 60000);
    const seconds = Math.floor(ms % 60000 / 1000);
    return `Live countdown at sharing: ${days} days, ${hours} hours, ${minutes} minutes and ${seconds} seconds remaining.`;
  }

  function invitationText() {
    return [
      '🎓 YOU ARE CORDIALLY INVITED!', '',
      'Rwamwanja Students Association (RSA) warmly invites S.4 vacists, S.6 vacists, and university and tertiary institution students to the RSA Annual General Meeting (AGM) 2026.', '',
      'EVENT HIGHLIGHTS',
      '• Annual General Meeting (AGM)',
      '• Grand Graduation Ceremony',
      '• Football Match at Rwamwanja Stadium', '',
      'DATE: Wednesday, 30 December 2026',
      'VENUE: Nyumbani Social Hall, Rwamwanja',
      'ARRIVAL: 9:00 AM (Uganda time)',
      countdownText(), '',
      "Share Ideas. Inspire One Another. Learn Together. Make a Difference. ❤️", '',
      `RSA Mobilise: ${SITE_URL}`,
      `AGM details: ${AGM_URL}`
    ].join('\n');
  }

  async function getPosterFile() {
    const response = await fetch(POSTER_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Poster image could not be loaded (${response.status}).`);
    const blob = await response.blob();
    return new File([blob], 'RSA-AGM-2026-Invitation.jpg', { type: blob.type || 'image/jpeg' });
  }

  function downloadPoster() {
    const link = document.createElement('a');
    link.href = POSTER_URL;
    link.download = 'RSA-AGM-2026-Invitation.jpg';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function shareInvitation() {
    if (button?.dataset.busy === 'true') return;
    const original = button ? button.innerHTML : '';
    if (button) {
      button.dataset.busy = 'true';
      button.disabled = true;
      button.innerHTML = '<span aria-hidden="true">…</span><span>Preparing</span>';
    }

    const text = invitationText();
    try {
      let file = null;
      try { file = await getPosterFile(); }
      catch (imageError) { console.error('RSA poster load error:', imageError); }

      if (file && navigator.share && navigator.canShare) {
        const payload = { title: 'RSA AGM 2026 — Invitation', text, files: [file] };
        if (navigator.canShare({ files: [file] })) {
          await navigator.share(payload);
          return;
        }
      }

      // Keep the invitation share usable even where file-sharing is unsupported.
      if (file) downloadPoster();
      if (navigator.share) {
        await navigator.share({ title: 'RSA AGM 2026 — Invitation', text, url: SITE_URL });
        if (file) window.alert('The invitation poster has also been downloaded. You can attach it to your WhatsApp message.');
        else window.alert('The invitation text was shared. The poster could not be loaded; please try again after refreshing the page.');
        return;
      }

      if (file) downloadPoster();
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        window.alert(file
          ? 'Invitation text copied and poster downloaded. Open WhatsApp and attach the downloaded poster.'
          : 'Invitation text copied. Please try again when the poster is available.');
      } else {
        window.prompt('Copy the RSA AGM invitation:', text);
      }
    } catch (error) {
      if (error?.name !== 'AbortError') {
        console.error('RSA invitation sharing failed:', error);
        window.alert('Sharing could not be opened. Please use the Download Invitation Image option or try your browser menu.');
      }
    } finally {
      if (button) {
        button.disabled = false;
        button.dataset.busy = 'false';
        button.innerHTML = original;
      }
    }
  }

  window.shareRSAInvitation = shareInvitation;
})();
