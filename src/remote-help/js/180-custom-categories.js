  // ---------- Custom Categories (the app's Category Manager) ----------
  const customEdit = { id: null, channels: null, results: null, query: "" };

  async function openCustomEditor(id) {
    customEdit.id = id;
    customEdit.channels = null;
    customEdit.results = null;
    renderCustom();
    const r = await command("customCategoryChannels", { id });
    if (customEdit.id === id) { customEdit.channels = r.ok ? r.channels : []; renderCustom(); }
  }

  async function customAction(type, fields, button) {
    const r = await run(type, fields, button);
    if (r.ok && r.channels && r.customID === customEdit.id) customEdit.channels = r.channels;
    renderCustom();
    return r;
  }

  function renderCustom() {
    const panel = $("tab-custom");
    const keepFocus = document.activeElement && document.activeElement.dataset.customsearch;
    panel.replaceChildren();
    const list = snapshot.customCategories;
    if (!list) {
      panel.append(el("p", { class: "empty", text: "Their device needs the latest TivEPG update to manage custom categories from here." }));
      return;
    }

    const editing = customEdit.id && list.find((c) => c.id === customEdit.id);
    if (editing) return renderCustomEditor(panel, editing, keepFocus);
    customEdit.id = null;

    // Create
    const name = el("input", { placeholder: "e.g. Sports, Kids, News", maxlength: "40", "aria-label": "New category name" });
    const opt = el("input", { type: "checkbox", id: "new-opt" });
    const create = el("button", { class: "btn btn-white", type: "button", text: "Create" });
    const doCreate = async () => {
      const r = await run("createCustomCategory", { name: name.value, optimised: opt.checked }, create);
      if (r.ok && r.customID) {
        snapshot.customCategories = [...list, { id: r.customID, name: name.value.trim(), count: 0, optimised: opt.checked }];
        openCustomEditor(r.customID);
      }
    };
    create.addEventListener("click", doCreate);
    name.addEventListener("keydown", (e) => e.key === "Enter" && doCreate());
    panel.append(el("div", { class: "card" },
      el("h3", { text: "New custom category" }),
      el("p", { class: "hint", text: "Pick any channels from any of their playlists and group them under one name. It shows in their TV guide straight away." }),
      name,
      el("label", { class: "check-row", for: "new-opt" }, opt, el("span", {}, el("b", { text: "Optimised" }), " · each channel shows once, with its other versions (HD, FHD, backups) tucked under it")),
      el("div", { class: "row-actions" }, create)));

    // Existing
    panel.append(el("h4", { class: "hub-section", text: `Their custom categories (${list.length})` }));
    const rows = el("div", { class: "list" });
    if (!list.length) rows.append(el("p", { class: "empty", text: "None yet." }));
    for (const c of list) {
      const edit = el("button", { class: "btn small", type: "button", text: "Edit" });
      edit.addEventListener("click", () => openCustomEditor(c.id));
      const del = el("button", { class: "btn small danger", type: "button", text: "Delete" });
      del.addEventListener("click", () => {
        if (confirm(`Delete "${c.name}" from their device? This can't be undone.`)) run("deleteCustomCategory", { id: c.id }, del);
      });
      rows.append(el("div", { class: "item" },
        el("div", { class: "grow" }, el("div", { class: "title", text: c.name }),
          el("div", { class: "sub", text: `${c.count} channel${c.count === 1 ? "" : "s"}${c.optimised ? " · Optimised" : ""}` })),
        edit, del));
    }
    panel.append(rows);
  }

  function renderCustomEditor(panel, cat, keepFocus) {
    const done = el("button", { class: "btn small", type: "button", text: "‹ All custom categories" });
    done.addEventListener("click", () => { customEdit.id = null; renderCustom(); });
    panel.append(el("div", { class: "row-actions tight" }, done));

    const name = el("input", { value: cat.name, maxlength: "40", "aria-label": "Category name" });
    const save = el("button", { class: "btn", type: "button", text: "Rename" });
    save.addEventListener("click", async () => {
      const r = await customAction("renameCustomCategory", { id: cat.id, name: name.value }, save);
      if (r.ok) cat.name = name.value.trim();
    });
    panel.append(el("div", { class: "card" }, el("h3", { text: cat.name }), el("div", { class: "pass-wrap" }, name, save)));

    // Channels in it
    const channels = customEdit.channels;
    panel.append(el("h4", { class: "hub-section", text: channels ? `Channels (${channels.length})` : "Channels" }));
    const list = el("div", { class: "list" });
    if (!channels) list.append(el("p", { class: "empty", text: "Loading…" }));
    else if (!channels.length) list.append(el("p", { class: "empty", text: "No channels yet. Search below to add some." }));
    else {
      const move = (from, to) => {
        customEdit.channels = moveIndex(channels, from, to);
        renderCustom();
        customAction("customCategoryOrder", { id: cat.id, keys: customEdit.channels.map((c) => c.key) });
      };
      const rows = channels.map((ch, i) => {
        const remove = binButton("Remove " + ch.name);
        remove.addEventListener("click", () => customAction("customCategoryRemove", { id: cat.id, server: ch.server, channel: ch.channel }, remove));
        const row = el("div", { class: "item" }, dragHandle(ch.name),
          el("span", { class: "num", text: String(i + 1) }),
          el("div", { class: "grow" }, chanTitle(ch),
            el("div", { class: "sub", text: ch.missing ? "Not in their playlists any more" : ch.source })),
          ...moveButtons(i, channels.length, move), remove);
        list.append(row);
        return row;
      });
      sortable(rows, move);
    }
    panel.append(list);

    // Add channels
    const search = channelSearchBox("Search their channels to add, e.g. Sky Sports", (results) => { customEdit.results = results; renderCustom(); });
    search.dataset.customsearch = "1";
    search.value = keepFocus ? customEdit.query : "";
    search.addEventListener("input", () => { customEdit.query = search.value; });
    const results = el("div", { class: "list" });
    const inCat = new Set((channels || []).map((c) => c.key));
    for (const r of customEdit.results || []) {
      const key = r.server + "|" + r.channel;
      const add = el("button", { class: "btn small btn-white", type: "button", text: inCat.has(key) ? "Added" : "+ Add" });
      add.disabled = inCat.has(key);
      add.addEventListener("click", () => customAction("customCategoryAdd", { id: cat.id, server: r.server, channel: r.channel }, add));
      const all = el("button", { class: "btn small", type: "button", text: "+ All versions", title: "Also adds this channel's HD/FHD/backup versions from every playlist" });
      all.addEventListener("click", () => customAction("customCategoryAdd", { id: cat.id, server: r.server, channel: r.channel, variants: true }, all));
      results.append(el("div", { class: "item" },
        el("div", { class: "grow" }, chanTitle(r), el("div", { class: "sub", text: r.source })), add, all));
    }
    if (customEdit.results && !customEdit.results.length) results.append(el("p", { class: "empty", text: "No channels match." }));
    panel.append(el("div", { class: "card" }, el("h3", { text: "Add channels" }), search, results));
    if (keepFocus) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }
  }

