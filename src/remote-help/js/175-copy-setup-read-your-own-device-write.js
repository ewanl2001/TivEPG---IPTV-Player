  // ---------- Copy Setup: read your own device, write theirs ----------
  // Your setup lives on your own device, not on a server, so this page connects to it too, for
  // a moment, with its own Remote Help number. Nothing is stored anywhere.
  // What iCloud shares between someone's own devices is copied by default. Device settings
  // (guide size, player, themes, tabs) belong to one screen, so they only copy between the same
  // kind of device, and only when ticked.
  const copyState = { setup: null, busy: false, error: "", playlists: null, sent: false,
    parts: new Set(["categories", "custom", "favourites", "home", "sports"]) };

  // Same as the app's `RemoteHelpTools.matchKey`: one playlist on two devices.
  function matchKey(kind, url, username) {
    let host = (url || "").toLowerCase();
    try { host = new URL(url).hostname.toLowerCase(); } catch {}
    return kind === "m3u" ? "m3u|" + (url || "").toLowerCase().trim() : "x|" + host + "|" + (username || "").toLowerCase();
  }
  const COPY_PARTS = [
    ["categories", "TV channel, movie and series categories", "Which are shown, their order and pins, for the playlists ticked above.", "channels"],
    ["custom", "Custom categories", "Your own categories, with their channels from the playlists ticked above.", "channels"],
    ["favourites", "Favourite channels", "From the playlists ticked above.", "channels"],
    ["home", "Home screen rows", "The rows and their order.", "channels"],
    ["sports", "Sports Hub", "Shown sports and competitions, favourite teams and competitions.", "shared"],
    ["settings", "Device settings", "Guide size, themes, player options and which tabs show.", "device"],
  ];

  async function fetchSetup(sourceCode) {
    const kp = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
    const pub = b64e(await crypto.subtle.exportKey("raw", kp.publicKey));
    return new Promise((resolve, reject) => {
      let key = null;
      let settled = false;
      const parts = new Map();
      const sock = new WebSocket(`${RELAY}?code=${sourceCode}&role=helper&hid=${hid}`);
      const finish = (fn, value) => { if (settled) return; settled = true; clearTimeout(timer); try { sock.close(); } catch {} fn(value); };
      const timer = setTimeout(() => finish(reject, new Error("Your device didn't answer. Is Remote Help open on it?")), 45000);
      const send = async (obj) => {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const c = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(JSON.stringify(obj)));
        sock.send(JSON.stringify({ t: "enc", id: String(Math.random()), i: 0, n: 1, iv: b64e(iv), c: b64e(c) }));
      };
      sock.onmessage = async (event) => {
        if (event.data === "pong") return;
        let msg; try { msg = JSON.parse(event.data); } catch { return; }
        if (msg.t === "peer" && msg.state === "joined") sock.send(JSON.stringify({ t: "hello", pub }));
        else if (msg.t === "hello") {
          const peer = await crypto.subtle.importKey("raw", b64d(msg.pub), { name: "ECDH", namedCurve: "P-256" }, false, []);
          const bits = await crypto.subtle.deriveBits({ name: "ECDH", public: peer }, kp.privateKey, 256);
          const hk = await crypto.subtle.importKey("raw", bits, "HKDF", false, ["deriveKey"]);
          key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt: te.encode("tivepg-remote-help:" + sourceCode), info: te.encode("TivEPG Remote Help v1") },
            hk, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
          await send({ type: "hi", name: (helperName || "You") + " (copying your setup)" });
          await send({ type: "exportSetup", req: "copy-1" });
        } else if (msg.t === "enc" && key) {
          const got = parts.get(msg.id) || [];
          got[msg.i] = msg.c;
          if (got.filter((p) => p !== undefined).length < msg.n) { parts.set(msg.id, got); return; }
          parts.delete(msg.id);
          try {
            const plain = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(msg.iv) }, key, b64d(got.join("")))));
            if (plain.type === "result" && plain.req === "copy-1") {
              plain.ok && plain.setup ? finish(resolve, plain.setup) : finish(reject, new Error(plain.message || "Your device couldn't share its setup. Update TivEPG on it."));
            }
          } catch (e) { /* the snapshot it also sends isn't needed here */ }
        }
      };
      sock.onclose = (event) => {
        const why = { 4003: "That number is already in use by someone else.", 4004: "That number didn't work. Check it on your device's Remote Help screen.", 4029: "Too many tries. Wait a minute." };
        finish(reject, new Error(why[event.code] || "Couldn't connect to your device."));
      };
    });
  }

  function renderCopy() {
    const panel = $("tab-copy");
    panel.replaceChildren();
    panel.append(el("p", { class: "hint", text: "Copy your own TivEPG setup onto their device. Your setup is on your own device, so this page connects to it for a moment too. Nothing is stored." }));

    if (!copyState.setup) {
      const code2 = el("input", { class: "code-input small-code", inputmode: "numeric", maxlength: "7", placeholder: "000 000", "aria-label": "Your device's number" });
      code2.addEventListener("input", () => {
        const d = code2.value.replace(/\D/g, "").slice(0, 6);
        code2.value = d.length > 3 ? d.slice(0, 3) + " " + d.slice(3) : d;
      });
      const go = el("button", { class: "btn btn-white", type: "button", text: copyState.busy ? "Getting your setup…" : "Get my setup" });
      go.disabled = copyState.busy;
      go.addEventListener("click", async () => {
        const digits = code2.value.replace(/\D/g, "");
        if (digits.length !== 6) { copyState.error = "The number has 6 digits."; return renderCopy(); }
        if (digits === code) { copyState.error = "That's their device's number. Use the one on YOUR device."; return renderCopy(); }
        copyState.busy = true; copyState.error = ""; renderCopy();
        try { copyState.setup = await fetchSetup(digits); }
        catch (e) { copyState.error = e.message; }
        copyState.busy = false;
        renderCopy();
      });
      panel.append(el("ol", { class: "how copy-steps" },
        el("li", {}, el("span", { class: "how-num", text: "1" }), el("div", {}, el("b", { text: "On YOUR iPhone, iPad, Mac or Apple TV" }), el("p", { text: "Open TivEPG › Settings › Remote Help. It shows a number." }))),
        el("li", {}, el("span", { class: "how-num", text: "2" }), el("div", {}, el("b", { text: "Type that number here" }), code2, go,
          copyState.error ? el("p", { class: "error", text: copyState.error }) : null))));
      return;
    }

    const s = copyState.setup;
    const count = (k) => (s.categories && s.categories[k] || []).length;
    panel.append(el("div", { class: "banner ok-banner", text: `Got your setup from your ${s.from || "device"}: ${(s.servers || []).length} playlist(s), ${count("live") + count("vod") + count("series")} categories, ${(s.favourites || []).length} favourite channels. You can press Stop on your device now.` }));
    const target = (snapshot.device || {}).platform || "device";
    const sameKind = (s.from || "") === target;
    if (!sameKind) copyState.parts.delete("settings");

    // 1. Which playlists. One already on their device only needs ticking to bring its
    // categories and favourites; a new one is added with its login.
    const theirs = new Set((snapshot.servers || []).map((x) => matchKey(x.kind, x.url, x.username)));
    const sources = (s.servers || []).filter((x) => x.m);
    if (!copyState.playlists) copyState.playlists = new Set(sources.map((x) => x.m));
    panel.append(el("h4", { class: "hub-section", text: "1 · Which playlists" }));
    panel.append(el("p", { class: "hint", text: "A playlist's categories and favourites only work with that playlist, so tick the ones to bring across." }));
    const plCard = el("div", { class: "hub-card" });
    if (!sources.length) plCard.append(el("p", { class: "empty flat", text: "Your device has no playlists to copy." }));
    for (const pl of sources) {
      const have = theirs.has(pl.m);
      const box = el("input", { type: "checkbox", id: "pl-" + pl.m });
      box.checked = copyState.playlists.has(pl.m);
      box.addEventListener("change", () => { box.checked ? copyState.playlists.add(pl.m) : copyState.playlists.delete(pl.m); renderCopy(); });
      plCard.append(el("label", { class: "hub-row copy-row", for: "pl-" + pl.m }, box,
        el("div", { class: "grow" },
          el("div", { class: "title wrap" }, pl.name || "Playlist", el("span", { class: "badge " + (have ? "good" : "off"), text: have ? "On their device" : "New" })),
          el("div", { class: "sub", text: have ? "Already on their device, nothing to log in to." : `Will be added to their device with your ${pl.kind === "m3u" ? "playlist link" : "login"}.` }))));
    }
    panel.append(plCard);

    const anyPlaylist = copyState.playlists.size > 0;
    const addingNew = sources.some((x) => copyState.playlists.has(x.m) && !theirs.has(x.m));
    const section = (kind, heading, note) => {
      panel.append(el("h4", { class: "hub-section", text: heading }));
      if (note) panel.append(el("p", { class: "hint", text: note }));
      const card = el("div", { class: "hub-card" });
      for (const [id, title, detail, k] of COPY_PARTS) {
        if (k !== kind) continue;
        const blocked = (id === "settings" && !sameKind) || (k === "channels" && id !== "home" && !anyPlaylist);
        const box = el("input", { type: "checkbox", id: "copy-" + id });
        box.checked = copyState.parts.has(id) && !blocked;
        box.disabled = blocked;
        box.addEventListener("change", () => { box.checked ? copyState.parts.add(id) : copyState.parts.delete(id); });
        card.append(el("label", { class: "hub-row copy-row" + (blocked ? " dim" : ""), for: "copy-" + id }, box,
          el("div", { class: "grow" }, el("div", { class: "title wrap", text: title }),
            el("div", { class: "sub", text: blocked && k === "channels" ? "Tick a playlist above first."
              : blocked ? `Only copied between the same kind of device. Yours is ${s.from && /^[aeiou]/i.test(s.from) ? "an" : "a"} ${s.from || "different device"}, theirs is ${/^[aeiou]/i.test(target) ? "an" : "a"} ${target}.`
              : detail }))));
      }
      panel.append(card);
    };
    section("channels", "2 · What goes with them", addingNew
      ? "New playlists need to load on their device first. These are copied by themselves once they have."
      : "For the playlists ticked above.");
    section("shared", "3 · Also copy", "The same things iCloud keeps in step across someone's own devices.");
    section("device", `4 · Just this ${target}`, "Sizes and player options suit one screen, so these aren't shared unless you tick them.");
    const apply = el("button", { class: "btn btn-white", type: "button", text: "Copy to their device" });
    apply.addEventListener("click", async () => {
      if (!copyState.parts.size && !copyState.playlists.size) return toast("Tick at least one thing to copy.", true);
      if (copyState.parts.has("settings") && !confirm(`This replaces this ${target}'s settings and themes with yours. Carry on?`)) return;
      apply.disabled = true;
      apply.textContent = "Copying…";
      const parts = [...copyState.parts].filter((p) => p === "home" || p === "sports" || p === "settings" || anyPlaylist);
      const r = await command("importSetup", { setup: s, parts, playlists: [...copyState.playlists] });
      copyState.sent = r.ok;
      apply.disabled = false;
      apply.textContent = "Copy to their device";
      toast(r.message || (r.ok ? "Copied." : "Couldn't copy."), !r.ok);
    });
    const restart = el("button", { class: "btn", type: "button", text: "Use a different device" });
    restart.addEventListener("click", () => { copyState.setup = null; copyState.playlists = null; copyState.sent = false; renderCopy(); });
    if (copyState.sent && snapshot.copyFinished) {
      panel.append(el("div", { class: "banner ok-banner", text: "Finished on their device: " + snapshot.copyFinished }));
    }
    panel.append(el("div", { class: "row-actions" }, apply, restart));
  }

