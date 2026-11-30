// =============================================================
//  Rundgang: startet jedes Spiel einmal am Handy (mit Computer-Gegnern, wo möglich)
//  und meldet Fehler, fehlende Dateien (404) und seitliches Scrollen.
//  Aufruf (Server muss laufen):  node scripts/rundgang.js [URL] [--bilder]
//  Braucht Playwright (in der Claude-Umgebung vorinstalliert, sonst: npm i -D playwright).
// =============================================================
const { chromium, devices } = require("playwright");
const URL = process.argv.find((a) => /^https?:\/\//.test(a)) || "http://localhost:3000";
const BILDER = process.argv.includes("--bilder");

(async () => {
  const b = await chromium.launch();
  // Spielliste direkt vom Server holen (dieselbe, die die Lobby kennt)
  const probe = await (await b.newContext()).newPage();
  await probe.goto(URL);
  await probe.waitForFunction(() => window.GN?.meta?.spiele, null, { timeout: 15000 });
  const ids = await probe.evaluate(() => Object.keys(GN.spiele).filter((id) => GN.meta.spiele[id]));
  await probe.context().close();

  let schlecht = 0;
  for (const id of ids) {
    const ctx = await b.newContext({ ...devices["iPhone 13"] });
    const p = await ctx.newPage();
    const fehler = [], fehlt = new Set();
    p.on("pageerror", (e) => fehler.push(e.message.slice(0, 160)));
    p.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_TUNNEL|ERR_PROXY|fonts\.g/i.test(m.text())) fehler.push("console: " + m.text().slice(0, 160)); });
    p.on("response", (r) => { if (r.status() >= 400 && r.url().startsWith(URL)) fehlt.add(r.status() + " " + r.url().slice(URL.length)); });
    await p.addInitScript(() => { localStorage.setItem("neuGesehen", "x"); sessionStorage.setItem("introGesehen", "1"); });
    await p.goto(URL);
    await p.waitForSelector("#nameInput");
    await p.fill("#nameInput", "Rundgang");
    await p.click("#erstellenBtn");
    await p.waitForFunction(() => GN.zustand?.phase === "lobby", null, { timeout: 10000 });
    await p.evaluate((s) => GN.socket.emit("spielWaehlen", s), id);
    await p.waitForTimeout(500);
    await p.evaluate(() => { const e = GN.zustand.einstellungen || {}; if ("bots" in e && !e.bots) GN.einstellungen({ bots: 1 }); });
    await p.waitForTimeout(400);
    const lobbyUeber = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await p.evaluate(() => document.querySelector("#startBtn")?.click());
    let phase = "lobby";
    for (let i = 0; i < 24 && phase === "lobby"; i++) { await p.waitForTimeout(500); phase = await p.evaluate(() => GN.zustand?.phase); }
    await p.waitForTimeout(3000);
    const spielUeber = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (BILDER) await p.screenshot({ path: `rundgang_${id}.png` });
    const ok = phase !== "lobby" && !fehler.length && !fehlt.size && lobbyUeber <= 0 && spielUeber <= 0;
    if (!ok) schlecht++;
    console.log(`${ok ? "✓" : "✗"} ${id.padEnd(12)} Phase ${String(phase).padEnd(12)} Überstand Lobby ${lobbyUeber}px / Spiel ${spielUeber}px`
      + (fehler.length ? `\n    Fehler: ${fehler.slice(0, 3).join(" | ")}` : "") + (fehlt.size ? `\n    Fehlt: ${[...fehlt].slice(0, 4).join(" | ")}` : ""));
    await ctx.close();
  }
  await b.close();
  console.log(schlecht ? `${schlecht} von ${ids.length} Spielen mit Problemen` : `Alle ${ids.length} Spiele in Ordnung`);
  process.exit(schlecht ? 1 : 0);
})();
