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
