  // ---------- Remote: browse their guide and Sports Hub, and put things on their screen ----------
  // Browsing here never touches their screen (changing tab stops what's playing): only Watch
  // and the Tabs buttons do anything on their device.
  const remote = {
    mode: "guide",
    guide: { groups: null, open: new Set(["pinned"]), category: null, channels: null, filter: "",
             search: null, searchFor: "", searchTimer: null },
    sports: { dest: null, events: null, view: "fixtures", filter: "All", table: null, tableTried: false, ticker: null,
              event: null, eventCode: null, channels: null, picker: false, pickSport: null, pickQuery: "" },
    // Movies and Series: categories in their tab's order, then titles, then (series) episodes.
    vod: { cats: null, cat: null, titles: null, more: false, query: "", searching: false, filter: "" },
    series: { cats: null, cat: null, titles: null, more: false, query: "", searching: false, filter: "", show: null, episodes: null, season: null },
    timer: null,
  };
  const timeText = (t) => new Date(t * 1000).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  const dayText = (t) => {
    const d = new Date(t * 1000), today = new Date();
    const diff = Math.round((new Date(d.toDateString()) - new Date(today.toDateString())) / 86400000);
    return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" });
  };

  function remoteRefreshEvery(ms, fn) {
    clearInterval(remote.timer);
    remote.timer = ms ? setInterval(() => { if (currentTab === "remote" && !document.hidden) fn(); }, ms) : null;
  }

  // SportsHub Live (teletext) is switched off for now; the code stays. Flip to true to bring it back.
  const LIVE_MODE_ENABLED = false;

  async function remoteMode(mode, fromBar = false) {
    if (mode === "live" && !LIVE_MODE_ENABLED) mode = "guide";
    // Leaving the match centre from the app bar: close it, or it stays drawn over every tab.
    if (fromBar && mc.open) { mc.open = false; clearTimeout(mc.timer); document.body.classList.remove("mc-open"); }
    remote.mode = mode;
    navPush();
    remoteRefreshEvery(0);
    if (mode === "guide") {
      if (remote.guide.category) openGuideCategory(remote.guide.category, false);
      else loadGuideGroups();
    } else if (mode === "sports") {
      hubOpen(remote.sports.dest || UPCOMING_DEST);
    } else if (mode === "vod" || mode === "series") {
      if (!remote[mode].cats) loadVodCategories(mode);
    } else if (mode === "live") {
      liveStart();
    }
    if (mode !== "live") liveStop();
    renderRemote();
  }

  async function loadGuideGroups() {
    const r = await command("guideCategories", {});
    remote.guide.groups = r.ok ? r.groups : [];
    renderRemote();
  }

  async function openGuideCategory(cat, follow = true) {
    remote.guide.category = cat;
    if (follow) { remote.guide.channels = null; navPush(); }
    renderRemote();
    const load = async () => {
      const w = guideWindow();
      remote.guide.window = w;
      const r = await command("guideChannels", { key: cat.key, from: w.from, to: w.to });
      if (remote.guide.category && remote.guide.category.key === cat.key) {
        remote.guide.channels = r.ok ? r.channels : [];
        if (!busy("tab-remote")) renderRemote();
      }
    };
    await load();
    remoteRefreshEvery(60000, load);
  }

  function busy(id) {
    const a = document.activeElement;
    return a && $(id).contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName);
  }

  function crumb(parts) {
    // parts: [label, onClick|null]...
    return el("div", { class: "crumbs" }, parts.map(([label, go], i) => {
      if (!go) return el("span", { class: "crumb current", text: label });
      const b = el("button", { class: "crumb", type: "button", text: (i === 0 ? "‹ " : "") + label });
      b.addEventListener("click", go);
      return b;
    }));
  }

