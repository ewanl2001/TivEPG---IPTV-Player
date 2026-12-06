  // ----- Ticker (LiveScoreStrip): today's whole card, on a belt -----
  function hubTicker(events) {
    const today = new Date().toDateString();
    const day = events.filter((e) => e.state === "live" || new Date(e.kickoff * 1000).toDateString() === today);
    if (!day.length) return null;
    const rank = (e) => (e.state === "live" ? 0 : e.state === "upcoming" ? 1 : 2);
    day.sort((a, b) => rank(a) - rank(b) || a.kickoff - b.kickoff);
    const live = day.filter((e) => e.state === "live").length;
    const chips = () => {
      const out = [];
      let league = "";
      for (const e of day.slice(0, 40)) {
        if (e.league !== league) {
          league = e.league;
          out.push(el("span", { class: "tk-league" }, hubCrest(e.leagueLogo, e.league, "xs"), el("span", { text: e.league })));
        }
        const [a, b] = hubScores(e);
        const lead = hubLead(e), trail = hubTrail(e);
        const chip = e.tournament
          ? el("button", { class: "tk-chip", type: "button", tabindex: "-1" }, el("span", { class: "tk-team", text: e.home || e.league }),
            e.state === "live" ? el("span", { class: "tk-clock", text: "LIVE" }) : e.state === "finished" ? el("span", { class: "tk-ft", text: "FINAL" }) : el("span", { class: "tk-time", text: timeText(e.kickoff) }))
          : el("button", { class: "tk-chip" + (e.state === "live" ? " live" : ""), type: "button", tabindex: "-1" },
          el("span", { class: "tk-team", text: shortTeam(lead.name) }),
          e.state === "upcoming" ? el("span", { class: "tk-time", text: timeText(e.kickoff) })
            : el("span", { class: "tk-score", text: `${a ?? ""}–${b ?? ""}` }),
          el("span", { class: "tk-team", text: shortTeam(trail.name) }),
          e.state === "live" ? el("span", { class: "tk-clock", text: hubClock(e) })
            : e.state === "finished" ? el("span", { class: "tk-ft", text: hubDone(e) }) : null);
        chip.addEventListener("click", () => openSportsEvent(e, "UPCOMING"));
        out.push(chip);
      }
      return out;
    };
    const lane = el("div", { class: "tk-lane" }, el("div", { class: "tk-run" }, chips()), el("div", { class: "tk-run", "aria-hidden": "true" }, chips()));
    lane.style.setProperty("--tk-dur", Math.max(30, day.length * 5) + "s");
    return el("div", { class: "hub-ticker" },
      el("div", { class: "tk-badge" + (live ? " live" : "") }, live ? el("span", { class: "hub-pulse" }) : null, el("span", { text: live ? `${live} LIVE` : "TODAY" })),
      el("div", { class: "tk-window" }, lane));
  }
  const shortTeam = (n) => {
    const s = String(n || "");
    return s.length > 14 && s.includes(" ") ? s.split(" ").filter((w) => !/^(fc|afc|cf|sc)$/i.test(w)).slice(0, 2).join(" ") : s;
  };

