  // ----- A match: the hero, Match centre, then where to watch it -----
  function hubEventPage(hub, tv) {
    const sp = remote.sports;
    const ev = sp.event;
    const dest = sp.dest || UPCOMING_DEST;
    const back = el("button", { class: "hub-back", type: "button", text: "‹ " + (dest.label || dest.name) });
    back.addEventListener("click", () => navBack(() => { sp.event = null; sp.channels = null; renderRemote(); }));
    const live = ev.state === "live", done = ev.state === "finished";
    const lead = hubLead(ev), trail = hubTrail(ev);
    const [a, b] = hubScores(ev);
    const side = (t, cls) => el("div", { class: "hx-team " + cls }, hubCrest(t.logo, t.name, "big"), el("div", { class: "hx-name", text: t.name }));
    const mid = el("div", { class: "hx-mid" },
      live || done ? [el("span", { class: "fx-chip" + (live ? " live" : ""), text: live ? hubClock(ev) : hubDone(ev) }),
        a !== undefined ? el("div", { class: "hx-score", text: `${a} - ${b}` }) : null]
        : [el("div", { class: "hx-time", text: timeText(ev.kickoff) }), el("div", { class: "hx-when", text: dayText(ev.kickoff) })]);
    const mcBtn = el("button", { class: "btn small hx-mc", type: "button", text: "Match centre ›" });
    mcBtn.addEventListener("click", () => openMatchCentre(ev.id, { code: sp.eventCode || dest.code, league: ev.league }));
    hub.append(el("div", { class: "hub-head hub-head-back" }, back));
    hub.append(el("div", { class: "hx" },
      el("div", { class: "hx-league" }, hubCrest(ev.leagueLogo, ev.league, "xs"), el("span", { text: ev.league + (ev.round ? " · " + ev.round : "") })),
      ev.tournament ? el("div", { class: "hx-row" }, el("div", { class: "hx-tourn", text: ev.home || ev.league }), mid)
        : el("div", { class: "hx-row" }, side(lead, "lead"), mid, side(trail, "trail")),
      el("div", { class: "hx-actions" }, mcBtn)));

    const watch = el("div", { class: "hub-watch" }, el("div", { class: "hub-day" }, el("span", { text: "Watch" })));
    hub.append(watch);
    if (!sp.channels) { watch.append(hubEmpty("Finding the channels showing it…")); return; }
    if (!sp.channels.length) { watch.append(hubEmpty("None of their channels are showing this one.")); return; }
    watch.append(el("p", { class: "hint", text: "Best match first, the same list as Watch in their Sports Hub. It plays full screen on their TV." }));
    watch.append(...bySource(sp.channels, (c) => channelRow(c, { fixture: ev.id, code: sp.eventCode || dest.code }), "list", true));
  }

  // ----- Table -----
  function hubTableGroups(t) {
    if (!t) return [];
    if (t.groups && t.groups.length) return t.groups.filter((g) => g.table && g.table.length);
    return t.table && t.table.length ? [{ name: "", table: t.table }] : [];
  }
  function hubTableEl(t, compact) {
    const groups = hubTableGroups(t);
    const box = el("div", { class: "hub-table" + (compact ? " compact" : "") });
    const noDraws = groups.every((g) => g.table.every((r) => !r.drawn));
    const soccer = /soccer|football/i.test(t.sport || "") && !/american/i.test(t.sport || "");
    for (const g of groups) {
      const rows = g.table.map((r) => el("tr", {},
        el("td", { class: "rk", text: String(r.rank) }),
        el("td", { class: "team" }, el("div", { class: "team-in" }, hubCrest(r.team.logo, r.team.name, "row"), el("span", { text: r.team.name }))),
        el("td", { text: String(r.played) }),
        compact ? null : [el("td", { text: String(r.won) }), noDraws ? null : el("td", { text: String(r.drawn) }), el("td", { text: String(r.lost) })],
        el("td", { text: (r.goalsDiff > 0 ? "+" : "") + Math.round(r.goalsDiff || 0) }),
        el("td", { class: "pts", text: String(r.points) })));
      box.append(el("div", { class: "hub-table-group" },
        g.name ? el("div", { class: "hub-table-name", text: g.name }) : null,
        el("table", {},
          el("thead", {}, el("tr", {}, el("th", { class: "rk", text: "#" }), el("th", { class: "team", text: "Team" }), el("th", { text: "P" }),
            compact ? null : [el("th", { text: "W" }), noDraws ? null : el("th", { text: "D" }), el("th", { text: "L" })],
            el("th", { text: soccer ? "GD" : "+/-" }), el("th", { class: "pts", text: "Pts" }))),
          el("tbody", {}, rows))));
    }
    return box;
  }

