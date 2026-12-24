/* tivepg.com homepage: phone menu, device switch, device videos, pinned features, feature gallery, Try it demo loader, film dialog. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Header: clear over the hero photo, solid once scrolled
  const root = document.documentElement;
  const bar = document.querySelector('[data-nav]');
  const onScroll = () => bar.classList.toggle('at-top', scrollY < 24);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  // Phone menu
  const menuBtn = bar.querySelector('.menu-btn');
  const setMenu = open => {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
  };
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  bar.querySelectorAll('nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
  });
  matchMedia('(min-width: 860.1px)').addEventListener('change', e => { if (e.matches) setMenu(false); });

  // Device switch
  const tabs = document.querySelectorAll('.switch [data-dev]');
  const panels = document.querySelectorAll('[data-panel]');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', x === t ? 'true' : 'false'));
    panels.forEach(p => {
      const on = p.dataset.panel === t.dataset.dev;
      p.hidden = !on;
      const v = p.querySelector('video');
      if (!v) return;
      if (on) { if (v.dataset.src && !v.src) v.src = v.dataset.src; if (!reduce) v.play().catch(() => {}); }
      else v.pause();
    });
    if (typeof gtag === 'function') gtag('event', 'device_switch', { device: t.dataset.dev });
  }));

  // Hero videos only play while on screen
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (v.closest('[hidden]')) return;
    if (e.isIntersecting && !reduce) v.play().catch(() => {}); else v.pause();
  }), { threshold: 0.15 });
  document.querySelectorAll('.stage video').forEach(v => vio.observe(v));

  // Pinned features: the view sticks and each panel slides in as you scroll
  const pin = document.querySelector('[data-pin]');
  const view = pin.querySelector('.pin-view');
  const cards = [...pin.querySelectorAll('.panel')];
  const dots = [...pin.querySelectorAll('.pin-nav button')];
  let at = -1;
  const travel = () => pin.offsetHeight - view.offsetHeight;
  const show = i => {
    if (i === at) return;
    at = i;
    cards.forEach((c, n) => { c.classList.toggle('prev', n < i); c.classList.toggle('next', n > i); });
    dots.forEach((d, n) => d.setAttribute('aria-current', n === i));
  };
  const follow = () => {
    const p = -pin.getBoundingClientRect().top / travel();
    show(Math.max(0, Math.min(cards.length - 1, Math.floor(p * cards.length))));
  };
  const goTo = (i, behavior = 'smooth') => scrollTo({
    top: pin.getBoundingClientRect().top + scrollY + travel() * (i + 0.5) / cards.length,
    behavior: reduce ? 'instant' : behavior,
  });
  pin.classList.add('on');
  // Panels wait off to the side, so fetch their pictures as the section comes near
  new IntersectionObserver((es, o) => {
    if (!es.some(e => e.isIntersecting)) return;
    o.disconnect(); pin.querySelectorAll('img').forEach(m => { m.loading = 'eager'; });
  }, { rootMargin: '900px 0px' }).observe(pin);
  follow();
  addEventListener('scroll', follow, { passive: true });
  addEventListener('resize', follow);
  dots.forEach((d, i) => d.addEventListener('click', () => goTo(i)));
  // Sideways swipes move between panels too
  let sx = 0, sy = 0;
  view.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  view.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const i = at + (dx < 0 ? 1 : -1);
    if (i >= 0 && i < cards.length) goTo(i);
  }, { passive: true });
  // Links to a panel (#sports, #guide)
  const panelFor = hash => cards.findIndex(c => c.id && '#' + c.id === hash);
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const i = panelFor(a.getAttribute('href'));
    if (i < 0) return;
    e.preventDefault(); history.pushState(null, '', a.getAttribute('href')); goTo(i);
  }));
  if (panelFor(location.hash) >= 0) addEventListener('load', () => goTo(panelFor(location.hash), 'instant'));

  // Feature gallery arrows
  const rail = document.querySelector('[data-rail]');
  const arrows = [...document.querySelectorAll('[data-gal]')];
  const ends = () => {
    arrows[0].disabled = rail.scrollLeft < 8;
    arrows[1].disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8;
  };
  ends();
  rail.addEventListener('scroll', ends, { passive: true });
  arrows.forEach(b => b.addEventListener('click', () => rail.scrollBy({
    left: b.dataset.gal * (rail.firstElementChild.offsetWidth + 18), behavior: reduce ? 'instant' : 'smooth',
  })));

  // Interactive demo: load its script when it nears the screen
  const tryBox = document.querySelector('[data-tivdemo]');
  if (tryBox) {
    const go = () => {
      const sc = document.createElement('script');
      sc.src = '/try/demo.js?v=5';
      sc.onload = () => window.TivDemo && window.TivDemo.start(tryBox);
      document.body.appendChild(sc);
    };
    const tio = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { tio.disconnect(); go(); } }, { rootMargin: '600px 0px' });
    tio.observe(tryBox);
  }

  // Film
  const dlg = document.getElementById('film');
  const fv = dlg.querySelector('video');
  document.querySelectorAll('[data-film]').forEach(b => b.addEventListener('click', () => {
    if (!fv.src) fv.src = 'media/film.mp4';
    dlg.showModal(); fv.play().catch(() => {});
    if (typeof gtag === 'function') gtag('event', 'play_film');
  }));
  const closeFilm = () => { fv.pause(); dlg.close(); };
  dlg.querySelector('.film-close').addEventListener('click', closeFilm);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeFilm(); });
  dlg.addEventListener('close', () => fv.pause());
})();
