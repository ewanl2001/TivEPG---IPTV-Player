  // ---------- Remote navigation: every screen is a history entry, so Back retraces your steps ----------
  let navRestoring = 0;
  const navKey = (o) => (o ? (o.key || o.id || o.code || o.name || JSON.stringify(o)) + "" : "");
  function navState() {
    const r = remote;
    return { mode: r.mode, gcat: r.guide.category, vcat: r.vod.cat, scat: r.series.cat, show: r.series.show,
             dest: r.sports.dest, ev: r.sports.event, evCode: r.sports.eventCode,
             mc: mc.open ? { id: mc.id, code: mc.code, league: mc.league } : null };
  }
  function navPush() {
    if (navRestoring || currentTab !== "remote") return;
    const r = navState();
    const cur = history.state || {};
    if (cur.r && JSON.stringify(cur.r) === JSON.stringify(r)) return;
    if (cur.section !== "remote") return;
    history.pushState({ section: "remote", depth: (cur.depth || 0) + 1, r }, "");
  }
  function navBack(fallback) {
    if (history.state && history.state.section === "remote" && history.state.depth > 0) { history.back(); return; }
    fallback();
    if (history.state && history.state.section === "remote") history.replaceState({ ...history.state, r: navState() }, "");
  }
  function applyNav(r, quiet = false) {
    navRestoring++;
    try {
      const sp = remote.sports, g = remote.guide;
      if (!r.mc && mc.open) { mc.open = false; clearTimeout(mc.timer); }
      if (r.mode !== remote.mode) { if (quiet) remote.mode = (r.mode === "live" && !LIVE_MODE_ENABLED) ? "guide" : r.mode; else remoteMode(r.mode); }
      if (navKey(r.gcat) !== navKey(g.category)) {
        if (r.gcat) openGuideCategory(r.gcat); else { g.category = null; g.channels = null; remoteRefreshEvery(0); }
      }
      for (const [kind, cat] of [["vod", r.vcat], ["series", r.scat]]) {
        const st = remote[kind];
        if (navKey(cat) !== navKey(st.cat)) { if (cat) openVodCategory(kind, cat); else { st.cat = null; st.titles = null; } }
      }
      if (navKey(r.show) !== navKey(remote.series.show)) {
        if (r.show) openShow(r.show); else { remote.series.show = null; remote.series.episodes = null; }
      }
      if (r.mode === "sports" && r.dest && navKey(r.dest) !== navKey(sp.dest)) hubOpen(r.dest);
      if (navKey(r.ev) !== navKey(sp.event)) {
        if (r.ev) openSportsEvent(r.ev, r.evCode); else { sp.event = null; sp.channels = null; }
      }
      if (r.mc && !(mc.open && mc.id === r.mc.id)) openMatchCentre(r.mc.id, r.mc);
      else if (!r.mc && remote.scrollBack != null && !quiet) { renderRemote(); window.scrollTo({ top: remote.scrollBack }); remote.scrollBack = null; }
      else if (!quiet) renderRemote();
    } finally { navRestoring--; }
  }

  function cardSummary(id) {
    if (!snapshot) return "";
    const cats = (k) => ((snapshot.categories || {})[k] || []);
    const shownOf = (k) => `${cats(k).filter((c) => c.shown).length} of ${cats(k).length} shown`;
    switch (id) {
      case "health": {
        const d = healthState.data;
        if (!d) return healthState.running ? "Checking…" : "Check their setup";
        if (d.error) return "Couldn't check";
        return d.problems ? `${d.problems} thing${d.problems === 1 ? "" : "s"} to sort out` : "Everything looks good";
      }
      case "playlists": {
        const list = snapshot.servers || [];
        const off = list.filter((x) => !x.enabled).length;
        return list.length ? `${list.length} playlist${list.length === 1 ? "" : "s"}${off ? ` · ${off} off` : ""}` : "None yet: add one";
      }
      case "live": case "vod": case "series": return cats(id).length ? shownOf(id) : "Nothing loaded yet";
      case "custom": {
        const n = (snapshot.customCategories || []).length;
        return n ? `${n} categor${n === 1 ? "y" : "ies"}` : "Make your own";
      }
      case "sports": return ((snapshot.sports || {}).master || {}).subtitle || "Sports and competitions";
      case "favourites": {
        const f = (snapshot.favourites || []).length, r = (snapshot.reminders || []).length;
        return `${f} favourite channel${f === 1 ? "" : "s"}${r ? ` · ${r} reminder${r === 1 ? "" : "s"}` : ""}`;
      }
      case "settings": return "Guide, themes, player";
      case "remote": { const np = snapshot.nowPlaying || {}; return np.active ? `On now: ${np.name}` : "Guide, Sports Hub, Movies, Series"; }
      case "selection": return "TV, Movies, Series, Sports Hub";
      case "copy": return "Copy your setup to theirs";
    }
    return "";
  }

  // The home screen (simplified 10 Nov 2026): the check-up (it flags problems), then four
  // places. Categories, Sports Hub, custom categories and favourites live one level down under
  // "Category & Sport Selection"; Copy Setup is on the Playlists page.
  const HOME = ["health", "playlists", "selection", "settings", "remote"];
  const SELECTION = ["live", "vod", "series", "sports", "custom", "favourites"];
  function sectionCard(sec) {
      const summary = cardSummary(sec.id);
      const alert = sec.id === "health" && healthState.data && healthState.data.problems;
      const card = el("button", { class: "home-card tint-" + sec.tint + (alert ? " alert" : "") + (sec.id === "health" ? " home-wide" : ""), type: "button", role: "listitem" },
        el("span", { class: "home-icon" }, svgUse(sec.icon)),
        el("span", { class: "home-text" }, el("span", { class: "home-title", text: sec.title }), el("span", { class: "home-sub", text: summary })),
        alert ? el("span", { class: "home-badge", text: String(healthState.data.problems) }) : null,
        el("span", { class: "home-chev", text: "›" }));
      card.addEventListener("click", () => showTab(sec.id));
      return card;
  }
  function renderSelection() {
    const panel = $("tab-selection");
    panel.replaceChildren(
      el("p", { class: "hint", text: "What shows on their TV: channel, film and series categories, the Sports Hub, their own categories and favourites." }),
      el("div", { class: "home-grid", role: "list" }, SELECTION.map((id) => sectionCard(SECTIONS.find((x) => x.id === id)))));
  }
  function renderHome() {
    const grid = $("home-grid");
    grid.replaceChildren(...HOME.map((id) => sectionCard(SECTIONS.find((x) => x.id === id))));
    if (currentTab === "selection") renderSelection();
  }
  function svgUse(href) {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    const use = document.createElementNS(ns, "use");
    use.setAttribute("href", href);
    svg.append(use);
    return svg;
  }

