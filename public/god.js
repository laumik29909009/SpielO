// God-Mode ist abgeschaltet: alte Schlüssel im Gerät werden gelöscht, der 🛠-Knopf verschwindet.
(() => {
  GN.gott = false;
  GN.speicher("godToken", null);
  try { localStorage.removeItem("godToken"); } catch {}
  document.getElementById("godBtn")?.remove();
  GN.socket.on("godmode", () => { GN.gott = false; document.getElementById("godBtn")?.remove(); });
})();
