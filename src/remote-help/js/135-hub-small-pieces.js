  // ----- small pieces -----
  const hubLead = (ev) => ev.awayFirst
    ? { name: ev.away, logo: ev.awayLogo, score: ev.awayScore }
    : { name: ev.home, logo: ev.homeLogo, score: ev.homeScore };
  const hubTrail = (ev) => ev.awayFirst
    ? { name: ev.home, logo: ev.homeLogo, score: ev.homeScore }
    : { name: ev.away, logo: ev.awayLogo, score: ev.awayScore };
  function hubScores(ev) {
    // Older apps send only "2–1" (home first).
    let h = ev.homeScore, a = ev.awayScore;
    if ((h === undefined || a === undefined) && ev.score) {
      const m = String(ev.score).match(/(\d+)\D+(\d+)/);
      if (m) { h = +m[1]; a = +m[2]; }
    }
    return ev.awayFirst ? [a, h] : [h, a];
  }
  const hubIsAmerican = (ev) => /american football|basketball|baseball|hockey/i.test(ev.sport || "")
    || /^(NFL|NBA|MLB|NHL|WNBA|NCAAF|NCAAB)$/i.test(ev.league || "");
  const hubDone = (ev) => (hubIsAmerican(ev) ? "FINAL" : "FT");
  const hubClock = (ev) => {
    const l = String(ev.label || ev.status || "").trim();
    return !l || /^(live|in ?play|inprogress)$/i.test(l) ? "LIVE" : l.replace(/^in progress$/i, "LIVE");
  };
  function hubSoon(ev) {
    const mins = Math.round((ev.kickoff * 1000 - Date.now()) / 60000);
    if (mins <= 0) return "Starting";
    if (mins < 60) return `In ${mins} min`;
    if (mins < 6 * 60) return `In ${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`;
    return "";
  }
  const hubShortDate = (t) => new Date(t * 1000).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const hubCrest = (url, label, cls = "") => {
    const a = art(url, "logo", label);
    a.classList.add("hub-crest");
    if (cls) a.classList.add(...cls.split(" "));
    return a;
  };
  const hubPlaying = (ev) => {
    const np = nowPlaying();
    return np.active && np.fixtureID && String(np.fixtureID) === String(ev.id);
  };

