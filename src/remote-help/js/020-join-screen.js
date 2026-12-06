  // ---------- join screen ----------
  function startJoin() {
    const digits = $("code").value.replace(/\D/g, "");
    if (digits.length !== 6) {
      $("join-error").textContent = "The number has 6 digits.";
      $("join-error").hidden = false;
      return;
    }
    code = digits;
    helperName = $("name").value.trim().slice(0, 30);
    if (helperName && !ownDevice) localStorage.setItem("rh-name", helperName);
    $("join-error").hidden = true;
    $("join").disabled = true;
    ended = false;
    everConnected = false;
    reconnectTries = 0;
    $("connecting-text").textContent = "Connecting to their device…";
    show("connecting");
    // Don't leave the number in the address bar (or in history) once it's been used.
    history.replaceState(null, "", location.pathname);
    connect();
  }

  $("code").addEventListener("input", (e) => {
    const d = e.target.value.replace(/\D/g, "").slice(0, 6);
    e.target.value = d.length > 3 ? d.slice(0, 3) + " " + d.slice(3) : d;
  });
  $("code").addEventListener("keydown", (e) => e.key === "Enter" && $("name").focus());
  $("name").addEventListener("keydown", (e) => e.key === "Enter" && startJoin());
  $("join").addEventListener("click", startJoin);
  $("again").addEventListener("click", () => {
    snapshot = null;
    $("code").value = "";
    $("join").disabled = false;
    show("join");
    $("code").focus();
  });

  // ---------- tabs ----------
  // App-style navigation: a home screen of cards, each opening its own page. The browser's
  // Back button returns to the cards.
  let currentTab = null;
  const SECTIONS = [
    { id: "health", title: "Check-up", icon: "#i-pulse", tint: "red" },
    { id: "playlists", title: "Playlists", icon: "#i-list", tint: "blue" },
    { id: "live", title: "TV Channels", icon: "#i-tv", tint: "blue" },
    { id: "vod", title: "Movies", icon: "#i-film", tint: "purple" },
    { id: "series", title: "Series", icon: "#i-stack", tint: "purple" },
    { id: "custom", title: "Custom Categories", icon: "#i-folder", tint: "teal" },
    { id: "sports", title: "Sports Hub", icon: "#i-trophy", tint: "green" },
    { id: "favourites", title: "Favourites & Home", icon: "#i-star", tint: "gold" },
    { id: "settings", title: "Settings", icon: "#i-gear", tint: "grey" },
    { id: "remote", title: "TivEPG Remote", icon: "#i-remote", tint: "blue" },
    { id: "selection", title: "Category & Sport Selection", icon: "#i-stack", tint: "purple" },
    { id: "copy", title: "Copy Setup", icon: "#i-copy", tint: "grey" },
  ];

  function showTab(name, push = true) {
    currentTab = name;
    document.querySelectorAll(".epg-cat-scrim").forEach((n) => n.remove());
    try { remote.guide.catMenu = false; } catch (_) {}
    const section = SECTIONS.find((x) => x.id === name);
    $("home-grid").hidden = !!name;
    document.querySelector(".device-head").hidden = !!name;
    $("section-bar").hidden = !name;
    $("section-title").textContent = section ? section.title : "";
    // The Remote is an app screen: one slim bar (back, its own tabs), sections pinned under it.
    document.body.classList.toggle("remote-app", name === "remote");
    $("remote-bar").hidden = name !== "remote";
    for (const panel of document.querySelectorAll(".tab-panel")) panel.hidden = panel.id !== "tab-" + name;
    if (push) history.pushState({ section: name, depth: 0 }, "");
    if (name === "remote") {
      navRestoring++;
      try { remoteMode(remote.mode === "goto" ? "goto" : remote.mode); } finally { navRestoring--; }
      if (push) history.replaceState({ section: "remote", depth: 0, r: navState() }, "");
      startPlayerPoll();
    }
    else if (typeof remoteRefreshEvery === "function") { remoteRefreshEvery(0); startPlayerPoll(false); }
    if (name !== "remote") { document.body.classList.remove("wide-guide", "live-on"); if (typeof liveStop === "function") liveStop(); }
    if (name !== "remote" && $("np-dock")) { $("np-dock").hidden = true; document.body.classList.remove("has-dock"); }
    window.scrollTo({ top: 0 });
    if (!name) renderHome();
    if (name === "selection") renderSelection();
  }
  $("back").addEventListener("click", () => {
    if (history.state && history.state.section) history.back(); else showTab(null);
  });
  $("home").addEventListener("click", () => { if (currentTab) showTab(null); });
  window.addEventListener("popstate", (e) => {
    if ($("screen-help").hidden) return;
    const st = e.state || {};
    if (st.section === "remote" && st.r) {
      if (currentTab === "remote") { applyNav(st.r); return; }
      navRestoring++;
      try { applyNav(st.r, true); showTab("remote", false); } finally { navRestoring--; }
      return;
    }
    showTab(st.section || null, false);
  });

