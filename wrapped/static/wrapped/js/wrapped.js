(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const progressSegments = Array.from(document.querySelectorAll('.progress-segment'));
  const counterEl = document.getElementById('slideCounter');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const viewport = document.getElementById('slidesViewport');
  const audioEl = document.getElementById('wrappedAudio');
  const musicToggle = document.getElementById('musicToggle');
  const giftOverlay = document.getElementById('giftOverlay');
  const giftPromptText = document.getElementById('giftPromptText');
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
  let currentTrackUrl = audioEl ? (audioEl.getAttribute('src') || '') : '';
  const defaultTrackUrl = audioEl ? (audioEl.dataset.defaultSrc || '') : '';
  const chartInstances = new Map();

  // Motor Web Audio API para sonidos de rasgado creciente y explosión mágica
  let sfxCtx = null;
  let sfxNoiseBuffer = null;
  let lastSfxTick = 0;

  function ensureSfxContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sfxCtx) {
      sfxCtx = new AudioCtx();
      const length = Math.floor(sfxCtx.sampleRate * 0.8);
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

  function playTearSound(progress) {
    if (!musicEnabled) return;
    const nowMs = performance.now();
    if (nowMs - lastSfxTick < 65) return;
    lastSfxTick = nowMs;

    const ctx = ensureSfxContext();
    if (!ctx || !sfxNoiseBuffer) return;

    const t = ctx.currentTime;
    const ratio = Math.max(0, Math.min(1, progress / 100));

    // 1) Crujido corto de papel rasgándose
    const noise = ctx.createBufferSource();
    noise.buffer = sfxNoiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100 + ratio * 1900, t);
    filter.Q.setValueAtTime(1.8, t);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08 + ratio * 0.1, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(t);
    noise.stop(t + 0.08);

    // 2) Tono ascendente de tensión creciente
    const osc = ctx.createOscillator();
    osc.type = ratio > 0.65 ? 'sawtooth' : 'triangle';
    const baseFreq = 220 * Math.pow(3.4, ratio);
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.12, t + 0.11);

    const oscFilter = ctx.createBiquadFilter();
    oscFilter.type = 'lowpass';
    oscFilter.frequency.setValueAtTime(1200 + ratio * 2800, t);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.035 + ratio * 0.065, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);

    osc.connect(oscFilter);
    oscFilter.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  function playGiftBurstSound() {
    if (!musicEnabled) return;
    const ctx = ensureSfxContext();
    if (!ctx || !sfxNoiseBuffer) return;

    const t = ctx.currentTime;

    // 1) Impacto / explosión cálida
    const boomOsc = ctx.createOscillator();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(160, t);
    boomOsc.frequency.exponentialRampToValueAtTime(38, t + 0.48);

    const boomGain = ctx.createGain();
    boomGain.gain.setValueAtTime(0.45, t);
    boomGain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);

    boomOsc.connect(boomGain);
    boomGain.connect(ctx.destination);
    boomOsc.start(t);
    boomOsc.stop(t + 0.54);

    // 2) Ráfaga de confeti / estallido de aire
    const burstNoise = ctx.createBufferSource();
    burstNoise.buffer = sfxNoiseBuffer;
    const burstFilter = ctx.createBiquadFilter();
    burstFilter.type = 'lowpass';
    burstFilter.frequency.setValueAtTime(2400, t);
    burstFilter.frequency.exponentialRampToValueAtTime(220, t + 0.55);

    const burstGain = ctx.createGain();
    burstGain.gain.setValueAtTime(0.32, t);
    burstGain.gain.exponentialRampToValueAtTime(0.001, t + 0.56);

    burstNoise.connect(burstFilter);
    burstFilter.connect(burstGain);
    burstGain.connect(ctx.destination);
    burstNoise.start(t);
    burstNoise.stop(t + 0.58);

    // 3) Destello musical ascendente mágico
    const chimeNotes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    chimeNotes.forEach((freq, idx) => {
      const startAt = t + idx * 0.055;
      const chime = ctx.createOscillator();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(freq, startAt);

      const chimeGain = ctx.createGain();
      chimeGain.gain.setValueAtTime(0.001, startAt);
      chimeGain.gain.linearRampToValueAtTime(0.11, startAt + 0.02);
      chimeGain.gain.exponentialRampToValueAtTime(0.0008, startAt + 0.95);

      chime.connect(chimeGain);
      chimeGain.connect(ctx.destination);
      chime.start(startAt);
      chime.stop(startAt + 0.98);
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

  function playAudioNow(targetUrl, restartFromZero = false) {
    if (!audioEl || !musicEnabled) return;
    const urlToPlay = targetUrl || currentTrackUrl || defaultTrackUrl;
    if (!urlToPlay) return;

    if (currentTrackUrl !== urlToPlay) {
      currentTrackUrl = urlToPlay;
      audioEl.src = urlToPlay;
    }

    audioEl.muted = false;
    audioEl.volume = 0.5;
    if (restartFromZero) {
      try {
        audioEl.currentTime = 0;
      } catch {
        // Ignora si aún no carga metadata
      }
    }
    const playPromise = audioEl.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          audioActuallyPlaying = true;
          updateMusicButton();
        })
        .catch(() => {
          audioActuallyPlaying = false;
          updateMusicButton();
        });
    }
  }

  // Pre-autoriza el <audio> en silencio durante el primer toque sobre el regalo
  // para que iOS/Android permitan arrancar el sonido exacto al romperse el papel.
  function primeAudioSilently() {
    if (!audioEl || audioPrimed || !musicEnabled) return;
    audioEl.muted = true;
    const p = audioEl.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        audioPrimed = true;
      }).catch(() => {});
    }
  }

  // Desbloqueo general tras abrir el regalo si hiciera falta
  function unlockAudioOnFirstGesture(e) {
    if (!giftOpened) return;
    if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) return;
    if (!audioEl || !musicEnabled || (!audioEl.paused && !audioEl.muted)) return;
    const activeSlide = slides[currentIndex];
    if (activeSlide && activeSlide.querySelector('video.slide-video')) return;
    playAudioNow(resolveTargetAudioUrl(activeSlide));
  }

  if (audioEl) {
    audioEl.addEventListener('play', () => {
      if (!audioEl.muted) {
        audioActuallyPlaying = true;
        updateMusicButton();
      }
    });
    audioEl.addEventListener('pause', () => {
      if (!musicEnabled) {
        audioActuallyPlaying = false;
        updateMusicButton();
      }
    });

    ['pointerdown', 'touchstart', 'click', 'keydown'].forEach((evtName) => {
      document.addEventListener(evtName, unlockAudioOnFirstGesture, { passive: true });
    });
  }

  if (musicToggle && audioEl) {
    musicToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (musicEnabled && !audioEl.paused) {
        musicEnabled = false;
        audioActuallyPlaying = false;
        audioEl.pause();
      } else {
        musicEnabled = true;
        const activeSlide = slides[currentIndex];
        if (!activeSlide.querySelector('video.slide-video')) {
          playAudioNow(resolveTargetAudioUrl(activeSlide));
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

    if (musicEnabled && giftOpened) {
      playAudioNow(resolveTargetAudioUrl(activeSlide));
    }
  }

  function goToSlide(targetIndex) {
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    currentIndex = targetIndex;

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
    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = currentIndex === slides.length - 1;

    const activeSlide = slides[currentIndex];
    animateCountUp(activeSlide);
    renderChartIfNeeded(activeSlide);
    handleSlideMedia(activeSlide);
    updateMusicButton();
  }

  function nextSlide() {
    unlockAudioOnFirstGesture();
    if (currentIndex < slides.length - 1) {
      goToSlide(currentIndex + 1);
    }
  }

  function prevSlide() {
    unlockAudioOnFirstGesture();
    if (currentIndex > 0) {
      goToSlide(currentIndex - 1);
    }
  }

  // Botones
  if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopPropagation(); nextSlide(); });
  if (prevBtn) prevBtn.addEventListener('click', (e) => { e.stopPropagation(); prevSlide(); });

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
      goToSlide(0);
    });
  });

  progressSegments.forEach((seg) => {
    seg.addEventListener('click', (e) => {
      e.stopPropagation();
      const idx = Number(seg.dataset.index);
      if (!Number.isNaN(idx)) goToSlide(idx);
    });
  });

  // Tap en la pantalla (lado izquierdo retrocede, resto avanza)
  if (viewport) {
    viewport.addEventListener('click', (e) => {
      if (e.target.closest('button, a, video, input, .letter-card')) return;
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
    viewport.addEventListener('touchstart', (e) => {
      unlockAudioOnFirstGesture();
      if (e.touches.length !== 1) return;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    viewport.addEventListener('touchend', (e) => {
      if (e.target.closest('.letter-card')) return;
      const touchEndY = e.changedTouches[0].clientY;
      const touchEndX = e.changedTouches[0].clientX;
      const deltaY = touchStartY - touchEndY;
      const deltaX = touchStartX - touchEndX;
      if (Math.abs(deltaY) > 45 && Math.abs(deltaY) > Math.abs(deltaX)) {
        if (deltaY > 0) nextSlide();
        else prevSlide();
      }
    }, { passive: true });
  }

  // Teclado y rueda del mouse en escritorio
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
      nextSlide();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      prevSlide();
    }
  });

  let wheelLock = false;
  if (viewport) {
    viewport.addEventListener('wheel', (e) => {
      if (e.target.closest('.letter-card')) return;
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
      if (progress >= 82) {
        giftPromptText.textContent = '¡UN POCO MÁS! ¡ESTÁ POR EXPLOTAR!';
        giftOverlay.classList.add('is-intense');
      } else if (progress >= 55) {
        giftPromptText.textContent = '¡Más rápido! Se viene algo épico...';
      } else if (progress >= 25) {
        giftPromptText.textContent = '¡Eso! Se está rasgando, sigue así...';
      } else {
        giftPromptText.textContent = '¡Frota o toca rápido para romper el regalo!';
      }
    }
  }

  function openGift() {
    if (giftOpened || !giftOverlay) return;
    giftOpened = true;
    updateTearVisuals(100);
    giftOverlay.classList.remove('is-intense');
    playGiftBurstSound();

    if (navigator.vibrate) {
      navigator.vibrate([45, 30, 90]);
    }

    const rect = giftOverlay.getBoundingClientRect();
    spawnParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 26, ['❤️', '💖', '✨', '🎉', '💕', '🌟']);

    giftOverlay.classList.add('is-unwrapped');

    // Arranca la música desde el principio justo al romperse el regalo
    const firstSlide = slides[0];
    if (musicEnabled) {
      playAudioNow(resolveTargetAudioUrl(firstSlide), true);
    }

    // Mantiene la luz deslumbrante un momento y luego revela el primer slide
    setTimeout(() => {
      if (firstSlide) {
        firstSlide.classList.remove('is-gift-locked');
        firstSlide.classList.remove('slide--active');
        void firstSlide.offsetWidth;
        firstSlide.classList.add('slide--active');
      }
    }, 850);

    setTimeout(() => {
      giftOverlay.style.display = 'none';
    }, 1950);
  }

  if (giftOverlay) {
    let tearProgress = 0;
    let isPressing = false;
    let lastX = 0;
    let lastY = 0;
    let lastBurstAt = 0;
    let lastActionAt = performance.now();

    function minCheckpoint(progress) {
      if (progress >= 80) return 80;
      if (progress >= 55) return 55;
      if (progress >= 25) return 25;
      return 0;
    }

    // Si deja de frotar/tocar un segundo, el papel ofrece un poco de resistencia
    const resistanceTimer = setInterval(() => {
      if (giftOpened) {
        clearInterval(resistanceTimer);
        return;
      }
      if (performance.now() - lastActionAt > 650 && tearProgress > 0) {
        const floor = minCheckpoint(tearProgress);
        if (tearProgress > floor) {
          tearProgress = Math.max(floor, tearProgress - 0.8);
          if (tearProgress < 82) {
            giftOverlay.classList.remove('is-intense');
          }
          updateTearVisuals(tearProgress);
        }
      }
    }, 120);

    function addTear(amount, x, y) {
      if (giftOpened) return;
      ensureSfxContext();
      primeAudioSilently();
      lastActionAt = performance.now();
      tearProgress = Math.min(100, tearProgress + amount);
      if (tearProgress < 100) {
        playTearSound(tearProgress);
      }
      giftOverlay.classList.add('is-ripping');
      giftOverlay.classList.remove('is-shaking');
      void giftOverlay.offsetWidth;
      giftOverlay.classList.add('is-shaking');

      if (navigator.vibrate && performance.now() - lastBurstAt > 120) {
        navigator.vibrate(10);
      }

      const now = performance.now();
      if (now - lastBurstAt > 90) {
        spawnParticles(x, y, tearProgress > 70 ? 6 : 3);
        lastBurstAt = now;
      }

      updateTearVisuals(tearProgress);
      if (tearProgress >= 100) {
        openGift();
      }
    }

    giftOverlay.addEventListener('pointerdown', (e) => {
      isPressing = true;
      lastX = e.clientX;
      lastY = e.clientY;
      addTear(5, e.clientX, e.clientY);
    });

    giftOverlay.addEventListener('pointermove', (e) => {
      if (!isPressing && e.pointerType === 'mouse') return;
      if (giftOpened) return;
      const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      if (dist >= 16) {
        lastX = e.clientX;
        lastY = e.clientY;
        addTear(Math.min(3.5, dist * 0.052), e.clientX, e.clientY);
      }
    });

    ['pointerup', 'pointercancel'].forEach((evt) => {
      giftOverlay.addEventListener(evt, () => {
        isPressing = false;
      });
    });

    giftOverlay.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        addTear(8, 0, 0);
      }
    });
  }

  goToSlide(0);
})();
