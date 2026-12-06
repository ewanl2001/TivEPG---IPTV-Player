  // ----- reading the record -----
  const mcState = (f) => (f.status && (f.status.state || (f.status.short === "FT" ? "post" : null))) || "pre";
  const mcIsLive = (f) => mcState(f) === "in";
  const mcIsDone = (f) => mcState(f) === "post";
  const isSport = (f, s) => String(f.sport || "").toLowerCase() === s;
  function mcStatusText(f) {
    const st = f.status || {};
    if (f.cricket) {
      if (f.cricket.inBreak && f.cricket.breakLabel) return f.cricket.breakLabel;
      if (mcIsLive(f)) return f.cricket.dayLabel || "Live";
    }
    if (mcIsLive(f)) {
      const d = String(st.description || st.detail || "");
      if (/half/i.test(d) && /time/i.test(d) || st.short === "HT") return "Half time";
      return st.clock && st.clock !== "0'" ? st.clock : (d || "Live");
    }
    if (mcIsDone(f)) return st.description && st.description.length < 14 ? st.description : "Full time";
    const t = Date.parse(f.startTime) / 1000;
    return isNaN(t) ? "" : `${dayText(t)} · ${timeText(t)}`;
  }
  const sideOf = (f, e) => {
    const id = String(e.teamId || "");
    if (id && f.home && String(f.home.id || "").replace(/^\D+-/, "") === id.replace(/^\D+-/, "")) return "home";
    if (id && f.away && String(f.away.id || "").replace(/^\D+-/, "") === id.replace(/^\D+-/, "")) return "away";
    if (e.team && f.home && e.team === f.home.name) return "home";
    if (e.team && f.away && e.team === f.away.name) return "away";
    return null;
  };
  const evKind = (e) => {
    const t = String(e.type || "").toLowerCase();
    if (/own goal/.test(t)) return "og";
    if (/penalty.*(scored|goal)/.test(t)) return "pen";
    if (/penalty.*(missed|saved)/.test(t)) return "penmiss";
    if (/goal|touchdown|field goal|try\b|home run/.test(t) || e.scoringPlay) return "goal";
    if (/red card|second yellow/.test(t)) return "red";
    if (/yellow/.test(t)) return "yellow";
    if (/substitution|sub\b/.test(t)) return "sub";
    if (/var|disallowed/.test(t)) return "var";
    return "other";
  };
  const EV_ICON = { goal: "⚽", pen: "⚽", og: "⚽", penmiss: "✕", red: "", yellow: "", sub: "⇄", var: "VAR", other: "•" };
  const minuteNum = (e) => {
    const m = String(e.time || "").match(/(\d+)(?:'?\s*\+\s*(\d+))?/);
    return m ? Number(m[1]) + (m[2] ? Number(m[2]) / 100 : 0) : 0;
  };
  function teamColor(t, fallback, key = "color") {
    const c = String((t && t[key]) || "").replace(/^#?/, "#");
    return /^#[0-9a-f]{6}$/i.test(c) && !/^#(000000|ffffff)$/i.test(c) ? c : fallback;
  }
  // The two sides' colours, the away one swapped when they'd read as the same (the app's
  // clash rule): its second colour, else a neutral blue.
  function mcColors(f) {
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const hsl = (h) => {
      const [r, g, b] = rgb(h).map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      const hue = d === 0 ? 0 : mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      return { h: (hue * 60 + 360) % 360, s: d === 0 ? 0 : d / (1 - Math.abs(mx + mn - 1)) };
    };
    // Same at a glance: close in RGB, or the same hue family when both are strong colours
    // (United's red and Villa's claret are far apart in RGB and still both "red").
    const near = (a, b) => {
      const x = rgb(a), y = rgb(b);
      if (Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 120) return true;
      const p = hsl(a), q = hsl(b), dh = Math.min(Math.abs(p.h - q.h), 360 - Math.abs(p.h - q.h));
      return p.s > 0.35 && q.s > 0.35 && dh < 28;
    };
    const home = teamColor(f.home, "#1E7CFF");
    let away = teamColor(f.away, "#E5484D");
    if (near(home, away)) {
      const alt = teamColor(f.away, null, "altColor");
      away = alt && !near(home, alt) ? alt : near(home, "#5FB7E6") ? "#E8EDF5" : "#5FB7E6";
    }
    return { home, away };
  }
  // ESPN's stat labels as the app shows them.
  const STAT_NAMES = { "shots": "Shots", "on goal": "Shots on target", "corner kicks": "Corners", "on target %": "Shot accuracy",
    "effective tackles": "Tackles won", "effective clearances": "Clearances", "accurate passes": "Accurate passes" };
  const statName = (raw) => {
    const k = String(raw || "").toLowerCase();
    if (STAT_NAMES[k]) return STAT_NAMES[k];
    return raw === String(raw).toUpperCase() ? k.charAt(0).toUpperCase() + k.slice(1) : raw;
  };
  const shortName = (n) => String(n || "").split(" ").length > 1 ? String(n).split(" ").slice(-1)[0] : String(n || "");

