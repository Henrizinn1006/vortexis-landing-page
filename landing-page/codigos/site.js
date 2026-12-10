/* Vortexis: small, dependency-free interactions and a custom Canvas vortex. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const motionButton = document.querySelector('#motion-toggle');
  let userPaused = false;
  try { userPaused = sessionStorage.getItem('vortexis-motion-paused') === 'true'; } catch { /* Storage is optional. */ }
  let motionPaused = userPaused || reducedMotion.matches;
  const motionSubscribers = new Set();

  function syncMotion() {
    motionPaused = userPaused || reducedMotion.matches;
    root.classList.toggle('motion-paused', motionPaused);
    motionButton.setAttribute('aria-pressed', String(motionPaused));
    motionButton.disabled = reducedMotion.matches;
    const label = reducedMotion.matches ? 'Movimento reduzido' : motionPaused ? 'Ativar movimento' : 'Pausar movimento';
    motionButton.setAttribute('aria-label', reducedMotion.matches ? 'Animações reduzidas conforme a preferência do dispositivo' : motionPaused ? 'Ativar animações' : 'Pausar animações');
    motionButton.querySelector('.motion-label').textContent = label;
    motionButton.querySelector('.motion-icon').textContent = motionPaused ? '▷' : 'Ⅱ';
    motionSubscribers.forEach(callback => callback());
  }
  motionButton.addEventListener('click', () => {
    userPaused = !userPaused;
    try { sessionStorage.setItem('vortexis-motion-paused', String(userPaused)); } catch { /* Storage is optional. */ }
    syncMotion();
  });
  reducedMotion.addEventListener('change', syncMotion);
  syncMotion();
  document.addEventListener('visibilitychange', () => root.classList.toggle('tab-suspended', document.hidden));

  // Native anchor navigation, an accessible mobile menu, and a reading indicator.
  const header = document.querySelector('#navbar');
  const menu = document.querySelector('#nav-links');
  const menuButton = document.querySelector('#hamburger');
  function closeMenu(restoreFocus = false) {
    menu.classList.remove('open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Abrir menu');
    if (restoreFocus) menuButton.focus();
  }
  menuButton.addEventListener('click', () => {
    const expanded = menu.classList.toggle('open');
    menuButton.setAttribute('aria-expanded', String(expanded));
    menuButton.setAttribute('aria-label', expanded ? 'Fechar menu' : 'Abrir menu');
  });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
  document.addEventListener('click', event => { if (!header.contains(event.target)) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.classList.contains('open')) closeMenu(true); });
  header.addEventListener('focusout', event => {
    if (!header.contains(event.relatedTarget)) closeMenu();
  });
  matchMedia('(min-width: 851px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
  const progressBar = document.querySelector('.scroll-progress');
  const destinations = [...menu.querySelectorAll('a[href^="#"]')].reverse().map(link => ({
    link, section: document.querySelector(link.hash)
  }));
  let currentLink;
  function updateCurrentSection() {
    const marker = Math.max(header.offsetHeight + 8, innerHeight * .22);
    const current = destinations.find(({ section }) => section.getBoundingClientRect().top <= marker)?.link;
    if (current === currentLink) return;
    currentLink?.classList.remove('active');
    currentLink?.removeAttribute('aria-current');
    current?.classList.add('active');
    current?.setAttribute('aria-current', 'location');
    currentLink = current;
  }
  let scrollScheduled = false;
  function updateScroll() {
    header.classList.toggle('scrolled', scrollY > 30);
    const distance = root.scrollHeight - innerHeight;
    progressBar.style.transform = `scaleX(${distance > 0 ? Math.min(1, Math.max(0, scrollY / distance)) : 0})`;
    updateCurrentSection();
    scrollScheduled = false;
  }
  addEventListener('scroll', () => { if (!scrollScheduled) { scrollScheduled = true; requestAnimationFrame(updateScroll); } }, { passive: true });
  addEventListener('resize', updateScroll, { passive: true });
  updateScroll();
  document.querySelector('#year').textContent = String(new Date().getFullYear());

  if ('IntersectionObserver' in window) {
    const reveals = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('is-pending');
      entry.target.classList.add('is-visible');
      reveals.unobserve(entry.target);
    }), { threshold: 0.07 });
    document.querySelectorAll('.reveal').forEach(element => {
      if (!motionPaused && element.getBoundingClientRect().top > innerHeight) element.classList.add('is-pending');
      reveals.observe(element);
    });
  }

  // Service tabs support both pointer and keyboard input.
  const serviceTabs = [...document.querySelectorAll('.solution-tab')];
  function selectService(tab) {
    serviceTabs.forEach(item => {
      const selected = item === tab;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    });
    requestAnimationFrame(updateScroll);
  }
  serviceTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectService(tab));
    tab.addEventListener('keydown', event => {
      const offsets = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      let target;
      if (event.key in offsets) target = (index + offsets[event.key] + serviceTabs.length) % serviceTabs.length;
      else if (event.key === 'Home') target = 0;
      else if (event.key === 'End') target = serviceTabs.length - 1;
      else return;
      event.preventDefault();
      selectService(serviceTabs[target]);
      serviceTabs[target].focus();
    });
  });

  // A selected service adds useful context to the existing WhatsApp contact.
  let selectedInterest = '';
  const interestButtons = [...document.querySelectorAll('[data-interest-option]')];
  function setInterest(interest) {
    selectedInterest = interest;
    interestButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.interestOption === interest)));
    const message = interest ? `Olá! Vi o site da Vortexis e gostaria de conversar sobre um projeto: ${interest}.` : 'Olá! Gostaria de solicitar um orçamento para meu projeto.';
    document.querySelector('#whatsapp-link').href = `https://wa.me/5511989287338?text=${encodeURIComponent(message)}`;
  }
  interestButtons.forEach(button => button.addEventListener('click', () => setInterest(selectedInterest === button.dataset.interestOption ? '' : button.dataset.interestOption)));
  document.querySelectorAll('[data-interest]').forEach(link => link.addEventListener('click', () => setInterest(link.dataset.interest)));

  // Pointer light and small magnetic offsets. Touch devices retain native behavior.
  document.querySelectorAll('.spotlight, .magnetic').forEach(element => {
    let frame = 0;
    element.addEventListener('pointermove', event => {
      if (!finePointer.matches || motionPaused) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = element.getBoundingClientRect();
        const x = event.clientX - box.left;
        const y = event.clientY - box.top;
        element.style.setProperty('--pointer-x', `${x}px`);
        element.style.setProperty('--pointer-y', `${y}px`);
        if (element.classList.contains('magnetic')) element.style.transform = `translate(${(x - box.width / 2) * .07}px, ${(y - box.height / 2) * .12}px)`;
      });
    });
    element.addEventListener('pointerleave', () => { cancelAnimationFrame(frame); element.style.transform = ''; });
  });
  motionSubscribers.add(() => document.querySelectorAll('.magnetic').forEach(element => { element.style.transform = ''; }));

  // Restored contact circuit: luminous pulses travel between the original
  // blue/cyan/purple grid nodes. Shares the site's motion and visibility rules.
  (function initContactCircuit() {
    const section = document.querySelector('#contato');
    const circuit = document.querySelector('#cta-canvas');
    const context = circuit?.getContext('2d');
    if (!section || !context) return;
    const colors = ['20,93,255', '80,190,255', '123,44,255'];
    let width = 0, height = 0, cell = 80, columns = 0, rows = 0;
    let offsetX = 0, offsetY = 0, nodes = [], pulses = [];
    let frameId = 0, previousTime = 0, spawnElapsed = 0, visible = false;
    const rgba = (color, alpha) => `rgba(${color},${alpha})`;

    function spawnPulse(initial = false) {
      const horizontal = Math.random() < .5;
      const limit = horizontal ? columns : rows;
      const start = Math.floor(Math.random() * Math.max(1, limit - 2));
      const lane = Math.floor(Math.random() * (horizontal ? rows : columns));
      const distance = Math.min(limit - 1 - start, 3 + Math.floor(Math.random() * 6)) * cell;
      if (distance <= 0) return;
      pulses.push({
        horizontal, start, lane, distance,
        traveled: initial ? Math.random() * distance * .8 : 0,
        speed: cell * (1.3 + Math.random() * .8),
        color: Math.floor(Math.random() * colors.length)
      });
    }

    function render(delta = 0) {
      context.clearRect(0, 0, width, height);
      context.lineWidth = .5;
      context.strokeStyle = 'rgba(20,93,255,.075)';
      context.beginPath();
      for (let column = 0; column < columns; column++) {
        const x = offsetX + column * cell;
        context.moveTo(x, offsetY);
        context.lineTo(x, height - offsetY);
      }
      for (let row = 0; row < rows; row++) {
        const y = offsetY + row * cell;
        context.moveTo(offsetX, y);
        context.lineTo(width - offsetX, y);
      }
      context.stroke();

      pulses.forEach(pulse => {
        pulse.traveled += pulse.speed * delta;
        const step = Math.min(Math.floor(pulse.traveled / cell), Math.floor(pulse.distance / cell));
        const column = pulse.horizontal ? pulse.start + step : pulse.lane;
        const row = pulse.horizontal ? pulse.lane : pulse.start + step;
        const node = nodes[row * columns + column];
        if (node) { node.brightness = .65; node.color = pulse.color; }
      });
      nodes.forEach(node => {
        node.brightness = Math.max(0, node.brightness - delta * .6);
        context.fillStyle = rgba(colors[node.color], .23 + node.brightness);
        context.beginPath();
        context.arc(node.x, node.y, 1.65, 0, Math.PI * 2);
        context.fill();
      });

      pulses.forEach(pulse => {
        const progress = Math.min(pulse.traveled, pulse.distance);
        const x = offsetX + (pulse.horizontal ? pulse.start * cell + progress : pulse.lane * cell);
        const y = offsetY + (pulse.horizontal ? pulse.lane * cell : pulse.start * cell + progress);
        const tail = Math.min(progress, cell * .95);
        const tailX = x - (pulse.horizontal ? tail : 0);
        const tailY = y - (pulse.horizontal ? 0 : tail);
        const color = colors[pulse.color];
        if (tail > 0) {
          const trace = context.createLinearGradient(tailX, tailY, x, y);
          trace.addColorStop(0, rgba(color, 0));
          trace.addColorStop(.4, rgba(color, .25));
          trace.addColorStop(1, rgba(color, .85));
          context.strokeStyle = trace;
          context.lineWidth = 2;
          context.beginPath();
          context.moveTo(tailX, tailY);
          context.lineTo(x, y);
          context.stroke();
        }
        const glow = context.createRadialGradient(x, y, 0, x, y, 13);
        glow.addColorStop(0, rgba(color, 1));
        glow.addColorStop(.3, rgba(color, .65));
        glow.addColorStop(1, rgba(color, 0));
        context.fillStyle = glow;
        context.beginPath();
        context.arc(x, y, 13, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = 'rgba(240,247,255,.98)';
        context.beginPath();
        context.arc(x, y, 2.6, 0, Math.PI * 2);
        context.fill();
      });
      pulses = pulses.filter(pulse => pulse.traveled < pulse.distance);
    }

    function tick(timestamp) {
      frameId = 0;
      if (motionPaused || !visible || document.hidden) return;
      if (!previousTime) previousTime = timestamp;
      if (timestamp - previousTime >= 32) {
        const delta = Math.min((timestamp - previousTime) / 1000, .08);
        previousTime = timestamp;
        spawnElapsed += delta;
        if (spawnElapsed > .7 && pulses.length < (width < 768 ? 5 : 10)) {
          spawnPulse();
          spawnElapsed = 0;
        }
        render(delta);
      }
      frameId = requestAnimationFrame(tick);
    }
    function syncCircuit() {
      cancelAnimationFrame(frameId);
      frameId = 0;
      previousTime = 0;
      if (visible && !document.hidden && !motionPaused) frameId = requestAnimationFrame(tick);
    }
    function resizeCircuit() {
      const nextWidth = section.clientWidth;
      const nextHeight = section.clientHeight;
      if (!nextWidth || !nextHeight || (nextWidth === width && nextHeight === height)) return;
      width = nextWidth;
      height = nextHeight;
      cell = width < 768 ? 60 : 80;
      columns = Math.floor(width / cell) + 1;
      rows = Math.floor(height / cell) + 1;
      offsetX = (width - (columns - 1) * cell) / 2;
      offsetY = (height - (rows - 1) * cell) / 2;
      const dpr = Math.min(devicePixelRatio || 1, width < 768 ? 1.5 : 2);
      circuit.width = Math.round(width * dpr);
      circuit.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      nodes = Array.from({ length: columns * rows }, (_, index) => ({
        x: offsetX + index % columns * cell,
        y: offsetY + Math.floor(index / columns) * cell,
        brightness: 0,
        color: Math.floor(Math.random() * colors.length)
      }));
      pulses = [];
      for (let index = 0; index < (width < 768 ? 4 : 8); index++) spawnPulse(true);
      render();
      section.classList.add('circuit-ready');
    }
    if ('ResizeObserver' in window) new ResizeObserver(resizeCircuit).observe(section);
    else addEventListener('resize', resizeCircuit, { passive: true });
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      syncCircuit();
    }, { threshold: 0 }).observe(section);
    else visible = true;
    motionSubscribers.add(syncCircuit);
    document.addEventListener('visibilitychange', syncCircuit);
    resizeCircuit();
    syncCircuit();
  })();

  window.VortexisMotion?.({ isPaused: () => motionPaused, subscribe: callback => motionSubscribers.add(callback) });
  window.VortexisProjects?.({
    isPaused: () => motionPaused,
    subscribeMotion: callback => motionSubscribers.add(callback),
    onLayoutChange: () => requestAnimationFrame(updateScroll),
    onContact: project => {
      setInterest(`algo semelhante ao projeto ${project.title}`);
      document.querySelector('#whatsapp-link').focus({ preventScroll: true });
      document.querySelector('#contato').scrollIntoView({ behavior: motionPaused ? 'instant' : 'smooth' });
    }
  });
  window.VortexisVortex?.(document.querySelector('#vortex-canvas'), {
    isPaused: () => motionPaused,
    subscribeMotion: callback => motionSubscribers.add(callback)
  });
  window.VortexisBrandCore?.(document.querySelector('#brand-core-canvas'), {
    isPaused: () => motionPaused,
    subscribeMotion: callback => motionSubscribers.add(callback)
  });
})();
