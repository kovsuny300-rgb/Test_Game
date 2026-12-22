(() => {
  'use strict';

  // =========================================================================
  // Regabait World 1-1 — Playable Browser Preview + Unity WebGL Auto-Loader
  // Mirrors RegabaitHUD.cs (+200/star, 2.5x countdown, instant respawn)
  // =========================================================================

  const LOGICAL_W = 960;
  const LOGICAL_H = 540;
  const POINTS_PER_STAR = 200;
  const TIME_BONUS_PER_SEC = 50;
  const INITIAL_TIME = 300;
  const TIME_SCALE = 2.5;

  const TAUNTS = [
    'Trust issues unlocked.',
    'Gravity: 1, You: 0.',
    'Did you really trust that floor?',
    'Almost had it. Almost.',
    'One more try—you know the trap now!',
    'Classic ragebait.',
    'Muscle memory betrayed you.'
  ];

  const hudScore = document.getElementById('hud-score');
  const hudStars = document.getElementById('hud-stars');
  const hudDeaths = document.getElementById('hud-deaths');
  const hudTime = document.getElementById('hud-time');
  const hudBanner = document.getElementById('hud-banner');

  const stageShell = document.getElementById('game-stage-shell');
  const stageOverlay = document.getElementById('stage-overlay');
  const statusText = document.getElementById('stage-status-text');
  const stageHeading = document.getElementById('stage-heading');
  const stageDescription = document.getElementById('stage-description');
  const footerNote = document.getElementById('stage-footer-note');
  const touchControls = document.getElementById('touch-controls');

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const webglFrame = document.getElementById('webgl-frame');

  const btnPlayPreview = document.getElementById('btn-play-preview');
  const btnLaunchWebGL = document.getElementById('btn-launch-game');
  const btnRestart = document.getElementById('btn-restart-game');
  const btnToggleSound = document.getElementById('btn-toggle-sound');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  const touchLeft = document.getElementById('touch-left');
  const touchRight = document.getElementById('touch-right');
  const touchJump = document.getElementById('touch-jump');
  const touchRestart = document.getElementById('touch-restart');

  // Audio synthesizer (zero external audio dependencies)
  let audioCtx = null;
  let soundEnabled = true;

  function playTone(freq, duration, type = 'square', gainVal = 0.08, endFreq = null) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return;
        audioCtx = new AudioCtor();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, audioCtx.currentTime + duration);
      }
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      // Ignore autoplay blocks
    }
  }

  const sfx = {
    jump: () => playTone(260, 0.12, 'square', 0.06, 520),
    star: () => {
      playTone(660, 0.09, 'triangle', 0.1, 880);
      setTimeout(() => playTone(990, 0.14, 'triangle', 0.1, 1320), 65);
    },
    trap: () => playTone(190, 0.1, 'sawtooth', 0.07, 110),
    die: () => playTone(220, 0.28, 'sawtooth', 0.09, 65),
    troll: () => {
      playTone(520, 0.08, 'square', 0.06, 390);
      setTimeout(() => playTone(390, 0.12, 'square', 0.06, 310), 80);
    },
    win: () => {
      [523, 659, 784, 1046].forEach((f, idx) => {
        setTimeout(() => playTone(f, 0.16, 'triangle', 0.1), idx * 90);
      });
    }
  };

  // Input state
  const keys = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpBuffer: 0
  };

  // Game state
  let mode = 'menu'; // 'menu' | 'playing' | 'won' | 'timeup' | 'webgl'
  let score = 0;
  let deaths = 0;
  let timeRemaining = INITIAL_TIME;
  let respawnTimer = 0;
  let shakeTimer = 0;
  let bannerTimeout = null;
  let rafId = null;
  let lastTs = 0;
  let elapsed = 0;

  const SPAWN = { x: 46, y: 392 };

  const player = {
    x: SPAWN.x,
    y: SPAWN.y,
    w: 28,
    h: 36,
    vx: 0,
    vy: 0,
    grounded: false,
    coyote: 0,
    facing: 1,
    dead: false
  };

  let particles = [];
  let platforms = [];
  let stars = [];
  let spikes = [];
  let kaizoBlock = null;
  let goal = null;

  function buildWorld() {
    // Solid + trap platforms (reset cleanly via IResettable-style rebuild)
    platforms = [
      // Starting safe ledge
      { id: 'start', x: 0, y: 440, w: 190, h: 100, kind: 'solid' },
      // TRAP 1: Splitting floor — slides right & opens a pit as you approach!
      {
        id: 'split-floor',
        x: 190,
        y: 440,
        w: 98,
        h: 100,
        kind: 'split',
        origX: 190,
        targetX: 256,
        triggered: false,
        triggerX: 158
      },
      // Mid ground
      { id: 'mid-1', x: 288, y: 440, w: 170, h: 100, kind: 'solid' },
      // Elevated platform above mid-1
      { id: 'high-1', x: 350, y: 340, w: 112, h: 20, kind: 'solid' },
      // TRAP 4: Vanishing platform across the wide pit
      {
        id: 'vanish-1',
        x: 525,
        y: 350,
        w: 94,
        h: 20,
        kind: 'vanish',
        touched: false,
        timer: 0.28,
        gone: false
      },
      // Stepping stone
      { id: 'step-2', x: 660, y: 390, w: 86, h: 20, kind: 'solid' },
      // Final platform (goal area)
      { id: 'end', x: 770, y: 440, w: 190, h: 100, kind: 'solid' },
      // Upper bonus ledge for Star #5
      { id: 'end-top', x: 790, y: 325, w: 110, h: 18, kind: 'solid' }
    ];

    // TRAP 3: Invisible Kaizo Block above the first mid jump (reveals when bumped from below)
    kaizoBlock = {
      x: 472,
      y: 300,
      w: 36,
      h: 36,
      revealed: false
    };

    // TRAP 2: Pop-up spikes on mid-1 (pops up when player gets near!)
    spikes = [
      {
        x: 366,
        y: 440,
        w: 44,
        h: 24,
        triggerX: 322,
        popped: false,
        progress: 0
      },
      // Second sneaky spike near the end platform edge
      {
        x: 786,
        y: 440,
        w: 36,
        h: 22,
        triggerX: 742,
        popped: false,
        progress: 0
      }
    ];

    // 5 golden stars (mirroring Pickup.cs)
    stars = [
      { x: 132, y: 398, collected: false },
      { x: 240, y: 352, collected: false },
      { x: 406, y: 298, collected: false },
      { x: 572, y: 306, collected: false },
      { x: 845, y: 282, collected: false }
    ];

    // TRAP 5: Runaway Goal Door — scoots to the back of the ledge the first time you get close!
    goal = {
      x: 842,
      y: 382,
      w: 38,
      h: 58,
      dodged: false,
      targetX: 904
    };
  }

  function resetAttempt(fullReset = false) {
    buildWorld();
    player.x = SPAWN.x;
    player.y = SPAWN.y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = false;
    player.coyote = 0;
    player.facing = 1;
    player.dead = false;
    respawnTimer = 0;
    particles = [];

    if (fullReset) {
      score = 0;
      deaths = 0;
      timeRemaining = INITIAL_TIME;
      mode = 'playing';
      showBanner('WORLD 1-1 — WATCH YOUR STEP!', 1800);
    } else {
      // Keep death count and remaining timer for authentic ragebait run, reset star score from this attempt
      score = 0;
    }
    renderHud();
  }

  function showBanner(message, durationMs = 2000) {
    clearTimeout(bannerTimeout);
    hudBanner.textContent = message;
    hudBanner.hidden = false;
    if (durationMs > 0) {
      bannerTimeout = setTimeout(() => {
        hudBanner.hidden = true;
      }, durationMs);
    }
  }

  function renderHud() {
    const collectedCount = stars.filter((s) => s.collected).length;
    hudScore.textContent = String(score).padStart(6, '0');
    hudStars.textContent = `★ ${String(collectedCount).padStart(2, '0')} / ${String(stars.length).padStart(2, '0')}`;
    hudDeaths.textContent = String(deaths).padStart(3, '0');
    hudTime.textContent = String(Math.max(0, Math.ceil(timeRemaining))).padStart(3, '0');
  }

  function spawnParticles(x, y, color, count = 16) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 70 + Math.random() * 190;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        size: 3 + Math.random() * 4,
        color
      });
    }
  }

  function killPlayer(reason) {
    if (player.dead || mode !== 'playing') return;
    player.dead = true;
    deaths += 1;
    respawnTimer = 0.42;
    shakeTimer = 0.22;
    sfx.die();
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#d63327', 22);
    const taunt = reason || TAUNTS[(deaths - 1) % TAUNTS.length];
    showBanner(taunt, 1650);
    renderHud();
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function getSolidColliders() {
    const solids = [];
    for (const p of platforms) {
      if (p.kind === 'vanish' && p.gone) continue;
      solids.push(p);
    }
    if (kaizoBlock && kaizoBlock.revealed) {
      solids.push(kaizoBlock);
    }
    return solids;
  }

  function update(dt) {
    elapsed += dt;

    // Update particles even while respawning
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 460 * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    if (mode !== 'playing') return;

    // Fast classic countdown timer (2.5x)
    timeRemaining = Math.max(0, timeRemaining - dt * TIME_SCALE);
    if (timeRemaining <= 0) {
      mode = 'timeup';
      sfx.die();
      showBanner('TIME UP! PRESS R TO RETRY', 0);
      renderHud();
      return;
    }

    if (player.dead) {
      respawnTimer -= dt;
      if (respawnTimer <= 0) {
        resetAttempt(false);
      }
      renderHud();
      return;
    }

    // Horizontal movement (crisp acceleration/deceleration)
    const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const maxSpeed = 275;
    const accel = player.grounded ? 2300 : 1650;
    const decel = player.grounded ? 2500 : 900;

    if (moveDir !== 0) {
      player.facing = moveDir;
      player.vx += moveDir * accel * dt;
      if (Math.abs(player.vx) > maxSpeed) player.vx = moveDir * maxSpeed;
    } else {
      const sign = Math.sign(player.vx);
      const nextMag = Math.max(0, Math.abs(player.vx) - decel * dt);
      player.vx = sign * nextMag;
    }

    // Coyote time & jump buffer
    if (player.grounded) {
      player.coyote = 0.1;
    } else {
      player.coyote = Math.max(0, player.coyote - dt);
    }

    if (keys.jumpBuffer > 0) {
      keys.jumpBuffer = Math.max(0, keys.jumpBuffer - dt);
    }

    if (keys.jumpBuffer > 0 && player.coyote > 0) {
      player.vy = -515;
      player.grounded = false;
      player.coyote = 0;
      keys.jumpBuffer = 0;
      sfx.jump();
    }

    // Variable jump height (short hop when releasing jump early)
    if (!keys.jumpHeld && player.vy < -210) {
      player.vy *= 0.86;
    }

    // Gravity
    const gravity = player.vy > 0 ? 1580 : 1240;
    player.vy = Math.min(760, player.vy + gravity * dt);

    // Update traps before collision checks
    for (const p of platforms) {
      if (p.kind === 'split') {
        if (!p.triggered && player.x + player.w > p.triggerX) {
          p.triggered = true;
          sfx.trap();
        }
        if (p.triggered && p.x < p.targetX) {
          p.x = Math.min(p.targetX, p.x + 560 * dt);
        }
      } else if (p.kind === 'vanish' && p.touched && !p.gone) {
        p.timer -= dt;
        if (p.timer <= 0) {
          p.gone = true;
          sfx.trap();
          spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#d99316', 10);
        }
      }
    }

    for (const sp of spikes) {
      if (!sp.popped && player.x + player.w > sp.triggerX && player.x < sp.x + sp.w + 20) {
        sp.popped = true;
        sfx.trap();
      }
      if (sp.popped && sp.progress < 1) {
        sp.progress = Math.min(1, sp.progress + dt * 11);
      }
    }

    // Runaway goal door dodge on first close approach
    if (goal && !goal.dodged && player.x + player.w > goal.x - 42 && player.y + player.h > 350) {
      goal.dodged = true;
      sfx.troll();
      showBanner('NICE TRY! CATCH THE DOOR!', 1500);
    }
    if (goal && goal.dodged && goal.x < goal.targetX) {
      goal.x = Math.min(goal.targetX, goal.x + 420 * dt);
    }

    const solids = getSolidColliders();

    // Move X & resolve collisions
    player.x += player.vx * dt;
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    }
    if (player.x + player.w > LOGICAL_W) {
      player.x = LOGICAL_W - player.w;
      player.vx = 0;
    }

    for (const s of solids) {
      if (rectsOverlap(player.x, player.y, player.w, player.h, s.x, s.y, s.w, s.h)) {
        if (player.vx > 0) {
          player.x = s.x - player.w;
        } else if (player.vx < 0) {
          player.x = s.x + s.w;
        }
        player.vx = 0;
      }
    }

    // Move Y & resolve collisions
    const prevY = player.y;
    player.y += player.vy * dt;
    player.grounded = false;

    // Kaizo block upward head-bonk check (reveals invisible block when hit from below!)
    if (kaizoBlock && !kaizoBlock.revealed && player.vy < 0) {
      const hitsKaizo = rectsOverlap(
        player.x,
        player.y,
        player.w,
        player.h,
        kaizoBlock.x,
        kaizoBlock.y,
        kaizoBlock.w,
        kaizoBlock.h
      );
      if (hitsKaizo && prevY >= kaizoBlock.y + kaizoBlock.h - 10) {
        kaizoBlock.revealed = true;
        player.y = kaizoBlock.y + kaizoBlock.h;
        player.vy = 140;
        sfx.troll();
        showBanner('SURPRISE KAIZO BLOCK!', 1300);
        spawnParticles(kaizoBlock.x + 18, kaizoBlock.y + 18, '#f4be4f', 12);
      }
    }

    for (const s of getSolidColliders()) {
      if (rectsOverlap(player.x, player.y, player.w, player.h, s.x, s.y, s.w, s.h)) {
        if (player.vy > 0) {
          player.y = s.y - player.h;
          player.vy = 0;
          player.grounded = true;
          if (s.kind === 'vanish' && !s.touched) {
            s.touched = true;
          }
        } else if (player.vy < 0) {
          player.y = s.y + s.h;
          player.vy = 0;
        }
      }
    }

    // Pitfall check (RespawnPlayer.cs yThreshold)
    if (player.y > LOGICAL_H + 40) {
      killPlayer('Did you really trust that floor?');
      return;
    }

    // Spike hazard check
    for (const sp of spikes) {
      if (sp.progress > 0.25) {
        const currentH = sp.h * sp.progress;
        const spikeTop = sp.y - currentH;
        if (rectsOverlap(player.x + 4, player.y + 4, player.w - 8, player.h - 4, sp.x + 3, spikeTop + 4, sp.w - 6, currentH - 4)) {
          killPlayer('Watch out for pop-up spikes!');
          return;
        }
      }
    }

    // Collect stars (Pickup.cs)
    for (const st of stars) {
      if (!st.collected) {
        const bobY = st.y + Math.sin(elapsed * 4.5 + st.x) * 5;
        if (rectsOverlap(player.x, player.y, player.w, player.h, st.x - 13, bobY - 13, 26, 26)) {
          st.collected = true;
          score += POINTS_PER_STAR;
          sfx.star();
          spawnParticles(st.x, bobY, '#f4be4f', 14);
        }
      }
    }

    // Goal door win check
    if (goal && goal.dodged && goal.x >= goal.targetX - 2) {
      if (rectsOverlap(player.x, player.y, player.w, player.h, goal.x, goal.y, goal.w, goal.h)) {
        mode = 'won';
        score += Math.ceil(timeRemaining) * TIME_BONUS_PER_SEC;
        sfx.win();
        spawnParticles(goal.x + goal.w / 2, goal.y + goal.h / 2, '#1e7e4e', 28);
        const collectedCount = stars.filter((s) => s.collected).length;
        showBanner(`COURSE CLEAR! ${collectedCount}/${stars.length} STARS — PRESS R TO REPLAY`, 0);
      }
    }

    renderHud();
  }

  function drawStar(cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function draw() {
    ctx.save();

    if (shakeTimer > 0) {
      const mag = (shakeTimer / 0.22) * 7;
      ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
    }

    // Warm twilight sky
    const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
    sky.addColorStop(0, '#221d18');
    sky.addColorStop(1, '#14110f');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Subtle horizon hills
    ctx.fillStyle = '#1e1a16';
    ctx.beginPath();
    ctx.arc(190, 470, 170, Math.PI, 0);
    ctx.arc(540, 480, 210, Math.PI, 0);
    ctx.arc(870, 470, 160, Math.PI, 0);
    ctx.fill();

    // Platforms
    for (const p of platforms) {
      if (p.kind === 'vanish' && p.gone) continue;
      let fill = '#4d443a';
      let topStrip = '#e09f1f';
      if (p.kind === 'vanish') {
        fill = p.touched ? '#8c3b2b' : '#574c40';
        topStrip = p.touched ? '#f06a5f' : '#d99316';
      } else if (p.kind === 'split' && p.triggered) {
        fill = '#5a3a32';
        topStrip = '#d63327';
      }
      ctx.fillStyle = fill;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.fillStyle = topStrip;
      ctx.fillRect(p.x, p.y, p.w, 6);
      ctx.strokeStyle = '#26211c';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
    }

    // Revealed Kaizo Block
    if (kaizoBlock && kaizoBlock.revealed) {
      ctx.fillStyle = '#e09f1f';
      ctx.fillRect(kaizoBlock.x, kaizoBlock.y, kaizoBlock.w, kaizoBlock.h);
      ctx.strokeStyle = '#1a1714';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(kaizoBlock.x, kaizoBlock.y, kaizoBlock.w, kaizoBlock.h);
      ctx.fillStyle = '#1a1714';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('!', kaizoBlock.x + kaizoBlock.w / 2, kaizoBlock.y + 25);
    }

    // Pop-up Spikes
    for (const sp of spikes) {
      if (sp.progress <= 0) continue;
      const curH = sp.h * sp.progress;
      const teeth = 3;
      const tw = sp.w / teeth;
      ctx.fillStyle = '#d63327';
      ctx.strokeStyle = '#f7f4ec';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < teeth; i += 1) {
        const bx = sp.x + i * tw;
        ctx.beginPath();
        ctx.moveTo(bx, sp.y);
        ctx.lineTo(bx + tw / 2, sp.y - curH);
        ctx.lineTo(bx + tw, sp.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Goal Door
    if (goal) {
      ctx.fillStyle = '#1e7e4e';
      ctx.fillRect(goal.x, goal.y, goal.w, goal.h);
      ctx.strokeStyle = '#f7f4ec';
      ctx.lineWidth = 2;
      ctx.strokeRect(goal.x, goal.y, goal.w, goal.h);
      ctx.fillStyle = '#f4be4f';
      ctx.beginPath();
      ctx.arc(goal.x + goal.w - 9, goal.y + goal.h / 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7f4ec';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('EXIT', goal.x + goal.w / 2, goal.y - 8);
    }

    // Stars
    for (const st of stars) {
      if (st.collected) continue;
      const bobY = st.y + Math.sin(elapsed * 4.5 + st.x) * 5;
      ctx.fillStyle = '#f4be4f';
      ctx.strokeStyle = '#8f5d09';
      ctx.lineWidth = 2;
      drawStar(st.x, bobY, 13, 6);
    }

    // Player (TimmyRobot-inspired blocky hero)
    if (!player.dead) {
      // Body
      ctx.fillStyle = '#f7f4ec';
      ctx.fillRect(player.x, player.y + 8, player.w, player.h - 8);
      // Red visor/helmet cap
      ctx.fillStyle = '#d63327';
      ctx.fillRect(player.x - 1, player.y, player.w + 2, 11);
      // Eyes
      ctx.fillStyle = '#1a1714';
      const eyeOffsetX = player.facing > 0 ? 15 : 5;
      ctx.fillRect(player.x + eyeOffsetX, player.y + 14, 4, 5);
      ctx.fillRect(player.x + eyeOffsetX + 6, player.y + 14, 4, 5);
    }

    // Particles
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    draw();
    rafId = requestAnimationFrame(loop);
  }

  function startBrowserGame() {
    stageOverlay.hidden = true;
    webglFrame.hidden = true;
    canvas.hidden = false;
    touchControls.hidden = false;
    resetAttempt(true);
    canvas.focus();
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(loop);
    }
  }

  // Keyboard bindings
  window.addEventListener('keydown', (e) => {
    if (mode === 'webgl' || mode === 'menu') return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      if (!keys.jumpHeld) keys.jumpBuffer = 0.12;
      keys.jumpHeld = true;
    }
    if (e.code === 'KeyR') {
      if (mode === 'won' || mode === 'timeup') {
        resetAttempt(true);
      } else {
        resetAttempt(false);
        showBanner('QUICK RESTART', 900);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      keys.jumpHeld = false;
    }
  });

  // Touch / on-screen button bindings
  function bindHoldButton(btn, onDown, onUp) {
    const start = (e) => {
      e.preventDefault();
      onDown();
    };
    const end = (e) => {
      e.preventDefault();
      onUp();
    };
    btn.addEventListener('pointerdown', start);
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointerleave', end);
    btn.addEventListener('pointercancel', end);
  }

  bindHoldButton(
    touchLeft,
    () => { keys.left = true; },
    () => { keys.left = false; }
  );
  bindHoldButton(
    touchRight,
    () => { keys.right = true; },
    () => { keys.right = false; }
  );
  bindHoldButton(
    touchJump,
    () => {
      keys.jumpBuffer = 0.12;
      keys.jumpHeld = true;
    },
    () => {
      keys.jumpHeld = false;
    }
  );
  touchRestart.addEventListener('click', () => resetAttempt(mode !== 'playing'));

  // Stage buttons
  btnPlayPreview.addEventListener('click', startBrowserGame);

  btnRestart.addEventListener('click', () => {
    if (mode === 'webgl') {
      webglFrame.src = './game/index.html';
      return;
    }
    if (mode === 'menu') {
      startBrowserGame();
      return;
    }
    resetAttempt(mode !== 'playing');
    canvas.focus();
  });

  btnToggleSound.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    btnToggleSound.textContent = soundEnabled ? 'Sound: ON' : 'Sound: OFF';
  });

  btnLaunchWebGL.addEventListener('click', () => {
    mode = 'webgl';
    stageOverlay.hidden = true;
    touchControls.hidden = true;
    canvas.hidden = true;
    hudBanner.hidden = true;
    webglFrame.src = './game/index.html';
    webglFrame.hidden = false;
    footerNote.innerHTML = 'Running Unity WebGL build from <code>docs/game/index.html</code>';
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

  // Detect real Unity WebGL build at docs/game/index.html without false positives
  async function detectWebGLBuild() {
    try {
      const res = await fetch('./game/index.html', { method: 'GET', cache: 'no-store' });
      if (res.ok) {
        const html = await res.text();
        if (html.includes('createUnityInstance') || html.includes('Build/')) {
          statusText.textContent = 'Unity WebGL Build + Browser Preview Ready';
          stageHeading.textContent = 'Play Regabait';
          stageDescription.textContent =
            'Your Unity 6 WebGL build is ready to launch, or try the built-in World 1-1 browser preview.';
          btnLaunchWebGL.hidden = false;
          return;
        }
      }
    } catch {
      // No Unity WebGL build exported yet; browser preview remains primary
    }
  }

  // Initial static frame render behind overlay
  buildWorld();
  renderHud();
  draw();
  detectWebGLBuild();
})();
