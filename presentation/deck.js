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
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scale = Math.min(vw / 1920, vh / 1080);
    deck.style.transform = `translate(-50%, -50%) scale(${scale})`;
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
    document.body.classList.toggle('is-divider', active.classList.contains('divider'));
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
    if (active.id !== 'slide-videos' && pptVideoPlayer && !pptVideoPlayer.paused) {
      pptVideoPlayer.pause();
    }
    buildOverviewSelection();
  }

  function toggleTheme() {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    localStorage.setItem('vexe-ppt-theme-v3', next);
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

  // Interactive Zoom & Pan Lightbox on any screenshot or diagram
  const lbZoomVal = document.getElementById('lb-zoom-val');
  const lbOpenRaw = document.getElementById('lb-open-raw');
  const lbCloseBtn = document.getElementById('lb-close');
  const lbZoomInBtn = document.getElementById('lb-zoom-in');
  const lbZoomOutBtn = document.getElementById('lb-zoom-out');
  const lbResetBtn = document.getElementById('lb-reset');

  let lbScale = 1;
  let lbX = 0;
  let lbY = 0;
  let lbDragging = false;
  let lbStartX = 0;
  let lbStartY = 0;

  function applyLbTransform() {
    if (lbScale <= 1) {
      lbScale = 1;
      lbX = 0;
      lbY = 0;
    }
    lightboxImg.style.transform = `translate(${lbX}px, ${lbY}px) scale(${lbScale})`;
    lightboxEl.classList.toggle('zoomed', lbScale > 1);
    if (lbZoomVal) lbZoomVal.textContent = `${Math.round(lbScale * 100)}%`;
  }

  function setLbZoom(nextScale) {
    lbScale = Math.max(1, Math.min(6, nextScale));
    applyLbTransform();
  }

  function openLightbox(src, alt) {
    lbScale = 1;
    lbX = 0;
    lbY = 0;
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    if (lbOpenRaw) lbOpenRaw.setAttribute('href', src);
    applyLbTransform();
    lightboxEl.classList.add('show');
  }

  function closeLightbox() {
    lightboxEl.classList.remove('show', 'zoomed', 'dragging');
    lbDragging = false;
  }

  document.addEventListener('click', (e) => {
    const img = e.target.closest('.shot-body img');
    if (img) {
      openLightbox(img.getAttribute('src') || img.src, img.alt);
    }
  });

  lbCloseBtn?.addEventListener('click', (e) => { e.stopPropagation(); closeLightbox(); });
  lbZoomInBtn?.addEventListener('click', (e) => { e.stopPropagation(); setLbZoom(lbScale * 1.35); });
  lbZoomOutBtn?.addEventListener('click', (e) => { e.stopPropagation(); setLbZoom(lbScale / 1.35); });
  lbResetBtn?.addEventListener('click', (e) => { e.stopPropagation(); setLbZoom(1); });

  lightboxEl.addEventListener('wheel', (e) => {
    if (!lightboxEl.classList.contains('show')) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
    setLbZoom(lbScale * factor);
  }, { passive: false });

  lightboxImg.addEventListener('dblclick', (e) => {
    e.stopPropagation();
    setLbZoom(lbScale > 1.2 ? 1 : 2.5);
  });

  lightboxImg.addEventListener('mousedown', (e) => {
    if (lbScale <= 1) return;
    e.preventDefault();
    lbDragging = true;
    lbStartX = e.clientX - lbX;
    lbStartY = e.clientY - lbY;
    lightboxEl.classList.add('dragging');
  });

  window.addEventListener('mousemove', (e) => {
    if (!lbDragging) return;
    lbX = e.clientX - lbStartX;
    lbY = e.clientY - lbStartY;
    applyLbTransform();
  });

  window.addEventListener('mouseup', () => {
    if (!lbDragging) return;
    lbDragging = false;
    lightboxEl.classList.remove('dragging');
  });

  lightboxEl.addEventListener('click', (e) => {
    if (e.target === lightboxEl) closeLightbox();
  });
  helpEl.addEventListener('click', () => helpEl.classList.remove('show'));

  function jumpToVideos() {
    const vidIdx = slides.findIndex((s) => s.id === 'slide-videos');
    show(vidIdx >= 0 ? vidIdx : slides.length - 1);
  }

  // HUD buttons
  document.getElementById('btn-prev')?.addEventListener('click', () => show(cur - 1));
  document.getElementById('btn-next')?.addEventListener('click', () => show(cur + 1));
  document.getElementById('btn-videos')?.addEventListener('click', jumpToVideos);
  document.getElementById('btn-jump-videos-hero')?.addEventListener('click', jumpToVideos);
  document.getElementById('btn-notes')?.addEventListener('click', toggleNotes);
  document.getElementById('btn-overview')?.addEventListener('click', () => toggleOverview());
  document.getElementById('btn-theme')?.addEventListener('click', toggleTheme);
  document.getElementById('btn-help')?.addEventListener('click', () => helpEl.classList.toggle('show'));
  document.getElementById('ov-close')?.addEventListener('click', () => toggleOverview(false));
  document.getElementById('btn-full')?.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  });

  // Video Combobox Controller (Slide 19)
  const pptVideoSelect = document.getElementById('pptVideoSelect');
  const pptVideoSpeed = document.getElementById('pptVideoSpeed');
  const pptVideoPlayer = document.getElementById('pptVideoPlayer');
  const pptVideoBadge = document.getElementById('pptVideoBadge');
  const pptVideoTitle = document.getElementById('pptVideoTitle');
  const pptVideoSummary = document.getElementById('pptVideoSummary');
  const pptVideoBullets = document.getElementById('pptVideoBullets');
  const pptVideoFileText = document.getElementById('pptVideoFileText');
  const pptVideoDirectLink = document.getElementById('pptVideoDirectLink');
  const pptPrevVideo = document.getElementById('pptPrevVideo');
  const pptNextVideo = document.getElementById('pptNextVideo');

  const PPT_VIDEO_CATALOG = {
    'vexe-06-chatbot-vector-rag': {
      badge: '★ AI FLAGSHIP #1 • CHATBOT VECTOR RAG',
      title: 'Chatbot Vector AI (pgvector RAG & Security Firewall)',
      summary: 'Video quay liền mạch không cắt, chứng minh Chatbot truy xuất trực tiếp kho vé PostgreSQL qua pgvector thay vì gọi LLM thuần.',
      bullets: [
        'Admin bấm "Đồng bộ dữ liệu Chatbot" (POST /api/chatbot/ingest) & đối chiếu trực tiếp bảng /admin/trips.',
        'Hỏi tiếng Việt viết tắt ("tối mai từ sg đi đà lạt") → khớp đúng giá vé & số ghế trống thật từ DB.',
        'Đặt vé đa bước ngay trong khung chat: Chọn chuyến → Mở sơ đồ ghế Live đồng bộ PostgreSQL/Redis.',
        'Security Firewall chặn đứng câu lệnh Prompt Injection đòi liệt kê bảng database / mật khẩu admin.',
        'Tra cứu đơn đặt vé thật & hỗ trợ hủy vé liên kết trực tiếp CSDL.'
      ]
    },
    'vexe-07-tracking-ai-algorithm': {
      badge: '★ AI FLAGSHIP #2 • TRACKING & HYBRID AI',
      title: 'Thuật Toán Tracking Hành Vi & AI Đề Xuất 3 Chân Dung',
      summary: 'Chứng minh có thuật toán đo lường & ghép danh tính riêng thay vì trừ giờ thô (endTime - startTime).',
      bullets: [
        'Heartbeat 8s tách rạch ròi Active Seconds (thao tác) vs Idle Seconds (ẩn/treo tab document.hidden).',
        'Identity Stitching: Tự động gộp lịch sử ẩn danh (vexe_anon_id) vào Customer ID (/api/tracking/merge-customer).',
        'Khách Mới (-25% BANMOI25 + mẹo chống say xe) & Thuật toán 50/50 Commuter (Trần Minh Tuấn tại Nha Trang).',
        'Top-4 Explorer (Lưu Trung Nghĩa 32 vé/13 tỉnh) tự xoay chiều GPS + XAI (0.60×Persona + 0.40×Vector).',
        'Admin /admin/tracking: Phân trạng thái ONLINE/IDLE/OFFLINE, Session Inspector Drawer & Hành trình A–Z.'
      ]
    },
    'vexe-04-booking-redis-qr': {
      badge: '◆ CORE • REDIS SEAT LOCK & E-TICKET QR',
      title: 'Đặt Vé Trực Tuyến, Khóa Ghế Redis 5p & Vé QR',
      summary: 'Luồng đặt vé hoàn chỉnh từ tìm kiếm đến xuất thẻ lên xe mã QR.',
      bullets: [
        'Tìm kiếm /search theo tuyến, bộ lọc nhà xe và loại giường.',
        'Chọn ghế trên sơ đồ 2 tầng (Tầng dưới A / Tầng trên B).',
        'Khóa ghế tạm 5 phút trong Redis TTL tại /checkout chống đặt trùng.',
        'Thanh toán & hiển thị Thẻ lên xe E-Ticket kèm mã QR.'
      ]
    },
    'vexe-05-pos-cancel-reports': {
      badge: '◆ CORE • POS QUẦY, CHECK-IN & HỦY VÉ 2 BƯỚC',
      title: 'Bán Vé POS, Soát Vé QR, Duyệt Hủy & Báo Cáo',
      summary: 'Nghiệp vụ nhân viên quầy vé, soát vé cổng và đối soát doanh thu.',
      bullets: [
        'Xuất vé tiền mặt tại quầy POS (/admin/tickets) cập nhật sơ đồ ghế tức thì.',
        'Tab Soát vé lên xe QR Check-in theo khung giờ mở cổng.',
        'Khách yêu cầu hủy (/bookings) với tính phí 20%/100% & hàng đợi duyệt Admin (/admin/cancel-requests).',
        'Xem báo cáo doanh thu & xuất Excel/PDF tại /admin/reports.'
      ]
    },
    'vexe-01-public-auth': {
      badge: '● CRUD • PUBLIC PORTAL & AUTH OTP',
      title: 'Cổng Thông Tin Công Khai, Đăng Ký OTP & Hồ Sơ',
      summary: 'Các trang giới thiệu cộng đồng, luồng xác thực OTP và hồ sơ cá nhân.',
      bullets: [
        'Trang chủ (/), Giới thiệu (/about), Thành tựu (/achievements), FAQ (/faq), Liên hệ (/contact).',
        'Form Đăng ký thành viên xác thực Email + OTP 6 số (/register).',
        'Đăng nhập JWT (/login) và quản lý thông tin, lịch sử tại /profile.'
      ]
    },
    'vexe-02-admin-routes-vehicles': {
      badge: '● CRUD • TUYẾN ĐƯỜNG & ĐỘI XE',
      title: 'Admin CRUD Tuyến Đường & Phương Tiện - Sơ Đồ Ghế',
      summary: 'Kiểm thử Thêm / Sửa / Tìm kiếm / Xóa tuyến và xe kèm tự sinh ghế 2 tầng.',
      bullets: [
        'Thêm tuyến đường mới, sửa thời gian thập phân (3.5h → 3.3h) và xóa dữ liệu thử nghiệm.',
        'Thêm xe 45 chỗ → tự động sinh sơ đồ ghế 2 tầng A01..A23 / B01..B22 trong VehicleSeatsModal.',
        'Dọn sạch bản ghi test sau khi hoàn tất.'
      ]
    },
    'vexe-03-admin-trips-users-rbac': {
      badge: '● CRUD • CHUYẾN XE, 27 QUYỀN RBAC & AUDIT',
      title: 'Điều Phối Chuyến Xe, Phân Quyền 27 Quyền & Audit Log',
      summary: 'Quản lý lịch xe chạy, phân quyền chi tiết và nhật ký truy vết.',
      bullets: [
        'Xem chuyến xe (/admin/trips), mở Passenger Manifest & tạo/xóa chuyến thử nghiệm.',
        'Mở Ma trận 27 quyền chi tiết CRUD theo phân hệ trên /admin/users.',
        'Xem Nhật ký hệ thống (/admin/audit-logs) ghi nhận toàn bộ thao tác.'
      ]
    }
  };

  function resolveVideoUrl(videoId) {
    const base = window.location.protocol.startsWith('http') ? '/demo/videos' : '../public/demo/videos';
    return `${base}/${videoId}.mp4`;
  }

  function loadPptVideo(videoId) {
    const info = PPT_VIDEO_CATALOG[videoId];
    if (!info || !pptVideoPlayer) return;
    const url = resolveVideoUrl(videoId);
    pptVideoPlayer.src = url;
    pptVideoPlayer.load();
    if (pptVideoSpeed) pptVideoPlayer.playbackRate = parseFloat(pptVideoSpeed.value || '1');
    if (pptVideoSelect) pptVideoSelect.value = videoId;
    if (pptVideoBadge) pptVideoBadge.textContent = info.badge;
    if (pptVideoTitle) pptVideoTitle.textContent = info.title;
    if (pptVideoSummary) pptVideoSummary.textContent = info.summary;
    if (pptVideoBullets) {
      pptVideoBullets.innerHTML = info.bullets
        .map((txt, i) => `<li><span class="num">${i + 1}</span><span>${txt}</span></li>`)
        .join('');
    }
    if (pptVideoFileText) pptVideoFileText.textContent = `${videoId}.mp4 • 1280×720 Silent MP4`;
    if (pptVideoDirectLink) pptVideoDirectLink.setAttribute('href', url);
  }

  if (pptVideoSelect) {
    pptVideoSelect.addEventListener('change', (e) => loadPptVideo(e.target.value));
    loadPptVideo(pptVideoSelect.value);
  }
  if (pptVideoSpeed && pptVideoPlayer) {
    pptVideoSpeed.addEventListener('change', (e) => {
      pptVideoPlayer.playbackRate = parseFloat(e.target.value || '1');
    });
  }
  const shiftPptVideo = (delta) => {
    if (!pptVideoSelect) return;
    const opts = Array.from(pptVideoSelect.options);
    const idx = opts.findIndex((o) => o.value === pptVideoSelect.value);
    const next = (idx + delta + opts.length) % opts.length;
    loadPptVideo(opts[next].value);
  };
  pptPrevVideo?.addEventListener('click', () => shiftPptVideo(-1));
  pptNextVideo?.addEventListener('click', () => shiftPptVideo(1));

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (['SELECT', 'INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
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
      case 'v':
      case 'V':
        jumpToVideos();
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

  // Restore theme & hash (v3 defaults strictly to crisp Light Academic theme matching 022_Slide PPTX)
  const savedTheme = localStorage.getItem('vexe-ppt-theme-v3');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', savedTheme);
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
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
