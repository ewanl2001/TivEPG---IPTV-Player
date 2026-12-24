/* tivepg.com homepage: phone menu, screens that slide in, device picker, SportsHub Live views, feature gallery, Try it demo loader, film dialog. */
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

  // The big screens slide in once, the first time you reach them
  if (!reduce) {
    const show = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); show.unobserve(e.target); }
    }), { rootMargin: '0px 0px -22% 0px' });
    document.querySelectorAll('.stagey:not(.hero) > .screen').forEach(s => { s.classList.add('slide-in'); show.observe(s); });
  }

  // Device picker: every screen on the page follows it (phones start on iPhone, set in the <head>)
  const picks = [...document.querySelectorAll('[data-pick]')];
  picks.forEach(p => p.setAttribute('aria-pressed', p.dataset.pick === (root.dataset.device || 'tv')));
  picks.forEach(b => b.addEventListener('click', () => {
    root.dataset.device = b.dataset.pick;
    root.classList.add('switched');
    picks.forEach(p => p.setAttribute('aria-pressed', p === b));
  }));

  // SportsHub Live views: native swipe, tabs follow along
  document.querySelectorAll('.views').forEach(box => {
    const track = box.querySelector('.view-track');
    const views = [...track.children];
    const tabs = [...box.querySelectorAll('.view-tabs button')];
    const leftOf = v => v.offsetLeft - (track.clientWidth - v.offsetWidth) / 2;
    tabs.forEach((t, i) => t.addEventListener('click', () => track.scrollTo({ left: leftOf(views[i]), behavior: reduce ? 'instant' : 'smooth' })));
    track.addEventListener('scroll', () => {
      const near = views.map(v => Math.abs(leftOf(v) - track.scrollLeft));
      const at = near.indexOf(Math.min(...near));
      tabs.forEach((t, i) => i === at ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
    }, { passive: true });
  });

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
    left: b.dataset.gal * (rail.firstElementChild.offsetWidth + 20), behavior: reduce ? 'instant' : 'smooth',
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
    if (!fv.src) fv.src = 'media/film.mp4?v=2';
    dlg.showModal(); fv.play().catch(() => {});
    if (typeof gtag === 'function') gtag('event', 'play_film');
  }));
  const closeFilm = () => { fv.pause(); dlg.close(); };
  dlg.querySelector('.film-close').addEventListener('click', closeFilm);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeFilm(); });
  dlg.addEventListener('close', () => fv.pause());
})();
