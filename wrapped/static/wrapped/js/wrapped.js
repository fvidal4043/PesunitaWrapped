(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const progressSegments = Array.from(document.querySelectorAll('.progress-segment'));
  const counterEl = document.getElementById('slideCounter');
  const phoneShell = document.getElementById('wrappedApp');
  const viewport = document.getElementById('slidesViewport');
  const audioEl = document.getElementById('wrappedAudio');
  const musicToggle = document.getElementById('musicToggle');
  const giftOverlay = document.getElementById('giftOverlay');
  const giftPromptText = document.getElementById('giftPromptText');
  const giftCountdownBox = document.getElementById('giftCountdownBox');
  const cdHours = document.getElementById('cdHours');
  const cdMins = document.getElementById('cdMins');
  const cdSecs = document.getElementById('cdSecs');
  const giftSecretBtn = document.getElementById('giftSecretBtn');
  const giftSecretModal = document.getElementById('giftSecretModal');
  const giftSecretForm = document.getElementById('giftSecretForm');
  const giftSecretInput = document.getElementById('giftSecretInput');
  const giftSecretCancel = document.getElementById('giftSecretCancel');
  const giftSecretError = document.getElementById('giftSecretError');
  const giftCrackHole = document.getElementById('giftCrackHole');
  const giftCrackLine = document.getElementById('giftCrackLine');
  const giftTearGlow = document.getElementById('giftTearGlow');
  const giftParticlesLayer = document.getElementById('giftParticlesLayer');

  if (!slides.length) return;

  let currentIndex = 0;
  let musicEnabled = true; // Siempre activa por defecto
  let audioActuallyPlaying = false;
  let audioPrimed = false;
  let giftOpened = !giftOverlay;
  let isUnwrappingTransition = false;
  let currentTrackUrl = audioEl ? (audioEl.getAttribute('src') || '') : '';
  const defaultTrackUrl = audioEl ? (audioEl.dataset.defaultSrc || '') : '';
  const chartInstances = new Map();

  // Motor Web Audio API optimizado para teléfono (con compresor anti-distorsión)
  let sfxCtx = null;
  let sfxMaster = null;
  let sfxNoiseBuffer = null;
  let riserOsc = null;
  let riserSubOsc = null;
  let riserNoise = null;
  let riserFilter = null;
  let riserGain = null;
  let riserNoiseGain = null;
  let riserIdleTimer = null;
  let lastTapSfxAt = 0;

  function ensureSfxContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sfxCtx) {
      sfxCtx = new AudioCtx();
      const compressor = sfxCtx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, sfxCtx.currentTime);
      compressor.knee.setValueAtTime(18, sfxCtx.currentTime);
      compressor.ratio.setValueAtTime(6, sfxCtx.currentTime);
      compressor.attack.setValueAtTime(0.005, sfxCtx.currentTime);
      compressor.release.setValueAtTime(0.15, sfxCtx.currentTime);

      sfxMaster = sfxCtx.createGain();
      sfxMaster.gain.setValueAtTime(0.9, sfxCtx.currentTime);
      sfxMaster.connect(compressor);
      compressor.connect(sfxCtx.destination);

      const length = Math.floor(sfxCtx.sampleRate * 1.0);
      sfxNoiseBuffer = sfxCtx.createBuffer(1, length, sfxCtx.sampleRate);
      const data = sfxNoiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    if (sfxCtx.state === 'suspended') {
      sfxCtx.resume().catch(() => {});
    }
    return sfxCtx;
  }

  function ensureContinuousRiser() {
    const ctx = ensureSfxContext();
    if (!ctx || !sfxMaster || !sfxNoiseBuffer) return null;
    if (riserOsc) return ctx;

    const t = ctx.currentTime;

    // Oscilador principal + sub-armónico cálido para la tensión creciente
    riserOsc = ctx.createOscillator();
    riserOsc.type = 'triangle';
    riserOsc.frequency.setValueAtTime(140, t);

    riserSubOsc = ctx.createOscillator();
    riserSubOsc.type = 'sine';
    riserSubOsc.frequency.setValueAtTime(70, t);

    riserFilter = ctx.createBiquadFilter();
    riserFilter.type = 'lowpass';
    riserFilter.frequency.setValueAtTime(520, t);
    riserFilter.Q.setValueAtTime(2.2, t);

    riserGain = ctx.createGain();
    riserGain.gain.setValueAtTime(0.0001, t);

    riserOsc.connect(riserFilter);
    riserSubOsc.connect(riserFilter);
    riserFilter.connect(riserGain);
    riserGain.connect(sfxMaster);

    riserOsc.start(t);
    riserSubOsc.start(t);

    // Ruido continuo suavizado de papel rasgándose
    riserNoise = ctx.createBufferSource();
    riserNoise.buffer = sfxNoiseBuffer;
    riserNoise.loop = true;

    const noiseBand = ctx.createBiquadFilter();
    noiseBand.type = 'bandpass';
    noiseBand.frequency.setValueAtTime(1500, t);
    noiseBand.Q.setValueAtTime(1.4, t);

    riserNoiseGain = ctx.createGain();
    riserNoiseGain.gain.setValueAtTime(0.0001, t);

    riserNoise.connect(noiseBand);
    noiseBand.connect(riserNoiseGain);
    riserNoiseGain.connect(sfxMaster);
    riserNoise.start(t);

    return ctx;
  }

  function stopContinuousRiser() {
    if (riserIdleTimer) {
      clearTimeout(riserIdleTimer);
      riserIdleTimer = null;
    }
    if (!sfxCtx) return;
    const t = sfxCtx.currentTime;
    try {
      if (riserGain) riserGain.gain.setTargetAtTime(0.0001, t, 0.04);
      if (riserNoiseGain) riserNoiseGain.gain.setTargetAtTime(0.0001, t, 0.04);
      if (riserOsc) { riserOsc.stop(t + 0.12); riserOsc = null; }
      if (riserSubOsc) { riserSubOsc.stop(t + 0.12); riserSubOsc = null; }
      if (riserNoise) { riserNoise.stop(t + 0.12); riserNoise = null; }
    } catch {
      riserOsc = null;
      riserSubOsc = null;
      riserNoise = null;
    }
  }

  function updateTearSound(progress, isTap = false) {
    if (!musicEnabled) return;
    const ctx = ensureContinuousRiser();
    if (!ctx || !riserOsc || !riserGain) return;

    const t = ctx.currentTime;
    const ratio = Math.max(0, Math.min(1, progress / 100));
    const targetFreq = 135 * Math.pow(4.6, ratio);

    riserOsc.frequency.setTargetAtTime(targetFreq, t, 0.06);
    riserSubOsc.frequency.setTargetAtTime(targetFreq * 0.5, t, 0.06);
    riserFilter.frequency.setTargetAtTime(550 + ratio * 3200, t, 0.06);
    riserGain.gain.setTargetAtTime(0.055 + ratio * 0.13, t, 0.04);
    riserNoiseGain.gain.setTargetAtTime(0.045 + ratio * 0.085, t, 0.035);

    if (riserIdleTimer) clearTimeout(riserIdleTimer);
    riserIdleTimer = setTimeout(() => {
      if (!sfxCtx || !riserGain || giftOpened) return;
      const nowT = sfxCtx.currentTime;
      riserGain.gain.setTargetAtTime(0.0001, nowT, 0.08);
      riserNoiseGain.gain.setTargetAtTime(0.0001, nowT, 0.06);
    }, 150);

    // Chispazo breve de rasgado solo en toques discretos (limitado para no saturar el móvil)
    const nowMs = performance.now();
    if (isTap && nowMs - lastTapSfxAt > 110 && sfxNoiseBuffer && sfxMaster) {
      lastTapSfxAt = nowMs;
      const snap = ctx.createBufferSource();
      snap.buffer = sfxNoiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1400 + ratio * 1800, t);
      hp.Q.setValueAtTime(2.0, t);
      const snapGain = ctx.createGain();
      snapGain.gain.setValueAtTime(0.11, t);
      snapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      snap.connect(hp);
      hp.connect(snapGain);
      snapGain.connect(sfxMaster);
      snap.start(t);
      snap.stop(t + 0.07);
    }
  }

  function playGiftBurstSound() {
    stopContinuousRiser();
    if (!musicEnabled) return;
    const ctx = ensureSfxContext();
    if (!ctx || !sfxNoiseBuffer || !sfxMaster) return;

    const t = ctx.currentTime;

    // 1) Impacto profundo de explosión
    const boomOsc = ctx.createOscillator();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(175, t);
    boomOsc.frequency.exponentialRampToValueAtTime(34, t + 0.6);

    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.55, t);
    boomGain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

    boomOsc.connect(boomGain);
    boomGain.connect(sfxMaster);
    boomOsc.start(t);
    boomOsc.stop(t + 0.68);

    // 2) Ráfaga amplia de papel y confeti rompiéndose
    const burstNoise = ctx.createBufferSource();
    burstNoise.buffer = sfxNoiseBuffer;
    const burstFilter = ctx.createBiquadFilter();
    burstFilter.type = 'lowpass';
    burstFilter.frequency.setValueAtTime(2900, t);
    burstFilter.frequency.exponentialRampToValueAtTime(200, t + 0.72);

    const burstGain = ctx.createGain();
    burstGain.gain.setValueAtTime(0.36, t);
    burstGain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);

    burstNoise.connect(burstFilter);
    burstFilter.connect(burstGain);
    burstGain.connect(sfxMaster);
    burstNoise.start(t);
    burstNoise.stop(t + 0.78);

    // 3) Acorde brillante mágico que acompaña la luz deslumbrante
    const chimeNotes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98, 2093.0];
    chimeNotes.forEach((freq, idx) => {
      const startAt = t + idx * 0.065;
      const chime = ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(freq, startAt);

      const chimeGain = ctx.createGain();
      chimeGain.gain.setValueAtTime(0.001, startAt);
      chimeGain.gain.linearRampToValueAtTime(0.11, startAt + 0.025);
      chimeGain.gain.exponentialRampToValueAtTime(0.0008, startAt + 1.25);

      chime.connect(chimeGain);
      chimeGain.connect(sfxMaster);
      chime.start(startAt);
      chime.stop(startAt + 1.28);
    });
  }

  function updateMusicButton() {
    if (!musicToggle) return;
    musicToggle.classList.remove('is-playing', 'is-waiting');

    if (!musicEnabled) {
      musicToggle.textContent = '🔇';
      musicToggle.title = 'Música silenciada';
      return;
    }

    if (audioActuallyPlaying) {
      musicToggle.textContent = '🔊';
      musicToggle.title = 'Música sonando';
      musicToggle.classList.add('is-playing');
    } else {
      musicToggle.textContent = '🔊';
      musicToggle.title = 'Activar sonido';
      musicToggle.classList.add('is-waiting');
    }
  }

  function resolveTargetAudioUrl(slide) {
    if (!slide) return defaultTrackUrl || currentTrackUrl;
    const slideTrack = (slide.dataset.audioUrl || '').trim();
    if (slideTrack) return slideTrack;
    // Mantiene la pista que ya viene sonando para que la música no se corte entre slides
    return defaultTrackUrl || currentTrackUrl;
  }

  function resolveTargetAudioStart(slide) {
    if (!slide) return 0;
    const raw = parseFloat(slide.dataset.audioStart || '0');
    return Number.isFinite(raw) && raw > 0 ? raw : 0;
  }

  function resolveTargetAudioVolume(slide) {
    if (!slide) return 0.5;
    const raw = parseFloat(slide.dataset.audioVolume || '0.5');
    if (!Number.isFinite(raw)) return 0.5;
    return Math.max(0.05, Math.min(1, raw));
  }

  let pendingSeekTarget = -1;
  let currentTargetVolume = 0.5;
  let isCinemaVideoPlaying = false;
  let activeFadeId = null;
  let audioPlayInFlight = false;

  function stopAudioFade() {
    if (activeFadeId) {
      clearInterval(activeFadeId);
      activeFadeId = null;
    }
  }

  function applyStartTime(seconds, forceZero = false) {
    if (!audioEl) return;
    if (!forceZero && seconds <= 0) return;
    const target = Math.max(0, seconds);
    try {
      audioEl.currentTime = target;
      if (Math.abs(audioEl.currentTime - target) <= 0.75 || target === 0) {
        pendingSeekTarget = -1;
      }
    } catch {
      // Ignora si el navegador aún no permite seek
    }
  }

  function playAudioNow(targetUrl, restartFromZero = false, startSeconds = 0, targetVolume = 0.5) {
    if (!audioEl || !musicEnabled) return;
    const urlToPlay = targetUrl || currentTrackUrl || defaultTrackUrl;
    if (!urlToPlay) return;

    stopAudioFade();
    currentTargetVolume = targetVolume;
    const isTrackChange = currentTrackUrl !== urlToPlay;
    const desiredStart = startSeconds > 0 ? startSeconds : 0;
    if (isTrackChange) {
      currentTrackUrl = urlToPlay;
      pendingSeekTarget = desiredStart;
      audioEl.src = urlToPlay;
    } else if (restartFromZero) {
      pendingSeekTarget = desiredStart;
    }

    audioEl.muted = false;
    audioEl.volume = restartFromZero ? Math.min(0.12, targetVolume) : targetVolume;

    if (restartFromZero && audioEl.readyState >= 1) {
      applyStartTime(desiredStart, true);
    } else if (isTrackChange && startSeconds > 0 && audioEl.readyState >= 1) {
      applyStartTime(startSeconds, false);
    }

    audioPlayInFlight = true;
    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          audioPlayInFlight = false;
          if (!musicEnabled || isCinemaVideoPlaying) {
            audioEl.pause();
            return;
          }
          audioActuallyPlaying = true;
          if (pendingSeekTarget >= 0 && audioEl.readyState >= 1) {
            applyStartTime(pendingSeekTarget, pendingSeekTarget === 0);
          }
          updateMusicButton();
          if (restartFromZero) {
            let vol = Math.min(0.12, currentTargetVolume);
            activeFadeId = setInterval(() => {
              if (!musicEnabled || isCinemaVideoPlaying || audioEl.paused) {
                stopAudioFade();
                return;
              }
              vol = Math.min(currentTargetVolume, vol + 0.06);
              audioEl.volume = vol;
              if (vol >= currentTargetVolume) stopAudioFade();
            }, 90);
          }
        })
        .catch(() => {
          audioPlayInFlight = false;
          audioActuallyPlaying = false;
          updateMusicButton();
        });
    } else {
      audioPlayInFlight = false;
    }
  }

  // Pre-autoriza el <audio> en silencio durante el primer toque sobre el regalo
  // para que iOS/Android permitan arrancar el sonido exacto al romperse el papel.
  function primeAudioSilently() {
    if (!audioEl || audioPrimed || !musicEnabled || !currentTrackUrl) return;
    audioEl.muted = true;
    const p = audioEl.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        audioPrimed = true;
      }).catch(() => {});
    }
  }

  // Intenta reproducir al cargar si está desbloqueado, y reanuda tras cerrar videos
  function unlockAudioOnFirstGesture(e) {
    if (!giftOpened || isCinemaVideoPlaying) return;
    if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) return;
    if (!audioEl || !musicEnabled || (!audioEl.paused && !audioEl.muted)) return;
    const activeSlide = slides[currentIndex];
    if (activeSlide && activeSlide.querySelector('video.slide-video')) return;
    playAudioNow(
      resolveTargetAudioUrl(activeSlide),
      false,
      resolveTargetAudioStart(activeSlide),
      resolveTargetAudioVolume(activeSlide)
    );
  }

  if (audioEl) {
    ['loadedmetadata', 'canplay', 'playing'].forEach((evtName) => {
      audioEl.addEventListener(evtName, () => {
        if (pendingSeekTarget >= 0 && audioEl.readyState >= 1) {
          applyStartTime(pendingSeekTarget, pendingSeekTarget === 0);
        }
      });
    });
    audioEl.addEventListener('play', () => {
      if (!audioEl.muted) {
        audioActuallyPlaying = true;
        updateMusicButton();
      }
    });
    audioEl.addEventListener('pause', () => {
      stopAudioFade();
      if (!audioEl.ended) {
        audioActuallyPlaying = false;
        updateMusicButton();
      }
    });
    audioEl.addEventListener('error', () => {
      stopAudioFade();
      audioPlayInFlight = false;
      audioActuallyPlaying = false;
      pendingSeekTarget = -1;
      updateMusicButton();
    });

    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evtName) => {
      document.addEventListener(evtName, unlockAudioOnFirstGesture, { passive: true });
    });
  }

  if (musicToggle && audioEl) {
    musicToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!giftOpened || isUnwrappingTransition) return;
      if (musicEnabled && !audioEl.paused) {
        musicEnabled = false;
        audioActuallyPlaying = false;
        stopAudioFade();
        audioEl.pause();
      } else {
        musicEnabled = true;
        const activeSlide = slides[currentIndex];
        if (!isCinemaVideoPlaying && !activeSlide.querySelector('video.slide-video')) {
          playAudioNow(
            resolveTargetAudioUrl(activeSlide),
            false,
            resolveTargetAudioStart(activeSlide),
            resolveTargetAudioVolume(activeSlide)
          );
        }
      }
      updateMusicButton();
    });
  }

  function animateCountUp(slide) {
    const el = slide.querySelector('.js-countup');
    if (!el) return;
    const raw = (el.dataset.target || '').trim();
    const match = raw.match(/^([\d.,]+)(.*)$/);
    if (!match) return;

    const numericStr = match[1].replace(/,/g, '');
    const suffix = match[2] || '';
    const target = parseFloat(numericStr);
    if (Number.isNaN(target)) return;

    const isInt = Number.isInteger(target);
    const duration = 950;
    const start = performance.now();

    function tick(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = target * eased;
      el.textContent = (isInt ? Math.round(value).toLocaleString('es-CL') : value.toFixed(1)) + suffix;
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = raw;
      }
    }
    requestAnimationFrame(tick);
  }

  function renderChartIfNeeded(slide) {
    const canvas = slide.querySelector('.js-chart');
    if (!canvas || typeof Chart === 'undefined') return;

    const chartId = canvas.id;
    const dataScript = document.getElementById(chartId.replace('chart-', 'chart-data-'));
    if (!dataScript) return;

    let parsed;
    try {
      parsed = JSON.parse(dataScript.textContent);
    } catch {
      return;
    }

    if (chartInstances.has(chartId)) {
      chartInstances.get(chartId).destroy();
    }

    const isDonut = canvas.dataset.chartType === 'chart_donut';
    const chart = new Chart(canvas.getContext('2d'), {
      type: isDonut ? 'doughnut' : 'bar',
      data: {
        labels: parsed.labels,
        datasets: [
          {
            data: parsed.values,
            backgroundColor: parsed.colors,
            borderColor: 'rgba(255,255,255,0.2)',
            borderWidth: isDonut ? 2 : 0,
            borderRadius: isDonut ? 0 : 10,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 900,
          easing: 'easeOutQuart',
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleColor: '#fff',
            bodyColor: '#c8ff32',
          },
        },
        scales: isDonut
          ? {}
          : {
              x: {
                ticks: { color: '#f8fafc', font: { family: 'Space Grotesk', size: 11 } },
                grid: { display: false },
              },
              y: {
                beginAtZero: true,
                ticks: { color: 'rgba(255,255,255,0.7)', font: { family: 'Space Grotesk', size: 11 } },
                grid: { color: 'rgba(255,255,255,0.12)' },
              },
            },
      },
    });

    chartInstances.set(chartId, chart);
  }

  function handleSlideMedia(activeSlide) {
    slides.forEach((slide, idx) => {
      const video = slide.querySelector('video.slide-video');
      if (video) {
        if (idx === currentIndex) {
          video.currentTime = 0;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    });

    if (!audioEl) return;
    const hasVideo = Boolean(activeSlide.querySelector('video.slide-video'));
    if (hasVideo) {
      audioEl.pause();
      return;
    }

    if (musicEnabled && giftOpened && !isCinemaVideoPlaying) {
      playAudioNow(
        resolveTargetAudioUrl(activeSlide),
        false,
        resolveTargetAudioStart(activeSlide),
        resolveTargetAudioVolume(activeSlide)
      );
    }
  }

  function goToSlide(targetIndex) {
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    currentIndex = targetIndex;

    // Limpia cualquier gorrito fantasma si el usuario cambia de slide mientras arrastraba
    document.querySelectorAll('.hat-drag-ghost').forEach((el) => el.remove());
    document.querySelectorAll('.nachito-game.is-dragging-hat').forEach((g) => g.classList.remove('is-dragging-hat'));

    slides.forEach((slide, idx) => {
      slide.classList.remove('slide--active', 'slide--prev');
      if (idx === currentIndex) {
        slide.classList.add('slide--active');
      } else if (idx < currentIndex) {
        slide.classList.add('slide--prev');
      }
    });

    progressSegments.forEach((seg, idx) => {
      seg.classList.toggle('is-done', idx < currentIndex);
      seg.classList.toggle('is-active', idx === currentIndex);
    });

    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${slides.length}`;
    }

    const activeSlide = slides[currentIndex];
    if (document.body) {
      document.body.dataset.activeTheme = activeSlide.dataset.theme || '';
    }
    // Re-activa el trazado animado de las líneas en cada entrada de slide
    const art = activeSlide.querySelector('.wrapped-art');
    if (art) {
      art.classList.remove('is-drawing');
      void art.offsetWidth;
      art.classList.add('is-drawing');
    }
    if (phoneShell) {
      const isLight = activeSlide.classList.contains('theme-wrapped_cream_pop')
        || activeSlide.classList.contains('theme-wrapped_ice_lime')
        || activeSlide.classList.contains('theme-wrapped_nachito');
      phoneShell.classList.toggle('is-light-slide', isLight);
    }
    // Sincroniza Cine antes de handleSlideMedia para liberar isCinemaVideoPlaying si venimos de un video abierto
    syncCinemaSlides(activeSlide);
    animateCountUp(activeSlide);
    renderChartIfNeeded(activeSlide);
    handleSlideMedia(activeSlide);
    syncGalleryAutoplay(activeSlide);
    syncOrbitCarousels(activeSlide);
    syncSoulmateSequence(activeSlide);
    syncMosaicSpotlights(activeSlide);
    syncBakeryFans(activeSlide);
    syncScratchCards(activeSlide);
    updateMusicButton();
  }

  // Carta Rasca y Gana (Slide 9)
  function playScratchRevealChime() {
    if (!musicEnabled) return;
    const ctx = ensureSfxContext();
    if (!ctx || !sfxMaster) return;

    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const startAt = t + idx * 0.065;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.linearRampToValueAtTime(0.14, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.9);

      osc.connect(gain);
      gain.connect(sfxMaster);
      osc.start(startAt);
      osc.stop(startAt + 0.95);
    });
  }

  function paintScratchFoil(canvas) {
    // Usa clientWidth/clientHeight (sin transform scale) para evitar medir el card encogido durante la animación de entrada
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#9fe800');
    grad.addColorStop(0.5, '#c4ff3a');
    grad.addColorStop(1, '#9fe800');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Brillo diagonal metálico
    ctx.strokeStyle = 'rgba(18, 18, 18, 0.9)';
    ctx.lineWidth = 6;
    for (let x = -height; x < width + height; x += 52) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + height * 0.6, height);
      ctx.stroke();
    }

    // Texto sobre la lámina
    ctx.fillStyle = '#121212';
    ctx.font = '700 15px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✦ RASCA AQUÍ CON TU DEDO ✦', width / 2, height / 2);

    canvas.dataset.painted = '1';
    canvas.dataset.paintedW = String(width);
    canvas.dataset.paintedH = String(height);
    return true;
  }

  function syncScratchCards(activeSlide) {
    if (!activeSlide || activeSlide.dataset.type !== 'scratch_letter') return;
    const card = activeSlide.querySelector('.scratch-card');
    if (!card || card.classList.contains('is-revealed')) return;
    const canvas = card.querySelector('.scratch-canvas');
    if (!canvas) return;
    const needsResize = (
      canvas.dataset.painted !== '1'
      || (
        canvas.dataset.started !== '1'
        && (Number(canvas.dataset.paintedW) !== canvas.clientWidth || Number(canvas.dataset.paintedH) !== canvas.clientHeight)
      )
    );
    if (needsResize) {
      requestAnimationFrame(() => paintScratchFoil(canvas));
    }
  }

  document.querySelectorAll('.scratch-card').forEach((card) => {
    const slideEl = card.closest('.slide');
    const canvas = card.querySelector('.scratch-canvas');
    const burstLayer = card.querySelector('.js-scratch-burst');
    const hintEl = slideEl ? slideEl.querySelector('.js-scratch-hint') : null;
    const actionsEl = slideEl ? slideEl.querySelector('.js-scratch-actions') : null;
    if (!canvas) return;

    let isScratching = false;
    let isRevealed = false;
    let lastX = null;
    let lastY = null;
    let lastSparkAt = 0;

    // Grilla liviana en memoria (sin getImageData) para que raspar en móvil sea instantáneo
    const GRID_COLS = 8;
    const GRID_ROWS = 10;
    const BRUSH_DIAMETER = 90;
    const BRUSH_RADIUS = BRUSH_DIAMETER / 2;
    const coveredCells = new Uint8Array(GRID_COLS * GRID_ROWS);
    let coveredCount = 0;

    function spawnScratchParticles(x, y, count, symbols = ['✨', '❤️', '⭐', '💖']) {
      if (!burstLayer) return;
      for (let i = 0; i < count; i += 1) {
        const p = document.createElement('span');
        p.className = 'scratch-particle';
        p.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        p.style.left = `${x}px`;
        p.style.top = `${y}px`;
        p.style.setProperty('--sx', `${(Math.random() - 0.5) * 190}px`);
        p.style.setProperty('--sy', `${(Math.random() - 0.65) * 190}px`);
        p.style.setProperty('--srot', `${(Math.random() - 0.5) * 160}deg`);
        burstLayer.appendChild(p);
        setTimeout(() => p.remove(), 1350);
      }
    }

    function revealWholeCard() {
      if (isRevealed) return;
      isRevealed = true;
      isScratching = false;
      card.classList.add('is-revealed');

      if (hintEl) hintEl.classList.add('is-hidden');
      if (actionsEl) {
        actionsEl.hidden = false;
        actionsEl.style.display = 'block';
      }

      const rect = card.getBoundingClientRect();
      spawnScratchParticles(
        rect.width / 2,
        rect.height / 2,
        24,
        ['✨', '❤️', '⭐', '💖', '🌟', '💕']
      );
      if (navigator.vibrate) {
        navigator.vibrate([35, 25, 65]);
      }
      playScratchRevealChime();
    }

    function markCoverageSegment(x1, y1, x2, y2, width, height) {
      if (isRevealed || !width || !height) return;
      const cellW = width / GRID_COLS;
      const cellH = height / GRID_ROWS;
      const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 18));

      for (let s = 0; s <= steps; s += 1) {
        const px = x1 + ((x2 - x1) * s) / steps;
        const py = y1 + ((y2 - y1) * s) / steps;

        const minCol = Math.max(0, Math.floor((px - BRUSH_RADIUS) / cellW));
        const maxCol = Math.min(GRID_COLS - 1, Math.floor((px + BRUSH_RADIUS) / cellW));
        const minRow = Math.max(0, Math.floor((py - BRUSH_RADIUS) / cellH));
        const maxRow = Math.min(GRID_ROWS - 1, Math.floor((py + BRUSH_RADIUS) / cellH));

        for (let r = minRow; r <= maxRow; r += 1) {
          for (let c = minCol; c <= maxCol; c += 1) {
            const idx = r * GRID_COLS + c;
            if (!coveredCells[idx]) {
              const cx = (c + 0.5) * cellW;
              const cy = (r + 0.5) * cellH;
              if (Math.hypot(cx - px, cy - py) <= BRUSH_RADIUS + cellW * 0.35) {
                coveredCells[idx] = 1;
                coveredCount += 1;
              }
            }
          }
        }
      }

      if (coveredCount / coveredCells.length >= 0.65) {
        revealWholeCard();
      }
    }

    function scratchAt(clientX, clientY) {
      if (isRevealed) return;
      if (canvas.dataset.painted !== '1') {
        paintScratchFoil(canvas);
      }
      canvas.dataset.started = '1';
      const rect = canvas.getBoundingClientRect();
      const width = canvas.clientWidth || rect.width;
      const height = canvas.clientHeight || rect.height;
      if (!width || !height || !rect.width || !rect.height) return;
      const x = ((clientX - rect.left) * width) / rect.width;
      const y = ((clientY - rect.top) * height) / rect.height;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = BRUSH_DIAMETER;

      const startX = lastX !== null ? lastX : x;
      const startY = lastY !== null ? lastY : y;

      ctx.beginPath();
      if (lastX !== null && lastY !== null) {
        ctx.moveTo(lastX, lastY);
        ctx.lineTo(x, y);
      } else {
        ctx.arc(x, y, BRUSH_RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }
      if (lastX !== null && lastY !== null) {
        ctx.stroke();
      }

      lastX = x;
      lastY = y;

      const now = performance.now();
      if (now - lastSparkAt > 95) {
        spawnScratchParticles(x, y, 2, ['✨', '⭐', '❤️']);
        lastSparkAt = now;
      }

      markCoverageSegment(startX, startY, x, y, width, height);
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (isRevealed) return;
      e.stopPropagation();
      ensureSfxContext();
      isScratching = true;
      lastX = null;
      lastY = null;
      canvas.setPointerCapture(e.pointerId);
      scratchAt(e.clientX, e.clientY);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isScratching || isRevealed) return;
      e.stopPropagation();
      scratchAt(e.clientX, e.clientY);
    });

    ['pointerup', 'pointercancel'].forEach((evt) => {
      canvas.addEventListener(evt, () => {
        isScratching = false;
        lastX = null;
        lastY = null;
      });
    });

    canvas.addEventListener('click', (e) => e.stopPropagation());
  });

  // Top 3 Videos en Cinta de Cine (Slide 7)
  const cinemaThumbTimers = new WeakMap();
  let cinemaPreloadStarted = false;

  function loadThumbMetadataOnce(vid) {
    if (!vid || vid.dataset.loaded === '1') return;
    const rawSrc = vid.dataset.src || vid.getAttribute('src');
    if (!rawSrc) return;
    vid.dataset.loaded = '1';
    vid.preload = 'metadata';
    vid.src = `${rawSrc}#t=0.4`;
  }

  function warmCinemaSequentially() {
    if (cinemaPreloadStarted) return;
    cinemaPreloadStarted = true;
    const thumbs = Array.from(document.querySelectorAll('.cinema-thumb-video'));
    let idx = 0;

    function loadNext() {
      if (idx >= thumbs.length || isCinemaVideoPlaying) return;
      const vid = thumbs[idx];
      idx += 1;
      if (vid.dataset.loaded === '1') {
        loadNext();
        return;
      }
      let advanced = false;
      let fallbackTimer = null;
      const advanceOnce = (delayMs) => {
        if (advanced) return;
        advanced = true;
        if (fallbackTimer) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        setTimeout(loadNext, delayMs);
      };
      vid.addEventListener('loadeddata', () => advanceOnce(120), { once: true });
      vid.addEventListener('error', () => advanceOnce(120), { once: true });
      loadThumbMetadataOnce(vid);
      // Respaldo único si loadeddata tarda en datos móviles
      fallbackTimer = setTimeout(() => advanceOnce(0), 1800);
    }

    loadNext();
  }

  function stopCinemaThumbRotation(wrap) {
    const existing = cinemaThumbTimers.get(wrap);
    if (existing) {
      clearInterval(existing);
      cinemaThumbTimers.delete(wrap);
    }
  }

  function playOnlyFrameThumbs(wrap, frameIndex) {
    const frames = Array.from(wrap.querySelectorAll('.cinema-frame'));
    frames.forEach((f, idx) => {
      const vids = Array.from(f.querySelectorAll('.cinema-thumb-video'));
      const shouldPlay = idx === frameIndex && !isCinemaVideoPlaying;
      f.classList.toggle('is-playing-thumb', shouldPlay);
      vids.forEach((vid) => {
        loadThumbMetadataOnce(vid);
        if (shouldPlay) {
          vid.muted = true;
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      });
    });
  }

  function syncCinemaSlides(activeSlide) {
    isCinemaVideoPlaying = false;

    // Pre-carga secuencial silenciosa cuando llega a la slide previa (Nachito) o a Cine
    const nextSlide = slides[currentIndex + 1];
    if (
      activeSlide.dataset.type === 'cinema'
      || (nextSlide && nextSlide.dataset.type === 'cinema')
    ) {
      warmCinemaSequentially();
    }

    slides.forEach((slide) => {
      const wrap = slide.querySelector('.cinema-wrap');
      if (!wrap) return;
      stopCinemaThumbRotation(wrap);

      const modal = slide.querySelector('.cinema-modal');
      const player = slide.querySelector('.cinema-player-video');
      const thumbs = Array.from(wrap.querySelectorAll('.cinema-thumb-video'));

      if (modal) {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
      }
      if (player) {
        player.pause();
        player.removeAttribute('src');
        player.load();
      }

      if (slide === activeSlide) {
        let activeThumbIdx = 0;
        playOnlyFrameThumbs(wrap, activeThumbIdx);
        const framesCount = wrap.querySelectorAll('.cinema-frame').length;
        if (framesCount > 1) {
          const timerId = setInterval(() => {
            if (isCinemaVideoPlaying) return;
            activeThumbIdx = (activeThumbIdx + 1) % framesCount;
            playOnlyFrameThumbs(wrap, activeThumbIdx);
          }, 2600);
          cinemaThumbTimers.set(wrap, timerId);
        }
      } else {
        thumbs.forEach((vid) => vid.pause());
      }
    });
  }

  document.querySelectorAll('.cinema-wrap').forEach((wrap) => {
    const slideEl = wrap.closest('.slide');
    const modalScope = slideEl || wrap;
    const frames = Array.from(wrap.querySelectorAll('.cinema-frame'));
    const thumbs = Array.from(wrap.querySelectorAll('.cinema-thumb-video'));
    const modal = modalScope.querySelector('.cinema-modal');
    const player = modalScope.querySelector('.cinema-player-video');
    const loadingEl = modalScope.querySelector('.js-cinema-loading');
    const closeBtn = modalScope.querySelector('.cinema-modal-close');
    const badgeEl = modalScope.querySelector('.js-cinema-badge');
    const partsWrap = modalScope.querySelector('.js-cinema-parts');
    const partBtns = Array.from(modalScope.querySelectorAll('.cinema-part-btn'));

    let activeClips = [];
    let activeClipIdx = 0;
    let activeLabel = '';

    function setLoading(show, message = 'Cargando video...') {
      if (!loadingEl) return;
      loadingEl.textContent = message;
      loadingEl.hidden = !show;
    }

    function playClipIndex(idx) {
      if (!player || !activeClips.length) return;
      activeClipIdx = Math.max(0, Math.min(idx, activeClips.length - 1));
      partBtns.forEach((btn, i) => btn.classList.toggle('is-active', i === activeClipIdx));

      // Pausa la música de fondo inmediatamente antes de iniciar el video con audio
      isCinemaVideoPlaying = true;
      stopAudioFade();
      if (audioEl && !audioEl.paused) {
        audioEl.pause();
      }

      setLoading(true, 'Cargando video...');
      player.src = activeClips[activeClipIdx];
      player.muted = false;
      player.play().catch(() => {});
    }

    function openCinemaFrame(frame) {
      if (!modal || !player) return;
      try {
        activeClips = JSON.parse(frame.dataset.clips || '[]');
      } catch {
        activeClips = [];
      }
      if (!activeClips.length) return;

      activeLabel = frame.dataset.label || `Top ${frame.dataset.rank || ''}`;
      if (badgeEl) badgeEl.textContent = activeLabel;

      if (partsWrap) {
        const hasMultiple = activeClips.length > 1;
        partsWrap.hidden = !hasMultiple;
        partsWrap.style.display = hasMultiple ? 'flex' : 'none';
      }

      // Libera todo el ancho de banda pausando las miniaturas inmediatamente
      thumbs.forEach((v) => v.pause());

      modal.classList.add('is-open');
      modal.setAttribute('aria-hidden', 'false');
      playClipIndex(0);
    }

    function closeCinemaModal() {
      isCinemaVideoPlaying = false;
      setLoading(false);
      if (player) {
        player.pause();
        player.removeAttribute('src');
        player.load();
      }
      if (modal) {
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
      }
      if (slides[currentIndex] === slideEl) {
        playOnlyFrameThumbs(wrap, 0);
        // Reanuda la música del slide si la música está activada
        if (musicEnabled && audioEl) {
          playAudioNow(
            resolveTargetAudioUrl(slideEl),
            false,
            resolveTargetAudioStart(slideEl),
            resolveTargetAudioVolume(slideEl)
          );
        }
      }
    }

    frames.forEach((frame) => {
      frame.addEventListener('click', (e) => {
        e.stopPropagation();
        openCinemaFrame(frame);
      });
    });

    partBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.part);
        if (!Number.isNaN(idx)) playClipIndex(idx);
      });
    });

    if (player) {
      player.addEventListener('playing', () => {
        setLoading(false);
        isCinemaVideoPlaying = true;
        if (audioEl && !audioEl.paused) {
          audioEl.pause();
        }
      });
      player.addEventListener('canplay', () => setLoading(false));
      player.addEventListener('waiting', () => setLoading(true, 'Cargando video...'));
      player.addEventListener('error', () => {
        if (player.getAttribute('src')) {
          setLoading(true, 'No se pudo cargar este video.');
        }
      });

      // Si es el #3 con 2 clips (3.1 y 3.2), pasa automáticamente del 3.1 al 3.2 al terminar
      player.addEventListener('ended', () => {
        if (activeClips.length > 1 && activeClipIdx < activeClips.length - 1) {
          playClipIndex(activeClipIdx + 1);
        }
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeCinemaModal();
      });
    }

    if (modal) {
      modal.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target === modal) closeCinemaModal();
      });
    }
  });

  // Abanico de repostería (Slide 5.5) y guiño de Nachito asomándose
  const bakeryTimers = new WeakMap();
  const bakeryStates = new WeakMap();

  function setBakeryCard(fan, targetIdx) {
    const cards = Array.from(fan.querySelectorAll('.bakery-card'));
    if (!cards.length) return;
    const total = cards.length;
    const activeIdx = ((targetIdx % total) + total) % total;
    const leftIdx = (activeIdx - 1 + total) % total;
    const rightIdx = (activeIdx + 1) % total;
    bakeryStates.set(fan, activeIdx);

    cards.forEach((card, idx) => {
      card.classList.remove('is-active', 'is-left', 'is-right');
      if (idx === activeIdx) {
        card.classList.add('is-active');
      } else if (idx === leftIdx) {
        card.classList.add('is-left');
      } else if (idx === rightIdx) {
        card.classList.add('is-right');
      }
    });
  }

  function resetBakeryTimer(fan) {
    const existing = bakeryTimers.get(fan);
    if (existing) {
      clearInterval(existing);
      bakeryTimers.delete(fan);
    }
    const cards = fan.querySelectorAll('.bakery-card');
    if (cards.length > 1) {
      const timerId = setInterval(() => {
        const cur = bakeryStates.get(fan) || 0;
        setBakeryCard(fan, cur + 1);
      }, 2800);
      bakeryTimers.set(fan, timerId);
    }
  }

  function syncBakeryFans(activeSlide) {
    slides.forEach((slide) => {
      const fan = slide.querySelector('.bakery-fan');
      if (!fan) return;
      const existing = bakeryTimers.get(fan);
      if (existing) {
        clearInterval(existing);
        bakeryTimers.delete(fan);
      }
      if (slide === activeSlide) {
        setBakeryCard(fan, 0);
        resetBakeryTimer(fan);
      }
    });
  }

  document.querySelectorAll('.bakery-fan').forEach((fan) => {
    const stage = fan.querySelector('.bakery-stage');
    if (!stage) return;
    let bTouchX = 0;
    let bTouchY = 0;
    let bTracking = false;

    stage.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = bakeryStates.get(fan) || 0;
      setBakeryCard(fan, cur + 1);
      resetBakeryTimer(fan);
    });

    stage.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        bTracking = true;
        bTouchX = e.touches[0].clientX;
        bTouchY = e.touches[0].clientY;
      } else {
        bTracking = false;
      }
    }, { passive: true });

    stage.addEventListener('touchcancel', () => {
      bTracking = false;
    }, { passive: true });

    stage.addEventListener('touchend', (e) => {
      if (!bTracking) return;
      bTracking = false;
      const dx = bTouchX - e.changedTouches[0].clientX;
      const dy = bTouchY - e.changedTouches[0].clientY;
      if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy)) {
        e.stopPropagation();
        const cur = bakeryStates.get(fan) || 0;
        setBakeryCard(fan, dx > 0 ? cur + 1 : cur - 1);
        resetBakeryTimer(fan);
      }
    }, { passive: true });
  });

  document.querySelectorAll('.nachito-peek').forEach((peek) => {
    const triggerPeek = (e) => {
      e.stopPropagation();
      peek.classList.remove('is-wiggling');
      void peek.offsetWidth;
      peek.classList.add('is-wiggling');
      playNachitoGiggle();
    };
    peek.addEventListener('click', triggerPeek);
    peek.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerPeek(e);
      }
    });
  });

  // Mosaico 3x3 interactivo (Slide 5)
  const mosaicTimers = new WeakMap();
  const mosaicSpotlightIdx = new WeakMap();

  function stopMosaicTimer(wrap) {
    const existing = mosaicTimers.get(wrap);
    if (existing) {
      clearInterval(existing);
      mosaicTimers.delete(wrap);
    }
  }

  function highlightMosaicTile(wrap, idx) {
    const tiles = Array.from(wrap.querySelectorAll('.mosaic-tile'));
    if (!tiles.length) return;
    const safeIdx = ((idx % tiles.length) + tiles.length) % tiles.length;
    mosaicSpotlightIdx.set(wrap, safeIdx);
    tiles.forEach((tile, i) => {
      tile.classList.toggle('is-spotlight', i === safeIdx);
    });
  }

  function syncMosaicSpotlights(activeSlide) {
    slides.forEach((slide) => {
      const wrap = slide.querySelector('.mosaic-wrap');
      if (!wrap) return;
      stopMosaicTimer(wrap);

      const lightbox = slide.querySelector('.mosaic-lightbox');
      if (lightbox) {
        lightbox.classList.remove('is-open');
        lightbox.setAttribute('aria-hidden', 'true');
      }

      if (slide === activeSlide) {
        highlightMosaicTile(wrap, 0);
        const timerId = setInterval(() => {
          if (lightbox && lightbox.classList.contains('is-open')) return;
          const cur = mosaicSpotlightIdx.get(wrap) || 0;
          highlightMosaicTile(wrap, cur + 1);
        }, 1600);
        mosaicTimers.set(wrap, timerId);
      } else {
        wrap.querySelectorAll('.mosaic-tile').forEach((t) => t.classList.remove('is-spotlight'));
      }
    });
  }

  document.querySelectorAll('.mosaic-wrap').forEach((wrap) => {
    const slideEl = wrap.closest('.slide');
    const modalScope = slideEl || wrap;
    const tiles = Array.from(wrap.querySelectorAll('.mosaic-tile'));
    const lightbox = modalScope.querySelector('.mosaic-lightbox');
    const lbImg = modalScope.querySelector('.mosaic-lb-img');
    const closeBtn = modalScope.querySelector('.mosaic-lb-close');
    const prevLbBtn = modalScope.querySelector('.mosaic-lb-prev');
    const nextLbBtn = modalScope.querySelector('.mosaic-lb-next');
    let lbIndex = 0;

    function openMosaicPhoto(idx) {
      if (!tiles.length || !lightbox || !lbImg) return;
      lbIndex = ((idx % tiles.length) + tiles.length) % tiles.length;
      const img = tiles[lbIndex].querySelector('img');
      if (img) {
        lbImg.src = img.src;
        lbImg.alt = img.alt;
      }
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
    }

    function closeMosaicPhoto() {
      if (!lightbox) return;
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
    }

    tiles.forEach((tile) => {
      tile.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(tile.dataset.mosaicIndex);
        if (!Number.isNaN(idx)) openMosaicPhoto(idx);
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeMosaicPhoto();
      });
    }
    if (prevLbBtn) {
      prevLbBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openMosaicPhoto(lbIndex - 1);
      });
    }
    if (nextLbBtn) {
      nextLbBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openMosaicPhoto(lbIndex + 1);
      });
    }
    if (lightbox) {
      lightbox.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target === lightbox || e.target === lbImg) {
          closeMosaicPhoto();
        }
      });
    }
  });

  // Minijuego Nachito estilo Pou (Slide 6)
  let lastGiggleAt = 0;

  function playNachitoGiggle() {
    if (!musicEnabled) return;
    const now = performance.now();
    if (now - lastGiggleAt < 380) return;
    lastGiggleAt = now;

    const ctx = ensureSfxContext();
    if (!ctx || !sfxMaster) return;

    const t = ctx.currentTime;
    const notes = [580, 740, 660, 860, 780];
    notes.forEach((freq, idx) => {
      const startAt = t + idx * 0.068;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, startAt + 0.055);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.linearRampToValueAtTime(0.24, startAt + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.085);

      osc.connect(gain);
      gain.connect(sfxMaster);
      osc.start(startAt);
      osc.stop(startAt + 0.095);
    });
  }

  function playHatEquipSound() {
    if (!musicEnabled) return;
    const ctx = ensureSfxContext();
    if (!ctx || !sfxMaster) return;

    const t = ctx.currentTime;
    const pop = ctx.createOscillator();
    pop.type = 'triangle';
    pop.frequency.setValueAtTime(340, t);
    pop.frequency.exponentialRampToValueAtTime(780, t + 0.11);

    const popGain = ctx.createGain();
    popGain.gain.setValueAtTime(0.28, t);
    popGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    pop.connect(popGain);
    popGain.connect(sfxMaster);
    pop.start(t);
    pop.stop(t + 0.15);

    setTimeout(() => playNachitoGiggle(), 90);
  }

  document.querySelectorAll('.nachito-game').forEach((game) => {
    const slideEl = game.closest('.slide');
    const character = game.querySelector('.nachito-character');
    const moodPill = game.querySelector('.nachito-mood-pill');
    const moodText = game.querySelector('.js-nachito-mood');
    const wornHat = game.querySelector('.js-worn-hat');
    const heartsLayer = game.querySelector('.js-nachito-hearts');
    const hatSlots = Array.from(game.querySelectorAll('.hat-slot'));
    const clearBtn = game.querySelector('.js-clear-hat');

    let happyTimer = null;
    let isPetting = false;
    let lastPetX = 0;
    let lastPetY = 0;
    let lastHeartAt = 0;
    let petPoints = 0;
    let megaLoveActive = false;

    function spawnNachitoHeart(clientX, clientY) {
      if (!heartsLayer || !character) return;
      const now = performance.now();
      if (now - lastHeartAt < 140) return;
      lastHeartAt = now;

      const rect = character.getBoundingClientRect();
      const x = clientX ? clientX - rect.left : rect.width * 0.5;
      const y = clientY ? clientY - rect.top : rect.height * 0.35;

      const h = document.createElement('span');
      h.className = 'nachito-heart';
      const symbols = ['❤️', '💕', '✨', '🥰'];
      h.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      h.style.left = `${x}px`;
      h.style.top = `${y}px`;
      h.style.setProperty('--hx', `${(Math.random() - 0.5) * 65}px`);
      h.style.setProperty('--hy', `${-60 - Math.random() * 40}px`);
      h.style.setProperty('--hrot', `${(Math.random() - 0.5) * 35}deg`);
      heartsLayer.appendChild(h);
      setTimeout(() => h.remove(), 950);
    }

    function burstHeartsEverywhere() {
      const container = slideEl || game;
      const rect = container.getBoundingClientRect();
      const symbols = ['❤️', '💖', '💕', '💗', '🥰', '💓'];

      for (let i = 0; i < 30; i += 1) {
        const h = document.createElement('span');
        h.className = 'nachito-slide-heart';
        h.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        const startX = rect.width * (0.15 + Math.random() * 0.7);
        const startY = rect.height * (0.25 + Math.random() * 0.55);
        h.style.left = `${startX}px`;
        h.style.top = `${startY}px`;
        h.style.fontSize = `${1.1 + Math.random() * 0.9}rem`;
        h.style.animationDelay = `${Math.random() * 0.35}s`;
        h.style.setProperty('--hx', `${(Math.random() - 0.5) * 240}px`);
        h.style.setProperty('--hy', `${(Math.random() - 0.65) * 260}px`);
        h.style.setProperty('--hrot', `${(Math.random() - 0.5) * 90}deg`);
        container.appendChild(h);
        setTimeout(() => h.remove(), 2100);
      }
    }

    function triggerHappy(durationMs = 2400, moodLabel = '¡Nachito está feliz!', isMega = false) {
      game.classList.add('is-happy');
      if (moodPill) {
        moodPill.classList.toggle('is-mega-love', isMega);
      }
      if (moodText) moodText.textContent = moodLabel;
      if (happyTimer) clearTimeout(happyTimer);
      happyTimer = setTimeout(() => {
        megaLoveActive = false;
        game.classList.remove('is-happy');
        if (moodPill) moodPill.classList.remove('is-mega-love');
        if (moodText) {
          const hasHat = Boolean(wornHat && wornHat.dataset.hat);
          moodText.textContent = hasHat ? 'Nachito con su gorrito' : 'Nachito necesita mimos';
        }
      }, durationMs);
    }

    function registerPet(clientX, clientY) {
      petPoints += 1;
      if (petPoints >= 18) {
        petPoints = 0;
        megaLoveActive = true;
        triggerHappy(3600, 'Gracias, Abi!!!!!', true);
        burstHeartsEverywhere();
        playNachitoGiggle();
        setTimeout(() => playNachitoGiggle(), 240);
        return;
      }

      if (!megaLoveActive) {
        triggerHappy(2200, '¡Jejeje, más cariñito!', false);
      } else {
        triggerHappy(3200, 'Gracias, Abi!!!!!', true);
      }
      spawnNachitoHeart(clientX, clientY);
      playNachitoGiggle();
    }

    function equipHat(hatType) {
      const slot = hatSlots.find((s) => s.dataset.hat === hatType);
      const svg = slot ? slot.querySelector('svg') : null;
      if (!wornHat || !svg) return;

      wornHat.innerHTML = svg.outerHTML;
      wornHat.dataset.hat = hatType;
      wornHat.classList.remove('is-just-equipped');
      void wornHat.offsetWidth;
      wornHat.classList.add('is-just-equipped');

      hatSlots.forEach((s) => s.classList.toggle('is-equipped', s.dataset.hat === hatType));
      if (clearBtn) clearBtn.hidden = false;

      const hatLabels = {
        santa: '¡Nachito navideño!',
        beanie: '¡Nachito abrigadito!',
        chef: '¡Chef Nachito!',
      };
      triggerHappy(2600, hatLabels[hatType] || '¡Qué facha Nachito!');
      spawnNachitoHeart(0, 0);
      playHatEquipSound();
    }

    function clearHat() {
      if (!wornHat) return;
      wornHat.innerHTML = '';
      wornHat.dataset.hat = '';
      hatSlots.forEach((s) => s.classList.remove('is-equipped'));
      if (clearBtn) clearBtn.hidden = true;
      if (moodText && !game.classList.contains('is-happy')) {
        moodText.textContent = 'Nachito necesita mimos';
      }
    }

    if (character) {
      character.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.nachito-worn-hat')) return;
        e.stopPropagation();
        isPetting = true;
        lastPetX = e.clientX;
        lastPetY = e.clientY;
        try { character.setPointerCapture(e.pointerId); } catch {}
        registerPet(e.clientX, e.clientY);
      });

      character.addEventListener('pointermove', (e) => {
        if (!isPetting) return;
        e.stopPropagation();
        const dist = Math.hypot(e.clientX - lastPetX, e.clientY - lastPetY);
        if (dist >= 14) {
          lastPetX = e.clientX;
          lastPetY = e.clientY;
          registerPet(e.clientX, e.clientY);
        }
      });

      ['pointerup', 'pointercancel', 'pointerleave'].forEach((evt) => {
        character.addEventListener(evt, () => {
          isPetting = false;
        });
      });

      character.addEventListener('click', (e) => e.stopPropagation());
      character.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          registerPet(0, 0);
        }
      });
    }

    if (wornHat) {
      wornHat.addEventListener('click', (e) => {
        e.stopPropagation();
        if (wornHat.dataset.hat) clearHat();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        clearHat();
      });
    }

    // Arrastrar gorritos desde la derecha hacia Nachito (o tocar para equipar)
    hatSlots.forEach((slot) => {
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let ghostEl = null;

      slot.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        try { slot.setPointerCapture(e.pointerId); } catch {}

        const svg = slot.querySelector('svg');
        if (svg) {
          ghostEl = document.createElement('div');
          ghostEl.className = 'hat-drag-ghost';
          ghostEl.innerHTML = svg.outerHTML;
          ghostEl.style.left = `${e.clientX}px`;
          ghostEl.style.top = `${e.clientY}px`;
          document.body.appendChild(ghostEl);
        }
        game.classList.add('is-dragging-hat');
      });

      slot.addEventListener('pointermove', (e) => {
        if (!dragging || !ghostEl) return;
        e.stopPropagation();
        ghostEl.style.left = `${e.clientX}px`;
        ghostEl.style.top = `${e.clientY}px`;
      });

      function finishDrag(e, isCancel = false) {
        if (!dragging) return;
        dragging = false;
        game.classList.remove('is-dragging-hat');
        if (ghostEl) {
          ghostEl.remove();
          ghostEl = null;
        }
        if (isCancel) return;

        const movedDist = Math.hypot(e.clientX - startX, e.clientY - startY);
        const hatType = slot.dataset.hat;
        if (!hatType || !character) return;

        // Si tocó el gorrito sin arrastrar o lo soltó sobre Nachito, se lo pone
        if (movedDist < 12) {
          equipHat(hatType);
          return;
        }

        const charRect = character.getBoundingClientRect();
        const overNachito = (
          e.clientX >= charRect.left - 30
          && e.clientX <= charRect.right + 30
          && e.clientY >= charRect.top - 40
          && e.clientY <= charRect.bottom + 20
        );
        if (overNachito) {
          equipHat(hatType);
        }
      }

      slot.addEventListener('pointerup', (e) => finishDrag(e, false));
      slot.addEventListener('pointercancel', (e) => finishDrag(e, true));
      slot.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.detail === 0 && slot.dataset.hat) {
          equipHat(slot.dataset.hat);
        }
      });
    });
  });

  // Secuencia animada en 2 paneles horizontales "Tu Alma Gemela" (Slide 4)
  const soulmateTimers = new WeakMap();

  function revealSoulmatePanel(slider) {
    if (!slider) return;
    slider.classList.add('is-revealed');
    const existing = soulmateTimers.get(slider);
    if (existing) clearTimeout(existing);
    const timerId = setTimeout(() => {
      slider.classList.add('is-merged');
    }, 550);
    soulmateTimers.set(slider, timerId);
  }

  function resetSoulmatePanel(slider) {
    if (!slider) return;
    const existing = soulmateTimers.get(slider);
    if (existing) {
      clearTimeout(existing);
      soulmateTimers.delete(slider);
    }
    slider.classList.remove('is-revealed', 'is-merged');
  }

  function syncSoulmateSequence(activeSlide) {
    slides.forEach((slide) => {
      const slider = slide.querySelector('.soulmate-slider');
      if (!slider) return;
      resetSoulmatePanel(slider);
    });
  }

  document.querySelectorAll('.soulmate-slider').forEach((slider) => {
    let sTouchX = 0;
    let sTouchY = 0;
    let sTracking = false;

    slider.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        sTracking = true;
        sTouchX = e.touches[0].clientX;
        sTouchY = e.touches[0].clientY;
      } else {
        sTracking = false;
      }
    }, { passive: true });

    slider.addEventListener('touchcancel', () => {
      sTracking = false;
    }, { passive: true });

    slider.addEventListener('touchend', (e) => {
      if (!sTracking) return;
      sTracking = false;
      const dx = sTouchX - e.changedTouches[0].clientX;
      const dy = sTouchY - e.changedTouches[0].clientY;
      if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
        e.stopPropagation();
        if (dx > 0 && !slider.classList.contains('is-revealed')) {
          revealSoulmatePanel(slider);
        } else if (dx < 0 && slider.classList.contains('is-revealed')) {
          resetSoulmatePanel(slider);
        }
      }
    }, { passive: true });

    slider.querySelectorAll('.js-reveal-soulmate').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        revealSoulmatePanel(slider);
      });
    });

    slider.querySelectorAll('.js-back-compare').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetSoulmatePanel(slider);
      });
    });
  });

  // Carrusel giratorio 3D con marcos (Slide 3)
  const orbitTimers = new WeakMap();
  const orbitStates = new WeakMap();

  function setOrbitFrame(carousel, targetIdx) {
    const frames = Array.from(carousel.querySelectorAll('.orbit-frame'));
    if (!frames.length) return;

    const total = frames.length;
    const activeIdx = ((targetIdx % total) + total) % total;
    const prevIdx = (activeIdx - 1 + total) % total;
    const nextIdx = (activeIdx + 1) % total;
    const farPrevIdx = (activeIdx - 2 + total) % total;
    const farNextIdx = (activeIdx + 2) % total;

    orbitStates.set(carousel, activeIdx);

    frames.forEach((frame, idx) => {
      frame.classList.remove('is-active', 'is-prev', 'is-next', 'is-far-prev', 'is-far-next');
      if (idx === activeIdx) {
        frame.classList.add('is-active');
      } else if (idx === prevIdx) {
        frame.classList.add('is-prev');
      } else if (idx === nextIdx) {
        frame.classList.add('is-next');
      } else if (total > 3 && idx === farPrevIdx) {
        frame.classList.add('is-far-prev');
      } else if (total > 4 && idx === farNextIdx) {
        frame.classList.add('is-far-next');
      }
    });
  }

  function resetOrbitTimer(carousel) {
    const existing = orbitTimers.get(carousel);
    if (existing) {
      clearInterval(existing);
      orbitTimers.delete(carousel);
    }
    const frames = carousel.querySelectorAll('.orbit-frame');
    if (frames.length > 1) {
      const timerId = setInterval(() => {
        const cur = orbitStates.get(carousel) || 0;
        setOrbitFrame(carousel, cur + 1);
      }, 2500);
      orbitTimers.set(carousel, timerId);
    }
  }

  function syncOrbitCarousels(activeSlide) {
    slides.forEach((slide) => {
      const carousel = slide.querySelector('.orbit-carousel');
      if (!carousel) return;
      const existing = orbitTimers.get(carousel);
      if (existing) {
        clearInterval(existing);
        orbitTimers.delete(carousel);
      }
      if (slide === activeSlide) {
        setOrbitFrame(carousel, 0);
        resetOrbitTimer(carousel);
      }
    });
  }

  document.querySelectorAll('.orbit-carousel').forEach((carousel) => {
    const stage = carousel.querySelector('.orbit-stage');
    if (!stage) return;
    let oTouchX = 0;
    let oTouchY = 0;
    let oTracking = false;

    stage.addEventListener('click', (e) => {
      e.stopPropagation();
      const cur = orbitStates.get(carousel) || 0;
      setOrbitFrame(carousel, cur + 1);
      resetOrbitTimer(carousel);
    });

    stage.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        oTracking = true;
        oTouchX = e.touches[0].clientX;
        oTouchY = e.touches[0].clientY;
      } else {
        oTracking = false;
      }
    }, { passive: true });

    stage.addEventListener('touchcancel', () => {
      oTracking = false;
    }, { passive: true });

    stage.addEventListener('touchend', (e) => {
      if (!oTracking) return;
      oTracking = false;
      const dx = oTouchX - e.changedTouches[0].clientX;
      const dy = oTouchY - e.changedTouches[0].clientY;
      if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy)) {
        e.stopPropagation();
        const cur = orbitStates.get(carousel) || 0;
        setOrbitFrame(carousel, dx > 0 ? cur + 1 : cur - 1);
        resetOrbitTimer(carousel);
      }
    }, { passive: true });
  });

  // Galería animada de fotos (Slide 2)
  const galleryTimers = new WeakMap();
  const galleryStates = new WeakMap();

  function setGalleryPhoto(deck, targetIdx) {
    const cards = Array.from(deck.querySelectorAll('.gallery-card'));
    const dots = Array.from(deck.querySelectorAll('.gallery-dot'));
    if (!cards.length) return;

    const total = cards.length;
    const nextIdx = ((targetIdx % total) + total) % total;
    const prevIdx = (nextIdx - 1 + total) % total;
    const afterIdx = (nextIdx + 1) % total;

    galleryStates.set(deck, nextIdx);

    cards.forEach((card, idx) => {
      card.classList.remove('is-active', 'is-prev', 'is-next');
      if (idx === nextIdx) {
        card.classList.add('is-active');
      } else if (idx === prevIdx) {
        card.classList.add('is-prev');
      } else if (idx === afterIdx) {
        card.classList.add('is-next');
      }
    });

    dots.forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === nextIdx);
    });
  }

  function resetGalleryTimer(deck) {
    const existing = galleryTimers.get(deck);
    if (existing) {
      clearInterval(existing);
      galleryTimers.delete(deck);
    }
    const cards = deck.querySelectorAll('.gallery-card');
    if (cards.length > 1) {
      const timerId = setInterval(() => {
        const cur = galleryStates.get(deck) || 0;
        setGalleryPhoto(deck, cur + 1);
      }, 2800);
      galleryTimers.set(deck, timerId);
    }
  }

  function syncGalleryAutoplay(activeSlide) {
    slides.forEach((slide) => {
      const deck = slide.querySelector('.gallery-deck');
      if (!deck) return;
      const existing = galleryTimers.get(deck);
      if (existing) {
        clearInterval(existing);
        galleryTimers.delete(deck);
      }

      if (slide === activeSlide) {
        setGalleryPhoto(deck, 0);
        resetGalleryTimer(deck);
      }
    });
  }

  document.querySelectorAll('.gallery-deck').forEach((deck) => {
    const stage = deck.querySelector('.gallery-stage');
    if (stage) {
      let gTouchX = 0;
      let gTouchY = 0;
      let gTracking = false;

      stage.addEventListener('click', (e) => {
        e.stopPropagation();
        const cur = galleryStates.get(deck) || 0;
        setGalleryPhoto(deck, cur + 1);
        resetGalleryTimer(deck);
      });

      stage.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          gTracking = true;
          gTouchX = e.touches[0].clientX;
          gTouchY = e.touches[0].clientY;
        } else {
          gTracking = false;
        }
      }, { passive: true });

      stage.addEventListener('touchcancel', () => {
        gTracking = false;
      }, { passive: true });

      stage.addEventListener('touchend', (e) => {
        if (!gTracking) return;
        gTracking = false;
        const dx = gTouchX - e.changedTouches[0].clientX;
        const dy = gTouchY - e.changedTouches[0].clientY;
        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
          e.stopPropagation();
          const cur = galleryStates.get(deck) || 0;
          setGalleryPhoto(deck, dx > 0 ? cur + 1 : cur - 1);
          resetGalleryTimer(deck);
        }
      }, { passive: true });
    }

    deck.querySelectorAll('.gallery-dot').forEach((dot) => {
      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(dot.dataset.photoIndex);
        if (!Number.isNaN(idx)) {
          setGalleryPhoto(deck, idx);
          resetGalleryTimer(deck);
        }
      });
    });
  });

  function nextSlide() {
    if (!giftOpened || isUnwrappingTransition) return;
    unlockAudioOnFirstGesture();
    if (currentIndex < slides.length - 1) {
      goToSlide(currentIndex + 1);
    }
  }

  function prevSlide() {
    if (!giftOpened || isUnwrappingTransition) return;
    unlockAudioOnFirstGesture();
    if (currentIndex > 0) {
      goToSlide(currentIndex - 1);
    }
  }

  // Botones
  document.querySelectorAll('.js-next-slide').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      unlockAudioOnFirstGesture();
      nextSlide();
    });
  });

  document.querySelectorAll('.js-restart-slides').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!giftOpened || isUnwrappingTransition) return;
      goToSlide(0);
    });
  });

  progressSegments.forEach((seg) => {
    seg.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!giftOpened || isUnwrappingTransition) return;
      const idx = Number(seg.dataset.index);
      if (!Number.isNaN(idx)) goToSlide(idx);
    });
  });

  // Tap en la pantalla (lado izquierdo retrocede, resto avanza)
  if (viewport) {
    viewport.addEventListener('click', (e) => {
      if (!giftOpened || isUnwrappingTransition) return;
      if (e.target.closest('button, a, video, input, .letter-card, .scratch-card, .scratch-letter-content, .cinema-modal, .mosaic-lightbox, .nachito-game, .nachito-peek')) return;
      const rect = viewport.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      if (clickX < rect.width * 0.25 && currentIndex > 0) {
        prevSlide();
      } else {
        nextSlide();
      }
    });

    // Gestos táctiles (deslizar hacia arriba/abajo)
    let touchStartY = 0;
    let touchStartX = 0;
    let viewportTracking = false;
    viewport.addEventListener('touchstart', (e) => {
      if (!giftOpened || isUnwrappingTransition) return;
      unlockAudioOnFirstGesture();
      if (e.touches.length !== 1) {
        viewportTracking = false;
        return;
      }
      viewportTracking = true;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    viewport.addEventListener('touchcancel', () => {
      viewportTracking = false;
    }, { passive: true });

    viewport.addEventListener('touchend', (e) => {
      if (!viewportTracking || !giftOpened || isUnwrappingTransition) return;
      viewportTracking = false;
      if (e.target.closest('.letter-card, .scratch-letter-content, .scratch-canvas, .nachito-character, .nachito-hat-rack, .cinema-modal, .mosaic-lightbox')) return;
      const touchEndY = e.changedTouches[0].clientY;
      const touchEndX = e.changedTouches[0].clientX;
      const deltaY = touchStartY - touchEndY;
      const deltaX = touchStartX - touchEndX;
      if (Math.abs(deltaY) > 32 && Math.abs(deltaY) > Math.abs(deltaX)) {
        if (deltaY > 0) nextSlide();
        else prevSlide();
      }
    }, { passive: true });
  }

  // Teclado y rueda del mouse en escritorio
  document.addEventListener('keydown', (e) => {
    if (!giftOpened || isUnwrappingTransition) return;
    if (e.target && e.target.closest && e.target.closest('#giftOverlay')) return;
    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;

    if (e.key === 'Escape') {
      const openModalClose = document.querySelector('.cinema-modal.is-open .cinema-modal-close, .mosaic-lightbox.is-open .mosaic-lb-close');
      if (openModalClose) {
        openModalClose.click();
        return;
      }
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      nextSlide();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      prevSlide();
    }
  });

  window.addEventListener('resize', () => {
    const activeSlide = slides[currentIndex];
    if (activeSlide) syncScratchCards(activeSlide);
  }, { passive: true });

  let wheelLock = false;
  if (viewport) {
    viewport.addEventListener('wheel', (e) => {
      if (!giftOpened || isUnwrappingTransition) return;
      if (e.target.closest('.letter-card, .scratch-letter-content, .cinema-modal, .mosaic-lightbox')) return;
      if (wheelLock || Math.abs(e.deltaY) < 25) return;
      wheelLock = true;
      if (e.deltaY > 0) nextSlide();
      else prevSlide();
      setTimeout(() => { wheelLock = false; }, 550);
    }, { passive: true });
  }

  // Inicializar primer slide e interacción del regalo
  function spawnParticles(clientX, clientY, count = 4, symbols = ['✨', '❤️', '🎀', '💥']) {
    if (!giftParticlesLayer || !giftOverlay) return;
    const rect = giftOverlay.getBoundingClientRect();
    const x = clientX ? clientX - rect.left : rect.width / 2;
    const y = clientY ? clientY - rect.top : rect.height / 2;

    for (let i = 0; i < count; i += 1) {
      const p = document.createElement('span');
      p.className = 'gift-particle';
      p.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      p.style.setProperty('--dx', `${(Math.random() - 0.5) * 180}px`);
      p.style.setProperty('--dy', `${(Math.random() - 0.7) * 190}px`);
      p.style.setProperty('--rot', `${(Math.random() - 0.5) * 220}deg`);
      giftParticlesLayer.appendChild(p);
      setTimeout(() => p.remove(), 900);
    }
  }

  function updateTearVisuals(progress) {
    if (giftTearGlow) {
      giftTearGlow.style.opacity = `${Math.min(0.95, progress / 100)}`;
      giftTearGlow.style.transform = `scale(${0.35 + (progress / 100) * 0.9})`;
    }
    if (giftCrackHole && giftCrackLine) {
      const halfSpan = (progress / 100) * 350;
      const spread = (progress / 100) * 44;
      const topY = Math.max(0, 350 - halfSpan);
      const botY = Math.min(700, 350 + halfSpan);
      const midTop = 350 - halfSpan * 0.45;
      const midBot = 350 + halfSpan * 0.45;

      const leftPts = [
        `60,${topY}`,
        `${60 - spread * 0.55},${midTop}`,
        `${60 - spread},${350}`,
        `${60 - spread * 0.6},${midBot}`,
        `60,${botY}`,
      ];
      const rightPts = [
        `${60 + spread * 0.6},${midBot}`,
        `${60 + spread},${350}`,
        `${60 + spread * 0.55},${midTop}`,
      ];

      giftCrackHole.setAttribute('points', [...leftPts, ...rightPts].join(' '));
      giftCrackLine.setAttribute('points', leftPts.join(' '));
      giftCrackLine.style.opacity = progress > 5 ? '1' : '0';
    }

    if (giftPromptText) {
      if (progress >= 88) {
        giftPromptText.textContent = '¡UN ÚLTIMO IMPULSO! ¡VA A EXPLOTAR!';
        giftOverlay.classList.add('is-intense');
      } else if (progress >= 70) {
        giftPromptText.textContent = '¡NO PARES! ¡Se está abriendo por completo!';
      } else if (progress >= 45) {
        giftPromptText.textContent = '¡Más rápido! Ya se ve la luz adentro...';
      } else if (progress >= 20) {
        giftPromptText.textContent = '¡Eso! El papel empieza a ceder...';
      } else {
        giftPromptText.textContent = '¡Frota o toca rápido para romper el regalo!';
      }
    }
  }

  function openGift() {
    if (giftOpened || !giftOverlay) return;
    giftOpened = true;
    isUnwrappingTransition = true;
    if (giftSecretModal) giftSecretModal.hidden = true;
    if (giftSecretBtn) giftSecretBtn.hidden = true;
    updateTearVisuals(100);
    giftOverlay.classList.remove('is-intense');
    if (giftTearGlow) giftTearGlow.style.opacity = '';
    if (giftCrackLine) giftCrackLine.style.opacity = '';
    playGiftBurstSound();

    if (navigator.vibrate) {
      navigator.vibrate([55, 30, 100]);
    }

    const rect = giftOverlay.getBoundingClientRect();
    spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 28, ['❤️', '💖', '✨', '🎉', '💕', '🌟']);

    giftOverlay.classList.add('is-unwrapped');

    // Arranca la música con entrada suave junto a la explosión (reseteada a startSeconds / 0:00)
    const firstSlide = slides[0];
    if (musicEnabled) {
      playAudioNow(
        resolveTargetAudioUrl(firstSlide),
        true,
        resolveTargetAudioStart(firstSlide),
        resolveTargetAudioVolume(firstSlide)
      );
    }

    // Mantiene la luz deslumbrante más tiempo y luego revela el primer slide
    setTimeout(() => {
      isUnwrappingTransition = false;
      if (firstSlide) {
        firstSlide.classList.remove('is-gift-locked');
        firstSlide.classList.remove('slide--active');
        void firstSlide.offsetWidth;
        firstSlide.classList.add('slide--active');
      }
    }, 1050);

    setTimeout(() => {
      giftOverlay.style.display = 'none';
    }, 2300);
  }

  if (giftOverlay) {
    let tearProgress = 0;
    let isPressing = false;
    let lastX = 0;
    let lastY = 0;
    let lastBurstAt = 0;
    let lastShakeAt = 0;
    let lastActionAt = performance.now();

    let isTimerLocked = giftOverlay.dataset.timerLocked === '1';
    const unlockAtMs = Number(giftOverlay.dataset.unlockMs || '0');
    const serverNowMs = Number(giftOverlay.dataset.serverNowMs || '0');
    const clockOffsetMs = serverNowMs > 0 ? (serverNowMs - Date.now()) : 0;
    let countdownInterval = null;
    let lastLockedNoticeAt = 0;

    function getSyncedNowMs() {
      return Date.now() + clockOffsetMs;
    }

    function unlockGiftFromTimer() {
      if (!isTimerLocked) return;
      isTimerLocked = false;
      giftOverlay.dataset.timerLocked = '0';
      giftOverlay.classList.remove('is-timer-locked', 'is-locked-bump');
      if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
      }
      if (giftCountdownBox) {
        giftCountdownBox.hidden = true;
      }
      if (giftPromptText) {
        giftPromptText.textContent = '¡Ya es hora! ¡Frota o toca rápido para romper el regalo!';
      }
      const rect = giftOverlay.getBoundingClientRect();
      spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 16, ['✨', '🎄', '❤️', '🎁']);
      if (navigator.vibrate) {
        navigator.vibrate([40, 30, 60]);
      }
    }

    function renderCountdown() {
      if (!isTimerLocked) return;
      const remainingMs = unlockAtMs - getSyncedNowMs();
      if (remainingMs <= 0) {
        unlockGiftFromTimer();
        return;
      }
      const totalSeconds = Math.ceil(remainingMs / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const mins = Math.floor((totalSeconds % 3600) / 60);
      const secs = totalSeconds % 60;
      if (cdHours) cdHours.textContent = String(hours).padStart(2, '0');
      if (cdMins) cdMins.textContent = String(mins).padStart(2, '0');
      if (cdSecs) cdSecs.textContent = String(secs).padStart(2, '0');
    }

    if (isTimerLocked && unlockAtMs > 0) {
      renderCountdown();
      countdownInterval = setInterval(renderCountdown, 500);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) renderCountdown();
      });
      window.addEventListener('focus', renderCountdown);
      window.addEventListener('pageshow', renderCountdown);
    }

    function minCheckpoint(progress) {
      if (progress >= 88) return 88;
      if (progress >= 70) return 70;
      if (progress >= 45) return 45;
      if (progress >= 20) return 20;
      return 0;
    }

    // Si deja de frotar/tocar un segundo, el papel ofrece un poco de resistencia
    const resistanceTimer = setInterval(() => {
      if (giftOpened) {
        clearInterval(resistanceTimer);
        return;
      }
      if (isTimerLocked) return;
      if (performance.now() - lastActionAt > 650 && tearProgress > 0) {
        const floor = minCheckpoint(tearProgress);
        if (tearProgress > floor) {
          tearProgress = Math.max(floor, tearProgress - 0.7);
          if (tearProgress < 88) {
            giftOverlay.classList.remove('is-intense');
          }
          updateTearVisuals(tearProgress);
        }
      }
    }, 120);

    function addTear(amount, x, y, isTap = false) {
      if (giftOpened) return;
      if (isTimerLocked) {
        const now = performance.now();
        if (isTap && now - lastLockedNoticeAt > 350) {
          lastLockedNoticeAt = now;
          giftOverlay.classList.remove('is-locked-bump');
          void giftOverlay.offsetWidth;
          giftOverlay.classList.add('is-locked-bump');
          spawnParticles(x, y, 3, ['⏳', '🔒', '✨']);
          if (navigator.vibrate) {
            navigator.vibrate(15);
          }
        }
        return;
      }
      ensureSfxContext();
      primeAudioSilently();
      const now = performance.now();
      lastActionAt = now;
      tearProgress = Math.min(100, tearProgress + amount);
      if (tearProgress < 100) {
        updateTearSound(tearProgress, isTap);
      }
      giftOverlay.classList.add('is-ripping');
      // Limita el reflow forzado de sacudida para evitar jank durante el arrastre continuo
      if (isTap || now - lastShakeAt > 180) {
        lastShakeAt = now;
        giftOverlay.classList.remove('is-shaking');
        void giftOverlay.offsetWidth;
        giftOverlay.classList.add('is-shaking');
      }

      if (navigator.vibrate && now - lastBurstAt > 120) {
        navigator.vibrate(10);
      }

      if (now - lastBurstAt > 95) {
        spawnParticles(x, y, tearProgress > 70 ? 6 : 3);
        lastBurstAt = now;
      }

      updateTearVisuals(tearProgress);
      if (tearProgress >= 100) {
        openGift();
      }
    }

    giftOverlay.addEventListener('pointerdown', (e) => {
      if (e.target && e.target.closest && e.target.closest('.gift-secret-btn, .gift-secret-modal')) return;
      isPressing = true;
      lastX = e.clientX;
      lastY = e.clientY;
      addTear(3.2, e.clientX, e.clientY, true);
    });

    giftOverlay.addEventListener('pointermove', (e) => {
      if (e.target && e.target.closest && e.target.closest('.gift-secret-btn, .gift-secret-modal')) return;
      if (!isPressing && e.pointerType === 'mouse') return;
      if (giftOpened || isTimerLocked) return;
      if (!isPressing) {
        isPressing = true;
        lastX = e.clientX;
        lastY = e.clientY;
        return;
      }
      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (dist >= 16) {
        lastX = e.clientX;
        lastY = e.clientY;
        addTear(Math.min(1.9, dist * 0.028), e.clientX, e.clientY, false);
      }
    });

    ['pointerup', 'pointercancel', 'touchend'].forEach((evt) => {
      giftOverlay.addEventListener(evt, () => {
        isPressing = false;
        if (giftOpened && musicEnabled && audioEl && !audioPlayInFlight && (audioEl.paused || audioEl.muted)) {
          const firstSlide = slides[0];
          playAudioNow(
            resolveTargetAudioUrl(firstSlide),
            true,
            resolveTargetAudioStart(firstSlide),
            resolveTargetAudioVolume(firstSlide)
          );
        }
      });
    });

    giftOverlay.addEventListener('keydown', (e) => {
      if (e.target && e.target.closest && e.target.closest('.gift-secret-btn, .gift-secret-modal')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        addTear(5, 0, 0, true);
      }
    });

    if (giftSecretBtn && giftSecretModal) {
      giftSecretBtn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      giftSecretBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (giftSecretError) giftSecretError.hidden = true;
        giftSecretModal.hidden = false;
        if (giftSecretInput) {
          giftSecretInput.value = '';
          setTimeout(() => giftSecretInput.focus(), 40);
        }
      });

      const closeSecretModal = (e) => {
        if (e) e.stopPropagation();
        giftSecretModal.hidden = true;
      };

      if (giftSecretCancel) {
        giftSecretCancel.addEventListener('click', closeSecretModal);
      }
      giftSecretModal.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
      });
      giftSecretModal.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.target === giftSecretModal) closeSecretModal();
      });
      giftSecretModal.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeSecretModal(e);
      });
    }

    if (giftSecretForm) {
      giftSecretForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!giftSecretInput) return;
        const codeVal = giftSecretInput.value.trim();
        if (!codeVal) return;

        ensureSfxContext();
        primeAudioSilently();

        try {
          const resp = await fetch(giftSecretForm.action, {
            method: 'POST',
            body: new FormData(giftSecretForm),
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
          });
          const data = await resp.json();
          if (resp.ok && data.ok) {
            if (giftSecretModal) giftSecretModal.hidden = true;
            unlockGiftFromTimer();
            openGift();
            return;
          }
          if (giftSecretError) {
            giftSecretError.textContent = data.error || 'Clave incorrecta.';
            giftSecretError.hidden = false;
          }
          giftSecretInput.select();
        } catch (err) {
          giftSecretForm.submit();
        }
      });
    }
  }

  goToSlide(0);
})();
