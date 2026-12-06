  // ----- Line-ups: the pitch -----
  function posLine(code) {
    const c = String(code || "").toUpperCase();
    if (/^G/.test(c)) return 0;
    if (/^(CD|CB|D|LB|RB|LWB|RWB|SW|DEF)/.test(c)) return 1;
    if (/^(DM|CDM)/.test(c)) return 2;
    if (/^(AM|CAM|LAM|RAM)/.test(c)) return 4;
    if (/^(F|CF|ST|S|LW|RW|LF|RF|FW)/.test(c)) return 5;
    return 3;
  }
  function posX(code) {
    const c = String(code || "").toUpperCase();
    if (/^(LB|LWB|LM|LW|LF|LAM)/.test(c) || /-L$/.test(c) && /^L/.test(c)) return 0;
    if (/^(RB|RWB|RM|RW|RF|RAM)/.test(c)) return 4;
    if (/-L$/.test(c)) return 1;
    if (/-R$/.test(c)) return 3;
    return 2;
  }
  const mcWideMQ = window.matchMedia("(min-width: 900px)");
  const mcWide = () => mcWideMQ.matches;
  mcWideMQ.addEventListener("change", () => { if (mc.open && currentTab === "remote" && !busy("tab-remote")) renderRemote(); });
  function mcLineups(body, f) {
    const L = f.lineups || {};
    const sides = ["home", "away"].filter((s) => (L[s] || []).length);
    // Room for both: the two teams side by side, each pitch then its bench.
    if (mcWide() && sides.length === 2) {
      const grid = el("div", { class: "mc-two" });
      for (const s of sides) { const col = el("div", { class: "mc-col" }); mcLineupSide(col, f, s); grid.append(col); }
      body.append(grid);
      return;
    }
    if (!sides.includes(mc.lineupSide)) mc.lineupSide = sides[0];
    body.append(el("div", { class: "subtabs mc-side-pick" }, sides.map((s) => {
      const t = f[s];
      const b = el("button", { class: "subtab" + (mc.lineupSide === s ? " active" : ""), type: "button" }, art(t.logo, "logo", t.name), ` ${t.name}`);
      b.addEventListener("click", () => { mc.lineupSide = s; renderRemote(); });
      return b;
    })));
    if (sides.length) mcLineupSide(body, f, mc.lineupSide);
  }
  function mcLineupSide(body, f, side) {
    const L = f.lineups || {};
    const team = f[side], players = L[side] || [];
    const starters = players.filter((p) => p.starter !== false).slice(0, 11);
    const bench = players.filter((p) => !starters.includes(p));
    // Goals / cards / subs per player, from the (held) timeline.
    const evs = (f.timeline && f.timeline.length ? f.timeline : f.events || []);
    const marks = (p) => {
      const n = String(p.name || "").toLowerCase(), last = shortName(p.name).toLowerCase();
      const mine = evs.filter((e) => { const who = String(e.player || "").toLowerCase(); return who && (who === n || (last.length > 3 && who.endsWith(last))); });
      const out = [];
      for (const e of mine) {
        const k = evKind(e);
        if (["goal", "pen"].includes(k)) out.push(el("span", { class: "pm goal", text: "⚽" }));
        else if (k === "yellow") out.push(el("span", { class: "pm yellow" }));
        else if (k === "red") out.push(el("span", { class: "pm red" }));
      }
      if (p.subbedOut) out.push(el("span", { class: "pm off", text: "▼" }));
      if (p.subbedIn) out.push(el("span", { class: "pm on", text: "▲" }));
      return out;
    };
    const colour = mcColors(f)[side];
    const soccerish = isSport(f, "soccer") || starters.some((p) => /^(G|CD|CB|LB|RB|CM|CF|AM|DM)/i.test(p.position || ""));
    const formation = L[side + "Formation"];
    if (soccerish && starters.length >= 7) {
      const lines = new Map();
      for (const p of starters) {
        const ln = posLine(p.position);
        if (!lines.has(ln)) lines.set(ln, []);
        lines.get(ln).push(p);
      }
      const pitch = el("div", { class: "mc-pitch" }, el("div", { class: "mc-pitch-lines" }));
      pitch.style.setProperty("--kit", colour);
      const rows = [...lines.keys()].sort((a, b) => b - a);              // attack at the top
      rows.forEach((ln, i) => {
        const row = el("div", { class: "mc-pitch-row" });
        row.style.top = 8 + (i / Math.max(1, rows.length - 1)) * 80 + "%";
        lines.get(ln).sort((a, b) => posX(a.position) - posX(b.position)).forEach((p) => {
          row.append(el("div", { class: "mc-player" },
            el("span", { class: "mc-shirt" + (ln === 0 ? " gk" : ""), text: p.number || "" }, el("span", { class: "mc-marks" }, marks(p))),
            el("span", { class: "mc-player-name", text: shortName(p.name) })));
        });
        pitch.append(row);
      });
      body.append(el("div", { class: "card mc-card mc-pitch-card" },
        el("div", { class: "mc-card-title" }, `${team.name}${formation ? " · " + formation : ""}`), pitch));
    } else {
      body.append(el("div", { class: "card mc-card" }, el("div", { class: "mc-card-title", text: `${team.name} · starters` }),
        ...starters.map((p) => mcPlayerRow(p, marks(p)))));
    }
    if (bench.length) {
      body.append(el("div", { class: "card mc-card" }, el("div", { class: "mc-card-title", text: "Substitutes" }),
        ...bench.map((p) => mcPlayerRow(p, marks(p)))));
    }
  }
  const mcPlayerRow = (p, marks) => el("div", { class: "mc-player-row" },
    el("span", { class: "mc-num", text: p.number || "" }), el("span", { class: "grow", text: p.name }),
    el("span", { class: "mc-marks inline" }, marks), el("span", { class: "sub", text: /^sub/i.test(p.position || "") ? "" : p.position || "" }));

