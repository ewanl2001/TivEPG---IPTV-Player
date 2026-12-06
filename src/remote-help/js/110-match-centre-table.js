  // ----- Table -----
  function mcTableRows() {
    const t = mc.table;
    if (!t) return [];
    if (t.groups && t.groups.length) return t.groups;
    return t.table && t.table.length ? [{ name: "", table: t.table }] : [];
  }
  function mcTable(body, f) {
    const groups = mcTableRows();
    const ids = [f.home, f.away].map((t) => String(t.id || "").replace(/^\D+-/, ""));
    const names = [f.home.name, f.away.name];
    const ours = (r) => ids.includes(String(r.team.id || "").replace(/^\D+-/, "")) || names.includes(r.team.name);
    const mine = groups.filter((g) => g.table.some(ours));
    const shown = mc.groupsAll || !mine.length ? groups : mine;
    const noDraws = groups.every((g) => g.table.every((r) => !r.drawn));
    for (const g of shown) {
      const table = el("table", { class: "mc-league-table" },
        el("thead", {}, el("tr", {}, el("th", { text: "#" }), el("th", { class: "team", text: "Team" }), el("th", { text: "P" }),
          el("th", { text: "W" }), noDraws ? null : el("th", { text: "D" }), el("th", { text: "L" }), el("th", { text: isSport(f, "soccer") ? "GD" : "+/-" }), el("th", { text: "Pts" }))),
        el("tbody", {}, g.table.map((r) => el("tr", { class: ours(r) ? "ours" : "" },
          el("td", { text: String(r.rank) }),
          el("td", { class: "team" }, el("div", { class: "team-in" }, art(r.team.logo, "logo", r.team.name), el("span", { text: r.team.name }))),
          el("td", { text: String(r.played) }), el("td", { text: String(r.won) }), noDraws ? null : el("td", { text: String(r.drawn) }),
          el("td", { text: String(r.lost) }), el("td", { text: (r.goalsDiff > 0 ? "+" : "") + Math.round(r.goalsDiff) }), el("td", { class: "pts", text: String(r.points) })))));
      body.append(el("div", { class: "card mc-card mc-table-card" }, g.name ? el("div", { class: "mc-card-title", text: g.name }) : null, table));
    }
    if (mine.length && mine.length < groups.length) {
      const b = el("button", { class: "btn small", type: "button", text: mc.groupsAll ? "Just their group" : "Every group" });
      b.addEventListener("click", () => { mc.groupsAll = !mc.groupsAll; renderRemote(); });
      body.append(el("div", { class: "row-actions center-row" }, b));
    }
  }

  // ----- H2H & Form -----
  function mcH2H(outer, f) {
    // Form for each team and the head to head sit side by side when there's room.
    const body = el("div", { class: "mc-grid" });
    outer.append(body);
    const adv = f.advanced || {};
    const form = adv.form || {};
    for (const t of [f.home, f.away]) {
      const key = Object.keys(form).find((k) => String(t.id || "").endsWith(k));
      const list = key ? form[key] : [];
      if (!list.length) continue;
      body.append(el("div", { class: "card mc-card" },
        el("div", { class: "mc-card-title" }, art(t.logo, "logo", t.name), ` ${t.name} · last ${list.length}`),
        ...list.map((x) => el("div", { class: "mc-form-game" }, el("span", { class: `mc-wdl ${x.result}`, text: x.result }),
          el("div", { class: "grow" }, el("div", { text: `v ${x.opponent}` }), el("div", { class: "sub", text: [x.league, shortDate(x.date)].filter(Boolean).join(" · ") })),
          el("strong", { text: x.score })))));
    }
    const h2h = adv.headToHead || [];
    if (h2h.length) {
      body.append(el("div", { class: "card mc-card" }, el("div", { class: "mc-card-title", text: "Head to head" }),
        ...h2h.map((g) => el("div", { class: "mc-form-game" },
          el("div", { class: "grow" }, el("div", {}, el("strong", { text: g.homeTeam }), ` ${g.score}`),
            el("div", { class: "sub", text: [g.league, shortDate(g.date)].filter(Boolean).join(" · ") })),
          g.winner ? el("span", { class: "subtab-badge", text: g.winner === "Draw" ? "Draw" : shortName(g.winner) }) : null))));
    }
  }

