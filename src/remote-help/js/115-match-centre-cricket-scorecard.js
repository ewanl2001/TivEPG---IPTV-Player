  // ----- Cricket scorecard -----
  function mcScorecard(body, f) {
    const cards = (f.cricket && f.cricket.scorecard) || [];
    if (!cards.length) { body.append(el("p", { class: "empty", text: "No scorecard yet." })); return; }
    const current = ((f.cricket.innings || []).find((i) => i.isCurrent) || {}).number;
    if (!cards.some((c) => c.number === mc.innings)) mc.innings = current || cards[cards.length - 1].number;
    body.append(el("div", { class: "subtabs" }, cards.map((c) => {
      const total = (f.cricket.innings || []).find((i) => i.number === c.number);
      const b = el("button", { class: "subtab" + (c.number === mc.innings ? " active" : ""), type: "button",
        text: `${shortName(c.teamName) || "Innings " + c.number}${total ? " " + (total.allOut ? total.runs : `${total.runs}/${total.wickets}`) : ""}` });
      b.addEventListener("click", () => { mc.innings = c.number; renderRemote(); });
      return b;
    })));
    const c = cards.find((x) => x.number === mc.innings);
    const bat = el("table", { class: "mc-cricket" },
      el("thead", {}, el("tr", {}, el("th", { class: "team", text: "Batter" }), el("th", { text: "R" }), el("th", { text: "B" }), el("th", { text: "4s" }), el("th", { text: "6s" }), el("th", { text: "SR" }))),
      el("tbody", {}, (c.batting || []).map((b) => el("tr", { class: b.out === false ? "notout" : "" },
        el("td", { class: "team" }, el("div", { text: b.name + (b.out === false ? "*" : "") }), b.dismissal ? el("div", { class: "sub", text: b.dismissal }) : null),
        el("td", { class: "pts", text: String(b.runs) }), el("td", { text: String(b.balls) }), el("td", { text: String(b.fours) }), el("td", { text: String(b.sixes) }), el("td", { text: b.strikeRate || "" })))));
    const bowl = el("table", { class: "mc-cricket" },
      el("thead", {}, el("tr", {}, el("th", { class: "team", text: "Bowler" }), el("th", { text: "O" }), el("th", { text: "M" }), el("th", { text: "R" }), el("th", { text: "W" }), el("th", { text: "Econ" }))),
      el("tbody", {}, (c.bowling || []).map((b) => el("tr", {},
        el("td", { class: "team", text: b.name }), el("td", { text: b.overs }), el("td", { text: String(b.maidens) }), el("td", { text: String(b.runs) }),
        el("td", { class: "pts", text: String(b.wickets) }), el("td", { text: b.economy || "" })))));
    body.append(el("div", { class: "card mc-card mc-table-card" }, el("div", { class: "mc-card-title", text: `${c.teamName || ""} batting` }), bat),
      el("div", { class: "card mc-card mc-table-card" }, el("div", { class: "mc-card-title", text: "Bowling" }), bowl));
  }

  // ---------- Catch-up scrub bar ----------
  // Right = live, left = as far back as the span shows (2h / 6h / 24h, capped at the channel's
  // catch-up window). Dragging shows the time and the programme there; letting go rewinds
  // their TV to it (`timeshiftTo`). The guide's programmes for the span come from the device
  // (`timeshiftGuide`), refreshed once a minute.
  const scrub = { span: null, channel: null, programmes: null, fetchedAt: 0, loading: false };
  const agoText = (sec) => {
    sec = Math.max(0, Math.round(sec));
    if (sec < 60) return "live";
    const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
    return (h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m} min`) + " ago";
  };
  function scrubBar(np) {
    const windowSec = np.window || 86400;
    const behind = np.kind === "timeshift" ? Math.max(0, np.behind || 0) : 0;
    const spans = [2, 6, 24].map((h) => h * 3600).filter((s, i) => i === 0 || s <= windowSec);
    if (scrub.channel !== np.name) Object.assign(scrub, { channel: np.name, span: null, programmes: null, fetchedAt: 0 });
    if (!scrub.span || behind > scrub.span) scrub.span = spans.find((s) => s >= behind) || spans[spans.length - 1];
    const span = Math.min(scrub.span, windowSec);
    const now = Date.now() / 1000;
    if (!scrub.loading && (!scrub.programmes || now - scrub.fetchedAt > 60 || scrub.programmes.span !== span)) {
      scrub.loading = true;
      command("timeshiftGuide", { hours: span / 3600 }).then((r) => {
        scrub.loading = false;
        scrub.programmes = { span, list: r.ok ? r.programmes || [] : [] };
        scrub.fetchedAt = Date.now() / 1000;
        const box = $("np-box");
        if (box && !remote.scrubbing) renderNowPlaying(box);
      });
    }

    const wrap = el("div", { class: "scrub" });
    wrap.append(el("div", { class: "scrub-head" },
      el("span", { class: "scrub-title" }, el("span", { class: "catchup-ico", "aria-hidden": "true" }), " Catch-up"),
      el("div", { class: "seg small" }, spans.map((sp) => {
        const b = el("button", { class: "subtab" + (sp === span ? " active" : ""), type: "button", text: `${sp / 3600}h` });
        b.addEventListener("click", () => { scrub.span = sp; renderNowPlaying($("np-box")); });
        return b;
      }))));

    // The track: programme blocks under a range input (value = seconds from the left edge).
    const track = el("div", { class: "scrub-track" });
    const start = now - span;
    const progs = (scrub.programmes && scrub.programmes.span === span ? scrub.programmes.list : []);
    progs.forEach((p, i) => {
      const a = Math.max(p.start, start), b = Math.min(p.end, now);
      if (b <= a) return;
      const blk = el("span", { class: "scrub-prog" + (i % 2 ? " alt" : ""), title: p.title });
      blk.style.left = ((a - start) / span) * 100 + "%";
      blk.style.width = ((b - a) / span) * 100 + "%";
      if ((b - a) / span > 0.12) blk.append(el("span", { class: "scrub-prog-title", text: p.title }));
      track.append(blk);
    });
    const range = el("input", { type: "range", class: "scrub-range", min: "0", max: String(Math.round(span)), step: "15",
      value: String(Math.round(span - Math.min(behind, span))), "aria-label": "Catch-up position" });
    track.append(range);
    const label = el("div", { class: "scrub-label" });
    const describe = () => {
      const back = span - Number(range.value);
      const at = now - back;
      const prog = progs.find((p) => p.start <= at && p.end > at);
      label.replaceChildren(
        el("strong", { text: back < 60 ? "LIVE" : timeText(at) }),
        el("span", { class: "sub", text: back < 60 ? "" : ` · ${agoText(back)}` }),
        prog ? el("div", { class: "scrub-prog-now", text: prog.title }) : null);
    };
    describe();
    range.addEventListener("pointerdown", () => { remote.scrubbing = true; });
    range.addEventListener("touchstart", () => { remote.scrubbing = true; }, { passive: true });
    for (const ev of ["pointercancel", "blur"]) range.addEventListener(ev, () => { remote.scrubbing = false; });
    range.addEventListener("input", describe);
    range.addEventListener("change", async () => {
      remote.scrubbing = false;
      await control({ action: "timeshiftTo", behind: span - Number(range.value) });
    });
    wrap.append(label, track, el("div", { class: "seek-times" },
      el("span", { text: timeText(start) }), el("span", { class: "scrub-live", text: "LIVE" })));
    return wrap;
  }

  // Apple Music-style: a mini player docked at the bottom, tap to open the full controls sheet.
  function ensureDock() {
    let dock = $("np-dock");
    if (!dock) {
      const close = () => dock.classList.remove("open");
      const scrim = el("div", { class: "np-scrim" });
      scrim.addEventListener("click", close);
      const grab = el("button", { class: "np-grab", type: "button", "aria-label": "Close controls" }, el("span"));
      grab.addEventListener("click", close);
      dock = el("div", { id: "np-dock", hidden: "" }, scrim,
        el("div", { class: "np-sheet" }, grab, el("div", { id: "np-box" })),
        el("div", { class: "np-mini", id: "np-mini" }));
      document.body.append(dock);
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    }
    return $("np-box");
  }
  function renderMini(np) {
    const mini = $("np-mini");
    if (!mini) return;
    mini.replaceChildren();
    const kind = np.kind === "vod" ? "🎬" : np.fixture ? "🏆" : "📺";
    const info = el("button", { class: "np-mini-info", type: "button", "aria-label": "Open the player controls" },
      np.image ? art(np.image, np.kind === "vod" ? "poster" : "logo", np.name) : el("span", { class: "np-mini-art", text: kind }),
      el("span", { class: "grow" },
        el("span", { class: "np-mini-title", text: np.name || "Playing" }),
        el("span", { class: "np-mini-sub" },
          np.kind === "live" ? el("span", { class: "live-dot", text: "LIVE" }) : null,
          " " + (np.fixture ? np.fixture + (np.score ? "  " + np.score : "") : np.now || (np.kind === "timeshift" ? "Catch-up" : np.fullScreen ? "Full screen" : "In the app")))));
    info.addEventListener("click", () => $("np-dock").classList.add("open"));
    const stop = el("button", { class: "np-mini-btn", type: "button", "aria-label": "Stop", text: "■" });
    stop.addEventListener("click", () => run("stopPlayback", {}, stop).then(() => setTimeout(pollPlayer, 500)));
    mini.append(info, ctl(np.paused ? "▶" : "❚❚", np.paused ? "Play" : "Pause", { action: "playPause" }, "np-mini-btn"), stop);
    if (np.kind === "vod" && np.duration > 0) {
      const bar = el("span", { class: "np-mini-prog" }); bar.style.width = (np.position / np.duration * 100) + "%"; mini.append(bar);
    } else if (np.nowStart && np.nowEnd) {
      const bar = el("span", { class: "np-mini-prog" });
      bar.style.width = Math.max(0, Math.min(100, ((Date.now() / 1000 - np.nowStart) / (np.nowEnd - np.nowStart)) * 100)) + "%"; mini.append(bar);
    }
  }

  function renderNowPlaying(box) {
    const np = nowPlaying();
    box.replaceChildren();
    const dock = $("np-dock");
    const show = !!np.active && currentTab === "remote";
    if (dock) { dock.hidden = !show; if (!show) dock.classList.remove("open"); }
    document.body.classList.toggle("has-dock", show);
    if (!np.active) return;
    renderMini(np);
    const card = el("div", { class: "card now-playing" }, el("div", { class: "sub", text: "ON THEIR SCREEN NOW" }));
    box.append(card);
    const stop = el("button", { class: "btn small danger", type: "button", text: "Stop" });
    stop.addEventListener("click", () => run("stopPlayback", {}, stop).then(() => setTimeout(pollPlayer, 500)));
    const where = np.fullScreen ? "Full screen" : `In the ${snapshot.currentTab || "app"}`;
    const kindText = np.kind === "vod" ? "" : np.kind === "timeshift" ? "Catch-up" : "Live";
    card.append(el("div", { class: "row-actions tight np-row" },
      el("div", { class: "grow" },
        el("div", { class: "title-lg", text: np.name }),
        el("div", { class: "sub" },
          kindText ? el("span", { class: np.kind === "live" ? "live-dot" : "tag", text: kindText.toUpperCase() }) : null,
          ` ${where}${np.paused ? " · Paused" : ""}`)),
      stop));
    if (np.fixture) {
      const open = np.fixtureID ? el("button", { class: "btn small", type: "button", text: "Match centre ›" }) : null;
      if (open) open.addEventListener("click", () => openMatchCentre(np.fixtureID));
      card.append(el("div", { class: "np-fixture row-actions tight" },
        el("span", { class: "grow", text: `🏆 ${np.fixture}${np.score ? "  " + np.score : ""}` }), open));
    }

    // Where it's up to
    if (np.kind === "vod" && np.duration > 0) {
      const range = el("input", { type: "range", class: "seek", min: "0", max: "1000", value: String(Math.round((np.position / np.duration) * 1000)) });
      const left = el("span", { text: fmtTime(np.position) });
      range.addEventListener("pointerdown", () => { remote.scrubbing = true; });
      for (const ev of ["pointercancel", "blur"]) range.addEventListener(ev, () => { remote.scrubbing = false; });
      range.addEventListener("input", () => { left.textContent = fmtTime((range.value / 1000) * np.duration); });
      range.addEventListener("change", async () => {
        remote.scrubbing = false;
        await control({ action: "seek", fraction: range.value / 1000 });
      });
      card.append(range, el("div", { class: "seek-times" }, left, el("span", { text: "-" + fmtTime(np.duration - np.position) })));
    } else if (np.kind === "timeshift") {
      card.append(el("div", { class: "sub", text: np.at
        ? `Watching from ${timeText(np.at)} · ${Math.round((np.behind || 0) / 60)} min behind live` : "Opening catch-up…" }));
    } else if (np.now) {
      const pct = np.nowStart && np.nowEnd ? Math.max(0, Math.min(100, ((Date.now() / 1000 - np.nowStart) / (np.nowEnd - np.nowStart)) * 100)) : 0;
      const bar = el("span", { class: "prog-fill" });
      bar.style.width = pct + "%";
      card.append(el("div", { class: "now-line" }, el("span", { class: "now-title", text: np.now }),
        np.nowEnd ? el("span", { class: "sub", text: ` · until ${timeText(np.nowEnd)}` }) : null),
        el("span", { class: "prog" }, bar),
        np.next ? el("div", { class: "sub", text: `Next: ${np.next} · ${timeText(np.nextStart)}` }) : null);
    }

    // Catch-up: scrub anywhere in the window (their app's timeshift), programmes drawn under it.
    if (np.catchup && np.kind !== "vod") card.append(scrubBar(np));

    // Transport
    const canRewind = np.kind !== "live" || np.catchup;
    const back = np.kind === "vod" ? 10 : 30;
    card.append(el("div", { class: "transport" },
      np.kind !== "vod" && np.catchup ? ctl("⏮", "Start this programme from the beginning", { action: "startOver" }) : null,
      canRewind ? ctl(`↺ ${back}`, `Back ${back} seconds`, { action: "skip", seconds: -back }) : null,
      ctl(np.paused ? "▶" : "❚❚", np.paused ? "Play" : "Pause", { action: "playPause" }, "ctl-main"),
      np.kind !== "live" ? ctl("30 ↻", "Forward 30 seconds", { action: "skip", seconds: 30 }) : null,
      np.kind === "timeshift" ? ctl("LIVE", "Back to live", { action: "goLive" }, "ctl-live") : null));

    if (np.canStep) {
      card.append(el("div", { class: "row-actions tight ctl-row" },
        ctl("▼ Channel", "Previous channel", { action: "channel", step: -1 }, "small"),
        ctl("Channel ▲", "Next channel", { action: "channel", step: 1 }, "small")));
    }

    // The player's own options
    const opts = el("div", { class: "np-options" });
    const toggleRow = (title, sub, on, onFields, offFields, disabled) => {
      const input = el("input", { type: "checkbox", role: "switch", "aria-label": title });
      input.checked = !!on;
      input.disabled = !!disabled;
      input.addEventListener("change", () => control(on ? offFields : onFields, input));
      return el("div", { class: "opt-row" + (disabled ? " disabled" : "") },
        el("div", { class: "grow" }, el("div", { class: "title", text: title }), sub ? el("div", { class: "sub", text: sub }) : null),
        el("label", { class: "switch" }, input, el("span")));
    };
    opts.append(toggleRow("Full screen", np.fullScreen ? "" : "It's playing in the app's small player.", np.fullScreen, { action: "fullScreen", open: true }, { action: "fullScreen", open: false }));
    if (np.kind !== "vod") {
      opts.append(toggleRow("SportsHub Live", np.fixture ? "Live stats, scores and tables around the picture." : "Scores and tables around the picture.",
        !!np.sportsLive, { action: "sportsLive", open: true }, { action: "sportsLive", open: false }, !np.fullScreen));
      if (!np.fullScreen) opts.lastChild.querySelector(".sub").textContent = "Put it full screen first.";
    }
    if (np.kind === "live" && np.engine) {
      const seg = el("div", { class: "seg" }, ["KSPlayer", "AVKit"].map((name) => {
        const b = el("button", { class: "subtab" + (np.engine === name ? " active" : ""), type: "button", text: name });
        b.addEventListener("click", () => { if (np.engine !== name) control({ action: "engine", avkit: name === "AVKit" }, b); });
        return b;
      }));
      opts.append(el("div", { class: "opt-row" }, el("div", { class: "grow" }, el("div", { class: "title", text: "Player" }),
        el("div", { class: "sub", text: "If this channel stutters or won't play, try the other one." })), seg));
    }
    const picker = (title, tracks, withOff, action) => {
      const sel = el("select", { class: "track-select", "aria-label": title });
      if (withOff) sel.append(el("option", { value: "", text: "Off" }));
      for (const t of tracks) {
        const o = el("option", { value: String(t.id), text: t.name });
        if (t.on) o.selected = true;
        sel.append(o);
      }
      sel.addEventListener("change", () => { control({ action, id: sel.value === "" ? null : Number(sel.value) }); sel.blur(); });
      return el("div", { class: "opt-row" }, el("div", { class: "grow title", text: title }), sel);
    };
    if ((np.audio || []).length > 1) opts.append(picker("Sound", np.audio, false, "audio"));
    if ((np.subtitles || []).length) opts.append(picker("Subtitles", np.subtitles, true, "subtitles"));
    const restart = el("button", { class: "btn small", type: "button", text: "↻ Restart stream" });
    restart.addEventListener("click", () => control({ action: "restart" }, restart));
    opts.append(el("div", { class: "row-actions tight" }, restart));
    card.append(opts);
  }

