  // ---------- start ----------
  // "#123456" = a shared link (they still type their name); "#123456;own;From" = the app's own
  // "Connect to …" on the same Apple account: join at once, as From, and open the Remote.
  const hashParts = decodeURIComponent(location.hash.slice(1)).split(";");
  const fromLink = (hashParts[0] || "").replace(/\D/g, "").slice(0, 6);
  const ownDevice = fromLink.length === 6 && hashParts[1] === "own";
  if (fromLink.length === 6) $("code").value = fromLink.slice(0, 3) + " " + fromLink.slice(3);
  $("name").value = localStorage.getItem("rh-name") || "";
  if (!window.crypto || !crypto.subtle || !("WebSocket" in window)) {
    $("join-error").textContent = "This browser is too old for Remote Help. Try the latest Safari, Chrome, Edge or Firefox.";
    $("join-error").hidden = false;
    $("join").disabled = true;
  } else if (ownDevice) {
    $("name").value = (hashParts[2] || "").slice(0, 30) || $("name").value || "Your other device";
    document.body.classList.add("own-device");
    startJoin();
  } else if (fromLink.length === 6) {
    $("name").focus();
  } else {
    $("code").focus();
  }
})();
