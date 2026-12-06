  // ----- Summary: key events, then the match facts -----
  function mcSummary(body, f) {
    const evs = (f.timeline && f.timeline.length ? f.timeline : f.events || []).filter((e) => evKind(e) !== "other" || e.scoringPlay);
    if (f.cricket) {
      const c = f.cricket;
      const card = el("div", { class: "card mc-card" }, el("div", { class: "mc-card-title", text: "Match" }));
      if (c.playerOfMatch && c.playerOfMatch.name) card.append(mcFact("Player of the match", [c.playerOfMatch.name, c.playerOfMatch.team].filter(Boolean).join(" · ")));
      if (c.toss) card.append(mcFact("Toss", c.toss.replace(/\s+,/g, ",")));
      if (c.series) card.append(mcFact("Series", c.series));
      if (c.hoursOfPlay) card.append(mcFact("Hours of play", c.hoursOfPlay));
      if (card.children.length > 1) body.append(card);
      const notes = c.dayNotes || [];
      if (notes.length) body.append(el("div", { class: "card mc-card" }, el("div", { class: "mc-card-title", text: "Day by day" }),
        ...notes.map((n) => el("div", { class: "mc-note", text: n.replace(/^day (\d+)\s*-\s*/i, "Day $1 · ") }))));
    } else if (evs.length) {
      const sorted = evs.slice().sort((a, b) => (a.period || 0) - (b.period || 0) || minuteNum(a) - minuteNum(b));
      const list = el("div", { class: "mc-timeline" });
      let lastPeriod = null;
      for (const e of sorted) {
        if (lastPeriod !== null && e.period !== lastPeriod) list.append(el("div", { class: "mc-period", text: isSport(f, "soccer") && lastPeriod === 1 ? "Half time" : `End of period ${lastPeriod}` }));
        lastPeriod = e.period;
        const side = sideOf(f, e), kind = evKind(e);
        const icon = el("span", { class: `mc-ev-icon ${kind}`, text: EV_ICON[kind] });
        let main = e.player || e.type, sub = kind === "sub" ? (e.assist ? `off: ${e.assist}` : "") : kind === "goal" && e.assist ? `assist: ${e.assist}` : kind === "pen" ? "Penalty" : kind === "og" ? "Own goal" : "";
        if (kind === "sub" && !e.assist && e.description) {
          const m = String(e.description).match(/(.+?) replaces (.+?)[.,]/i);
          if (m) { main = m[1].replace(/^Substitution,?\s*[^.]*\.\s*/i, ""); sub = `off: ${m[2]}`; }
        }
        const text = el("div", { class: "mc-ev-text" }, el("div", { class: "mc-ev-main", text: main }), sub ? el("div", { class: "sub", text: sub }) : null);
        const score = e.homeScore != null && e.awayScore != null ? el("span", { class: "mc-ev-score", text: `${e.homeScore}–${e.awayScore}` }) : null;
        list.append(el("div", { class: `mc-ev ${side || "mid"}` },
          el("div", { class: "mc-ev-side home" }, side === "home" ? [text, score] : null),
          el("div", { class: "mc-ev-min" }, el("span", { text: e.time || "" }), icon),
          el("div", { class: "mc-ev-side away" }, side === "away" ? [score, text] : null)));
      }
      if (mcIsDone(f)) list.append(el("div", { class: "mc-period", text: "Full time" }));
      body.append(el("div", { class: "card mc-card" }, el("div", { class: "mc-card-title", text: "Key events" }), list));
    } else {
      body.append(el("p", { class: "empty", text: mcIsLive(f) || mcIsDone(f) ? "No key events yet." : "Key events appear here once it starts." }));
    }

    // Recent form strip (the app's summary carries it too)
    const form = (f.advanced || {}).form || {};
    const formRow = (t) => {
      const key = Object.keys(form).find((k) => String(t.id || "").endsWith(k));
      const list = key ? form[key] : null;
      return list && list.length ? el("div", { class: "mc-form-row" }, art(t.logo, "logo", t.name), el("span", { class: "grow mc-form-name", text: t.name }),
        el("span", { class: "mc-form" }, list.slice(0, 5).map((x) => el("span", { class: `mc-wdl ${x.result}`, text: x.result })))) : null;
    };
    const fr = [formRow(f.home), formRow(f.away)].filter(Boolean);
    if (fr.length) body.append(el("div", { class: "card mc-card" }, el("div", { class: "mc-card-title", text: "Form" }), ...fr));

    // Venue + match facts
    const gi = (f.advanced || {}).gameInfo || {}, v = gi.venue || {};
    const facts = [];
    if (v.name) facts.push(["Venue", [v.name, v.city].filter(Boolean).join(", ")]);
    if (v.capacity) facts.push(["Capacity", Number(v.capacity).toLocaleString()]);
    if (gi.attendance) facts.push(["Attendance", Number(gi.attendance).toLocaleString()]);
    const ref = (gi.officials || []).map((o) => (typeof o === "string" ? o : o.name)).filter(Boolean);
    if (ref.length) facts.push(["Referee", ref[0]]);
    if (f.cricket && f.cricket.venue && !v.name) facts.push(["Venue", f.cricket.venue]);
    const t = Date.parse(f.startTime) / 1000;
    const startWord = f.cricket ? (mcIsDone(f) ? "Played" : "Start of play") : mcIsDone(f) ? "Played" : "Kick-off";
    if (!isNaN(t)) facts.push([startWord, `${dayText(t)} · ${timeText(t)}`]);
    if (facts.length || v.thumb) {
      const card = el("div", { class: "card mc-card mc-venue" });
      if (v.thumb) card.append(art(v.thumb, "venue", v.name));
      card.append(...facts.map(([k, val]) => mcFact(k, val)));
      body.append(card);
    }
  }
  const shortDate = (iso) => {
    const d = new Date(String(iso || "").slice(0, 10) + "T12:00:00");
    if (isNaN(d)) return iso || "";
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) });
  };
  const mcFact = (k, v) => el("div", { class: "mc-fact" }, el("span", { class: "sub", text: k }), el("span", { text: v }));

