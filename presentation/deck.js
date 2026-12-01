/* VEXE Presentation Deck Controller */
(() => {
  const deck = document.getElementById('deck');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const prog = document.getElementById('prog');
  const hsec = document.getElementById('hsec');
  const htitle = document.getElementById('htitle');
  const hn = document.getElementById('hn');
  const notesEl = document.getElementById('notes');
  const notesTxt = document.getElementById('notes-txt');
  const clockEl = document.getElementById('clock');
  const helpEl = document.getElementById('help');
  const lightboxEl = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const overviewEl = document.getElementById('overview');
  const overviewGrid = document.getElementById('ov-grid');

  let cur = 0;
  let timerSec = 0;
  let timerHandle = null;

  function fit() {
    const hudH = 40;
    const vw = window.innerWidth;
    const vh = Math.max(200, window.innerHeight - hudH);
    const scale = Math.min(vw / 1920, vh / 1080);
    deck.style.transform = `translate(-50%, calc(-50% - ${hudH / 2}px)) scale(${scale})`;
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function renderClock() {
    const m = Math.floor(timerSec / 60);
    const s = timerSec % 60;
    clockEl.textContent = `⏱ ${pad(m)}:${pad(s)}`;
  }

  function show(idx) {
    cur = Math.max(0, Math.min(slides.length - 1, idx));
    slides.forEach((s, i) => s.classList.toggle('on', i === cur));
    const active = slides[cur];
    const secName = active.dataset.sec || '';
    const titleName = active.dataset.title || '';
    const note = active.dataset.notes || 'Không có ghi chú cho slide này.';

    hsec.textContent = secName;
    htitle.textContent = titleName;
    hn.textContent = `${cur + 1} / ${slides.length}`;
    prog.style.width = `${((cur + 1) / slides.length) * 100}%`;
    notesTxt.innerHTML = note;

    if (location.hash !== `#${cur + 1}`) {
      history.replaceState(null, '', `#${cur + 1}`);
    }
    buildOverviewSelection();
  }

  function toggleTheme() {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    localStorage.setItem('vexe-ppt-theme-v2', next);
    const btn = document.getElementById('btn-theme');
    if (btn) btn.textContent = next === 'light' ? 'Nền Tối (L)' : 'Nền Sáng (L)';
  }

  function toggleNotes() {
    notesEl.classList.toggle('show');
  }

  function toggleTimer() {
    clockEl.classList.add('show');
    if (timerHandle) {
      clearInterval(timerHandle);
      timerHandle = null;
    } else {
      timerHandle = setInterval(() => {
        timerSec += 1;
        renderClock();
      }, 1000);
    }
    renderClock();
  }

  function resetTimer() {
    timerSec = 0;
    renderClock();
  }

  function toggleOverview(force) {
    const shouldShow = typeof force === 'boolean' ? force : !overviewEl.classList.contains('show');
    overviewEl.classList.toggle('show', shouldShow);
  }

  function buildOverview() {
    overviewGrid.innerHTML = '';
    slides.forEach((s, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ov-item';
      btn.dataset.idx = String(i);
      btn.innerHTML = `
        <div class="ov-n">SLIDE ${pad(i + 1)} · ${s.dataset.sec || ''}</div>
        <div class="ov-t">${s.dataset.title || ''}</div>
      `;
      btn.addEventListener('click', () => {
        show(i);
        toggleOverview(false);
      });
      overviewGrid.appendChild(btn);
    });
  }

  function buildOverviewSelection() {
    overviewGrid.querySelectorAll('.ov-item').forEach((el, i) => {
      el.classList.toggle('active', i === cur);
    });
  }

  // Click-to-zoom lightbox on any screenshot
  document.addEventListener('click', (e) => {
    const img = e.target.closest('.shot-body img');
    if (img) {
      lightboxImg.src = img.src;
      lightboxImg.alt = img.alt || '';
      lightboxEl.classList.add('show');
    }
  });

  lightboxEl.addEventListener('click', () => lightboxEl.classList.remove('show'));
  helpEl.addEventListener('click', () => helpEl.classList.remove('show'));

  // HUD buttons
  document.getElementById('btn-prev')?.addEventListener('click', () => show(cur - 1));
  document.getElementById('btn-next')?.addEventListener('click', () => show(cur + 1));
  document.getElementById('btn-notes')?.addEventListener('click', toggleNotes);
  document.getElementById('btn-overview')?.addEventListener('click', () => toggleOverview());
  document.getElementById('btn-theme')?.addEventListener('click', toggleTheme);
  document.getElementById('btn-help')?.addEventListener('click', () => helpEl.classList.toggle('show'));
  document.getElementById('ov-close')?.addEventListener('click', () => toggleOverview(false));
  document.getElementById('btn-full')?.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      lightboxEl.classList.remove('show');
      helpEl.classList.remove('show');
      toggleOverview(false);
      return;
    }
    if (overviewEl.classList.contains('show') || lightboxEl.classList.contains('show')) return;

    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
      case ' ':
        e.preventDefault();
        show(cur + 1);
        break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault();
        show(cur - 1);
        break;
      case 'Home':
        show(0);
        break;
      case 'End':
        show(slides.length - 1);
        break;
      case 'n':
      case 'N':
        toggleNotes();
        break;
      case 't':
      case 'T':
        toggleTimer();
        break;
      case 'r':
      case 'R':
        resetTimer();
        break;
      case 'l':
      case 'L':
        toggleTheme();
        break;
      case 'g':
      case 'G':
        toggleOverview();
        break;
      case 'f':
      case 'F':
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
        break;
      case '?':
        helpEl.classList.toggle('show');
        break;
    }
  });

  // Restore theme & hash (v2 defaults to crisp Light Editorial theme)
  const savedTheme = localStorage.getItem('vexe-ppt-theme-v2');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  }
  const themeBtn = document.getElementById('btn-theme');
  if (themeBtn) {
    themeBtn.textContent =
      document.documentElement.getAttribute('data-theme') === 'light' ? 'Nền Tối (L)' : 'Nền Sáng (L)';
  }

  buildOverview();
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('hashchange', () => {
    const idx = Number(location.hash.replace('#', '')) - 1;
    if (Number.isFinite(idx) && idx >= 0 && idx < slides.length && idx !== cur) {
      show(idx);
    }
  });

  const hashIdx = Number(location.hash.replace('#', '')) - 1;
  show(Number.isFinite(hashIdx) && hashIdx >= 0 ? hashIdx : 0);
})();
