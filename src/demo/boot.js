
(() => {
  const DCLogic = window.TivDemo.DCLogic;
  const MARKUP = __MARKUP__;
  const CSS = __CSS__;
__LOGIC__
  window.TivDemo.start = (host) => {
    if (host.__started) return; host.__started = true;
    const st = document.createElement('style'); st.textContent = CSS + '\n.td-stage{width:1280px;height:880px;transform-origin:0 0;position:absolute;left:0;top:0}';
    document.head.appendChild(st);
    const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=JetBrains+Mono:wght@500;700&display=swap';
    document.head.appendChild(f);
    const stage = document.createElement('div'); stage.className = 'td-stage';
    host.style.position = 'relative';
    host.appendChild(stage);
    const fit = () => { const s = host.clientWidth / 1280; stage.style.transform = 'scale(' + s + ')'; host.style.height = Math.round(880 * s) + 'px'; };
    fit(); new ResizeObserver(fit).observe(host);
    const ga = (n, p) => { if (typeof gtag === 'function') gtag('event', n, p || {}); };
    let started = false;
    stage.addEventListener('pointerdown', () => { if (!started) { started = true; ga('demo_start'); } }, { capture: true });
    stage.addEventListener('keydown', () => { if (!started) { started = true; ga('demo_start'); } }, { capture: true });
    window.TivDemo.mount(stage, MARKUP, Component, (a, b) => {
      if (a.mode !== b.mode) ga('demo_tab', { tab: b.mode });
      if (a.screen !== b.screen && b.mode === 'sports') ga('demo_step', { step: b.screen });
      if (!a.panel && b.panel) ga('demo_programme_page');
      if (!a.drawer && b.drawer) ga('demo_channels');
      if (!a.goal && b.goal) ga('demo_goal');
      if (!a.replay && b.replay) ga('demo_replay');
    });
  };
})();
