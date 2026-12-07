(() => {
  'use strict';

  const STORAGE_KEY = 'dewi_taufiq_wishes_v1';
  const WEDDING_TARGET = new Date('2026-12-18T14:30:00+08:00').getTime();

  const coverOverlay = document.getElementById('coverOverlay');
  const openBtn = document.getElementById('openBtn');
  const guestNameDisplay = document.getElementById('guestNameDisplay');
  const senderNameInput = document.getElementById('senderName');
  const audioToggleBtn = document.getElementById('audioToggleBtn');
  const slideDots = document.getElementById('slideDots');
  const scrollProgress = document.getElementById('scrollProgress');
  const scrollProgressBar = document.getElementById('scrollProgressBar');
  const bankCard = document.getElementById('bankCard');
  const slides = Array.from(document.querySelectorAll('.slide'));
  const dotLinks = Array.from(document.querySelectorAll('.slide-dots .dot'));
  const toastEl = document.getElementById('toast');

  let isOpened = false;
  let toastTimer = null;

  /* =========================================================
     1. TOAST HELPER
  ========================================================= */
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2600);
  }

  /* =========================================================
     2. PARSE GUEST NAME FROM URL (?to= or ?kepada=)
  ========================================================= */
  function initGuestName() {
    const params = new URLSearchParams(window.location.search);
    const rawGuest = params.get('to') || params.get('kepada');
    if (rawGuest && rawGuest.trim().length > 0) {
      const cleanName = rawGuest.trim().slice(0, 80);
      guestNameDisplay.textContent = cleanName;
      if (senderNameInput && !senderNameInput.value) {
        senderNameInput.value = cleanName;
      }
    }
  }

  /* =========================================================
     3. SMOOTH SCROLL ENGINE
  ========================================================= */
  function smoothScrollToY(targetY, duration = 850) {
    const startY = window.scrollY || window.pageYOffset;
    const diff = targetY - startY;
    if (Math.abs(diff) < 2) return;

    const startTime = performance.now();
    const easeInOutCubic = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      window.scrollTo(0, startY + diff * easeInOutCubic(progress));
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }

    requestAnimationFrame(step);
  }

  function initSmoothAnchors() {
    document.querySelectorAll('a[href^="#slide-"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const id = anchor.getAttribute('href').slice(1);
        const target = document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        const top = target.getBoundingClientRect().top + window.scrollY;
        smoothScrollToY(top, 820);
      });
    });

    const backToTopBtn = document.getElementById('backToTopBtn');
    if (backToTopBtn) {
      backToTopBtn.addEventListener('click', () => {
        smoothScrollToY(0, 950);
      });
    }
  }

  /* =========================================================
     4. BACKGROUND WEDDING MUSIC (musik.mp3)
  ========================================================= */
  class BackgroundMusic {
    constructor(audioEl) {
      this.audio = audioEl;
      this.isPlaying = false;

      if (this.audio) {
        this.audio.loop = true;
        this.audio.addEventListener('play', () => this.syncState(true));
        this.audio.addEventListener('pause', () => this.syncState(false));
        this.audio.addEventListener('ended', () => this.syncState(false));
      }
    }

    syncState(playing) {
      this.isPlaying = playing;
      this.updateButtonUI();
    }

    async start() {
      if (!this.audio) return;
      try {
        await this.audio.play();
        this.syncState(true);
      } catch {
        this.syncState(false);
      }
    }

    stop() {
      if (!this.audio) return;
      this.audio.pause();
      this.syncState(false);
    }

    toggle() {
      if (!this.audio) return;
      if (this.audio.paused) {
        this.start();
      } else {
        this.stop();
      }
    }

    updateButtonUI() {
      if (!audioToggleBtn) return;
      audioToggleBtn.classList.toggle('is-playing', this.isPlaying);
      audioToggleBtn.classList.toggle('is-muted', !this.isPlaying);
    }
  }

  const ambientMusic = new BackgroundMusic(document.getElementById('bgMusic'));

  /* =========================================================
     5. COVER OPEN, SEQUENTIAL REVEAL & SCROLL PARALLAX
  ========================================================= */
  let slideObserver = null;
  let scrollRafPending = false;

  function updateScrollAnimations() {
    scrollRafPending = false;
    const vh = window.innerHeight || 1;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));

    if (scrollProgressBar) {
      scrollProgressBar.style.width = `${pct.toFixed(2)}%`;
    }

    slides.forEach((slide) => {
      const rect = slide.getBoundingClientRect();
      if (rect.bottom < -vh * 0.5 || rect.top > vh * 1.5) return;
      const centerRatio = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
      const parallaxY = Math.max(-34, Math.min(34, centerRatio * -28));
      slide.style.setProperty('--py', `${parallaxY.toFixed(1)}px`);
    });

    if (bankCard) {
      const giftSlide = document.getElementById('slide-5');
      if (giftSlide && giftSlide.classList.contains('is-visible')) {
        const bRect = bankCard.getBoundingClientRect();
        if (bRect.bottom > 0 && bRect.top < vh) {
          const offset = ((bRect.top + bRect.height * 0.5) / vh - 0.5) * 9;
          bankCard.style.transform = `perspective(900px) rotateX(${(-offset).toFixed(2)}deg)`;
        }
      } else {
        bankCard.style.transform = '';
      }
    }
  }

  function initScrollEffects() {
    window.addEventListener(
      'scroll',
      () => {
        if (!isOpened || scrollRafPending) return;
        scrollRafPending = true;
        requestAnimationFrame(updateScrollAnimations);
      },
      { passive: true }
    );
    updateScrollAnimations();
  }

  function initSlideObserver() {
    if (slideObserver) return;

    slideObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            const slideId = entry.target.id;
            dotLinks.forEach((dot) => {
              dot.classList.toggle('active', dot.dataset.target === slideId);
            });
          } else {
            const rect = entry.boundingClientRect;
            const vh = window.innerHeight || 800;
            if (rect.bottom < -10 || rect.top > vh + 10) {
              entry.target.classList.remove('is-visible');
            }
          }
        });
      },
      {
        threshold: 0.18,
        rootMargin: '0px 0px -6% 0px',
      }
    );

    slides.forEach((slide) => slideObserver.observe(slide));
  }

  function openInvitation() {
    if (isOpened) return;
    isOpened = true;

    coverOverlay.classList.add('is-opened');
    document.body.classList.remove('is-locked');
    window.scrollTo(0, 0);

    if (audioToggleBtn) audioToggleBtn.classList.remove('is-hidden');
    if (slideDots) slideDots.classList.remove('is-hidden');
    if (scrollProgress) scrollProgress.classList.remove('is-hidden');

    initSlideObserver();
    initScrollEffects();

    // Trigger Slide 1 sequential entrance immediately after cover lifts
    setTimeout(() => {
      const firstSlide = document.getElementById('slide-1');
      if (firstSlide) firstSlide.classList.add('is-visible');
    }, 260);

    ambientMusic.start();
  }

  if (openBtn) {
    openBtn.addEventListener('click', openInvitation);
  }

  if (audioToggleBtn) {
    audioToggleBtn.addEventListener('click', () => {
      ambientMusic.toggle();
    });
  }

  /* =========================================================
     6. LIVE COUNTDOWN TIMER (Jumat, 18 Desember 2026)
  ========================================================= */
  function initCountdown() {
    const daysEl = document.getElementById('cdDays');
    const hoursEl = document.getElementById('cdHours');
    const minsEl = document.getElementById('cdMinutes');
    const secsEl = document.getElementById('cdSeconds');
    const statusEl = document.getElementById('countdownStatus');

    const pad = (num) => String(Math.max(0, num)).padStart(2, '0');

    function update() {
      const now = Date.now();
      const diff = WEDDING_TARGET - now;

      if (diff <= 0) {
        daysEl.textContent = '00';
        hoursEl.textContent = '00';
        minsEl.textContent = '00';
        secsEl.textContent = '00';
        if (statusEl) {
          statusEl.textContent = 'Alhamdulillah, Hari Bahagia Telah Tiba!';
        }
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      daysEl.textContent = pad(days);
      hoursEl.textContent = pad(hours);
      minsEl.textContent = pad(mins);

      const nextSec = pad(secs);
      if (secsEl.textContent !== nextSec) {
        secsEl.textContent = nextSec;
        secsEl.classList.remove('tick-pop');
        void secsEl.offsetWidth;
        secsEl.classList.add('tick-pop');
      }
    }

    update();
    setInterval(update, 1000);
  }

  /* =========================================================
     7. WEDDING GIFT COPY BUTTON
  ========================================================= */
  function initCopyGift() {
    const copyBtn = document.getElementById('copyAccountBtn');
    const copyBtnText = document.getElementById('copyBtnText');
    if (!copyBtn) return;

    copyBtn.addEventListener('click', async () => {
      const accountNo = copyBtn.dataset.copy || '522601027149531';
      let copied = false;

      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(accountNo);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (!copied) {
        const temp = document.createElement('textarea');
        temp.value = accountNo;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        }
        document.body.removeChild(temp);
      }

      if (copied) {
        if (copyBtnText) copyBtnText.textContent = 'Tersalin!';
        showToast('Nomor rekening BRI berhasil disalin');
        setTimeout(() => {
          if (copyBtnText) copyBtnText.textContent = 'Salin No. Rek';
        }, 2000);
      } else {
        showToast('Silakan salin manual: ' + accountNo);
      }
    });
  }

  /* =========================================================
     8. GUESTBOOK / PESAN & DOA (localStorage)
  ========================================================= */
  const DEFAULT_WISHES = [
    {
      name: 'Keluarga Besar Mempelai',
      status: 'Hadir',
      message:
        'Barakallahu lakuma wa baraka ‘alaikuma wa jama’a bainakuma fi khair. Semoga Dewi & Taufiq menjadi keluarga sakinah, mawaddah, warahmah.',
      time: 'Baru saja',
    },
    {
      name: 'Sahabat & Kerabat',
      status: 'Hadir',
      message:
        'Selamat menempuh hidup baru Dewi & Taufiq! Semoga lancar hingga hari H dan langgeng sampai surga.',
      time: 'Hari ini',
    },
  ];

  function loadWishes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [...DEFAULT_WISHES];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_WISHES];
    } catch {
      return [...DEFAULT_WISHES];
    }
  }

  function saveWishes(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  function formatRelativeTime(isoOrLabel) {
    if (!isoOrLabel || typeof isoOrLabel !== 'string') return 'Baru saja';
    const parsed = Date.parse(isoOrLabel);
    if (Number.isNaN(parsed)) return isoOrLabel;

    const diffSec = Math.floor((Date.now() - parsed) / 1000);
    if (diffSec < 60) return 'Baru saja';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} menit lalu`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour} jam lalu`;
    return new Date(parsed).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function renderWishes(list) {
    const listEl = document.getElementById('wishesList');
    const countEl = document.getElementById('wishesCount');
    if (!listEl) return;

    listEl.innerHTML = '';
    if (countEl) {
      countEl.textContent = `${list.length} Pesan`;
    }

    list.forEach((item, index) => {
      const card = document.createElement('article');
      card.className = 'wish-item';
      card.style.setProperty('--wish-i', String(index));

      const head = document.createElement('div');
      head.className = 'wish-item-head';

      const sender = document.createElement('span');
      sender.className = 'wish-sender';
      sender.textContent = item.name;

      const status = document.createElement('span');
      const statusLower = (item.status || '').toLowerCase();
      status.className = 'wish-status';
      if (statusLower === 'hadir') status.classList.add('hadir');
      if (statusLower.includes('tidak')) status.classList.add('tidak');
      status.textContent = item.status || 'Hadir';

      head.append(sender, status);

      const body = document.createElement('p');
      body.className = 'wish-body';
      body.textContent = item.message;

      const time = document.createElement('span');
      time.className = 'wish-time';
      time.textContent = formatRelativeTime(item.time);

      card.append(head, body, time);
      listEl.appendChild(card);
    });
  }

  function initWishesForm() {
    const form = document.getElementById('wishesForm');
    const statusSelect = document.getElementById('attendanceStatus');
    const messageInput = document.getElementById('wishMessage');
    if (!form) return;

    let wishes = loadWishes();
    renderWishes(wishes);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (senderNameInput?.value || '').trim();
      const status = statusSelect?.value || 'Hadir';
      const message = (messageInput?.value || '').trim();

      if (!name || !message) {
        showToast('Mohon lengkapi nama dan pesan Anda.');
        return;
      }

      const newWish = {
        name,
        status,
        message,
        time: new Date().toISOString(),
      };

      wishes = [newWish, ...wishes];
      saveWishes(wishes);
      renderWishes(wishes);

      if (messageInput) messageInput.value = '';
      showToast('Terima kasih atas doa dan ucapannya!');
    });
  }

  /* =========================================================
     9. FLOATING BOTANICAL PETALS
  ========================================================= */
  function initFloatingPetals() {
    const layer = document.getElementById('petalsLayer');
    if (!layer) return;

    const colors = [
      'rgba(137, 170, 208, 0.55)',
      'rgba(231, 207, 152, 0.5)',
      'rgba(255, 255, 255, 0.7)',
    ];

    const count = 14;
    for (let i = 0; i < count; i += 1) {
      const petal = document.createElement('span');
      petal.className = 'petal';
      const size = 8 + Math.random() * 8;
      petal.style.width = `${size}px`;
      petal.style.height = `${size * 1.25}px`;
      petal.style.left = `${Math.random() * 100}%`;
      petal.style.background = colors[i % colors.length];
      petal.style.setProperty('--drift', `${(Math.random() - 0.5) * 90}px`);
      petal.style.setProperty('--rot', `${160 + Math.random() * 240}deg`);
      petal.style.animationDuration = `${11 + Math.random() * 9}s`;
      petal.style.animationDelay = `${Math.random() * 10}s`;
      layer.appendChild(petal);
    }
  }

  function initClosingSparkles() {
    const container = document.getElementById('closingSparkles');
    if (!container) return;

    for (let i = 0; i < 18; i += 1) {
      const orb = document.createElement('span');
      orb.className = 'sparkle-orb';
      const size = 6 + Math.random() * 12;
      orb.style.width = `${size}px`;
      orb.style.height = `${size}px`;
      orb.style.left = `${15 + Math.random() * 70}%`;
      orb.style.setProperty('--sway', `${(Math.random() - 0.5) * 60}px`);
      orb.style.animationDuration = `${6 + Math.random() * 6}s`;
      orb.style.animationDelay = `${Math.random() * 6}s`;
      container.appendChild(orb);
    }
  }

  /* =========================================================
     BOOT
  ========================================================= */
  initGuestName();
  initSmoothAnchors();
  initCountdown();
  initCopyGift();
  initWishesForm();
  initFloatingPetals();
  initClosingSparkles();
})();
