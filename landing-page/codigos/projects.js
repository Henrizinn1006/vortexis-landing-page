/* Vortexis / portfolio — clear previews, spatial filtering and an accessible viewer. */
(() => {
  'use strict';
  window.VortexisProjects = function mountProjects({ isPaused, subscribeMotion, onLayoutChange, onContact }) {
    const cards = [...document.querySelectorAll('.project-card')];
    const filters = [...document.querySelectorAll('.filter')];
    const dialog = document.querySelector('#project-dialog');
    if (!cards.length || !dialog) return;
    const buttons = cards.map(card => card.querySelector('.project-preview'));
    const animations = new Set();
    let activeFilter = 'all';

    function animate(element, keyframes, options) {
      if (isPaused() || typeof element.animate !== 'function') return;
      const animation = element.animate(keyframes, options);
      animations.add(animation);
      animation.onfinish = animation.oncancel = () => animations.delete(animation);
    }
    function stopTransitions() {
      animations.forEach(animation => animation.cancel());
      animations.clear();
    }
    subscribeMotion(() => { if (isPaused()) stopTransitions(); });

    filters.forEach(filter => filter.addEventListener('click', () => {
      if (activeFilter === filter.dataset.filter) return;
      stopTransitions();
      const before = new Map(cards.filter(card => !card.hidden).map(card => [card, card.getBoundingClientRect()]));
      activeFilter = filter.dataset.filter;
      filters.forEach(item => {
        item.classList.toggle('active', item === filter);
        item.setAttribute('aria-pressed', String(item === filter));
      });
      cards.forEach(card => {
        card.hidden = activeFilter !== 'all' && card.dataset.category !== activeFilter;
        if (!card.hidden) {
          card.classList.remove('is-pending');
          card.classList.add('is-visible');
        }
      });
      const visibleCards = cards.filter(card => !card.hidden);
      visibleCards.forEach((card, index) => {
        const previous = before.get(card);
        const current = card.getBoundingClientRect();
        if (previous) {
          const dx = previous.left - current.left;
          const dy = previous.top - current.top;
          if (dx || dy) animate(card, [
            { transform: `translate(${dx}px,${dy}px)` },
            { transform: 'translate(0,0)' }
          ], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
        } else animate(card, [
          { opacity: 0, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 280, delay: index * 24, fill: 'backwards', easing: 'ease-out' });
      });
      document.querySelector('#filter-status').textContent = `${visibleCards.length} projetos exibidos.`;
      onLayoutChange();
    }));

    const projects = {
      lohr: {
        title: 'DJ Lohr', type: 'BRANDING DIGITAL · WEBSITE',
        description: 'Site pessoal para DJ e produtora musical, com identidade visual exclusiva. Uma experiência em preto e dourado que traduz sua personalidade e conecta o público ao seu universo musical.',
        tags: ['Identidade visual', 'Website', 'Música']
      },
      gestify: {
        title: 'Gestify', type: 'SAAS · INTELIGÊNCIA ARTIFICIAL',
        description: 'Plataforma de gestão de eventos com assistente de inteligência artificial integrado. Tecnologia para conectar organização, informação e as decisões do dia a dia.',
        tags: ['Gestão de eventos', 'Inteligência artificial', 'Plataforma web']
      },
      salonu: {
        title: 'Salonu', type: 'WEB APP · GASTRONOMIA',
        description: 'Plataforma de gastronomia estratégica para profissionais e empresas do setor alimentício. Uma experiência digital construída em torno das necessidades desse mercado.',
        tags: ['Gastronomia', 'Estratégia', 'Aplicação web']
      },
      cashcontrol: {
        title: 'CashControl', type: 'SAAS · FINTECH',
        description: 'Aplicação web para controle financeiro pessoal, com dashboard, metas e gestão de cartões. Uma interface que organiza informações para facilitar o acompanhamento das finanças.',
        tags: ['Dashboard', 'Gestão financeira', 'Metas']
      },
      waveon: {
        title: 'WaveOn', type: 'E-COMMERCE · LIFESTYLE',
        description: 'E-commerce para marca fitness e streetwear, reunindo loja, curso e aplicativo. Um universo digital conectado à identidade e ao movimento da marca.',
        tags: ['Loja virtual', 'Lifestyle', 'Experiência de marca']
      },
      kebab: {
        title: 'Kebab Salonu', type: 'WEBSITE · GASTRONOMIA',
        description: 'Site institucional para restaurante turco em São Paulo, com delivery, cardápio e catering. Presença digital que aproxima os clientes da experiência do restaurante.',
        tags: ['Site institucional', 'Cardápio', 'Delivery']
      }
    };
    const image = document.querySelector('#dialog-image');
    const imageStage = image.parentElement;
    const imageStatus = imageStage.querySelector('.dialog-image-status');
    const original = document.querySelector('#dialog-original');
    const previousButton = document.querySelector('#dialog-previous');
    const nextButton = document.querySelector('#dialog-next');
    let projectTrigger = null, sequence = [], activeIndex = 0, contactAfterClose = false;
    let imageVersion = 0;

    function showProject(index) {
      if (index < 0 || index >= sequence.length) return;
      const button = sequence[index];
      const project = projects[button.dataset.project];
      if (!project) return;
      activeIndex = index;
      const source = button.closest('.project-card').querySelector('img');
      document.querySelector('#dialog-title').textContent = project.title;
      document.querySelector('#dialog-type').textContent = project.type;
      document.querySelector('#dialog-description').textContent = project.description;
      document.querySelector('#dialog-tags').replaceChildren(...project.tags.map(label => {
        const tag = document.createElement('span');
        tag.textContent = label;
        return tag;
      }));
      document.querySelector('#dialog-position').textContent = `${String(index + 1).padStart(2, '0')} / ${String(sequence.length).padStart(2, '0')}`;
      document.querySelector('#dialog-announcement').textContent = `${project.title}. Projeto ${index + 1} de ${sequence.length}.`;
      previousButton.disabled = index === 0;
      nextButton.disabled = index === sequence.length - 1;
      original.href = source.currentSrc || source.src;
      original.setAttribute('aria-label', `Ampliar imagem do projeto ${project.title} em outra aba`);

      const version = ++imageVersion;
      const settleImage = failed => {
        if (version !== imageVersion) return;
        imageStage.classList.remove('is-loading');
        imageStage.classList.toggle('has-error', failed);
        imageStage.setAttribute('aria-busy', 'false');
        imageStatus.textContent = failed ? 'Não foi possível carregar esta prévia.' : '';
      };
      imageStage.classList.remove('has-error');
      imageStage.classList.add('is-loading');
      imageStage.setAttribute('aria-busy', 'true');
      imageStatus.textContent = 'Carregando prévia…';
      image.alt = source.alt;
      image.onload = () => settleImage(false);
      image.onerror = () => settleImage(true);
      image.src = source.currentSrc || source.src;
      if (image.complete) settleImage(!image.naturalWidth);
      if (dialog.open) {
        stopTransitions();
        animate(document.querySelector('.dialog-info'), [
          { opacity: .45, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 220, easing: 'ease-out' });
      }
    }

    buttons.forEach(button => button.addEventListener('click', () => {
      if (typeof dialog.showModal !== 'function') return;
      projectTrigger = button;
      sequence = buttons.filter(item => !item.closest('.project-card').hidden);
      const labels = { all: 'Todos os projetos', site: 'Sites e e-commerce', sistema: 'Sistemas e plataformas' };
      document.querySelector('#dialog-gallery-label').textContent = labels[activeFilter];
      showProject(sequence.indexOf(button));
      dialog.showModal();
      dialog.scrollTop = 0;
      document.body.classList.add('modal-open');
    }));
    previousButton.addEventListener('click', () => showProject(activeIndex - 1));
    nextButton.addEventListener('click', () => showProject(activeIndex + 1));
    dialog.addEventListener('keydown', event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      showProject(activeIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    });
    document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    // Closing requires both ends of a pointer click on the backdrop, so dragging
    // out of the preview cannot accidentally dismiss it.
    let backdropDown = false;
    function outsideDialog(event) {
      const rect = dialog.getBoundingClientRect();
      return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
    }
    dialog.addEventListener('pointerdown', event => { backdropDown = event.target === dialog && outsideDialog(event); });
    dialog.addEventListener('pointercancel', () => { backdropDown = false; });
    dialog.addEventListener('click', event => {
      if (backdropDown && event.target === dialog && outsideDialog(event)) dialog.close();
      backdropDown = false;
    });
    document.querySelector('#dialog-contact').addEventListener('click', event => {
      event.preventDefault();
      contactAfterClose = true;
      dialog.close();
    });
    dialog.addEventListener('close', () => {
      stopTransitions();
      document.body.classList.remove('modal-open');
      if (contactAfterClose) {
        contactAfterClose = false;
        onContact(projects[sequence[activeIndex].dataset.project]);
      } else projectTrigger?.focus({ preventScroll: true });
    });
  };
})();
