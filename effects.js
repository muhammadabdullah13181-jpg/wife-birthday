/**
 * VisualEffects — Canvas 2D Engine for Stars, Falling Rose Petals,
 * Floating Glowing Hearts, Fireworks, and Metallic Rose-Gold Confetti.
 */
(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  const starsCanvas = document.getElementById('stars-canvas');
  const petalsCanvas = document.getElementById('petals-canvas');
  const celebCanvas = document.getElementById('celebration-canvas');

  const starsCtx = starsCanvas.getContext('2d');
  const petalsCtx = petalsCanvas.getContext('2d');
  const celebCtx = celebCanvas.getContext('2d');

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeCanvases() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    [starsCanvas, petalsCanvas, celebCanvas].forEach((canvas) => {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    });
  }

  resizeCanvases();
  window.addEventListener('resize', resizeCanvases);

  /* ==================== 1. STARS & AMBIENT FLOATING HEARTS ==================== */

  const STAR_COUNT = isMobile ? 55 : 95;
  const stars = Array.from({ length: STAR_COUNT }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 1.7 + 0.4,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 0.02 + 0.008,
    tint: Math.random() > 0.4 ? '#fbe4d8' : '#f9a8d4'
  }));

  const AMBIENT_HEARTS = isMobile ? 10 : 16;
  const ambientHearts = Array.from({ length: AMBIENT_HEARTS }, () => createFloatingHeart(true));

  function createFloatingHeart(randomY = false) {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : height + 30 + Math.random() * 60,
      size: Math.random() * 10 + 8,
      speedY: Math.random() * 0.65 + 0.35,
      swayAmp: Math.random() * 0.6 + 0.2,
      swayPhase: Math.random() * Math.PI * 2,
      alpha: Math.random() * 0.35 + 0.15,
      color: Math.random() > 0.45 ? '#ec4899' : '#e8b4b8'
    };
  }

  function drawHeartShape(ctx, x, y, size) {
    ctx.beginPath();
    const topCurveHeight = size * 0.3;
    ctx.moveTo(x, y + topCurveHeight);
    ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + topCurveHeight);
    ctx.bezierCurveTo(x - size / 2, y + (size + topCurveHeight) / 2, x, y + (size + topCurveHeight) / 1.35, x, y + size);
    ctx.bezierCurveTo(x, y + (size + topCurveHeight) / 1.35, x + size / 2, y + (size + topCurveHeight) / 2, x + size / 2, y + topCurveHeight);
    ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
    ctx.closePath();
    ctx.fill();
  }

  /* ==================== 2. FALLING ROSE PETALS ==================== */

  const PETAL_COUNT = prefersReducedMotion ? 8 : isMobile ? 24 : 38;
  const PETAL_COLORS = [
    'rgba(190, 24, 93, 0.78)',
    'rgba(236, 72, 153, 0.68)',
    'rgba(157, 23, 77, 0.82)',
    'rgba(232, 180, 184, 0.65)',
    'rgba(244, 114, 182, 0.6)'
  ];

  const petals = Array.from({ length: PETAL_COUNT }, () => createPetal(true));

  function createPetal(randomY = false) {
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -30 - Math.random() * 80,
      size: Math.random() * 9 + 7,
      speedY: Math.random() * 1.15 + 0.65,
      speedX: (Math.random() - 0.5) * 0.6,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.035,
      flip: Math.random() * Math.PI,
      flipSpeed: Math.random() * 0.04 + 0.015,
      swayPhase: Math.random() * Math.PI * 2,
      color: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)]
    };
  }

  function drawPetal(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, Math.cos(p.flip) * 0.65 + 0.35);

    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(0, -p.size);
    ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.6, p.size * 0.85, p.size * 0.7, 0, p.size);
    ctx.bezierCurveTo(-p.size * 0.85, p.size * 0.7, -p.size * 0.9, -p.size * 0.6, 0, -p.size);
    ctx.fill();
    ctx.restore();
  }

  /* ==================== 3. FIREWORKS & CONFETTI ==================== */

  const rockets = [];
  const sparks = [];
  const confetti = [];
  const burstHearts = [];
  const pointerTrail = [];
  const shootingStars = [];
  let autoFireworksTimer = null;

  const CELEBRATION_COLORS = [
    '#f9a8d4', // blush pink
    '#ec4899', // deep pink glow
    '#e8b4b8', // rose gold
    '#d4a373', // warm gold
    '#fbe4d8', // champagne
    '#fb7185'  // rose
  ];

  function spawnFirework(targetX, targetY) {
    const startX = targetX ?? (width * 0.15 + Math.random() * width * 0.7);
    const destY = targetY ?? (height * 0.12 + Math.random() * height * 0.36);

    rockets.push({
      x: startX,
      y: height + 10,
      vx: (Math.random() - 0.5) * 2.2,
      vy: -(Math.sqrt(2 * 0.16 * (height - destY)) + 1.2),
      destY,
      color: CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)],
      trail: []
    });
  }

  function explodeFirework(x, y, baseColor) {
    const count = isMobile ? 34 : 54;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
      const speed = Math.random() * 4.6 + 1.6;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: Math.random() * 0.018 + 0.012,
        size: Math.random() * 2.2 + 1.2,
        color: Math.random() > 0.3 ? baseColor : CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)]
      });
    }
    if (window.RomanticAudio) {
      window.RomanticAudio.playFireworkPop();
    }
  }

  function launchConfetti(count = 65) {
    const actualCount = prefersReducedMotion ? 15 : isMobile ? Math.min(count, 55) : count;
    for (let i = 0; i < actualCount; i++) {
      confetti.push({
        x: Math.random() * width,
        y: -20 - Math.random() * (height * 0.35),
        w: Math.random() * 8 + 5,
        h: Math.random() * 5 + 3,
        vx: (Math.random() - 0.5) * 3.2,
        vy: Math.random() * 2.6 + 2.2,
        rot: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.14,
        alpha: 1,
        color: CELEBRATION_COLORS[Math.floor(Math.random() * CELEBRATION_COLORS.length)]
      });
    }
  }

  function burstGlowingHearts(originX = width / 2, originY = height / 2, count = 18) {
    const actualCount = prefersReducedMotion ? 6 : count;
    for (let i = 0; i < actualCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3.8 + 1.2;
      burstHearts.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        size: Math.random() * 12 + 10,
        alpha: 1,
        decay: 0.012 + Math.random() * 0.008,
        color: Math.random() > 0.4 ? '#ec4899' : '#fbe4d8'
      });
    }
  }

  function triggerCelebrationBurst() {
    launchConfetti(85);
    burstGlowingHearts(width / 2, height * 0.48, 22);
    spawnFirework(width * 0.28, height * 0.25);
    window.setTimeout(() => spawnFirework(width * 0.72, height * 0.22), 260);
    window.setTimeout(() => spawnFirework(width * 0.5, height * 0.18), 520);
  }

  function startAmbientFireworks(active) {
    if (autoFireworksTimer) {
      clearInterval(autoFireworksTimer);
      autoFireworksTimer = null;
    }
    if (active && !prefersReducedMotion) {
      autoFireworksTimer = window.setInterval(() => {
        if (Math.random() > 0.25) {
          spawnFirework();
        }
      }, 2100);
    }
  }

  /* ==================== ANIMATION LOOP ==================== */

  function render() {
    // 1. Stars & ambient hearts
    starsCtx.clearRect(0, 0, width, height);
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.phase += s.speed;
      const alpha = 0.25 + (Math.sin(s.phase) + 1) * 0.37;
      starsCtx.globalAlpha = alpha;
      starsCtx.fillStyle = s.tint;
      starsCtx.beginPath();
      starsCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      starsCtx.fill();
    }

    for (let i = 0; i < ambientHearts.length; i++) {
      const h = ambientHearts[i];
      if (!prefersReducedMotion) {
        h.y -= h.speedY;
        h.swayPhase += 0.02;
        h.x += Math.sin(h.swayPhase) * h.swayAmp;
      }
      if (h.y < -30) {
        ambientHearts[i] = createFloatingHeart(false);
      }
      starsCtx.save();
      starsCtx.globalAlpha = h.alpha;
      starsCtx.fillStyle = h.color;
      starsCtx.shadowColor = h.color;
      starsCtx.shadowBlur = 12;
      drawHeartShape(starsCtx, h.x, h.y, h.size);
      starsCtx.restore();
    }
    starsCtx.globalAlpha = 1;

    // Occasional shooting star
    if (!prefersReducedMotion && Math.random() < 0.004 && shootingStars.length < 2) {
      shootingStars.push({
        x: Math.random() * width * 0.8,
        y: Math.random() * height * 0.35,
        vx: 7 + Math.random() * 4,
        vy: 3 + Math.random() * 2,
        len: 55 + Math.random() * 40,
        alpha: 1
      });
    }

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const ss = shootingStars[i];
      ss.x += ss.vx;
      ss.y += ss.vy;
      ss.alpha -= 0.022;
      if (ss.alpha <= 0) {
        shootingStars.splice(i, 1);
        continue;
      }
      starsCtx.save();
      const grad = starsCtx.createLinearGradient(ss.x, ss.y, ss.x - ss.len, ss.y - ss.len * 0.45);
      grad.addColorStop(0, `rgba(251, 228, 216, ${ss.alpha})`);
      grad.addColorStop(1, 'rgba(251, 228, 216, 0)');
      starsCtx.strokeStyle = grad;
      starsCtx.lineWidth = 1.6;
      starsCtx.beginPath();
      starsCtx.moveTo(ss.x, ss.y);
      starsCtx.lineTo(ss.x - ss.len, ss.y - ss.len * 0.45);
      starsCtx.stroke();
      starsCtx.restore();
    }

    // 2. Rose petals
    petalsCtx.clearRect(0, 0, width, height);
    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      if (!prefersReducedMotion) {
        p.y += p.speedY;
        p.swayPhase += 0.025;
        p.x += p.speedX + Math.sin(p.swayPhase) * 0.7;
        p.rot += p.rotSpeed;
        p.flip += p.flipSpeed;
      }
      if (p.y > height + 30 || p.x < -40 || p.x > width + 40) {
        petals[i] = createPetal(false);
      }
      drawPetal(petalsCtx, p);
    }

    // 3. Fireworks, sparks, confetti, burst hearts
    celebCtx.clearRect(0, 0, width, height);

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 7) r.trail.shift();

      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.16;

      celebCtx.strokeStyle = r.color;
      celebCtx.lineWidth = 2;
      celebCtx.beginPath();
      for (let t = 0; t < r.trail.length; t++) {
        const pt = r.trail[t];
        if (t === 0) celebCtx.moveTo(pt.x, pt.y);
        else celebCtx.lineTo(pt.x, pt.y);
      }
      celebCtx.stroke();

      if (r.vy >= 0 || r.y <= r.destY) {
        explodeFirework(r.x, r.y, r.color);
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += 0.055;
      sp.vx *= 0.985;
      sp.alpha -= sp.decay;

      if (sp.alpha <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      celebCtx.save();
      celebCtx.globalAlpha = sp.alpha;
      celebCtx.fillStyle = sp.color;
      celebCtx.shadowColor = sp.color;
      celebCtx.shadowBlur = 8;
      celebCtx.beginPath();
      celebCtx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      celebCtx.fill();
      celebCtx.restore();
    }

    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.x += c.vx;
      c.y += c.vy;
      c.rot += c.rotSpeed;
      if (c.y > height + 30) {
        confetti.splice(i, 1);
        continue;
      }
      celebCtx.save();
      celebCtx.translate(c.x, c.y);
      celebCtx.rotate(c.rot);
      celebCtx.fillStyle = c.color;
      celebCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      celebCtx.restore();
    }

    for (let i = burstHearts.length - 1; i >= 0; i--) {
      const bh = burstHearts[i];
      bh.x += bh.vx;
      bh.y += bh.vy;
      bh.vy += 0.03;
      bh.alpha -= bh.decay;
      if (bh.alpha <= 0) {
        burstHearts.splice(i, 1);
        continue;
      }
      celebCtx.save();
      celebCtx.globalAlpha = bh.alpha;
      celebCtx.fillStyle = bh.color;
      celebCtx.shadowColor = bh.color;
      celebCtx.shadowBlur = 14;
      drawHeartShape(celebCtx, bh.x, bh.y, bh.size);
      celebCtx.restore();
    }

    for (let i = pointerTrail.length - 1; i >= 0; i--) {
      const pt = pointerTrail[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.alpha -= 0.032;
      pt.size *= 0.97;
      if (pt.alpha <= 0) {
        pointerTrail.splice(i, 1);
        continue;
      }
      celebCtx.save();
      celebCtx.globalAlpha = pt.alpha;
      celebCtx.fillStyle = pt.color;
      celebCtx.shadowColor = pt.color;
      celebCtx.shadowBlur = 8;
      celebCtx.beginPath();
      celebCtx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      celebCtx.fill();
      celebCtx.restore();
    }

    requestAnimationFrame(render);
  }

  // Interactive pointer / touch stardust trail & tap sparkles
  if (!prefersReducedMotion) {
    let lastTrailTime = 0;
    window.addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - lastTrailTime < 28) return;
      lastTrailTime = now;
      if (pointerTrail.length > 60) return;
      pointerTrail.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -Math.random() * 0.9 - 0.2,
        size: Math.random() * 2.4 + 1.4,
        alpha: 0.85,
        color: Math.random() > 0.45 ? '#fbe4d8' : '#f9a8d4'
      });
    }, { passive: true });

    window.addEventListener('pointerdown', (e) => {
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
        const speed = Math.random() * 2 + 0.8;
        pointerTrail.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: Math.random() * 2.5 + 1.5,
          alpha: 0.95,
          color: Math.random() > 0.5 ? '#e8b4b8' : '#ec4899'
        });
      }
    }, { passive: true });
  }

  requestAnimationFrame(render);

  window.VisualEffects = {
    spawnFirework,
    launchConfetti,
    burstGlowingHearts,
    triggerCelebrationBurst,
    startAmbientFireworks
  };
})();
