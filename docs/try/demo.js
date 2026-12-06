/* TivEPG interactive demo: a tiny template renderer for the demo component (sc-for / sc-if / {{bindings}}). */
(() => {
  const strip = (v) => String(v || '').trim().replace(/^\{\{\s*|\s*\}\}$/g, '');
  const get = (scope, path) => {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    let v = scope;
    for (const k of path.split('.')) { if (v == null) return undefined; v = v[k]; }
    return v;
  };
  const interp = (str, scope) => str.indexOf('{{') < 0 ? str : str.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, p) => { const v = get(scope, p); return v == null || v === false ? '' : String(v); });

  function build(node, scope, out) {
    for (const n of node.childNodes) {
      if (n.nodeType === 3) { out.push({ text: interp(n.nodeValue, scope) }); continue; }
      if (n.nodeType !== 1) continue;
      const tag = n.localName;
      if (tag === 'sc-for') {
        const list = get(scope, strip(n.getAttribute('list'))) || [];
        const as = n.getAttribute('as');
        list.forEach((item) => { const s = Object.create(scope); s[as] = item; build(n, s, out); });
        continue;
      }
      if (tag === 'sc-if') { if (get(scope, strip(n.getAttribute('value')))) build(n, scope, out); continue; }
      const v = { tag, ns: n.namespaceURI, attrs: {}, on: {}, ref: null, kids: [] };
      for (const a of n.attributes) {
        if (a.name.startsWith('hint-')) continue;
        const val = a.value;
        if (a.name === 'ref') { v.ref = get(scope, strip(val)); continue; }
        if (a.name.startsWith('on') && /^\s*\{\{[^}]*\}\}\s*$/.test(val)) { const f = get(scope, strip(val)); if (typeof f === 'function') v.on[a.name.slice(2)] = f; continue; }
        v.attrs[a.name] = interp(val, scope);
      }
      build(n, scope, v.kids);
      out.push(v);
    }
  }

  function patch(parent, vkids, refs) {
    const existing = Array.from(parent.childNodes);
    vkids.forEach((v, i) => {
      let el = existing[i];
      if (v.text !== undefined) {
        if (el && el.nodeType === 3) { if (el.nodeValue !== v.text) el.nodeValue = v.text; }
        else { const t = document.createTextNode(v.text); el ? parent.replaceChild(t, el) : parent.appendChild(t); }
        return;
      }
      if (!el || el.nodeType !== 1 || el.localName !== v.tag || el.namespaceURI !== v.ns) {
        const ne = document.createElementNS(v.ns, v.tag);
        if (v.tag === 'video') { ne.muted = true; ne.defaultMuted = true; ne.playsInline = true; }
        el ? parent.replaceChild(ne, el) : parent.appendChild(ne);
        el = ne;
      }
      for (const k in v.attrs) if (el.getAttribute(k) !== v.attrs[k]) el.setAttribute(k, v.attrs[k]);
      for (const a of Array.from(el.attributes)) if (!(a.name in v.attrs)) el.removeAttribute(a.name);
      el.__h = v.on; el.__l = el.__l || {};
      for (const ev in v.on) if (!el.__l[ev]) { el.__l[ev] = (e) => el.__h[ev] && el.__h[ev](e); el.addEventListener(ev, el.__l[ev]); }
      patch(el, v.kids, refs);
      if (v.ref) refs.push([v.ref, el]);
    });
    while (parent.childNodes.length > vkids.length) parent.removeChild(parent.lastChild);
  }

  class DCLogic {
    constructor(p) { this.props = p || {}; this.state = {}; }
    setState(o) {
      const prev = this.state;
      this.state = Object.assign({}, prev, typeof o === 'function' ? o(prev) : o);
      if (this.__schedule) this.__schedule(prev);
    }
  }

  function mount(root, markup, Component, onChange) {
    const tpl = document.createElement('template');
    tpl.innerHTML = markup;
    const comp = new Component({});
    let pending = null;
    const render = () => {
      const out = [], refs = [];
      build(tpl.content, comp.renderVals(), out);
      patch(root, out, refs);
      refs.forEach(([f, el]) => { try { f(el); } catch (e) {} });
    };
    comp.__schedule = (prev) => {
      if (pending) return;
      pending = prev;
      queueMicrotask(() => {
        const ps = pending; pending = null;
        render();
        if (comp.componentDidUpdate) comp.componentDidUpdate(comp.props, ps);
        if (onChange) onChange(ps, comp.state);
      });
    };
    render();
    return comp;
  }

  window.TivDemo = { DCLogic, mount };
})();

(() => {
  const DCLogic = window.TivDemo.DCLogic;
  const MARKUP = "\n\n\n<div ref=\"{{wrapRef}}\" tabIndex=\"0\" aria-label=\"Interactive TivEPG demo\" onKeyDown=\"{{onKey}}\" style=\"outline: none; width: 1280px; height: 880px; box-sizing: border-box; padding: 28px 40px 0; background: radial-gradient(60% 50% at 50% 35%, rgba(79,209,224,.14), rgba(6,8,11,0) 70%), #06080B; font-family: Inter, system-ui, sans-serif; color: #E9EEF2; display: flex; flex-direction: column; align-items: center\">\n\n  <!-- app tabs + steps -->\n  <div style=\"position: relative; width: 1200px; height: 34px; display: flex; align-items: center; justify-content: center; margin: 0 0 16px\">\n  <sc-if value=\"{{canBack}}\" hint-placeholder-val=\"{{false}}\">\n    <button class=\"td-btn\" onClick=\"{{goBack}}\" aria-label=\"Back\" style=\"position: absolute; left: 0; top: 0; height: 34px; padding: 0 16px 0 12px; border-radius: 999px; border: 1px solid rgba(255,255,255,.18); background: rgba(255,255,255,.08); color: #F4F7F9; font: 600 14px Inter, sans-serif; display: flex; align-items: center; gap: 6px\"><span style=\"font-size: 18px; line-height: 1\">\u2039</span> Back</button>\n  </sc-if>\n  <ol aria-label=\"Demo steps\" style=\"list-style: none; margin: 0; padding: 0; display: flex; gap: 8px; font-size: 13px\">\n    <sc-for list=\"{{steps}}\" as=\"s\" hint-placeholder-count=\"4\">\n      <li style=\"{{s.style}}\"><span style=\"font-family: 'JetBrains Mono', monospace; opacity: .7\">{{s.n}}</span> {{s.label}}</li>\n    </sc-for>\n  </ol>\n  </div>\n\n  <!-- TV -->\n  <div style=\"width: 1200px; border-radius: 22px; padding: 10px; background: linear-gradient(#1A2128, #0C1014); border: 1px solid rgba(255,255,255,.09); box-shadow: 0 50px 100px -30px rgba(0,0,0,.9); box-sizing: border-box\">\n    <div data-td-screen=\"\" style=\"position: relative; width: 1180px; height: 664px; border-radius: 13px; overflow: hidden; background: #131E23\">\n\n      <!-- ===== 1. HUB ===== -->\n      <sc-if value=\"{{isHub}}\" hint-placeholder-val=\"{{false}}\">\n        <div style=\"position: absolute; inset: 0; display: flex\">\n          <nav aria-label=\"App menu\" style=\"width: 72px; flex: none; background: #0D1418; display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: 0 12px; box-sizing: border-box\">\n            <sc-for list=\"{{hubRailTabs}}\" as=\"t\" hint-placeholder-count=\"6\">\n              <button class=\"td-btn\" onClick=\"{{t.go}}\" aria-label=\"{{t.label}}\" style=\"{{t.style}}\"><span style=\"{{t.iconStyle}}\"></span></button>\n            </sc-for>\n          </nav>\n          <div style=\"flex: 1; display: flex; flex-direction: column; min-width: 0\">\n            <div style=\"height: 40px; display: flex; align-items: center; gap: 22px; padding: 0 20px; background: #0F171B; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden\">\n              <span style=\"font-family: 'Barlow Condensed', sans-serif; font-size: 15px; letter-spacing: .12em; color: #3FD08A\">\u25cf DEMO LEAGUE</span>\n              <span>Riverside <b style=\"background: #2A1A1C; color: #FF6B6B; padding: 2px 8px; border-radius: 5px; font-family: 'JetBrains Mono', monospace\">{{score}}</b> Hillport</span>\n              <span style=\"color: #8FA3AD\">Kingsmere v Northbank \u00b7 15:00</span>\n              <span style=\"color: #8FA3AD\">Oakvale v Eastfield \u00b7 17:30</span>\n            </div>\n            <div style=\"display: flex; align-items: center; gap: 16px; padding: 22px 34px 14px\">\n              <img src=\"/media/demo/league.png\" alt=\"\" style=\"width: 54px; height: 54px; border-radius: 50%; background: #E9EEF2; object-fit: contain; padding: 6px; box-sizing: border-box\">\n              <div>\n                <div style=\"font-family: 'Barlow Condensed', sans-serif; font-size: 15px; letter-spacing: .16em; color: #4FC3D9; font-weight: 700\">FOOTBALL \u00b7 1 LIVE</div>\n                <div style=\"font-family: 'Barlow Condensed', sans-serif; font-size: 34px; font-weight: 800; letter-spacing: .01em; line-height: 1\">DEMO LEAGUE</div>\n              </div>\n              <div style=\"margin-left: auto; text-align: right\">\n                <div style=\"font-family: 'Barlow Condensed', sans-serif; font-size: 36px; font-weight: 800; line-height: 1\">{{clockShort}}</div>\n                <div style=\"font-family: 'Barlow Condensed', sans-serif; font-size: 13px; letter-spacing: .14em; color: #8FA3AD\">SAT 13 DEC</div>\n              </div>\n            </div>\n            <div style=\"padding: 0 34px; display: flex; gap: 40px; border-bottom: 1px solid rgba(255,255,255,.06); font-family: 'Barlow Condensed', sans-serif; font-weight: 700; letter-spacing: .16em; font-size: 15px\">\n              <span style=\"padding: 10px 0; border-bottom: 3px solid #4FC3D9\">FIXTURES</span><span style=\"padding: 10px 0; color: #6F8590\">RESULTS</span><span style=\"padding: 10px 0; color: #6F8590\">TABLE</span>\n            </div>\n            <div style=\"padding: 18px 34px 0; display: flex; flex-direction: column; gap: 14px\">\n              <sc-for list=\"{{fixtures}}\" as=\"f\" hint-placeholder-count=\"3\">\n                <button class=\"td-btn\" onClick=\"{{f.go}}\" onFocus=\"{{f.focus}}\" style=\"{{f.style}}\">\n                  <span style=\"position: absolute; left: 50%; top: -1px; transform: translateX(-50%); background: #11171B; border: 1px solid rgba(255,255,255,.1); border-top: 0; border-radius: 0 0 8px 8px; padding: 3px 12px; font: 800 11px 'Barlow Condensed', sans-serif; letter-spacing: .18em; color: #C9D4DA\">DEMO LEAGUE</span>\n                  <span style=\"flex: 1; text-align: right; font-size: 25px; font-weight: 700\">{{f.home}}</span>\n                  <img src=\"{{f.homeCrest}}\" alt=\"\" style=\"width: 50px; height: 50px; object-fit: contain\">\n                  <span style=\"width: 150px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 2px; padding-top: 14px\">\n                    <span style=\"{{f.badgeStyle}}\">{{f.badge}}</span>\n                    <span style=\"{{f.midStyle}}\">{{f.mid}}</span>\n                  </span>\n                  <img src=\"{{f.awayCrest}}\" alt=\"\" style=\"width: 50px; height: 50px; object-fit: contain\">\n                  <span style=\"flex: 1; font-size: 25px; font-weight: 700\">{{f.away}}</span>\n                  <span style=\"width: 70px; align-self: stretch; margin-right: -28px; border-radius: 0 15px 15px 0; background: rgba(0,0,0,.18); display: flex; align-items: center; justify-content: center\"><img src=\"/media/demo/league.png\" alt=\"\" style=\"width: 34px; height: 34px; object-fit: contain\"></span>\n                </button>\n              </sc-for>\n            </div>\n          </div>\n        </div>\n      </sc-if>\n\n      <!-- ===== 2. FIXTURE DETAIL: TVFixtureLayout values x0.6146 (1920pt -> 1180px) ===== -->\n      <sc-if value=\"{{isMatch}}\" hint-placeholder-val=\"{{false}}\">\n        <div style=\"position: absolute; inset: 0; background: linear-gradient(#131922, #0E1219 55%, #080B11); font-family: -apple-system, 'SF Pro Rounded', Inter, sans-serif; color: #ECEAE7\">\n          <div style=\"position: absolute; left: 10px; top: 12px; width: 577px; height: 325px; border-radius: 10px; overflow: hidden; background: #000; box-shadow: 0 6px 12px rgba(0,0,0,.4)\">\n            <video src=\"/media/demo/match.mp4\" poster=\"/media/demo/match-poster.jpg\" autoplay=\"\" muted=\"\" playsinline=\"\" onLoadedMetadata=\"{{onPreviewMeta}}\" onTimeUpdate=\"{{onPreviewTime}}\" aria-label=\"Sports 1 preview\" style=\"width: 577px; height: 325px; display: block; object-fit: cover\"></video>\n          </div>\n          <div style=\"position: absolute; left: 10px; top: 347px; width: 577px; height: 305px; border-radius: 10px; background: rgba(0,0,0,.3); padding: 10px; box-sizing: border-box\">\n            <div style=\"display: flex; align-items: center; gap: 6px; padding: 5px 5px 0; font-size: 18px; font-weight: 900; letter-spacing: .01em; color: #ECEAE7\">\n              <svg aria-hidden=\"true\" width=\"16\" height=\"16\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#FFD60A\" stroke-width=\"2.4\" stroke-linecap=\"round\"><path d=\"M12 13v8M8.5 9.5a5 5 0 0 1 7 0M5.5 6.5a9 9 0 0 1 13 0\"/><circle cx=\"12\" cy=\"12\" r=\"1.4\" fill=\"#FFD60A\"/></svg>LIVE CHANNELS\n            </div>\n            <div style=\"margin-top: 7px; display: flex; flex-direction: column; gap: 7px\">\n              <sc-for list=\"{{channels}}\" as=\"c\" hint-placeholder-count=\"1\">\n                <button class=\"td-btn\" onClick=\"{{c.go}}\" onFocus=\"{{c.focus}}\" style=\"{{c.style}}\">\n                  <span style=\"{{c.railStyle}}\"></span>\n                  <span style=\"width: 57px; height: 37px; border-radius: 7px; background: rgba(0,0,0,.3); display: flex; align-items: center; justify-content: center; flex: none\"><img src=\"{{c.logo}}\" alt=\"\" style=\"width: 46px; height: 30px; object-fit: contain\"></span>\n                  <span style=\"flex: 1; display: flex; flex-direction: column; gap: 3px; min-width: 0\">\n                    <span style=\"font-size: 14px; font-weight: 700\">{{c.name}}</span>\n                    <span style=\"display: flex; align-items: center; gap: 4px; font-size: 8px; font-weight: 800; letter-spacing: .5px\"><span style=\"width: 5px; height: 5px; border-radius: 50%; background: #E6B84A\"></span><span style=\"color: #E6B84A\">OFFICIAL</span><span style=\"{{c.subStyle}}\">{{c.sub}}</span><span style=\"{{c.chipStyle}}\"><b>1080p</b><span style=\"opacity: .35; margin: 0 3px\">|</span><span style=\"font-weight: 600; opacity: .7\">50fps</span></span></span>\n                  </span>\n                  <span style=\"{{c.watchStyle}}\"><span style=\"width: 4px; height: 4px; border-radius: 50%; background: #fff\"></span>WATCHING</span>\n                  <span aria-hidden=\"true\" style=\"{{c.chevStyle}}\"><svg width=\"10\" height=\"10\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.5\" stroke-linecap=\"round\"><path d=\"M6 9l6 6 6-6\"/></svg></span>\n                </button>\n              </sc-for>\n            </div>\n          </div>\n\n          <!-- FixtureHeroBand, 108pt -->\n          <div style=\"position: absolute; left: 594px; top: 12px; width: 576px; height: 66px; border-radius: 10px 10px 0 0; overflow: hidden; background: linear-gradient(102deg, rgba(31,111,235,.42) 0%, rgba(31,111,235,.06) 38%, rgba(215,58,73,.06) 62%, rgba(215,58,73,.42) 100%); padding: 7px 13px; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; gap: 5px\">\n            <div style=\"font-size: 8px; font-weight: 800; letter-spacing: 1.5px; color: #B8BDC7\">MATCHDAY 14 \u00b7 DEMO LEAGUE</div>\n            <div style=\"width: 100%; display: flex; align-items: center; gap: 9px\">\n              <div style=\"flex: 1; display: flex; align-items: center; gap: 7px\"><img src=\"/media/demo/riverside.png\" alt=\"\" style=\"width: 33px; height: 33px; object-fit: contain\"><span style=\"font-size: 15px; font-weight: 900\">Riverside</span></div>\n              <div style=\"display: flex; flex-direction: column; align-items: center; gap: 3px\">\n                <div style=\"display: flex; align-items: center; gap: 5px; font-weight: 900; font-size: 25px; line-height: 1\"><span>{{homeGoals}}</span><span style=\"font-size: 16px; color: #8B909C\">\u2013</span><span>0</span></div>\n                <div style=\"background: #CC3838; color: #ECEAE7; border-radius: 999px; padding: 2px 7px; font-size: 9px; font-weight: 800; line-height: 1\">{{clockMin}}</div>\n              </div>\n              <div style=\"flex: 1; display: flex; align-items: center; justify-content: flex-end; gap: 7px\"><span style=\"font-size: 15px; font-weight: 900\">Hillport</span><img src=\"/media/demo/hillport.png\" alt=\"\" style=\"width: 33px; height: 33px; object-fit: contain\"></div>\n            </div>\n          </div>\n          <!-- TVFixtureContentHub tab bar -->\n          <div style=\"position: absolute; left: 594px; top: 78px; width: 576px; padding: 5px 5px 0; box-sizing: border-box; background: rgba(255,255,255,.05); border-bottom: 1px solid rgba(255,255,255,.10); display: flex; align-items: center; font-size: 8.6px; font-weight: 800; letter-spacing: .8px; color: #8B909C\">\n            <span style=\"padding: 6px; display: flex; align-items: center; gap: 3px\"><svg aria-hidden=\"true\" width=\"7\" height=\"7\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4\"><path d=\"M15 5l-7 7 7 7\"/></svg>CHANNELS</span>\n            <span style=\"flex: 1; display: flex; justify-content: center; gap: 5px\">\n              <span style=\"padding: 6px\">SUMMARY</span><span style=\"padding: 6px\">LIVE</span><span style=\"padding: 6px; color: #ECEAE7; position: relative\">LINEUPS<span style=\"position: absolute; left: 50%; bottom: 0; width: 37px; margin-left: -18.5px; height: 1px; background: #ECEAE7\"></span></span><span style=\"padding: 6px\">TABLE</span><span style=\"padding: 6px\">H2H &amp; FORM</span><span style=\"padding: 6px\">SCORES</span>\n            </span>\n          </div>\n          <!-- SummaryPanel / TEAM SHEET -->\n          <div style=\"position: absolute; left: 594px; top: 117px; width: 576px; height: 535px; border-radius: 11px; background: rgba(0,0,0,.28); padding: 10px 12px; box-sizing: border-box; display: flex; flex-direction: column\">\n            <div style=\"display: flex; align-items: center; gap: 5px; font-size: 9px; font-weight: 800; letter-spacing: 1.35px; color: #8B909C\"><span style=\"width: 2px; height: 11px; border-radius: 1px; background: #6E86A8\"></span>TEAM SHEET<span style=\"margin-left: auto; font-size: 8.5px; letter-spacing: .7px; color: #666B77\">LIVE</span></div>\n            <div style=\"position: relative; margin-top: 8px; flex: 1; border-radius: 9px; overflow: hidden; border: 1px solid rgba(255,255,255,.07); background: linear-gradient(rgb(14,32,22), rgb(9,22,15))\">\n              <div aria-hidden=\"true\" style=\"position: absolute; inset: 3%; border: 1.2px solid rgba(255,255,255,.13)\"></div>\n              <div aria-hidden=\"true\" style=\"position: absolute; left: 3%; right: 3%; top: 50%; border-top: 1.2px solid rgba(255,255,255,.13)\"></div>\n              <div aria-hidden=\"true\" style=\"position: absolute; left: 50%; top: 50%; width: 76px; height: 76px; margin: -38px 0 0 -38px; border: 1.2px solid rgba(255,255,255,.13); border-radius: 50%\"></div>\n              <div aria-hidden=\"true\" style=\"position: absolute; left: 26%; right: 26%; top: 3%; height: 13%; border: 1.2px solid rgba(255,255,255,.13); border-top: 0\"></div>\n              <div aria-hidden=\"true\" style=\"position: absolute; left: 26%; right: 26%; bottom: 3%; height: 13%; border: 1.2px solid rgba(255,255,255,.13); border-bottom: 0\"></div>\n              <div style=\"position: absolute; left: 9px; top: 9px; display: flex; align-items: center; gap: 5px; background: rgba(0,0,0,.45); border-radius: 999px; padding: 3.7px 7px; box-shadow: 0 1px 3px rgba(0,0,0,.5)\"><span style=\"width: 2.5px; height: 10.5px; border-radius: 1px; background: #D73A49\"></span><img src=\"/media/demo/hillport.png\" alt=\"\" style=\"width: 16px; height: 16px; object-fit: contain\"><span style=\"font-size: 9px; font-weight: 800; color: #B8BDC7\">Hillport</span><span style=\"font-size: 9px; font-weight: 900; color: #D73A49\">4-2-3-1</span></div>\n              <div style=\"position: absolute; right: 9px; bottom: 9px; display: flex; align-items: center; gap: 5px; background: rgba(0,0,0,.45); border-radius: 999px; padding: 3.7px 7px; box-shadow: 0 1px 3px rgba(0,0,0,.5)\"><span style=\"width: 2.5px; height: 10.5px; border-radius: 1px; background: #1F6FEB\"></span><img src=\"/media/demo/riverside.png\" alt=\"\" style=\"width: 16px; height: 16px; object-fit: contain\"><span style=\"font-size: 9px; font-weight: 800; color: #B8BDC7\">Riverside</span><span style=\"font-size: 9px; font-weight: 900; color: #4F8DF0\">4-2-3-1</span></div>\n              <sc-for list=\"{{pitch}}\" as=\"p\" hint-placeholder-count=\"22\">\n                <div style=\"{{p.pos}}\"><span style=\"{{p.dot}}\">{{p.num}}</span><span style=\"font-size: 11px; font-weight: 700; color: #ECEAE7; white-space: nowrap; text-shadow: 0 1px 3px rgba(0,0,0,.85)\">{{p.name}}</span></div>\n              </sc-for>\n            </div>\n            <div style=\"margin-top: 8px; display: flex; align-items: center; gap: 7px; font-size: 7.7px; font-weight: 800; letter-spacing: 1.3px; color: #8B909C\"><span style=\"flex: 1; height: 1px; background: rgba(102,107,119,.22)\"></span>SUBSTITUTES<span style=\"flex: 1; height: 1px; background: rgba(102,107,119,.22)\"></span></div>\n            <div style=\"margin-top: 7px; display: flex; justify-content: space-between; gap: 14px\">\n              <div style=\"display: flex; flex-wrap: wrap; gap: 4px; max-width: 260px\"><sc-for list=\"{{benchHome}}\" as=\"b\" hint-placeholder-count=\"6\"><span style=\"background: rgba(236,234,231,.06); border-radius: 999px; padding: 2px 7px; font-size: 8.5px; font-weight: 600; color: #B8BDC7\"><b style=\"color: #4F8DF0; margin-right: 4px\">{{b.n}}</b>{{b.name}}</span></sc-for></div>\n              <div style=\"display: flex; flex-wrap: wrap; gap: 4px; max-width: 260px; justify-content: flex-end\"><sc-for list=\"{{benchAway}}\" as=\"b\" hint-placeholder-count=\"6\"><span style=\"background: rgba(236,234,231,.06); border-radius: 999px; padding: 2px 7px; font-size: 8.5px; font-weight: 600; color: #B8BDC7\"><b style=\"color: #E0606C; margin-right: 4px\">{{b.n}}</b>{{b.name}}</span></sc-for></div>\n            </div>\n          </div>\n        </div>\n      </sc-if>\n\n      <!-- ===== 3/4. WATCH + REPLAY ===== -->\n      <sc-if value=\"{{isWatch}}\" hint-placeholder-val=\"{{false}}\">\n        <div style=\"position: absolute; inset: 0; display: flex; background: #0A1A2E\">\n          <div style=\"width: 812px; display: flex; flex-direction: column\">\n            <div style=\"position: relative; width: 812px; height: 457px; background: #000\">\n              <video ref=\"{{videoRef}}\" src=\"/media/demo/match.mp4\" poster=\"/media/demo/match-poster.jpg\" autoplay=\"\" muted=\"\" playsinline=\"\" onTimeUpdate=\"{{onTime}}\" onLoadedMetadata=\"{{onMeta}}\" onEnded=\"{{onEnded}}\" aria-label=\"Demo League: Riverside v Hillport on Sports 1\" style=\"width: 812px; height: 457px; display: block; object-fit: cover\"></video>\n              <sc-if value=\"{{isReplay}}\" hint-placeholder-val=\"{{false}}\">\n                <div class=\"td-td-pop\" style=\"position: absolute; right: 18px; bottom: 18px; display: flex; align-items: center; gap: 10px; background: #0B1B33; border: 1px solid #2D5BA8; border-radius: 8px; padding: 8px 14px; font-family: 'Barlow Condensed', sans-serif; font-weight: 800; letter-spacing: .12em; font-size: 18px\"><span style=\"color: #4F9BFF\">REPLAY</span><span style=\"color: #fff\">RIV 1\u20130 HIL</span><span style=\"color: #8FA3AD\">18\u2032</span></div>\n              </sc-if>\n              <sc-if value=\"{{showGoalToast}}\" hint-placeholder-val=\"{{false}}\">\n                <div class=\"td-td-pop\" style=\"position: absolute; left: 18px; top: 18px; display: flex; align-items: center; gap: 12px; background: rgba(8,12,15,.88); border: 1px solid rgba(255,255,255,.12); border-radius: 12px; padding: 10px 16px 10px 10px\">\n                  <img src=\"/media/demo/riverside.png\" alt=\"\" style=\"width: 38px; height: 38px; object-fit: contain\">\n                  <div><div style=\"font-family: 'Barlow Condensed', sans-serif; font-weight: 800; letter-spacing: .12em; color: #3FD08A; font-size: 15px\">GOAL \u00b7 18\u2032</div><div style=\"font-weight: 700\">Max Dawson \u00b7 Riverside 1\u20130</div></div>\n                </div>\n              </sc-if>\n            </div>\n            <div style=\"flex: 1; display: flex; background: #0D2140; border-top: 1px solid #1C3A66\">\n              <div style=\"width: 180px; display: flex; flex-direction: column; justify-content: center; padding-left: 18px; font-family: 'Barlow Condensed', sans-serif; font-weight: 800; font-size: 24px; letter-spacing: .04em\">SPORTSHUB<span style=\"display: inline-block; width: max-content; margin-top: 4px; background: #CC3838; padding: 0 8px; border-radius: 4px; font-size: 14px; letter-spacing: .14em\">LIVE</span></div>\n              <div style=\"flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 6px; font-family: 'Barlow Condensed', sans-serif; font-weight: 700; font-size: 19px; letter-spacing: .04em\">\n                <div style=\"display: flex; gap: 14px\"><span style=\"color: #E8C33A; width: 44px\">{{clockMin}}</span><span style=\"flex: 1\">RIVERSIDE {{score}} HILLPORT</span><span style=\"color: #3FD08A\">DEMO</span></div>\n                <div style=\"display: flex; gap: 14px; color: #9BB3CF\"><span style=\"width: 44px\">15:00</span><span style=\"flex: 1\">KINGSMERE V NORTHBANK</span><span>DEMO</span></div>\n                <div style=\"display: flex; gap: 14px; color: #9BB3CF\"><span style=\"width: 44px\">17:30</span><span style=\"flex: 1\">OAKVALE V EASTFIELD</span><span>DEMO</span></div>\n              </div>\n            </div>\n          </div>\n          <div style=\"flex: 1; background: #0E2340; border-left: 1px solid #1C3A66; padding: 18px 18px 0; font-family: 'Barlow Condensed', sans-serif; letter-spacing: .05em\">\n            <div style=\"display: flex; gap: 18px; font-weight: 800; font-size: 18px\"><span style=\"border-bottom: 3px solid #4F9BFF; padding-bottom: 6px\">LIVE TABLE</span><span style=\"color: #6F8BAA\">RESULTS</span></div>\n            <div style=\"margin-top: 14px; display: flex; font-weight: 700; font-size: 14px; color: #4FC3D9\"><span style=\"width: 34px\">POS</span><span style=\"flex: 1\">TEAM</span><span style=\"width: 44px; text-align: right\">GD</span><span style=\"width: 44px; text-align: right\">PTS</span></div>\n            <sc-for list=\"{{table}}\" as=\"r\" hint-placeholder-count=\"8\">\n              <div style=\"{{r.style}}\"><span style=\"width: 34px\">{{r.pos}}</span><span style=\"flex: 1\">{{r.name}}</span><span style=\"width: 44px; text-align: right\">{{r.gd}}</span><span style=\"width: 44px; text-align: right; color: #E8C33A\">{{r.pts}}</span></div>\n            </sc-for>\n            <div style=\"margin-top: 14px; display: flex; flex-direction: column; gap: 10px\">\n              <sc-for list=\"{{watchButtons}}\" as=\"b\" hint-placeholder-count=\"1\">\n                <button class=\"td-btn\" onClick=\"{{b.go}}\" onFocus=\"{{b.focus}}\" style=\"{{b.style}}\">{{b.label}}</button>\n              </sc-for>\n            </div>\n          </div>\n        </div>\n      </sc-if>\n\n      <!-- ===== 5. END ===== -->\n      <sc-if value=\"{{isEnd}}\" hint-placeholder-val=\"{{false}}\">\n        <div style=\"position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; background: radial-gradient(55% 55% at 50% 40%, rgba(79,209,224,.2), rgba(6,8,11,0) 70%), #080B0F\">\n          <p style=\"margin: 0; font-family: 'JetBrains Mono', monospace; font-size: 14px; letter-spacing: .12em; color: #4FD1E0\">THAT WAS THE DEMO LEAGUE</p>\n          <h2 style=\"margin: 18px 0 0; max-width: 820px; font-family: 'Inter', sans-serif; font-weight: 800; font-size: 64px; line-height: 1; letter-spacing: -.045em; color: #F4F7F9\">Now imagine it with your channels.</h2>\n          <p style=\"margin: 20px 0 0; max-width: 560px; font-size: 19px; color: #A9B4BD\">Add your Xtream Codes or M3U playlist and every fixture finds its channel, the same way.</p>\n          <div style=\"margin-top: 34px; display: flex; gap: 14px\">\n            <sc-for list=\"{{endButtons}}\" as=\"b\" hint-placeholder-count=\"2\">\n              <button class=\"td-btn\" onClick=\"{{b.go}}\" onFocus=\"{{b.focus}}\" style=\"{{b.style}}\">{{b.label}}</button>\n            </sc-for>\n          </div>\n        </div>\n      </sc-if>\n\n      <!-- ===== GUIDE: EPGViewTVOS / EPGCollectionViewLayout values x0.6146 (row 100pt, hour 600pt, channel column 400pt, header 72pt), Midnight theme ===== -->\n      <sc-if value=\"{{isGuide}}\" hint-placeholder-val=\"{{false}}\">\n        <div style=\"position: absolute; inset: 0; background: linear-gradient(#0D1426, #0B1020 40%, #080B14); font-family: -apple-system, Inter, sans-serif; color: #FFFFFF; overflow: hidden\">\n          <div style=\"position: absolute; left: 11px; top: 12px; width: 424px; height: 239px; border-radius: 7px; overflow: hidden; background: #000; box-shadow: 0 6px 18px rgba(0,0,0,.5)\">\n            <sc-if value=\"{{gPreviewVideo}}\" hint-placeholder-val=\"{{true}}\">\n              <video src=\"/media/demo/match.mp4\" poster=\"/media/demo/match-poster.jpg\" autoplay=\"\" muted=\"\" playsinline=\"\" onLoadedMetadata=\"{{onPreviewMeta}}\" onTimeUpdate=\"{{onPreviewTime}}\" aria-label=\"Sports 1 preview\" style=\"width: 424px; height: 239px; display: block; object-fit: cover\"></video>\n            </sc-if>\n            <sc-if value=\"{{gPreviewStill}}\" hint-placeholder-val=\"{{false}}\">\n              <img src=\"{{gStill}}\" alt=\"\" style=\"width: 424px; height: 239px; display: block; object-fit: cover\">\n            </sc-if>\n            <sc-if value=\"{{gPreviewNone}}\" hint-placeholder-val=\"{{false}}\">\n              <div style=\"width: 424px; height: 239px; display: flex; align-items: center; justify-content: center; background: #111827\"><img src=\"{{gLogo}}\" alt=\"\" style=\"width: 120px; height: 80px; object-fit: contain; opacity: .8\"></div>\n            </sc-if>\n          </div>\n          <div style=\"position: absolute; left: 452px; top: 14px; right: 22px; height: 236px; display: flex; flex-direction: column\">\n            <div style=\"display: flex; align-items: flex-start; gap: 12px\">\n              <div style=\"flex: 1; font-size: 22px; font-weight: 700; letter-spacing: -.01em\">{{gChannelName}}</div>\n              <div style=\"display: flex; gap: 5px; font-size: 8px; font-weight: 700\">\n                <span style=\"border: 1px solid rgba(255,255,255,.22); border-radius: 4px; padding: 2px 5px; color: #C9D2E0\">1080p</span>\n                <span style=\"border: 1px solid rgba(255,255,255,.22); border-radius: 4px; padding: 2px 5px; color: #C9D2E0\">50 FPS</span>\n                <span style=\"{{gLiveChipStyle}}\">{{gStatus}}</span>\n              </div>\n            </div>\n            <div style=\"margin-top: 6px; font-size: 14px; font-weight: 500; color: #E2E8F2\">{{gTitle}}</div>\n            <div style=\"margin-top: 5px; font-size: 10px; color: #8E9AB0\">{{gTime}}</div>\n            <div style=\"margin-top: 9px; font-size: 11px; line-height: 1.45; color: #AEB8C8; max-width: 640px\">{{gDesc}}</div>\n            <div style=\"margin-top: auto; display: flex; align-items: center; gap: 10px; padding-bottom: 8px\">\n              <div style=\"flex: 1; height: 2px; border-radius: 1px; background: rgba(255,255,255,.2)\"><div style=\"{{gProgressStyle}}\"></div></div>\n              <span style=\"font-size: 10px; color: #C9D2E0; min-width: 52px; text-align: right\">{{gRemaining}}</span>\n            </div>\n          </div>\n\n          <!-- LEFT: app rail + Channels drawer, in line with the grid (EPGViewTVOS tvOSLayout HStack x0.6146) -->\n          <div style=\"{{gSideStyle}}\">\n            <div style=\"{{gRailStyle}}\">\n              <div style=\"height: 44px; flex: none; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #0D1426, #141F33, #0D162A); border-bottom: 1px solid rgba(255,255,255,.10)\"><span style=\"width: 25px; height: 25px; background: #4DCCFF; -webkit-mask: url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22><path d=%22M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 15.5z M10 8.2v6.6l5.5-3.3z M8 20h8%22 fill=%22black%22 fill-rule=%22evenodd%22/></svg>') center / contain no-repeat; mask: url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22><path d=%22M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v9a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 15.5z M10 8.2v6.6l5.5-3.3z%22 fill=%22black%22 fill-rule=%22evenodd%22/></svg>') center / contain no-repeat\"></span></div>\n              <div style=\"{{gRailListStyle}}\">\n                <sc-for list=\"{{railTabs}}\" as=\"t\" hint-placeholder-count=\"6\">\n                  <button class=\"td-btn\" onClick=\"{{t.go}}\" aria-label=\"{{t.label}}\" style=\"{{t.style}}\"><span style=\"{{t.iconStyle}}\"></span><span style=\"{{t.textStyle}}\">{{t.label}}</span></button>\n                </sc-for>\n              </div>\n            </div>\n            <div style=\"{{gRailDivStyle}}\"></div>\n            <div style=\"{{gDrawerStyle}}\">\n              <div style=\"height: 44px; display: flex; align-items: center; padding: 0 15px; background: linear-gradient(135deg, #0D1426, #141F33, #0D162A); border-bottom: 1px solid rgba(255,255,255,.10); font-size: 17px; font-weight: 700; color: #fff; white-space: nowrap\">Categories</div>\n                <div style=\"position: absolute; top: 44px; left: 0; right: 0; bottom: 0; overflow: hidden\">\n                <div style=\"{{drawerListStyle}}\">\n                  <sc-for list=\"{{drawerRows}}\" as=\"d\" hint-placeholder-count=\"10\">\n                    <button class=\"td-btn\" onClick=\"{{d.go}}\" style=\"{{d.style}}\"><span style=\"{{d.iconStyle}}\">{{d.icon}}</span><span style=\"white-space: nowrap; overflow: hidden; text-overflow: ellipsis\">{{d.title}}</span><span style=\"{{d.pinStyle}}\">\ud83d\udccc</span><span style=\"{{d.chevStyle}}\">\u203a</span></button>\n                  </sc-for>\n                </div>\n              </div>\n            </div>\n            <div style=\"{{gDrawerDivStyle}}\"></div>\n          </div>\n\n          <!-- GRID: slides right as the drawer and rail open -->\n          <div style=\"{{gPaneStyle}}\">\n          <div style=\"position: absolute; left: 0; right: 0; top: 0; height: 44px; background: linear-gradient(rgba(13,20,38,.98), rgba(20,31,51,.99), rgba(13,22,42,.98)); border-bottom: 1px solid rgba(255,255,255,.10)\">\n            <button class=\"td-btn\" onClick=\"{{openDrawer}}\" aria-label=\"Channels: open categories\" style=\"{{gCornerStyle}}\">\n              <span style=\"width: 26px; height: 26px; border-radius: 7px; background: rgba(77,204,255,.16); color: #4DCCFF; display: flex; align-items: center; justify-content: center; flex: none\"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.4\" stroke-linecap=\"round\"><path d=\"M4 6h16M4 12h16M4 18h10\"/></svg></span>\n              <span style=\"display: flex; flex-direction: column; min-width: 0\"><span style=\"font-size: 12px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis\">{{gHeaderTitle}}</span><span style=\"font-size: 9px; font-weight: 700; color: #4DCCFF; margin-top: 2px; letter-spacing: .04em\">CHANNELS \u203a</span></span>\n            </button>\n            <div style=\"position: absolute; left: 252px; top: 5px; font-size: 7px; font-weight: 700; letter-spacing: .08em; color: #8E9AB0\">SAT 13 DEC</div>\n            <sc-for list=\"{{gTicks}}\" as=\"t\" hint-placeholder-count=\"6\">\n              <div style=\"{{t.style}}\"><span style=\"font-size: 12px; font-weight: 500; color: {{t.color}}\">{{t.label}}</span></div>\n            </sc-for>\n            <div style=\"position: absolute; left: 368px; top: 26px; background: #4DCCFF; color: #06223A; border-radius: 4px; padding: 1px 5px; font-size: 8px; font-weight: 800\">20:52</div>\n          </div>\n\n\n          <!-- rows (100pt) -->\n          <div style=\"position: absolute; left: 0; right: 0; top: 44px; bottom: 0; overflow: hidden\">\n            <div style=\"{{gRowsStyle}}\">\n              <sc-for list=\"{{gRows}}\" as=\"r\" hint-placeholder-count=\"8\">\n                <div style=\"position: relative; height: 61px; border-bottom: 1px solid rgba(255,255,255,.05)\">\n                  <div style=\"{{r.chStyle}}\">\n                    <span style=\"width: 52px; height: 36px; border-radius: 6px; background: rgba(255,255,255,.06); display: flex; align-items: center; justify-content: center; flex: none\"><img src=\"{{r.logo}}\" alt=\"\" style=\"width: 44px; height: 28px; object-fit: contain\"></span>\n                    <span style=\"display: flex; flex-direction: column; min-width: 0\"><span style=\"font-size: 8px; color: #8E9AB0\">{{r.num}} <span style=\"{{r.favStyle}}\">\u2665</span></span><span style=\"font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis\">{{r.name}}</span></span>\n                  </div>\n                  <sc-for list=\"{{r.cells}}\" as=\"c\" hint-placeholder-count=\"4\">\n                    <button class=\"td-btn\" onClick=\"{{c.go}}\" style=\"{{c.style}}\" aria-label=\"{{c.aria}}\">\n                      <span style=\"display: block; font-size: 13.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis\"><span style=\"{{c.bellStyle}}\">\ud83d\udd14</span>{{c.title}}</span>\n                      <span style=\"display: block; margin-top: 3px; font-size: 9.5px; font-weight: 500; opacity: .78; white-space: nowrap\">{{c.time}}</span>\n                      <span style=\"{{c.barStyle}}\"><span style=\"{{c.fillStyle}}\"></span></span>\n                    </button>\n                  </sc-for>\n                </div>\n              </sc-for>\n            </div>\n            <div aria-hidden=\"true\" style=\"position: absolute; left: 381px; top: 0; bottom: 0; width: 2px; background: #4DCCFF; box-shadow: 0 0 8px rgba(77,204,255,.6)\"></div>\n          </div>\n\n          </div>\n\n          <!-- PROGRAMME PAGE: ProgrammeDetailView tvOS panel (x0.6146) -->\n          <sc-if value=\"{{isPanel}}\" hint-placeholder-val=\"{{false}}\">\n            <div onClick=\"{{closePanel}}\" style=\"position: absolute; left: 0; right: 0; top: 270px; bottom: 0; background: linear-gradient(rgba(0,0,0,.30), rgba(0,0,0,.62), rgba(0,0,0,.80))\"></div>\n            <div class=\"td-td-rise\" style=\"position: absolute; left: 34px; right: 34px; bottom: 17px\">\n              <div style=\"position: relative; border-radius: 21px; overflow: hidden; background: radial-gradient(553px circle at 0 0, rgba(77,204,255,.16), rgba(77,204,255,0)), linear-gradient(rgba(13,20,38,.97), rgba(20,31,51,.97), rgba(13,22,42,.97)); border: 1.5px solid rgba(77,204,255,.26); box-shadow: 0 11px 27px rgba(0,0,0,.55)\">\n                <div style=\"{{pStrip}}\"></div>\n                <div style=\"display: flex; align-items: flex-start; gap: 22px; padding: 20px 25px 14px\">\n                  <div style=\"display: flex; flex-direction: column; align-items: center; gap: 7px; flex: none\">\n                    <div style=\"{{pTileStyle}}\"><img src=\"{{pLogo}}\" alt=\"\" style=\"width: 100px; height: 52px; object-fit: contain\"></div>\n                    <div style=\"width: 129px; text-align: center; font-size: 13.5px; font-weight: 600; color: #AEB8C8\">{{pChannel}}</div>\n                  </div>\n                  <div style=\"flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px\">\n                    <div style=\"display: flex; align-items: center; gap: 7px\"><span style=\"{{pKickerStyle}}\">{{pKicker}}</span>\n                      <sc-for list=\"{{pChips}}\" as=\"c\" hint-placeholder-count=\"1\"><span style=\"font-size: 9.8px; font-weight: 800; letter-spacing: .6px; padding: 3px 7px; border-radius: 999px; {{c.style}}\">{{c.text}}</span></sc-for>\n                    </div>\n                    <div style=\"font-size: 27px; font-weight: 700; color: #fff; line-height: 1.15; letter-spacing: -.01em\">{{pTitle}}</div>\n                    <div style=\"display: flex; align-items: center; gap: 9px; font-size: 14.8px; font-weight: 500\"><span style=\"color: #C9D2E0; font-variant-numeric: tabular-nums\">{{pTimes}}</span><span style=\"width: 4px; height: 4px; border-radius: 50%; background: #6B7891\"></span><span style=\"color: #AEB8C8\">{{pDur}}</span></div>\n                    <div style=\"{{pProgStyle}}\"><div style=\"width: 283px; height: 4px; border-radius: 2px; background: rgba(107,120,145,.28)\"><div style=\"{{pFillStyle}}\"></div></div><span style=\"font-size: 12.3px; font-weight: 600; color: #AEB8C8\">{{pRem}}</span></div>\n                    <div style=\"font-size: 13.5px; line-height: 1.45; color: #A9B4C6; max-width: 676px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden\">{{pDesc}}</div>\n                    <div style=\"display: flex; gap: 13.5px; margin-top: 6px; flex-wrap: wrap\">\n                      <sc-for list=\"{{pButtons}}\" as=\"b\" hint-placeholder-count=\"4\"><button class=\"td-btn\" onClick=\"{{b.go}}\" style=\"{{b.style}}\"><span>{{b.icon}}</span><span>{{b.label}}</span></button></sc-for>\n                    </div>\n                  </div>\n                </div>\n                <sc-if value=\"{{pHasShelf}}\" hint-placeholder-val=\"{{true}}\">\n                  <div style=\"height: 1px; margin: 0 25px; background: rgba(77,204,255,.16)\"></div>\n                  <div style=\"padding: 10px 25px 14px\">\n                    <div style=\"font-size: 10.5px; font-weight: 800; letter-spacing: 1.2px; color: #AEB8C8\">OTHER AIRINGS</div>\n                    <div style=\"display: flex; gap: 13.5px; padding: 7px 4px 0\">\n                      <sc-for list=\"{{pAirings}}\" as=\"a\" hint-placeholder-count=\"2\">\n                        <button class=\"td-btn\" onClick=\"{{a.go}}\" style=\"{{a.style}}\">\n                          <span style=\"display: flex; justify-content: space-between; font-size: 10.5px; font-weight: 800; letter-spacing: .9px; opacity: .85\"><span>{{a.kicker}}</span><span>{{a.bell}}</span></span>\n                          <span style=\"display: block; margin-top: 3px; font-size: 16.6px; font-weight: 700; font-variant-numeric: tabular-nums\">{{a.time}}</span>\n                          <span style=\"display: block; margin-top: 2px; font-size: 11.7px; font-weight: 500; opacity: .75\">{{a.ch}}</span>\n                        </button>\n                      </sc-for>\n                    </div>\n                  </div>\n                </sc-if>\n              </div>\n            </div>\n          </sc-if>\n        </div>\n      </sc-if>\n\n      <!-- ===== GUIDE: full screen (picture only; Minimise returns to the guide) ===== -->\n      <sc-if value=\"{{isGuideFull}}\" hint-placeholder-val=\"{{false}}\">\n        <div style=\"position: absolute; inset: 0; background: #000\">\n          <sc-if value=\"{{gFullVideo}}\" hint-placeholder-val=\"{{false}}\">\n            <video src=\"/media/demo/match.mp4\" poster=\"/media/demo/match-poster.jpg\" autoplay=\"\" muted=\"\" playsinline=\"\" onLoadedMetadata=\"{{onPreviewMeta}}\" onTimeUpdate=\"{{onPreviewTime}}\" aria-label=\"Sports 1 full screen\" style=\"width: 100%; height: 100%; display: block; object-fit: cover\"></video>\n          </sc-if>\n          <sc-if value=\"{{gFullStill}}\" hint-placeholder-val=\"{{true}}\">\n            <img src=\"{{gStillFull}}\" alt=\"\" style=\"width: 100%; height: 100%; object-fit: cover; display: block\">\n          </sc-if>\n          <div style=\"position: absolute; left: 0; right: 0; bottom: 0; height: 200px; background: linear-gradient(rgba(0,0,0,0), rgba(0,0,0,.85))\"></div>\n          <div style=\"position: absolute; left: 34px; bottom: 30px; display: flex; align-items: center; gap: 16px\">\n            <span style=\"width: 72px; height: 48px; border-radius: 8px; background: rgba(255,255,255,.1); display: flex; align-items: center; justify-content: center\"><img src=\"{{gFullLogo}}\" alt=\"\" style=\"width: 60px; height: 40px; object-fit: contain\"></span>\n            <div><div style=\"font-size: 12px; font-weight: 700; color: #FF4D4D; letter-spacing: .1em\">\u25cf LIVE \u00b7 {{gFullName}}</div><div style=\"font-size: 24px; font-weight: 700; color: #fff\">{{gFullTitle}}</div></div>\n          </div>\n          <div style=\"position: absolute; right: 30px; bottom: 34px\">\n            <sc-for list=\"{{gFullButtons}}\" as=\"b\" hint-placeholder-count=\"1\"><button class=\"td-btn\" onClick=\"{{b.go}}\" style=\"{{b.style}}\">{{b.label}}</button></sc-for>\n          </div>\n        </div>\n      </sc-if>\n\n      <!-- hint bubble -->\n      <div aria-live=\"polite\" style=\"{{hintPos}} position: absolute; left: 50%; transform: translateX(-50%); background: rgba(6,8,11,.86); border: 1px solid rgba(79,209,224,.35); border-radius: 999px; padding: 9px 18px; font-size: 14px; color: #E9EEF2; white-space: nowrap; box-shadow: 0 10px 30px rgba(0,0,0,.5)\"><span style=\"color: #4FD1E0\">\u25cf</span> {{hint}}</div>\n    </div>\n  </div>\n  <div aria-hidden=\"true\" style=\"width: 220px; height: 12px; background: linear-gradient(#11161B, #06080B); border-radius: 0 0 10px 10px\"></div>\n\n  <p style=\"margin: 22px 0 0; font-size: 14px; color: #76828C\">Click, tap or use your arrow keys and Enter, like a Siri Remote \u00b7 Demo channels, teams and match are made up</p>\n</div>\n";
  const CSS = "\n.td-btn{transition:transform .18s cubic-bezier(.2,.7,.2,1),background .18s,box-shadow .18s;cursor:pointer;font:inherit;color:inherit;text-align:left}\n.td-btn:focus{outline:none}\n@keyframes td-pop{0%{transform:translateY(-14px) scale(.96);opacity:0}100%{transform:none;opacity:1}}\n@keyframes td-blink{0%,100%{opacity:1}50%{opacity:.3}}\n.td-pop{animation:td-pop .45s cubic-bezier(.2,.8,.2,1) both}\n@keyframes td-rise{0%{transform:translateY(74px);opacity:0}100%{transform:none;opacity:1}}.td-rise{animation:td-rise .42s cubic-bezier(.2,.85,.25,1) both}\n@keyframes td-slide{0%{transform:translateX(-40px);opacity:0}100%{transform:none;opacity:1}}.td-slide{animation:td-slide .3s cubic-bezier(.2,.85,.25,1) both}.td-blink{animation:td-blink 1.2s ease-in-out infinite}\n";

class Component extends DCLogic {
  constructor(p) { super(p); this.state = { mode: 'guide', gRow: 1, gCol: null, gScreen: 'grid', gCat: 'all', gFull: 1, drawer: false, dFocus: 0, gExp: { pinned: true, custom: true, demo: true, yours: false }, panel: null, pFocus: 0, gPlay: 2, railOpen: false, rFocus: 1, hubRail: false, reminders: {}, favs: { 2: true, 5: true }, screen: 'hub', focus: 0, goal: false, replay: false, replayDone: false, t: 0, note: '' }; this.video = null; }
  componentDidUpdate(pp, ps) { if (ps && (ps.screen !== this.state.screen || ps.mode !== this.state.mode || ps.gScreen !== this.state.gScreen || ps.drawer !== this.state.drawer || ps.railOpen !== this.state.railOpen || ps.panel !== this.state.panel) && this.wrap) this.wrap.focus({ preventScroll: true }); }
  setMode(mode) { this.setState(mode === 'guide' ? { mode, gScreen: 'grid', gCat: 'all', gRow: 1, gCol: null, drawer: false, railOpen: false, hubRail: false, panel: null, note: '' } : { mode, screen: 'hub', focus: 0, hubRail: false, railOpen: false, drawer: false, goal: false, replay: false, replayDone: false, note: '' }); }
  guideWatch(num) {
    this.setState({ gScreen: 'full', gFull: num, gPlay: num, panel: null, drawer: false, railOpen: false, note: '' });
  }
  guideSelect(num, k, r) {
    const g = this._guide; if (!g) return;
    const ch = g.byNum[num], p = ch.progs[k], live = p.start <= 52 && 52 < p.end;
    const base = { gRow: r, gCol: k, drawer: false, railOpen: false };
    if (!live) { this.setState(Object.assign(base, { panel: { num, k }, pFocus: 0, note: '' })); return; }
    if (this.state.gPlay === num) { this.setState(base); this.guideWatch(num); return; }
    this.setState(Object.assign(base, { gPlay: num, note: 'Now playing ' + ch.name + '. Select it again for full screen.' }));
  }
  guideOpen() {
    const g = this._guide; if (!g) return;
    this.guideSelect(g.row.num, g.row.progs.indexOf(g.fp), g.gRow);
  }
  canBack() {
    const s = this.state;
    if (s.mode === 'guide') return s.gScreen === 'full' || !!s.panel || s.railOpen || s.drawer;
    return s.hubRail || s.screen !== 'hub';
  }
  goBack() {
    const s = this.state;
    if (s.mode === 'guide') {
      if (s.gScreen === 'full') this.setState({ gScreen: 'grid', note: '' });
      else if (s.panel) this.setState({ panel: null, note: '' });
      else if (s.railOpen) this.setState({ railOpen: false, drawer: true, note: '' });
      else if (s.drawer) this.setState({ drawer: false, note: '' });
      return;
    }
    if (s.hubRail) { this.setState({ hubRail: false, note: '' }); return; }
    const back = { match: 'hub', watch: 'match', end: 'hub' }[s.screen];
    if (back) this.go(back);
  }
  guideKey(e) {
    const k0 = e.key, s = this.state, g = this._guide; if (!g) return;
    const nav = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', ' ', 'Escape', 'Backspace'];
    if (!nav.includes(k0)) return;
    e.preventDefault();
    if (s.gScreen === 'full') { if (k0 !== 'ArrowUp' && k0 !== 'ArrowDown') this.setState({ gScreen: 'grid', note: '' }); return; }
    if (s.panel) {
      const p = this._panel; if (!p) return;
      if (k0 === 'Escape' || k0 === 'Backspace') this.goBack();
      else if (k0 === 'ArrowRight') this.setState({ pFocus: Math.min(p.total - 1, p.pf + 1) });
      else if (k0 === 'ArrowLeft') this.setState({ pFocus: Math.max(0, p.pf - 1) });
      else if (k0 === 'ArrowDown') { if (p.pf < p.nb && p.total > p.nb) this.setState({ pFocus: p.nb }); }
      else if (k0 === 'ArrowUp') { if (p.pf >= p.nb) this.setState({ pFocus: 0 }); }
      else p.acts[p.pf] && p.acts[p.pf]();
      return;
    }
    if (s.railOpen) {
      if (k0 === 'ArrowDown') this.setState({ rFocus: Math.min(5, s.rFocus + 1), note: '' });
      else if (k0 === 'ArrowUp') this.setState({ rFocus: Math.max(0, s.rFocus - 1), note: '' });
      else if (k0 === 'ArrowRight') this.setState({ railOpen: false, drawer: true, note: '' });
      else if (k0 === 'Escape' || k0 === 'Backspace') this.goBack();
      else if (k0 === 'Enter' || k0 === ' ') { const t = this._rail[s.rFocus]; t && t.go(); }
      return;
    }
    if (s.drawer) {
      const n = g.dr.length;
      if (k0 === 'ArrowLeft') { this.setState({ railOpen: true, rFocus: 1, note: '' }); return; }
      if (k0 === 'ArrowDown') this.setState({ dFocus: Math.min(n - 1, g.dFocus + 1), note: '' });
      else if (k0 === 'ArrowUp') this.setState({ dFocus: Math.max(0, g.dFocus - 1), note: '' });
      else if (k0 === 'ArrowRight' || k0 === 'Escape' || k0 === 'Backspace') this.setState({ drawer: false, note: '' });
      else if (k0 === 'Enter' || k0 === ' ') g.drawerRows[g.dFocus].go();
      return;
    }
    if (k0 === 'ArrowDown' || k0 === 'ArrowUp') { const r = Math.max(0, Math.min(g.vis.length - 1, g.gRow + (k0 === 'ArrowDown' ? 1 : -1))); this.setState({ gRow: r, gCol: g.pick(r, g.anchor), note: '' }); }
    else if (k0 === 'ArrowRight') { this.setState({ gCol: Math.min(g.row.progs.length - 1, g.gCol + 1), note: '' }); }
    else if (k0 === 'ArrowLeft') { if (g.gCol === 0 || g.row.progs[g.gCol - 1].end <= 30) this.setState({ drawer: true, dFocus: Math.max(0, g.dr.findIndex((d) => d.id === s.gCat)), note: '' }); else this.setState({ gCol: g.gCol - 1, note: '' }); }
    else if (k0 === 'Enter' || k0 === ' ') this.guideOpen();
  }
  go(screen, extra) { this.setState(Object.assign({ screen, focus: 0, note: '' }, extra || {})); }
  renderVals() {
    const s = this.state;
    const crest = { riv: '/media/demo/riverside.png', hil: '/media/demo/hillport.png', kin: '/media/demo/kingsmere.png', nor: '/media/demo/northbank.png', oak: '/media/demo/oakvale.png', eas: '/media/demo/eastfield.png' };
    const score = s.goal ? '1–0' : '0–0';
    const clockMin = s.goal ? '18′' : '17′';
    const focusStyle = (on, base) => base + (on ? 'transform: scale(1.035); background: #D8E3E8; color: #0B1418; box-shadow: 0 18px 40px rgba(0,0,0,.55);' : '');
    const self = this;
    const mk = (i, act) => ({ go: act, focus: () => self.state.focus !== i && self.setState({ focus: i }) });

    // GUIDE data: the demo playlist's channels and listings (demo-worker/worker.js SCHEDULES)
    const L = { tour: '/media/demo/logo-tour.png', s1: '/media/demo/logo-sports1.png', s2: '/media/demo/logo-sports2.png', s3: '/media/demo/logo-sports3.png', coffee: '/media/demo/logo-coffee.png', wingit: '/media/demo/logo-wingit.png', testcard: '/media/demo/logo-testcard.png', news: '/media/demo/logo-news.png' };
    const ST = { tour: '/media/demo/ch-tour.jpg', s2: '/media/demo/ch-sports2.jpg', s3: '/media/demo/ch-sports3.jpg', coffee: '/media/demo/ch-coffee.jpg', wingit: '/media/demo/ch-wingit.jpg', testcard: '/media/demo/ch-testcard.jpg' };
    const BL = 'Blender Studio open film, CC BY 4.0.';
    const MATCH = ['Demo League: Riverside v Hillport', 'Live from Riverside Park: Riverside host Hillport in the Demo League.'];
    const chans = [
      { num: 1, name: 'TivEPG Tour', logo: L.tour, still: ST.tour, mins: 30, shows: [['How TivEPG Works', 'A quick tour of TivEPG: the TV guide, the Sports Hub, Multiview and the player.'], ['Sports Hub: Every Fixture, Every Score', 'See how the Sports Hub finds which of your channels is showing each match, with live scores and tables.'], ['The TV Guide, Done Properly', 'Browse what’s on while you watch, set reminders and catch up on missed shows.'], ['Multiview: Several Games at Once', 'Watch up to four channels side by side and switch the sound with a tap.']] },
      { num: 2, name: 'Sports 1', logo: L.s1, video: true, mins: 21, shows: [MATCH] },
      { num: 3, name: 'Sports 2', logo: L.s2, still: ST.s2, mins: 90, shows: [['Demo Basketball: Harbour Hawks v City Lights', 'Live demo basketball. A made-up game on a demo channel.'], ['Courtside', 'Highlights and analysis from the demo season.']] },
      { num: 4, name: 'Sports 3', logo: L.s3, still: ST.s3, mins: 60, shows: [['Sports Tonight', 'The day’s demo sport in one hour.'], ['Classic Matches', 'Great games from the demo archive.'], ['Pre-Match Build-Up', 'Previews of tomorrow’s demo fixtures.']] },
      { num: 5, name: 'Cinema One', logo: L.coffee, still: ST.coffee, mins: 30, shows: [['Coffee Run', 'A caffeine-fuelled sprint through a strange day. ' + BL], ['Coffee Run (Encore)', 'Another chance to see the short film. ' + BL]] },
      { num: 6, name: 'Cinema Two', logo: L.wingit, still: ST.wingit, mins: 30, shows: [['Wing It!', 'A farmyard rocket launch goes wonderfully wrong. ' + BL], ['Wing It! (Encore)', 'Another chance to see the short film. ' + BL]] },
      { num: 7, name: 'Test Card', logo: L.testcard, still: ST.testcard, mins: 60, shows: [['Test Card', 'Colour bars and tone, for checking your picture and sound.']] },
      { num: 8, name: 'Test News HD', logo: L.news, mins: 60, shows: [['World Tonight', 'A demo news programme on a public test stream.'], ['Headlines', 'The demo headlines, on the hour.']] }
    ];
    const NOW = 52, V0 = 30, V1 = 180, PX = 6.15, COL = 246;
    const hm = (m) => { const t = 20 * 60 + m; return String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
    const byNum = {};
    chans.forEach((c) => {
      byNum[c.num] = c; c.progs = [];
      const first = c.mins === 21 ? 1 : 0;
      for (let st = first, i = 0; st < V1; st += c.mins, i++) {
        const en = st + c.mins;
        if (en <= V0) continue;
        const sh = c.shows[i % c.shows.length];
        c.progs.push({ start: st, end: en, title: sh[0], desc: sh[1] });
      }
    });
    const isLiveP = (p) => p.start <= NOW && NOW < p.end;
    const remKey = (c, p) => c.num + '|' + p.start;

    // Categories: the drawer's Favourites / Pinned / Custom Categories / per-playlist sections
    const favNums = Object.keys(s.favs).filter((k) => s.favs[k]).map(Number).sort((a, b) => a - b);
    const cats = {
      fav: { title: 'Favourites', head: 'Favourites', nums: favNums },
      pinSports: { title: 'Sports', head: 'Pinned | Sports', nums: [2, 3, 4], pinned: true },
      matchday: { title: 'Match Day', head: 'Custom | Match Day', nums: [2, 3, 4, 8] },
      movienight: { title: 'Movie Night', head: 'Custom | Movie Night', nums: [5, 6] },
      all: { title: 'All', head: 'Demo Playlist | All', nums: [1, 2, 3, 4, 5, 6, 7, 8] },
      tivepg: { title: 'TivEPG', head: 'Demo Playlist | TivEPG', nums: [1] },
      sports: { title: 'Sports', head: 'Demo Playlist | Sports', nums: [2, 3, 4], pinned: true },
      movies: { title: 'Movies', head: 'Demo Playlist | Movies', nums: [5, 6] },
      test: { title: 'Test Channels', head: 'Demo Playlist | Test Channels', nums: [7, 8] }
    };
    const cat = cats[s.gCat] && cats[s.gCat].nums.length ? cats[s.gCat] : cats.all;
    const vis = cat.nums.map((n) => byNum[n]);
    const gRow = Math.min(s.gRow, vis.length - 1), row = vis[gRow];
    const pick = (r, t) => { const ps = vis[r].progs; const k = ps.findIndex((p) => p.start <= t && t < p.end); return k < 0 ? 0 : k; };
    const gCol = s.gCol == null ? pick(gRow, NOW) : Math.min(s.gCol, row.progs.length - 1);
    const fp = row.progs[gCol];
    const anchor = isLiveP(fp) ? NOW : Math.max(fp.start, V0) + 1;
    const off = Math.max(0, Math.min(gRow - 2, vis.length - 5));
    const inGrid = s.mode === 'guide' && !s.drawer && !s.panel;
    const gRows = vis.map((c, r) => ({
      num: c.num, name: c.name, logo: c.logo,
      favStyle: s.favs[c.num] ? 'color: #EDC76E; font-size: 9px' : 'display: none',
      chStyle: 'position: absolute; left: 0; top: 0; width: 246px; height: 61px; padding: 0 11px; box-sizing: border-box; display: flex; align-items: center; gap: 9px; border-right: 1px solid rgba(255,255,255,.05); ' + (r === gRow && s.mode === 'guide' ? 'background: rgba(77,204,255,.10);' : ''),
      cells: c.progs.map((p, k) => {
        const a = Math.max(p.start, V0), b = Math.min(p.end, V1);
        const on = r === gRow && k === gCol && !s.drawer;
        const live = isLiveP(p), ended = p.end <= NOW;
        const reminded = !!s.reminders[remKey(c, p)];
        const bg = live ? 'linear-gradient(#298FFF, #0F61F5 55%, #0D42D1)' : ended ? 'linear-gradient(rgba(22,25,34,.92), rgba(13,15,22,.95))' : 'linear-gradient(rgba(35,43,61,.94), rgba(22,27,41,.96))';
        const pct = live ? Math.round((NOW - p.start) / (p.end - p.start) * 100) : 0;
        return {
          title: p.title, time: hm(p.start) + ' – ' + hm(p.end), aria: c.name + ': ' + p.title + ', ' + hm(p.start),
          bellStyle: reminded ? 'color: #EDC76E; margin-right: 4px' : 'display: none',
          go: () => self.guideSelect(c.num, k, r),
          style: 'position: absolute; top: 3px; height: 55px; left: ' + (COL + (a - V0) * PX + 2.5) + 'px; width: ' + Math.max(8, (b - a) * PX - 5) + 'px; box-sizing: border-box; padding: 8px 10px 0; border-radius: 7px; overflow: hidden; background: ' + bg + '; color: ' + (ended ? '#7D879A' : '#FFFFFF') + '; ' + (on ? 'border: 2.5px solid rgba(255,255,255,.95); transform: scale(1.03); z-index: 3; box-shadow: 0 10px 24px rgba(0,0,0,.6);' : reminded ? 'border: 1.5px solid rgba(237,199,110,.85);' : 'border: 1px solid rgba(255,255,255,.07);'),
          barStyle: live ? 'position: absolute; left: 10px; right: 10px; bottom: 6px; height: 3px; border-radius: 1.5px; background: rgba(255,255,255,.2)' : 'display: none',
          fillStyle: 'display: block; height: 3px; border-radius: 1.5px; background: rgba(51,204,255,.8); width: ' + pct + '%'
        };
      })
    }));
    const gTicks = [30, 60, 90, 120, 150].map((m) => ({ label: hm(m), color: m === 30 ? '#4DCCFF' : '#FFFFFF', style: 'position: absolute; top: 15px; left: ' + (COL + (m - V0) * PX + 6) + 'px; border-left: 1px solid rgba(255,255,255,.18); padding-left: 6px; height: 29px' }));
    const flive = isLiveP(fp);

    // DRAWER rows: CollectionCategoryListView (LayoutConstants tvOS x0.6146)
    const dr = [{ t: 'item', id: 'fav', icon: '♥' }];
    dr.push({ t: 'head', id: 'pinned', title: 'Pinned' });
    if (s.gExp.pinned) dr.push({ t: 'item', id: 'pinSports', indent: true });
    dr.push({ t: 'head', id: 'custom', title: 'Custom Categories' });
    if (s.gExp.custom) dr.push({ t: 'action', id: 'create', title: 'Create New Category' }, { t: 'item', id: 'matchday', indent: true }, { t: 'item', id: 'movienight', indent: true });
    dr.push({ t: 'head', id: 'demo', title: 'Demo Playlist' });
    if (s.gExp.demo) ['all', 'tivepg', 'sports', 'movies', 'test'].forEach((id) => dr.push({ t: 'item', id, indent: true }));
    dr.push({ t: 'head', id: 'yours', title: 'Your Playlist' });
    if (s.gExp.yours) dr.push({ t: 'action', id: 'addyours', title: 'Add yours after download' });
    const dFocus = Math.min(s.dFocus, dr.length - 1);
    const drawerRows = dr.map((d, i) => {
      const f = s.drawer && i === dFocus;
      const act = () => {
        if (d.t === 'head') self.setState({ dFocus: i, gExp: Object.assign({}, self.state.gExp, { [d.id]: !self.state.gExp[d.id] }), note: '' });
        else if (d.t === 'action') self.setState({ dFocus: i, note: d.id === 'create' ? 'In the app you name it, then pick channels from any of your playlists.' : 'Add your Xtream Codes or M3U playlist and its categories appear here.' });
        else if (d.id === 'fav' && !favNums.length) self.setState({ dFocus: i, note: 'No favourites yet. Open a programme and choose Add to Favourites.' });
        else self.setState({ gCat: d.id, gRow: 0, gCol: null, drawer: false, railOpen: false, note: '' });
      };
      const base = 'display: flex; align-items: center; gap: 9px; width: 100%; box-sizing: border-box; border: 0; border-radius: 7px; cursor: pointer; text-align: left; font-family: -apple-system, Inter, sans-serif; transition: transform .15s, background .15s; ';
      if (d.t === 'head') return { go: act, title: d.title, icon: '', pin: false, chev: true, chevStyle: 'margin-left: auto; font-size: 14px; display: inline-block; transition: transform .2s; transform: rotate(' + (s.gExp[d.id] ? 90 : 0) + 'deg); color: ' + (f ? '#000' : '#A8A8AE'),
        style: base + 'height: 49px; padding: 0 12px; font-size: 19px; font-weight: 800; ' + (f ? 'background: #fff; color: #000; transform: scale(1.04);' : 'background: rgba(255,255,255,.15); color: #fff;'), pinStyle: 'display: none', iconStyle: 'display: none' };
      if (d.t === 'action') return { go: act, title: d.title, icon: '⊕', chevStyle: 'display: none', pinStyle: 'display: none', iconStyle: 'font-size: 20px; line-height: 1',
        style: base + 'height: 43px; padding: 0 12px 0 18px; font-size: 15.5px; font-weight: 500; ' + (f ? 'background: #30D158; color: #000; transform: scale(1.04);' : 'background: rgba(0,255,0,.15); color: #30D158;') };
      const c = cats[d.id], sel = s.gCat === d.id;
      return { go: act, title: c.title + (d.id === 'fav' ? '  (' + favNums.length + ')' : ''), icon: d.icon || '', chevStyle: 'display: none', iconStyle: d.icon ? 'color: ' + (f ? '#000' : '#EDC76E') : 'display: none',
        pinStyle: c.pinned ? 'margin-left: auto; font-size: 12px; color: ' + (f ? '#000' : '#FFD60A') : 'display: none',
        style: base + 'height: 43px; padding: 0 12px 0 ' + (d.indent ? 30 : 12) + 'px; font-size: 17px; font-weight: 500; ' + (f ? 'background: #fff; color: #000; transform: scale(1.05); box-shadow: 0 5px 12px rgba(0,0,0,.3);' : sel ? 'background: rgba(51,204,255,.3); color: #fff;' : 'background: transparent; color: rgba(235,235,245,.6);') };
    });
    const dOff = Math.max(0, Math.min(dFocus * 48 - 140, dr.length * 48 - 330));

    // PROGRAMME PAGE: ProgrammeDetailView tvOS panel (x0.6146)
    let pv = { isPanel: false, pButtons: [], pAirings: [], pChips: [] };
    if (s.mode === 'guide' && s.panel) {
      const pc = byNum[s.panel.num], pk = Math.min(s.panel.k, pc.progs.length - 1), pp = pc.progs[pk];
      const live = isLiveP(pp), ended = pp.end <= NOW, rk = remKey(pc, pp), reminded = !!s.reminders[rk], fav = !!s.favs[pc.num];
      const btns = [{ label: live ? 'Watch Live' : 'Watch Channel Now', icon: '▶', act: () => { if (self.state.gPlay === pc.num) self.guideWatch(pc.num); else self.setState({ gPlay: pc.num, panel: null, note: 'Now playing ' + pc.name + '. Select its live show for full screen.' }); } }];
      if (!live && !ended) btns.push({ label: reminded ? 'Cancel Reminder' : 'Remind Me', icon: reminded ? '🔕' : '🔔', act: () => self.setState({ reminders: Object.assign({}, self.state.reminders, { [rk]: !reminded }), note: reminded ? 'Reminder cancelled.' : 'Reminder set for ' + hm(pp.start) + '. TivEPG nudges you when it starts and jumps straight to it.' }) });
      btns.push({ label: 'Add to Multiview', icon: '▦', act: () => self.setState({ note: 'Multiview puts up to four channels on screen at once. Switch the sound with a click.' }) });
      btns.push({ label: fav ? 'Remove from Favourites' : 'Add to Favourites', icon: fav ? '♡' : '♥', act: () => self.setState({ favs: Object.assign({}, self.state.favs, { [pc.num]: !fav }), note: fav ? pc.name + ' removed from Favourites.' : pc.name + ' added to Favourites. Find it at the top of Channels.' }) });
      const air = pc.progs.map((p, k) => ({ p, k })).filter((x) => x.k !== pk && x.p.title === pp.title && x.p.end > NOW).slice(0, 3);
      const total = btns.length + air.length;
      const pf = Math.min(s.pFocus, total - 1);
      const pbStyle = (primary, f) => 'display: inline-flex; align-items: center; gap: 6px; height: 33px; padding: 0 17px; border-radius: 999px; cursor: pointer; white-space: nowrap; font: 600 13.5px -apple-system, Inter, sans-serif; transition: transform .2s cubic-bezier(.2,.8,.2,1), background .2s, box-shadow .2s; ' +
        (f ? 'background: linear-gradient(#4DCCFF, rgba(77,204,255,.82)); color: #0F0F0F; border: 2px solid rgba(255,255,255,.55); transform: scale(1.07); box-shadow: 0 4px 11px rgba(77,204,255,.45);'
          : primary ? 'background: rgba(77,204,255,.22); color: #fff; border: 1.5px solid rgba(77,204,255,.75);' : 'background: rgba(35,43,61,.9); color: #fff; border: 1.5px solid rgba(107,120,145,.4);');
      const chips = [];
      if (live) chips.push({ text: 'LIVE', style: 'background: #4DCCFF; color: #fff' });
      if (reminded) chips.push({ text: '🔔 REMINDER SET', style: 'background: #EDC76E; color: #291D08' });
      if (pc.num >= 2 && pc.num <= 4) chips.push({ text: '⚽ Sport', style: 'background: rgba(77,204,255,.12); color: #4DCCFF; box-shadow: inset 0 0 0 1.5px rgba(77,204,255,.8)' });
      const dur = pp.end - pp.start;
      pv = {
        isPanel: true, pChips: chips,
        pChannel: pc.name, pLogo: pc.logo, pTitle: pp.title, pDesc: pp.desc,
        pKicker: live ? 'ON NOW' : 'TODAY', pKickerStyle: 'font-size: 11.7px; font-weight: 800; letter-spacing: 1.2px; color: ' + (live ? '#4DCCFF' : '#AEB8C8'),
        pTimes: hm(pp.start) + ' – ' + hm(pp.end), pDur: dur < 60 ? dur + ' min' : Math.floor(dur / 60) + 'h' + (dur % 60 ? ' ' + dur % 60 + 'm' : ''),
        pProgStyle: live ? 'display: flex; align-items: center; gap: 10px' : 'display: none',
        pFillStyle: 'height: 4px; border-radius: 2px; background: linear-gradient(90deg, #298FFF, #0D42D1); width: ' + (live ? Math.round((NOW - pp.start) / dur * 100) : 0) + '%',
        pRem: live ? (pp.end - NOW) + ' min left' : '',
        pStrip: 'position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: ' + (live ? 'linear-gradient(#298FFF, #0D42D1)' : 'linear-gradient(#6B7891, rgba(107,120,145,.5))'),
        pTileStyle: 'width: 129px; height: 80px; border-radius: 11px; box-sizing: border-box; background: linear-gradient(#232B3D, #161B29); display: flex; align-items: center; justify-content: center; border: ' + (live ? '2.5px solid rgba(77,204,255,.7)' : '1.5px solid rgba(107,120,145,.35)'),
        pHasShelf: air.length > 0,
        pButtons: btns.map((b, i) => ({ label: b.label, icon: b.icon, go: b.act, style: pbStyle(i === 0, pf === i) })),
        pAirings: air.map((x, j) => {
          const al = isLiveP(x.p), f = pf === btns.length + j;
          return { kicker: al ? 'ON NOW' : 'TODAY', time: hm(x.p.start), ch: pc.name, bell: s.reminders[remKey(pc, x.p)] ? '🔔' : '',
            go: () => self.setState({ panel: { num: pc.num, k: x.k }, pFocus: 0, note: '' }),
            style: 'width: 154px; box-sizing: border-box; padding: 9px; border-radius: 8.6px; cursor: pointer; text-align: left; font-family: -apple-system, Inter, sans-serif; color: #fff; transition: transform .2s; background: ' + (al ? 'linear-gradient(#298FFF, #0D42D1)' : 'linear-gradient(#232B3D, #161B29)') + '; ' + (f ? 'border: 2px solid #fff; transform: scale(1.06); box-shadow: 0 8px 18px rgba(0,0,0,.5);' : 'border: 1px solid rgba(255,255,255,.08);') };
        })
      };
      this._panel = { total, nb: btns.length, pf, acts: btns.map((b) => b.act).concat(air.map((x) => () => self.setState({ panel: { num: pc.num, k: x.k }, pFocus: 0, note: '' }))) };
    } else this._panel = null;

    const guideHint = s.note || (s.gScreen === 'full' ? 'Press Back (Esc) or Minimise to return to the guide.'
      : s.panel ? 'Set a reminder, add it to Multiview or favourite the channel. Esc closes.'
      : s.railOpen ? 'The app\u2019s menu. Pick Sports Hub to find the live game.' : s.drawer ? 'Favourites, Pinned and Custom Categories sit above every playlist. Press \u25C0 again for the app menu.'
      : flive ? (row.num === s.gPlay ? (row.video ? 'Riverside v Hillport is playing on Sports 1. Select it for full screen. Press ◀ for Channels.' : row.name + ' is playing. Select it again for full screen.') : 'Select a live show to switch the picture to ' + row.name + '. The guide stays put.')
      : 'Coming up later. Select it to open its programme page.');
    const gFullButtons = [{ label: 'Minimise', go: () => self.setState({ gScreen: 'grid', note: '' }), style: 'height: 44px; padding: 0 20px; border-radius: 10px; border: 0; background: #ECEAE7; color: #08090C; font: 600 15px Inter, sans-serif' }];
    const fullCh = byNum[s.gFull || 1];

    // APP RAIL: EPGViewTVOS sidebarView (6 tabs: icon 26pt, frame 36pt, label 24pt; collapsed 100pt, open 360pt; x0.6146)
    const ICON = {
      home: '<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',
      guide: '<rect x="3" y="5" width="5" height="6" rx="1"/><rect x="9.5" y="5" width="5" height="6" rx="1"/><rect x="16" y="5" width="5" height="6" rx="1"/><rect x="3" y="13" width="5" height="6" rx="1"/><rect x="9.5" y="13" width="5" height="6" rx="1"/><rect x="16" y="13" width="5" height="6" rx="1"/>',
      series: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
      movies: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 8h4M3 12h4M3 16h4M17 8h4M17 12h4M17 16h4"/>',
      sports: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="3"/><path d="M2.5 9.5h3v5h-3M21.5 9.5h-3v5h3"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>'
    };
    const mask = (k) => { const u = "url('data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</svg>') + "') center / contain no-repeat"; return '-webkit-mask: ' + u + '; mask: ' + u + ';'; };
    const TABS = [['home', 'Home'], ['guide', 'Guide'], ['series', 'Series'], ['movies', 'Movies'], ['sports', 'Sports Hub'], ['settings', 'Settings']];
    const tabAct = (k) => () => {
      if (k === 'guide') self.state.mode === 'guide' ? self.setState({ drawer: false, railOpen: false, hubRail: false, note: '' }) : self.setMode('guide');
      else if (k === 'sports') self.state.mode === 'sports' ? self.setState({ hubRail: false, screen: 'hub', focus: 0, note: '' }) : self.setMode('sports');
      else self.setState({ note: (k === 'home' ? 'Home' : k === 'series' ? 'Series' : k === 'movies' ? 'Movies' : 'Settings') + ' is in the app. This demo has the Guide and the Sports Hub.' });
    };
    const railBtn = (k, label, i, open, focused, selected, big) => ({
      label, go: tabAct(k),
      style: 'display: flex; align-items: center; gap: 12px; width: 100%; box-sizing: border-box; padding: ' + (big ? '10px 0' : '6px 12px') + '; justify-content: ' + (open ? 'flex-start' : 'center') + '; border-radius: 6px; cursor: pointer; font-family: -apple-system, Inter, sans-serif; transition: transform .2s, background .2s; ' +
        (focused ? 'background: linear-gradient(135deg, rgba(77,204,255,.28), rgba(77,204,255,.16)); border: 1.5px solid rgba(77,204,255,.85); box-shadow: 0 0 6px rgba(77,204,255,.35); transform: scale(1.05); color: #fff;'
          : selected ? 'background: rgba(77,204,255,.18); border: 1.5px solid rgba(77,204,255,.6); color: #fff;' : 'background: transparent; border: 1.5px solid transparent; color: rgba(235,235,245,.6);'),
      iconStyle: 'flex: none; width: ' + (big ? 22 : 16) + 'px; height: ' + (big ? 22 : 16) + 'px; margin: 3px; background: currentColor; ' + mask(k),
      textStyle: open ? 'font-size: 14.7px; font-weight: 600; white-space: nowrap' : 'display: none'
    });
    const railW = s.railOpen ? 221 : s.drawer ? 61 : 0;
    const drawerOpen = s.drawer || s.railOpen;
    const gridLeft = railW + (railW ? 1 : 0) + (drawerOpen ? 271 : 2);
    const rf = Math.min(s.rFocus, TABS.length - 1);
    const railTabs = TABS.map(([k, label], i) => railBtn(k, label, i, s.railOpen, s.railOpen && i === rf, k === 'guide', false));
    const hubRailTabs = TABS.map(([k, label], i) => railBtn(k, label, i, false, s.hubRail && i === rf, k === 'sports', true));
    const ease = 'cubic-bezier(.25,.8,.3,1)';
    const railVals = {
      railTabs, hubRailTabs,
      gSideStyle: 'position: absolute; left: 0; top: 264px; bottom: 0; width: ' + gridLeft + 'px; display: flex; overflow: hidden; transition: width .35s ' + ease,
      gRailStyle: 'flex: none; width: ' + railW + 'px; height: 100%; display: flex; flex-direction: column; overflow: hidden; transition: width .35s ' + ease + '; background: ' + (s.railOpen ? 'linear-gradient(#141F33, #0D1426)' : '#0D1426'),
      gRailListStyle: 'flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 10px; padding: 0 ' + (s.railOpen ? 10 : 5) + 'px',
      gRailDivStyle: railW ? 'flex: none; width: 1px; background: linear-gradient(rgba(255,255,255,.18), rgba(255,255,255,.05))' : 'display: none',
      gDrawerStyle: 'position: relative; flex: none; width: ' + (drawerOpen ? 270 : 2) + 'px; height: 100%; overflow: hidden; transition: width .35s ' + ease + '; background: ' + (drawerOpen ? '#121725' : 'linear-gradient(90deg, #0D1426, #141F33)'),
      gDrawerDivStyle: drawerOpen ? 'flex: none; width: 1px; background: linear-gradient(rgba(255,255,255,.18), rgba(255,255,255,.05))' : 'flex: none; width: 1px; background: rgba(255,255,255,.18)',
      gPaneStyle: 'position: absolute; top: 264px; bottom: 0; width: 1178px; left: ' + gridLeft + 'px; overflow: hidden; transition: left .35s ' + ease
    };
    const guideVals = Object.assign(pv, railVals, {
      gRows, gTicks, gFullButtons, drawerRows,
      isDrawer: s.mode === 'guide' && (s.drawer || s.railOpen),
      drawerListStyle: 'display: flex; flex-direction: column; gap: 5px; padding: 12px; transform: translateY(' + (-dOff) + 'px); transition: transform .25s cubic-bezier(.2,.7,.2,1)',
      openDrawer: () => self.setState({ drawer: !(self.state.drawer || self.state.railOpen), railOpen: false, panel: null, dFocus: Math.max(0, dr.findIndex((d) => d.id === self.state.gCat)), note: '' }),
      closeDrawer: () => self.setState({ drawer: false, note: '' }),
      closePanel: () => self.setState({ panel: null, note: '' }),
      gHeaderTitle: cat.head,
      gCornerStyle: 'position: absolute; left: 0; top: 0; width: 246px; height: 44px; padding: 0 11px; box-sizing: border-box; display: flex; align-items: center; gap: 9px; border: 0; border-right: 1px solid rgba(255,255,255,.05); cursor: pointer; text-align: left; font-family: -apple-system, Inter, sans-serif; color: #fff; ' + (s.drawer ? 'background: rgba(77,204,255,.18);' : 'background: transparent;'),
      gRowsStyle: 'transform: translateY(' + (-off * 61) + 'px); transition: transform .25s cubic-bezier(.2,.7,.2,1)',
      gChannelName: row.name, gTitle: fp.title, gDesc: fp.desc, gTime: hm(fp.start) + '  ·  ' + hm(fp.end),
      gStatus: flive ? 'LIVE' : (fp.end <= NOW ? 'ENDED' : 'UPCOMING'),
      gLiveChipStyle: 'border-radius: 4px; padding: 2px 5px; ' + (flive ? 'border: 1px solid rgba(77,204,255,.6); color: #4DCCFF' : 'border: 1px solid rgba(255,255,255,.22); color: #C9D2E0'),
      gProgressStyle: 'height: 2px; border-radius: 1px; background: #298FFF; width: ' + (flive ? Math.round((NOW - fp.start) / (fp.end - fp.start) * 100) : 0) + '%',
      gRemaining: flive ? (fp.end - NOW) + 'm rem' : (fp.start > NOW ? 'in ' + (fp.start - NOW) + 'm' : ''),
      gPreviewVideo: !!byNum[s.gPlay].video, gPreviewStill: !byNum[s.gPlay].video && !!byNum[s.gPlay].still, gPreviewNone: !byNum[s.gPlay].video && !byNum[s.gPlay].still,
      gStill: byNum[s.gPlay].still || '', gStillFull: fullCh.still || '', gFullVideo: !!fullCh.video, gFullStill: !fullCh.video, gLogo: byNum[s.gPlay].logo, gFullLogo: fullCh.logo, gFullName: fullCh.name, gFullTitle: (fullCh.progs.find(isLiveP) || fullCh.progs[0]).title,
      isGuide: s.mode === 'guide' && s.gScreen !== 'full', isGuideFull: s.mode === 'guide' && s.gScreen === 'full'
    });
    this._rail = railTabs; this._hubRail = hubRailTabs;
    this._guide = { byNum, vis, pick, anchor, gRow, gCol, fp, flive, row, dr, dFocus, drawerRows };


    // HUB
    const fx = [
      { home: 'Riverside', away: 'Hillport', h: 'riv', a: 'hil', badge: clockMin, mid: score, live: true },
      { home: 'Kingsmere', away: 'Northbank', h: 'kin', a: 'nor', badge: 'TODAY', mid: '15:00' },
      { home: 'Oakvale', away: 'Eastfield', h: 'oak', a: 'eas', badge: 'TODAY', mid: '17:30' }
    ];
    const fixtures = fx.map((f, i) => {
      const on = s.screen === 'hub' && s.focus === i;
      return Object.assign({}, f, mk(i, () => f.live ? self.go('match') : self.setState({ focus: i, note: 'In the app this opens its match page. For the demo, pick the live game.' })), {
        homeCrest: crest[f.h], awayCrest: crest[f.a],
        style: focusStyle(on, 'position: relative; display: flex; align-items: center; gap: 18px; width: 100%; height: 108px; padding: 0 28px; border-radius: 16px; border: 1px solid ' + (f.live ? 'rgba(204,56,56,.55)' : 'rgba(255,255,255,.08)') + '; background: #1C2A30; color: #E9EEF2;'),
        badgeStyle: (f.live ? "font: 700 10px 'JetBrains Mono', monospace; background: #D33B3B; color: #fff; padding: 1px 6px; border-radius: 4px;" : "font: 800 11px 'Barlow Condensed', sans-serif; letter-spacing: .16em; color: " + (on ? '#3A4A52' : '#8FA3AD') + ';'),
        midStyle: "font-family: 'JetBrains Mono', monospace; font-weight: 700; font-size: " + (f.live ? '38px; color: #E8413F' : '28px') + ';'
      });
    });

    // MATCH: FixtureChannelGroupCard + FixtureListButtonStyle (FCLMetrics tvOS x0.6146)
    const ch = [
      { name: 'Sports 1', sub: '2 sources', logo: '/media/demo/logo-sports1.png', act: () => self.go('watch', { goal: false, replay: false, replayDone: false }) }
    ];
    const channels = ch.map((c, i) => {
      const on = s.screen === 'match' && s.focus === i;
      return Object.assign({}, c, mk(i, c.act), {
        style: 'position: relative; display: flex; align-items: center; gap: 11px; width: 100%; padding: 9px 11px; border-radius: 11px; ' + (on
          ? 'background: #ECEAE7; color: #08090C; border: 1px solid transparent; transform: scale(1.02); box-shadow: 0 5px 9px rgba(0,0,0,.35);'
          : 'background: linear-gradient(rgba(230,184,74,.07), rgba(230,184,74,.07)), rgba(236,234,231,.07); color: #ECEAE7; border: 1px solid rgba(204,56,56,.7);'),
        railStyle: 'position: absolute; left: 0; top: 9px; bottom: 9px; width: 2.5px; border-radius: 2px; background: #CC3838',
        subStyle: 'font-weight: 600; letter-spacing: 0; font-size: 10px; color: ' + (on ? '#3B3F47' : '#8B909C'),
        chipStyle: 'margin-left: 3px; border-radius: 3px; padding: 1px 5px; font-size: 8.5px; letter-spacing: 0; ' + (on ? 'background: rgba(8,9,12,.12)' : 'background: rgba(236,234,231,.12)'),
        watchStyle: 'display: flex; align-items: center; gap: 3px; background: #CC3838; color: #fff; border-radius: 999px; padding: 2.4px 5.6px; font-size: 8px; font-weight: 800; letter-spacing: .5px',
        chevStyle: 'width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; ' + (on ? 'background: rgba(8,9,12,.1); color: #08090C' : 'background: rgba(236,234,231,.12); color: #B8BDC7')
      });
    });
    const hillRows = [[['1','Kerr']], [['2','Hughes'],['5','Drake'],['4','Irving'],['3','Lowe']], [['6','Knight'],['8','Young']], [['7','Ellis'],['10','Bishop'],['11','Jones']], [['9','Price']]];
    const rivRows = [[['9','Dawson']], [['11','Turner'],['10','Carter'],['7','Osei']], [['8','Grant'],['4','Moss']], [['3','Bell'],['6','Walsh'],['5','Shaw'],['2','Reid']], [['1','Ashby']]];
    const xs = { 1: [50], 2: [27, 73], 3: [18, 50, 82], 4: [13, 38, 62, 87] };
    const pitch = [];
    const place = (rows, ys, col, col2) => rows.forEach((row, r) => row.forEach(([num, name], k) => pitch.push({
      num, name,
      pos: 'position: absolute; left: ' + xs[row.length][k] + '%; top: ' + ys[r] + '%; transform: translate(-50%, -12px); display: flex; flex-direction: column; align-items: center; gap: 2px',
      dot: 'width: 23px; height: 23px; border-radius: 50%; background: linear-gradient(' + col + ', ' + col2 + '); border: 1.5px solid rgba(0,0,0,.35); box-sizing: border-box; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 900; box-shadow: 0 2px 4px rgba(0,0,0,.45)'
    })));
    place(hillRows, [7, 16, 25, 34, 43], '#D73A49', 'rgba(215,58,73,.78)');
    place(rivRows, [57, 66, 75, 84, 93], '#1F6FEB', 'rgba(31,111,235,.78)');
    const benchHome = [['14','Fletcher'],['17','Price'],['19','Quinn'],['13','Hale'],['15','Lane'],['16','Cole'],['18','Frost']].map(([n, name]) => ({ n, name }));
    const benchAway = [['14','Vance'],['12','Frost'],['16','Walsh'],['13','Shaw'],['15','Carter'],['17','Nash'],['18','Lane']].map(([n, name]) => ({ n, name }));

    // WATCH
    const rows = [['Riverside', 13, 27, 12], ['Kingsmere', 13, 25, 8], ['Hillport', 13, 23, 5], ['Northbank', 13, 21, 2], ['Oakvale', 13, 18, -1], ['Eastfield', 13, 15, -5], ['Westbrook', 13, 12, -8], ['Ashford', 13, 9, -13]];
    const live = rows.map(r => {
      let [n, p, pts, gd] = r;
      if (n === 'Riverside') { p++; pts += s.goal ? 3 : 1; gd += s.goal ? 1 : 0; }
      if (n === 'Hillport') { p++; pts += s.goal ? 0 : 1; gd -= s.goal ? 1 : 0; }
      return { n, pts, gd };
    }).sort((a, b) => b.pts - a.pts || b.gd - a.gd);
    const table = live.map((r, i) => {
      const playing = r.n === 'Riverside' || r.n === 'Hillport';
      return { pos: i + 1, name: r.n.toUpperCase(), gd: (r.gd > 0 ? '+' : '') + r.gd, pts: r.pts,
        style: 'display: flex; align-items: center; height: 36px; font-weight: 700; font-size: 19px; border-bottom: 1px solid rgba(255,255,255,.05); ' + (playing ? 'color: #fff; background: rgba(79,155,255,.12);' : 'color: #C9D6E6;') };
    });
    const wb = [];
    if (s.goal && !s.replay) wb.push({ label: '⟲  Replay the goal', act: () => { self.setState({ replay: true, focus: 0 }); if (self.video) { self.video.currentTime = 18.5; self.video.play(); } } });
    if (s.replayDone) wb.push({ label: 'Back to live  →', act: () => self.go('end') });
    wb.push({ label: '← Back to match', act: () => self.go('match') });
    const watchButtons = wb.map((b, i) => Object.assign({}, b, mk(i, b.act), {
      style: focusStyle(s.screen === 'watch' && s.focus === i, 'width: 100%; height: 46px; padding: 0 16px; border-radius: 10px; border: 1px solid #2D5BA8; background: #13305A; color: #fff; font-family: Inter, sans-serif; font-weight: 600; font-size: 15px;')
    }));

    // END
    const eb = [
      { label: 'Download on the App Store', act: () => { if (typeof gtag === 'function') gtag('event', 'demo_app_store'); if (typeof window !== 'undefined') window.open('https://apps.apple.com/gb/app/tivepg-iptv-player-sports-hub/id6755161632', '_blank', 'noopener'); } },
      { label: 'Start again', act: () => self.go('hub', { goal: false, replay: false, replayDone: false }) }
    ];
    const endButtons = eb.map((b, i) => Object.assign({}, b, mk(i, b.act), {
      style: focusStyle(s.screen === 'end' && s.focus === i, 'height: 56px; padding: 0 26px; border-radius: 14px; font-family: Inter, sans-serif; font-weight: 600; font-size: 17px; ' + (i === 0 ? 'background: #F4F7F9; color: #06080B; border: 0;' : 'background: transparent; color: #E9EEF2; border: 1px solid rgba(255,255,255,.2);'))
    }));

    const lists = { hub: fixtures, match: channels, watch: watchButtons, end: endButtons };
    const stepIdx = { hub: 0, match: 1, watch: s.replay ? 3 : 2, end: 4 }[s.screen];
    const gIdx = s.railOpen ? 3 : s.panel ? 2 : s.drawer ? 1 : 0;
    const steps = (s.mode === 'guide' ? ['Browse what\u2019s on', 'Open Channels', 'Plan ahead', 'Switch to Sports Hub'] : ['Find the game', 'Find the channel', 'Watch with the live table', 'Replay the goal']).map((label, i, arr) => ({
      n: '0' + (i + 1), label,
      style: 'padding: 7px 14px; border-radius: 999px; border: 1px solid ' + (i === (s.mode === 'guide' ? gIdx : stepIdx) ? 'rgba(79,209,224,.6); background: rgba(79,209,224,.12); color: #F4F7F9' : i < (s.mode === 'guide' ? gIdx : stepIdx) ? 'rgba(255,255,255,.1); color: #8C97A0' : 'rgba(255,255,255,.06); color: #5C6770')
    }));

    let hint = s.note;
    if (s.mode === 'guide') hint = guideHint;
    if (!hint) hint = {
      hub: 'Riverside v Hillport is live. Select it. Press \u25C0 for the app menu.',
      match: 'TivEPG found it on Sports 1 in your playlist. Select it to watch full screen.',
      watch: s.replayDone ? 'That’s Replay. Head back to live.' : s.replay ? 'Rewound to just before the goal…' : s.goal ? 'Goal! Watch the table move, then press Replay.' : 'Watch the table on the right. A goal is coming…',
      end: 'Ready when you are.'
    }[s.screen];

    // Touch screens (set by the website's boot on phones and tablets): tap wording, no remote keys.
    if (typeof window !== 'undefined' && window.TivDemoTouch && hint) {
      hint = hint.replace(' Press \u25C0 for Channels.', ' Tap Channels for categories.').replace(' Press \u25C0 for the app menu.', ' The app menu is on the left.')
        .replace(' Press \u25C0 again for the app menu.', ' Tap the icons beside it to change tab.').replace('Press Back (Esc) or Minimise', 'Tap Minimise or Back').replace(' Esc closes.', ' Back closes it.')
        .replace(/\bSelect\b/g, 'Tap').replace(/\bselect\b/g, 'tap').replace('press Replay', 'tap Replay').replace('with a click', 'with a tap');
    }
    const canBack = self.canBack();

    const tabs = [['guide', 'TV Guide'], ['sports', 'Sports Hub']].map(([m, label]) => ({ label, go: () => self.state.mode !== m && self.setMode(m),
      style: 'height: 34px; padding: 0 18px; border-radius: 999px; border: 0; cursor: pointer; font: 600 14px Inter, sans-serif; ' + (s.mode === m ? 'background: #F4F7F9; color: #06080B' : 'background: transparent; color: #A9B4BD') }));

    return Object.assign(guideVals, {
      hintPos: s.mode === 'guide' && (s.panel || s.drawer || s.railOpen || s.gScreen === 'full') ? 'top: 12px;' : 'bottom: 16px;',
      canBack, goBack: () => self.goBack(),
      tabs, steps, fixtures, channels, pitch, benchHome, benchAway, scoreSpaced: s.goal ? '1 – 0' : '0 – 0', table, watchButtons, endButtons, hint, score, clockMin,
      clockShort: '15:' + (s.goal ? '18' : '17'),
      homeGoals: s.goal ? '1' : '0',
      isHub: s.mode === 'sports' && s.screen === 'hub', isMatch: s.mode === 'sports' && s.screen === 'match', isWatch: s.mode === 'sports' && s.screen === 'watch', isEnd: s.mode === 'sports' && s.screen === 'end',
      isReplay: s.replay && !s.replayDone, showGoalToast: s.goal && !s.replay,
      videoRef: (el) => { self.video = el; },
      wrapRef: (el) => { self.wrap = el; },
      onPreviewMeta: (e) => { const v = e.target; v.currentTime = 2; v.play && v.play().catch(() => {}); },
      onPreviewTime: (e) => { const v = e.target; if (v.currentTime > 18) v.currentTime = 2; },
      onMeta: (e) => { const v = e.target; if (!self.state.replay) { v.currentTime = 12; v.play && v.play().catch(() => {}); } },
      onTime: (e) => {
        const t = e.target.currentTime;
        if (!self.state.goal && t >= 22.6) self.setState({ goal: true, focus: 0 });
        if (self.state.replay && !self.state.replayDone && t >= 27) self.setState({ replayDone: true, focus: 0 });
      },
      onEnded: (e) => { const v = e.target; v.currentTime = 24; v.play(); },
      onKey: (e) => {
        const k0 = e.key;
        if (self.state.mode === 'guide') { self.guideKey(e); return; }
        if (self.state.screen === 'hub') {
          const st = self.state, kk = e.key;
          if (st.hubRail) {
            if (kk === 'ArrowDown') { e.preventDefault(); self.setState({ rFocus: Math.min(5, st.rFocus + 1), note: '' }); }
            else if (kk === 'ArrowUp') { e.preventDefault(); self.setState({ rFocus: Math.max(0, st.rFocus - 1), note: '' }); }
            else if (kk === 'ArrowRight' || kk === 'Escape' || kk === 'Backspace') { e.preventDefault(); self.setState({ hubRail: false, note: '' }); }
            else if (kk === 'Enter' || kk === ' ') { e.preventDefault(); const t = self._hubRail[st.rFocus]; t && t.go(); }
            return;
          }
          if (kk === 'ArrowLeft') { e.preventDefault(); self.setState({ hubRail: true, rFocus: 4, note: 'The app\u2019s menu. Pick Guide to go back to the TV guide.' }); return; }
        }
        const list = lists[self.state.screen] || [];
        const n = list.length; if (!n) return;
        const k = e.key;
        if (['ArrowDown', 'ArrowRight'].includes(k)) { e.preventDefault(); self.setState({ focus: (self.state.focus + 1) % n, note: '' }); }
        else if (['ArrowUp', 'ArrowLeft'].includes(k)) { e.preventDefault(); self.setState({ focus: (self.state.focus - 1 + n) % n, note: '' }); }
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); const it = list[Math.min(self.state.focus, n - 1)]; it && it.go(); }
        else if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); self.goBack(); }
      }
    });
  }
}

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
