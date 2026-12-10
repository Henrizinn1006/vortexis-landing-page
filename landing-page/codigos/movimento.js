/* Vortexis — native scrolling, decorative space field and the Clinic tour. */
/*
 * Corridor geometry inspired by Depth Scroll Effects, variation 01:
 * https://github.com/codrops/DepthScrollEffects (Shapes in Space, Corentin Bernadou).
 * MIT License, Copyright (c) 2009 - 2026 Codrops (https://codrops.com)
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
window.VortexisMotion = function mountMotion({ isPaused, subscribe }) {
  const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
  const root = document.documentElement;
  // A pen stroke passes through the letters of each word. The scroll position
  // determines both the stroke and the type, including on reverse scroll.
  const svgNS = 'http://www.w3.org/2000/svg';
  const stories = [...document.querySelectorAll('.story-chapter')].map(section => {
    const title = section.querySelector('.story-type');
    title.setAttribute('aria-label', title.textContent.trim());
    const words = [];
    let count = 0;
    for (const line of title.querySelectorAll('.story-line')) {
      const tokens = line.textContent.split(/(\s+)/);
      line.setAttribute('aria-hidden', 'true');
      line.replaceChildren();
      for (const token of tokens) {
        if (!token.trim()) { line.append(token); continue; }
        const word = document.createElement('span');
        word.className = 'swipe-word';
        const letters = Array.from(token, char => {
          const span = document.createElement('span');
          span.className = 'swipe-letter';
          span.textContent = char;
          word.append(span);
          return span;
        });
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('viewBox','0 0 100 100');
        svg.setAttribute('preserveAspectRatio','none');
        svg.setAttribute('aria-hidden','true');
        const trail = document.createElementNS(svgNS, 'path');
        trail.setAttribute('pathLength','1');
        svg.append(trail);
        word.append(svg);
        line.append(word);
        words.push({word, letters, trail, start:count});
        count += letters.length + 1;
      }
    }
    return {section, words, count, previous:null};
  });

  function fitStrokes() {
    for (const story of stories) {
      story.previous = null;
      for (const {word, letters, trail} of story.words) {
        const width = word.offsetWidth || 1;
        const points = letters.map(letter => {
          const char = letter.textContent.toLowerCase();
          const y = 'qwertyuiop'.includes(char) ? 31 : 'asdfghjkl'.includes(char) ? 53 : 75;
          return [(letter.offsetLeft + letter.offsetWidth / 2) * 100 / width, y];
        });
        let path = 'M0 ' + points[0][1];
        let lastX = 0, lastY = points[0][1];
        for (const [x,y] of points) {
          const mid = (lastX+x)/2;
          path += ' C' + mid + ' ' + lastY + ' ' + mid + ' ' + y + ' ' + x + ' ' + y;
          lastX=x; lastY=y;
        }
        trail.setAttribute('d', path + ' H100');
      }
    }
  }

  function drawStories() {
    for (const story of stories) {
      const rect = story.section.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) continue;
      const progress = clamp((innerHeight * .56 - rect.top) / (innerHeight * .66));
      if (progress === story.previous) continue;
      story.previous = progress;
      const cursor = progress * story.count;
      for (const {word, letters, trail, start} of story.words) {
        const position = clamp((cursor - start) / (letters.length + 1));
        const head = clamp(position * 1.22);
        const tail = clamp((position - .14) / .86);
        trail.style.strokeDasharray = (head-tail).toFixed(4) + ' 2';
        trail.style.strokeDashoffset = -tail;
        trail.style.opacity = position > 0 && position < 1 ? '1' : '0';
        word.style.setProperty('--word-shift', ((1-position)*.16).toFixed(3)+'em');
        for (const [i, letter] of letters.entries()) {
          const t = clamp(cursor - start - i);
          const lift = Math.sin(Math.PI*t);
          letter.style.setProperty('--lift', (-.12*lift).toFixed(3)+'em');
          letter.style.setProperty('--ink', t.toFixed(3));
        }
      }
    }
  }

  const tour = document.querySelector('.clinic-tour');
  const space = tour.querySelector('.tour-space');
  const details = document.querySelector('.tour-index details');
  const screens = [...details.querySelectorAll('li a')];
  const names = screens.map(link => link.querySelector('span').textContent.replace('Vortexis ', ''));
  const caption = tour.querySelector('.tour-position');
  const header = document.querySelector('#navbar');
  const planes = [];
  let travel = null;
  let headerHeight = 100;
  let screenWidth = 0, screenHeight = 0;
  const pairCount = Math.ceil(screens.length / 2);
  // Duplicate distant pictures only in the decorative view. The index contains each original once.
  function buildWalls() {
    for (let row = -1; row < pairCount + 9; row++) {
      for (let wall = 0; wall < 2; wall++) {
        const index = ((row * 2 + wall) % screens.length + screens.length) % screens.length;
        const image = new Image();
        image.className = 'tour-plane';
        image.alt = '';
        image.src = screens[index].href;
        space.append(image);
        planes.push({ image, row, side: wall ? 1 : -1 });
      }
    }
  }

  function drawWalls(progress, immediate) {
    if (!planes.length) buildWalls();
    const target = progress * (pairCount - 1);
    travel = immediate || travel === null ? target : travel + (target - travel) * .21;
    if (Math.abs(travel - target) < .002) travel = target;
    const focal = Math.min(720, screenWidth * 1.05);
    const height = Math.min(screenHeight * .82, screenWidth * (screenWidth < 650 ? .92 : .6));
    const width = height * 1.6;
    const step = width * 1.19;
    const radius = step * 13;
    const gap = 3;
    space.style.perspective = focal + 'px';
    for (const { image, row, side } of planes) {
      const depth = row - travel;
      const angle = (gap - depth) * step / radius;
      const x = side * (screenWidth * .105 + radius * (1 - Math.cos(angle)));
      const z = -gap * step + radius * Math.sin(angle);
      const opacity = clamp(1 - Math.max(0, depth - 1) / 7);
      image.hidden = opacity === 0 || z - width / 2 >= focal;
      if (image.hidden) continue;
      image.style.width = width + 'px';
      image.style.height = height + 'px';
      image.style.opacity = opacity;
      image.style.zIndex = 20 - row;
      image.style.transform = 'translate(-50%,-50%) translate3d(' + x + 'px,0,' + z +
        'px) rotateY(' + (-side * (Math.PI / 2 - angle)) + 'rad)';
    }
    const first = Math.round(travel) * 2;
    caption.textContent = names[first] + ' / ' + names[(first + 1) % names.length];
    return travel !== target;
  }

  const canvas = document.querySelector('.space-backdrop canvas');
  const ctx = canvas.getContext('2d', { alpha:false });
  const dust = document.createElement('canvas');
  function paintDust() {
    dust.width = canvas.width; dust.height = canvas.height;
    const paint = dust.getContext('2d');
    if (!paint) return;
    paint.fillStyle = '#080719';
    paint.fillRect(0, 0, dust.width, dust.height);
    // A dithered radial field like a low-resolution night sky, cached between resizes.
    for (let spoke = 0; spoke < 420; spoke++) {
      const angle = Math.random() * Math.PI * 2;
      const dx = Math.cos(angle) * dust.width, dy = Math.sin(angle) * dust.height;
      const ink = Math.random() > .72 ? '#403572' : '#272354';
      for (let r = .026 + Math.random() * .035; r < .76; r *= 1.065 + Math.random() * .07) {
        paint.fillStyle = r < .08 ? '#191630' : ink;
        paint.fillRect(Math.round(dust.width / 2 + dx*r),Math.round(dust.height * .49 + dy*r),1,1);
      }
    }
  }
  const stars = Array.from({length:680}, () => ({
    angle:Math.random() * 2 * Math.PI, depth:Math.random(),
    warm:Math.random() > .83, length:.032 + Math.random() * .085
  }));
  let phase = .1;
  function drawStars() {
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    ctx.drawImage(dust,0,0);
    for (const star of stars) {
      const z = 1 - ((star.depth + phase) % 1);
      const distance = .064 / (.085 + z);
      const ax = Math.cos(star.angle) * w, ay = Math.sin(star.angle) * h;
      const x = w / 2 + ax * distance, y = h * .49 + ay * distance;
      const tail = distance / (1 + star.length / (.085 + z));
      ctx.lineWidth = z < .20 ? 2.3 : .85;
      ctx.strokeStyle = z < .21 ? (star.warm ? '#4f9fb8' : '#6356a6') : z < .45 ? '#55488d' : '#312c61';
      ctx.beginPath();
      ctx.moveTo(w / 2 + ax * tail, h * .49 + ay * tail);
      ctx.lineTo(x,y);
      ctx.stroke();
      if (z < .24) {
        const tip = tail + (distance-tail)*.72;
        ctx.lineWidth = 1.3;
        ctx.strokeStyle = star.warm ? '#9fe8ff' : '#c4adef';
        ctx.beginPath();ctx.moveTo(w/2+ax*tip,h*.49+ay*tip);ctx.lineTo(x,y);ctx.stroke();
      }
    }
  }
  let backdropVisible = true;
  const visibleSections = new Set();
  const backgroundSections = document.querySelectorAll('#inicio,#sobre,#servicos,#projetos,#processo,#ecossistema > .story-chapter,#ecossistema > .container,.tour-index');
  if ('IntersectionObserver' in window) {
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visibleSections.add(entry.target);
        else visibleSections.delete(entry.target);
      }
      backdropVisible = visibleSections.size > 0;
      schedule();
    });
    backgroundSections.forEach(section => visibility.observe(section));
  }
  let frame = 0, lastStar = 0, dirty = true, easing = false;
  function render(now) {
    frame = 0;
    if (document.hidden || isPaused()) return;
    if (dirty || easing) {
      if (dirty) drawStories();
      dirty = false;
      const rect = tour.getBoundingClientRect();
      if (rect.top < innerHeight && rect.bottom > 0 && screenHeight > 0) {
        const range = Math.max(1, rect.height - tour.firstElementChild.offsetHeight);
        easing = drawWalls(clamp((headerHeight - rect.top) / range), travel === null);
      } else { easing = false; travel = null; }
    }
    if (backdropVisible && now - lastStar >= 48) {
      phase += Math.min(80, now - lastStar) * .000105;
      lastStar = now;
      drawStars();
    }
    if (backdropVisible || easing) schedule();
  }
  function schedule() { if (!frame && !document.hidden && !isPaused()) frame = requestAnimationFrame(render); }
  function resize() {
    fitStrokes();
    headerHeight = header.offsetHeight;
    tour.style.setProperty('--tour-top', headerHeight + 'px');
    screenWidth = space.clientWidth;
    screenHeight = space.clientHeight;
    canvas.width = Math.round(Math.min(650,innerWidth / 2));
    canvas.height = Math.max(1,Math.round(canvas.width * innerHeight / innerWidth));
    paintDust();
    drawStars();
    dirty = true; schedule();
  }
  function sync() {
    const enabled = !isPaused();
    root.classList.toggle('motion-ready', enabled);
    if (!enabled) {
      cancelAnimationFrame(frame); frame = 0;
      details.open = true;
    }
    resize();
  }
  tour.querySelector('.tour-skip').addEventListener('click', () => { details.open = true; });
  addEventListener('scroll', () => { dirty = true; schedule(); }, {passive:true});
  addEventListener('resize', resize, {passive:true});
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {cancelAnimationFrame(frame);frame=0;} else {dirty=true;schedule();}
  });
  if (!isPaused() && !matchMedia('(max-width:700px)').matches) details.open = false;
  subscribe(sync);
  sync();
  document.fonts?.ready.then(() => {fitStrokes(); dirty=true; schedule();});
};
