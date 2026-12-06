  // ---------- Sports Hub: the app's own hub ----------
  // Drawn the way their app draws it: on a computer the Apple TV layout (ticker, competition
  // header, Fixtures / Results shelf, wide match cards with the league crest bay, the table
  // beside the list); on a phone the iPhone layout (status rail cards, a Table tab, the
  // competition picker as a sheet). Browsing never changes their screen; only Watch does.
  const hubMQ = window.matchMedia("(min-width: 900px)");
  const hubIsTV = () => hubMQ.matches;
  hubMQ.addEventListener("change", () => {
    if (currentTab === "remote" && remote.mode === "sports" && !mc.open && !busy("tab-remote")) renderRemote();
  });
  const UPCOMING_DEST = { code: "UPCOMING", name: "Upcoming", place: true };
  const HIGHLIGHTS_DEST = { code: "HIGHLIGHTS", name: "Highlights", place: true };
  const hubKey = (d) => d.code + "|" + (d.competition || "");
  const hubSetting = (id, fallback) => {
    const s = (snapshot.settings || []).find((x) => x.id === id);
    return s && s.value !== undefined ? s.value : fallback;
  };

  // The app's eight hub themes (SportsHubTheme specs): ground top/mid/foot, card, panel,
  // chrome, hairline + alpha, accent, then the text ramp. They follow the theme picked on
  // their device; League Colours wears Default here (the page has no league palette).
  const HUB_THEMES = {
    graphite: ["#131922", "#0E1219", "#080B11", "#1E2530", "#101216", "#08090C", "255,255,255", 0.10, "#6E86A8", "#ECEAE7", "#B8BDC7", "#8B909C", "#666B77"],
    midnight: ["#161C2B", "#101523", "#090C15", "#222B40", "#111726", "#070A12", "175,198,255", 0.12, "#5B8FE0", "#E8EBF2", "#B2BCD0", "#848EA4", "#606A80"],
    blackout: ["#0A0A0B", "#060607", "#030304", "#16171A", "#0A0A0C", "#000000", "255,255,255", 0.08, "#7C8490", "#E4E2DF", "#AAAEB6", "#7E828B", "#5A5E67"],
    onyxAmber: ["#1B1815", "#141210", "#0C0B09", "#28231D", "#151210", "#0A0908", "255,223,176", 0.11, "#C08A45", "#EFE9E0", "#C2B8A9", "#948B7E", "#6B645B"],
    deepTeal: ["#11242A", "#0B1A1F", "#060F13", "#1B333B", "#0C1C21", "#050C0F", "168,232,242", 0.12, "#3FA8B8", "#E4EDEF", "#AAC0C6", "#7D9299", "#5A6D73"],
    forest: ["#122016", "#0D1710", "#070D09", "#1D2F23", "#0D1810", "#060B07", "182,239,196", 0.11, "#4E9A63", "#E7EBE5", "#AEBCAF", "#808E82", "#5D6A5F"],
    aubergine: ["#1D1726", "#15101C", "#0C0912", "#2B2338", "#150F1D", "#0A0710", "227,198,234", 0.11, "#A173B0", "#EBE6EF", "#B9AFC3", "#8B8296", "#665F70"],
    slate: ["#272A31", "#1D2026", "#14161A", "#3A3F49", "#212429", "#101216", "255,255,255", 0.14, "#8AA2C4", "#F2F1EE", "#C8CCD4", "#9BA0AB", "#767B86"],
  };
  // Set through the CSSOM: the page's CSP (style-src 'self') refuses style="" attributes.
  function applyHubTheme(node) {
    const t = HUB_THEMES[hubSetting("sportsHubTheme", "graphite")] || HUB_THEMES.graphite;
    const vars = { g1: t[0], g2: t[1], g3: t[2], card: t[3], panel: t[4], chrome: t[5],
      line: `rgba(${t[6]},${t[7]})`, "line-2": `rgba(${t[6]},${(t[7] * 1.6).toFixed(2)})`, wash: t[6],
      accent: t[8], t1: t[9], t2: t[10], t3: t[11], t4: t[12] };
    for (const [k, v] of Object.entries(vars)) node.style.setProperty("--h-" + k, v);
    return node;
  }

  // Every competition shown in their hub, by sport (the picker's columns), as the switcher.
  function hubSports() {
    const out = [];
    for (const g of (snapshot.sports || {}).groups || []) {
      const items = [];
      for (const it of g.items || []) {
        if (it.shown === false && !(it.competitions || []).some((c) => c.shown !== false)) continue;
        if (it.competitions) {
          items.push({ code: it.code, name: it.name, logo: it.logo, sport: g.name, all: true });
          for (const c of it.competitions) if (c.shown !== false) items.push({ code: c.code, competition: c.name, name: c.name, logo: c.logo, sport: g.name });
        } else {
          items.push({ code: it.code, competition: it.kind === "competition" ? it.name : undefined, name: it.name, logo: it.logo, sport: g.name });
        }
      }
      // A sport's All page is named for the sport ("All Football"), as in the app.
      const alls = items.filter((i) => i.all);
      for (const i of alls) i.label = alls.length === 1 ? `All ${g.name}` : `All ${i.name}`;
      if (items.length) out.push({ id: g.id, name: g.name, items });
    }
    return out;
  }

  function hubEnsure() {
    const sp = remote.sports;
    if (!sp.dest) hubOpen(UPCOMING_DEST);
  }

  async function hubOpen(dest) {
    const sp = remote.sports;
    const changed = !sp.dest || hubKey(sp.dest) !== hubKey(dest);
    sp.dest = dest;
    sp.event = null;
    sp.channels = null;
    sp.picker = false;
    navPush();
    if (changed) {
      sp.events = null; sp.table = null; sp.tableTried = false; sp.filter = "All";
      if (dest.place || sp.view === "table") sp.view = "fixtures";
    }
    renderRemote();
    if (dest.code === "HIGHLIGHTS") {
      const loadHl = async () => {
        const r = await command("hubHighlights", {});
        if (!sp.dest || sp.dest.code !== "HIGHLIGHTS") return;
        sp.hl = r.ok ? r : { error: r.message || "Their app doesn't have Highlights on the Remote yet. Update TivEPG on it." };
        if (!busy("tab-remote") && !sp.picker && !sp.event) renderRemote();
      };
      await loadHl();
      remoteRefreshEvery(5 * 60000, loadHl);
      return;
    }
    let round = 0;
    const load = async () => {
      const key = hubKey(dest);
      const wantsTicker = hubSetting("sportsHubShowLiveTicker", true) !== false && dest.code !== "UPCOMING";
      // The table every fifth round (~4 min): it moves with the scores, not by the second.
      const wantsTable = dest.code !== "UPCOMING" && !dest.all && round % 5 === 0;
      round++;
      const [ev, tick, table] = await Promise.all([
        command("hubEvents", { code: dest.code, competition: dest.competition, ...(sp.view === "results" ? { view: "results" } : {}) }),
        wantsTicker ? command("hubEvents", { code: "UPCOMING" }) : null,
        wantsTable ? command("hubTable", { code: dest.code, competition: dest.competition }) : null,
      ]);
      if (!sp.dest || hubKey(sp.dest) !== key) return;
      sp.events = ev && ev.ok ? ev.events : [];
      if (dest.code === "UPCOMING") sp.ticker = sp.events;
      else if (tick && tick.ok) sp.ticker = tick.events;
      if (table) { sp.tableTried = true; if (table.ok && table.table) sp.table = table.table; }
      if (!busy("tab-remote") && !sp.picker && !sp.event) renderRemote();
    };
    await load();
    remoteRefreshEvery(45000, load);
  }

  async function openSportsEvent(ev, code) {
    const sp = remote.sports;
    // A result isn't something to watch: open the match, its stats and its highlights, as the
    // app's fixture screen does for a finished game.
    if (ev.state === "finished") {
      openMatchCentre(ev.id, { code: code || (sp.dest || UPCOMING_DEST).code, league: ev.league, highlight: ev.highlight });
      return;
    }
    sp.event = ev;
    sp.eventCode = code || (sp.dest || UPCOMING_DEST).code;
    sp.channels = null;
    navPush();
    renderRemote();
    window.scrollTo({ top: 0, behavior: "smooth" });
    const r = await command("hubEventChannels", { code: sp.eventCode, fixture: ev.id });
    if (sp.event === ev) { sp.channels = r.ok ? r.channels : []; renderRemote(); }
  }

