  // ---------- Favourites & Home ----------
  function channelSearchBox(placeholder, onResults) {
    const input = el("input", { class: "search", placeholder, autocomplete: "off" });
    let timer = null;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const q = input.value.trim();
        if (q.length < 2) return onResults(null);
        const r = await command("searchChannels", { query: q });
        onResults(r.ok ? r.channels : []);
      }, 350);
    });
    return input;
  }

  let favSearchResults = null;
  function renderFavourites() {
    const panel = $("tab-favourites");
    const keepFocus = document.activeElement && document.activeElement.dataset.favsearch;
    const typed = keepFocus ? document.activeElement.value : "";
    panel.replaceChildren();

    // Favourite channels
    const favs = snapshot.favourites || [];
    panel.append(el("h4", { class: "hub-section", text: "Favourite Channels" }));
    const favList = el("div", { class: "list" });
    if (!favs.length) favList.append(el("p", { class: "empty", text: "No favourite channels yet. Find one below to add it." }));
    const moveFav = (from, to) => {
      snapshot.favourites = moveIndex(favs, from, to);
      renderFavourites();
      run("favouritesOrder", { ids: snapshot.favourites.map((f) => f.id) });
    };
    const favRows = favs.map((f, i) => {
      const remove = binButton("Remove " + f.name);
      remove.addEventListener("click", () => run("removeFavourite", { id: f.id }, remove));
      const row = el("div", { class: "item" }, dragHandle(f.name),
        el("span", { class: "num", text: String(i + 1) }),
        el("div", { class: "grow" }, chanTitle(f), el("div", { class: "sub", text: f.missing ? "Not in their playlists any more" : f.source })),
        ...moveButtons(i, favs.length, moveFav), remove);
      favList.append(row);
      return row;
    });
    sortable(favRows, moveFav);
    panel.append(favList);

    const search = channelSearchBox("Search their channels to add a favourite", (results) => { favSearchResults = results; renderFavourites(); });
    search.dataset.favsearch = "1";
    search.value = typed;
    const results = el("div", { class: "list" });
    for (const c of favSearchResults || []) {
      const add = el("button", { class: "btn small", type: "button", text: c.favourite ? "★ Favourite" : "+ Add" });
      add.disabled = c.favourite;
      add.addEventListener("click", async () => { await run("addFavourite", { server: c.server, channel: c.channel }, add); c.favourite = true; renderFavourites(); });
      results.append(el("div", { class: "item" }, el("div", { class: "grow" }, chanTitle(c), el("div", { class: "sub", text: c.source })), add));
    }
    if (favSearchResults && !favSearchResults.length) results.append(el("p", { class: "empty", text: "No channels match." }));
    panel.append(el("div", { class: "card" }, el("h3", { text: "Add a favourite channel" }), search, results));
    if (keepFocus) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }

    // Home rows
    const home = snapshot.home || [];
    const homeHead = el("div", { class: "hub-section-row" }, el("h4", { class: "hub-section", text: "Home Screen Rows" }));
    const reset = el("button", { class: "btn small", type: "button", text: "Reset to standard rows" });
    reset.addEventListener("click", () => { if (confirm("Put their Home screen back to the standard rows?")) run("homeReset", {}, reset); });
    homeHead.append(reset);
    panel.append(homeHead);
    const homeList = el("div", { class: "list" });
    const moveHome = (from, to) => {
      snapshot.home = moveIndex(home, from, to);
      renderFavourites();
      run("homeOrder", { ids: snapshot.home.map((h) => h.id) });
    };
    const homeRowsEls = home.map((h, i) => {
      const remove = binButton("Remove " + h.title);
      remove.disabled = home.length <= 1;
      remove.addEventListener("click", () => run("homeRemove", { id: h.id }, remove));
      const row = el("div", { class: "item" }, dragHandle(h.title),
        el("div", { class: "grow" }, el("div", { class: "title", text: h.title }), el("div", { class: "sub", text: h.kind })),
        ...moveButtons(i, home.length, moveHome), remove);
      homeList.append(row);
      return row;
    });
    sortable(homeRowsEls, moveHome);
    panel.append(homeList);
    panel.append(el("p", { class: "hint", text: "New rows are added on their device: Home › Customise." }));

    // Reminders
    const reminders = snapshot.reminders || [];
    panel.append(el("h4", { class: "hub-section", text: "Programme Reminders" }));
    const remList = el("div", { class: "list" });
    if (!reminders.length) remList.append(el("p", { class: "empty", text: "No reminders set." }));
    for (const r of reminders) {
      const when = new Date(r.start * 1000);
      const remove = binButton("Remove reminder");
      remove.addEventListener("click", () => run("removeReminder", { key: r.key }, remove));
      remList.append(el("div", { class: "item" },
        el("div", { class: "grow" }, el("div", { class: "title", text: r.title }),
          el("div", { class: "sub", text: `${r.channel} · ${when.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })} ${when.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}` })),
        remove));
    }
    panel.append(remList);
  }

