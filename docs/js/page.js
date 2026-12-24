/* Every page except the homepage: header, phone menu, and on the Sports Hub page the chapter strip and image viewer. */
(() => {
  const root = document.documentElement;
  const bar = document.querySelector('[data-nav]');
  const onScroll = () => bar.classList.toggle('at-top', scrollY < 24);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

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

  // Chapter strip: highlight the chapter in view
  const strip = document.querySelector('.chapters ul');
  if (strip) {
    const links = [...strip.querySelectorAll('a')];
    const chapters = links.map(a => document.querySelector(a.getAttribute('href')));
    let current;
    const spy = () => {
      let i = -1;
      chapters.forEach((c, n) => { if (c.getBoundingClientRect().top <= innerHeight * 0.4) i = n; });
      if (i === current) return;
      current = i;
      links.forEach((a, n) => a.classList.toggle('active', n === i));
      if (i >= 0) strip.scrollTo({ left: links[i].offsetLeft - (strip.clientWidth - links[i].offsetWidth) / 2, behavior: 'smooth' });
    };
    addEventListener('scroll', spy, { passive: true });
    spy();
  }

  // Tap a screenshot to see it full size
  const box = document.querySelector('.lightbox');
  if (box) {
    const close = () => { box.classList.remove('open'); root.style.overflow = ''; };
    document.querySelectorAll('.media figure').forEach(f => f.addEventListener('click', () => {
      const from = f.querySelector('img'), img = new Image();
      img.src = from.currentSrc || from.src; img.alt = from.alt;
      box.querySelector('.lightbox-body').replaceChildren(img);
      box.classList.add('open'); root.style.overflow = 'hidden';
    }));
    box.addEventListener('click', e => { if (e.target.tagName !== 'IMG') close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  }
})();
