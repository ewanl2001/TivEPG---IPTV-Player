  // ---------- Settings: the app's own Settings pages ----------
  const settingTimers = {};
  function renderSettings() {
    const panel = $("tab-settings");
    const list = snapshot.settings;
    panel.replaceChildren();
    if (!list) {
      panel.append(el("p", { class: "empty", text: "Their device needs the latest TivEPG update to change settings from here." }));
      return;
    }
    const platform = (snapshot.device || {}).platform || "device";
    panel.append(el("div", { class: "banner device-banner", text: `These settings are for their ${platform} only. Their other devices keep their own, as in the app. Changes apply straight away.` }));
    const sections = [];
    for (const s of list) {
      let sec = sections.find((x) => x.name === s.section);
      if (!sec) { sec = { name: s.section, items: [] }; sections.push(sec); }
      sec.items.push(s);
    }
    for (const sec of sections) {
      panel.append(el("h4", { class: "hub-section", text: sec.name }));
      const card = el("div", { class: "hub-card" });
      for (const s of sec.items) card.append(settingRow(s));
      panel.append(card);
    }
  }

  function settingRow(s) {
    const save = (value, delay = 0) => {
      s.value = value;
      clearTimeout(settingTimers[s.id]);
      settingTimers[s.id] = setTimeout(async () => {
        const r = await command("setSetting", { id: s.id, value });
        settingTimers[s.id] = null;
        toast(r.ok ? `${s.title}: saved.` : (r.message || "Couldn't change that."), !r.ok);
      }, delay);
    };
    const label = el("div", { class: "grow" }, el("div", { class: "title wrap", text: s.title }), s.subtitle ? el("div", { class: "sub", text: s.subtitle }) : null);

    if (s.kind === "toggle") {
      const sw = hubSwitch(s.value ? "on" : "off", s.title, async () => {
        save(!s.value);
        sw.className = "hub-switch " + (s.value ? "on" : "off");
        sw.setAttribute("aria-checked", s.value ? "true" : "false");
      });
      return el("div", { class: "hub-row" }, label, sw);
    }
    if (s.kind === "choice") {
      const options = s.options || [];
      let control;
      if (options.length <= 4) {
        control = el("div", { class: "seg" }, options.map((o) => {
          const b = el("button", { class: "subtab" + (o.value === s.value ? " active" : ""), type: "button", text: o.label });
          b.addEventListener("click", () => {
            save(o.value);
            for (const x of control.children) x.classList.toggle("active", x === b);
          });
          return b;
        }));
      } else {
        control = el("select", { class: "setting-select", "aria-label": s.title }, options.map((o) => {
          const opt = el("option", { value: o.value, text: o.label });
          if (o.value === s.value) opt.selected = true;
          return opt;
        }));
        control.addEventListener("change", () => save(control.value));
      }
      return el("div", { class: "hub-row setting-wide" }, label, control);
    }
    // number: − value + and a slider, with the app's own labels for every step
    const steps = s.labels || [];
    const indexOf = (v) => Math.round((v - s.min) / s.step);
    const valueAt = (i) => Math.round((s.min + i * s.step) * 1000) / 1000;
    const out = el("span", { class: "setting-value", text: s.label });
    const range = el("input", { type: "range", min: "0", max: String(Math.max(0, steps.length - 1)), step: "1", value: String(indexOf(s.value)), "aria-label": s.title });
    const set = (i, delay) => {
      i = Math.max(0, Math.min(steps.length - 1, i));
      range.value = String(i);
      out.textContent = steps[i] || "";
      save(valueAt(i), delay);
    };
    const minus = el("button", { class: "btn small icon", type: "button", "aria-label": "Less", text: "−" });
    const plus = el("button", { class: "btn small icon", type: "button", "aria-label": "More", text: "+" });
    minus.addEventListener("click", () => set(Number(range.value) - 1, 250));
    plus.addEventListener("click", () => set(Number(range.value) + 1, 250));
    range.addEventListener("input", () => set(Number(range.value), 400));
    return el("div", { class: "hub-row setting-wide" }, label, el("div", { class: "stepper" }, minus, out, plus, range));
  }

