  // ---------- Check-up: what's wrong, with a Fix button where there is one ----------
  const healthState = { requested: false, running: false, data: null };

  async function runHealthCheck() {
    healthState.requested = true;
    healthState.running = true;
    renderHealth();
    const r = await command("healthCheck", {});
    healthState.running = false;
    healthState.data = r.ok ? r.health : { error: r.message };
    renderHealth();
  }

  async function healthFix(fix, button) {
    switch (fix.type) {
      case "addServer":
        showTab("playlists");
        $("add-server").hidden = false;
        $("add-server").scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      case "editServer":
        openEditors.add(fix.id);
        renderServers();
        showTab("playlists");
        return;
      case "enableServer":
        await run("setServerEnabled", { id: fix.id, enabled: true }, button);
        break;
      case "refreshGuide":
        await run("refreshGuide", {}, button);
        break;
      case "reload":
        await run("reload", {}, button);
        break;
      default:
        return;
    }
    setTimeout(runHealthCheck, 4000);
  }

  function renderHealth() {
    const panel = $("tab-health");
    panel.replaceChildren();
    const data = healthState.data;
    const again = el("button", { class: "btn small", type: "button", text: healthState.running ? "Checking…" : "Check again" });
    again.disabled = healthState.running;
    again.addEventListener("click", runHealthCheck);

    const problems = data && data.problems || 0;
    if (!currentTab || currentTab === "selection") renderHome();

    let headline = "Checking their setup…";
    if (data && data.error) headline = data.error;
    else if (data) headline = problems ? `${problems} thing${problems === 1 ? "" : "s"} to sort out` : "Everything looks good";
    panel.append(el("div", { class: "health-head" },
      el("div", { class: "grow" },
        el("h3", { text: headline }),
        el("p", { class: "hint", text: "We check each playlist's login and expiry, the TV guide and the app version on their device." })),
      again));
    if (healthState.running && !data) { panel.append(el("div", { class: "spinner small-spin" })); return; }
    if (!data || !data.items) return;

    const order = { error: 0, warn: 1, info: 2, ok: 3 };
    const items = [...data.items].sort((a, b) => order[a.severity] - order[b.severity]);
    const list = el("div", { class: "hub-card" });
    for (const item of items) {
      const icon = { error: "!", warn: "!", info: "i", ok: "✓" }[item.severity] || "•";
      let action = null;
      if (item.fix && item.fix.type === "info") action = el("span", { class: "sub fix-note", text: item.fix.label });
      else if (item.fix) {
        action = el("button", { class: "btn small" + (item.severity === "error" ? " btn-white" : ""), type: "button", text: item.fix.label });
        action.addEventListener("click", () => healthFix(item.fix, action));
      }
      list.append(el("div", { class: "hub-row health-" + item.severity },
        el("span", { class: "health-dot", text: icon }),
        el("div", { class: "grow" }, el("div", { class: "title wrap", text: item.title }), el("div", { class: "sub", text: item.detail })),
        action));
    }
    panel.append(list);
  }

