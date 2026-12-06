  // ----- Stats: bars in the app's order -----
  const STAT_ORDER = ["expected goals", "xg", "possession", "shots", "on goal", "shots on target", "big chances", "corner kicks", "corners",
    "fouls", "yellow cards", "red cards", "offsides", "saves", "passes", "pass completion %", "accurate passes", "tackles", "interceptions", "clearances", "crosses", "long balls", "blocked shots"];
  function mcStats(body, f) {
    const home = (f.stats && f.stats.home) || [], away = (f.stats && f.stats.away) || [];
    if (!home.length) {
      const t = Date.parse(f.startTime) / 1000;
      body.append(el("div", { class: "card mc-card mc-countdown" },
        el("div", { class: "mc-card-title", text: mcIsDone(f) ? "No statistics for this match" : "Statistics start at kick-off" }),
        !isNaN(t) && !mcIsDone(f) ? el("div", { class: "title-lg", text: `${dayText(t)} · ${timeText(t)}` }) : null));
      return;
    }
    const byLabel = (list) => new Map(list.map((s) => [String(s.label || s.name).toLowerCase(), s]));
    const hm = byLabel(home), am = byLabel(away);
    const labels = [...hm.keys()].filter((k) => am.has(k));
    labels.sort((a, b) => {
      const ia = STAT_ORDER.indexOf(a), ib = STAT_ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    const num = (s) => parseFloat(String(s.value).replace(/[^\d.\-]/g, "")) || 0;
    const fmt = (label, s) => {
      const n = num(s);
      if (/%|possession/.test(label)) return (n <= 1 && !/possession/.test(label) ? Math.round(n * 100) : Math.round(n)) + "%";
      return String(s.value);
    };
    const { home: hc, away: ac } = mcColors(f);
    const card = el("div", { class: "card mc-card mc-stats" },
      el("div", { class: "mc-stats-head" }, art(f.home.logo, "logo", f.home.name), el("span", { class: "mc-card-title grow", text: "Team stats" }), art(f.away.logo, "logo", f.away.name)));
    for (const label of labels.slice(0, 24)) {
      const h = hm.get(label), a = am.get(label);
      const hv = num(h), av = num(a), total = hv + av || 1;
      const hb = el("span", { class: "mc-bar-fill home" }), ab = el("span", { class: "mc-bar-fill away" });
      hb.style.width = (hv / total) * 100 + "%";
      ab.style.width = (av / total) * 100 + "%";
      hb.style.background = hc; ab.style.background = ac;
      if (hv < av) hb.classList.add("dim"); else if (av < hv) ab.classList.add("dim");
      card.append(el("div", { class: "mc-stat" },
        el("div", { class: "mc-stat-row" }, el("strong", { text: fmt(label, h) }), el("span", { class: "mc-stat-label", text: statName(h.label || h.name) }), el("strong", { text: fmt(label, a) })),
        el("div", { class: "mc-bar" }, el("span", { class: "mc-bar-half home" }, hb), el("span", { class: "mc-bar-half away" }, ab))));
    }
    body.append(card);
  }

