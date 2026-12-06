  // ----- the screen -----
  function renderRemoteSports(panel) {
    const sp = remote.sports;
    const groups = (snapshot.sports || {}).groups || [];
    if (!groups.length) { panel.append(el("p", { class: "empty", text: "Their Sports Hub hasn't loaded yet." })); return; }
    if (!sp.dest) { setTimeout(hubEnsure, 0); sp.dest = UPCOMING_DEST; }
    const tv = hubIsTV();
    const hub = applyHubTheme(el("div", { class: "hub " + (tv ? "hub-tv" : "hub-ios") }));
    panel.append(hub);

    if (sp.event) { hubEventPage(hub, tv); return; }

    // Ticker, header and the shelf stay pinned under the app bar while the list scrolls.
    const top = el("div", { class: "hub-top" });
    hub.append(top);
    if (hubSetting("sportsHubShowLiveTicker", true) !== false && sp.ticker && sp.ticker.length) top.append(hubTicker(sp.ticker));
    top.append(hubHeader(tv));
    if (sp.dest.code === "HIGHLIGHTS") { renderHighlights(hub, tv); if (sp.picker) hub.append(hubPicker(tv)); return; }
    const dest = sp.dest;
    const evs = sp.events;
    const hasTable = !!(sp.table && hubTableGroups(sp.table).length);

    // The shelf: Upcoming filters by sport; a competition has Fixtures / Results (and on the
    // phone, Table, which the TV layout keeps beside the list instead).
    if (dest.code === "UPCOMING") {
      const sports = [...new Set((evs || []).map(hubSportName).filter(Boolean))];
      if (sports.length > 1) {
        const strip = el("div", { class: "hub-shelf hub-chips" });
        for (const s of ["All", ...sports]) {
          const b = el("button", { class: "hub-chip" + (sp.filter === s ? " on" : ""), type: "button", text: s });
          b.addEventListener("click", () => { sp.filter = s; renderRemote(); });
          strip.append(b);
        }
        top.append(strip);
      }
    } else {
      const tabs = [["fixtures", hubIsAmerican({ league: dest.code, sport: dest.sport }) ? "Schedule" : "Fixtures"], ["results", "Results"]];
      if (!tv && hasTable) tabs.push(["table", /basketball|baseball|american|hockey/i.test(dest.sport || "") ? "Standings" : "Table"]);
      const shelf = el("div", { class: "hub-shelf hub-tabs", role: "tablist" });
      for (const [id, title] of tabs) {
        const b = el("button", { class: "hub-tab" + (sp.view === id ? " on" : ""), type: "button", role: "tab", "aria-selected": sp.view === id ? "true" : "false", text: title });
        b.addEventListener("click", () => {
          const reload = (id === "results") !== (sp.view === "results");
          sp.view = id;
          if (reload) { sp.events = null; hubOpen(dest); } else renderRemote();
        });
        shelf.append(b);
      }
      top.append(shelf);
    }

    const body = el("div", { class: "hub-body" + (tv && hasTable ? " with-table" : "") });
    hub.append(body);
    const list = el("div", { class: "hub-list" });
    body.append(list);
    if (tv && hasTable) {
      body.append(el("aside", { class: "hub-side" },
        el("div", { class: "hub-side-head", text: /basketball|baseball|american|hockey/i.test(dest.sport || "") ? "Standings" : "Table" }),
        hubTableEl(sp.table, window.innerWidth < 1300)));
    }

    if (sp.view === "table" && !tv && dest.code !== "UPCOMING") {
      if (hasTable) list.append(hubTableEl(sp.table, false));
      else list.append(hubEmpty(sp.tableTried ? "No table for this competition." : "Loading the table…"));
    } else {
      hubFixtureList(list, tv, hasTable);
    }

    if (sp.picker) hub.append(hubPicker(tv));
  }

  const hubSportName = (ev) => {
    const s = String(ev.sport || "").trim();
    if (!s) return "";
    if (/soccer/i.test(s)) return "Football";
    if (/^football$/i.test(s) || /american football/i.test(s)) return "American Football";
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const hubEmpty = (text, sub) => el("div", { class: "hub-empty" },
    el("div", { class: "hub-empty-title", text }), sub ? el("div", { class: "hub-empty-sub", text: sub }) : null);

  function hubFixtureList(list, tv, hasTable) {
    const sp = remote.sports;
    const dest = sp.dest;
    if (!sp.events) { list.append(hubSkeleton(tv)); return; }
    let evs = sp.events;
    const upcoming = dest.code === "UPCOMING";
    if (upcoming) { if (sp.filter && sp.filter !== "All") evs = evs.filter((e) => hubSportName(e) === sp.filter); }
    else if (sp.view === "results") evs = evs.filter((e) => e.state === "finished");
    else evs = evs.filter((e) => e.state !== "finished");
    if (!evs.length) {
      list.append(hubEmpty(upcoming ? "Nothing live or coming up" : sp.view === "results" ? "No recent results" : "No fixtures this week",
        upcoming ? "Live now and the next 24 hours, from every competition in their hub." : null));
      return;
    }
    // The crest bay / league line shows when the list spans competitions, as in the app.
    const many = upcoming || dest.all || !dest.competition && new Set(evs.map((e) => e.league)).size > 1;
    const showCrest = tv ? !hasTable || many : many;
    let head = "";
    for (const ev of evs) {
      // Upcoming keeps the app's own groups (and order); a competition goes live, then by day.
      const h = upcoming && ev.group ? ev.group : ev.state === "live" ? "Live now" : dayText(ev.kickoff);
      if (h !== head) {
        head = h;
        const isLive = /^live/i.test(h);
        list.append(el("div", { class: "hub-day" + (isLive ? " live" : "") },
          isLive ? el("span", { class: "hub-pulse" }) : null, el("span", { text: h })));
      }
      list.append(tv ? hubCardTV(ev, showCrest) : hubCardPhone(ev, showCrest));
      if (ev.highlight && ev.highlight.clips && ev.highlight.clips.length) {
        const b = el("button", { class: "hl-result-btn", type: "button" }, hubPlayIcon(), el("span", { text: "Highlights" }),
          el("span", { class: "hl-result-src", text: ev.highlight.clips[0].label || "" }));
        b.addEventListener("click", () => openClipSheet(ev.highlight));
        list.append(b);
      }
    }
  }

  function hubSkeleton(tv) {
    const box = el("div", { class: "hub-skeleton" });
    box.append(el("div", { class: "hub-day sk" }, el("span", { class: "sk-bar w1" })));
    for (let i = 0; i < (tv ? 4 : 5); i++) box.append(el("div", { class: "fx " + (tv ? "fx-tv" : "fx-ios") + " sk-card" }));
    return box;
  }

