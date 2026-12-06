  // ---------- reordering: drag by the ⠿ handle (mouse or touch), or the Top / Bottom buttons ----------
  function moveIndex(arr, from, to) {
    const out = arr.slice();
    const [x] = out.splice(from, 1);
    out.splice(to, 0, x);
    return out;
  }

  function dragHandle(label) {
    return el("span", { class: "handle", role: "button", tabindex: "-1", "aria-label": "Drag to reorder " + label, text: "⠿" });
  }

  function moveButtons(i, n, onMove) {
    const mk = (text, aria, to, cls) => {
      const b = el("button", { class: "btn small icon " + (cls || ""), type: "button", "aria-label": aria, title: aria, text });
      b.disabled = to === i || to < 0 || to >= n;
      b.addEventListener("click", () => onMove(i, to));
      return b;
    };
    return [mk("⤒", "Move to top", 0), mk("⤓", "Move to bottom", n - 1)];
  }

  // A bin: every list's Remove, compact enough for a phone.
  const BIN_SVG = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>';
  function binButton(label) {
    const b = el("button", { class: "btn small icon danger bin", type: "button", "aria-label": label, title: label });
    b.innerHTML = BIN_SVG;
    return b;
  }

  // Rows must each contain a .handle. onMove(from, to) is called once, on release.
  function sortable(rows, onMove) {
    rows.forEach((row, from) => {
      const grip = row.querySelector(".handle");
      if (!grip) return;
      grip.addEventListener("pointerdown", (down) => {
        down.preventDefault();
        grip.setPointerCapture(down.pointerId);
        const rects = rows.map((r) => r.getBoundingClientRect());
        const startY = down.clientY;
        let scrolled = 0;
        let to = from;
        row.classList.add("dragging");
        let scrollTimer = null;
        let lastY = startY;

        const update = () => {
          const dy = lastY - startY + scrolled;
          row.style.transform = `translateY(${dy}px)`;
          const centre = rects[from].top + rects[from].height / 2 + dy;
          to = from;
          for (let k = 0; k < rects.length; k++) {
            const mid = rects[k].top + rects[k].height / 2;
            if (k < from && centre < mid) { to = k; break; }
            if (k > from && centre > mid) to = k;
          }
          const h = rects.length > 1 ? Math.abs(rects[1].top - rects[0].top) : rects[from].height;
          rows.forEach((r, k) => {
            if (k === from) return;
            const shift = (from < to && k > from && k <= to) ? -h : (to < from && k >= to && k < from) ? h : 0;
            r.style.transform = shift ? `translateY(${shift}px)` : "";
          });
        };
        const autoScroll = () => {
          const edge = 90;
          const v = lastY < edge ? -14 : lastY > window.innerHeight - edge ? 14 : 0;
          if (v) { window.scrollBy(0, v); scrolled += v; update(); }
        };
        const onMovePtr = (e) => { lastY = e.clientY; update(); };
        const finish = () => {
          clearInterval(scrollTimer);
          grip.removeEventListener("pointermove", onMovePtr);
          grip.removeEventListener("pointerup", finish);
          grip.removeEventListener("pointercancel", finish);
          rows.forEach((r) => { r.style.transform = ""; r.classList.remove("dragging"); });
          if (to !== from) onMove(from, to);
        };
        scrollTimer = setInterval(autoScroll, 16);
        grip.addEventListener("pointermove", onMovePtr);
        grip.addEventListener("pointerup", finish);
        grip.addEventListener("pointercancel", finish);
      });
    });
  }

  // Categories — laid out like the app's Category settings: a "Display Order" pill (what's
  // shown, in order) and one pill per playlist (Select All / Clear / Order presets, then every
  // category to switch on or off).
  const CAT_TITLES = { live: "TV channel", vod: "movie", series: "series" };
  const SORT_MODES = [{ id: "playlist", title: "Playlist Order" }, { id: "alphabetical", title: "A–Z" }];
  const catView = { live: "order", vod: "order", series: "order" };

  function catsFor(kind) {
    if (!localCats[kind]) localCats[kind] = ((snapshot.categories || {})[kind] || []).map((c) => ({ ...c }));
    return localCats[kind];
  }
  // Groups are the app's: one per playlist, then all custom categories together, Trakt, add-ons.
  const sourceOf = (c) => c.group || c.key.slice(0, c.key.indexOf("|"));
  const GROUP_RANK = { custom: 1, trakt: 2, addons: 3 };

  function sourcesFor(kind) {
    const out = [];
    const seen = new Map();
    for (const c of catsFor(kind)) {
      const id = sourceOf(c);
      if (!seen.has(id)) { seen.set(id, { id, name: c.source || "Playlist", cats: [] }); out.push(seen.get(id)); }
      seen.get(id).cats.push(c);
    }
    // Each source lists its categories in the playlist's own order, whatever is switched on.
    for (const src of out) src.cats.sort((x, y) => (x.n ?? 0) - (y.n ?? 0));
    return out.sort((x, y) => (GROUP_RANK[x.id] || 0) - (GROUP_RANK[y.id] || 0));
  }

  function queueCategorySave(kind) {
    clearTimeout(catTimers[kind]);
    catTimers[kind] = setTimeout(async () => {
      const shown = catsFor(kind).filter((c) => c.shown).map((c) => c.key);
      const r = await command("setCategories", { kind, shown });
      catTimers[kind] = null;
      toast(r.ok ? "Saved on their device." : (r.message || "Couldn't save that."), !r.ok);
    }, 700);
  }

  // Switching one on adds it at the end of its group in Display Order, as the app does. The
  // playlist's own list doesn't move: tiles stay in playlist order.
  function setShown(kind, cats, on) {
    let order = catsFor(kind).filter((x) => x.shown);
    for (const c of cats) {
      if (c.shown === on) continue;
      c.shown = on;
      if (on) {
        const src = sourceOf(c);
        let at = -1;
        order.forEach((x, i) => { if (sourceOf(x) === src) at = i; });
        order.splice(at === -1 ? order.length : at + 1, 0, c);
      } else {
        order = order.filter((x) => x !== c);
      }
    }
    localCats[kind] = [...order, ...catsFor(kind).filter((x) => !x.shown)];
    renderCategories(kind);
    queueCategorySave(kind);
  }

  function pill(label, badge, active, onClick) {
    const b = el("button", { class: "subtab" + (active ? " active" : ""), type: "button" }, label,
      badge !== null ? el("span", { class: "subtab-badge", text: String(badge) }) : null);
    b.addEventListener("click", onClick);
    return b;
  }

  function renderCategories(kind) {
    const panel = $("tab-" + kind);
    const cats = catsFor(kind);
    const word = CAT_TITLES[kind];
    const keepFocus = document.activeElement && document.activeElement.dataset.search === kind;
    panel.replaceChildren();

    if (!cats.length) {
      panel.append(el("p", { class: "empty",
        text: `No ${word} categories yet. Add a playlist first, or wait for their device to finish loading.` }));
      return;
    }
    const sources = sourcesFor(kind);
    if (catView[kind] !== "order" && !sources.some((s) => s.id === catView[kind])) catView[kind] = "order";

    const bar = el("div", { class: "subtabs" },
      pill("Display Order", cats.filter((c) => c.shown).length, catView[kind] === "order", () => { catView[kind] = "order"; renderCategories(kind); }),
      sources.map((s) => pill(s.name, s.cats.filter((c) => c.shown).length, catView[kind] === s.id,
        () => { catView[kind] = s.id; renderCategories(kind); })));
    panel.append(bar);

    if (catView[kind] === "order") {
      renderDisplayOrder(kind, panel);
    } else {
      renderSource(kind, panel, sources.find((s) => s.id === catView[kind]));
    }
    if (keepFocus) {
      const search = panel.querySelector("input[data-search]");
      if (search) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }
    }
  }

  // Display Order, grouped exactly as the app shows it: Pinned, then Custom Categories and each
  // playlist. Things move within their group (that's how the app orders them).
  const openGroups = new Set();
  function renderDisplayOrder(kind, panel) {
    const all = catsFor(kind);
    const shown = all.filter((c) => c.shown);
    panel.append(el("p", { class: "hint", text: kind === "live"
      ? "Open a group, then drag ⠿ to reorder, or use ⤒ / ⤓ to move to the top or bottom of that group · 📌 pins it to the top of their guide · the bin switches it off"
      : "The rows on their " + (kind === "vod" ? "Movies" : "Series") + " page, top to bottom. Drag ⠿ to reorder, or use ⤒ / ⤓ to move to the top or bottom · the bin switches it off" }));
    if (!shown.length) {
      panel.append(el("p", { class: "empty", text: "Nothing is switched on. Pick categories from a playlist above." }));
    }

    // Movies and Series rails follow one overall order across playlists: one list, free moves.
    if (kind !== "live") return renderFlatOrder(kind, panel, all, shown);

    const groups = [];
    const pinned = ((snapshot.displayGroups || {})[kind] || []).find((g) => g.pinned);
    const pinnedKeys = new Set(pinned ? pinned.items : []);
    if (pinned && pinned.items.length) {
      const byKey = new Map(all.map((c) => [c.key, c]));
      groups.push({ id: "pinned", title: "Pinned", pinned: true,
        cats: pinned.items.map((k, i) => byKey.get(k) || { key: k, name: (pinned.names || [])[i] || "Category", source: "" }) });
    }
    const index = new Map();
    for (const c of shown) {
      const id = sourceOf(c);
      if (!index.has(id)) { index.set(id, groups.length); groups.push({ id, title: c.source || "Playlist", cats: [] }); }
      groups[index.get(id)].cats.push(c);
    }

    // Group order as the app has it (Pinned, Trakt, Addons, Custom, then playlists).
    const deviceOrder = ((snapshot.displayGroups || {})[kind] || []).map((g) => g.id);
    const rank = (g) => g.pinned ? -1 : (deviceOrder.indexOf(g.id) === -1 ? 999 : deviceOrder.indexOf(g.id));
    groups.sort((x, y) => rank(x) - rank(y));

    if (groups.length > 1) {
      const allOpen = groups.every((g) => openGroups.has(kind + ":" + g.id));
      const toggleAll = el("button", { class: "btn small", type: "button", text: allOpen ? "Collapse all" : "Expand all" });
      toggleAll.addEventListener("click", () => {
        for (const g of groups) allOpen ? openGroups.delete(kind + ":" + g.id) : openGroups.add(kind + ":" + g.id);
        renderCategories(kind);
      });
      panel.append(el("div", { class: "row-actions tight order-tools" }, toggleAll));
    }

    for (const g of groups) {
      // Each group opens and closes; "top" and "bottom" mean the top and bottom of that group.
      const gk = kind + ":" + g.id;
      const open = openGroups.has(gk);
      const head = el("button", { class: "group-head" + (open ? " open" : ""), type: "button", "aria-expanded": open ? "true" : "false" },
        el("span", { class: "chev" + (open ? " open" : ""), text: "›" }),
        el("span", { class: "grow group-title", text: g.title }),
        el("span", { class: "subtab-badge", text: String(g.cats.length) }));
      head.addEventListener("click", () => { open ? openGroups.delete(gk) : openGroups.add(gk); renderCategories(kind); });
      panel.append(head);
      if (!open) continue;
      const list = el("div", { class: "list group-list" });
      const move = (from, to) => {
        const next = moveIndex(g.cats, from, to);
        if (!g.pinned) {
          // Put the group's members back into the same slots of the overall order, in the new order.
          const members = new Set(g.cats);
          let k = 0;
          const order = all.filter((c) => c.shown).map((c) => (members.has(c) ? next[k++] : c));
          localCats[kind] = [...order, ...all.filter((c) => !c.shown)];
        } else {
          pinned.items = next.map((c) => c.key);
          pinned.names = next.map((c) => c.name);
        }
        renderCategories(kind);
        run("reorderGroup", { kind, group: g.id, keys: next.map((c) => c.key) });
      };
      const rows = g.cats.map((c, i) => {
        // In Pinned, the lit pin unpins; elsewhere the bin switches the category off.
        let remove;
        if (g.pinned) {
          remove = el("button", { class: "btn small icon pin-btn on", type: "button", "aria-label": "Unpin", title: "Unpin from the top of the guide", text: "📌" });
          remove.addEventListener("click", () => run("unpinCategory", { key: c.key }, remove));
        } else {
          remove = binButton("Switch off " + c.name);
          remove.addEventListener("click", () => setShown(kind, [c], false));
        }
        // Pin: puts it in Pinned at the top of their guide, as the pin in the app's Display Order.
        let pin = null;
        if (!g.pinned) {
          const isPinned = pinnedKeys.has(c.key);
          pin = el("button", { class: "btn small icon pin-btn" + (isPinned ? " on" : ""), type: "button",
            title: isPinned ? "Pinned: tap to unpin" : "Pin to the top of the guide",
            "aria-label": isPinned ? "Unpin" : "Pin", text: "📌" });
          pin.addEventListener("click", () => run(isPinned ? "unpinCategory" : "pinCategory", { key: c.key }, pin));
        }
        const row = el("div", { class: "item" }, dragHandle(c.name),
          el("span", { class: "num", text: String(i + 1) }),
          el("div", { class: "grow" }, el("div", { class: "title", text: c.name })),
          ...moveButtons(i, g.cats.length, move), pin, remove);
        list.append(row);
        return row;
      });
      sortable(rows, move);
      panel.append(list);
    }
  }

  function renderFlatOrder(kind, panel, all, shown) {
    if (!shown.length) return;
    const many = new Set(shown.map(sourceOf)).size > 1;
    const list = el("div", { class: "list" });
    const move = (from, to) => {
      const next = moveIndex(shown, from, to);
      localCats[kind] = [...next, ...all.filter((c) => !c.shown)];
      renderCategories(kind);
      run("reorderGroup", { kind, group: "all", keys: next.map((c) => c.key) });
    };
    const rows = shown.map((c, i) => {
      const remove = binButton("Switch off " + c.name);
      remove.addEventListener("click", () => setShown(kind, [c], false));
      const row = el("div", { class: "item" }, dragHandle(c.name),
        el("span", { class: "num", text: String(i + 1) }),
        el("div", { class: "grow" }, el("div", { class: "title", text: c.name }),
          many ? el("div", { class: "sub", text: c.source || "" }) : null),
        ...moveButtons(i, shown.length, move), remove);
      list.append(row);
      return row;
    });
    sortable(rows, move);
    panel.append(list);
  }

  function renderSource(kind, panel, source) {
    const search = el("input", { class: "search", placeholder: "Search categories", value: catSearch[kind] });
    search.dataset.search = kind;
    search.addEventListener("input", () => { catSearch[kind] = search.value; renderCategories(kind); });

    const selectAll = el("button", { class: "btn small", type: "button", text: "✓ Select All" });
    selectAll.addEventListener("click", () => setShown(kind, source.cats, true));
    const clear = el("button", { class: "btn small danger", type: "button", text: "✕ Clear" });
    clear.addEventListener("click", () => {
      if (confirm(`Switch off every ${source.name} category?`)) setShown(kind, source.cats, false);
    });

    const mode = ((snapshot.categorySortModes || {})[kind] || {})[source.id];
    const sortRow = el("div", { class: "sort-row" }, el("span", { class: "muted small-label", text: "Order" }),
      SORT_MODES.map((m) => {
        const b = el("button", { class: "subtab" + (mode === m.id ? " active" : ""), type: "button", text: m.title });
        b.addEventListener("click", async () => {
          b.disabled = true;
          const r = await command("setCategorySort", { kind, server: source.id, mode: m.id });
          b.disabled = false;
          toast(r.ok ? `${source.name} is now in ${m.title === "A–Z" ? "A–Z" : "playlist"} order.` : (r.message || "Couldn't do that."), !r.ok);
        });
        return b;
      }));

    const isPlaylist = !GROUP_RANK[source.id];
    panel.append(el("div", { class: "source-tools" }, search, el("div", { class: "row-actions tight" }, selectAll, clear)));
    if (isPlaylist) panel.append(sortRow);

    const q = catSearch[kind].trim().toLowerCase();
    if (source.id === "custom") {
      // Custom categories: switch on/off, or delete ones they no longer want (as the Category
      // Manager on the device does).
      const manage = el("button", { class: "btn small btn-white", type: "button", text: "Create or edit custom categories ›" });
      manage.addEventListener("click", () => showTab("custom"));
      panel.append(el("div", { class: "row-actions tight" }, manage));
      panel.append(el("p", { class: "hint", text: "Switch them on or off here. Delete removes one everywhere, including their other devices through iCloud." }));
      const list = el("div", { class: "list" });
      for (const c of source.cats.filter((x) => !q || x.name.toLowerCase().includes(q))) {
        const del = el("button", { class: "btn small danger", type: "button", text: "Delete" });
        del.addEventListener("click", () => {
          if (confirm(`Delete the custom category "${c.name}" from their device? This can't be undone.`)) {
            run("deleteCustomCategory", { id: c.customID }, del);
          }
        });
        list.append(el("div", { class: "item" },
          el("div", { class: "grow" }, el("div", { class: "title", text: c.name })),
          hubSwitch(c.shown ? "on" : "off", "Show " + c.name, async () => setShown(kind, [c], !c.shown)), del));
      }
      if (!list.children.length) list.append(el("p", { class: "empty", text: "No custom categories." }));
      panel.append(list);
      return;
    }
    const matches = source.cats.filter((c) => !q || c.name.toLowerCase().includes(q));
    const LIMIT = 300;
    const grid = el("div", { class: "cat-grid" });
    if (!matches.length) grid.append(el("p", { class: "empty", text: q ? `No categories match “${catSearch[kind]}”` : "No categories." }));
    for (const c of matches.slice(0, LIMIT)) {
      const tile = el("button", { class: "cat-tile" + (c.shown ? " on" : ""), type: "button", "aria-pressed": c.shown ? "true" : "false" },
        el("span", { class: "tick", text: c.shown ? "✓" : "" }), el("span", { class: "cat-name", text: c.name }));
      tile.addEventListener("click", () => setShown(kind, [c], !c.shown));
      grid.append(tile);
    }
    panel.append(grid);
    if (matches.length > LIMIT) panel.append(el("p", { class: "more", text: `${matches.length - LIMIT} more. Search to find them.` }));
  }

  // Sports Hub — the same page as Settings › Manage Sports: All Sports, Your Hub, then each
  // sport with its competitions. Every switch runs the same code on their device.
  const sportsOpen = new Set();
  let sportsReorder = false;

  function hubSwitch(state, label, onFlip) {
    const b = el("button", { class: "hub-switch " + state, type: "button", role: "switch",
      "aria-checked": state === "on" ? "true" : state === "mixed" ? "mixed" : "false", "aria-label": label });
    b.append(el("span"));
    b.addEventListener("click", async () => { b.disabled = true; await onFlip(); b.disabled = false; });
    return b;
  }

  function star(item) {
    if (!item.favouriteID) return null;
    const b = el("button", { class: "star" + (item.favourite ? " on" : ""), type: "button",
      "aria-label": (item.favourite ? "Unfavourite " : "Favourite ") + item.name, text: item.favourite ? "★" : "☆" });
    b.addEventListener("click", () => run("sportsFavouriteCompetition", { id: item.favouriteID, favourite: !item.favourite }));
    return b;
  }

  function hubRow({ title, subtitle, subtitleClass, depth = 0, expandKey, trailing, lead }) {
    const isOpen = expandKey && sportsOpen.has(expandKey);
    const label = el("div", { class: "grow" },
      el("div", { class: "title", text: title }),
      subtitle ? el("div", { class: "sub" + (subtitleClass ? " " + subtitleClass : ""), text: subtitle }) : null);
    let main = label;
    if (expandKey) {
      main = el("button", { class: "row-expander grow", type: "button", "aria-expanded": isOpen ? "true" : "false" },
        label, el("span", { class: "chev" + (isOpen ? " open" : ""), text: "›" }));
      main.addEventListener("click", () => { isOpen ? sportsOpen.delete(expandKey) : sportsOpen.add(expandKey); renderSports(); });
    }
    return el("div", { class: "hub-row depth-" + depth }, lead || null, main, ...(trailing || []));
  }

  // A competition opens to its teams, like the app's team picker: a switch to show or hide each
  // team in the Sports Hub and a star to favourite it. Loaded from their device when opened.
  const teamCache = new Map();
  const teamSearch = new Map();
  const teamKey = (code, competition) => "teams:" + code + "|" + competition;

  async function loadTeams(code, competition) {
    const key = teamKey(code, competition);
    teamCache.set(key, { loading: true });
    const r = await command("sportsTeams", { code, competition });
    teamCache.set(key, r.ok ? r : { error: r.message || "Couldn't load the teams." });
    renderSports();
  }

  async function teamAction(type, fields) {
    const r = await run(type, fields);
    if (r.ok && r.teams) teamCache.set(teamKey(fields.code, fields.competition), r);
    renderSports();
  }

  function teamRows(code, competition, depth) {
    const key = teamKey(code, competition);
    const data = teamCache.get(key);
    if (!data || data.loading) return [el("div", { class: "hub-row depth-" + depth }, el("div", { class: "sub", text: "Loading teams…" }))];
    if (data.error) return [el("div", { class: "hub-row depth-" + depth }, el("div", { class: "sub", text: data.error }))];

    const rows = [];
    const whole = el("button", { class: "btn small" + (data.competitionFavourite ? "" : " gold-btn"), type: "button",
      text: data.competitionFavourite ? "Remove Competition" : "★ Favourite Whole Competition" });
    whole.addEventListener("click", () => teamAction("sportsFavouriteCompetition",
      { id: competition, favourite: !data.competitionFavourite, code, competition }));
    rows.push(el("div", { class: "hub-row team-tools depth-" + depth },
      el("div", { class: "grow sub", text: "The switch shows or hides a team in the Sports Hub - a shown team includes its full schedule, whatever the competition. Tap the star to favourite a team." }),
      whole));

    const teams = data.teams || [];
    let list = teams;
    if (teams.length > 20) {
      const q = teamSearch.get(key) || "";
      const search = el("input", { class: "search team-search", placeholder: `Search ${teams.length} teams`, value: q });
      search.dataset.teamsearch = key;
      search.addEventListener("input", () => { teamSearch.set(key, search.value); renderSports(); });
      rows.push(el("div", { class: "hub-row depth-" + depth }, search));
      const needle = q.trim().toLowerCase();
      if (needle) list = teams.filter((t) => t.name.toLowerCase().includes(needle));
    }
    if (!teams.length) rows.push(el("div", { class: "hub-row depth-" + depth }, el("div", { class: "sub", text: "No teams available." })));
    for (const t of list) {
      const fav = el("button", { class: "star" + (t.favourite ? " on" : ""), type: "button",
        "aria-label": (t.favourite ? "Unfavourite " : "Favourite ") + t.name, text: t.favourite ? "★" : "＋" });
      fav.addEventListener("click", () => teamAction("sportsFavouriteTeam", { team: t.name, favourite: !t.favourite, code, competition }));
      rows.push(hubRow({ title: t.name, depth, subtitle: t.shown ? "Shown in hub" : "Hidden from hub",
        trailing: [fav, hubSwitch(t.shown ? "on" : "off", "Show " + t.name + " in Sports Hub",
          () => teamAction("sportsToggleTeam", { code, competition, team: t.name }))] }));
    }
    return rows;
  }

  function withTeams(rows, code, competition, depth) {
    const key = teamKey(code, competition);
    if (sportsOpen.has(key)) {
      if (!teamCache.has(key)) loadTeams(code, competition);
      rows.push(...teamRows(code, competition, depth + 1));
    }
    return rows;
  }

  function itemRows(item, depth) {
    const rows = [];
    if (item.kind === "competition") {
      rows.push(hubRow({ title: item.name, subtitle: item.subtitle, depth,
        subtitleClass: /favourited/.test(item.subtitle) ? "gold" : "",
        expandKey: teamKey(item.code, item.name),
        trailing: [star(item), hubSwitch(item.state, "Show " + item.name,
          () => run("sportsToggleCompetition", { code: item.code, competition: item.name }))] }));
      return withTeams(rows, item.code, item.name, depth);
    }
    // A tab with several competitions opens to them; a one-competition tab opens to its teams.
    const singleComp = !item.competitions && item.favouriteID ? item.favouriteID : null;
    const key = item.competitions ? "tab:" + item.code : singleComp ? teamKey(item.code, singleComp) : null;
    rows.push(hubRow({ title: item.name, subtitle: item.loading ? "Loading…" : item.subtitle, depth, expandKey: key,
      trailing: [star(item), hubSwitch(item.state, "Show " + item.name,
        () => run("sportsShowAll", { codes: [item.code], enabled: item.state !== "on", label: item.name }))] }));
    if (item.competitions && sportsOpen.has(key)) for (const c of item.competitions) rows.push(...itemRows(c, depth + 1));
    if (singleComp) withTeams(rows, item.code, singleComp, depth);
    return rows;
  }

  function renderSports() {
    const panel = $("tab-sports");
    const focusedTeamSearch = document.activeElement && document.activeElement.dataset.teamsearch;
    const sports = snapshot.sports || {};
    panel.replaceChildren();
    if (!sports.groups) {
      panel.append(el("p", { class: "empty", text: "Their device needs the latest TivEPG update to change the Sports Hub from here." }));
      return;
    }

    const master = sports.master || {};
    panel.append(el("div", { class: "hub-card" },
      hubRow({ title: "All Sports", subtitle: master.subtitle,
        trailing: [hubSwitch(master.state || "off", "Show every league in the Sports Hub",
          () => run("sportsShowAll", { codes: master.codes || [], enabled: master.state !== "on", label: "every sport" }))] })));

    panel.append(el("h4", { class: "hub-section", text: "Your Hub" }));
    panel.append(el("div", { class: "hub-card" }, (sports.builtIns || []).map((b) =>
      hubRow({ title: b.name, subtitle: b.subtitle,
        trailing: [hubSwitch(b.enabled ? "on" : "off", "Show " + b.name, () => run("sportsToggleBuiltIn", { code: b.code }))] }))));

    const head = el("div", { class: "hub-section-row" }, el("h4", { class: "hub-section", text: sports.grouped ? "Sports" : "Sports Hub Tabs" }));
    if (sports.grouped) {
      const reorder = el("button", { class: "btn small", type: "button", text: sportsReorder ? "Done Reordering" : "Reorder Sports" });
      reorder.addEventListener("click", () => { sportsReorder = !sportsReorder; renderSports(); });
      head.append(reorder);
    }
    panel.append(head);

    const groups = sports.groups;
    const card = el("div", { class: "hub-card" });
    const sportRowsForDrag = [];
    // Moves show straight away; their device saves the same order (Manage Sports' reorder).
    const moveSport = (from, to) => {
      sports.groups = moveIndex(groups, from, to);
      renderSports();
      run("sportsOrder", { groups: sports.groups.map((x) => x.id) });
    };
    groups.forEach((g, i) => {
      const key = "sport:" + g.id;
      let trailing = [hubSwitch(g.state, "Show " + g.name,
        () => run("sportsShowAll", { codes: g.codes, enabled: g.state !== "on", label: g.name }))];
      if (sportsReorder) trailing = moveButtons(i, groups.length, moveSport);
      const row = hubRow({ title: g.name, subtitle: g.subtitle, expandKey: sportsReorder ? null : key, trailing,
        lead: sportsReorder ? dragHandle(g.name) : null });
      sportRowsForDrag.push(row);
      card.append(row);
      if (!sportsReorder && sportsOpen.has(key)) for (const item of g.items) card.append(...itemRows(item, 1));
    });
    panel.append(card);
    if (sportsReorder) sortable(sportRowsForDrag, moveSport);

    // Favourites, as the Favourites page lists them.
    panel.append(el("h4", { class: "hub-section", text: "Favourite Competitions" }));
    const comps = el("div", { class: "hub-card" });
    if (!(sports.favouriteCompetitions || []).length) comps.append(el("p", { class: "empty flat", text: "No favourite competitions. Tap ☆ on a competition above." }));
    for (const c of sports.favouriteCompetitions || []) {
      const remove = binButton("Remove " + c.name);
      remove.addEventListener("click", () => run("sportsFavouriteCompetition", { id: c.id, favourite: false }));
      comps.append(hubRow({ title: c.name, trailing: [remove] }));
    }
    panel.append(comps);

    panel.append(el("h4", { class: "hub-section", text: "Favourite Teams" }));
    const teams = el("div", { class: "hub-card" });
    if (!(sports.favouriteTeams || []).length) teams.append(el("p", { class: "empty flat", text: "No favourite teams. They can star a team in the Sports Hub." }));
    for (const name of sports.favouriteTeams || []) {
      const remove = binButton("Remove " + name);
      remove.addEventListener("click", () => run("sportsRemoveTeam", { name }));
      teams.append(hubRow({ title: name, trailing: [remove] }));
    }
    panel.append(teams);

    if (focusedTeamSearch) {
      const again = panel.querySelector(`input[data-teamsearch="${CSS.escape(focusedTeamSearch)}"]`);
      if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
    }
    panel.append(el("p", { class: "hint foot-note",
      text: "A switch shows or hides that part of the Sports Hub - blue means only some of it is shown. Your favourites always appear in Favourites, whatever is hidden here." }));
  }

