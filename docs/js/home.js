/* tivepg.com homepage: phone menu, device switch, hero video, scroll reveal, Try it demo loader, film dialog. */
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

  // Scroll reveal fallback (browsers without scroll-driven animations)
  if (!CSS.supports('animation-timeline: view()')) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach(el => { el.classList.add('js'); io.observe(el); });
  }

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
