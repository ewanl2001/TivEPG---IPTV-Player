  // ---------- Guide: the Apple TV guide, without its player ----------
  // Category pills across the top (the drawer's categories, in their order), then the grid:
  // channel column on the left, half-hour time header, programme cells laid out by time, the
  // "on now" card in the guide's accent and a now-line. Scrolls both ways. Wears their guide
  // theme. Browsing never changes their screen; a programme's Watch puts the channel on.
  const EPG_THEMES = {
    midnight: ["#232B3D", "#161B29", "#161922", "#0D0F16", "#298FFF", "#0F61F5", "#0D42D1", "#4DCCFF", "#0D1426", "#141F33"],
    midnightDeep: ["#1A2138", "#0F1424", "#141930", "#0A0D1A", "#4C6FFF", "#3454E8", "#2138B8", "#8FA5FF", "#080B18", "#111730"],
    blackout: ["#0A0A0B", "#050506", "#060607", "#020203", "#2E3137", "#22252A", "#17191D", "#E9ECF0", "#000000", "#0A0A0C"],
    night: ["#2A2420", "#1C1815", "#1E1A17", "#141110", "#8A5F2E", "#6E4A22", "#52361A", "#C0925A", "#141110", "#1F1A16"],
    slate: ["#414247", "#2C2D31", "#313236", "#202124", "#7A7F87", "#656A72", "#52565D", "#DADDE2", "#26272B", "#33343A"],
    obsidian: ["#1E1F22", "#131416", "#17181A", "#0E0F10", "#4A505A", "#3A3F47", "#2C3037", "#8A939D", "#0E0F11", "#191A1D"],
    onyxAmber: ["#221F1B", "#141210", "#191714", "#0E0D0B", "#D9932F", "#B8761E", "#8F5A14", "#E8B45E", "#0D0B09", "#181512"],
    deepTeal: ["#17262B", "#0D181C", "#111C20", "#091214", "#2FB6C4", "#1E8E9C", "#146A76", "#5FD3DE", "#081316", "#0F2126"],
    forest: ["#1E2A22", "#121A15", "#16201A", "#0C120F", "#4E8F63", "#3B7150", "#2A533A", "#8FC9A1", "#0A120D", "#131F17"],
    aubergine: ["#241C2E", "#15101C", "#1B1522", "#0F0B15", "#B067A8", "#8C4E85", "#693A64", "#C98BC2", "#0E0A14", "#1A1424"],
  };
  function applyEPGTheme(node) {
    const t = EPG_THEMES[hubSetting("epgTheme", "midnight")] || EPG_THEMES.midnight;
    const names = ["surf1", "surf2", "end1", "end2", "live1", "live2", "live3", "accent", "head1", "head2"];
    names.forEach((n, i) => node.style.setProperty("--e-" + n, t[i]));
    return node;
  }
  const GUIDE_HOURS = 8;
  function guideWindow() {
    const now = Date.now() / 1000;
    const from = Math.floor(now / 1800) * 1800 - 1800;     // the half hour before the last one
    return { from, to: from + GUIDE_HOURS * 3600 };
  }
  const guideMQ = window.matchMedia("(min-width: 700px)");
  const guideIsGrid = () => guideMQ.matches;
  guideMQ.addEventListener("change", () => {
    if (currentTab === "remote" && remote.mode === "guide" && !mc.open && !busy("tab-remote")) renderRemote();
  });
  const guidePxPerMin = () => (window.matchMedia("(min-width: 900px)").matches ? 7 : 4.5);

  function guideCategoriesFlat(g) {
    const out = [], seen = new Set();
    for (const grp of g.groups || []) for (const c of grp.items) if (!seen.has(c.key)) { seen.add(c.key); out.push(c); }
    return out;
  }

  function renderRemoteGuide(panel) {
    const g = remote.guide;
    if (!g.groups) { panel.append(el("p", { class: "empty", text: "Loading their guide…" })); if (g.groups === null) loadGuideGroups(); g.groups = g.groups || undefined; return; }
    const cats = guideCategoriesFlat(g);
    if (!cats.length) { panel.append(el("p", { class: "empty", text: "No TV channel categories are switched on." })); return; }
    // Opens on their first category, as the guide does.
    if (!g.category) {
      panel.append(el("p", { class: "empty", text: "Loading their guide…" }));
      g.channels = null;
      setTimeout(() => { if (!g.category) openGuideCategory(cats[0], false); }, 0);
      return;
    }

    const shell = applyEPGTheme(el("div", { class: "epg" }));
    panel.append(shell);
    shell.append(filterBox("Search all channels"));

    const q = g.filter.trim().toLowerCase();
    if (q.length >= 2) {
      const list = el("div", { class: "list" });
      const res = g.searchFor === q ? g.search : null;
      if (!res) list.append(el("p", { class: "empty", text: "Searching their channels…" }));
      else if (res.error) list.append(el("p", { class: "empty", text: res.error }));
      else if (!res.channels.length) list.append(el("p", { class: "empty", text: "No channels match." }));
      else list.append(...bySource(res.channels, (c) => channelRow(c), "group-stack"));
      if (res && res.more) list.append(el("p", { class: "hint", text: "Showing the first 80. Type more of the name to narrow it down." }));
      shell.append(list);
      return;
    }

    // Category: a drop-down (the guide's category drawer). Scrolls; each playlist's group
    // folds away so a long list can be skipped; remembers which groups are folded.
    const curGroup = (g.groups || []).find((grp) => grp.items.some((c) => c.key === g.category.key));
    const catBtn = el("button", { class: "epg-cat-btn" + (g.catMenu ? " open" : ""), type: "button", "aria-haspopup": "listbox", "aria-expanded": g.catMenu ? "true" : "false" },
      el("span", { class: "epg-cat-text" },
        curGroup ? el("span", { class: "epg-cat-group", text: curGroup.title }) : null,
        el("span", { class: "epg-cat-name", text: g.category.name })),
      el("span", { class: "epg-cat-caret", text: "▾" }));
    catBtn.addEventListener("click", () => { g.catMenu = !g.catMenu; g.catQuery = ""; g.catScroll = null; g.catFocus = false; renderRemote(); });
    shell.append(catBtn);
    if (g.catMenu) document.body.append(guideCategoryMenu(g));
    // The picked programme: title, time, channel and Watch.
    if (g.picked) shell.append(guidePickedCard(g.picked));

    if (!g.channels) { shell.append(el("div", { class: guideIsGrid() ? "epg-grid loading" : "", }, el("p", { class: "empty", text: "Loading channels and what's on…" }))); return; }
    if (!g.channels.length) { shell.append(el("p", { class: "empty", text: "No channels in this category." })); return; }
    // Big screens (iPad, computer): the TV guide grid. Phones: a list with now and next,
    // channel names allowed to wrap so long ones stay readable.
    if (guideIsGrid()) shell.append(guideGrid(g));
    else shell.append(el("div", { class: "gl" }, g.channels.map((c) => guideListRow(c))));
  }

  const guideClosed = (() => { try { return new Set(JSON.parse(localStorage.getItem("rh-guide-closed") || "[]")); } catch (_) { return new Set(); } })();
  const saveGuideClosed = () => { try { localStorage.setItem("rh-guide-closed", JSON.stringify([...guideClosed])); } catch (_) {} };
  function guideCategoryMenu(g) {
    const close = () => { g.catMenu = false; renderRemote(); };
    const scrim = el("div", { class: "epg-cat-scrim" });
    scrim.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    scrim.addEventListener("click", (e) => { if (e.target === scrim) close(); });
    const q = (g.catQuery || "").trim().toLowerCase();
    const find = el("input", { class: "search", placeholder: "Find a category", value: g.catQuery || "", "aria-label": "Find a category" });
    find.dataset.catfind = "1";
    find.addEventListener("input", () => { g.catQuery = find.value; g.catFocus = true; renderRemote(); });
    const groups = (g.groups || []).map((grp) => ({ grp, items: grp.items.filter((c) => !q || c.name.toLowerCase().includes(q)) })).filter((x) => x.items.length);
    const allOpen = groups.every(({ grp }) => !guideClosed.has(grp.id));
    const toggleAll = el("button", { class: "btn small", type: "button", text: allOpen ? "Collapse all" : "Expand all" });
    toggleAll.addEventListener("click", () => {
      for (const { grp } of groups) allOpen ? guideClosed.add(grp.id) : guideClosed.delete(grp.id);
      saveGuideClosed(); renderRemote();
    });
    const x = el("button", { class: "btn small icon", type: "button", "aria-label": "Close", text: "✕" });
    x.addEventListener("click", close);
    const list = el("div", { class: "epg-cat-list", role: "listbox" });
    if (!groups.length) list.append(el("p", { class: "empty", text: "No categories match." }));
    for (const { grp, items } of groups) {
      const open = q ? true : !guideClosed.has(grp.id);
      const head = el("button", { class: "epg-cat-head" + (open ? " open" : ""), type: "button", "aria-expanded": open ? "true" : "false" },
        el("span", { class: "chev" + (open ? " open" : ""), text: "›" }),
        el("span", { class: "grow", text: grp.title }),
        el("span", { class: "subtab-badge", text: String(items.length) }));
      head.addEventListener("click", () => { guideClosed.has(grp.id) ? guideClosed.delete(grp.id) : guideClosed.add(grp.id); saveGuideClosed(); renderRemote(); });
      list.append(head);
      if (!open) continue;
      for (const c of items) {
        const on = c.key === g.category.key;
        const row = el("button", { class: "epg-cat-row" + (on ? " on" : ""), type: "button", role: "option", "aria-selected": on ? "true" : "false" },
          el("span", { class: "grow", text: c.name }), on ? el("span", { class: "epg-cat-tick", text: "✓" }) : null);
        row.addEventListener("click", () => { g.catMenu = false; if (!on) { g.scroll = null; g.picked = null; openGuideCategory(c); } else renderRemote(); });
        list.append(row);
      }
    }
    const saved = g.catScroll;
    requestAnimationFrame(() => {
      if (saved != null) list.scrollTop = saved;
      else { const on = list.querySelector(".on"); if (on) on.scrollIntoView({ block: "center" }); }
      if (g.catQuery !== undefined && document.activeElement !== find && g.catFocus) find.focus();
    });
    list.addEventListener("scroll", () => { g.catScroll = list.scrollTop; }, { passive: true });
    find.addEventListener("focus", () => { g.catFocus = true; });
    find.addEventListener("blur", () => { g.catFocus = false; });
    const keepCaret = g.catFocus;
    if (keepCaret) requestAnimationFrame(() => { find.focus(); find.setSelectionRange(find.value.length, find.value.length); });
    scrim.append(el("div", { class: "epg-cat-menu" },
      el("div", { class: "epg-cat-menu-head" }, el("strong", { text: "Categories" }), toggleAll, x),
      find, list));
    return scrim;
  }

  // A phone guide row: logo, the name (wraps to two lines), what's on now with its progress
  // and end time, next on one line, and a round ▶ instead of a wide Watch button so the text
  // gets the width.
  function guideListRow(c) {
    const on = isOnScreen(c.server + "|" + c.channel);
    const play = el("button", { class: "gl-play" + (on ? " on" : ""), type: "button",
      "aria-label": on ? `${c.name} is playing` : `Watch ${c.name}`, title: on ? "Playing" : "Watch" });
    play.append(on ? el("span", { class: "gl-eq", "aria-hidden": "true" }, el("i"), el("i"), el("i")) : el("span", { class: "gl-tri", "aria-hidden": "true" }));
    play.addEventListener("click", () => run("playChannel", { server: c.server, channel: c.channel, ...guideSpot() }, play).then(() => setTimeout(pollPlayer, 1500)));
    const now = Date.now() / 1000;
    let bar = null;
    if (c.nowStart && c.nowEnd) {
      const fill = el("span", { class: "gl-fill" });
      fill.style.width = Math.max(0, Math.min(100, ((now - c.nowStart) / (c.nowEnd - c.nowStart)) * 100)) + "%";
      bar = el("span", { class: "gl-bar" }, fill);
    }
    return el("div", { class: "gl-row" + (on ? " playing" : "") },
      art(c.image, "logo", c.name),
      el("div", { class: "gl-main" },
        el("div", { class: "gl-name" }, el("span", { class: "gl-name-text", text: c.name }),
          c.catchup ? el("span", { class: "catchup-ico", role: "img", title: "Catch-up", "aria-label": "Catch-up" }) : null),
        c.now
          ? el("div", { class: "gl-now" }, el("span", { class: "gl-now-title", text: c.now }))
          : el("div", { class: "gl-none", text: "No guide information" }),
        bar || c.nowEnd ? el("div", { class: "gl-meta" }, bar, c.nowEnd ? el("span", { class: "gl-left", text: minsLeft(c.nowEnd) }) : null) : null,
        c.next ? el("div", { class: "gl-next" }, el("span", { class: "gl-next-time", text: timeText(c.nextStart) }), el("span", { class: "gl-next-title", text: c.next })) : null),
      play);
  }
  function minsLeft(end) {
    const m = Math.max(0, Math.round((end - Date.now() / 1000) / 60));
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m left` : `${m}m left`;
  }

  function guidePickedCard(p) {
    const now = Date.now() / 1000;
    const live = p.s <= now && p.e > now;
    const on = isOnScreen(p.c.server + "|" + p.c.channel);
    const watch = el("button", { class: "btn small " + (on ? "btn-playing" : "btn-white"), type: "button", text: on ? "Playing" : live || !p.t ? "▶ Watch" : "▶ Watch channel" });
    watch.addEventListener("click", () => run("playChannel", { server: p.c.server, channel: p.c.channel, ...guideSpot() }, watch).then(() => setTimeout(pollPlayer, 1500)));
    const close = el("button", { class: "btn small icon", type: "button", "aria-label": "Close", text: "✕" });
    close.addEventListener("click", () => { remote.guide.picked = null; renderRemote(); });
    return el("div", { class: "epg-picked" + (live ? " live" : "") },
      art(p.c.image, "logo", p.c.name),
      el("div", { class: "grow" },
        el("div", { class: "epg-picked-title", text: p.t || p.c.name }),
        el("div", { class: "sub" },
          live ? el("span", { class: "live-dot", text: "LIVE" }) : null,
          (live ? " " : "") + (p.s ? `${dayText(p.s) === "Today" ? "" : dayText(p.s) + " · "}${timeText(p.s)}–${timeText(p.e)} · ` : "") + p.c.name)),
      watch, close);
  }

  function guideGrid(g) {
    const w = g.window || guideWindow();
    const ppm = guidePxPerMin();
    const width = ((w.to - w.from) / 60) * ppm;
    const now = Date.now() / 1000;
    const x = (t) => ((Math.max(w.from, Math.min(w.to, t)) - w.from) / 60) * ppm;

    const scroller = el("div", { class: "epg-grid" });
    const inner = el("div", { class: "epg-inner" });
    inner.style.width = `calc(var(--epg-chan) + ${width}px)`;

    // Time header (sticky top), with the corner (sticky both).
    const head = el("div", { class: "epg-head" });
    const corner = el("div", { class: "epg-corner", text: dayText(now) });
    const times = el("div", { class: "epg-times" });
    times.style.width = width + "px";
    for (let t = w.from; t < w.to; t += 1800) {
      const tick = el("span", { class: "epg-tick", text: timeText(t) });
      tick.style.left = x(t) + "px";
      tick.style.width = 30 * ppm + "px";
      times.append(tick);
    }
    head.append(corner, times);
    inner.append(head);

    const body = el("div", { class: "epg-body" });
    for (const c of g.channels) {
      const row = el("div", { class: "epg-row" });
      const chan = el("button", { class: "epg-chan" + (isOnScreen(c.server + "|" + c.channel) ? " playing" : ""), type: "button", title: c.name },
        art(c.image, "logo", c.name),
        el("span", { class: "epg-chan-name" }, el("span", { class: "chan-text", text: c.name }),
          c.catchup ? el("span", { class: "catchup-ico", role: "img", "aria-label": "Catch-up" }) : null));
      chan.addEventListener("click", () => { g.picked = { c, t: c.now || "", s: c.nowStart, e: c.nowEnd }; renderRemote(); });
      const lane = el("div", { class: "epg-lane" });
      lane.style.width = width + "px";
      const progs = c.progs || [];
      if (!progs.length) {
        const cell = el("button", { class: "epg-cell empty-cell", type: "button", text: "No information available" });
        cell.style.left = "0px"; cell.style.width = width + "px";
        cell.addEventListener("click", () => { g.picked = { c, t: "", s: 0, e: 0 }; renderRemote(); });
        lane.append(cell);
      }
      for (const p of progs) {
        const left = x(p.s), right = x(p.e);
        if (right - left < 2) continue;
        const live = p.s <= now && p.e > now, ended = p.e <= now;
        const picked = g.picked && g.picked.c === c && g.picked.s === p.s;
        const cell = el("button", { class: "epg-cell" + (live ? " live" : ended ? " ended" : "") + (picked ? " picked" : ""), type: "button" },
          el("span", { class: "epg-cell-title", text: p.t }),
          el("span", { class: "epg-cell-time", text: `${timeText(p.s)} – ${timeText(p.e)}` }));
        cell.style.left = left + "px";
        cell.style.width = (right - left) + "px";
        if (live) {
          const bar = el("span", { class: "epg-cell-prog" });
          bar.style.width = Math.max(0, Math.min(100, ((now - p.s) / (p.e - p.s)) * 100)) + "%";
          cell.append(bar);
        }
        cell.addEventListener("click", () => { g.picked = { c, t: p.t, s: p.s, e: p.e }; renderRemote(); });
        lane.append(cell);
      }
      row.append(chan, lane);
      body.append(row);
    }
    // The now-line, across every row.
    const line = el("div", { class: "epg-now" });
    line.style.left = `calc(var(--epg-chan) + ${x(now)}px)`;
    body.append(line);
    inner.append(body);
    scroller.append(inner);

    // Keep where they were across refreshes; first time, put "now" near the left.
    const saved = g.scroll;
    requestAnimationFrame(() => {
      if (saved && saved.key === g.category.key) { scroller.scrollLeft = saved.left; scroller.scrollTop = saved.top; }
      else scroller.scrollLeft = Math.max(0, x(now) - 30 * ppm);
    });
    scroller.addEventListener("scroll", () => { g.scroll = { key: g.category.key, left: scroller.scrollLeft, top: scroller.scrollTop }; }, { passive: true });
    return scroller;
  }

