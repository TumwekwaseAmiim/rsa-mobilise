
/* RSA Mobilise — daily AGM countdown cards and invitation sharing. */
(() => {
  'use strict';

  const SITE_URL = 'https://rwamwanja-students-association-1793e.web.app/';
  const AGM_URL = `${SITE_URL}#agm`;
  const POSTER_URL = new URL(
    'assets/rsa-agm-share-card.jpg',
    document.baseURI
  ).href;

  const AGM_DATE = { year: 2026, month: 12, day: 30 };
  const AGM_TIME = new Date('2026-12-30T09:00:00+03:00').getTime();
  const ASSET = 'assets/agm-countdown/';

  const button = document.getElementById('shareSiteBtn');

  // --------------------------------------------------
  // DAILY COUNTDOWN CARDS
  // --------------------------------------------------

  const cards = {
    5: {
      headline: '5 DAYS TO GO',
      theme: 'CAREER GUIDANCE',
      title: 'Students Inspired by Graduates',
      body: 'Guidance today. Inspiration for tomorrow.',
      image: `${ASSET}day-5-students-graduates.webp`,
      layout: 0
    },

    4: {
      headline: '4 DAYS TO GO',
      theme: 'INSPIRATION & IDEAS',
      title: 'Every Inspiration Matters',
      body: 'Every inspiration matters. Your ideas, experiences and perspectives can inspire positive change.',
      image: `${ASSET}day-4-community-meeting.webp`,
      layout: 1
    },

    3: {
      headline: '3 DAYS TO GO',
      theme: 'LEARNING TOGETHER',
      title: 'Share Ideas and Experiences',
      body: "Let's learn from one another and discover new ways to contribute to our community.",
      image: `${ASSET}day-3-inspiration.webp`,
      layout: 2
    },

    2: {
      headline: '2 DAYS TO GO',
      theme: 'LOVE OF OUR AREA',
      title: 'Love of Our Area',
      body: "Love of our area brings us together. Let's demonstrate that love through participation, unity and meaningful contributions.",
      image: `${ASSET}day-2-discussion.webp`,
      layout: 3
    },

    1: {
      headline: '1 DAY TO GO',
      theme: 'TOMORROW IS THE DAY',
      title: 'Tomorrow, We Make Our Voices Heard!',
      body: 'Get ready for a day of connection, inspiration and meaningful conversations. We look forward to welcoming you!',
      image: `${ASSET}day-1-voices.webp`,
      layout: 4
    },

    0: {
      headline: 'AGM TODAY!',
      theme: '30 DECEMBER 2026',
      title: "The Day We've Been Waiting For!",
      body: "Let's come together, share ideas, inspire one another and contribute to the development of our community.",
      image: `${ASSET}agm-day-amiim.webp`,
      layout: 5,
      credit: 'Digital Platform Updates by Eng. Amiim Tumwekwase.'
    }
  };

  // --------------------------------------------------
  // UGANDA TIME
  // --------------------------------------------------

  function kampalaParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Africa/Kampala',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(date);

    return Object.fromEntries(
      parts
        .filter(p => p.type !== 'literal')
        .map(p => [p.type, Number(p.value)])
    );
  }

  // --------------------------------------------------
  // SELECT THE CORRECT DAILY CARD
  // --------------------------------------------------

  function getStage(now = new Date()) {
    const p = kampalaParts(now);

    const today = Date.UTC(p.year, p.month - 1, p.day);

    const eventDay = Date.UTC(
      AGM_DATE.year,
      AGM_DATE.month - 1,
      AGM_DATE.day
    );

    const daysLeft = Math.round(
      (eventDay - today) / 86400000
    );

    const isEventDay = daysLeft === 0;
    const isStarted = now.getTime() >= AGM_TIME;

    if (isEventDay) {
      return {
        ...cards[0],
        key: isStarted ? 'now' : 'today',
        headline: isStarted ? 'AGM IS NOW!' : 'AGM TODAY!',
        title: isStarted
          ? 'The RSA AGM Is Now Underway!'
          : cards[0].title,
        body: isStarted
          ? 'Welcome to the RSA AGM 2026. Let us share ideas, inspire one another and make our contributions count.'
          : cards[0].body,
        started: isStarted
      };
    }

    if (daysLeft >= 1 && daysLeft <= 5) {
      return {
        ...cards[daysLeft],
        key: String(daysLeft),
        daysLeft
      };
    }

    return {
      key: 'general',
      daysLeft,
      started: false
    };
  }

  // --------------------------------------------------
  // COUNTDOWN CAPTION
  // --------------------------------------------------

  function countdownText() {
    const now = new Date();

    if (now.getTime() >= AGM_TIME) {
      return 'AGM IS NOW! The RSA AGM 2026 is officially underway.';
    }

    const ms = Math.max(0, AGM_TIME - now.getTime());

    const days = Math.floor(ms / 86400000);
    const hours = Math.floor((ms % 86400000) / 3600000);
    const minutes = Math.floor((ms % 3600000) / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);

    const p = kampalaParts(now);

    const isAgmDay =
      p.year === AGM_DATE.year &&
      p.month === AGM_DATE.month &&
      p.day === AGM_DATE.day;

    const prefix = isAgmDay ? 'AGM TODAY!' : 'Countdown:';

    return `${prefix} ${days} days, ${hours} hours, ${minutes} minutes and ${seconds} seconds remaining.`;
  }

  // --------------------------------------------------
  // SHARING MESSAGE
  // --------------------------------------------------

  function invitationText(stage = getStage()) {
    const daily = stage.key !== 'general';

    const lead = daily
      ? `${stage.headline}\n${stage.title}\n${stage.body}`
      : 'The RSA Annual General Meeting is approaching. Students and graduates are warmly invited to participate.';

    const todayLine = stage.key === 'today'
      ? '\nAGM TODAY! The gathering begins at 9:00 AM.'
      : '';

    const nowLine = stage.key === 'now'
      ? '\nAGM IS NOW! The RSA AGM 2026 is officially underway.'
      : '';

    const credit = stage.credit
      ? `\n\n${stage.credit}`
      : '';

    return [
      '🎓 RWAMWANJA STUDENTS ASSOCIATION (RSA)',
      '',
      lead,
      todayLine,
      nowLine,
      '',
      'RSA AGM 2026',
      'DATE: Wednesday, 30 December 2026',
      'VENUE: Nyumbani Social Hall, Rwamwanja',
      'ARRIVAL: 9:00 AM (Uganda time)',
      countdownText(),
      '',
      'Share Ideas. Inspire One Another. Learn Together. Make a Difference. ❤️',
      credit,
      '',
      `RSA Mobilise: ${SITE_URL}`,
      `AGM details: ${AGM_URL}`
    ].join('\n').replace(/\n{3,}/g, '\n\n');
  }

  // --------------------------------------------------
  // LOAD IMAGES
  // --------------------------------------------------

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();

      img.onload = () => resolve(img);

      img.onerror = () => reject(
        new Error(`Could not load ${url}`)
      );

      img.src = url;
    });
  }

  // --------------------------------------------------
  // IMAGE DRAWING HELPERS
  // --------------------------------------------------

  function cover(ctx, img, x, y, w, h, focusY = 0.5) {
    const scale = Math.max(
      w / img.width,
      h / img.height
    );

    const sw = w / scale;
    const sh = h / scale;

    const sx = (img.width - sw) / 2;

    const sy = Math.max(
      0,
      Math.min(
        img.height - sh,
        (img.height - sh) * focusY
      )
    );

    ctx.drawImage(
      img,
      sx,
      sy,
      sw,
      sh,
      x,
      y,
      w,
      h
    );
  }

  function roundedRect(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function wrapText(
    ctx,
    text,
    x,
    y,
    maxWidth,
    lineHeight,
    maxLines = 5
  ) {
    const words = text.split(/\s+/);

    let line = '';
    let lines = 0;

    for (const word of words) {
      const test = line
        ? `${line} ${word}`
        : word;

      if (
        ctx.measureText(test).width > maxWidth &&
        line
      ) {
        ctx.fillText(line, x, y);

        y += lineHeight;
        lines++;
        line = word;

        if (lines >= maxLines - 1) break;
      } else {
        line = test;
      }
    }

    if (line && lines < maxLines) {
      ctx.fillText(line, x, y);
    }
  }

  // --------------------------------------------------
  // GENERATE DAILY SHARING CARD
  // --------------------------------------------------

  async function makeDailyCard(stage) {
    const W = 1200;
    const H = 1500;

    const canvas = document.createElement('canvas');

    canvas.width = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');

    const photo = await loadImage(
      new URL(stage.image, document.baseURI).href
    );

    const logo = await loadImage(
      new URL('assets/rsa-logo.webp', document.baseURI).href
    );

    const yellow = '#F5C400';
    const deep = '#17191D';
    const cream = '#FFF9E8';

    ctx.fillStyle = deep;
    ctx.fillRect(0, 0, W, H);

    // Six distinct card compositions.

    if (stage.layout === 0) {
      cover(ctx, photo, 0, 0, W, 850, 0.48);

      ctx.fillStyle = yellow;
      ctx.fillRect(0, 790, W, 710);

    } else if (stage.layout === 1) {
      ctx.fillStyle = yellow;
      ctx.fillRect(0, 0, W, 410);

      cover(ctx, photo, 0, 410, W, 1090, 0.45);

      ctx.fillStyle = deep;
      ctx.fillRect(0, 1060, W, 440);

    } else if (stage.layout === 2) {
      cover(ctx, photo, 0, 0, W, H, 0.42);

      const g = ctx.createLinearGradient(
        0, 600, 0, 1500
      );

      g.addColorStop(0, 'rgba(20,22,25,0.05)');
      g.addColorStop(1, 'rgba(15,16,18,0.96)');

      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      ctx.beginPath();
      ctx.moveTo(0, 1160);
      ctx.lineTo(W, 1010);
      ctx.lineTo(W, 1500);
      ctx.lineTo(0, 1500);
      ctx.closePath();

      ctx.fillStyle = yellow;
      ctx.fill();

    } else if (stage.layout === 3) {
      cover(ctx, photo, 0, 0, 720, H, 0.45);

      ctx.fillStyle = yellow;
      ctx.fillRect(720, 0, 480, H);

      ctx.fillStyle = deep;
      ctx.fillRect(0, 0, W, 230);

    } else if (stage.layout === 4) {
      ctx.fillStyle = yellow;
      ctx.fillRect(0, 0, W, H);

      roundedRect(
        ctx,
        48,
        48,
        W - 96,
        H - 96,
        30,
        deep
      );

      cover(
        ctx,
        photo,
        78,
        330,
        W - 156,
        790,
        0.42
      );

    } else {
      ctx.fillStyle = yellow;
      ctx.fillRect(0, 0, W, H);

      cover(ctx, photo, 0, 0, W, 1050, 0.40);

      ctx.fillStyle = deep;
      ctx.fillRect(0, 980, W, 520);
    }

    // Brand lock-up.

    ctx.save();

    ctx.fillStyle = stage.layout === 3
      ? deep
      : yellow;

    if (stage.layout !== 3) {
      roundedRect(
        ctx,
        52,
        48,
        1096,
        145,
        22,
        '#17191D'
      );
    }

    ctx.drawImage(logo, 76, 66, 104, 104);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 38px Arial';

    ctx.fillText(
      'RWAMWANJA STUDENTS ASSOCIATION',
      205,
      112
    );

    ctx.fillStyle = yellow;
    ctx.font = '700 23px Arial';

    ctx.fillText(
      'RSA MOBILISE  •  AGM 2026',
      207,
      153
    );

    ctx.restore();

    // Headline and message placement.

    const textX = stage.layout === 3 ? 765 : 78;
    const textW = stage.layout === 3 ? 380 : 1044;

    let top;

    if (stage.layout === 0) top = 865;
    else if (stage.layout === 1) top = 1110;
    else if (stage.layout === 2) top = 1040;
    else if (stage.layout === 3) top = 330;
    else if (stage.layout === 4) top = 1160;
    else top = 1060;

    if (
      stage.layout === 0 ||
      stage.layout === 2 ||
      stage.layout === 5
    ) {
      ctx.fillStyle = yellow;

      roundedRect(
        ctx,
        textX,
        top,
        Math.min(510, textW),
        68,
        15,
        deep
      );

      ctx.fillStyle = yellow;
      ctx.font = '800 34px Arial';

      ctx.fillText(
        stage.headline,
        textX + 22,
        top + 46
      );

      ctx.fillStyle = stage.layout === 5
        ? yellow
        : deep;

      ctx.font = '800 58px Arial';

      wrapText(
        ctx,
        stage.title,
        textX,
        top + 155,
        textW,
        68,
        3
      );

      ctx.fillStyle = stage.layout === 5
        ? cream
        : deep;

      ctx.font = '400 28px Arial';

      const bodyY = stage.layout === 5
        ? top + 270
        : (stage.layout === 2
          ? top + 280
          : top + 300);

      wrapText(
        ctx,
        stage.body,
        textX,
        bodyY,
        textW,
        38,
        stage.layout === 5 || stage.layout === 2
          ? 2
          : 4
      );

    } else {
      ctx.fillStyle = stage.layout === 3
        ? deep
        : yellow;

      ctx.font = '800 30px Arial';

      wrapText(
        ctx,
        stage.headline,
        textX,
        top,
        textW,
        40,
        2
      );

      ctx.fillStyle =
        (stage.layout === 1 || stage.layout === 4)
          ? cream
          : deep;

      ctx.font = '800 53px Arial';

      const titleY = stage.layout === 1
        ? 1190
        : (stage.layout === 4
          ? 1270
          : top + 125);

      const bodyY = stage.layout === 1
        ? 1320
        : (stage.layout === 4
          ? 1370
          : top + 390);

      wrapText(
        ctx,
        stage.title,
        textX,
        titleY,
        textW,
        58,
        stage.layout === 4 ? 2 : 3
      );

      ctx.fillStyle =
        (stage.layout === 1 || stage.layout === 4)
          ? cream
          : deep;

      ctx.font = '400 25px Arial';

      wrapText(
        ctx,
        stage.body,
        textX,
        bodyY,
        textW,
        34,
        stage.layout === 4 ? 2 : 3
      );
    }

    // Event details footer.

    const footerY =
      stage.layout === 3
        ? 1190
        : (
          stage.layout === 1 || stage.layout === 4
            ? 1450
            : (
              stage.layout === 2
                ? 1440
                : (
                  stage.layout === 5
                    ? 1415
                    : 1370
                )
            )
        );

    if (stage.layout === 3) {
      ctx.fillStyle = deep;
      ctx.font = '700 25px Arial';

      ctx.fillText(
        '30 DECEMBER 2026',
        765,
        footerY
      );

      ctx.fillText(
        'NYUMBANI SOCIAL HALL',
        765,
        footerY + 43
      );

      ctx.fillText(
        '9:00 AM  •  RWAMWANJA',
        765,
        footerY + 86
      );

    } else {
      ctx.fillStyle =
        stage.layout === 0 || stage.layout === 2
          ? deep
          : yellow;

      ctx.font = '700 27px Arial';

      ctx.fillText(
        '30 DECEMBER 2026  •  9:00 AM',
        80,
        footerY
      );

      ctx.fillText(
        'NYUMBANI SOCIAL HALL, RWAMWANJA',
        80,
        footerY + 42
      );
    }

    if (stage.credit) {
      ctx.fillStyle = yellow;
      ctx.font = '700 22px Arial';
      ctx.textAlign = 'center';

      ctx.fillText(
        stage.credit,
        W / 2,
        1475
      );

      ctx.textAlign = 'left';
    }

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        blob => {
          if (blob) resolve(blob);
          else reject(
            new Error('Could not render sharing card.')
          );
        },
        'image/jpeg',
        0.93
      );
    });
  }

  // --------------------------------------------------
  // PREPARE THE CORRECT POSTER FILE
  // --------------------------------------------------

  async function getPosterFile(stage) {
    if (stage.key !== 'general') {
      const blob = await makeDailyCard(stage);

      const filename =
        stage.key === 'today' || stage.key === 'now'
          ? 'AGM-Day'
          : `${stage.key}-Days-To-Go`;

      return new File(
        [blob],
        `RSA-AGM-2026-${filename}.jpg`,
        { type: 'image/jpeg' }
      );
    }

    const response = await fetch(
      POSTER_URL,
      { cache: 'no-store' }
    );

    if (!response.ok) {
      throw new Error(
        `Poster image could not be loaded (${response.status}).`
      );
    }

    const blob = await response.blob();

    return new File(
      [blob],
      'RSA-AGM-2026-Invitation.jpg',
      { type: blob.type || 'image/jpeg' }
    );
  }

  // --------------------------------------------------
  // DOWNLOAD FALLBACK
  // --------------------------------------------------

  function downloadFile(file) {
    const url = URL.createObjectURL(file);

    const link = document.createElement('a');

    link.href = url;
    link.download = file.name;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(
      () => URL.revokeObjectURL(url),
      1500
    );
  }

  // --------------------------------------------------
  // SHARE RSA INVITATION
  // --------------------------------------------------

  async function shareInvitation() {
    if (button?.dataset.busy === 'true') return;

    const original = button
      ? button.innerHTML
      : '';

    if (button) {
      button.dataset.busy = 'true';
      button.disabled = true;

      button.innerHTML =
        '<span aria-hidden="true">…</span><span>Preparing</span>';
    }

    const stage = getStage();
    const text = invitationText(stage);

    try {
      const file = await getPosterFile(stage);

      if (
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: 'RSA AGM 2026 — Countdown',
          text,
          files: [file]
        });

        return;
      }

      downloadFile(file);

      if (navigator.share) {
        await navigator.share({
          title: 'RSA AGM 2026 — Countdown',
          text,
          url: AGM_URL
        });

        window.alert(
          'Your current RSA countdown card has also been downloaded. You can attach it to your post.'
        );

        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);

        window.alert(
          'Caption copied and your current RSA countdown card downloaded.'
        );

      } else {
        window.prompt(
          'Copy the RSA AGM caption:',
          text
        );
      }

    } catch (error) {
      if (error?.name !== 'AbortError') {
        console.error(
          'RSA invitation sharing failed:',
          error
        );

        window.alert(
          'The sharing card could not be prepared. Please refresh the page and try again.'
        );
      }

    } finally {
      if (button) {
        button.disabled = false;
        button.dataset.busy = 'false';
        button.innerHTML = original;
      }
    }
  }

  // --------------------------------------------------
  // MAKE FUNCTION AVAILABLE TO THE SHARE BUTTON
  // --------------------------------------------------

  window.shareRSAInvitation = shareInvitation;
  window.getRSAAGMStage = getStage;

})();
