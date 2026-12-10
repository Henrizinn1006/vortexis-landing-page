/* Vortexis / brand core — the original mark suspended in an orbital light field. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const noise = seed => {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  };

  window.VortexisBrandCore = function mountBrandCore(canvas, { isPaused, subscribeMotion }) {
    const context = canvas?.getContext('2d');
    if (!context) return;
    const stage = canvas.parentElement;
    const mark = stage.querySelector('.about-mark');
    if (!mark) return;
    const pointerMedia = matchMedia('(hover: hover) and (pointer: fine)');
    const logo = document.createElement('canvas');
    const logoContext = logo.getContext('2d');
    const sheen = document.createElement('canvas');
    const sheenContext = sheen.getContext('2d');
    if (!logoContext || !sheenContext) return;
    logo.width = logo.height = sheen.width = sheen.height = 480;

    const spark = document.createElement('canvas');
    spark.width = spark.height = 64;
    const sparkContext = spark.getContext('2d');
    if (!sparkContext) return;
    const sparkLight = sparkContext.createRadialGradient(32, 32, 0, 32, 32, 32);
    sparkLight.addColorStop(0, '#f4f1ff');
    sparkLight.addColorStop(.07, '#c6d2ff');
    sparkLight.addColorStop(.2, '#7c8bffc0');
    sparkLight.addColorStop(.5, '#6c4dff38');
    sparkLight.addColorStop(1, '#603bff00');
    sparkContext.fillStyle = sparkLight;
    sparkContext.fillRect(0, 0, 64, 64);

    let width = 0, height = 0, radius = 0, ratio = 1;
    let centerX = 0, centerY = 0, compact = false, logoReady = false;
    let elapsed = 0, previous = 0, lastFrame = 0, frameId = 0;
    let visible = !('IntersectionObserver' in window);
    let pointerX = 0, pointerY = 0, driftX = 0, driftY = 0;
    let ringGradient;
    const orbits = [
      { tilt: 1.06, rotation: -.37, radius: 1.07, speed: .24, phase: .4 },
      { tilt: .94, rotation: 1.23, radius: 1.03, speed: -.19, phase: 2.3 },
      { tilt: 1.13, rotation: 2.49, radius: .95, speed: .16, phase: 4.5 }
    ];
    const dust = Array.from({ length: 132 }, (_, index) => ({
      angle: noise(index + 2) * TAU,
      distance: .8 + noise(index + 80) * .6,
      orbit: index % 3,
      speed: .025 + noise(index + 200) * .045,
      size: .3 + noise(index + 500) * .8,
      alpha: .12 + noise(index + 620) * .5
    }));

    function point(orbit, angle, scale = 1) {
      const rotation = orbit.rotation + Math.sin(elapsed * .12) * .1;
      const tilt = orbit.tilt + driftY * .12;
      const x = Math.cos(angle) * orbit.radius * scale;
      const y = Math.sin(angle) * Math.cos(tilt) * orbit.radius * scale;
      const z = Math.sin(angle) * Math.sin(tilt);
      const perspective = 1 / (1 - z * .12);
      return {
        x: centerX + (x * Math.cos(rotation) - y * Math.sin(rotation) + z * driftX * .09) * radius * perspective,
        y: centerY + (x * Math.sin(rotation) + y * Math.cos(rotation) + z * driftY * .055) * radius * perspective,
        z
      };
    }

    function drawSpark(x, y, size, alpha = 1) {
      context.globalAlpha = alpha;
      context.drawImage(spark, x - size / 2, y - size / 2, size, size);
      context.globalAlpha = 1;
    }

    function strokeOrbit(orbit, front, scale, weight, alpha) {
      const start = front ? 0 : Math.PI;
      const segments = compact ? 64 : 96;
      context.beginPath();
      for (let index = 0; index <= segments; index++) {
        const p = point(orbit, start + index / segments * Math.PI, scale);
        if (index === 0) context.moveTo(p.x, p.y);
        else context.lineTo(p.x, p.y);
      }
      context.strokeStyle = ringGradient;
      context.lineWidth = weight;
      context.globalAlpha = alpha;
      context.stroke();
      context.globalAlpha = 1;
    }

    function drawOrbits(front) {
      for (const orbit of orbits) {
        strokeOrbit(orbit, front, 1, front ? 6 : 3, front ? .06 : .025);
        strokeOrbit(orbit, front, 1, .85, front ? .75 : .24);
        strokeOrbit(orbit, front, 1.035, .45, front ? .20 : .07);
        strokeOrbit(orbit, front, .965, .45, front ? .13 : .05);
        // The rectangular satellites echo the pixels in the Vortexis mark.
        for (let index = 0; index < 18; index++) {
          const angle = index / 18 * TAU + elapsed * orbit.speed * .38;
          const p = point(orbit, angle, 1.035);
          if ((p.z >= 0) !== front) continue;
          const tangent = point(orbit, angle + .01, 1.035);
          context.save();
          context.translate(p.x, p.y);
          context.rotate(Math.atan2(tangent.y - p.y, tangent.x - p.x));
          context.fillStyle = index % 2 ? '#b196ff' : '#779dff';
          context.globalAlpha = front ? .46 : .12;
          context.fillRect(-1.5, -.6, 3, 1.2);
          context.restore();
        }
        for (let index = 0; index < 2; index++) {
          const angle = elapsed * orbit.speed + orbit.phase + index * Math.PI;
          const head = point(orbit, angle);
          const direction = Math.sign(orbit.speed);
          // Draw each portion in its correct depth layer, even as a pulse
          // crosses the far side of the orbit.
          for (let tail = 1; tail <= 20; tail++) {
            const p = point(orbit, angle - tail * .014 * direction);
            if ((p.z >= 0) !== front) continue;
            const next = point(orbit, angle - (tail - 1) * .014 * direction);
            context.beginPath();
            context.moveTo(p.x, p.y);
            context.lineTo(next.x, next.y);
            context.strokeStyle = ringGradient;
            context.lineWidth = front ? 1.5 : .8;
            context.globalAlpha = (1 - tail / 21) * (front ? .85 : .3);
            context.stroke();
          }
          context.globalAlpha = 1;
          if ((head.z >= 0) === front) drawSpark(head.x, head.y, front ? 24 : 14, front ? .95 : .45);
        }
      }
    }

    function drawCore() {
      const core = radius * .70;
      context.save();
      context.translate(centerX, centerY);
      context.rotate(-.08 + driftX * .08);
      context.scale(1, .96 + driftY * .025);

      const halo = context.createRadialGradient(0, 0, core * .76, 0, 0, core * 1.42);
      halo.addColorStop(0, '#5862ff00');
      halo.addColorStop(.39, '#5650ed20');
      halo.addColorStop(.53, '#9572ff35');
      halo.addColorStop(.68, '#6532dc0d');
      halo.addColorStop(1, '#5323c900');
      context.fillStyle = halo;
      context.beginPath();
      context.arc(0, 0, core * 1.42, 0, TAU);
      context.fill();

      const glass = context.createLinearGradient(-core, -core, core, core);
      glass.addColorStop(0, '#1e2457ed');
      glass.addColorStop(.28, '#0d1128f5');
      glass.addColorStop(.6, '#080b19f8');
      glass.addColorStop(1, '#241443f0');
      context.fillStyle = glass;
      context.beginPath();
      context.arc(0, 0, core, 0, TAU);
      context.fill();

      const edge = context.createLinearGradient(-core, -core, core, core);
      edge.addColorStop(0, '#81aaffaa');
      edge.addColorStop(.25, '#6a71db28');
      edge.addColorStop(.58, '#b9a8ff0f');
      edge.addColorStop(1, '#ab7cffa0');
      context.strokeStyle = edge;
      context.lineWidth = 1;
      context.stroke();
      context.beginPath();
      context.arc(0, 0, core * .93, 0, TAU);
      context.lineWidth = .5;
      context.globalAlpha = .36;
      context.stroke();
      context.globalAlpha = 1;

      for (let index = 0; index < 3; index++) {
        const angle = index * TAU / 3 + elapsed * .11;
        context.beginPath();
        context.arc(0, 0, core * 1.015, angle, angle + .37);
        context.strokeStyle = index === 0 ? '#82b5ff' : '#a086ff';
        context.lineWidth = 5;
        context.globalAlpha = .08;
        context.stroke();
        context.lineWidth = .9;
        context.globalAlpha = .55;
        context.stroke();
      }
      context.globalAlpha = 1;

      // Tiny cuts give the glass edge a precise, physical surface.
      context.save();
      context.rotate(elapsed * -.035);
      context.strokeStyle = '#a6a6ff';
      for (let index = 0; index < 72; index++) {
        const angle = index / 72 * TAU;
        const inset = index % 6 === 0 ? .025 : .012;
        context.beginPath();
        context.moveTo(Math.cos(angle) * core * 1.055, Math.sin(angle) * core * 1.055);
        context.lineTo(Math.cos(angle) * core * (1.055 + inset), Math.sin(angle) * core * (1.055 + inset));
        context.globalAlpha = index % 6 === 0 ? .28 : .09;
        context.stroke();
      }
      context.restore();

      if (logoReady) {
        const size = radius * 1.33;
        context.save();
        context.rotate(elapsed * .065);
        context.globalAlpha = .95;
        context.drawImage(logo, -size / 2, -size / 2, size, size);
        // A moving highlight is masked by the actual logo pixels. It never
        // changes the silhouette or draws a rectangle over the transparent mark.
        sheenContext.clearRect(0, 0, 480, 480);
        sheenContext.globalCompositeOperation = 'source-over';
        sheenContext.drawImage(logo, 0, 0);
        sheenContext.globalCompositeOperation = 'source-in';
        const sweep = (elapsed * .075 % 1) * 1000 - 260;
        const shine = sheenContext.createLinearGradient(sweep - 180, 0, sweep + 180, 480);
        shine.addColorStop(0, '#b6d8ff00');
        shine.addColorStop(.45, '#c7d5ff10');
        shine.addColorStop(.5, '#e7e5ffbd');
        shine.addColorStop(.55, '#c7d5ff10');
        shine.addColorStop(1, '#b6d8ff00');
        sheenContext.fillStyle = shine;
        sheenContext.fillRect(0, 0, 480, 480);
        context.globalCompositeOperation = 'screen';
        context.globalAlpha = .65;
        context.drawImage(sheen, -size / 2, -size / 2, size, size);
        context.restore();
      }
      context.restore();
    }

    function render() {
      if (!width || !height) return;
      centerX = width * .5 + driftX * radius * .035;
      centerY = height * .49 + driftY * radius * .025;
      context.clearRect(0, 0, width, height);
      const atmosphere = context.createRadialGradient(centerX, centerY, radius * .15, centerX, centerY, radius * 1.4);
      atmosphere.addColorStop(0, '#26285e3a');
      atmosphere.addColorStop(.55, '#34187920');
      atmosphere.addColorStop(1, '#13144800');
      context.fillStyle = atmosphere;
      context.fillRect(0, 0, width, height);

      // Orbital dust shares the same geometry as the light rails.
      const count = compact ? 68 : dust.length;
      for (let index = 0; index < count; index++) {
        const particle = dust[index];
        const p = point(orbits[particle.orbit], particle.angle + elapsed * particle.speed, particle.distance);
        context.globalAlpha = particle.alpha * (.7 + .3 * Math.sin(elapsed * .5 + index));
        context.fillStyle = index % 3 ? '#a398ed' : '#78acff';
        context.beginPath();
        context.arc(p.x, p.y, particle.size, 0, TAU);
        context.fill();
      }
      context.globalAlpha = 1;
      drawOrbits(false);
      drawCore();
      drawOrbits(true);
    }

    function frame(timestamp) {
      frameId = 0;
      if (!visible || document.hidden || isPaused()) return;
      if (timestamp - lastFrame >= 32) {
        const delta = previous ? Math.min((timestamp - previous) / 1000, .08) : 0;
        elapsed += delta;
        previous = lastFrame = timestamp;
        const smoothing = 1 - Math.exp(-4 * delta);
        driftX += (pointerX - driftX) * smoothing;
        driftY += (pointerY - driftY) * smoothing;
        render();
      }
      frameId = requestAnimationFrame(frame);
    }

    function syncAnimation() {
      cancelAnimationFrame(frameId);
      frameId = 0;
      previous = lastFrame = 0;
      if (visible && !document.hidden && !isPaused()) frameId = requestAnimationFrame(frame);
    }

    function resize() {
      const box = stage.getBoundingClientRect();
      if (!box.width || !box.height) return;
      compact = innerWidth <= 600;
      const nextRatio = Math.min(devicePixelRatio || 1, compact ? 1.5 : 2);
      if (width === box.width && height === box.height && ratio === nextRatio) return;
      width = box.width;
      height = box.height;
      ratio = nextRatio;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      radius = Math.min(width, height) * .405;
      ringGradient = context.createLinearGradient(width * .15, height * .25, width * .85, height * .8);
      ringGradient.addColorStop(0, '#398dff');
      ringGradient.addColorStop(.42, '#8c8cff');
      ringGradient.addColorStop(.72, '#ad7bff');
      ringGradient.addColorStop(1, '#7036ff');
      render();
    }

    function prepareLogo() {
      if (!mark.complete || !mark.naturalWidth) return;
      logoContext.clearRect(0, 0, 480, 480);
      logoContext.drawImage(mark, 0, 0, 480, 480);
      logoReady = true;
      render();
      stage.classList.add('brand-core-ready');
    }

    stage.addEventListener('pointermove', event => {
      if (!pointerMedia.matches || isPaused()) return;
      const box = stage.getBoundingClientRect();
      pointerX = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1));
      pointerY = Math.max(-1, Math.min(1, (event.clientY - box.top) / box.height * 2 - 1));
    });
    stage.addEventListener('pointerleave', () => { pointerX = pointerY = 0; });
    mark.addEventListener('load', prepareLogo, { once: true });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
    else addEventListener('resize', resize, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      syncAnimation();
    }, { threshold: 0 }).observe(stage);
    subscribeMotion(syncAnimation);
    document.addEventListener('visibilitychange', syncAnimation);
    resize();
    prepareLogo();
    syncAnimation();
  };
})();
