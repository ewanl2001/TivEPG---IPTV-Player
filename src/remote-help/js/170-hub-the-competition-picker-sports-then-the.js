  // ----- The competition picker (HubCompetitionSwitcher): sports, then their competitions -----
  function hubPicker(tv) {
    const sp = remote.sports;
    const sports = hubSports();
    if (!sp.pickSport || !sports.some((s) => s.name === sp.pickSport)) sp.pickSport = sports[0] ? sports[0].name : null;
    const close = () => { sp.picker = false; renderRemote(); };
    const grid = el("div", { class: "pk-grid" });
    const fillGrid = () => {
      const q = (sp.pickQuery || "").trim().toLowerCase();
      const items = q ? sports.flatMap((s) => s.items).filter((i) => (i.label || i.name).toLowerCase().includes(q))
        : ((sports.find((s) => s.name === sp.pickSport) || {}).items || []);
      const cur = sp.dest ? hubKey(sp.dest) : "";
      grid.replaceChildren(...items.map((it) => {
        const t = el("button", { class: "pk-tile" + (hubKey(it) === cur ? " on" : ""), type: "button" },
          hubCrest(it.logo, it.name, "tile"), el("span", { class: "pk-name", text: it.label || it.name }),
          q ? el("span", { class: "pk-sport", text: it.sport }) : null);
        t.addEventListener("click", () => hubOpen(it));
        return t;
      }));
      if (!items.length) grid.append(el("p", { class: "pk-none", text: q ? "No competition by that name in their hub." : "Nothing shown for this sport." }));
    };
    fillGrid();
    const search = el("input", { class: "pk-search", type: "search", placeholder: "Search competitions", value: sp.pickQuery || "", autocomplete: "off" });
    search.addEventListener("input", () => { sp.pickQuery = search.value; fillGrid(); });
    const sportBtn = (name, onClick, on) => {
      const b = el("button", { class: "pk-sport-btn" + (on ? " on" : ""), type: "button", text: name });
      b.addEventListener("click", onClick);
      return b;
    };
    const upBtn = sportBtn("Upcoming", () => hubOpen(UPCOMING_DEST), false);
    upBtn.classList.add("place");
    const column = el("div", { class: "pk-sports" }, upBtn,
      sports.map((s) => sportBtn(s.name, () => { sp.pickSport = s.name; sp.pickQuery = ""; search.value = ""; column.querySelectorAll(".pk-sport-btn").forEach((n) => n.classList.toggle("on", n.textContent === s.name && !n.classList.contains("place"))); fillGrid(); }, s.name === sp.pickSport)));
    const x = el("button", { class: "pk-close", type: "button", "aria-label": "Close", text: tv ? "Close" : "Done" });
    x.addEventListener("click", close);
    const sheet = el("div", { class: "pk-sheet", role: "dialog", "aria-label": "Competitions" },
      el("div", { class: "pk-top" }, el("div", { class: "pk-title", text: "Competitions" }), x),
      search,
      el("div", { class: "pk-body" }, column, grid));
    const dim = el("div", { class: "pk-dim" }, sheet);
    dim.addEventListener("click", (e) => { if (e.target === dim) close(); });
    dim.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    setTimeout(() => { if (tv) search.focus({ preventScroll: true }); }, 0);
    return dim;
  }

