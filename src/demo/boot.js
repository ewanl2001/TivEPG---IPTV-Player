
(() => {
  const DCLogic = window.TivDemo.DCLogic;
  const MARKUP = __MARKUP__;
  const CSS = __CSS__;
__LOGIC__
  const PAGE_CSS = `
.td-stage{width:1280px;height:880px;transform-origin:0 0;position:absolute;left:0;top:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.td-stage button{-webkit-tap-highlight-color:transparent}
.td-tap{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:rgba(6,8,11,.35);border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.td-tap span{display:inline-flex;align-items:center;gap:10px;background:#F4F7F9;color:#06080B;font:600 16px Inter,system-ui,sans-serif;padding:14px 22px;border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.td-full{position:fixed;inset:0;z-index:1000;background:#06080B;overflow:hidden;touch-action:manipulation;overscroll-behavior:contain}
.td-bar{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 8px) calc(env(safe-area-inset-right) + 12px) 8px calc(env(safe-area-inset-left) + 12px);z-index:2}
.td-bar button,.td-bar a{height:40px;box-sizing:border-box;min-width:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#F4F7F9;font:600 15px Inter,system-ui,sans-serif;display:inline-flex;align-items:center;gap:6px;cursor:pointer;-webkit-tap-highlight-color:transparent}
.td-bar button[disabled]{opacity:.3}
.td-bar .td-title{flex:1;text-align:center;color:#A9B4BD;font:500 13px Inter,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.td-bar .td-get{background:#F4F7F9;color:#06080B;border:0;text-decoration:none;white-space:nowrap}
.td-turn{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 18px);text-align:center;color:#A9B4BD;font:500 14px Inter,system-ui,sans-serif;padding:0 24px}
@media (orientation:landscape){.td-turn{display:none}.td-bar{right:auto;bottom:0;width:120px;flex-direction:column;justify-content:center;gap:12px;padding:8px 8px 8px calc(env(safe-area-inset-left) + 8px)}.td-bar .td-title{display:none}.td-bar button,.td-bar a{width:100%;justify-content:center;padding:0 6px;font-size:13px;white-space:nowrap}}`;

  window.TivDemo.start = (host) => {
    if (host.__started) return; host.__started = true;
    const touch = matchMedia('(pointer: coarse)').matches;
    window.TivDemoTouch = touch;
    const st = document.createElement('style'); st.textContent = CSS + PAGE_CSS;
    document.head.appendChild(st);
    const f = document.createElement('link'); f.rel = 'stylesheet'; f.href = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&family=JetBrains+Mono:wght@500;700&display=swap';
    document.head.appendChild(f);
    const stage = document.createElement('div'); stage.className = 'td-stage';
    host.style.position = 'relative';
    host.appendChild(stage);
    const ga = (n, p) => { if (typeof gtag === 'function') gtag('event', n, p || {}); };

    // Full screen (phones): only the TV picture, as big as the screen allows, with a Back / Close bar.
    let full = null;
    const screenBox = () => {
      const el = stage.querySelector('[data-td-screen]');
      let x = 0, y = 0, n = el;
      while (n && n !== stage) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
      return { x, y };
    };
    const fit = () => {
      if (full) {
        const barEl = full.querySelector('.td-bar');
        const side = window.innerWidth > window.innerHeight;
        const left = side ? barEl.offsetWidth : 0, top = side ? 0 : barEl.offsetHeight;
        const W = window.innerWidth - left - (side ? 8 : 0), H = window.innerHeight - top - 8;
        const s = Math.min(W / 1180, H / 664);
        const b = screenBox();
        const tx = left + (W - 1180 * s) / 2 - b.x * s, ty = top + Math.max(side ? 4 : 0, (H - 664 * s) / 2) - b.y * s;
        stage.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
        return;
      }
      const s = host.clientWidth / 1280; stage.style.transform = 'scale(' + s + ')'; host.style.height = Math.round(880 * s) + 'px';
    };
    let comp = null;
    const syncBar = () => { if (full && comp) full.querySelector('[data-back]').disabled = !comp.canBack(); };
    const open = () => {
      full = document.createElement('div'); full.className = 'td-full';
      full.setAttribute('role', 'dialog'); full.setAttribute('aria-label', 'TivEPG demo');
      full.innerHTML = '<div class="td-bar"><button type="button" data-back aria-label="Back"><span style="font-size:20px;line-height:1">‹</span> Back</button><span class="td-title">TivEPG on Apple TV · demo</span><a class="td-get" href="https://apps.apple.com/gb/app/tivepg-iptv-player-sports-hub/id6755161632">Get the app</a><button type="button" data-close aria-label="Close demo">✕</button></div><p class="td-turn">Turn your phone sideways for a bigger picture.</p>';
      full.appendChild(stage);
      document.body.appendChild(full);
      document.documentElement.style.overflow = 'hidden';
      full.querySelector('[data-back]').addEventListener('click', () => comp && comp.goBack());
      full.querySelector('[data-close]').addEventListener('click', close);
      full.querySelector('.td-get').addEventListener('click', () => ga('demo_app_store', { from: 'demo_bar' }));
      fit(); syncBar();
      ga('demo_fullscreen');
    };
    const close = () => {
      if (!full) return;
      host.insertBefore(stage, host.firstChild);
      full.remove(); full = null;
      document.documentElement.style.overflow = '';
      fit();
    };
    if (touch && host.clientWidth < 900) {
      const tap = document.createElement('button'); tap.type = 'button'; tap.className = 'td-tap';
      tap.setAttribute('aria-label', 'Try the demo full screen');
      tap.innerHTML = '<span><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4l13 8-13 8z"/></svg>Tap to try it</span>';
      tap.addEventListener('click', open);
      host.appendChild(tap);
    }
    fit();
    new ResizeObserver(() => { if (!full) fit(); }).observe(host);
    window.addEventListener('resize', () => { if (full) fit(); });
    window.addEventListener('orientationchange', () => setTimeout(fit, 250));

    let started = false;
    stage.addEventListener('pointerdown', () => { if (!started) { started = true; ga('demo_start'); } }, { capture: true });
    stage.addEventListener('keydown', () => { if (!started) { started = true; ga('demo_start'); } }, { capture: true });
    comp = window.TivDemo.mount(stage, MARKUP, Component, (a, b) => {
      syncBar();
      if (a.mode !== b.mode) ga('demo_tab', { tab: b.mode });
      if (a.screen !== b.screen && b.mode === 'sports') ga('demo_step', { step: b.screen });
      if (!a.panel && b.panel) ga('demo_programme_page');
      if (!a.drawer && b.drawer) ga('demo_channels');
      if (!a.goal && b.goal) ga('demo_goal');
      if (!a.replay && b.replay) ga('demo_replay');
    });
  };
})();
