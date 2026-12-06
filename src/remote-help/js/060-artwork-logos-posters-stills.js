  // ---------- Artwork: logos, posters, stills ----------
  // The page loads no outside images (CSP: provider art is often plain http, and nothing here
  // calls anyone else), so their DEVICE sends small `data:` thumbnails over the encrypted link
  // (`thumbnails`, at most 10 a reply). Rows draw a placeholder with the first letter at once;
  // the picture drops in when it arrives. Cached for the visit, so re-renders are instant.
  const thumbs = { cache: new Map(), pending: new Map(), running: false, off: false };
  function art(url, kind, label) {
    const box = el("span", { class: `art art-${kind}`, "aria-hidden": "true" });
    const letter = String(label || "").replace(/^(the|a)\s+/i, "").trim().charAt(0).toUpperCase();
    box.append(el("span", { class: "art-letter", text: letter }));
    if (!url || thumbs.off) return box;
    const key = kind + "|" + url;
    box.dataset.art = key;
    const hit = thumbs.cache.get(key);
    if (hit) setArt(box, hit);
    else if (hit === undefined) { thumbs.pending.set(key, { url, kind }); loadThumbs(); }
    return box;
  }
  function setArt(box, src) {
    // Keeps anything laid over the picture (an episode's progress bar).
    box.querySelectorAll(".art-letter, img").forEach((n) => n.remove());
    box.prepend(el("img", { src, alt: "", decoding: "async" }));
    box.classList.add("has-img");
  }
  async function loadThumbs() {
    if (thumbs.running) return;
    thumbs.running = true;
    await new Promise((r) => setTimeout(r, 30));            // let the whole render queue up first
    while (thumbs.pending.size && !thumbs.off) {
      const first = thumbs.pending.values().next().value;
      const batch = [...thumbs.pending.entries()].filter(([, v]) => v.kind === first.kind).slice(0, 10);
      let r;
      try { r = await command("thumbnails", { kind: first.kind, urls: batch.map(([, v]) => v.url) }); }
      catch (_) { r = { ok: false }; }
      if (!r.ok) { thumbs.off = true; break; }               // an older app: placeholders it is
      const got = r.thumbs || {};
      let progressed = false;
      for (const [key, v] of batch) {
        if (!(v.url in got)) continue;                        // over the reply budget: next round
        progressed = true;
        thumbs.pending.delete(key);
        thumbs.cache.set(key, got[v.url]);
        if (!got[v.url]) continue;
        document.querySelectorAll(`[data-art="${CSS.escape(key)}"]`).forEach((b) => setArt(b, got[v.url]));
      }
      if (!progressed) for (const [key] of batch) { thumbs.pending.delete(key); thumbs.cache.set(key, ""); }
    }
    thumbs.running = false;
  }

  // Results from several playlists: one titled block per playlist (in the order they first
  // come), like the app's own sections. One playlist: just the list.
  const collapsedSources = new Set();
  function bySource(rows, makeRow, listClass = "list", collapsible = false) {
    const order = [], groups = new Map();
    for (const r of rows) {
      const k = r.source || "";
      if (!groups.has(k)) { groups.set(k, []); order.push(k); }
      groups.get(k).push(r);
    }
    if (order.length <= 1) return [el("div", { class: listClass }, rows.map(makeRow))];
    if (collapsible) return order.map((k) => {
      const shut = collapsedSources.has(k);
      const head = el("button", { class: "source-head source-toggle", type: "button", "aria-expanded": String(!shut) },
        el("span", { class: "source-name", text: k || "Other" }),
        el("span", { class: "subtab-badge", text: String(groups.get(k).length) }),
        el("span", { class: "source-chev", text: "›" }));
      const body = el("div", { class: listClass }, groups.get(k).map(makeRow));
      const sec = el("section", { class: "source-group" + (shut ? " collapsed" : "") }, head, body);
      head.addEventListener("click", () => {
        const now = !sec.classList.toggle("collapsed");
        if (now) collapsedSources.delete(k); else collapsedSources.add(k);
        head.setAttribute("aria-expanded", String(now));
      });
      return sec;
    });
    return order.map((k) => el("section", { class: "source-group" },
      el("div", { class: "source-head" },
        el("span", { class: "source-name", text: k || "Other" }),
        el("span", { class: "subtab-badge", text: String(groups.get(k).length) })),
      el("div", { class: listClass }, groups.get(k).map(makeRow))));
  }

  // A channel's name, with the catch-up (timeshift) mark when the channel can rewind.
  function chanTitle(c) {
    return el("div", { class: "title chan-name" }, el("span", { class: "chan-text", text: c.name }),
      c.catchup ? el("span", { class: "catchup-ico", role: "img", title: "Catch-up: can rewind and watch earlier programmes", "aria-label": "Catch-up" }) : null);
  }

  // The row that's on their screen says so ("Playing"), like the app's own lists.
  function isOnScreen(key) {
    const np = nowPlaying();
    return !!(np.active && np.key && np.key === key);
  }
  // Watch from a guide category: the TV's Guide moves to that category too, so the person
  // being helped can change channel from there. Not for search results or Sports Hub games
  // (those open the game's page instead).
  function guideSpot(extra) {
    if (extra && extra.fixture) return {};
    const g = remote.guide;
    if (remote.mode !== "guide" || !g.category || (g.filter || "").trim()) return {};
    return { category: g.category.key };
  }
  function channelRow(c, extra) {
    const on = isOnScreen(c.server + "|" + c.channel);
    const watch = el("button", { class: "btn small " + (on ? "btn-playing" : "btn-white"), type: "button", text: on ? "Playing" : "▶ Watch" });
    watch.addEventListener("click", () => run("playChannel", { server: c.server, channel: c.channel, ...guideSpot(extra), ...(extra || {}) }, watch).then(() => setTimeout(pollPlayer, 1500)));
    let progress = null;
    if (c.nowStart && c.nowEnd) {
      const pct = Math.max(0, Math.min(100, ((Date.now() / 1000 - c.nowStart) / (c.nowEnd - c.nowStart)) * 100));
      const bar = el("span", { class: "prog-fill" });
      bar.style.width = pct + "%";
      progress = el("span", { class: "prog" }, bar);
    }
    return el("div", { class: "item chan with-art" },
      art(c.image, "logo", c.name),
      el("div", { class: "grow" },
        chanTitle(c),
        c.now ? el("div", { class: "now-line" }, el("span", { class: "now-title", text: c.now }),
          c.nowEnd ? el("span", { class: "sub", text: ` · until ${timeText(c.nowEnd)}` }) : null) : el("div", { class: "sub", text: c.source || "No guide information" }),
        progress,
        c.next ? el("div", { class: "sub", text: `Next: ${c.next} · ${timeText(c.nextStart)}` }) : null),
      watch);
  }

  function renderRemote() {
    const panel = $("tab-remote");
    document.body.classList.toggle("wide-guide", currentTab === "remote" && remote.mode === "guide" && !mc.open && guideIsGrid());
    const keepFocus = document.activeElement && document.activeElement.dataset.remotefilter;
    panel.replaceChildren();
    document.querySelectorAll(".epg-cat-scrim").forEach((n) => n.remove());
    document.body.classList.toggle("mc-open", !!mc.open);
    if (mc.open) { renderMatchCentre(panel); return; }

    // On their screen now, with the player's controls while something plays.
    const np = nowPlaying();
    renderNowPlaying(ensureDock());

    const modes = el("div", { class: "remote-modes", role: "tablist" },
      pill("📺 Guide", null, remote.mode === "guide", () => remoteMode("guide", true)),
      pill("🏆 Sports Hub", null, remote.mode === "sports", () => remoteMode("sports", true)),
      LIVE_MODE_ENABLED ? pill("📡 Live", null, remote.mode === "live", () => remoteMode("live", true)) : null,
      tabOn("Movies") ? pill("🎬 Movies", null, remote.mode === "vod", () => remoteMode("vod", true)) : null,
      tabOn("Series") ? pill("🎞️ Series", null, remote.mode === "series", () => remoteMode("series", true)) : null,
      pill("Tabs", null, remote.mode === "goto", () => remoteMode("goto", true)));
    const scrollX = ($("remote-bar").firstChild || {}).scrollLeft || 0;
    $("remote-bar").replaceChildren(modes);
    modes.scrollLeft = scrollX;
    requestAnimationFrame(() => {
      const on = modes.querySelector(".active");
      if (on && (on.offsetLeft < modes.scrollLeft || on.offsetLeft + on.offsetWidth > modes.scrollLeft + modes.clientWidth)) on.scrollIntoView({ inline: "center", block: "nearest" });
    });

    if (remote.mode === "goto") {
      // Their tabs, as their app shows them (only the ones switched on).
      const tabs = snapshot.tabs || ["Home", "Guide", "Series", "Movies", "Sports Hub", "Settings"];
      panel.append(el("p", { class: "hint", text: np.active
        ? "Switches the tab on their screen. This stops what's playing."
        : "Switches the tab on their screen." }));
      const ICONS = { "Home": "🏠", "Guide": "📺", "Series": "🎞️", "Movies": "🎬", "Sports Hub": "🏆", "Settings": "⚙️" };
      const list = el("div", { class: "list" });
      for (const tab of tabs) {
        const here = snapshot.currentTab === tab;
        const row = el("button", { class: "item cat-row" + (here ? " current-tab" : ""), type: "button" },
          el("span", { class: "tab-ico", text: ICONS[tab] || "•" }),
          el("span", { class: "grow title", text: tab }),
          here ? el("span", { class: "subtab-badge", text: "On screen" }) : el("span", { class: "chev", text: "›" }));
        row.addEventListener("click", () => {
          if (here && !(np.active && np.fullScreen)) return;
          if (np.active && !confirm(`Switch them to ${tab}? This stops ${np.name}.`)) return;
          run("goTo", { tab }, row);
        });
        list.append(row);
      }
      panel.append(list);
      return;
    }

    document.body.classList.toggle("live-on", remote.mode === "live" && currentTab === "remote" && !mc.open);
    if (remote.mode === "live") { renderLive(panel); return; }
    if (remote.mode === "guide") renderRemoteGuide(panel);
    else if (remote.mode === "vod" || remote.mode === "series") renderRemoteVod(panel, remote.mode);
    else renderRemoteSports(panel);

    if (keepFocus) {
      const f = panel.querySelector("input[data-remotefilter]");
      if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
    }
  }


