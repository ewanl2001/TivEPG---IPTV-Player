  // ----- the screen -----
  function renderMatchCentre(panel) {
    panel.append(crumb([["Remote", () => navBack(closeMatchCentre)], ["Match centre", null]]));
    const f = mc.data;
    if (!f) {
      panel.append(el("p", { class: "empty", text: mc.error || "Loading the match…" }));
      return;
    }
    panel.append(mcHeader(f));
    const h = mc.highlight;
    if (h && h.clips && h.clips.length) {
      panel.append(el("div", { class: "card mc-card mc-highlights" },
        el("div", { class: "mc-card-title" }, hubPlayIcon(), " Highlights"),
        el("div", { class: "mc-hl-body" }, hlKitArt(h, "card"), el("div", { class: "mc-hl-sources" }, h.clips.map((c) => clipButtons(c, h))))));
    }
    const tabs = mcTabs(f);
    if (!mc.pickedTab || !tabs.some((t) => t.id === mc.tab)) mc.tab = mcDefaultTab(f, tabs);
    panel.append(el("div", { class: "mc-tabs" }, tabs.map((t) => {
      const b = el("button", { class: "mc-tab" + (t.id === mc.tab ? " active" : ""), type: "button", text: t.title });
      b.addEventListener("click", () => { mc.tab = t.id; mc.pickedTab = true; renderRemote(); });
      return b;
    })));
    const body = el("div", { class: "mc-body" });
    panel.append(body);
    ({ summary: mcSummary, stats: mcStats, scorecard: mcScorecard, lineups: mcLineups, table: mcTable, h2h: mcH2H })[mc.tab](body, f);
  }

  function mcTabs(f) {
    const tabs = [{ id: "summary", title: "Summary" }];
    const hasStats = f.stats && (f.stats.home || []).length;
    const matchTitle = mcIsLive(f) ? "Live" : mcIsDone(f) ? "Match" : "Stats";
    if (!f.cricket || !(f.cricket.scorecard || []).length) tabs.push({ id: "stats", title: hasStats || !f.cricket ? matchTitle : "Stats" });
    if (f.cricket && (f.cricket.scorecard || []).length) tabs.push({ id: "scorecard", title: "Scorecard" });
    if (f.lineups && ((f.lineups.home || []).length || (f.lineups.away || []).length)) tabs.push({ id: "lineups", title: "Lineups" });
    if (mcTableRows().length) tabs.push({ id: "table", title: /basketball|baseball|american football|hockey/.test(String(f.sport).toLowerCase()) ? "Standings" : "Table" });
    const adv = f.advanced || {};
    if ((adv.headToHead || []).length || Object.keys(adv.form || {}).length) tabs.push({ id: "h2h", title: "H2H & Form" });
    return tabs;
  }
  function mcDefaultTab(f, tabs) {
    const has = (id) => tabs.some((t) => t.id === id);
    if (f.cricket && mcIsLive(f) && !f.cricket.inBreak && has("scorecard")) return "scorecard";
    if (mcIsLive(f) && has("stats")) return "stats";
    if (mcIsDone(f) && has("lineups")) return "lineups";
    return "summary";
  }

  function mcHeader(f) {
    const { home: hc, away: ac } = mcColors(f);
    const head = el("div", { class: "mc-head" });
    head.style.setProperty("--home", hc);
    head.style.setProperty("--away", ac);
    const adv = f.advanced || {}, gi = adv.gameInfo || {};
    const round = gi.round ? (isNaN(gi.round) ? gi.round : `Matchweek ${gi.round}`) : (f.cricket && f.cricket.matchTitle) || "";
    head.append(el("div", { class: "mc-league" }, art(f.leagueLogo, "logo", f.league),
      el("span", { class: "grow", text: [f.league, round].filter(Boolean).join(" · ") })));

    const live = mcIsLive(f), done = mcIsDone(f), pre = !live && !done;
    // Cricket: each side's innings in cricket notation sits under its own name ("434/9d",
    // "114/3 (27.1 ov)"), the batting side's brighter.
    const cline = (side) => f.cricket && f.cricket[side] && f.cricket[side].scoreLine;
    const batting = f.cricket && String(f.cricket.battingTeamId || "");
    const team = (t, side) => el("div", { class: `mc-team ${side}` }, art(t.logo, "logo", t.name), el("div", { class: "mc-team-name", text: t.name }),
      f.cricket ? el("div", { class: "mc-cricket-line" + (batting && String(t.id) === batting ? " batting" : ""), text: cline(side) || "Yet to bat" }) : null);
    let middle;
    if (f.cricket) {
      middle = el("div", { class: "mc-mid" }, el("div", { class: "mc-vs", text: "v" }));
    } else if (pre) {
      const t = Date.parse(f.startTime) / 1000;
      middle = el("div", { class: "mc-mid" }, el("div", { class: "mc-kickoff", text: isNaN(t) ? "TBC" : timeText(t) }));
    } else {
      const s = f.score || {};
      middle = el("div", { class: "mc-mid" }, el("div", { class: "mc-score" },
        el("span", { text: String(s.home ?? 0) }), el("span", { class: "mc-dash", text: "–" }), el("span", { text: String(s.away ?? 0) })));
    }
    head.append(el("div", { class: "mc-board" }, team(f.home, "home"), middle, team(f.away, "away")));
    const statusCls = live ? (f.cricket && f.cricket.inBreak ? "mc-status brk" : "mc-status live") : "mc-status";
    head.append(el("div", { class: "mc-status-row" }, el("span", { class: statusCls, text: mcStatusText(f) })));
    if (f.cricket && (f.cricket.detail || f.cricket.summary)) head.append(el("div", { class: "mc-situation", text: f.cricket.detail || f.cricket.summary }));

    // Scorers under each side, the app's broadcast style.
    if (!f.cricket) {
      const goals = (f.events || f.timeline || []).filter((e) => ["goal", "pen", "og"].includes(evKind(e)));
      const col = (side) => el("div", { class: `mc-scorers ${side}` }, goals.filter((e) => {
        const s = sideOf(f, e);
        return evKind(e) === "og" ? s !== side && s : s === side;
      }).map((e) => el("div", { text: `${shortName(e.player)} ${e.time || ""}${evKind(e) === "pen" ? " (P)" : evKind(e) === "og" ? " (OG)" : ""}` })));
      if (goals.length) head.append(el("div", { class: "mc-scorer-row" }, col("home"), el("span", { class: "mc-ball", text: "⚽" }), col("away")));
    }
    if (mc.synced) head.append(el("div", { class: "mc-sync" }, el("span", { class: "mc-sync-dot" }),
      `Synced to their TV${mc.delay != null ? ` · ${Math.abs(mc.delay)}s ${mc.delay >= 0 ? "behind" : "ahead of"} the live data` : ""}`));
    return head;
  }

