  // ----- Header (HubLeagueHeader): crest, SPORT · N LIVE, name ▾, the places switch -----
  function hubHeader(tv) {
    const sp = remote.sports;
    const dest = sp.dest;
    const live = (sp.events || []).filter((e) => e.state === "live").length;
    const place = dest.code === "UPCOMING";
    const logo = dest.logo || (!place && (sp.events || []).find((e) => e.leagueLogo) || {}).leagueLogo;
    const crest = place ? el("span", { class: "hub-place-ico", "aria-hidden": "true" }, dest.code === "HIGHLIGHTS" ? hubPlayIcon() : hubCalendarIcon()) : hubCrest(logo, dest.name, "head");
    const eyebrow = (place ? "Sports Hub" : dest.sport || "Sports Hub").toUpperCase() + (live ? ` · ${live} LIVE` : "");
    const title = el("button", { class: "hub-title", type: "button", "aria-haspopup": "dialog" },
      el("span", { class: "hub-title-text", text: dest.label || dest.name }), el("span", { class: "hub-caret", text: "▾" }));
    title.addEventListener("click", () => { sp.picker = true; sp.pickQuery = ""; sp.pickSport = dest.sport || null; renderRemote(); });
    const up = el("button", { class: "hub-seg" + (place ? " on" : ""), type: "button", title: "Upcoming" },
      hubCalendarIcon(), el("span", { text: "Upcoming" }));
    up.addEventListener("click", () => hubOpen(UPCOMING_DEST));
    const hlOn = dest.code === "HIGHLIGHTS";
    const hl = el("button", { class: "hub-seg" + (hlOn ? " on" : ""), type: "button", title: "Highlights" },
      hubPlayIcon(), el("span", { text: "Highlights" }));
    hl.addEventListener("click", () => hubOpen(HIGHLIGHTS_DEST));
    return el("div", { class: "hub-head" },
      crest,
      el("div", { class: "hub-head-text" },
        el("div", { class: "hub-eyebrow" + (live ? " live" : ""), text: eyebrow }),
        title),
      el("div", { class: "hub-places" }, up, hl),
      tv ? el("div", { class: "hub-clock", text: new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) }) : null);
  }
  function hubCalendarIcon() {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.innerHTML = '<rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/>';
    return s;
  }

  function hubPlayIcon() {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.innerHTML = '<rect x="3" y="5" width="18" height="14" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>';
    return s;
  }

