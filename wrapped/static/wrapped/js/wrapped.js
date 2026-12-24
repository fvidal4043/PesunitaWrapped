(() => {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const progressSegments = Array.from(document.querySelectorAll('.progress-segment'));
  const counterEl = document.getElementById('slideCounter');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const viewport = document.getElementById('slidesViewport');
  const audioEl = document.getElementById('wrappedAudio');
  const musicToggle = document.getElementById('musicToggle');

  if (!slides.length) return;

  let currentIndex = 0;
  let musicEnabled = true; // Siempre activa por defecto
  let audioActuallyPlaying = false;
  let currentTrackUrl = audioEl ? (audioEl.getAttribute('src') || '') : '';
  const defaultTrackUrl = audioEl ? (audioEl.dataset.defaultSrc || '') : '';
  const chartInstances = new Map();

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

  function playAudioNow(targetUrl) {
    if (!audioEl || !musicEnabled) return;
    const urlToPlay = targetUrl || currentTrackUrl || defaultTrackUrl;
    if (!urlToPlay) return;

    if (currentTrackUrl !== urlToPlay) {
      currentTrackUrl = urlToPlay;
      audioEl.src = urlToPlay;
    }

    audioEl.volume = 0.45;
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

  // Intenta reproducir apenas carga la página; si el navegador bloquea autoplay,
  // se desbloquea automáticamente en el primer toque/clic en cualquier parte.
  function unlockAudioOnFirstGesture(e) {
    if (e && e.target && e.target.closest && e.target.closest('#musicToggle')) return;
    if (!audioEl || !musicEnabled || !audioEl.paused) return;
    const activeSlide = slides[currentIndex];
    if (activeSlide && activeSlide.querySelector('video.slide-video')) return;
    playAudioNow(resolveTargetAudioUrl(activeSlide));
  }

  if (audioEl) {
    audioEl.addEventListener('play', () => {
      audioActuallyPlaying = true;
      updateMusicButton();
    });
    audioEl.addEventListener('pause', () => {
      if (!musicEnabled) {
        audioActuallyPlaying = false;
        updateMusicButton();
      }
    });
    audioEl.addEventListener('canplay', () => {
      if (musicEnabled && audioEl.paused) {
        const activeSlide = slides[currentIndex];
        if (!activeSlide || !activeSlide.querySelector('video.slide-video')) {
          playAudioNow(resolveTargetAudioUrl(activeSlide));
        }
      }
    });
    window.addEventListener('load', () => {
      if (musicEnabled && audioEl.paused) {
        const activeSlide = slides[currentIndex];
        if (!activeSlide || !activeSlide.querySelector('video.slide-video')) {
          playAudioNow(resolveTargetAudioUrl(activeSlide));
        }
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

    if (musicEnabled) {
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

  // Inicializar primer slide e intentar arrancar la música
  goToSlide(0);
})();
