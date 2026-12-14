/* ==========================================================================
   Tak's Pocket — App & EmulatorJS (Gambatte GBC Core) Controller
   ========================================================================== */

(function () {
  'use strict';

  const SHELL_ACCENTS = {
    volt: '#f5d800',
    inferno: '#f04e23',
    wave: '#17b8a6',
    bubblegum: '#f06eaa',
    leaf: '#2db85c',
    midnight: '#f5b800',
  };

  // DOM Elements
  const els = {
    body: document.body,
    brandHome: document.getElementById('brand-home'),
    shellSwatches: document.querySelectorAll('.shell-swatch'),
    localRomInput: document.getElementById('local-rom-input'),

    // Shelf View
    shelfView: document.getElementById('shelf-view'),
    genreFilters: document.getElementById('genre-filters'),
    cartridgeGrid: document.getElementById('cartridge-grid'),

    // Player View
    playerView: document.getElementById('player-view'),
    btnBackShelf: document.getElementById('btn-back-shelf'),
    cartSwitcher: document.getElementById('cart-switcher'),
    btnPrevCart: document.getElementById('btn-prev-cart'),
    cartSelect: document.getElementById('cart-select'),
    btnNextCart: document.getElementById('btn-next-cart'),
    btnShare: document.getElementById('btn-share'),
    btnPostX: document.getElementById('btn-post-x'),
    btnReset: document.getElementById('btn-reset'),
    btnLcdGrid: document.getElementById('btn-lcd-grid'),
    btnFullscreen: document.getElementById('btn-fullscreen'),

    // Screenshot Lightbox
    shotLightbox: document.getElementById('shot-lightbox'),
    shotLightboxImg: document.getElementById('shot-lightbox-img'),
    shotLightboxCaption: document.getElementById('shot-lightbox-caption'),
    shotLightboxClose: document.getElementById('shot-lightbox-close'),

    // Handheld
    insertedCartLabel: document.getElementById('inserted-cart-label'),
    powerLed: document.getElementById('power-led'),
    lcdFrame: document.getElementById('lcd-frame'),
    emulatorFrame: document.getElementById('emulator-frame'),
    lcdPixelGrid: document.getElementById('lcd-pixel-grid'),
    statusToast: document.getElementById('status-toast'),
    gbButtons: document.querySelectorAll('[data-gb-btn]'),

    // Booklet
    bookletLeft: document.getElementById('booklet-left'),
    detailCover: document.getElementById('detail-cover'),
    detailGenre: document.getElementById('detail-genre'),
    detailYear: document.getElementById('detail-year'),
    detailStatus: document.getElementById('detail-status'),
    detailTitle: document.getElementById('detail-title'),
    detailTagline: document.getElementById('detail-tagline'),
    detailDescription: document.getElementById('detail-description'),
    detailNotes: document.getElementById('detail-notes'),
    detailTags: document.getElementById('detail-tags'),
    detailScreenshotsSection: document.getElementById('detail-screenshots-section'),
    detailScreenshots: document.getElementById('detail-screenshots'),
    detailControlsSection: document.getElementById('detail-controls-section'),
    detailControls: document.getElementById('detail-controls'),
    btnDownloadRom: document.getElementById('btn-download-rom'),

    // Hover Preview Popover
    hoverPreview: document.getElementById('hover-preview'),
    hpScreenWrap: document.getElementById('hp-screen-wrap'),
    hpScreenshot: document.getElementById('hp-screenshot'),
    hpCounter: document.getElementById('hp-counter'),
    hpDots: document.getElementById('hp-dots'),
    hpGenre: document.getElementById('hp-genre'),
    hpYear: document.getElementById('hp-year'),
    hpStatus: document.getElementById('hp-status'),
    hpTitle: document.getElementById('hp-title'),
    hpDesc: document.getElementById('hp-desc'),
    hpControls: document.getElementById('hp-controls'),
  };

  const DEFAULT_TITLE = document.title;
  const LIVE_SITE_BASE = 'https://takjohn.github.io/taks-pocket';

  function getGameShareUrl(gameId) {
    const isLocalHost =
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.protocol === 'file:';
    if (isLocalHost) {
      return `${LIVE_SITE_BASE}/play/${encodeURIComponent(gameId)}/`;
    }
    return new URL(`./play/${encodeURIComponent(gameId)}/`, window.location.href).href;
  }

  // App State
  const state = {
    games: [],
    activeGenre: 'All',
    currentGame: null,
    currentRomUrl: null,
    activeBlobUrl: null,
    toastTimer: null,
    hoverTimer: null,
    hoverSlideIndex: 0,
    hoverGameId: null,
  };

  // =========================================================================
  // Initialization
  // =========================================================================
  async function init() {
    initShellPicker();
    initToolbarControls();
    initShellButtonBridge();
    initEmulatorMessages();
    initLocalRomUpload();
    initScreenshotLightbox();

    await loadGamesCatalog();
    handleHashRoute();
    window.addEventListener('hashchange', handleHashRoute);
    window.addEventListener('scroll', hideHoverPreview, { passive: true });
    window.addEventListener('resize', hideHoverPreview, { passive: true });
  }

  // =========================================================================
  // ModRetro Shell Colorway Picker
  // =========================================================================
  function initShellPicker() {
    const saved = localStorage.getItem('taks-pocket-shell') || 'volt';
    setShellColor(saved, false);

    els.shellSwatches.forEach((swatch) => {
      swatch.addEventListener('click', () => {
        setShellColor(swatch.dataset.shell, true);
      });
    });
  }

  function setShellColor(shell, persist = true) {
    els.body.dataset.shell = shell;
    els.shellSwatches.forEach((s) => {
      s.classList.toggle('active', s.dataset.shell === shell);
    });
    if (persist) {
      localStorage.setItem('taks-pocket-shell', shell);
    }
  }

  // =========================================================================
  // Load Games Catalog & Render Shelf
  // =========================================================================
  async function loadGamesCatalog(attempt = 1) {
    try {
      const res = await fetch(`./games.json?v=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      state.games = await res.json();
    } catch (err) {
      if (attempt < 3) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
        return loadGamesCatalog(attempt + 1);
      }
      console.error('Failed to load games.json:', err);
      state.games = [];
      els.cartridgeGrid.innerHTML = `
        <div style="grid-column: 1 / -1; padding: 24px; background: #fff; border: 2px solid #1b1d24; border-radius: 16px;">
          <strong>Could not load games.json.</strong> If you opened <code>index.html</code> directly via <code>file://</code>,
          run a local server (e.g. <code>python3 -m http.server</code>) or publish to GitHub Pages.
        </div>
      `;
      return;
    }

    renderGenreFilters();
    renderCartridgeGrid();
    populateCartSwitcher();
  }

  function populateCartSwitcher() {
    els.cartSelect.innerHTML = '';
    state.games.forEach((g) => {
      const opt = document.createElement('option');
      opt.value = g.id;
      opt.textContent = g.title;
      els.cartSelect.appendChild(opt);
    });
  }

  function renderGenreFilters() {
    const genres = ['All', ...new Set(state.games.map((g) => g.genre).filter(Boolean))];
    els.genreFilters.innerHTML = '';

    // Hide filter bar automatically when all games share a single genre
    if (genres.length <= 2) {
      els.genreFilters.classList.add('hidden');
      return;
    }
    els.genreFilters.classList.remove('hidden');

    genres.forEach((genre) => {
      const btn = document.createElement('button');
      btn.className = 'filter-pill' + (genre === state.activeGenre ? ' active' : '');
      btn.textContent = genre;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', genre === state.activeGenre ? 'true' : 'false');
      btn.addEventListener('click', () => {
        state.activeGenre = genre;
        renderGenreFilters();
        renderCartridgeGrid();
      });
      els.genreFilters.appendChild(btn);
    });
  }

  function renderCartridgeGrid() {
    els.cartridgeGrid.innerHTML = '';
    const filtered =
      state.activeGenre === 'All'
        ? state.games
        : state.games.filter(
            (g) =>
              g.genre === state.activeGenre ||
              (Array.isArray(g.tags) && g.tags.includes(state.activeGenre))
          );

    filtered.forEach((game) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'game-card';
      card.setAttribute('aria-label', `Play ${game.title}`);
      const statusBadge = game.status
        ? `<span class="status-pill">${escapeHtml(game.status)}</span>`
        : '';
      card.innerHTML = `
        <div class="cover-stage">
          <img src="${escapeAttr(game.cover)}" alt="${escapeAttr(game.title)} cover art" loading="lazy" />
          ${statusBadge}
          <span class="play-hover-pill">&#9654; PLAY</span>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span class="card-genre">${escapeHtml(game.genre || 'Homebrew')}</span>
            <span>${escapeHtml(game.year || '')}</span>
          </div>
          <h2 class="card-title">${escapeHtml(game.title)}</h2>
          <p class="card-tagline">${escapeHtml(game.tagline || '')}</p>
        </div>
      `;

      card.addEventListener('click', () => {
        hideHoverPreview();
        window.location.hash = `play/${encodeURIComponent(game.id)}`;
      });

      card.addEventListener('mouseenter', () => showHoverPreview(game, card));
      card.addEventListener('mouseleave', hideHoverPreview);
      card.addEventListener('focus', () => showHoverPreview(game, card));
      card.addEventListener('blur', hideHoverPreview);

      els.cartridgeGrid.appendChild(card);
    });
  }

  // =========================================================================
  // Hover Preview Popover (Screenshots + Extended Description)
  // =========================================================================
  function showHoverPreview(game, cardEl) {
    if (!window.matchMedia('(hover: hover)').matches || window.innerWidth <= 720) {
      return;
    }

    stopHoverCycle();
    state.hoverGameId = game.id;
    state.hoverSlideIndex = 0;

    // Populate metadata & description
    els.hpGenre.textContent = game.genre || 'Homebrew';
    els.hpYear.textContent = game.year || 'GBC';
    if (game.status) {
      els.hpStatus.textContent = game.status;
      els.hpStatus.classList.remove('hidden');
    } else {
      els.hpStatus.classList.add('hidden');
    }
    els.hpTitle.textContent = game.title;
    els.hpDesc.textContent = game.description || game.tagline || '';

    // Populate up to 4 quick control chips
    els.hpControls.innerHTML = '';
    const previewCtrls = (game.controls || []).slice(0, 4);
    previewCtrls.forEach((c) => {
      const chip = document.createElement('span');
      chip.className = 'hp-ctrl-chip';
      chip.innerHTML = `<strong>${escapeHtml(c.button)}</strong> ${escapeHtml(c.action)}`;
      els.hpControls.appendChild(chip);
    });

    // Screenshots (fall back to cover if none provided)
    const shots =
      Array.isArray(game.screenshots) && game.screenshots.length > 0
        ? game.screenshots
        : [game.cover];

    els.hpScreenWrap.classList.remove('hidden');
    renderHoverSlide(shots, 0);

    if (shots.length > 1) {
      state.hoverTimer = setInterval(() => {
        if (state.hoverGameId !== game.id) return;
        state.hoverSlideIndex = (state.hoverSlideIndex + 1) % shots.length;
        renderHoverSlide(shots, state.hoverSlideIndex);
      }, 1800);
    }

    // Reveal & position smartly beside the card
    const pop = els.hoverPreview;
    pop.classList.remove('hidden');
    pop.setAttribute('aria-hidden', 'false');

    const cardRect = cardEl.getBoundingClientRect();
    const popWidth = 320;
    const popHeight = pop.offsetHeight || 420;
    const gap = 16;
    const margin = 14;

    // Prefer right side; flip to left if it overflows viewport
    let left = cardRect.right + gap;
    if (left + popWidth + margin > window.innerWidth) {
      left = cardRect.left - popWidth - gap;
    }
    if (left < margin) {
      left = Math.max(margin, window.innerWidth - popWidth - margin);
    }

    // Vertically align near top of card, clamped within viewport
    let top = cardRect.top - 8;
    if (top + popHeight + margin > window.innerHeight) {
      top = window.innerHeight - popHeight - margin;
    }
    if (top < margin) {
      top = margin;
    }

    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;

    requestAnimationFrame(() => {
      if (state.hoverGameId === game.id) {
        pop.classList.add('visible');
      }
    });
  }

  function renderHoverSlide(shots, index) {
    els.hpScreenshot.src = shots[index];
    els.hpCounter.textContent = shots.length > 1 ? `${index + 1} / ${shots.length}` : 'PREVIEW';
    els.hpDots.innerHTML = '';
    if (shots.length > 1) {
      shots.forEach((_, i) => {
        const dot = document.createElement('span');
        if (i === index) dot.classList.add('active');
        els.hpDots.appendChild(dot);
      });
    }
  }

  function stopHoverCycle() {
    if (state.hoverTimer) {
      clearInterval(state.hoverTimer);
      state.hoverTimer = null;
    }
  }

  function hideHoverPreview() {
    stopHoverCycle();
    state.hoverGameId = null;
    els.hoverPreview.classList.remove('visible');
    els.hoverPreview.classList.add('hidden');
    els.hoverPreview.setAttribute('aria-hidden', 'true');
  }

  // =========================================================================
  // View Routing (#shelf vs #play/<id>)
  // =========================================================================
  function handleHashRoute() {
    const hash = window.location.hash || '#shelf';
    if (hash.startsWith('#play/')) {
      const id = decodeURIComponent(hash.slice('#play/'.length));
      const game = state.games.find((g) => g.id === id);
      if (game) {
        openGame(game);
        return;
      }
    }
    showShelfView();
  }

  function showShelfView() {
    unmountEmulator();
    closeScreenshotLightbox();
    state.currentGame = null;
    document.title = DEFAULT_TITLE;
    els.playerView.classList.add('hidden');
    els.playerView.setAttribute('aria-hidden', 'true');
    els.shelfView.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showPlayerView() {
    els.shelfView.classList.add('hidden');
    els.playerView.classList.remove('hidden');
    els.playerView.setAttribute('aria-hidden', 'false');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // =========================================================================
  // Open Game & Mount EmulatorJS Frame
  // =========================================================================
  function openGame(game, customBlobUrl = null) {
    state.currentGame = game;
    document.title = `${game.title} — Tak's Pocket`;
    showPlayerView();

    if (game.shell) {
      setShellColor(game.shell, false);
    }

    const isLocalRom = Boolean(customBlobUrl);
    els.bookletLeft.classList.toggle('hidden', isLocalRom);
    els.detailControlsSection.classList.toggle('hidden', isLocalRom);
    els.btnShare.classList.toggle('hidden', isLocalRom);
    els.btnPostX.classList.toggle('hidden', isLocalRom);
    els.cartSwitcher.classList.toggle('hidden', isLocalRom || state.games.length <= 1);
    if (!isLocalRom && els.cartSelect) {
      els.cartSelect.value = game.id;
    }
    if (!isLocalRom && els.btnPostX) {
      const gameUrl = getGameShareUrl(game.id);
      const tweetText = `Just played ${game.title} on Tak's Pocket by @TakTheGreat! 🎮`;
      els.btnPostX.href = `https://x.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(gameUrl)}`;
    }

    // Handheld cartridge ridge label
    els.insertedCartLabel.textContent = `${game.title.toUpperCase()} • GBC`;

    if (!isLocalRom) {
      // Populate Booklet
      els.detailCover.src = game.cover || '';
      els.detailCover.alt = `${game.title} cover art`;
      els.detailGenre.textContent = game.genre || 'Homebrew';
      els.detailYear.textContent = game.year || 'GBC';
      if (game.status) {
        els.detailStatus.textContent = game.status;
        els.detailStatus.classList.remove('hidden');
      } else {
        els.detailStatus.classList.add('hidden');
      }
      els.detailTitle.textContent = game.title;
      els.detailTagline.textContent = game.tagline || '';
      els.detailDescription.textContent = game.description || '';

      if (game.notes) {
        els.detailNotes.textContent = game.notes;
        els.detailNotes.classList.remove('hidden');
      } else {
        els.detailNotes.classList.add('hidden');
      }

      // Populate Extra Tags in Booklet
      els.detailTags.innerHTML = '';
      if (Array.isArray(game.tags) && game.tags.length > 0) {
        game.tags.forEach((tag) => {
          const pill = document.createElement('span');
          pill.className = 'tag-pill';
          pill.textContent = tag;
          els.detailTags.appendChild(pill);
        });
        els.detailTags.classList.remove('hidden');
      } else {
        els.detailTags.classList.add('hidden');
      }

      // Populate Gameplay Snapshots in Booklet
      els.detailScreenshots.innerHTML = '';
      if (Array.isArray(game.screenshots) && game.screenshots.length > 0) {
        game.screenshots.forEach((src, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'booklet-shot';
          btn.setAttribute('aria-label', `Zoom ${game.title} screenshot ${i + 1}`);
          btn.innerHTML = `<img src="${escapeAttr(src)}" alt="${escapeAttr(game.title)} screenshot ${i + 1}" loading="lazy" />`;
          btn.addEventListener('click', () => {
            openScreenshotLightbox(src, `${game.title.toUpperCase()} • SNAPSHOT ${i + 1} / ${game.screenshots.length}`);
          });
          els.detailScreenshots.appendChild(btn);
        });
        els.detailScreenshotsSection.classList.remove('hidden');
      } else {
        els.detailScreenshotsSection.classList.add('hidden');
      }

      // Populate Controls List
      els.detailControls.innerHTML = '';
      const controls =
        game.controls && game.controls.length
          ? game.controls
          : [
              { button: 'D-Pad', action: 'Move' },
              { button: 'A', action: 'Action / Confirm' },
              { button: 'B', action: 'Cancel / Back' },
              { button: 'START', action: 'Start / Pause' },
              { button: 'SELECT', action: 'Select' },
            ];

      controls.forEach((ctrl) => {
        const li = document.createElement('li');
        li.innerHTML = `
          <span class="gb-pill">${escapeHtml(ctrl.button)}</span>
          <span>${escapeHtml(ctrl.action)}</span>
        `;
        els.detailControls.appendChild(li);
      });

      // ROM Download Link
      if (game.rom) {
        els.btnDownloadRom.href = game.rom;
        els.btnDownloadRom.download = `${game.id}.gbc`;
        els.btnDownloadRom.classList.remove('hidden');
      } else {
        els.btnDownloadRom.classList.add('hidden');
      }
    }

    // Resolve absolute ROM URL so player.html works cleanly on GitHub Pages subpaths
    const resolvedRom = customBlobUrl || new URL(game.rom, window.location.href).href;
    state.currentRomUrl = resolvedRom;
    mountEmulator(resolvedRom, game.title);
  }

  function mountEmulator(romUrl, gameTitle) {
    els.powerLed.classList.remove('on');
    showToast(`Loading ${gameTitle} in EmulatorJS...`);

    const shell = els.body.dataset.shell || 'volt';
    const accent = SHELL_ACCENTS[shell] || '#f5d800';

    // Cache-bust hosted ROM URLs so updated .gbc builds always bypass HTTP & EmulatorJS IndexedDB cache
    let freshRomUrl = romUrl;
    if (romUrl && !romUrl.startsWith('blob:')) {
      const urlObj = new URL(romUrl);
      urlObj.searchParams.set('v', String(Date.now()));
      freshRomUrl = urlObj.href;
    }

    const params = new URLSearchParams({
      rom: freshRomUrl,
      name: gameTitle,
      color: accent,
    });

    els.emulatorFrame.src = `./player.html?${params.toString()}`;
  }

  function unmountEmulator() {
    els.emulatorFrame.src = 'about:blank';
    els.powerLed.classList.remove('on');
    if (state.activeBlobUrl) {
      URL.revokeObjectURL(state.activeBlobUrl);
      state.activeBlobUrl = null;
    }
  }

  function initEmulatorMessages() {
    window.addEventListener('message', (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'ejs-ready') {
        els.powerLed.classList.add('on');
        if (els.emulatorFrame) {
          els.emulatorFrame.focus();
          els.emulatorFrame.contentWindow?.postMessage({ type: 'ejs-focus' }, '*');
        }
        if (state.currentGame) {
          showToast(`${state.currentGame.title} running! Use Arrow Keys + Z/X, or hover the screen for saves & settings.`);
        }
      } else if (msg.type === 'ejs-error') {
        els.powerLed.classList.remove('on');
        showToast(msg.message || 'EmulatorJS failed to load.');
      } else if (msg.type === 'gb-key-state' && msg.button) {
        setShellButtonPressed(msg.button, Boolean(msg.pressed));
      } else if (msg.type === 'gb-key-reset') {
        resetShellButtons();
      }
    });
  }

  function setShellButtonPressed(gbBtn, pressed) {
    els.gbButtons.forEach((btnEl) => {
      if (btnEl.dataset.gbBtn === gbBtn) {
        btnEl.classList.toggle('pressed', pressed);
      }
    });
  }

  function resetShellButtons() {
    els.gbButtons.forEach((btnEl) => btnEl.classList.remove('pressed'));
  }

  // =========================================================================
  // Toolbar Controls (Back, Reset, LCD Grid, Fullscreen)
  // =========================================================================
  function initToolbarControls() {
    els.btnBackShelf.addEventListener('click', () => {
      window.location.hash = '#shelf';
    });

    els.brandHome.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = '#shelf';
    });

    const stepCartridge = (delta) => {
      if (!state.currentGame || state.games.length <= 1) return;
      const idx = state.games.findIndex((g) => g.id === state.currentGame.id);
      if (idx === -1) return;
      const next = state.games[(idx + delta + state.games.length) % state.games.length];
      window.location.hash = `play/${encodeURIComponent(next.id)}`;
    };

    els.btnPrevCart.addEventListener('click', () => stepCartridge(-1));
    els.btnNextCart.addEventListener('click', () => stepCartridge(1));
    els.cartSelect.addEventListener('change', () => {
      if (els.cartSelect.value) {
        els.cartSelect.blur();
        window.location.hash = `play/${encodeURIComponent(els.cartSelect.value)}`;
      }
    });

    els.btnReset.addEventListener('click', () => {
      if (!state.currentGame || !state.currentRomUrl) return;
      mountEmulator(state.currentRomUrl, state.currentGame.title);
      showToast('Restarting cartridge...');
    });

    els.btnShare.addEventListener('click', async () => {
      if (!state.currentGame) return;
      const shareUrl = getGameShareUrl(state.currentGame.id);
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast(`Copied link to ${state.currentGame.title}!`);
      } catch (_) {
        showToast(shareUrl);
      }
    });

    els.btnLcdGrid.addEventListener('click', () => {
      const isOff = els.lcdPixelGrid.classList.toggle('off');
      els.btnLcdGrid.classList.toggle('active', !isOff);
      showToast(isOff ? 'LCD Pixel Grid: Off' : 'LCD Pixel Grid: On');
    });

    els.btnFullscreen.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        els.lcdFrame.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
  }

  // =========================================================================
  // Tactile ModRetro Shell Buttons -> EmulatorJS Frame Bridge
  // =========================================================================
  function initShellButtonBridge() {
    els.gbButtons.forEach((btnEl) => {
      const gbBtn = btnEl.dataset.gbBtn;

      const sendInput = (pressed) => {
        btnEl.classList.toggle('pressed', pressed);
        if (els.emulatorFrame.contentWindow) {
          els.emulatorFrame.contentWindow.postMessage(
            { type: 'gb-input', button: gbBtn, pressed },
            '*'
          );
        }
      };

      btnEl.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (btnEl.setPointerCapture && e.pointerId !== undefined) {
          try {
            btnEl.setPointerCapture(e.pointerId);
          } catch (_) {}
        }
        sendInput(true);
      });

      const release = (e) => {
        e.preventDefault();
        if (btnEl.classList.contains('pressed')) {
          sendInput(false);
        }
      };

      btnEl.addEventListener('pointerup', release);
      btnEl.addEventListener('pointercancel', release);
      btnEl.addEventListener('lostpointercapture', release);
      btnEl.addEventListener('contextmenu', (e) => e.preventDefault());
      btnEl.addEventListener('selectstart', (e) => e.preventDefault());
    });

    const handheldShell = document.getElementById('handheld-shell');
    if (handheldShell) {
      handheldShell.addEventListener('contextmenu', (e) => e.preventDefault());
      handheldShell.addEventListener('selectstart', (e) => e.preventDefault());
    }

    // Prevent arrow/space page scrolling while playing & forward keys if parent has focus
    const PREVENT_SCROLL_KEYS = new Set([
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
    ]);

    const KEY_TO_GB = {
      ArrowUp: 'UP',
      ArrowDown: 'DOWN',
      ArrowLeft: 'LEFT',
      ArrowRight: 'RIGHT',
      KeyZ: 'A',
      KeyX: 'B',
      Enter: 'START',
      ShiftLeft: 'SELECT',
      ShiftRight: 'SELECT',
    };

    const isFormFieldFocused = () => {
      const tag = document.activeElement?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    window.addEventListener('keydown', (e) => {
      if (!state.currentGame || isFormFieldFocused()) return;
      if (PREVENT_SCROLL_KEYS.has(e.code)) {
        e.preventDefault();
      }
      const btn = KEY_TO_GB[e.code];
      if (btn && !e.repeat) {
        setShellButtonPressed(btn, true);
        els.emulatorFrame.contentWindow?.postMessage(
          { type: 'gb-input', button: btn, pressed: true },
          '*'
        );
      }
    });

    window.addEventListener('keyup', (e) => {
      if (!state.currentGame || isFormFieldFocused()) return;
      const btn = KEY_TO_GB[e.code];
      if (btn) {
        setShellButtonPressed(btn, false);
        els.emulatorFrame.contentWindow?.postMessage(
          { type: 'gb-input', button: btn, pressed: false },
          '*'
        );
      }
    });

    window.addEventListener('blur', resetShellButtons);
  }

  // =========================================================================
  // Screenshot Zoom Lightbox
  // =========================================================================
  function initScreenshotLightbox() {
    els.shotLightboxClose.addEventListener('click', closeScreenshotLightbox);
    els.shotLightbox.addEventListener('click', (e) => {
      if (e.target === els.shotLightbox) closeScreenshotLightbox();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !els.shotLightbox.classList.contains('hidden')) {
        closeScreenshotLightbox();
      }
    });
  }

  function openScreenshotLightbox(src, caption) {
    els.shotLightboxImg.src = src;
    els.shotLightboxCaption.textContent = caption;
    els.shotLightbox.classList.remove('hidden');
    els.shotLightbox.setAttribute('aria-hidden', 'false');
  }

  function closeScreenshotLightbox() {
    els.shotLightbox.classList.add('hidden');
    els.shotLightbox.setAttribute('aria-hidden', 'true');
  }

  // =========================================================================
  // Local .GB / .GBC ROM Loader
  // =========================================================================
  function initLocalRomUpload() {
    els.localRomInput.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (state.activeBlobUrl) {
        URL.revokeObjectURL(state.activeBlobUrl);
      }
      const blobUrl = URL.createObjectURL(file);
      state.activeBlobUrl = blobUrl;

      const cleanName = file.name.replace(/\.(gbc|gb)$/i, '');
      const customGame = {
        id: `local-${Date.now()}`,
        title: cleanName,
      };

      els.localRomInput.value = '';
      openGame(customGame, blobUrl);
    });
  }

  // =========================================================================
  // UI Helpers
  // =========================================================================
  function showToast(msg) {
    els.statusToast.textContent = msg;
    if (state.toastTimer) clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.statusToast.textContent = '';
    }, 5000);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function escapeAttr(str) {
    return escapeHtml(str).replace(/'/g, '&#39;');
  }

  // Boot!
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
