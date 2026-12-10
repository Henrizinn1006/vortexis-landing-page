/* Vortexis / singularity — a procedural spiral field, without external assets. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const random = seed => {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return value - Math.floor(value);
  };

  window.VortexisVortex = function mountVortex(canvas, { isPaused, subscribeMotion }) {
    const context = canvas?.getContext('2d');
    if (!context) return;
    const stage = canvas.parentElement;
    const light = document.createElement('canvas');
    const glowContext = light.getContext('2d');
    if (!glowContext) return;
    const pointerMedia = matchMedia('(hover: hover) and (pointer: fine)');
    let width = 0, height = 0, radius = 1, pixelRatio = 1, compact = false;
    let elapsed = 0, previous = 0, lastFrame = 0, frameId = 0, visible = true;
    let pointerX = 0, pointerY = 0, driftX = 0, driftY = 0;
    let centerX = 0, centerY = 0, tilt = .84, rotation = -.3;
    let spin = 0;
    const dust = Array.from({ length: 2000 }, (_, i) => ({
      start: random(i + 1), speed: .032 + random(i + 2) * .044,
      arm: i % 3, spread: (random(i + 5) - .5) * 1.3,
      size: .35 + random(i + 6) * 1.1,
      brightness: .3 + random(i + 8) * .7,
      phase: random(i + 7) * TAU,
      flare: i % 53 === 0
    }));
    const stars = Array.from({ length: 70 }, (_, i) => ({
      x: random(i * 3 + 5700), y: random(i * 7 + 1700),
      size: i % 13 === 0 ? 1.1 : .55, phase: random(i + 900) * TAU
    }));
    const strands = Array.from({ length: 132 }, (_, i) => ({
      arm: i % 3,
      spread: (Math.floor(i / 3) / 43 - .5) * 1.05,
      reach: .87 + random(i + 340) * .38,
      phase: random(i + 450) * TAU,
      bright: i % 13 === 0,
      weight: .4 + random(i + 550) * .65
    }));

    // The angular speed increases towards the center. Streams follow the same
    // field as the dust, so the scene reads as inward motion, not a rotating ring.
    function fieldAngle(r, arm, spread, phase = 0) {
      return arm * TAU / 3 + spin - 3.6 * Math.log(r + .13)
        + spread * (.3 + r * .8)
        + .035 * Math.sin(r * 12 - elapsed * .4 + phase) * r;
    }

    function project(r, angle) {
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      const depth = 1 / (1 + y * .13);
      const flatY = y * tilt;
      return {
        x: centerX + (x * Math.cos(rotation) - flatY * Math.sin(rotation)) * radius * depth,
        y: centerY + (x * Math.sin(rotation) + flatY * Math.cos(rotation)) * radius * depth
      };
    }

    function tracePath(target, points) {
      target.beginPath();
      points.forEach((point, index) => {
        if (index) target.lineTo(point.x, point.y);
        else target.moveTo(point.x, point.y);
      });
    }

    function render() {
      centerX = width * .49 + driftX * radius * .045;
      centerY = height * .50 + driftY * radius * .04;
      tilt = .84 + driftY * .075;
      rotation = -.3 + driftX * .1;
      spin = elapsed * .16 - .7;
      context.clearRect(0, 0, width, height);
      glowContext.clearRect(0, 0, width, height);

      const atmosphere = context.createRadialGradient(centerX, centerY, radius * .08, centerX, centerY, radius * 1.35);
      atmosphere.addColorStop(0, 'rgba(51,39,157,.04)');
      atmosphere.addColorStop(.28, 'rgba(61,28,165,.15)');
      atmosphere.addColorStop(.6, 'rgba(50,27,128,.09)');
      atmosphere.addColorStop(1, 'rgba(15,15,45,0)');
      context.fillStyle = atmosphere;
      context.fillRect(0, 0, width, height);
      stars.forEach(star => {
        context.globalAlpha = .13 + .2 * (.5 + .5 * Math.sin(elapsed * .3 + star.phase));
        context.fillStyle = '#a9c6ed';
        context.beginPath();
        context.arc(star.x * width + driftX * 3, star.y * height + driftY * 3, star.size, 0, TAU);
        context.fill();
      });
      context.globalAlpha = 1;

      const spectrum = context.createLinearGradient(centerX - radius, centerY + radius * .5, centerX + radius, centerY - radius * .5);
      spectrum.addColorStop(0, '#087bff');
      spectrum.addColorStop(.3, '#28dcff');
      spectrum.addColorStop(.52, '#729bff');
      spectrum.addColorStop(.75, '#bf79ff');
      spectrum.addColorStop(1, '#9244fc');
      const softSpectrum = glowContext.createLinearGradient(centerX - radius, centerY, centerX + radius, centerY);
      softSpectrum.addColorStop(0, '#087bff');
      softSpectrum.addColorStop(.4, '#32b8ff');
      softSpectrum.addColorStop(1, '#b75dff');
      const paths = [];
      const samples = compact ? 65 : 100;
      const visibleStrands = compact ? 72 : strands.length;
      for (let line = 0; line < visibleStrands; line++) {
        const strand = strands[Math.floor(line * strands.length / visibleStrands)];
        const points = [];
        for (let sample = 0; sample <= samples; sample++) {
          const progress = sample / samples;
          const r = .105 + Math.pow(progress, 1.4) * strand.reach;
          const angle = fieldAngle(r, strand.arm, strand.spread, strand.phase);
          points.push(project(r, angle));
        }
        paths.push({ points, strand });
        glowContext.globalAlpha = strand.bright ? .14 : .055;
        glowContext.lineWidth = strand.bright ? 13 : 7;
        glowContext.strokeStyle = softSpectrum;
        tracePath(glowContext, points);
        glowContext.stroke();
      }
      // A low-resolution light layer supplies bloom without a blur per particle.
      glowContext.globalAlpha = 1;
      glowContext.globalCompositeOperation = 'destination-in';
      const fade = glowContext.createRadialGradient(centerX, centerY, radius * .3, centerX, centerY, radius * 1.3);
      fade.addColorStop(0, '#fff');
      fade.addColorStop(.55, 'rgba(255,255,255,.8)');
      fade.addColorStop(1, 'rgba(255,255,255,0)');
      glowContext.fillStyle = fade;
      glowContext.fillRect(0, 0, width, height);
      glowContext.globalCompositeOperation = 'source-over';
      context.globalCompositeOperation = 'lighter';
      context.filter = compact ? 'blur(6px)' : 'blur(10px)';
      context.drawImage(light, 0, 0, width, height);
      context.filter = 'none';

      paths.forEach(({ points, strand }) => {
        context.strokeStyle = spectrum;
        context.lineWidth = strand.bright ? 1.4 : .55 * strand.weight;
        // Separate portions soften the ends of each luminous arm.
        for (let part = 0; part < 3; part++) {
          const start = Math.floor(part * samples / 3);
          const end = Math.floor((part + 1) * samples / 3) + 1;
          context.globalAlpha = (strand.bright ? .75 : .18) * [1, .68, .2][part];
          tracePath(context, points.slice(start, end));
          context.stroke();
        }
      });

      const count = compact ? 850 : dust.length;
      for (let i = 0; i < count; i++) {
        const particle = dust[i];
        const progress = (particle.start + elapsed * particle.speed) % 1;
        const r = .10 + Math.pow(1 - progress, 1.35) * 1.16;
        const angle = fieldAngle(r, particle.arm, particle.spread, particle.phase);
        const point = project(r, angle);
        const envelope = Math.pow(Math.sin(progress * Math.PI), .7);
        const hue = 218 + (point.x / width) * 55;
        context.globalAlpha = envelope * particle.brightness * .82;
        context.strokeStyle = `hsl(${hue},100%,76%)`;
        context.lineWidth = particle.size * (compact ? .8 : 1);
        const tailR = r + .003 + r * (particle.flare ? .026 : .004 + particle.size * .004);
        const tail = project(tailR, fieldAngle(tailR, particle.arm, particle.spread, particle.phase));
        context.beginPath();
        context.moveTo(tail.x, tail.y);
        context.lineTo(point.x, point.y);
        context.stroke();
        if (particle.flare) {
          const glow = context.createRadialGradient(point.x, point.y, 0, point.x, point.y, 6);
          glow.addColorStop(0, '#d4e8ff');
          glow.addColorStop(.25, '#6e9eff99');
          glow.addColorStop(1, '#4477ff00');
          context.fillStyle = glow;
          context.fillRect(point.x - 6, point.y - 6, 12, 12);
        }
      }

      // The singularity is small and dark. Its luminous rim gives the inward
      // spiral a destination and separates the center from the surrounding flow.
      context.globalAlpha = 1;
      context.globalCompositeOperation = 'source-over';
      context.save();
      context.translate(centerX, centerY);
      context.rotate(rotation);
      context.scale(1, tilt);
      const core = radius * .102;
      const corona = context.createRadialGradient(0, 0, core * .65, 0, 0, core * 2.7);
      corona.addColorStop(0, '#02030a');
      corona.addColorStop(.15, '#030511');
      corona.addColorStop(.18, '#b7f5ff');
      corona.addColorStop(.22, '#52baff');
      corona.addColorStop(.3, '#633eff80');
      corona.addColorStop(.6, '#512cda24');
      corona.addColorStop(1, '#512cda00');
      context.fillStyle = corona;
      context.beginPath();
      context.arc(0, 0, core * 2.7, 0, TAU);
      context.fill();
      context.strokeStyle = '#cde5ff';
      context.lineWidth = .8;
      context.globalAlpha = .8;
      context.beginPath();
      context.arc(0, 0, core * 1.04, spin * 1.7, spin * 1.7 + Math.PI * 1.15);
      context.stroke();
      context.restore();
      stage.classList.add('canvas-ready');
    }

    function frame(timestamp) {
      frameId = 0;
      if (isPaused() || !visible || document.hidden) return;
      if (timestamp - lastFrame >= 32) {
        const delta = previous ? Math.min((timestamp - previous) / 1000, .08) : 0;
        elapsed += delta;
        previous = timestamp;
        lastFrame = timestamp;
        const smoothing = 1 - Math.exp(-5 * delta);
        driftX += (pointerX - driftX) * smoothing;
        driftY += (pointerY - driftY) * smoothing;
        render();
      }
      frameId = requestAnimationFrame(frame);
    }

    function syncAnimation() {
      cancelAnimationFrame(frameId);
      frameId = 0;
      previous = 0;
      lastFrame = 0;
      if (visible && !document.hidden && !isPaused()) frameId = requestAnimationFrame(frame);
    }

    function resize() {
      const box = stage.getBoundingClientRect();
      if (!box.width || !box.height) return;
      compact = innerWidth < 601;
      const nextRatio = Math.min(devicePixelRatio || 1, compact ? 1.5 : 2);
      if (box.width === width && box.height === height && nextRatio === pixelRatio) return;
      width = box.width;
      height = box.height;
      pixelRatio = nextRatio;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      light.width = Math.round(width * .6);
      light.height = Math.round(height * .6);
      glowContext.setTransform(.6, 0, 0, .6, 0, 0);
      radius = Math.min(width, height) * (compact ? .395 : .365);
      render();
    }

    stage.addEventListener('pointermove', event => {
      if (!pointerMedia.matches || isPaused()) return;
      const box = stage.getBoundingClientRect();
      pointerX = (event.clientX - box.left) / box.width * 2 - 1;
      pointerY = (event.clientY - box.top) / box.height * 2 - 1;
    });
    stage.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
    else addEventListener('resize', resize, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      syncAnimation();
    }, { threshold: 0 }).observe(stage);
    subscribeMotion(syncAnimation);
    document.addEventListener('visibilitychange', syncAnimation);
    resize();
    syncAnimation();
  };
})();
