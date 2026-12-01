// =============================================================
//  Figürle (Ansichten):
//  - GN.figur.html(figur, {art, px})   → <img> mit Vorschaubild (wird einmal gerendert und gemerkt; nie ein WebGL-Fenster pro Spieler)
//  - GN.figur.ansicht(el, {figur, …})   → lebendige 3D-Ansicht (Editor, Siegerpodest, Tische) mit eigenem Renderer
//  - GN.avatarHtml(spieler)             → Figur, wenn der Spieler eine hat und das Feature an ist, sonst das Tier-Emoji
//  Feature-Schalter: config.json "figur": "aus" | "vorschau" (nur mit ?vorschau=1 oder God-Mode) | "an"
// =============================================================
(() => {
  const F = GN.figur, T = F.T;
  const { esc } = GN;
  const ALLES = { has: () => true };
  const ERSATZ = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

  // ---------- Feature-Schalter ----------
  GN.figurAn = () => {
    const m = GN.meta?.figur || "aus";
    if (m === "an") return true;
    if (m !== "vorschau") return false;
    try { return sessionStorage.getItem("vorschau") === "1" || !!GN.gott || GN.speicher("figurVorschau") === "1"; } catch { return !!GN.gott; }
  };
  GN.figurQualitaet = () => {
    const s = GN.speicher("grafik") || "auto";
    if (s === "niedrig") return 1;
    if (s === "mittel" || s === "hoch") return 2;
    if (s === "sehrhoch") return 3;
    return matchMedia("(pointer: fine)").matches && innerWidth >= 900 ? 3 : 2; // Auto: Rechner = sehr hoch, Handy/Tablet = hoch
  };

  // ---------- Licht und Umgebung (Studio) ----------
  const umgebungen = new WeakMap();
  function umgebung(THREE, renderer) {
    let e = umgebungen.get(renderer);
    if (e) return e;
    const s = new THREE.Scene();
    const kugel = new THREE.SphereGeometry(10, 18, 12), pos = kugel.attributes.position, col = [];
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i) / 10, c = new THREE.Color().lerpColors(new THREE.Color("#b8a58f"), new THREE.Color("#ffffff"), Math.min(1, Math.max(0, y * 0.6 + 0.5))); col.push(c.r, c.g, c.b); }
    kugel.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    s.add(new THREE.Mesh(kugel, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
    for (const [x, y, z, w, h, st] of [[4, 5, 4, 6, 3, 5], [-6, 3, 2, 3, 6, 2.5], [0, 2, -8, 8, 4, 3]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(st), side: THREE.DoubleSide }));
      p.position.set(x, y, z); p.lookAt(0, 1, 0); s.add(p);
    }
    const pm = new THREE.PMREMGenerator(renderer);
    e = pm.fromScene(s, 0.04).texture; pm.dispose(); kugel.dispose();
    umgebungen.set(renderer, e);
    return e;
  }
  function szene(THREE, renderer) {
    const sz = new THREE.Scene();
    sz.environment = umgebung(THREE, renderer);
    GN.material3d?.studioLicht(THREE, renderer, sz, 0.9); // echtes Studio-Licht (Poly Haven), sobald geladen
    sz.add(new THREE.HemisphereLight("#ffffff", "#c9b49c", 0.55));
    const key = new THREE.DirectionalLight("#fff4e4", 2.1); key.position.set(2.6, 4.2, 3.6); sz.add(key);
    const rim = new THREE.DirectionalLight("#cfe0ff", 0.9); rim.position.set(-3, 2.4, -3); sz.add(rim);
    return { sz, key };
  }

  // ---------- Vorschaubilder ----------
  const cache = new Map();
  const warteschlange = [];
  let laeuft = false, th = null;
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  async function thRenderer() {
    const THREE = await F.bereit();
    if (!th) {
      const canvas = document.createElement("canvas");
      const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setClearColor(0x000000, 0); r.toneMapping = THREE.NeutralToneMapping;
      canvas.addEventListener("webglcontextlost", (ev) => { ev.preventDefault(); th = null; });
      const { sz } = szene(THREE, r);
      th = { THREE, r, sz, kamera: new THREE.PerspectiveCamera(24, 1, 0.5, 40) };
    }
    return th;
  }
  async function rendern(f, art, gefuehl, stufe = 2) {
    const t = await thRenderer(), { THREE, r, sz, kamera } = t;
    const fig = F.bauenSync(f, { stufe });
    fig.fest = gefuehl; fig.update(0.016);
    sz.add(fig.gruppe);
    const kopf = art === "kopf", W = kopf ? 256 : 240, H = kopf ? 256 : 360; // scharf auch auf Retina
    r.setSize(W, H, false); kamera.aspect = W / H; kamera.fov = 24;
    const hy = 0.7 + 0.52 + 0.55 - 0.52 + fig.hr[1] * 0.95 * 0.86;
    if (kopf) { kamera.position.set(0.1, hy + 0.2, 3.7); kamera.lookAt(0, hy + 0.1, 0); } else { kamera.position.set(0.5, 1.5, 6.6); kamera.lookAt(0, 1.12, 0); }
    kamera.updateProjectionMatrix();
    fig.gruppe.rotation.y = kopf ? 0.1 : 0.22;
    r.render(sz, kamera);
    const url = r.domElement.toDataURL("image/png");
    sz.remove(fig.gruppe); fig.entsorgen();
    return url;
  }
  async function abarbeiten() {
    if (laeuft) return; laeuft = true;
    while (warteschlange.length) {
      const a = warteschlange.shift();
      if (cache.has(a.key)) continue;
      try { cache.set(a.key, await rendern(a.f, a.art, a.gefuehl, Math.min(3, GN.figurQualitaet()))); } catch (e) { console.warn("Figur-Vorschau:", e.message); continue; }
      document.querySelectorAll(`img[data-fk="${a.key}"]`).forEach((i) => (i.src = cache.get(a.key)));
      await new Promise((ok) => setTimeout(ok, 0)); // zwischendurch atmen
    }
    laeuft = false;
  }
  // Vorschaubild als Daten-URL (für 3D-Schilder/Canvas); wartet, bis es gerendert ist
  F.bild = (figur, { art = "kopf", gefuehl = "froh" } = {}) => new Promise((ok) => {
    const key = hash(`${art}|${gefuehl}|${T.schluessel(T.pruefen(figur, ALLES, true))}`); F.html(figur, { art, gefuehl });
    let n = 0; const warte = () => (cache.has(key) ? ok(cache.get(key)) : ++n > 150 ? ok(null) : setTimeout(warte, 100)); warte();
  });
  F.html = (figur, { art = "kopf", px = 44, gefuehl = "froh", klasse = "", alt = "" } = {}) => {
    const f = T.pruefen(figur, ALLES, true), key = hash(`${art}|${gefuehl}|${T.schluessel(f)}`);
    if (!cache.has(key) && !warteschlange.some((w) => w.key === key)) { warteschlange.push({ key, f, art, gefuehl }); if (F.webglDa()) setTimeout(abarbeiten, 0); }
    return `<img class="figur-bild ${art} ${klasse}" data-fk="${key}" width="${px}" height="${art === "kopf" ? px : Math.round(px * 1.5)}" alt="${esc(alt)}" src="${cache.get(key) || ERSATZ}" draggable="false">`;
  };
  // Eigene Figur und Spieler im Raum: Figur, sonst das Tier-Emoji
  // Tier-Figürle für Computer-Gegner: Tier = das Emoji des Gegners (nur wenn es eines der Figur-Tiere ist)
  // Figur eines Spielers: aus dem Objekt selbst oder (Spiele bauen eigene Kurz-Objekte ohne Figur) aus dem Raumzustand
  GN.figurVon = (s) => s && (s.figur || (s.id && !s.bot && GN.zustand?.spieler?.find((x) => x.id === s.id)?.figur) || null);
  GN.tierFigur = (s) => {
    if (!s || GN.figurVon(s)) return null;
    let tier = s.avatar;
    if (!T.TIERE.includes(tier)) { if (!s.bot) return null; let h = 0; for (const c of String(s.id || s.name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; tier = T.TIERE[h % T.TIERE.length]; } // anderes Emoji → festes Tier pro Gegner
    const i = T.TIERE.indexOf(tier), dez = new Date().getMonth() === 11;
    return { ...T.STANDARD, tier, oberteil: ["tshirt", "hoodie", "pulli", "jacke"][i % 4], oberteilfarbe: String((i * 3) % 12), hosenfarbe: String((i * 5 + 4) % 12), mund: i % 3 ? "laecheln" : "breit", ...(dez ? { hut: "weihnacht", hutfarbe: "0" } : {}) };
  };
  GN.avatarHtml = (s, opt = {}) => (s && (GN.figurVon(s) || GN.tierFigur(s)) && GN.figurAn() && F.webglDa() ? F.html(GN.figurVon(s) || GN.tierFigur(s), { px: opt.px || 44, art: opt.art || "kopf", gefuehl: opt.gefuehl, klasse: opt.klasse || "" }) : esc(s?.avatar || "🙂"));

  // ---------- Lebendige 3D-Ansicht ----------
  F.ansicht = async (el, { figur, ausschnitt = "ganz", drehbar = true, geste = "stehen", boden = true } = {}) => {
    const THREE = await F.bereit();
    const stufe = GN.figurQualitaet();
    const r = new THREE.WebGLRenderer({ antialias: stufe >= 2, alpha: true });
    r.setPixelRatio(Math.min(stufe >= 3 ? 2.5 : 2, devicePixelRatio || 1)); r.toneMapping = THREE.NeutralToneMapping;
    if (stufe >= 3) { r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
    r.domElement.className = "figur-3d"; el.appendChild(r.domElement);
    const { sz, key } = szene(THREE, r);
    if (stufe >= 3) { key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -2; key.shadow.camera.right = 2; key.shadow.camera.top = 3; key.shadow.camera.bottom = -0.5; key.shadow.bias = -0.0008; }
    if (boden) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.06, 48), new THREE.MeshStandardMaterial({ color: "#e9dcc8", roughness: 0.8 })); b.position.y = -0.03; b.receiveShadow = true; sz.add(b); }
    const kamera = new THREE.PerspectiveCamera(24, 1, 0.5, 40);
    let aktuelle = null, rot = 0.25, drehV = 0, fokus = ausschnitt, kz = { y: 0, d: 0 };
    const ziele = { ganz: { y: 1.15, d: 6.2 }, kopf: { y: 1.7, d: 3.7 }, oben: { y: 1.4, d: 4.6 } };
    const kam = () => { const z = ziele[fokus] || ziele.ganz, asp = el.clientWidth / Math.max(1, el.clientHeight), d = z.d * (asp < 0.75 ? 0.75 / asp : 1) * 1; kz.y += (z.y - kz.y) * 0.12; kz.d += (d - kz.d) * 0.12; kamera.position.set(0.0, kz.y + 0.18 * (kz.d / 6), kz.d); kamera.lookAt(0, kz.y, 0); };
    kz = { ...ziele[fokus] };
    const groesse = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; r.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); };
    groesse(); const ro = new ResizeObserver(groesse); ro.observe(el);
    const bau = (f) => { const neu = F.bauenSync(f, { stufe }); if (aktuelle) { sz.remove(aktuelle.gruppe); aktuelle.entsorgen(); } aktuelle = neu; neu.fest = ctl.gefuehlFest; neu.gruppe.rotation.y = rot; neu.gruppe.traverse((o) => { if (o.isMesh && stufe >= 3) o.castShadow = true; }); sz.add(neu.gruppe); if (geste !== "stehen") neu.geste(geste); };
    const ctl = {
      gefuehlFest: null,
      get figur() { return aktuelle; },
      setze(f) { bau(f); },
      geste(n, o) { aktuelle?.geste(n, o); },
      gefuehl(g) { this.gefuehlFest = g; if (aktuelle) aktuelle.fest = g; },
      fokus(f) { fokus = f; },
      drehen(w) { rot = w; if (aktuelle) aktuelle.gruppe.rotation.y = w; },
      entsorgen() { cancelAnimationFrame(raf); ro.disconnect(); aktuelle?.entsorgen(); r.dispose(); r.forceContextLoss(); r.domElement.remove(); },
    };
    bau(figur);
    if (drehbar) {
      let ab = null;
      r.domElement.style.touchAction = "pan-y"; r.domElement.style.cursor = "grab";
      r.domElement.addEventListener("pointerdown", (e) => { ab = { x: e.clientX, rot }; r.domElement.setPointerCapture(e.pointerId); r.domElement.style.cursor = "grabbing"; });
      r.domElement.addEventListener("pointermove", (e) => { if (!ab) return; const neu = ab.rot + (e.clientX - ab.x) * 0.012; drehV = neu - rot; ctl.drehen(neu); });
      const los = () => { ab = null; r.domElement.style.cursor = "grab"; };
      r.domElement.addEventListener("pointerup", los); r.domElement.addEventListener("pointercancel", los);
    }
    let letzte = performance.now(), raf = 0;
    const schleife = (jetzt) => {
      if (!el.isConnected) return ctl.entsorgen();
      raf = requestAnimationFrame(schleife);
      if (document.hidden) { letzte = jetzt; return; }
      const dt = Math.min(0.05, (jetzt - letzte) / 1000); letzte = jetzt;
      aktuelle?.update(dt); kam();
      r.render(sz, kamera);
    };
    raf = requestAnimationFrame(schleife);
    return ctl;
  };

  // ---------- Bühne: ein einziges Fenster (WebGL) für alle Spieler im Raum ----------
  F.buehne = async (el) => {
    const THREE = await F.bereit();
    const stufe = Math.min(2, GN.figurQualitaet()); // viele Figuren: Schatten aus
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.toneMapping = THREE.NeutralToneMapping;
    r.domElement.className = "figur-3d"; el.appendChild(r.domElement);
    const { sz } = szene(THREE, r);
    const boden = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 1), new THREE.MeshStandardMaterial({ color: "#e9dcc8", roughness: 0.8 }));
    const kamera = new THREE.PerspectiveCamera(24, 1, 0.5, 60);
    const figuren = new Map(); // id -> { schluessel, fig }
    let n = 1, raf = 0;
    const groesse = () => { const w = el.clientWidth || 1, h = el.clientHeight || 1; r.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); };
    groesse(); const ro = new ResizeObserver(groesse); ro.observe(el);
    const ctl = {
      setze(liste) {
        const ids = new Set(liste.map((x) => x.id));
        for (const [id, e] of figuren) if (!ids.has(id)) { sz.remove(e.fig.gruppe); e.fig.entsorgen(); figuren.delete(id); }
        for (const { id, figur } of liste) {
          const k = JSON.stringify(figur); const alt = figuren.get(id);
          if (alt && alt.schluessel === k) continue;
          if (alt) { sz.remove(alt.fig.gruppe); alt.fig.entsorgen(); }
          const fig = F.bauenSync(figur, { stufe }); sz.add(fig.gruppe); figuren.set(id, { schluessel: k, fig });
        }
        n = Math.max(1, liste.length); [...liste].forEach(({ id }, i) => { const g = figuren.get(id).fig.gruppe; g.position.x = (i - (n - 1) / 2) * 1.15; });
        boden.scale.set((n - 1) * 1.15 + 1.8, 1, 1.6); boden.position.y = -0.025;
        if (!boden.parent) sz.add(boden);
      },
      geste(id, name) { figuren.get(id)?.fig.geste(name); },
      entsorgen() { cancelAnimationFrame(raf); ro.disconnect(); for (const e of figuren.values()) e.fig.entsorgen(); figuren.clear(); r.dispose(); r.forceContextLoss(); r.domElement.remove(); },
    };
    let letzte = performance.now();
    const schleife = (jetzt) => {
      if (!el.isConnected) return ctl.entsorgen();
      raf = requestAnimationFrame(schleife);
      if (document.hidden) { letzte = jetzt; return; }
      const dt = Math.min(0.05, (jetzt - letzte) / 1000); letzte = jetzt;
      for (const e of figuren.values()) e.fig.update(dt);
      const a = el.clientWidth / Math.max(1, el.clientHeight), halbBreite = ((n - 1) * 1.15 + 1.5) / 2;
      const d = Math.max(6.2, halbBreite / (0.2126 * a));
      kamera.position.set(0, 1.1 + d * 0.02, d); kamera.lookAt(0, 0.82, 0);
      r.render(sz, kamera);
    };
    raf = requestAnimationFrame(schleife);
    return ctl;
  };
})();
