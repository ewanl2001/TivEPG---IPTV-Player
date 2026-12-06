  // ---------- The playing controls: a remote for whatever is on ----------
  // Polled every few seconds while the Remote is open; the snapshot fills in between.
  const fmtTime = (sec) => {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
  };
  function nowPlaying() {
    const fresh = remote.player && Date.now() - remote.playerAt < 8000;
    return (fresh ? remote.player : snapshot.nowPlaying) || {};
  }
  async function pollPlayer() {
    if (currentTab !== "remote" || document.hidden || remote.scrubbing) return;
    const r = await command("playerState", {});
    if (!r.ok || !r.player) return;
    const before = (remote.player || {}).active ? remote.player.key : null;
    remote.player = r.player;
    remote.playerAt = Date.now();
    // Something else went on (or it stopped): the lists' "Playing" moves with it.
    const after = r.player.active ? r.player.key : null;
    if (before !== after && !busy("tab-remote") && !remote.scrubbing) { renderRemote(); return; }
    const box = $("np-box");
    const a = document.activeElement;
    if (box && !(a && box.contains(a) && a.tagName === "SELECT")) renderNowPlaying(box);
  }
  function startPlayerPoll(on = true) {
    clearInterval(remote.playerTimer);
    remote.playerTimer = on ? setInterval(pollPlayer, 3000) : null;
    if (on) pollPlayer();
  }
  // A control: sends it, then reads the player straight back so the card catches up.
  async function control(fields, button) {
    await run("player", fields, button);
    setTimeout(pollPlayer, 700);
    setTimeout(pollPlayer, 2500);
  }
  function ctl(label, title, fields, cls) {
    const b = el("button", { class: "btn ctl " + (cls || ""), type: "button", "aria-label": title, title, text: label });
    b.addEventListener("click", () => control(fields, b));
    return b;
  }

