  // ---------- SportsHub Live: the player's L-frame, full screen, for a laptop or iPad ----------
  // The same frame the app draws around the picture (rail on the right, strip along the bottom,
  // scores band, goal alert), with the picture's space given to every live game in their hub.
  // Tap a game: its stats fill the rail. Data from the device (`liveBoard`: live games, the
  // LATEST GOALS board, today's results and fixtures, live tables) and `matchCentre` for a game.
  const live = { data: null, timer: null, round: 0, tables: [], seen: null, focus: null, focusData: null, tab: "Scores",
                 filter: "All", flash: null, flashTimer: null, wake: null, focusTimer: null };
  function liveStart() {
    clearTimeout(live.timer);
    const load = async () => {
      const wantTables = live.round % 4 === 0;
      live.round++;
      const r = await command("liveBoard", { tables: wantTables });
      if (remote.mode !== "live") return;
      if (r.ok) {
        // A goal nobody's seen yet (not on the first load): the alert, as the TV's.
        const ids = new Set((r.goals || []).map((g) => g.id));
        if (live.seen) {
          const fresh = (r.goals || []).filter((g) => !live.seen.has(g.id) && g.kind === "goal");
          if (fresh.length) liveFlash(fresh[0]);
        }
        live.seen = ids;
        live.data = r;
        if (r.tables) live.tables = r.tables;
      } else if (!live.data) live.data = { error: r.message || "Their app doesn't have SportsHub Live on the Remote yet. Update TivEPG on it." };
      if (currentTab === "remote" && !busy("tab-remote")) renderRemote();
      live.timer = setTimeout(load, document.hidden ? 60000 : 30000);
    };
    load();
    liveWake(true);
  }
  function liveStop() {
    clearTimeout(live.timer); clearTimeout(live.focusTimer); live.timer = null;
    liveWake(false);
  }
  // Keep a laptop awake while Live is up (Screen Wake Lock, where the browser has it).
  async function liveWake(on) {
    try {
      if (on && "wakeLock" in navigator && !live.wake) { live.wake = await navigator.wakeLock.request("screen"); live.wake.addEventListener("release", () => { live.wake = null; }); }
      if (!on && live.wake) { await live.wake.release(); live.wake = null; }
    } catch (_) {}
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && remote.mode === "live" && currentTab === "remote") liveWake(true); });

  function liveFlash(g) {
    live.flash = g;
    clearTimeout(live.flashTimer);
    live.flashTimer = setTimeout(() => { live.flash = null; if (remote.mode === "live") renderRemote(); }, 6000);
  }
  async function liveFocus(ev) {
    live.focus = ev; live.focusData = null; live.tab = "Stats";
    renderRemote();
    clearTimeout(live.focusTimer);
    const load = async () => {
      if (!live.focus || live.focus.id !== ev.id) return;
      const r = await command("matchCentre", { fixture: ev.id, league: ev.league, table: false });
      if (!live.focus || live.focus.id !== ev.id) return;
      if (r.ok) live.focusData = r.match;
      if (remote.mode === "live" && !busy("tab-remote")) renderRemote();
      live.focusTimer = setTimeout(load, 20000);
    };
    load();
  }
  const liveColor = (c, f) => { const v = String(c || "").replace(/^#/, ""); return /^[0-9a-f]{6}$/i.test(v) ? "#" + v : f; };
  const liveShortLeague = (l) => { const s = String(l || ""); const w = s.split(/\s+/); return w.length > 1 ? w.map((x) => x[0]).join("").slice(0, 4).toUpperCase() : s.slice(0, 4).toUpperCase(); };

