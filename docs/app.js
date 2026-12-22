(() => {
  'use strict';

  const TOTAL_STARS = 5;
  const POINTS_PER_STAR = 200;
  const TIME_BONUS_PER_STAR = 50;
  const INITIAL_TIME = 300;
  const TIME_SCALE = 2.5;

  const hudScore = document.getElementById('hud-score');
  const hudStars = document.getElementById('hud-stars');
  const hudTime = document.getElementById('hud-time');
  const hudBanner = document.getElementById('hud-banner');

  const stageShell = document.getElementById('game-stage-shell');
  const stageOverlay = document.getElementById('stage-overlay');
  const statusDot = document.getElementById('stage-status-dot');
  const statusText = document.getElementById('stage-status-text');
  const stageHeading = document.getElementById('stage-heading');
  const stageDescription = document.getElementById('stage-description');
  const webglFrame = document.getElementById('webgl-frame');

  const btnLaunch = document.getElementById('btn-launch-game');
  const btnDemoStar = document.getElementById('btn-demo-star');
  const btnDemoReset = document.getElementById('btn-demo-reset');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  let score = 0;
  let stars = 0;
  let timeRemaining = INITIAL_TIME;
  let timerInterval = null;
  let finished = false;
  let bannerTimeout = null;

  function formatScore(value) {
    return String(value).padStart(6, '0');
  }

  function formatStars(count) {
    return `★ ${String(count).padStart(2, '0')} / ${String(TOTAL_STARS).padStart(2, '0')}`;
  }

  function renderHud() {
    hudScore.textContent = formatScore(score);
    hudStars.textContent = formatStars(stars);
    hudTime.textContent = String(Math.max(0, Math.ceil(timeRemaining))).padStart(3, '0');
  }

  function showBanner(message, durationMs = 2200) {
    clearTimeout(bannerTimeout);
    hudBanner.textContent = message;
    hudBanner.hidden = false;
    if (durationMs > 0) {
      bannerTimeout = setTimeout(() => {
        hudBanner.hidden = true;
      }, durationMs);
    }
  }

  function startDemoTimer() {
    if (timerInterval || finished) return;
    let last = performance.now();
    timerInterval = setInterval(() => {
      if (finished) return;
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      timeRemaining = Math.max(0, timeRemaining - dt * TIME_SCALE);
      renderHud();
      if (timeRemaining <= 0) {
        finished = true;
        clearInterval(timerInterval);
        timerInterval = null;
        showBanner('TIME UP!', 0);
      }
    }, 120);
  }

  function resetDemoHud() {
    clearInterval(timerInterval);
    timerInterval = null;
    clearTimeout(bannerTimeout);
    score = 0;
    stars = 0;
    timeRemaining = INITIAL_TIME;
    finished = false;
    hudBanner.hidden = true;
    renderHud();
  }

  btnDemoStar.addEventListener('click', () => {
    if (finished) {
      resetDemoHud();
    }
    startDemoTimer();
    stars += 1;
    score += POINTS_PER_STAR;
    if (stars >= TOTAL_STARS) {
      finished = true;
      clearInterval(timerInterval);
      timerInterval = null;
      score += Math.ceil(timeRemaining) * TIME_BONUS_PER_STAR;
      showBanner('COURSE CLEAR!', 0);
    } else {
      showBanner(`STAR ${stars} OF ${TOTAL_STARS} (+${POINTS_PER_STAR})`, 1100);
    }
    renderHud();
  });

  btnDemoReset.addEventListener('click', () => {
    resetDemoHud();
    showBanner('WORLD 1-1', 1400);
  });

  btnLaunch.addEventListener('click', () => {
    resetDemoHud();
    stageOverlay.hidden = true;
    webglFrame.src = './game/index.html';
    webglFrame.hidden = false;
  });

  btnFullscreen.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) {
        await stageShell.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore browser fullscreen restrictions
    }
  });

  async function detectWebGLBuild() {
    try {
      const res = await fetch('./game/index.html', { method: 'HEAD', cache: 'no-store' });
      if (res.ok) {
        statusDot.classList.add('status-dot--ready');
        statusText.textContent = 'Unity WebGL Build Detected';
        stageHeading.textContent = 'Play Regabait in Your Browser';
        stageDescription.textContent =
          'WebGL build found at docs/game/index.html. Launch below to play World 1-1.';
        btnLaunch.hidden = false;
        btnDemoStar.hidden = true;
        btnDemoReset.hidden = true;
        return;
      }
    } catch {
      // Fallback to ready-to-export state when viewed locally or without WebGL build
    }

    statusText.textContent = 'Awaiting Unity WebGL Export';
    stageHeading.textContent = 'WebGL Stage Ready';
    stageDescription.innerHTML =
      'Export your Unity 6 WebGL build into <code>docs/game/</code> and push to <code>main</code>. Meanwhile, preview the <code>RegabaitHUD</code> counter below.';
  }

  renderHud();
  detectWebGLBuild();
})();
