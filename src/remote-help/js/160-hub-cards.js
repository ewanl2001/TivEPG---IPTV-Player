  // ----- Cards (StunningFixtureCard) -----
  function hubCardTV(ev, showCrest) {
    const live = ev.state === "live", done = ev.state === "finished";
    const lead = hubLead(ev), trail = hubTrail(ev);
    const [a, b] = hubScores(ev);
    const card = el("button", { class: "fx fx-tv" + (live ? " live" : "") + (done ? " done" : "") + (hubPlaying(ev) ? " playing" : ""), type: "button" });
    if (ev.round) card.append(el("span", { class: "fx-notch", text: String(ev.round).toUpperCase() }));
    if (ev.tournament) {
      card.append(el("div", { class: "fx-tourn" },
        el("div", { class: "fx-tourn-name", text: ev.home || ev.league }),
        el("div", { class: "fx-tourn-sub" }, live ? el("span", { class: "fx-chip live", text: hubClock(ev) }) : done ? el("span", { class: "fx-chip", text: hubDone(ev) }) : el("span", { text: `${dayText(ev.kickoff)} · ${timeText(ev.kickoff)}` }))));
    } else {
      const win = (x, y) => done && x !== undefined && y !== undefined && x > y;
      card.append(
        el("div", { class: "fx-side lead" + (win(a, b) ? " win" : "") }, el("span", { class: "fx-name", text: lead.name }), hubCrest(lead.logo, lead.name, "team")),
        el("div", { class: "fx-centre" },
          live || done ? [
            el("span", { class: "fx-chip" + (live ? " live" : ""), text: live ? hubClock(ev) : hubDone(ev) }),
            a !== undefined ? el("div", { class: "fx-score" }, el("span", { text: String(a) }), el("span", { class: "dash", text: "-" }), el("span", { text: String(b) })) : null,
          ] : [
            ev.awayFirst ? el("span", { class: "fx-at", text: "@" }) : null,
            el("div", { class: "fx-time", text: timeText(ev.kickoff) }),
            hubSoon(ev) ? el("div", { class: "fx-when", text: hubSoon(ev) }) : null,
          ]),
        el("div", { class: "fx-side trail" + (win(b, a) ? " win" : "") }, hubCrest(trail.logo, trail.name, "team"), el("span", { class: "fx-name", text: trail.name })));
    }
    if (showCrest) card.append(el("div", { class: "fx-bay" }, hubCrest(ev.leagueLogo, ev.league, "bay")));
    if (hubPlaying(ev)) card.append(el("span", { class: "fx-on", text: "On their TV" }));
    card.addEventListener("click", () => openSportsEvent(ev));
    return card;
  }

  function hubCardPhone(ev, showLeague) {
    const live = ev.state === "live", done = ev.state === "finished";
    const lead = hubLead(ev), trail = hubTrail(ev);
    const [a, b] = hubScores(ev);
    const rail = el("div", { class: "fx-rail" },
      live ? [el("span", { class: "fx-live", text: "LIVE" }), hubClock(ev) !== "LIVE" ? el("span", { class: "fx-clock", text: hubClock(ev) }) : el("span", { class: "fx-dot" })]
        : done ? [el("span", { class: "fx-ft", text: "FT" }), el("span", { class: "fx-date", text: new Date(ev.kickoff * 1000).toLocaleDateString(undefined, { day: "numeric", month: "short" }) })]
          : el("span", { class: "fx-ko", text: timeText(ev.kickoff) }));
    const row = (t, s, o) => {
      const win = done && s !== undefined && o !== undefined && s > o;
      return el("div", { class: "fx-team" + (win ? " win" : "") + (done && !win ? " lost" : "") },
        el("span", { class: "fx-disc" }, hubCrest(t.logo, t.name, "phone")),
        el("span", { class: "fx-name", text: t.name }),
        (live || done) && s !== undefined ? el("span", { class: "fx-pts", text: String(s) }) : null);
    };
    const teams = ev.tournament
      ? el("div", { class: "fx-teams" }, el("div", { class: "fx-team" }, el("span", { class: "fx-disc" }, hubCrest(ev.leagueLogo, ev.league, "phone")), el("span", { class: "fx-name", text: ev.home || ev.league })),
        ev.round ? el("div", { class: "fx-tourn-line", text: String(ev.round).toUpperCase() }) : null)
      : el("div", { class: "fx-teams" }, row(lead, a, b), el("div", { class: "fx-rule" }), row(trail, b, a));
    const leagueBits = showLeague
      ? [hubCrest(ev.leagueLogo, ev.league, "xs"), el("span", { class: "fx-league", text: ev.league }), ev.round && !ev.tournament ? el("span", { class: "fx-round", text: "· " + String(ev.round).toUpperCase() }) : null]
      : ev.round && !ev.tournament ? [el("span", { class: "fx-league", text: String(ev.round) })] : [];
    const card = el("button", { class: "fx fx-ios" + (live ? " live" : "") + (done ? " done" : "") + (hubPlaying(ev) ? " playing" : ""), type: "button" },
      el("div", { class: "fx-main" }, rail, teams),
      el("div", { class: "fx-bar" },
        el("span", { class: "fx-bar-left" }, leagueBits),
        el("span", { class: "fx-bar-right" }, hubPlaying(ev) ? el("span", { class: "fx-on", text: "On their TV" }) : null,
          live ? null : el("span", { text: done ? new Date(ev.kickoff * 1000).toLocaleDateString(undefined, { weekday: "short" }) : hubShortDate(ev.kickoff) }),
          el("span", { class: "fx-chev", text: "›" }))));
    card.addEventListener("click", () => openSportsEvent(ev));
    return card;
  }

