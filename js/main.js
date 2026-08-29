/* ══════════════════════════════════════════════════════════════════
   LEONARDO DIAZ DELGADO — PRO-MAX ANIMATION & INTERACTION ENGINE
   AUTHENTIC STACKING SCROLL-JACKING DECK & COMPOSITOR ORCHESTRATION
   HIGH PERFORMANCE 60 FPS RUNTIME
   ══════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── 1. Theme Switcher (Dark / Light with LocalStorage & Transition) ── */
  (function initTheme() {
    const toggleBtn = document.getElementById('theme-toggle-btn');
    const themeIconDark = document.getElementById('theme-icon-dark');
    const themeIconLight = document.getElementById('theme-icon-light');

    const saved = localStorage.getItem('ldd-theme');
    const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
    const initialTheme = saved || (prefersLight ? 'light' : 'dark');

    function applyTheme(theme) {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('ldd-theme', theme);
      if (themeIconDark && themeIconLight) {
        themeIconDark.style.display = theme === 'dark' ? 'none' : 'block';
        themeIconLight.style.display = theme === 'dark' ? 'block' : 'none';
      }
    }
    applyTheme(initialTheme);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const cur = document.documentElement.getAttribute('data-theme') || 'dark';
        applyTheme(cur === 'dark' ? 'light' : 'dark');
      });
    }
  })();

  /* ── 2. Batch Scroll Scheduler (Single-rAF with Read/Write Phases) ── */
  const subs = [], reads = [];
  let queued = false;
  let scrollY = 0;
  let vh = window.innerHeight;
  let vw = window.innerWidth;
  const cache = new Map();
  let want = new Set(), prev = new Set();

  function onFrame() {
    queued = false;
    scrollY = window.scrollY || window.pageYOffset || 0;
    vh = window.innerHeight;
    vw = window.innerWidth;
    
    // Read Phase
    cache.clear();
    prev.forEach(el => {
      if (el && el.isConnected) cache.set(el, el.getBoundingClientRect());
    });
    want = new Set();

    for (let i = 0; i < reads.length; i++) {
      try { reads[i](); } catch (e) {}
    }

    // Write Phase
    for (let i = 0; i < subs.length; i++) {
      try { subs[i](); } catch (e) {}
    }
    prev = want;
  }

  function schedule() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(onFrame);
    }
  }

  window.Scroll = {
    add: function (fn) { subs.push(fn); schedule(); return fn; },
    addRead: function (fn) { reads.push(fn); schedule(); return fn; },
    rect: function (el) {
      if (!el) return { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 };
      let r = cache.get(el);
      if (!r) { r = el.getBoundingClientRect(); cache.set(el, r); }
      want.add(el);
      return r;
    },
    y: function () { return scrollY; },
    vh: function () { return vh; },
    vw: function () { return vw; },
    kick: schedule
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('load', schedule);

  /* ── 3. Smart Auto-Expanding Navbar with Precision Smooth Scrolling & Scrollspy ── */
  (function initSmartNav() {
    const pill = document.getElementById('nav-center-pill');
    const navLinks = document.querySelectorAll('.nav-link-item');
    if (!pill) return;

    let lastY = 0;
    let idleTimer = null;

    function expandNav() {
      pill.classList.remove('is-shrunk');
    }

    // Precision Anchor Scrolling
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', e => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;

        e.preventDefault();
        const targetId = href.substring(1);

        if (targetId === 'hero') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }

        const targetEl = document.getElementById(targetId);
        if (!targetEl) return;

        let targetTop = 0;
        const rect = targetEl.getBoundingClientRect();
        const curScroll = window.scrollY || window.pageYOffset || 0;

        if (targetId === 'capacidades') {
          // Point to top of Story / Capacidades intro curtain
          const storyEl = document.getElementById('story');
          if (storyEl) {
            targetTop = storyEl.getBoundingClientRect().top + curScroll;
          } else {
            targetTop = rect.top + curScroll - 40;
          }
        } else if (targetId === 'trabajos') {
          targetTop = rect.top + curScroll - 40;
        } else if (targetId === 'testimonios') {
          targetTop = rect.top + curScroll;
        } else if (targetId === 'lab') {
          targetTop = rect.top + curScroll - 40;
        } else if (targetId === 'contacto') {
          targetTop = rect.top + curScroll - 40;
        } else {
          targetTop = rect.top + curScroll;
        }

        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth'
        });

        // Update active class immediately on click
        navLinks.forEach(link => {
          link.classList.toggle('is-active', link.getAttribute('href') === href);
        });
      });
    });

    // Scrollspy & Smart Auto-Expansion on Scroll
    const sections = [
      { id: 'hero', el: document.getElementById('hero') },
      { id: 'capacidades', el: document.getElementById('story') || document.getElementById('capacidades') },
      { id: 'trabajos', el: document.getElementById('trabajos') },
      { id: 'testimonios', el: document.getElementById('testimonios') },
      { id: 'lab', el: document.getElementById('lab') },
      { id: 'contacto', el: document.getElementById('contacto') },
    ].filter(s => s.el);

    Scroll.add(() => {
      const curY = Scroll.y();
      const diff = curY - lastY;
      const vh = Scroll.vh();

      if (curY < 60) {
        expandNav();
      } else if (diff > 8) {
        pill.classList.add('is-shrunk');
      } else if (diff < -8) {
        expandNav();
      }

      lastY = curY;

      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        expandNav();
      }, 700);

      // Scrollspy active link detection
      let currentSection = 'hero';
      for (let i = sections.length - 1; i >= 0; i--) {
        const s = sections[i];
        const r = Scroll.rect(s.el);
        if (r.top <= vh * 0.45) {
          currentSection = s.id;
          break;
        }
      }

      navLinks.forEach(link => {
        const href = link.getAttribute('href');
        link.classList.toggle('is-active', href === `#${currentSection}`);
      });
    });
  })();

  /* ── 4. Interactive Custom Cursor & Sparkle Bursts ── */
  (function initCustomCursor() {
    const dot = document.querySelector('.cursor-dot');
    const ring = document.querySelector('.cursor-follower');
    if (!dot || !ring) return;

    let mouseX = window.innerWidth / 2, mouseY = window.innerHeight / 2;
    let ringX = mouseX, ringY = mouseY;

    window.addEventListener('mousemove', e => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      dot.style.transform = `translate(${mouseX}px, ${mouseY}px) translate(-50%, -50%)`;
    }, { passive: true });

    function renderRing() {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      ring.style.transform = `translate(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px) translate(-50%, -50%)`;
      requestAnimationFrame(renderRing);
    }
    renderRing();

    const hoverTargets = document.querySelectorAll('a, button, .project-tile, .showcase-card, .t-card-box, .spotify-player, .hero-sleek-player, .ios-vol-pill, .pgf-card, .pt-item');
    hoverTargets.forEach(el => {
      el.addEventListener('mouseenter', () => ring.classList.add('is-hovering'));
      el.addEventListener('mouseleave', () => ring.classList.remove('is-hovering'));
    });

    window.addEventListener('click', e => {
      for (let i = 0; i < 6; i++) {
        const p = document.createElement('div');
        p.className = 'sparkle-particle';
        const angle = (Math.PI * 2 * i) / 6 + (Math.random() * 0.4 - 0.2);
        const dist = 28 + Math.random() * 26;
        p.style.left = `${e.clientX}px`;
        p.style.top = `${e.clientY}px`;
        p.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        p.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 700);
      }
    });
  })();

  /* ── 5. Magnetic Interactive Buttons ── */
  (function initMagneticButtons() {
    const btns = document.querySelectorAll('.btn-whatsapp-big, .pgf-btn, .play-circle-lg, .nav-center-pill, .theme-toggle-btn');
    btns.forEach(btn => {
      btn.addEventListener('mousemove', e => {
        const rect = btn.getBoundingClientRect();
        const x = e.clientX - (rect.left + rect.width / 2);
        const y = e.clientY - (rect.top + rect.height / 2);
        btn.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px) scale(1.03)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'translate(0px, 0px) scale(1)';
      });
    });
  })();

  /* ── 6. Kinetic Letter Splitting & Word Scrambler ── */
  (function initWordRoll() {
    const WORDS = ['Escala', 'Automatiza', 'Rinde', 'Construye'];
    const host = document.getElementById('scramble');
    if (!host) return;

    let index = 0;
    const HOLD = 2400;
    const DUR = 450;
    const EASE = 'cubic-bezier(0.34, 1.56, 0.64, 1)';

    function makeWord(word) {
      const w = document.createElement('span');
      w.className = 'roll-word';
      for (const char of word) {
        const span = document.createElement('span');
        span.className = 'h-letter';
        span.textContent = char;
        w.appendChild(span);
      }
      return w;
    }

    document.querySelectorAll('.h-line.multidisciplinary').forEach(el => {
      const text = el.textContent.trim();
      const words = text.split(/\s+/);
      el.textContent = '';
      words.forEach((word, wIdx) => {
        const wordWrap = document.createElement('span');
        wordWrap.style.display = 'inline-block';
        wordWrap.style.whiteSpace = 'nowrap';
        for (const char of word) {
          const span = document.createElement('span');
          span.className = 'h-letter';
          span.textContent = char;
          wordWrap.appendChild(span);
        }
        el.appendChild(wordWrap);
        if (wIdx < words.length - 1) {
          el.appendChild(document.createTextNode(' '));
        }
      });
    });

    host.textContent = '';
    const track = document.createElement('span');
    track.className = 'roll';
    track.appendChild(makeWord(WORDS[0]));
    host.appendChild(track);

    function next() {
      const word = WORDS[(index + 1) % WORDS.length];
      track.appendChild(makeWord(word));
      const h = track.firstChild.getBoundingClientRect().height;
      track.style.transition = `transform ${DUR}ms ${EASE}`;
      requestAnimationFrame(() => {
        track.style.transform = `translateY(${-h}px)`;
      });

      function done(e) {
        if (e.propertyName !== 'transform') return;
        track.removeEventListener('transitionend', done);
        track.style.transition = 'none';
        track.style.transform = 'none';
        track.removeChild(track.firstChild);
        index = (index + 1) % WORDS.length;
        setTimeout(next, HOLD);
      }
      track.addEventListener('transitionend', done);
    }
    setTimeout(next, HOLD);
  })();

  /* ── 7. SPOTIFY / APPLE MUSIC ENGINE WITH DRAGGABLE FLOATING PLAYER ── */
  (function initMusicEngine() {
    const audio = document.getElementById('audio-track');
    if (!audio) return;

    audio.loop = true;

    // Hero Player Elements
    const heroPlayer = document.getElementById('hero-sleek-player');
    const heroPlayBtn = document.getElementById('hero-play-btn');
    const heroPlayIcon = document.getElementById('hero-play-icon');
    const heroPauseIcon = document.getElementById('hero-pause-icon');
    const heroPrevBtn = document.getElementById('hero-prev-btn');
    const heroNextBtn = document.getElementById('hero-next-btn');
    const heroShuffleBtn = document.getElementById('hero-shuffle-btn');
    const heroLoopBtn = document.getElementById('hero-loop-btn');
    const heroScrubBar = document.getElementById('hero-scrub-bar');
    const heroScrubFill = document.getElementById('hero-scrub-fill');
    const heroTCur = document.getElementById('hero-t-current');
    const heroTTot = document.getElementById('hero-t-total');

    // Docked Draggable Player Elements
    const dockPlayer = document.getElementById('spotify-player');
    const dockArt = document.getElementById('sp-album-art');
    const dockPlayBtn = document.getElementById('sp-play-btn');
    const dockPlayIcon = document.getElementById('sp-play-icon');
    const dockPauseIcon = document.getElementById('sp-pause-icon');
    const dockScrubBar = document.getElementById('sp-progress-wrap');
    const dockScrubFill = document.getElementById('sp-progress-fill');
    const dockTCur = document.getElementById('sp-t-current');
    const dockTTot = document.getElementById('sp-t-total');

    // Vertical iOS Volume Slider Elements
    const iosVolPill = document.getElementById('ios-vol-pill');
    const iosVolFill = document.getElementById('ios-vol-fill');
    const iosVolIcon = document.getElementById('ios-vol-icon');

    let isPlaying = false;
    let isScrubbing = false;
    let isVolDragging = false;
    let lastVolume = 0.8;

    const fmt = s => {
      if (isNaN(s) || !isFinite(s)) return '0:00';
      return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    };

    function setPlayState(playing) {
      isPlaying = playing;
      if (heroPlayIcon) heroPlayIcon.style.display = playing ? 'none' : 'block';
      if (heroPauseIcon) heroPauseIcon.style.display = playing ? 'block' : 'none';
      if (dockPlayer) dockPlayer.classList.toggle('is-playing', playing);
      if (dockArt) dockArt.classList.toggle('is-spinning', playing);
      if (dockPlayIcon) dockPlayIcon.style.display = playing ? 'none' : 'block';
      if (dockPauseIcon) dockPauseIcon.style.display = playing ? 'block' : 'none';
    }

    function togglePlay() {
      if (isPlaying) {
        audio.pause();
        setPlayState(false);
      } else {
        audio.play().then(() => {
          setPlayState(true);
        }).catch(e => console.log('Playback gesture needed', e));
      }
    }

    if (heroPlayBtn) heroPlayBtn.addEventListener('click', e => { e.stopPropagation(); togglePlay(); });
    if (dockPlayBtn) dockPlayBtn.addEventListener('click', e => { e.stopPropagation(); togglePlay(); });
    
    // Toggle Collapse state when clicking Album Art
    if (dockArt && dockPlayer) {
      dockArt.addEventListener('click', () => {
        dockPlayer.classList.toggle('is-collapsed');
      });
    }

    if (heroPrevBtn) heroPrevBtn.addEventListener('click', () => { audio.currentTime = 0; });
    if (heroNextBtn) heroNextBtn.addEventListener('click', () => {
      audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10);
    });

    if (heroShuffleBtn) {
      heroShuffleBtn.addEventListener('click', () => {
        heroShuffleBtn.classList.toggle('is-active');
      });
    }

    if (heroLoopBtn) {
      heroLoopBtn.classList.add('is-active');
      heroLoopBtn.addEventListener('click', () => {
        audio.loop = !audio.loop;
        heroLoopBtn.classList.toggle('is-active', audio.loop);
      });
    }

    audio.addEventListener('play', () => setPlayState(true));
    audio.addEventListener('pause', () => setPlayState(false));
    audio.addEventListener('ended', () => {
      if (audio.loop) {
        audio.currentTime = 0;
        audio.play();
      } else {
        setPlayState(false);
      }
    });

    function syncDuration() {
      const dur = audio.duration;
      if (dur && isFinite(dur)) {
        const text = fmt(dur);
        if (heroTTot) heroTTot.textContent = text;
        if (dockTTot) dockTTot.textContent = text;
      }
    }
    audio.addEventListener('loadedmetadata', syncDuration);
    audio.addEventListener('durationchange', syncDuration);

    function syncProgress(pct) {
      pct = Math.max(0, Math.min(1, pct));
      const dur = (audio.duration && isFinite(audio.duration)) ? audio.duration : 180;
      const curTime = fmt(pct * dur);

      if (heroScrubFill) heroScrubFill.style.width = `${pct * 100}%`;
      if (dockScrubFill) dockScrubFill.style.width = `${pct * 100}%`;
      if (heroTCur) heroTCur.textContent = curTime;
      if (dockTCur) dockTCur.textContent = curTime;
    }

    audio.addEventListener('timeupdate', () => {
      if (isScrubbing || !audio.duration || !isFinite(audio.duration)) return;
      syncProgress(audio.currentTime / audio.duration);
    });

    function bindScrubber(barEl) {
      if (!barEl) return;

      function seek(e) {
        const rect = barEl.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const pct = Math.max(0, Math.min(1, x / rect.width));
        syncProgress(pct);
        if (audio.duration && isFinite(audio.duration)) {
          audio.currentTime = pct * audio.duration;
        }
      }

      barEl.addEventListener('pointerdown', e => {
        e.stopPropagation();
        isScrubbing = true;
        barEl.setPointerCapture(e.pointerId);
        seek(e);
      });

      barEl.addEventListener('pointermove', e => {
        if (!isScrubbing) return;
        seek(e);
      });

      function end(e) {
        if (!isScrubbing) return;
        isScrubbing = false;
        try { barEl.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      barEl.addEventListener('pointerup', end);
      barEl.addEventListener('pointercancel', end);
    }

    bindScrubber(heroScrubBar);
    bindScrubber(dockScrubBar);

    // THINNER FIXED VERTICAL iOS VOLUME SLIDER
    if (iosVolPill && iosVolFill) {
      function setVol(pct) {
        pct = Math.max(0, Math.min(1, pct));
        audio.volume = pct;
        iosVolFill.style.height = `${pct * 100}%`;
        if (pct > 0) lastVolume = pct;
      }
      setVol(0.8);

      function updateVolVertical(e) {
        const rect = iosVolPill.getBoundingClientRect();
        const yFromBottom = rect.bottom - e.clientY;
        const pct = yFromBottom / rect.height;
        setVol(pct);
      }

      iosVolPill.addEventListener('pointerdown', e => {
        isVolDragging = true;
        iosVolPill.setPointerCapture(e.pointerId);
        updateVolVertical(e);
      });

      iosVolPill.addEventListener('pointermove', e => {
        if (!isVolDragging) return;
        updateVolVertical(e);
      });

      function endVol(e) {
        if (!isVolDragging) return;
        isVolDragging = false;
        try { iosVolPill.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      iosVolPill.addEventListener('pointerup', endVol);
      iosVolPill.addEventListener('pointercancel', endVol);

      if (iosVolIcon) {
        iosVolIcon.addEventListener('click', () => {
          if (audio.volume > 0) {
            setVol(0);
          } else {
            setVol(lastVolume || 0.8);
          }
        });
      }
    }

    // STRICT CLEAN PLAYER TRANSITION (ZERO DUPLICATE CONFLICTS)
    Scroll.add(() => {
      const y = Scroll.y();
      const heroThreshold = Scroll.vh() * 0.45;

      if (y < heroThreshold) {
        if (heroPlayer) {
          heroPlayer.style.opacity = '1';
          heroPlayer.style.pointerEvents = 'auto';
        }
        if (dockPlayer) {
          dockPlayer.classList.remove('is-docked');
          dockPlayer.style.opacity = '0';
          dockPlayer.style.visibility = 'hidden';
          dockPlayer.style.pointerEvents = 'none';
          dockPlayer.style.left = '';
          dockPlayer.style.top = '';
          dockPlayer.style.bottom = '';
          dockPlayer.style.right = '';
        }
      } else {
        if (heroPlayer) {
          heroPlayer.style.opacity = '0';
          heroPlayer.style.pointerEvents = 'none';
        }
        if (dockPlayer) {
          dockPlayer.classList.add('is-docked');
          dockPlayer.style.opacity = '1';
          dockPlayer.style.visibility = 'visible';
          dockPlayer.style.pointerEvents = 'auto';
        }
      }
    });

    // DRAGGABLE MUSIC PLAYER ENGINE (CAN BE MOVED ANYWHERE ON SCREEN)
    if (dockPlayer) {
      let isDragging = false;
      let startX = 0, startY = 0;
      let initLeft = 0, initTop = 0;

      dockPlayer.addEventListener('pointerdown', e => {
        if (e.target.closest('button, .sp-progress-wrap')) return;
        
        isDragging = true;
        dockPlayer.classList.add('is-dragging');
        
        const rect = dockPlayer.getBoundingClientRect();
        initLeft = rect.left;
        initTop = rect.top;
        startX = e.clientX;
        startY = e.clientY;

        dockPlayer.style.bottom = 'auto';
        dockPlayer.style.right = 'auto';
        dockPlayer.style.left = `${initLeft}px`;
        dockPlayer.style.top = `${initTop}px`;

        dockPlayer.setPointerCapture(e.pointerId);
      });

      dockPlayer.addEventListener('pointermove', e => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        let newLeft = initLeft + dx;
        let newTop = initTop + dy;

        const maxL = window.innerWidth - dockPlayer.offsetWidth - 16;
        const maxT = window.innerHeight - dockPlayer.offsetHeight - 16;
        newLeft = Math.max(16, Math.min(maxL, newLeft));
        newTop = Math.max(16, Math.min(maxT, newTop));

        dockPlayer.style.left = `${newLeft}px`;
        dockPlayer.style.top = `${newTop}px`;
      });

      function stopDrag(e) {
        if (!isDragging) return;
        isDragging = false;
        dockPlayer.classList.remove('is-dragging');
        try { dockPlayer.releasePointerCapture(e.pointerId); } catch (_) {}
      }

      dockPlayer.addEventListener('pointerup', stopDrag);
      dockPlayer.addEventListener('pointercancel', stopDrag);
    }
  })();

  /* ── 8. STACKING SCROLL-JACKING DECK & SHADE ORCHESTRATION ── */
  (function initScrollJackingStack() {
    const heroContent = document.getElementById('hero-content');
    const hero = document.getElementById('hero');
    const fw = document.querySelector('.featured-work');
    const showcase = document.querySelector('.showcase-section');
    const testi = document.querySelector('.testimonials');
    const lab = document.querySelector('.playground-section');
    const contact = document.querySelector('.contact-section');

    function createShade(parent) {
      if (!parent) return null;
      const shade = document.createElement('div');
      shade.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;z-index:99;transition:opacity 0.05s linear;';
      parent.appendChild(shade);
      return shade;
    }

    const fwShade = createShade(fw);
    const scShade = createShade(showcase);
    const testiShade = createShade(testi);
    const labShade = createShade(lab);

    function updatePins() {
      const vh = window.innerHeight;
      [fw, showcase, testi, lab].forEach(sec => {
        if (!sec) return;
        const h = sec.offsetHeight;
        sec.style.top = `${Math.min(0, vh - h)}px`;
      });
    }

    window.addEventListener('resize', updatePins, { passive: true });
    setTimeout(updatePins, 100);
    window.addEventListener('load', updatePins, { passive: true });
    updatePins();

    function ease(t) {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    }

    Scroll.add(() => {
      const vh = Scroll.vh();
      const sy = Scroll.y();

      // 1. Hero Content Scale Down
      if (heroContent) {
        const heroH = hero ? hero.offsetHeight : vh;
        const progress = Math.min(Math.max(sy / (heroH * 0.8), 0), 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const scale = 1 - eased * 0.12;
        heroContent.style.transform = `scale(${scale.toFixed(4)})`;
      }

      // Shade fw as showcase slides over
      if (fwShade && showcase) {
        const top = Scroll.rect(showcase).top;
        const p = ease((vh - top) / vh);
        fwShade.style.opacity = (0.45 * p).toFixed(3);
      }

      // 2. Showcase Shade as Testimonials slides over
      if (scShade && testi) {
        const top = Scroll.rect(testi).top;
        const p = ease((vh - top) / vh);
        scShade.style.opacity = (0.45 * p).toFixed(3);
      }

      // 3. Testimonials Fan & Shade as Lab slides over
      if (testi) {
        const tRect = Scroll.rect(testi);
        const pSpread = ease((vh * 0.6 - tRect.top) / (vh * 0.6));
        const cardsWrap = testi.querySelector('.t-grid-cards');
        if (cardsWrap) {
          cardsWrap.style.setProperty('--spread', pSpread.toFixed(3));
        }

        if (testiShade && lab) {
          const top = Scroll.rect(lab).top;
          const p = ease((vh - top) / vh);
          testiShade.style.opacity = (0.45 * p).toFixed(3);
        }
      }

      // 4. Lab Shade as Contact slides over
      if (labShade && contact) {
        const top = Scroll.rect(contact).top;
        const p = ease((vh - top) / vh);
        labShade.style.opacity = (0.45 * p).toFixed(3);
      }
    });
  })();

  /* ── 9. Curtain Manifesto: Line-by-Line Lighting ── */
  (function initIntroLines() {
    const container = document.querySelector('.intro-copy');
    if (!container) return;
    const paras = Array.from(container.querySelectorAll('.intro-type'));

    function splitLines(p) {
      if (p.dataset.orig === undefined) p.dataset.orig = p.textContent;
      const tokens = p.dataset.orig.split(/(\s+)/);
      p.innerHTML = '';
      const spans = tokens.map(t => {
        const s = document.createElement('span');
        s.textContent = t;
        p.appendChild(s);
        return s;
      });

      const lines = [];
      let cur = null, curTop = null;
      spans.forEach(s => {
        const top = s.offsetTop;
        if (curTop === null || top !== curTop) {
          cur = [];
          lines.push(cur);
          curTop = top;
        }
        cur.push(s.textContent);
      });

      p.innerHTML = '';
      return lines.map(words => {
        const line = document.createElement('span');
        line.className = 'tw-line';
        line.textContent = words.join('').trim() + ' ';
        p.appendChild(line);
        return line;
      });
    }

    let lines = [];
    function build() {
      lines = [];
      paras.forEach(p => splitLines(p).forEach(l => lines.push(l)));
    }
    build();

    function apply() {
      const vh = Scroll.vh();
      const top = Scroll.rect(container).top;
      const start = vh * 0.90;
      const end = vh * 0.28;
      let progress = (start - top) / (start - end);
      progress = Math.max(0, Math.min(1, progress));

      const n = lines.length;
      lines.forEach((line, i) => {
        const threshold = (i + 1) / (n + 1);
        line.classList.toggle('is-in', progress >= threshold);
      });
    }

    Scroll.add(apply);
    window.addEventListener('resize', () => { build(); apply(); }, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => { build(); apply(); });
    }
  })();

  /* ── 10. Scroll-Driven Paper Plane Decoration ── */
  (function initPaperPlane() {
    const section = document.querySelector('.featured-work');
    const sky = document.querySelector('.sky-band');
    const blurb = document.querySelector('.intro-copy');
    const fly = document.querySelector('.plane-fly');
    const sprite = document.querySelector('.plane-sprite');
    const trail = document.getElementById('planeTrailPath');
    const maskPath = document.getElementById('planeTrailMaskPath');
    const motion = document.getElementById('planeMotionPath');
    if (!section || !sky || !blurb || !fly || !sprite || !trail || !maskPath || !motion) return;

    const PLANE_OFFSET = -31;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ARC = {
      start: [210, 110],
      curves: [
        [[110, 200], [70, 325], [88, 410]],
        [[103, 488], [192, 528], [255, 555]],
      ],
      end: [255, 555],
    };

    const FBLURB = { x: 220.55, y: 309.10, w: 998.90 };
    const FSEGS = [
      {
        start: [1225.13, 513.64],
        curves: [
          [[1400.53, 571.05], [1408.85, 837.58], [1177.29, 928.23]],
        ],
      },
      {
        start: [526.52, 944.19],
        curves: [
          [[343.31, 950.48], [-12.06, 1108.03], [114.41, 1503.23]],
          [[181.77, 1632.30], [428.30, 1799.06], [685.18, 1627.94]],
          [[1049.72, 1385.11], [1402.93, 1429.16], [1402.93, 1762.04]],
          [[1402.93, 2099.40], [1089.39, 2154.92], [826.84, 2073.70]],
          [[564.30, 1992.48], [279.26, 1966.17], [203.54, 2255.02]],
          [[123.17, 2561.61], [552.97, 2708.34], [800.40, 2549.68]],
          [[1047.84, 2391.02], [1393.48, 2589.34], [1253.71, 2887.78]],
        ],
      },
    ];

    const norm = v => {
      const m = Math.hypot(v[0], v[1]) || 1;
      return [v[0] / m, v[1] / m];
    };

    function makeSeg(pts) {
      const fmt = p => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      let d = `M ${fmt(pts.start)}`;
      for (const c of pts.curves) d += ` C ${fmt(c[0])} ${fmt(c[1])} ${fmt(c[2])}`;
      const last = pts.curves[pts.curves.length - 1];
      return {
        start: pts.start, end: last[2],
        startTan: norm([pts.curves[0][0][0] - pts.start[0], pts.curves[0][0][1] - pts.start[1]]),
        endTan: norm([last[2][0] - last[1][0], last[2][1] - last[1][1]]),
        d,
      };
    }

    let curW = 1440, curH = 3021, pathTopY = 0, pathBotY = 0;
    let SEGS = [], motionLen = 0, visLen = 0;

    function setupGeometry() {
      const f = section.getBoundingClientRect();
      const sk = sky.getBoundingClientRect();
      if (!f || !sk) return;
      fly.style.top = (sk.top - f.top) + 'px';
      fly.style.height = (f.bottom - sk.top) + 'px';
    }

    function buildPath() {
      const f = section.getBoundingClientRect();
      const sk = sky.getBoundingClientRect();
      const bl = blurb.getBoundingClientRect();
      curW = fly.clientWidth;
      curH = f.bottom - sk.top;
      trail.closest('svg').setAttribute('viewBox', `0 0 ${curW} ${curH}`);

      const dx = (bl.left + 26) - ARC.end[0];
      const dy = (bl.top - sk.top - 33) - ARC.end[1];
      const A = pt => [pt[0] + dx, pt[1] + dy];

      const s = bl.width / FBLURB.w;
      const F = pt => [
        bl.left + (pt[0] - FBLURB.x) * s,
        (bl.top - sk.top) + (pt[1] - FBLURB.y) * s,
      ];

      const segs = [];
      segs.push(makeSeg({ start: A(ARC.start), curves: ARC.curves.map(c => c.map(A)) }));
      for (const fs of FSEGS) segs.push(makeSeg({ start: F(fs.start), curves: fs.curves.map(c => c.map(F)) }));

      const visD = segs.map(sg => sg.d).join(' ');
      trail.setAttribute('d', visD);

      let motionD = segs[0].d;
      motion.setAttribute('d', motionD);
      let accM = motion.getTotalLength();
      segs[0].mStart = 0; segs[0].mEnd = accM;
      segs[0].vStart = 0; segs[0].vEnd = accM;

      for (let i = 1; i < segs.length; i++) {
        const prev = segs[i - 1], cur = segs[i];
        const span = Math.hypot(cur.start[0] - prev.end[0], cur.start[1] - prev.end[1]) * 0.4;
        const b1 = [prev.end[0] + prev.endTan[0] * span, prev.end[1] + prev.endTan[1] * span];
        const b2 = [cur.start[0] - cur.startTan[0] * span, cur.start[1] - cur.startTan[1] * span];
        const bridgeD = ` C ${b1[0].toFixed(1)} ${b1[1].toFixed(1)} ${b2[0].toFixed(1)} ${b2[1].toFixed(1)} ${cur.start[0].toFixed(1)} ${cur.start[1].toFixed(1)}`;
        motion.setAttribute('d', motionD + bridgeD);
        const afterBridge = motion.getTotalLength();
        motionD += bridgeD + cur.d.replace(/^M[^C]*/, '');
        motion.setAttribute('d', motionD);
        const afterSeg = motion.getTotalLength();
        cur.mStart = afterBridge; cur.mEnd = afterSeg;
        cur.vStart = prev.vEnd;   cur.vEnd = prev.vEnd + (afterSeg - afterBridge);
        accM = afterSeg;
      }
      motionLen = motion.getTotalLength();
      visLen = trail.getTotalLength();
      maskPath.setAttribute('d', motionD);
      maskPath.style.strokeDasharray = motionLen;
      SEGS = segs;

      const bb = motion.getBBox();
      pathTopY = bb.y; pathBotY = bb.y + bb.height;
    }

    let lastMd = null, lastAppear = null, lastFade = 1;
    function update() {
      const sk = Scroll.rect(sky);
      const vh = Scroll.vh();
      const scrolled = Scroll.y();
      const topVp = sk.top + pathTopY;
      const botVp = sk.top + pathBotY;

      let p = (vh * 0.5 - topVp) / (botVp - topVp);
      p = Math.max(0, Math.min(1, p));
      if (reduce) p = 1;

      const md = p * motionLen;
      const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
      const appearNow = reduce ? 1 : ease(scrolled / (vh * 0.95));

      if (md === lastMd && appearNow === lastAppear) return;
      const mdChanged = md !== lastMd;
      lastAppear = appearNow;

      if (!mdChanged) { sprite.style.opacity = lastFade * appearNow; return; }
      lastMd = md;

      let opacity = 1;
      for (let i = 1; i < SEGS.length; i++) {
        const pv = SEGS[i - 1], sg = SEGS[i];
        if (md > pv.mEnd && md < sg.mStart) {
          const bp = (md - pv.mEnd) / (sg.mStart - pv.mEnd);
          opacity = Math.max(1 - ease(bp / 0.4), ease((bp - 0.6) / 0.4));
          break;
        }
      }
      lastFade = opacity;

      const pt = motion.getPointAtLength(md);
      const pA = motion.getPointAtLength(Math.max(0, md - 1));
      const pB = motion.getPointAtLength(Math.min(motionLen, md + 1));
      const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x) * 180 / Math.PI;

      maskPath.style.strokeDashoffset = motionLen - md;
      sprite.style.opacity = opacity * appearNow;
      sprite.style.transform = `translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px) translate(-50%, -50%) rotate(${ang + PLANE_OFFSET}deg)`;
    }

    function rebuild() {
      if (!section.offsetHeight || !fly.clientWidth) return;
      lastMd = lastAppear = null;
      setupGeometry(); buildPath(); update();
    }

    Scroll.add(update);
    window.addEventListener('resize', rebuild);
    window.addEventListener('load', rebuild);
  })();

  /* ── 11. Project Tiles: Scrub Scale on Scroll ── */
  (function initTileScrub() {
    const rows = Array.from(document.querySelectorAll('.tiles-row'));
    if (!rows.length) return;

    const ease = t => {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    };

    function updateTiles() {
      const vh = Scroll.vh();
      const start = vh * 0.95;
      const end = vh * 0.45;

      rows.forEach(row => {
        const top = Scroll.rect(row).top;
        const progress = ease((start - top) / (start - end));
        row.style.setProperty('--reveal', progress.toFixed(4));
      });
    }

    Scroll.add(updateTiles);
  })();

  /* ── 12. 3D COVERFLOW LAB (WITH VIDEO VIEWPORT CULLING) ── */
  (function initCoverflow() {
    const stage = document.getElementById('pgf-stage');
    const track = document.getElementById('pgf-track');
    const prevBtn = document.getElementById('pgf-prev');
    const nextBtn = document.getElementById('pgf-next');
    if (!stage || !track) return;

    const ITEMS = [
      { src: 'assets/playground/pg-fitflow-card.mp4', title: 'Plataforma de FinTech', desc: 'Panel interactivo de alta velocidad' },
      { src: 'assets/playground/pg-neon-factory.mp4', title: 'Pipeline de IA & RAG', desc: 'Base de conocimiento vectorial' },
      { src: 'assets/playground/pg-burger.mp4', title: 'Microservicios Desacoplados', desc: 'Arquitectura modular distribuida' },
      { src: 'assets/playground/pg-light-streaks.mp4', title: 'Motor WebGL 60 FPS', desc: 'Shaders y gráficos en tiempo real' },
      { src: 'assets/playground/pg-gradient-sphere.mp4', title: 'Agente Autónomo de Soporte', desc: 'Integración LLM privada' },
    ];

    const N = ITEMS.length;
    let active = 0;
    track.innerHTML = '';

    const cards = ITEMS.map((d, i) => {
      const card = document.createElement('div');
      card.className = 'pgf-card';
      card.innerHTML = `
        <div class="pgf-card-media">
          <video src="${d.src}" loop muted playsinline></video>
        </div>
        <div class="pgf-card-info">
          <div class="pgf-card-title">${d.title}</div>
          <div class="pgf-card-desc">${d.desc}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        active = i;
        layout();
      });
      track.appendChild(card);
      return card;
    });

    let isLabInView = false;
    const labSection = document.getElementById('lab');
    if ('IntersectionObserver' in window && labSection) {
      const observer = new IntersectionObserver(entries => {
        isLabInView = entries[0].isIntersecting;
        syncVideos();
      }, { threshold: 0.1 });
      observer.observe(labSection);
    }

    function syncVideos() {
      cards.forEach((card, i) => {
        const vid = card.querySelector('video');
        if (!vid) return;
        if (isLabInView && i === active) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      });
    }

    function layout() {
      const isMobile = window.innerWidth <= 768;
      const rot = isMobile ? 32 : 38;
      const visible = isMobile ? 1 : 2;

      cards.forEach((card, i) => {
        let off = i - active;
        if (off > N / 2) off -= N;
        if (off < -N / 2) off += N;
        const abs = Math.abs(off);
        const dir = off < 0 ? -1 : (off > 0 ? 1 : 0);

        if (abs > visible) {
          card.style.opacity = '0';
          card.style.pointerEvents = 'none';
          card.style.transform = `translateX(${dir * 380}px) translateZ(-400px) rotateY(${-dir * rot}deg)`;
          card.classList.remove('is-active');
        } else if (abs === 0) {
          card.style.opacity = '1';
          card.style.pointerEvents = 'auto';
          card.style.transform = `translateX(0px) translateZ(60px) rotateY(0deg)`;
          card.classList.add('is-active');
        } else {
          card.style.opacity = (1 - abs * 0.35).toFixed(2);
          card.style.pointerEvents = 'auto';
          card.style.transform = `translateX(${dir * (isMobile ? 160 : 230)}px) translateZ(-${abs * 120}px) rotateY(${-dir * rot}deg)`;
          card.classList.remove('is-active');
        }
      });
      syncVideos();
    }

    if (prevBtn) prevBtn.addEventListener('click', () => { active = (active - 1 + N) % N; layout(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { active = (active + 1) % N; layout(); });

    let startX = 0, isDragging = false;
    stage.addEventListener('mousedown', e => { startX = e.clientX; isDragging = true; });
    window.addEventListener('mouseup', e => {
      if (!isDragging) return;
      isDragging = false;
      const diff = e.clientX - startX;
      if (diff > 40) active = (active - 1 + N) % N;
      else if (diff < -40) active = (active + 1) % N;
      layout();
    });

    stage.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', e => {
      const diff = e.changedTouches[0].clientX - startX;
      if (diff > 40) active = (active - 1 + N) % N;
      else if (diff < -40) active = (active + 1) % N;
      layout();
    }, { passive: true });

    layout();

    // ── Airplane Scroll Logic ──
    const plane = document.getElementById('lab-plane');
    const scrub = document.querySelector('.lab-scrub');
    if (plane && labSection && scrub) {
      Scroll.add(() => {
        const scrubRect = Scroll.rect(scrub);
        const vh = Scroll.vh();
        const vw = document.body.clientWidth;

        // Progress p goes from 0 to 1 as the scrub spacer enters and fully scrolls past the viewport
        let p = (vh - scrubRect.top) / (scrubRect.height + vh);
        
        if (p < -0.1 || p > 1.1) {
          plane.style.opacity = '0';
          return;
        }
        
        p = Math.max(0, Math.min(1, p));
        
        // Fade in and out at edges
        if (p < 0.1) {
          plane.style.opacity = (p / 0.1).toFixed(2);
        } else if (p > 0.9) {
          plane.style.opacity = ((1 - p) / 0.1).toFixed(2);
        } else {
          plane.style.opacity = '1';
        }
        
        // Path math
        const x = -150 + (vw + 300) * p;
        const y = Math.sin(p * Math.PI * 2) * 140; // Sine wave altitude
        
        // Tangent angle
        const dx = vw + 300;
        const dy = Math.cos(p * Math.PI * 2) * 140 * Math.PI * 2;
        const angle = (Math.atan2(dy, dx) * 180 / Math.PI) - 31; // -31 deg intrinsic SVG offset

        plane.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg)`;
      });
    }
  })();

  /* ── 13. 3D Card Tilt with Specular Glare Follow ── */
  (function init3DTilt() {
    const cards = document.querySelectorAll('.project-tile, .showcase-card, .t-card-box');

    cards.forEach(card => {
      let bounds;
      let isHovered = false;

      function update(e) {
        if (!bounds) bounds = card.getBoundingClientRect();
        const x = e.clientX - bounds.left;
        const y = e.clientY - bounds.top;
        const centerX = bounds.width / 2;
        const centerY = bounds.height / 2;
        const percentX = (x - centerX) / centerX;
        const percentY = (y - centerY) / centerY;

        const rotateX = -percentY * 4;
        const rotateY = percentX * 4;

        card.style.setProperty('--mouse-x', `${x}px`);
        card.style.setProperty('--mouse-y', `${y}px`);
        card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
      }

      card.addEventListener('mouseenter', () => {
        isHovered = true;
        bounds = card.getBoundingClientRect();
        card.style.transition = 'transform 0.1s ease-out, border-color 0.3s ease, box-shadow 0.3s ease';
      });

      card.addEventListener('mousemove', e => {
        if (isHovered) requestAnimationFrame(() => update(e));
      });

      card.addEventListener('mouseleave', () => {
        isHovered = false;
        bounds = null;
        card.style.transition = 'transform 0.5s cubic-bezier(0.16, 1, 0.3, 1), border-color 0.3s ease, box-shadow 0.3s ease';
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0)';
      });
    });
  })();

  /* ── 14. Interactive Contact Scope Selector & WhatsApp URL Generator ── */
  (function initScopePicker() {
    const radios = document.querySelectorAll('input[name="projectType"]');
    const waBtn = document.getElementById('contact-wa-btn');
    if (!radios.length || !waBtn) return;

    let selectedScope = document.querySelector('input[name="projectType"]:checked')?.value || 'Web App';

    function updateWhatsAppUrl() {
      const msg = `Hola Leonardo, me gustaría cotizar / desarrollar: *${selectedScope}* para mi negocio.`;
      waBtn.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    }

    radios.forEach(radio => {
      radio.addEventListener('change', (e) => {
        selectedScope = e.target.value;
        updateWhatsAppUrl();
      });
    });
    updateWhatsAppUrl();
  })();

})();
