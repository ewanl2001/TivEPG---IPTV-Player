  // ---------- rendering ----------
  function render() {
    if (!snapshot) return;
    const device = snapshot.device || {};
    $("device-title").textContent = `Connected to their ${device.platform || "device"}`;
    const icon = device.platform === "iPhone" ? "#i-iphone" : device.platform === "iPad" ? "#i-ipad" : "#i-tv";
    $("device-icon").firstElementChild.setAttribute("href", icon);
    $("device-sub").textContent = device.appVersion ? `TivEPG ${device.appVersion}` : "";
    const loading = snapshot.loading || {};
    $("loading-banner").hidden = !loading.active;
    $("loading-banner").textContent = "Their TV is loading: " + (loading.message || "playlists and guide") + ". Lists below update when it finishes.";

    renderServers();
    renderPlaylistTools();
    for (const kind of ["live", "vod", "series"]) {
      // A pending local edit wins over the snapshot until it's been sent.
      if (!catTimers[kind]) localCats[kind] = null;
      renderCategories(kind);
    }
    renderSports();
    // A refresh from their device must not wipe what the helper is typing or dragging.
    const busy = (id) => {
      const a = document.activeElement;
      return a && $(id).contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName);
    };
    if (!busy("tab-favourites")) renderFavourites();
    if (!busy("tab-settings") && !Object.values(settingTimers).some(Boolean)) renderSettings();
    if (!busy("tab-remote")) renderRemote();
    if (!busy("tab-copy")) renderCopy();
    if (!busy("tab-custom")) renderCustom();
    if (!currentTab || currentTab === "selection") renderHome();
    if (!healthState.requested) runHealthCheck();
    else renderHealth();
  }

  // Playlists
  const openEditors = new Set();
  const editorCache = new Map();

  // Playlists page tools (10 Nov 2026), to troubleshoot from afar: the app's Playlist
  // Auto-Refresh picker, and the TV guide - when each playlist's guide last came in, Fetch
  // (Settings > TV Guide > Fetch) and Clear (wipes it; Fetch rebuilds). Copy Setup lives here too.
  function renderPlaylistTools() {
    const box = $("playlist-tools");
    const t = snapshot.playlistTools;
    box.replaceChildren();
    if (!t) return;                                         // an older app
    const ago = (sec) => {
      const m = Math.round((Date.now() / 1000 - sec) / 60);
      return m < 2 ? "just now" : m < 60 ? `${m} min ago` : m < 48 * 60 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`;
    };
    const when = (sec) => { const h = Math.round((sec - Date.now() / 1000) / 3600); return h <= 0 ? "soon" : h < 48 ? `in about ${h} h` : `in ${Math.round(h / 24)} days`; };

    // Auto-refresh
    const pick = el("select", { "aria-label": "How often their playlists refresh" },
      (t.refreshOptions || []).map((o) => { const op = el("option", { value: o, text: o }); op.selected = o === t.refresh; return op; }));
    pick.addEventListener("change", () => run("setPlaylistRefresh", { value: pick.value }, pick));
    const refreshSub = /manual/i.test(t.refresh || "") ? "They only refresh when reloaded by hand."
      : [t.lastRefresh ? `Last refreshed ${ago(t.lastRefresh)}` : null, t.nextRefresh ? `next ${when(t.nextRefresh)}` : null].filter(Boolean).join(" · ");
    box.append(el("h4", { class: "hub-section", text: "Playlist auto-refresh" }),
      el("div", { class: "card tool-card" }, el("div", { class: "opt-row" },
        el("div", { class: "grow" }, el("div", { class: "title", text: "Refresh their playlists" }), el("div", { class: "sub", text: refreshSub || "Keeps channel lists up to date." })),
        pick)));

    // TV guide
    const guides = (t.guides || []).slice().sort((a, b) => a.name.localeCompare(b.name));
    const status = t.epgClearing ? "Clearing the guide…" : t.epgLoading ? "Fetching the guide now…" : null;
    const fetch = el("button", { class: "btn btn-white", type: "button", text: t.epgLoading ? "Fetching…" : "Fetch guide" });
    fetch.disabled = !!(t.epgLoading || t.epgClearing);
    fetch.addEventListener("click", () => run("refreshGuide", {}, fetch));
    const clear = el("button", { class: "btn danger", type: "button", text: t.epgClearing ? "Clearing…" : "Clear guide" });
    clear.disabled = !!(t.epgLoading || t.epgClearing);
    clear.addEventListener("click", () => {
      if (confirm("Clear their whole TV guide? It stays empty until it's fetched again, which can take a few minutes.")) run("clearGuide", {}, clear);
    });
    box.append(el("h4", { class: "hub-section", text: "TV guide" }),
      el("div", { class: "card tool-card" },
        status ? el("div", { class: "tool-status" }, el("span", { class: "live-dot", text: "●" }), " " + status) : null,
        guides.length ? el("div", {}, guides.map((g) => {
          const old = Date.now() / 1000 - g.at > 36 * 3600;
          return el("div", { class: "mc-fact" }, el("span", { text: g.name }),
            el("span", { class: old ? "bad-text" : "", text: `Updated ${ago(g.at)}` }));
        })) : el("p", { class: "sub", text: status ? "" : "No guide stored yet." }),
        el("p", { class: "hint tool-hint", text: "If programmes are missing or wrong, Fetch first. If that doesn't fix it, Clear, then Fetch." }),
        el("div", { class: "row-actions" }, fetch, clear)));

    // Sports matching (12 Nov 2026): Settings > Programme Guide > "Match sports after each fetch".
    if ("sportsMatching" in t) {                            // older apps don't send it
      const sw = el("input", { type: "checkbox", "aria-label": "Match sports after each fetch" });
      sw.checked = !!t.sportsMatching;
      sw.addEventListener("change", async () => {
        const r = await run("setSportsMatching", { enabled: sw.checked });
        if (!r.ok) sw.checked = !sw.checked;
      });
      box.append(el("h4", { class: "hub-section", text: "Sports matching" }),
        el("div", { class: "card tool-card" }, el("div", { class: "opt-row" },
          el("div", { class: "grow" }, el("div", { class: "title", text: "Match sports after each fetch" }),
            el("div", { class: "sub wrap-sub", text: t.sportsMatching
              ? "On: every upcoming game is matched to their channels in the background, so fixtures, Replay and Director open instantly."
              : "Off: official broadcasters are still found automatically. Other channels are searched when they open a game." })),
          el("label", { class: "switch", title: "On or off" }, sw, el("span")))));
    }

    // Copy Setup
    const copy = el("button", { class: "item cat-row", type: "button" },
      el("div", { class: "grow" }, el("div", { class: "title", text: "Copy your setup to theirs" }),
        el("div", { class: "sub wrap-sub", text: "Playlists, categories, favourites and Sports Hub from your own device." })),
      el("span", { class: "chev", text: "›" }));
    copy.addEventListener("click", () => showTab("copy"));
    box.append(el("h4", { class: "hub-section", text: "Copy setup" }), el("div", { class: "list" }, copy));
  }

  function renderServers() {
    const list = $("server-list");
    list.replaceChildren();
    const servers = snapshot.servers || [];
    if (!servers.length) {
      list.append(el("p", { class: "empty", text: "No playlists yet. Add one below." }));
      $("add-server").hidden = false;
    }
    const enabledCount = servers.filter((s) => s.enabled).length;

    for (const s of servers) {
      const kindLabel = s.kind === "m3u" ? "Playlist link (M3U)" : s.kind === "manifest" ? "Add-on" : "Login (Xtream Codes)";
      const status = !s.enabled ? el("span", { class: "badge off", text: "Off" })
        : s.status === "expired" ? el("span", { class: "badge bad", text: "Expired" })
        : s.status === "suspended" ? el("span", { class: "badge bad", text: "Suspended" })
        : s.status === "active" ? el("span", { class: "badge good", text: "Working" }) : null;

      const toggle = el("input", { type: "checkbox", "aria-label": "Switch on or off" });
      toggle.checked = !!s.enabled;
      toggle.disabled = s.enabled && enabledCount <= 1;
      toggle.addEventListener("change", async () => {
        const r = await run("setServerEnabled", { id: s.id, enabled: toggle.checked });
        if (!r.ok) toggle.checked = !toggle.checked;
      });

      const card = el("div", { class: "server" },
        el("div", { class: "server-head" },
          el("div", { class: "grow" },
            el("div", { class: "server-name" }, s.name || "Playlist", status),
            el("div", { class: "server-meta", text: kindLabel + (s.username ? " · " + s.username : "") })),
          el("label", { class: "switch", title: "On or off" }, toggle, el("span"))));

      if (s.kind !== "manifest") {
        // Snapshots arrive whenever the device changes something (e.g. while it loads), so
        // reuse the open form unless this playlist itself changed: typing isn't wiped.
        const sig = JSON.stringify([s.name, s.url, s.username, s.password, s.epgURL]);
        let cached = editorCache.get(s.id);
        if (!cached || cached.sig !== sig) {
          cached = { sig, node: serverEditor(s) };
          editorCache.set(s.id, cached);
        }
        const editor = cached.node;
        editor.hidden = !openEditors.has(s.id);
        const editBtn = el("button", { class: "btn small", type: "button", text: editor.hidden ? "Fix login / edit" : "Close" });
        editBtn.addEventListener("click", () => {
          editor.hidden = !editor.hidden;
          editor.hidden ? openEditors.delete(s.id) : openEditors.add(s.id);
          editBtn.textContent = editor.hidden ? "Fix login / edit" : "Close";
        });
        card.append(el("div", { class: "row-actions" }, editBtn), editor);
      }
      list.append(card);
    }
  }

  function serverEditor(s) {
    const name = el("input", { value: s.name || "", maxlength: "60" });
    const url = el("input", { value: s.url || "", autocapitalize: "off", autocorrect: "off", spellcheck: "false" });
    const epg = el("input", { value: s.epgURL || "", autocapitalize: "off", autocorrect: "off", spellcheck: "false",
      placeholder: "Leave blank to use the playlist's own guide" });
    const box = el("div", { class: "server-edit" },
      el("label", { text: "Name" }), name,
      el("label", { text: s.kind === "m3u" ? "Playlist link" : "Server address" }), url);

    let user = null, pass = null;
    if (s.kind === "xtream") {
      user = el("input", { value: s.username || "", autocapitalize: "off", autocorrect: "off", spellcheck: "false", autocomplete: "off" });
      pass = el("input", { type: "password", value: s.password || "", autocapitalize: "off", autocorrect: "off", spellcheck: "false", autocomplete: "off" });
      const reveal = el("button", { class: "btn small", type: "button", text: "Show" });
      reveal.addEventListener("click", () => {
        pass.type = pass.type === "password" ? "text" : "password";
        reveal.textContent = pass.type === "password" ? "Show" : "Hide";
      });
      box.append(el("label", { text: "Username" }), user,
                 el("label", { text: "Password" }), el("div", { class: "pass-wrap" }, pass, reveal));
    }
    box.append(el("label", {}, "TV guide link ", el("span", { class: "muted", text: "(optional)" })), epg);

    const save = el("button", { class: "btn btn-white", type: "button", text: "Save and reload" });
    save.addEventListener("click", () => {
      const fields = { id: s.id, name: name.value, url: url.value, epgURL: epg.value };
      if (user) { fields.username = user.value; fields.password = pass.value; }
      run("updateServer", fields, save);
    });
    const remove = el("button", { class: "btn danger", type: "button", text: "Remove playlist" });
    remove.addEventListener("click", () => {
      if (confirm(`Remove "${s.name}" from their device? Its channels, guide and categories will be deleted. You can add it back later.`)) {
        openEditors.delete(s.id);
        run("removeServer", { id: s.id }, remove);
      }
    });
    box.append(el("div", { class: "row-actions" }, save, remove));
    return box;
  }

  // The form sits right under the button; open it in view with the cursor in the first field,
  // so the click always visibly does something (it used to open below the guide tools, off-screen).
  function openAddServer() {
    $("add-server").hidden = false;
    $("add-server").scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => $("add-url").focus({ preventScroll: true }), 300);
  }
  $("add-server-toggle").addEventListener("click", () => {
    if ($("add-server").hidden) openAddServer(); else $("add-server").hidden = true;
  });
  $("add-cancel").addEventListener("click", () => { $("add-server").hidden = true; });
  $("add-kind").addEventListener("change", () => {
    const m3u = $("add-kind").value === "m3u";
    $("add-login").hidden = m3u;
    $("add-url-label").textContent = m3u ? "Playlist link" : "Server address";
    $("add-url").placeholder = m3u ? "http://example.com/get.php?username=…&type=m3u_plus" : "http://example.com:8080";
  });
  $("add-save").addEventListener("click", async () => {
    const fields = {
      kind: $("add-kind").value, name: $("add-name").value, url: $("add-url").value,
      username: $("add-user").value, password: $("add-pass").value, epgURL: $("add-epg").value,
    };
    const m3u = fields.kind === "m3u";
    if (!fields.url.trim()) { toast(m3u ? "Enter the playlist link." : "Enter the server address.", true); $("add-url").focus(); return; }
    if (!m3u && (!fields.username.trim() || !fields.password.trim())) { toast("Enter the username and password.", true); return; }
    toast(m3u ? "Adding it on their device…" : "Checking the login on their device. This can take up to a minute…");
    const r = await run("addServer", fields, $("add-save"));
    if (r.ok) {
      for (const id of ["add-name", "add-url", "add-user", "add-pass", "add-epg"]) $(id).value = "";
      $("add-server").hidden = true;
    }
  });
  $("reload-all").addEventListener("click", () => run("reload", {}, $("reload-all")));

