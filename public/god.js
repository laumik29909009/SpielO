// God-Mode ist abgeschaltet: alte Schlüssel im Gerät werden gelöscht, der 🛠-Knopf verschwindet.
(() => {
  GN.speicher("godToken", null);
  try { localStorage.removeItem("godToken"); } catch {}
  document.getElementById("godBtn")?.remove();
})();
