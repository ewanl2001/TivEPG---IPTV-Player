  // ---------- Match centre: the app's match screen, on the phone ----------
  // `matchCentre` returns the device's own detail record. The match on THEIR screen comes held
  // to their picture (StreamSyncEngine.present on the device), so nothing here runs ahead of
  // their TV. Polled while open: 5s for a synced live match, 20s live, 60s otherwise.
  const mc = { open: false, id: null, code: null, league: null, data: null, table: null, synced: false, delay: null,
               tab: null, pickedTab: false, lineupSide: "home", innings: null, groupsAll: false, timer: null, error: null };

  function openMatchCentre(id, opts = {}) {
    Object.assign(mc, { open: true, id, code: opts.code || null, league: opts.league || null, data: null, table: null,
                        synced: false, delay: null, tab: null, pickedTab: false, lineupSide: "home", innings: null, groupsAll: false, error: null,
                        highlight: opts.highlight || null });
    remote.scrollBack = window.scrollY;
    navPush();
    renderRemote();
    window.scrollTo({ top: 0 });
    loadMatchCentre(true);
  }
  function closeMatchCentre() {
    mc.open = false;
    clearTimeout(mc.timer);
    renderRemote();
    if (remote.scrollBack) window.scrollTo({ top: remote.scrollBack });
  }
  async function loadMatchCentre(first = false) {
    clearTimeout(mc.timer);
    if (!mc.open) return;
    // Away from the Remote (or the page hidden): wait, don't keep asking their device.
    if (!first && (currentTab !== "remote" || document.hidden)) { mc.timer = setTimeout(() => loadMatchCentre(), 5000); return; }
    const id = mc.id;
    const r = await command("matchCentre", { fixture: id, code: mc.code, league: mc.league, table: first || !mc.table });
    if (!mc.open || mc.id !== id) return;
    if (r.ok) {
      mc.data = r.match;
      if (r.table) mc.table = r.table;
      mc.synced = !!r.synced;
      mc.delay = r.delay ?? null;
      if (r.highlight) mc.highlight = r.highlight;
      mc.error = null;
    } else if (!mc.data) {
      mc.error = r.message || "Couldn't load that match.";
    }
    if (currentTab === "remote" && !document.hidden && !busy("tab-remote")) renderRemote();
    const live = mc.data && mcState(mc.data) === "in";
    mc.timer = setTimeout(() => loadMatchCentre(), live ? (mc.synced ? 5000 : 20000) : 60000);
  }

