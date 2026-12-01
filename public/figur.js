// =============================================================
//  Figürle (Kern): baut die Sammelfigur aus Grundformen (Kugeln, Kapseln, Drehkörper) – ohne fremde Modelle
//  - Eine Figur = ein Objekt aus figur-teile.js; bauen() liefert ein Gerüst aus Gruppen (Gelenke) mit 7 Netzen
//  - Gesicht = Zeichnung auf einer Fläche am Kopf (Gefühle wechseln durch Neuzeichnen), blinzelt von allein
//  - Gesten = kleine Funktionen, die Gelenke bewegen; sanft ineinander überblendet
//  - three.js wird erst beim ersten Gebrauch geladen (wie bei den anderen 3D-Ansichten)
//  Ansichten, Vorschaubilder und Editor stehen in figur-ansicht.js / figur-editor.js
// =============================================================
(() => {
  const T = window.FigurTeile;
  let THREE = null, laden = null;
  const webglDa = () => GN.webglDa();
  const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.animationen === "aus";
  const farbe = (kat, id) => { const k = T.KATEGORIEN.find((x) => x.id === kat); return T.FARBEN[k.farben][+id]?.[1] || "#888888"; };
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const hexAus = (v) => "#" + v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0")).join("");
  const dunkler = (hex, f) => hexAus(rgb(hex).map((x) => x * f));
  const heller = (hex, f) => hexAus(rgb(hex).map((x) => x + (255 - x) * f));

  // ---------- Gemeinsame Hilfen ----------
  const mat = (x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) =>
    new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  const mal = (a, b) => new THREE.Matrix4().multiplyMatrices(a, b);
  const geoCache = new Map();
  const geo = (schluessel, fabrik) => { let g = geoCache.get(schluessel); if (!g) geoCache.set(schluessel, (g = fabrik())); return g; };
  const SPH = () => geo("sph", () => new THREE.SphereGeometry(1, 44, 32));
  const KAPSEL = (r, l) => geo(`kap${r}|${l}`, () => new THREE.CapsuleGeometry(r, l, 8, 22));
  const ZYL = (ro, ru, h, seg = 22) => geo(`zyl${ro}|${ru}|${h}|${seg}`, () => new THREE.CylinderGeometry(ro, ru, h, seg));
  const TORUS = (r, t, bogen = Math.PI * 2) => geo(`tor${r}|${t}|${bogen}`, () => new THREE.TorusGeometry(r, t, 14, 52, bogen));

  // Sammelt Teile mit Vertexfarben zu einem einzigen Netz (ein Zeichenaufruf)
  class Sammler {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; this.v = 0; this.basis = null; }
    add(g0, hex, m) {
      const g = g0.clone(); const mm = this.basis ? (m ? mal(this.basis, m) : this.basis) : m; if (mm) g.applyMatrix4(mm);
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index, c = new THREE.Color(hex);
      for (let k = 0; k < P.count; k++) {
        this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); this.c.push(c.r, c.g, c.b);
        this.u.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0);
      }
      if (I) for (let k = 0; k < I.count; k++) this.i.push(I.getX(k) + this.v); else for (let k = 0; k < P.count; k++) this.i.push(k + this.v);
      this.v += P.count; g.dispose();
    }
    geometrie() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
      g.setIndex(this.i); g.computeBoundingSphere();
      return g;
    }
  }

  // Rumpf als Drehkörper: Radius je Höhe (0 = Hüfte, 0.52 = Schulterlinie)
  const RUMPF = [[0.15, 0], [0.175, 0.05], [0.175, 0.14], [0.155, 0.23], [0.16, 0.33], [0.17, 0.41], [0.14, 0.48], [0.075, 0.52], [0.001, 0.535]];
  const rumpfR = (y) => { for (let k = 1; k < RUMPF.length; k++) if (y <= RUMPF[k][1]) { const [r0, y0] = RUMPF[k - 1], [r1, y1] = RUMPF[k]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0); } return 0.001; };
  function rumpfGeo(y0, y1, aussen = 0.0, p0 = 0, pL = Math.PI * 2) {
    const key = `rumpf${y0}|${y1}|${aussen}|${p0}|${pL}`;
    return geo(key, () => {
      const kurve = new THREE.SplineCurve(RUMPF.map(([r, y]) => new THREE.Vector2(r, y)));
      const pts = kurve.getPoints(60).filter((p) => p.y > y0 + 0.004 && p.y < y1 - 0.004).map((p) => new THREE.Vector2(p.x + aussen, p.y));
      pts.unshift(new THREE.Vector2(rumpfR(y0) + aussen, y0)); pts.push(new THREE.Vector2(rumpfR(y1) + aussen, y1));
      return new THREE.LatheGeometry(pts, 48, p0, pL);
    });
  }

  // ---------- Kopf ----------
  const KOEPFE = { rund: [0.47, 0.44, 0.45], oval: [0.43, 0.48, 0.43], breit: [0.52, 0.42, 0.46] };
  const GESICHT_THETA = [0.28 * Math.PI, 0.58 * Math.PI], GESICHT_PHI = 2.0; // Fläche der Gesichtszeichnung auf der Kopfkugel

  // Haarkappe: Teil einer größeren Kugel, nach hinten gekippt (vorn höher = Haaransatz), mit weichem Rand
  function kappe(s, hex, hr, { dicke = 1.045, theta = 0.55, kipp = 0.42, y = 0, rand = true, sz = 1 } = {}) {
    const g = new THREE.SphereGeometry(1, 34, 22, 0, Math.PI * 2, 0, Math.PI * theta);
    const m = mal(mat(0, y, 0, 1, 1, 1, -kipp, 0, 0), mat(0, 0, 0, hr[0] * dicke, hr[1] * dicke, hr[2] * dicke * sz));
    s.add(g, hex, m);
    if (rand) {
      const th = Math.PI * theta, t = geo(`rand${th}`, () => new THREE.TorusGeometry(Math.sin(th), 0.028, 8, 44));
      s.add(t, hex, mal(m, mat(0, Math.cos(th), 0, 1, 1, 1, Math.PI / 2, 0, 0)));
    }
    return m;
  }
  // Streifen der Kopfkugel (Bart, Haare an Seiten und Hinterkopf): phi/theta in Bogenmaß, vorn = phi π/2
  function band(s, hex, hr, phi0, phiL, th0, thL, dicke = 1.05) {
    s.add(new THREE.SphereGeometry(1, 30, 12, phi0, phiL, Math.PI * th0, Math.PI * thL), hex, mat(0, 0, 0, hr[0] * dicke, hr[1] * dicke, hr[2] * dicke));
  }
  const kugel = (s, hex, x, y, z, rx, ry = rx, rz = rx, rotx = 0, roty = 0, rotz = 0) => s.add(SPH(), hex, mat(x, y, z, rx, ry, rz, rotx, roty, rotz));
  const kaps = (s, hex, r, l, x, y, z, rotx = 0, roty = 0, rotz = 0) => s.add(KAPSEL(r, l), hex, mat(x, y, z, 1, 1, 1, rotx, roty, rotz));

  function haare(s, stil, hex, hr, mitHut) {
    const [rx, ry, rz] = hr;
    if (mitHut && ["kurz", "dutt", "tolle", "scheitel", "dutts", "afro", "stachel", "locken"].includes(stil)) { kappe(s, hex, hr, { theta: 0.5, kipp: 0.36, dicke: 1.03 }); return; }
    const hell = heller(hex, 0.12), dunk = dunkler(hex, 0.82);
    switch (stil) {
      case "glatze": return;
      case "kurz": kappe(s, hex, hr, { theta: 0.5, kipp: 0.36 }); kugel(s, hell, 0.18 * rx, 0.74 * ry, 0.74 * rz, 0.17); kugel(s, hell, -0.1 * rx, 0.8 * ry, 0.66 * rz, 0.15); return;
      case "pilz": kappe(s, hex, hr, { theta: 0.52, kipp: 0.36, dicke: 1.06 }); band(s, hex, hr, Math.PI / 2 + 0.8, Math.PI * 2 - 1.6, 0.48, 0.3, 1.06); return;
      case "lang": kappe(s, hex, hr, { theta: 0.55, kipp: 0.32, dicke: 1.06 }); band(s, hex, hr, Math.PI / 2 + 0.7, Math.PI * 2 - 1.4, 0.5, 0.46, 1.08);
        kaps(s, hex, 0.13, 0.35, -0.98 * rx, -0.32 * ry, 0.1 * rz); kaps(s, hex, 0.13, 0.35, 0.98 * rx, -0.32 * ry, 0.1 * rz); return;
      case "zopf": kappe(s, hex, hr, { theta: 0.52, kipp: 0.42 }); kugel(s, dunk, 0, 0.42 * ry, -0.94 * rz, 0.1); kaps(s, hex, 0.12, 0.34, 0, 0.1 * ry, -1.12 * rz, 0.25); kugel(s, hex, 0, -0.32 * ry, -1.2 * rz, 0.12); return;
      case "zoepfe": kappe(s, hex, hr, { theta: 0.53, kipp: 0.4 });
        for (const sg of [-1, 1]) { kugel(s, dunk, sg * 0.98 * rx, 0.2 * ry, 0.0, 0.085); for (let k = 0; k < 4; k++) kugel(s, k % 2 ? hell : hex, sg * (1.04 + k * 0.03) * rx, (-0.05 - k * 0.2) * ry, 0.05, 0.12 - k * 0.012); } return;
      case "dutt": kappe(s, hex, hr, { theta: 0.52, kipp: 0.4 }); kugel(s, hex, 0, 1.02 * ry, -0.12 * rz, 0.27); kugel(s, dunk, 0, 0.84 * ry, -0.1 * rz, 0.11, 0.05, 0.11); return;
      case "afro": kappe(s, hex, hr, { theta: 0.6, kipp: 0.5, dicke: 1.22, y: 0.04, rand: false });
        for (let k = 0; k < 26; k++) { const a = k * 2.399, h = 0.05 + (k % 7) / 7 * 0.9, r = Math.sqrt(1 - h * h) * 1.2, x = Math.cos(a) * r * rx, z = Math.sin(a) * r * rz - 0.05;
          if (z > 0.55 * rz && h < 0.55) continue; kugel(s, k % 3 ? hex : hell, x, h * 1.2 * ry + 0.04, z, 0.2); } return;
      case "stachel": kappe(s, hex, hr, { theta: 0.5, kipp: 0.36 });
        for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2, r = k % 2 ? 0.55 : 0.28;
          const x = Math.cos(a) * r * rx, z = Math.sin(a) * r * rz - 0.05, y = Math.sqrt(Math.max(0.05, 1 - (x / rx) ** 2 - (z / rz) ** 2)) * ry;
          s.add(ZYL(0, 0.1, 0.34, 10), hex, mat(x * 1.1, y * 1.02, z * 1.1, 1, 1, 1, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5)); } return;
      case "locken": kappe(s, hex, hr, { theta: 0.5, kipp: 0.36 });
        for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, ring = k % 2 ? 0.86 : 0.55, y = (k % 2 ? 0.45 : 0.82) * ry;
          kugel(s, k % 3 ? hex : hell, Math.cos(a) * ring * rx * 1.04, y, Math.sin(a) * ring * rz * 1.04 - 0.04, 0.17); } return;
      case "tolle": kappe(s, hex, hr, { theta: 0.5, kipp: 0.34 }); kaps(s, hex, 0.17, 0.3, 0.05 * rx, 0.86 * ry, 0.62 * rz, -1.0, 0, -0.35); kugel(s, hell, -0.12 * rx, 1.0 * ry, 0.44 * rz, 0.15); return;
      case "scheitel": kappe(s, hex, hr, { theta: 0.52, kipp: 0.3 }); kugel(s, hex, -0.34 * rx, 0.76 * ry, 0.62 * rz, 0.5 * rx, 0.2, 0.26, -0.3, 0, 0.7); kugel(s, hell, 0.3 * rx, 0.95 * ry, 0.3 * rz, 0.2); return;
      case "dutts": kappe(s, hex, hr, { theta: 0.52, kipp: 0.4 }); kugel(s, hex, -0.62 * rx, 0.88 * ry, -0.05, 0.22); kugel(s, hex, 0.62 * rx, 0.88 * ry, -0.05, 0.22); return;
      case "kranz": s.add(new THREE.TorusGeometry(1, 0.11, 10, 40, Math.PI * 1.45), hex, mal(mat(0, 0.1 * ry, 0, rx, 1, rz), mat(0, 0, 0, 1, 1, 1, Math.PI / 2, 0, 0.775 * Math.PI))); kugel(s, hell, 0, 0.98 * ry, -0.1 * rz, 0.05); return;
    }
  }

  function bart(s, stil, hex, hr, ctxHaut) {
    const [rx, ry, rz] = hr, F = Math.PI / 2;
    switch (stil) {
      case "x": return;
      case "stoppel": { band(s, dunkler(ctxHaut, 0.84), hr, F - 1.15, 2.3, 0.74, 0.19, 1.012); return; }
      case "voll": band(s, hex, hr, F - 1.3, 2.6, 0.745, 0.2, 1.045); band(s, hex, hr, F + 0.95, 0.55, 0.56, 0.22, 1.03); band(s, hex, hr, F - 1.5, 0.55, 0.56, 0.22, 1.03);
        kugel(s, hex, 0, -0.8 * ry, 0.66 * rz, 0.32 * rx, 0.16, 0.22); return;
      case "schnauz": kugel(s, hex, -0.1 * rx, -0.43 * ry, 0.88 * rz, 0.1, 0.045, 0.06, 0, -0.2, 0.35); kugel(s, hex, 0.1 * rx, -0.43 * ry, 0.88 * rz, 0.1, 0.045, 0.06, 0, 0.2, -0.35); return;
      case "ziege": kugel(s, hex, 0, -0.74 * ry, 0.82 * rz, 0.12, 0.16, 0.1); band(s, hex, hr, F - 0.6, 1.2, 0.78, 0.2, 1.05); return;
      case "koteletten": band(s, hex, hr, F - 1.75, 0.65, 0.4, 0.4, 1.05); band(s, hex, hr, F + 1.1, 0.65, 0.4, 0.4, 1.05); return;
      case "santa": band(s, "#f6f6f2", hr, F - 1.4, 2.8, 0.74, 0.22, 1.085); band(s, "#f6f6f2", hr, F - 1.9, 0.9, 0.45, 0.32, 1.08); band(s, "#f6f6f2", hr, F + 1.0, 0.9, 0.45, 0.32, 1.08);
        kugel(s, "#f6f6f2", 0, -0.88 * ry, 0.6 * rz, 0.34 * rx, 0.28, 0.26); kugel(s, "#f6f6f2", -0.11 * rx, -0.43 * ry, 0.9 * rz, 0.12, 0.055, 0.07, 0, -0.2, 0.3); kugel(s, "#f6f6f2", 0.11 * rx, -0.43 * ry, 0.9 * rz, 0.12, 0.055, 0.07, 0, 0.2, -0.3); return;
    }
  }

  function brille(s, stil, hr) {
    const [rx, ry, rz] = hr, ex = 0.47 * rx, ey = -0.06 * ry, ez = 0.88 * rz + 0.07, dk = "#2b2b33";
    if (stil === "x") return;
    if (stil === "herz") {
      for (const sg of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, -0.13); sh.bezierCurveTo(-0.2, 0.02, -0.12, 0.17, 0, 0.07); sh.bezierCurveTo(0.12, 0.17, 0.2, 0.02, 0, -0.13);
        s.add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), "#e8467c", mat(sg * ex, ey, ez - 0.01)); s.add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), "#ff9ab8", mat(sg * ex, ey, ez + 0.012, 0.65, 0.65, 1)); }
      s.add(TORUS(0.05, 0.016, Math.PI), "#e8467c", mat(0, ey + 0.035, ez + 0.005)); return;
    }
    if (stil === "zucker") {
      for (const sg of [-1, 1]) { s.add(TORUS(0.15, 0.028), "#d8423a", mat(sg * ex, ey, ez, 1, 1, 1, 0, 0, 0)); s.add(TORUS(0.15, 0.018), "#ffffff", mat(sg * ex, ey, ez + 0.012, 1, 1, 1, 0, 0, 0)); }
      s.add(TORUS(0.05, 0.02, Math.PI), "#d8423a", mat(0, ey + 0.03, ez + 0.01, 1, 1, 1, 0, 0, 0)); return;
    }
    for (const sg of [-1, 1]) {
      if (stil === "rund") s.add(TORUS(0.14, 0.022), dk, mat(sg * ex, ey, ez, 1, 1, 1));
      else if (stil === "sonne") s.add(new THREE.BoxGeometry(0.34, 0.27, 0.035), "#15151a", mat(sg * ex, ey, ez + 0.005));
      else for (const [a, b, w, h] of [[0, 0.135, 0.17, 0.02], [0, -0.135, 0.17, 0.02], [-0.16, 0, 0.02, 0.15], [0.16, 0, 0.02, 0.15]]) s.add(new THREE.BoxGeometry(w * 2, h * 2, 0.04), dk, mat(sg * ex + a, ey + b, ez));
      { const ax = sg * (ex + 0.15), az = ez, bx = sg * rx * 0.99, bz = 0.0, l = Math.hypot(bx - ax, bz - az); kaps(s, dk, 0.012, l - 0.024, (ax + bx) / 2, ey, (az + bz) / 2, Math.PI / 2, Math.atan2(bx - ax, bz - az) * 1, 0); }
    }
    s.add(TORUS(0.06, 0.016, Math.PI), dk, mat(0, ey + 0.035, ez + 0.005, 1, 1, 1, 0, 0, 0));
  }

  function hut(s, stil, hex, hr) {
    const [rx, ry, rz] = hr, rot = "#d8423a", weiss = "#f6f6f2";
    switch (stil) {
      case "x": return;
      case "muetze": kappe(s, hex, hr, { dicke: 1.1, theta: 0.54, kipp: 0.26 }); s.add(TORUS(1, 0.1), dunkler(hex, 0.85), mat(0, 0.1 * ry, -0.02, rx * 1.1, rz * 1.1, 1, Math.PI / 2 - 0.26, 0, 0));
        kugel(s, heller(hex, 0.35), 0, 1.2 * ry, -0.05, 0.14); return;
      case "kappe": kappe(s, hex, hr, { dicke: 1.08, theta: 0.47, kipp: 0.18 }); kugel(s, dunkler(hex, 0.8), 0, 1.07 * ry, 0, 0.05);
        s.add(SPH(), dunkler(hex, 0.78), mat(0, 0.4 * ry, 1.0 * rz, 0.56 * rx, 0.05, 0.5 * rz, 0.22, 0, 0)); return;
      case "weihnacht": kappe(s, rot, hr, { dicke: 1.1, theta: 0.5, kipp: 0.3 }); s.add(TORUS(1, 0.12), weiss, mat(0, 0.28 * ry, -0.02, rx * 1.1, rz * 1.1, 1, Math.PI / 2 - 0.3, 0, 0));
        s.add(ZYL(0.02, 0.82 * rx, 0.95, 24), rot, mat(0, 1.4 * ry, -0.3 * rz, 1, 1, 1, -0.55, 0, 0)); kugel(s, weiss, 0, 1.52 * ry, -0.95 * rz, 0.13); return;
      case "koch": s.add(ZYL(0.42 * rx, 0.38 * rx, 0.32, 28), weiss, mat(0, 0.98 * ry, 0));
        for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; kugel(s, weiss, Math.sin(a) * 0.34 * rx, 1.3 * ry, Math.cos(a) * 0.34 * rz, 0.24, 0.2, 0.24); }
        kugel(s, weiss, 0, 1.38 * ry, 0, 0.36, 0.22, 0.36); return;
      case "propeller": kappe(s, hex, hr, { dicke: 1.08, theta: 0.47, kipp: 0.18 }); kugel(s, dunkler(hex, 0.8), 0, 1.07 * ry, 0, 0.05); kaps(s, "#8a8a92", 0.012, 0.08, 0, 1.17 * ry, 0);
        for (const w of [0, Math.PI / 2]) s.add(new THREE.BoxGeometry(0.5, 0.018, 0.07), w ? "#4a74d4" : "#d8423a", mat(0, 1.24 * ry, 0, 1, 1, 1, 0, w + 0.4, 0)); return;
      case "cowboy": kappe(s, hex, hr, { dicke: 1.06, theta: 0.45, kipp: 0.1 }); s.add(SPH(), dunkler(hex, 0.9), mat(0, 0.46 * ry, 0, 1.28 * rx, 0.05, 1.28 * rz, 0.05, 0, 0)); s.add(TORUS(1, 0.03), "#5a3a22", mat(0, 0.56 * ry, 0, rx * 1.05, rz * 1.05, 1, Math.PI / 2 - 0.1, 0, 0)); return;
      case "pirat": kappe(s, "#2b2b33", hr, { dicke: 1.08, theta: 0.5, kipp: 0.22 }); s.add(SPH(), "#2b2b33", mat(0, 0.62 * ry, 0.35 * rz, 1.3 * rx, 0.1, 0.55 * rz, -0.3, 0, 0)); kugel(s, weiss, 0, 0.78 * ry, 1.0 * rz, 0.07, 0.07, 0.03); kaps(s, weiss, 0.012, 0.1, 0, 0.7 * ry, 1.0 * rz, 0, 0, Math.PI / 2); return;
      case "zylinder": s.add(ZYL(0.62 * rx, 0.62 * rx, 0.04, 28), "#1d1d24", mat(0, 0.9 * ry, 0)); s.add(ZYL(0.4 * rx, 0.42 * rx, 0.5, 26), "#1d1d24", mat(0, 0.9 * ry + 0.27, 0)); s.add(ZYL(0.425 * rx, 0.43 * rx, 0.1, 26), hex, mat(0, 0.9 * ry + 0.07, 0)); return;
      case "krone": s.add(ZYL(0.36 * rx, 0.4 * rx, 0.16, 24), "#e5c04a", mat(0, 1.0 * ry, 0));
        for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; s.add(ZYL(0, 0.06, 0.2, 8), "#ffd84a", mat(Math.sin(a) * 0.38 * rx, 1.0 * ry + 0.16, Math.cos(a) * 0.38 * rz)); kugel(s, k % 2 ? "#d8423a" : "#4a74d4", Math.sin(a) * 0.4 * rx, 1.0 * ry + 0.02, Math.cos(a) * 0.4 * rz, 0.035); } return;
      case "geweih": s.add(TORUS(1, 0.03, Math.PI), "#6a4a2a", mat(0, 0.0, 0, rx * 1.02, ry * 1.12, 1, 0, 0, 0));
        for (const sg of [-1, 1]) { kaps(s, "#8a6a3a", 0.035, 0.42, sg * 0.5 * rx, 1.22 * ry, -0.05, 0, 0, -sg * 0.35); kaps(s, "#8a6a3a", 0.03, 0.2, sg * 0.66 * rx, 1.38 * ry, -0.05, 0, 0, -sg * 1.0); kaps(s, "#8a6a3a", 0.028, 0.16, sg * 0.5 * rx, 1.46 * ry, -0.05, 0, 0, sg * 0.3); }
        return;
      case "ohrenschuetzer": s.add(TORUS(1, 0.035, Math.PI), "#4a4a56", mat(0, 0.03 * ry, 0, rx * 1.06, ry * 1.12, 1, 0, 0, 0));
        for (const sg of [-1, 1]) kugel(s, "#f0b8c8", sg * 1.03 * rx, 0.0, 0, 0.19, 0.22, 0.16); return;
      case "stern": s.add(TORUS(1, 0.03, Math.PI), "#e5c04a", mat(0, 0.0, 0, rx * 1.03, ry * 1.12, 1, 0, 0, 0));
        { const sh = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.1 : 0.22; k ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
          s.add(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 }), "#ffd84a", mat(0, 1.2 * ry, 0.1 * rz)); } return;
      case "tanne": for (let k = 0; k < 3; k++) s.add(ZYL(0.0, 0.5 * rx * (1 - k * 0.2), 0.42, 24), k % 2 ? "#2f8a4a" : "#3a9a55", mat(0, (1.0 + k * 0.32) * ry, 0));
        kugel(s, "#ffd84a", 0, 1.98 * ry, 0, 0.09); for (const [x, y, c] of [[0.3, 1.05, rot], [-0.2, 1.4, "#ffd84a"], [0.12, 1.7, rot], [-0.35, 1.1, "#4a74d4"]]) kugel(s, c, x * rx, y * ry, 0.3 * rz, 0.055); return;
    }
  }

  function extra(s, stil, ctx) {
    // ctx: { hr, ohren, koerper, arm } – Teile am Kopf in s, am Körper in ctx.koerper
    const [rx, ry, rz] = ctx.hr, rot = "#d8423a", weiss = "#f6f6f2";
    const K = ctx.koerper;
    switch (stil) {
      case "x": return;
      case "elfenohren": for (const sg of [-1, 1]) s.add(ZYL(0, 0.1, 0.42, 14), ctx.haut, mat(sg * 1.02 * rx, 0.1 * ry, 0, 1, 1, 1, 0, 0, -sg * 1.15)); return;
      case "ohrringe": for (const sg of [-1, 1]) { kaps(s, "#e5c04a", 0.008, 0.08, sg * 1.0 * rx, -0.18 * ry, 0, 0, 0, 0); kugel(s, sg > 0 ? rot : "#4a74d4", sg * 1.0 * rx, -0.3 * ry, 0, 0.065); } return;
      case "schal": K.add(TORUS(0.115, 0.05), rot, mat(0, 0.5, 0, 1, 1, 1, Math.PI / 2, 0, 0)); K.add(TORUS(0.115, 0.052, Math.PI / 3), weiss, mat(0, 0.502, 0, 1, 1, 1, Math.PI / 2, 0, 0.6));
        K.add(TORUS(0.115, 0.052, Math.PI / 3), weiss, mat(0, 0.502, 0, 1, 1, 1, Math.PI / 2, 0, 2.7)); K.add(TORUS(0.115, 0.052, Math.PI / 3), weiss, mat(0, 0.502, 0, 1, 1, 1, Math.PI / 2, 0, 4.8));
        K.add(KAPSEL(0.05, 0.2), rot, mat(0.07, 0.34, 0.15, 1, 1, 0.5, 0.1, 0, 0.12)); K.add(KAPSEL(0.05, 0.03), weiss, mat(0.074, 0.19, 0.16, 1.02, 1, 0.55, 0.1, 0, 0.12)); return;
      case "kopfhoerer": s.add(TORUS(1, 0.03, Math.PI), "#2b2b33", mat(0, 0.0, 0, rx * 1.04, ry * 1.1, 1, 0, 0, 0)); for (const sg of [-1, 1]) kugel(s, "#d8423a", sg * 1.04 * rx, -0.05 * ry, 0, 0.14, 0.19, 0.13); return;
      case "heiligenschein": s.add(TORUS(0.3, 0.03), "#ffe27a", mat(0, 1.3 * ry, -0.02, 1, 1, 1, Math.PI / 2, 0, 0)); return;
      case "cape": K.add(new THREE.BoxGeometry(0.4, 0.6, 0.03), "#d8423a", mat(0, 0.27, -0.2, 1, 1, 1, 0.1, 0, 0)); K.add(TORUS(0.115, 0.03), "#e5c04a", mat(0, 0.5, 0, 1, 1, 1, Math.PI / 2, 0, 0)); return;
      case "glocke": K.add(TORUS(0.1, 0.022), rot, mat(0, 0.52, 0, 1, 1, 1, Math.PI / 2, 0, 0)); K.add(SPH(), "#ffd84a", mat(0, 0.47, 0.11, 0.045)); return;
      case "fluegel": for (const sg of [-1, 1]) { for (let k = 0; k < 4; k++) K.add(SPH(), k % 2 ? "#ffffff" : "#fff3c0", mat(sg * (0.17 + k * 0.09), 0.45 + k * 0.09, -0.15 - k * 0.02, 0.09, 0.3 - k * 0.04, 0.022, 0, sg * 0.3, -sg * (0.5 + k * 0.1)));
        K.add(SPH(), "#ffd84a", mat(sg * 0.15, 0.42, -0.14, 0.05, 0.07, 0.02)); } return;
    }
  }

  // ---------- Gesicht (Zeichnung) ----------
  const FLAECHE = (S) => ({ eyeX: 0.5 - 0.255, eyeX2: 0.5 + 0.255, eyeY: 0.42 * S, mundY: 0.76 * S });
  function zeichneGesicht(c, S, f, gefuehl, blinzeln) {
    c.clearRect(0, 0, S, S);
    const haar = farbe("haarfarbe", f.haarfarbe), hautHex = farbe("haut", f.haut), iris = farbe("augenfarbe", f.augenfarbe);
    const brauHex = haar === "#f1f1f1" || haar === "#ecdcb0" ? "#8a8a8a" : dunkler(haar, 0.7);
    const P = FLAECHE(S), ex = [P.eyeX * S, P.eyeX2 * S], ey = P.eyeY;
    const G = gefuehl || "neutral";
    const zu = blinzeln || G === "schlaf";
    const gross = G === "erschrocken" ? 1.28 : G === "jubel" || G === "froh" ? 1.04 : G === "traurig" ? 1.0 : 1;
    const lw = S * 0.012;
    c.lineCap = "round"; c.lineJoin = "round";
    const augeZeichnen = (cx, seite) => {
      const st = f.augen === "sterne" ? "sterne" : f.augen;
      const rx0 = { gross: 0.105, rund: 0.1, mandel: 0.11, klein: 0.062, wimpern: 0.1, muede: 0.105, staunend: 0.122, schmal: 0.075, katze: 0.1, lach: 0.1, sterne: 0.115 }[st] * S * gross;
      const ry0 = { gross: 0.135, rund: 0.1, mandel: 0.115, klein: 0.062, wimpern: 0.13, muede: 0.13, staunend: 0.15, schmal: 0.135, katze: 0.13, lach: 0.1, sterne: 0.115 }[st] * S * gross;
      if (zu || st === "lach" && G !== "traurig" && G !== "erschrocken" && G !== "wuetend") { // geschlossen / lachend: Bogen
        c.strokeStyle = "#241a16"; c.lineWidth = lw * 2.2; c.beginPath();
        if (zu && G !== "schlaf" && st !== "lach") c.arc(cx, ey + ry0 * 0.15, rx0 * 0.85, 0.15 * Math.PI, 0.85 * Math.PI); // Blinzeln: Lid unten
        else c.arc(cx, ey + ry0 * 0.35, rx0 * 0.95, 1.12 * Math.PI, 1.88 * Math.PI);
        c.stroke(); return;
      }
      if (st === "sterne") { c.fillStyle = "#ffd84a"; c.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, r = k % 2 ? 0.45 : 1; c.lineTo(cx + Math.cos(a) * r * rx0 * 1.15, ey + Math.sin(a) * r * ry0 * 1.15); } c.closePath(); c.fill(); c.strokeStyle = "#b88a10"; c.lineWidth = lw; c.stroke();
        c.fillStyle = "#ffffff"; c.beginPath(); c.arc(cx - rx0 * 0.25, ey - ry0 * 0.25, rx0 * 0.16, 0, 7); c.fill(); return; }
      // Augapfel: dunkle Iris, tiefe Pupille, zwei Glanzpunkte
      const form = () => { c.beginPath(); if (st === "mandel") { c.moveTo(cx - rx0, ey + ry0 * 0.15 * seite); c.quadraticCurveTo(cx, ey - ry0 * 1.25, cx + rx0, ey + ry0 * 0.0); c.quadraticCurveTo(cx, ey + ry0 * 1.05, cx - rx0, ey + ry0 * 0.15 * seite); } else c.ellipse(cx, ey, rx0, ry0, 0, 0, Math.PI * 2); };
      if (st === "staunend" || G === "erschrocken") { c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(cx, ey, rx0 * 1.12, ry0 * 1.1, 0, 0, 7); c.fill(); c.strokeStyle = "#241a16"; c.lineWidth = lw; c.stroke(); }
      const irisR = G === "erschrocken" ? 0.62 : 1;
      const sklera = !["klein", "schmal", "muede"].includes(st); // sichtbares Augenweiß wie bei Sammelfiguren
      c.save(); c.translate(0, 0); form(); c.fillStyle = sklera ? "#fbf7f1" : "#1b1310"; c.fill(); c.restore();
      c.beginPath(); c.ellipse(cx, ey + ry0 * 0.08, rx0 * (sklera ? 0.8 : 0.82) * irisR, ry0 * (sklera ? 0.88 : 0.84) * irisR, 0, 0, 7); const gr = c.createRadialGradient(cx, ey + ry0 * 0.3, rx0 * 0.1, cx, ey, ry0); gr.addColorStop(0, heller(iris, 0.3)); gr.addColorStop(0.6, iris); gr.addColorStop(1, dunkler(iris, 0.55)); c.fillStyle = gr; c.fill();
      if (st === "katze") { c.fillStyle = "#0d0907"; c.beginPath(); c.ellipse(cx, ey, rx0 * 0.2, ry0 * 0.78, 0, 0, 7); c.fill(); }
      else { c.fillStyle = "#0d0907"; c.beginPath(); c.ellipse(cx, ey + ry0 * 0.05, rx0 * 0.42 * irisR, ry0 * 0.46 * irisR, 0, 0, 7); c.fill(); }
      c.fillStyle = "#ffffff"; c.beginPath(); c.ellipse(cx - rx0 * 0.34, ey - ry0 * 0.36, rx0 * 0.26, ry0 * 0.24, -0.3, 0, 7); c.fill();
      c.globalAlpha = 0.85; c.beginPath(); c.arc(cx + rx0 * 0.38, ey + ry0 * 0.42, rx0 * 0.11, 0, 7); c.fill(); c.globalAlpha = 1;
      if (st === "muede" || G === "nachdenklich") { c.fillStyle = hautHex; c.beginPath(); c.rect(cx - rx0 * 1.3, ey - ry0 * 1.3, rx0 * 2.6, ry0 * (st === "muede" ? 1.25 : 0.55)); c.fill(); c.strokeStyle = "#241a16"; c.lineWidth = lw * 1.4; c.beginPath(); c.moveTo(cx - rx0 * 1.02, ey - ry0 * (st === "muede" ? 0.05 : 0.7)); c.lineTo(cx + rx0 * 1.02, ey - ry0 * (st === "muede" ? 0.05 : 0.7)); c.stroke(); }
      c.strokeStyle = "#241a16"; c.lineWidth = lw; form(); c.stroke();
      if (st === "wimpern") { c.lineWidth = lw * 1.4; for (const k of [-0.5, 0, 0.5]) { const a = -Math.PI / 2 + k * 0.9 + seite * 0.35, x0 = cx + Math.cos(a) * rx0, y0 = ey + Math.sin(a) * ry0; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(a) * rx0 * 0.45 + seite * 4, y0 + Math.sin(a) * ry0 * 0.4 - 2); c.stroke(); } }
    };
    ex.forEach((x, i) => augeZeichnen(x, i ? 1 : -1));
    // Brauen
    const brauWinkel = { wuetend: 0.42, traurig: -0.38, nachdenklich: 0.0, erschrocken: -0.1, jubel: -0.06 }[G] || 0;
    const brauHoch = { erschrocken: -0.045, jubel: -0.02, froh: -0.008, traurig: 0.008, wuetend: 0.012 }[G] || 0;
    const bs = f.brauen;
    c.strokeStyle = brauHex; c.fillStyle = brauHex;
    ex.forEach((x, i) => {
      const seite = i ? 1 : -1, y = ey - S * (0.17 + brauHoch) - (bs === "frech" ? S * 0.008 : 0), w = S * ({ kurz: 0.06, gerade: 0.1, dick: 0.1, buschig: 0.105 }[bs] || 0.095);
      const dicke = S * ({ dick: 0.03, buschig: 0.034, duenn: 0.009 }[bs] || 0.017), w2 = brauWinkel * (i ? -1 : 1) + (bs === "frech" ? -seite * -0.22 * 0 + (i ? -0.2 : 0.2) : bs === "sanft" ? (i ? 0.2 : -0.2) : 0);
      c.save(); c.translate(x + (G === "nachdenklich" && i ? 0 : 0), y - (G === "nachdenklich" && i ? S * 0.025 : 0)); c.rotate(w2); c.lineWidth = dicke; c.beginPath();
      if (bs === "gerade" || bs === "kurz" || bs === "duenn" || bs === "dick" || bs === "buschig") { c.moveTo(-w, 0); c.lineTo(w, 0); } else { c.moveTo(-w, S * 0.01); c.quadraticCurveTo(0, -S * 0.025, w, S * 0.01); }
      c.stroke(); if (bs === "buschig") { c.lineWidth = dicke * 0.6; for (const k of [-0.6, 0, 0.6]) { c.beginPath(); c.moveTo(k * w, -dicke * 0.2); c.lineTo(k * w + 2, -dicke * 0.9); c.stroke(); } }
      c.restore();
    });
    // Mund
    const mx = S * 0.5, my = P.mundY, mb = S * 0.1;
    c.strokeStyle = "#3a1d1d"; c.lineWidth = lw * 1.7; c.fillStyle = "#4a1f22";
    const stil = f.mund;
    const mund = G === "jubel" ? "jubel" : G === "traurig" ? "traurig" : G === "wuetend" ? "wuetend" : G === "erschrocken" ? "o" : G === "nachdenklich" ? "nachdenklich" : G === "schlaf" ? "schlaf" : stil;
    c.beginPath();
    switch (mund) {
      case "laecheln": c.arc(mx, my - mb * 0.5, mb, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); break;
      case "breit": c.arc(mx, my - mb * 0.9, mb * 1.55, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); break;
      case "links": c.moveTo(mx - mb * 0.8, my); c.quadraticCurveTo(mx + mb * 0.1, my + mb * 0.45, mx + mb * 0.85, my - mb * 0.3); c.stroke(); break;
      case "rechts": c.moveTo(mx + mb * 0.8, my); c.quadraticCurveTo(mx - mb * 0.1, my + mb * 0.45, mx - mb * 0.85, my - mb * 0.3); c.stroke(); break;
      case "klein": c.ellipse(mx, my, mb * 0.28, mb * 0.22, 0, 0, 7); c.fill(); break;
      case "gerade": c.moveTo(mx - mb * 0.7, my); c.lineTo(mx + mb * 0.7, my); c.stroke(); break;
      case "kuss": c.ellipse(mx, my, mb * 0.3, mb * 0.26, 0, 0, 7); c.fillStyle = "#c04a58"; c.fill(); c.stroke(); break;
      case "grinsen": case "jubel": case "offen": case "zunge": {
        const w = (mund === "jubel" ? 1.5 : mund === "grinsen" ? 1.4 : 1.1) * mb, h = (mund === "jubel" ? 1.45 : mund === "grinsen" ? 0.8 : 1.0) * mb;
        c.moveTo(mx - w, my - h * 0.45); c.quadraticCurveTo(mx, my - h * 0.2, mx + w, my - h * 0.45); c.quadraticCurveTo(mx + w * 0.7, my + h, mx, my + h * 1.02); c.quadraticCurveTo(mx - w * 0.7, my + h, mx - w, my - h * 0.45); c.closePath(); c.fill(); c.stroke();
        if (mund === "grinsen") { c.fillStyle = "#ffffff"; c.beginPath(); c.rect(mx - w * 0.78, my - h * 0.32, w * 1.56, h * 0.42); c.fill(); c.strokeStyle = "#3a1d1d"; c.lineWidth = lw; c.beginPath(); c.moveTo(mx, my - h * 0.32); c.lineTo(mx, my + h * 0.1); c.stroke(); }
        else { c.fillStyle = "#e0616e"; c.beginPath(); c.ellipse(mx, my + h * (mund === "zunge" ? 1.0 : 0.62), w * 0.5, h * (mund === "zunge" ? 0.6 : 0.34), 0, 0, 7); c.fill(); }
        break; }
      case "traurig": c.arc(mx, my + mb * 1.1, mb * 0.9, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); break;
      case "wuetend": c.moveTo(mx - mb * 0.8, my + mb * 0.25); c.lineTo(mx - mb * 0.2, my - mb * 0.1); c.lineTo(mx + mb * 0.2, my + mb * 0.15); c.lineTo(mx + mb * 0.8, my - mb * 0.2); c.stroke(); break;
      case "o": c.ellipse(mx, my + mb * 0.2, mb * 0.5, mb * 0.7, 0, 0, 7); c.fill(); c.stroke(); break;
      case "nachdenklich": c.moveTo(mx - mb * 0.4, my + mb * 0.15); c.quadraticCurveTo(mx + mb * 0.3, my - mb * 0.1, mx + mb * 0.75, my - mb * 0.25); c.stroke(); break;
      case "schlaf": c.ellipse(mx, my, mb * 0.3, mb * 0.28, 0, 0, 7); c.fill(); break;
    }
  }

  // ---------- Baukasten: Figur → Gerüst ----------
  function material(stufe) {
    return geo("material" + stufe, () => {
      const m = stufe >= 3
        ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, envMapIntensity: 0.8, clearcoat: 0.35, clearcoatRoughness: 0.32 })
        : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.0, envMapIntensity: 0.55 });
      // feine Knet-Oberfläche: weiches Rauschen als Bump
      const N = stufe >= 3 ? 256 : 128, c = document.createElement("canvas"); c.width = c.height = N; const x = c.getContext("2d"), id = x.createImageData(N, N);
      let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      for (let k = 0; k < id.data.length; k += 4) { const v = 120 + r() * 40; id.data[k] = id.data[k + 1] = id.data[k + 2] = v; id.data[k + 3] = 255; }
      x.putImageData(id, 0, 0); x.filter = "blur(1.5px)"; x.drawImage(c, 0, 0);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 4;
      m.bumpMap = t; m.bumpScale = stufe >= 3 ? 0.6 : stufe >= 2 ? 0.8 : 0.4;
      return m;
    });
  }
  const blob = () => geo("blob", () => {
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, "rgba(0,0,0,0.42)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  });


  // ---------- Tierfiguren (Computer-Gegner): gleicher Körper, Tierkopf, Fellfarbe, Schwanz ----------
  const TIER = {
    "🦊": { c: "#e9822c", h: "#fff4e6", o: "#3a2a22", ohr: "spitz", sn: "lang", nase: "#2a2020", schw: "busch" },
    "🐼": { c: "#f5f5f2", h: "#f5f5f2", o: "#26262b", ohr: "rund", sn: "kurz", nase: "#26262b", schw: "punkt" },
    "🐸": { c: "#6dbd4b", h: "#d7efa8", ohr: "keine", sn: "keine", nase: "#4a8f35", augen: true, schw: "keine" },
    "🦁": { c: "#e3a94b", h: "#f6dca3", o: "#b87a2c", ohr: "rund", sn: "kurz", nase: "#6b3b24", maehne: "#a8602a", schw: "lang" },
    "🐙": { c: "#c0508f", h: "#e69ac4", ohr: "keine", sn: "keine", kuppe: true, schw: "keine" },
    "🦄": { c: "#f6f1fa", h: "#fbd9e8", o: "#f6f1fa", ohr: "spitz", sn: "kurz", nase: "#e9a3c4", horn: "#ffd84a", maehne: "#d36cc0", schw: "lang" },
    "🐵": { c: "#a8703c", h: "#f1cfa3", o: "#f1cfa3", ohr: "rund", sn: "kurz", nase: "#5b3a1e", schw: "lang" },
    "🐯": { c: "#f0a02e", h: "#fff1dc", o: "#f0a02e", ohr: "rund", sn: "kurz", nase: "#3a2a22", streifen: "#2a2a2a", schw: "lang" },
    "🐨": { c: "#a3a8ad", h: "#d4d7da", o: "#e8e8ea", ohr: "gross", sn: "gross", nase: "#2a2a2f", schw: "keine" },
    "🦖": { c: "#5fae6a", h: "#cfe7a3", ohr: "keine", sn: "lang", nase: "#3f7d4a", zacken: "#3f7d4a", schw: "dick" },
    "🐧": { c: "#2c3a55", h: "#f6f6f2", ohr: "keine", sn: "schnabel", nase: "#f2a431", schw: "keine" },
    "🦉": { c: "#9b7248", h: "#e9d4ae", o: "#7a5630", ohr: "federn", sn: "schnabel", nase: "#f2a431", schw: "keine" },
    "🐝": { c: "#f4d03f", h: "#f4d03f", o: "#2a2a2a", ohr: "fuehler", sn: "keine", streifen: "#2a2a2a", schw: "dick" },
    "🐳": { c: "#5b8fd0", h: "#e6f0fb", ohr: "keine", sn: "keine", fontaene: true, schw: "flosse" },
    "🦩": { c: "#f48fb1", h: "#f9c2d6", ohr: "keine", sn: "schnabel", nase: "#2a2a2a", schw: "keine" },
    "🐲": { c: "#d9534f", h: "#f6c36b", o: "#f6c36b", ohr: "horn", sn: "kurz", nase: "#8a2a28", zacken: "#f6c36b", schw: "dick" },
  };
  function tierKopf(s, Tr, hr) {
    const [rx, ry, rz] = hr, oc = Tr.o || Tr.c;
    for (const sg of [-1, 1]) {
      switch (Tr.ohr) {
        case "spitz": s.add(ZYL(0, 0.14, 0.32, 16), Tr.c, mat(sg * 0.58 * rx, 0.86 * ry, 0, 1, 1, 1, 0, 0, -sg * 0.4)); s.add(ZYL(0, 0.08, 0.2, 14), oc, mat(sg * 0.58 * rx, 0.84 * ry, 0.03, 1, 1, 1, 0, 0, -sg * 0.4)); break;
        case "rund": kugel(s, oc, sg * 0.7 * rx, 0.82 * ry, -0.05 * rz, 0.17, 0.17, 0.09); break;
        case "gross": kugel(s, oc, sg * 0.9 * rx, 0.55 * ry, -0.02 * rz, 0.24, 0.24, 0.1); break;
        case "federn": s.add(ZYL(0, 0.1, 0.26, 12), oc, mat(sg * 0.5 * rx, 0.98 * ry, 0, 1, 1, 1, 0, 0, -sg * 0.25)); break;
        case "fuehler": kaps(s, oc, 0.012, 0.22, sg * 0.25 * rx, 1.15 * ry, 0.1 * rz, 0, 0, -sg * 0.3); kugel(s, oc, sg * 0.36 * rx, 1.32 * ry, 0.1 * rz, 0.05); break;
        case "horn": s.add(ZYL(0, 0.06, 0.24, 12), oc, mat(sg * 0.4 * rx, 1.02 * ry, 0, 1, 1, 1, 0, 0, -sg * 0.35)); break;
      }
    }
    switch (Tr.sn) {
      case "lang": kugel(s, Tr.h, 0, -0.26 * ry, 0.88 * rz, 0.2, 0.14, 0.22); kugel(s, Tr.nase, 0, -0.2 * ry, 1.1 * rz, 0.055); break;
      case "kurz": kugel(s, Tr.h, 0, -0.27 * ry, 0.93 * rz, 0.15, 0.1, 0.12); kugel(s, Tr.nase, 0, -0.22 * ry, 1.04 * rz, 0.045); break;
      case "gross": kugel(s, Tr.nase, 0, -0.18 * ry, 0.98 * rz, 0.1, 0.13, 0.08); break;
      case "schnabel": s.add(ZYL(0, 0.1, 0.22, 14), Tr.nase, mat(0, -0.22 * ry, 1.03 * rz, 1, 1, 1, Math.PI / 2, 0, 0)); break;
    }
    if (Tr.augen) for (const sg of [-1, 1]) kugel(s, Tr.c, sg * 0.4 * rx, 0.85 * ry, 0.45 * rz, 0.15);
    if (Tr.kuppe) kugel(s, Tr.c, 0, 0.8 * ry, -0.1 * rz, 0.4, 0.3, 0.36);
    if (Tr.horn) s.add(ZYL(0, 0.06, 0.3, 12), Tr.horn, mat(0, 1.08 * ry, 0.3 * rz, 1, 1, 1, 0.3, 0, 0));
    if (Tr.maehne) for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; kugel(s, Tr.maehne, Math.sin(a) * 0.95 * rx, Math.cos(a) * 0.95 * ry, -0.3 * rz, 0.15); }
    if (Tr.streifen) for (const sg of [-1, 1]) for (let k = 0; k < 2; k++) kugel(s, Tr.streifen, sg * (0.18 + k * 0.2) * rx, 0.82 * ry - k * 0.04, 0.72 * rz, 0.035, 0.12, 0.03);
    if (Tr.zacken) for (let k = 0; k < 3; k++) s.add(ZYL(0, 0.07, 0.17, 10), Tr.zacken, mat(0, (0.98 - k * 0.1) * ry, (0.1 - k * 0.3) * rz, 1, 1, 1, -0.3 - k * 0.2, 0, 0));
    if (Tr.fontaene) { kaps(s, "#bfe3ff", 0.02, 0.16, 0, 1.12 * ry, 0); kugel(s, "#bfe3ff", 0, 1.3 * ry, 0, 0.05); }
  }
  function tierSchwanz(K, Tr) {
    const y = 0.1, z = -0.2;
    switch (Tr.schw) {
      case "busch": kugel(K, Tr.c, 0, y, z - 0.1, 0.1, 0.12, 0.2, 0.5); kugel(K, Tr.h, 0, y + 0.05, z - 0.26, 0.07, 0.07, 0.1); break;
      case "punkt": kugel(K, Tr.c, 0, y, z - 0.03, 0.07); break;
      case "lang": kaps(K, Tr.c, 0.025, 0.22, 0, y + 0.05, z - 0.06, 0.9); kugel(K, Tr.maehne || Tr.c, 0, y + 0.18, z - 0.2, 0.05); break;
      case "dick": s0(K, Tr.c, y, z); break;
      case "flosse": kugel(K, Tr.c, 0, y, z - 0.08, 0.12, 0.05, 0.12); break;
    }
  }
  const s0 = (K, c, y, z) => K.add(ZYL(0, 0.09, 0.3, 12), c, mat(0, y, z - 0.08, 1, 1, 1, -Math.PI / 2 - 0.3, 0, 0));
  function bauen(f0, opt = {}) {
    const f = T.pruefen(f0, { has: () => true }, true);
    const Tr = f.tier ? TIER[f.tier] : null;
    const stufe = opt.stufe ?? 2; // 1 niedrig · 2 hoch · 3 sehr hoch
    const hr = KOEPFE[f.kopf] || KOEPFE.rund;
    const hautHex = Tr ? Tr.c : farbe("haut", f.haut), haarHex = farbe("haarfarbe", f.haarfarbe), oHex = farbe("oberteilfarbe", f.oberteilfarbe), hoHex = farbe("hosenfarbe", f.hosenfarbe), sHex = farbe("schuhfarbe", f.schuhfarbe), huHex = farbe("hutfarbe", f.hutfarbe);
    const st = { schlank: 0.86, normal: 1, rund: 1.18 }[f.statur] || 1;
    const dunkelHaut = dunkler(hautHex, 0.93);
    const kopfS = new Sammler(), rumpfS = new Sammler(), armS = [new Sammler(), new Sammler()], unterS = [new Sammler(), new Sammler()], beinS = [new Sammler(), new Sammler()];

    // Kopf
    const hy = hr[1] * 0.95; // Kopfmitte über dem Halsgelenk
    const kopfM = mat(0, hy, 0, hr[0], hr[1], hr[2]);
    kopfS.add(SPH(), hautHex, kopfM);
    { const s = kopfS; s.basis = mat(0, hy, 0); // alles Weitere in Kopfkoordinaten (Mitte des Kopfes = Ursprung)
      if (!Tr) for (const sg of [-1, 1]) kugel(s, dunkelHaut, sg * hr[0] * 0.98, -0.1 * hr[1], 0, 0.075, 0.095, 0.05); // Ohren
      if (Tr) tierKopf(s, Tr, hr); else {
      const nase = { knopf: [0.05, 0.05, 0.05], rund: [0.07, 0.065, 0.06], spitz: [0.04, 0.05, 0.085], klein: [0.034, 0.034, 0.034] }[f.nase] || [0.05, 0.05, 0.05];
      kugel(s, dunkler(hautHex, 0.97), 0, -0.3 * hr[1], hr[2] * 0.96, ...nase);
      haare(s, f.frisur, haarHex, hr, f.hut !== "x"); bart(s, f.bart, f.bart === "santa" ? "#f6f6f2" : haarHex, hr, hautHex); brille(s, f.brille, hr); }
      hut(s, f.hut, huHex, hr);
      extra(s, f.extra, { hr, haut: dunkelHaut, koerper: rumpfS });
    }

    if (Tr) tierSchwanz(rumpfS, Tr);
    // Maße (Figur ≈ 2 hoch: Beine 0,7 · Rumpf 0,52 · Kopf mit Skalierung KS)
    const HUEFTE_Y = 0.7, T_H = 0.52, SCH_Y = 0.47, HALS_Y = 0.55, KS = 0.86;
    // Rumpf: schlank, mit Hals; Maße oben bei den Konstanten (HUEFTE_Y, T_H, SCH_Y, HALS_Y)
    const rumpfBasis = (y0, y1, hex, aussen, p0 = 0, pL = Math.PI * 2) => rumpfS.add(rumpfGeo(y0, y1, aussen, p0, pL), hex, mat(0, 0, 0, st, 1, st));
    const rr = (y) => rumpfR(y) * st; // Rumpfradius auf Höhe y
    const taille = 0.2;
    rumpfBasis(0, T_H, hautHex, 0);
    rumpfS.add(ZYL(0.062, 0.07, 0.13, 16), hautHex, mat(0, HALS_Y - 0.01, 0)); // Hals
    const ober = f.oberteil;
    const oberFarbe = ober === "lebkuchen" ? "#a8642e" : ober === "schneemann" ? "#f4f1ea" : oHex;
    const dunkelO = dunkler(oberFarbe, 0.86);
    const langerArm = ober !== "tshirt" && ober !== "ringel";
    if (ober === "jacke") {
      // offene Jacke: Drehkörper mit Spalt vorn, darunter ein helles Hemd
      rumpfBasis(taille - 0.03, T_H - 0.02, "#ece8df", 0.006);
      rumpfBasis(taille - 0.05, T_H - 0.015, oberFarbe, 0.02, 0.42, Math.PI * 2 - 0.84);
      for (const sg of [-1, 1]) rumpfS.add(KAPSEL(0.012, T_H - taille - 0.06), dunkelO, mat(sg * Math.sin(0.42) * (rr(0.32) + 0.02), (taille + T_H) / 2 - 0.03, Math.cos(0.42) * (rr(0.32) + 0.02)));
      rumpfS.add(TORUS(0.085, 0.022), dunkelO, mat(0, T_H - 0.005, 0, 1, 1, 1, Math.PI / 2, 0, 0)); // Kragen
    } else {
      rumpfBasis(taille - 0.04, T_H - 0.02, oberFarbe, 0.016);
    }
    if (ober === "pulli" || ober === "lebkuchen" || ober === "schneemann") rumpfS.add(ZYL(0.074, 0.088, 0.075, 20), oberFarbe, mat(0, T_H, 0));
    if (ober === "ringel") for (const y of [0.1, 0.18, 0.26, 0.34, 0.42]) rumpfS.add(TORUS(rr(y) + 0.02, 0.016), "#f6f6f2", mat(0, y, 0, 1, 1, 1, Math.PI / 2, 0, 0));
    if (ober === "tshirt" || ober === "ringel") rumpfS.add(TORUS(0.082, 0.014), dunkelO, mat(0, T_H - 0.01, 0, 1, 1, 1, Math.PI / 2, 0, 0));
    if (ober === "hoodie") {
      rumpfS.add(TORUS(0.1, 0.045), oberFarbe, mat(0, T_H - 0.02, -0.05, 1, 1, 1, Math.PI / 2 - 0.55, 0, 0));
      rumpfS.add(SPH(), dunkelO, mat(0, 0.12, rr(0.12) + 0.004, 0.11, 0.05, 0.04));
      for (const sg of [-1, 1]) rumpfS.add(KAPSEL(0.009, 0.09), "#f0efe8", mat(sg * 0.035, 0.4, rr(0.4) + 0.012));
    }
    if (ober === "lebkuchen") {
      for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; rumpfS.add(SPH(), "#fff7e6", mat(Math.sin(a) * (rr(0.24) + 0.018), 0.235, Math.cos(a) * (rr(0.24) + 0.018), 0.024, 0.015, 0.02)); }
      for (let k = 0; k < 3; k++) rumpfS.add(SPH(), k === 1 ? "#d8423a" : "#4aa35a", mat(0, 0.3 + k * 0.07, rr(0.33) + 0.012, 0.02));
    }
    if (ober === "schneemann") for (let k = 0; k < 3; k++) rumpfS.add(SPH(), "#2b2b33", mat(0, 0.27 + k * 0.08, rr(0.33) + 0.012, 0.022));
    // Hose / Rock
    const lang = f.hose === "lang", kurz = f.hose === "kurz", rock = f.hose === "rock";
    rumpfBasis(0, taille, hoHex, 0.012);
    if (rock) {
      rumpfS.add(new THREE.CylinderGeometry(rr(taille) + 0.014, 0.3 * st, 0.2, 28, 1, true), hoHex, mat(0, taille - 0.08, 0));
      rumpfS.add(TORUS(0.3 * st, 0.016), hoHex, mat(0, taille - 0.18, 0, 1, 1, 1, Math.PI / 2, 0, 0));
    }
    rumpfS.add(TORUS(rr(taille) + 0.014, 0.014), dunkler(hoHex, 0.78), mat(0, taille, 0, 1, 1, 1, Math.PI / 2, 0, 0)); // Bund / Gürtel
    if (!rock) rumpfS.add(new THREE.BoxGeometry(0.035, 0.026, 0.012), "#d8b25c", mat(0, taille, rr(taille) + 0.024));

    // Arme: Oberarm (am Schulter­gelenk) und Unterarm mit Hand (am Ellbogen); Hände mit Fingern
    const handHex = f.extra === "faeustlinge" ? "#d8423a" : hautHex;
    for (const [i, sg] of [-1, 1].entries()) {
      const o = armS[i], u = unterS[i];
      o.add(KAPSEL(0.052, 0.1), hautHex, mat(0, -0.1, 0));
      u.add(KAPSEL(0.047, 0.09), hautHex, mat(0, -0.095, 0));
      u.add(SPH(), handHex, mat(0, -0.225, 0.004, 0.054, 0.056, 0.036)); // Handfläche
      for (let k = 0; k < 4; k++) u.add(KAPSEL(0.0145, 0.04 - Math.abs(k - 1.5) * 0.004), handHex, mat((k - 1.5) * 0.026, -0.275, 0.008, 1, 1, 1, 0.12, 0, (k - 1.5) * 0.06));
      u.add(KAPSEL(0.019, 0.032), handHex, mat(-sg * 0.056, -0.232, 0.024, 1, 1, 1, 0.3, 0, -sg * 0.7)); // Daumen
      if (f.extra === "faeustlinge") u.add(TORUS(0.052, 0.022), "#f6f6f2", mat(0, -0.18, 0, 1, 1, 1, Math.PI / 2, 0, 0));
      if (langerArm) {
        o.add(KAPSEL(0.059, 0.1), oberFarbe, mat(0, -0.1, 0));
        u.add(KAPSEL(0.053, 0.05), oberFarbe, mat(0, -0.08, 0)); u.add(TORUS(0.053, 0.016), dunkelO, mat(0, -0.15, 0, 1, 1, 1, Math.PI / 2, 0, 0));
      } else { o.add(KAPSEL(0.06, 0.03), oberFarbe, mat(0, -0.06, 0)); o.add(TORUS(0.06, 0.014), dunkelO, mat(0, -0.11, 0, 1, 1, 1, Math.PI / 2, 0, 0)); }
    }
    // Beine: Hose, Socken, Schuhe
    const strumpf = heller(sHex, 0.55);
    for (const [i, sg] of [-1, 1].entries()) {
      const b = beinS[i], sch = f.schuhe;
      b.add(KAPSEL(0.066, 0.46), hautHex, mat(0, -0.31, 0));
      if (lang) { b.add(KAPSEL(0.08, 0.44), hoHex, mat(0, -0.285, 0)); b.add(TORUS(0.08, 0.016), dunkler(hoHex, 0.85), mat(0, -0.53, 0, 1, 1, 1, Math.PI / 2, 0, 0)); }
      else if (kurz) { b.add(KAPSEL(0.08, 0.1), hoHex, mat(0, -0.14, 0)); b.add(TORUS(0.08, 0.022), dunkler(hoHex, 0.82), mat(0, -0.235, 0, 1, 1, 1, Math.PI / 2, 0, 0)); }
      if (sch !== "stiefel" && !lang) { b.add(ZYL(0.07, 0.074, 0.1, 18), strumpf, mat(0, -0.56, 0)); b.add(TORUS(0.072, 0.02), strumpf, mat(0, -0.5, 0, 1, 1, 1, Math.PI / 2, 0, 0)); }
      if (sch === "stiefel") b.add(ZYL(0.088, 0.092, 0.17, 20), dunkler(sHex, 0.95), mat(0, -0.55, 0));
      const farbeSchuh = sch === "wichtel" ? "#4aa35a" : sch === "gold" ? "#e5c04a" : sHex;
      b.add(SPH(), farbeSchuh, mat(0, -0.645, 0.045, 0.082, sch === "halb" ? 0.045 : 0.062, 0.145));
      if (sch === "sneaker" || sch === "gold") {
        b.add(SPH(), "#f4f1ea", mat(0, -0.69, 0.045, 0.086, 0.028, 0.15)); b.add(SPH(), heller(farbeSchuh, 0.25), mat(0, -0.655, 0.12, 0.062, 0.05, 0.06));
        for (let k = 0; k < 3; k++) b.add(KAPSEL(0.007, 0.06), "#f4f1ea", mat(0, -0.6 - k * 0.0, 0.0 + k * 0.032, 1, 1, 1, 0, 0, Math.PI / 2));
      }
      if (sch === "halb") { b.add(SPH(), "#3a2418", mat(0, -0.7, 0.045, 0.084, 0.02, 0.15)); }
      if (sch === "wichtel") { b.add(ZYL(0, 0.06, 0.2, 14), "#d8423a", mat(0, -0.63, 0.2, 1, 1, 1, Math.PI / 2 - 0.5, 0, 0)); b.add(SPH(), "#ffd84a", mat(0, -0.54, 0.29, 0.032)); }
    }

    // Gerüst
    const root = new THREE.Group(), wurzel = new THREE.Group(), oben = new THREE.Group();
    const m = material(stufe);
    const eigeneGeo = [];
    const netz = (s) => { const g = s.geometrie(); eigeneGeo.push(g); const me = new THREE.Mesh(g, m); me.castShadow = stufe >= 3; me.receiveShadow = false; return me; };
    const gelenk = (parent, x, y, z, ...kinder) => { const g = new THREE.Group(); g.position.set(x, y, z); for (const k of kinder) g.add(k); parent.add(g); return g; };
    const beinL = gelenk(wurzel, -0.088, HUEFTE_Y, 0, netz(beinS[0])), beinR = gelenk(wurzel, 0.088, HUEFTE_Y, 0, netz(beinS[1]));
    wurzel.add(oben); oben.position.set(0, HUEFTE_Y, 0);
    oben.add(netz(rumpfS));
    const schX = 0.15 * st + 0.04;
    const armL = gelenk(oben, -schX, SCH_Y, 0, netz(armS[0])), armR = gelenk(oben, schX, SCH_Y, 0, netz(armS[1]));
    const unterL = gelenk(armL, 0, -0.2, 0, netz(unterS[0])), unterR = gelenk(armR, 0, -0.2, 0, netz(unterS[1]));
    const kopf = gelenk(oben, 0, HALS_Y, 0, netz(kopfS));
    kopf.scale.setScalar(KS);
    // Gesicht
    const GS = stufe >= 3 ? 2048 : stufe >= 2 ? 1024 : 512; // Gesichtsbild: 2k bei „Sehr hoch“
    const fc = document.createElement("canvas"); fc.width = fc.height = GS; const fx = fc.getContext("2d");
    const ftex = new THREE.CanvasTexture(fc); ftex.anisotropy = 4; ftex.colorSpace = THREE.SRGBColorSpace;
    const fm = new THREE.MeshStandardMaterial({ map: ftex, transparent: true, roughness: 0.35, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
    const fg = new THREE.SphereGeometry(1, 48, 34, Math.PI / 2 - GESICHT_PHI / 2, GESICHT_PHI, GESICHT_THETA[0], GESICHT_THETA[1]);
    const gesicht = new THREE.Mesh(fg, fm); gesicht.position.set(0, hy, 0); gesicht.scale.set(hr[0] * 1.003, hr[1] * 1.003, hr[2] * 1.003); kopf.add(gesicht); gesicht.renderOrder = 2;
    const schatten = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false }));
    schatten.rotation.x = -Math.PI / 2; schatten.position.y = 0.004; root.add(schatten);
    root.add(wurzel);

    let gef = "neutral", blink = false, gefSchluessel = "";
    const gesichtSetzen = (g, b) => { const k = g + "|" + b; if (k === gefSchluessel) return; gefSchluessel = k; gef = g; zeichneGesicht(fx, GS, f, g, b); ftex.needsUpdate = true; };
    gesichtSetzen("neutral", false);

    // Bewegung
    const J = { wurzel, oben, kopf, armL, armR, unterL, unterR, beinL, beinR };
    const pose = leerePose(), ziel = leerePose();
    let geste = "stehen", gesteT = 0, gesteStart = 0, uhr = 0, naechsterBlink = 1.5 + Math.random() * 3, blinkEnde = 0;
    const figur = {
      gruppe: root, daten: f, hr, gelenke: J, fest: null, sitzt: false,
      get gefuehl() { return gef; },
      gesicht(g) { gesichtSetzen(g, blink); },
      geste(name, optionen = {}) { if (!GESTEN[name]) return; geste = name; gesteT = 0; gesteStart = uhr; this._ende = optionen.fertig || null; this._wiederholen = !!optionen.wiederholen; },
      get aktuelleGeste() { return geste; },
      update(dt) {
        uhr += dt; gesteT += dt;
        const g = GESTEN[geste];
        for (const k in ziel) if (Array.isArray(ziel[k])) ziel[k].fill(0); else if (k !== "dry") ziel[k] = k === "sy" ? 1 : 0;
        ziel.aL[2] = -0.1; ziel.aR[2] = 0.1; ziel.eL[0] = ziel.eR[0] = -0.2; ziel.g = "neutral"; ziel.dry = null;
        const ru = ruhig();
        if (g) { if (ru && g.loop === false) { /* keine Bewegung bei „Animationen aus“: nur Gesicht */ } else g.f(gesteT, ziel, uhr); }
        if (this.sitzt) { if (!ziel.bL[0]) ziel.bL[0] = -1.45; if (!ziel.bR[0]) ziel.bR[0] = -1.45; ziel.y = Math.min(ziel.y, 0.06); } // sitzend: Oberschenkel waagrecht
        if (!g?.loop && gesteT > (g?.dauer || 1)) { const fertig = this._ende; this._ende = null; if (this._wiederholen) gesteT = 0; else if (geste !== "stehen") { geste = "stehen"; gesteT = 0; } if (fertig) fertig(); }
        const k = 1 - Math.exp(-dt * 16);
        for (const key in pose) { if (Array.isArray(pose[key])) for (let i = 0; i < pose[key].length; i++) pose[key][i] += (ziel[key][i] - pose[key][i]) * k; else if (typeof pose[key] === "number") pose[key] += (ziel[key] - pose[key]) * k; }
        wurzel.position.y = Math.max(0, pose.y); wurzel.rotation.set(pose.rx, ziel.dry != null ? ziel.dry : pose.ry, pose.rz);
        oben.scale.set(1 / Math.sqrt(pose.sy), pose.sy, 1 / Math.sqrt(pose.sy)); oben.rotation.set(pose.ox, 0, pose.oz);
        kopf.rotation.set(pose.k[0], pose.k[1], pose.k[2]);
        armL.rotation.set(...pose.aL); armR.rotation.set(...pose.aR); unterL.rotation.x = pose.eL[0]; unterR.rotation.x = pose.eR[0]; beinL.rotation.set(pose.bL[0], 0, pose.bL[1]); beinR.rotation.set(pose.bR[0], 0, pose.bR[1]);
        schatten.scale.setScalar(1 - Math.min(0.4, pose.y * 0.8));
        // Blinzeln
        if (!ru) { if (!blink && uhr > naechsterBlink && (ziel.g === "neutral" || ziel.g === "froh")) { blink = true; blinkEnde = uhr + 0.13; } if (blink && uhr > blinkEnde) { blink = false; naechsterBlink = uhr + 2.2 + Math.random() * 3.5; } }
        gesichtSetzen(this.fest || (f.augen === "sterne" && ziel.g === "neutral" ? "froh" : ziel.g), blink);
      },
      entsorgen() { for (const g of eigeneGeo) g.dispose(); ftex.dispose(); fm.dispose(); fg.dispose(); schatten.material.dispose(); schatten.geometry.dispose(); },
    };
    return figur;
  }
  function leerePose() { return { y: 0, rx: 0, ry: 0, rz: 0, ox: 0, oz: 0, sy: 1, k: [0, 0, 0], aL: [0, 0, -0.1], aR: [0, 0, 0.1], eL: [-0.2], eR: [-0.2], bL: [0, 0], bR: [0, 0], g: "neutral" }; }

  // ---------- Gesten: f(t, p, uhr) schreibt Zielwerte in p ----------
  const sin = Math.sin, cos = Math.cos, ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const GESTEN = {
    // Karten vor der Brust halten (Kartentisch): Arme nach vorn, Ellbogen gebeugt, ab und zu ein Blick in die Karten
    halten: { loop: true, f: (t, p, u) => { p.aL[0] = p.aR[0] = -0.85; p.aL[2] = 0.12; p.aR[2] = -0.12; p.eL[0] = p.eR[0] = -1.05; p.k[0] = 0.16 + 0.05 * sin(u * 0.7); p.k[1] = 0.1 * sin(u * 0.4); p.sy = 1 + 0.012 * sin(u * 2); } },
    stehen: { loop: true, f: (t, p, u) => { p.sy = 1 + 0.018 * sin(u * 2.1); p.k[2] = 0.04 * sin(u * 0.9); p.k[1] = 0.12 * sin(u * 0.55); p.aL[2] = -0.14 - 0.03 * sin(u * 2.1); p.aR[2] = 0.14 + 0.03 * sin(u * 2.1); } },
    winken: { dauer: 2.3, f: (t, p) => { const a = ease(t / 0.35) * (t > 1.9 ? Math.max(0, 1 - (t - 1.9) / 0.4) : 1); p.eR[0] = -1.0 * a + 0.3 * a * sin(t * 12); p.aR[2] = 0.14 + 2.4 * a; p.aR[0] = -0.2 * a; p.aR[2] += 0.28 * a * sin(t * 12); p.k[2] = -0.12 * a; p.k[1] = -0.2 * a; p.g = "froh"; p.sy = 1 + 0.02 * sin(t * 3); } },
    jubeln: { dauer: 2.0, f: (t, p) => { const a = ease(t / 0.2); p.aL[2] = -0.14 - 2.6 * a + 0.2 * sin(t * 14); p.aR[2] = 0.14 + 2.6 * a - 0.2 * sin(t * 14); p.y = Math.abs(sin(t * 8)) * 0.16 * a; p.sy = 1 + 0.05 * sin(t * 16); p.k[0] = -0.12 * a; p.g = "jubel"; } },
    enttaeuscht: { dauer: 2.6, f: (t, p) => { const a = ease(t / 0.6); p.k[0] = 0.4 * a; p.k[2] = 0.08 * sin(t * 2) * a; p.sy = 1 - 0.05 * a; p.aL[0] = 0.15 * a; p.aR[0] = 0.15 * a; p.aL[2] = -0.1; p.aR[2] = 0.1; p.ox = 0.12 * a; p.g = "traurig"; } },
    nachdenken: { loop: true, f: (t, p, u) => { const a = ease(t / 0.5); p.eR[0] = -1.9 * a; p.eL[0] = -1.4 * a; p.aR[0] = -2.2 * a; p.aR[2] = 0.45 * a; p.aL[0] = -0.9 * a; p.aL[2] = -0.4 * a; p.k[2] = 0.18 * a; p.k[1] = 0.2 * sin(u * 0.8) * a; p.k[0] = -0.05 * a; p.g = "nachdenklich"; p.sy = 1 + 0.015 * sin(u * 2); } },
    klatschen: { dauer: 2.2, f: (t, p) => { const a = ease(t / 0.25), c = 0.5 + 0.5 * sin(t * 15); p.eL[0] = p.eR[0] = -0.7 * a; p.aL[0] = p.aR[0] = -1.35 * a; p.aL[2] = -0.12 - 0.7 * a * (1 - c) * 0.9 + 0.35 * a; p.aR[2] = 0.12 + 0.7 * a * (1 - c) * 0.9 - 0.35 * a; p.y = 0.03 * c; p.g = "froh"; p.k[0] = -0.08; } },
    daumen: { dauer: 1.9, f: (t, p) => { const a = ease(t / 0.3); p.eR[0] = -1.1 * a; p.aR[0] = -1.3 * a; p.aR[2] = 0.2 + 0.1 * a; p.aR[1] = 0; p.k[0] = 0.1 * sin(t * 9) * a; p.y = 0.04 * Math.abs(sin(t * 7)) * a; p.g = "froh"; } },
    achselzucken: { dauer: 2.0, f: (t, p) => { const a = ease(t / 0.3) * (t > 1.6 ? Math.max(0, 1 - (t - 1.6) / 0.4) : 1); p.aL[2] = -0.14 - 0.9 * a; p.aR[2] = 0.14 + 0.9 * a; p.aL[0] = p.aR[0] = -0.5 * a; p.y = 0.03 * a; p.k[2] = 0.22 * a; p.sy = 1 - 0.03 * a; p.g = "nachdenklich"; } },
    facepalm: { dauer: 2.4, f: (t, p) => { const a = ease(t / 0.4) * (t > 1.9 ? Math.max(0, 1 - (t - 1.9) / 0.5) : 1); p.eR[0] = -1.4 * a; p.aR[0] = -2.55 * a; p.aR[2] = 0.35 * a; p.k[0] = 0.28 * a; p.ox = 0.1 * a; p.g = "traurig"; } },
    erschrecken: { dauer: 1.8, f: (t, p) => { const a = ease(t / 0.1), z = t < 0.35 ? 1 : Math.max(0, 1 - (t - 0.35) / 0.5); p.eL[0] = p.eR[0] = -1.2 * a * z; p.y = 0.22 * z * (t < 0.3 ? 1 : 0); p.rx = -0.18 * a * z; p.aL[0] = p.aR[0] = -1.9 * a * z; p.aL[2] = -0.14 - 0.35 * a * z; p.aR[2] = 0.14 + 0.35 * a * z; p.k[0] = -0.12 * a * z; p.g = "erschrocken"; p.rz = 0.03 * sin(t * 40) * z; } },
    tanzen: { loop: true, f: (t, p, u) => { const s = u * 6.5; p.rz = 0.12 * sin(s); p.ry = 0.25 * sin(s * 0.5); p.y = 0.08 * Math.abs(sin(s)); p.aL[2] = -0.9 - 0.9 * sin(s); p.aR[2] = 0.9 - 0.9 * sin(s + Math.PI); p.aL[0] = -0.3 * cos(s); p.aR[0] = 0.3 * cos(s); p.bL[0] = 0.35 * sin(s); p.bR[0] = -0.35 * sin(s); p.k[2] = 0.15 * sin(s); p.g = "froh"; } },
    schlafen: { loop: true, f: (t, p, u) => { p.k[0] = 0.42; p.k[2] = 0.2; p.sy = 1 + 0.03 * sin(u * 1.4); p.aL[2] = -0.1; p.aR[2] = 0.1; p.ox = 0.1; p.g = "schlaf"; } },
    zeigen: { dauer: 1.8, f: (t, p) => { const a = ease(t / 0.3) * (t > 1.4 ? Math.max(0, 1 - (t - 1.4) / 0.4) : 1); p.eR[0] = -0.2 * a; p.aR[0] = -1.5 * a; p.aR[2] = 0.18 * a; p.k[1] = -0.25 * a; p.ry = -0.18 * a; p.aR[0] += 0.06 * sin(t * 12) * a; } },
    stampfen: { dauer: 2.0, f: (t, p) => { const s = t * 9, a = ease(t / 0.2); p.bL[0] = -0.55 * a * Math.max(0, sin(s)); p.bR[0] = -0.55 * a * Math.max(0, -sin(s)); p.y = 0.05 * a * Math.abs(sin(s)); p.aL[2] = -0.5 * a; p.aR[2] = 0.5 * a; p.aL[0] = p.aR[0] = -0.4 * a; p.rz = 0.05 * sin(s) * a; p.k[0] = 0.15 * a; p.g = "wuetend"; p.rx = 0.03 * sin(s * 2); } },
    siegessprung: { dauer: 1.9, f: (t, p) => { const hock = t < 0.3 ? ease(t / 0.3) : 0, flug = t > 0.3 && t < 1.1 ? sin(((t - 0.3) / 0.8) * Math.PI) : 0; p.sy = 1 - 0.14 * hock + 0.1 * flug; p.y = 0.55 * flug; const a = t > 0.3 ? ease((t - 0.3) / 0.2) : 0; p.aL[2] = -0.14 - 2.7 * a; p.aR[2] = 0.14 + 2.7 * a; p.bL[0] = -0.3 * flug; p.bR[0] = 0.3 * flug; p.k[0] = -0.2 * a; p.g = "jubel"; p.dry = t > 0.3 ? Math.min(1, (t - 0.3) / 0.8) * Math.PI * 2 : 0; } },
    schneeball: { dauer: 1.9, f: (t, p) => { const hol = ease(t / 0.5), wurf = t > 0.55 ? ease((t - 0.55) / 0.15) : 0; p.eR[0] = -1.4 * hol * (1 - wurf); p.aR[0] = (0.9 * hol - 2.9 * wurf); p.aR[2] = 0.5 * hol; p.oz = -0.12 * hol + 0.2 * wurf; p.ox = -0.1 * hol + 0.15 * wurf; p.ry = 0.3 * hol - 0.5 * wurf; p.g = "froh"; p.k[1] = -0.2 * wurf; } },
    auspacken: { dauer: 3.0, f: (t, p) => { const a = ease(t / 0.4), b = t > 1.6 ? ease((t - 1.6) / 0.2) : 0; p.eL[0] = p.eR[0] = -1.3 * a * (1 - b); p.aL[0] = p.aR[0] = -1.2 * a + 0.9 * b; p.aL[2] = -0.14 + 0.5 * a - 1.4 * b; p.aR[2] = 0.14 - 0.5 * a + 1.4 * b; p.k[0] = 0.3 * a * (1 - b); p.aL[0] += 0.12 * sin(t * 12) * a * (1 - b); p.aR[0] -= 0.12 * sin(t * 12) * a * (1 - b); p.g = t < 1.6 ? "nachdenklich" : "jubel"; p.y = 0.1 * b * Math.abs(sin((t - 1.6) * 9)); } },
    zittern: { loop: true, f: (t, p, u) => { p.eL[0] = p.eR[0] = -1.2; p.aL[0] = p.aR[0] = -0.9; p.aL[2] = -0.14 + 0.62; p.aR[2] = 0.14 - 0.62; p.rz = 0.04 * sin(u * 45); p.rx = 0.02 * cos(u * 41); p.sy = 0.96; p.k[0] = 0.15; p.g = "traurig"; p.bL[0] = 0.05 * sin(u * 38); p.bR[0] = 0.05 * cos(u * 40); } },
    weihnachtstanz: { loop: true, f: (t, p, u) => { const s = u * 5; p.ry = 0.35 * sin(s * 0.5); p.y = 0.1 * Math.abs(sin(s)); p.rz = 0.1 * sin(s); p.aL[2] = -1.7 + 0.4 * sin(s); p.aR[2] = 1.7 - 0.4 * sin(s + 1); p.aL[0] = -0.4; p.aR[0] = -0.4; p.bL[1] = 0.1 * sin(s); p.bR[1] = -0.1 * sin(s); p.bL[0] = 0.3 * sin(s + 1.6); p.bR[0] = -0.3 * sin(s + 1.6); p.k[2] = -0.14 * sin(s); p.g = "froh"; } },
  };
  const GESTEN_LISTE = [["stehen", "Stehen"], ["winken", "Winken"], ["jubeln", "Jubeln"], ["enttaeuscht", "Enttäuscht"], ["nachdenken", "Nachdenken"], ["klatschen", "Klatschen"], ["daumen", "Daumen hoch"], ["achselzucken", "Achselzucken"],
    ["facepalm", "Facepalm"], ["erschrecken", "Erschrecken"], ["tanzen", "Tanzen"], ["schlafen", "Schlafen"], ["zeigen", "Zeigen"], ["stampfen", "Stampfen"], ["siegessprung", "Siegessprung"],
    ["schneeball", "Schneeball werfen"], ["auspacken", "Geschenk auspacken"], ["zittern", "Frieren"], ["weihnachtstanz", "Weihnachtstanz"]];

  async function bereit() { if (!THREE) { laden ||= import("/vendor/three.module.min.js").then((m) => { THREE = m; }); await laden; } return THREE; }
  window.GN.figur = Object.assign(window.GN.figur || {}, {
    T, webglDa, bereit, bauen: async (f, o) => { await bereit(); return bauen(f, o); }, bauenSync: (f, o) => bauen(f, o), THREE: () => THREE,
    GESTEN: GESTEN_LISTE, zeichneGesicht, farbe, dunkler, heller, material, ruhig,
  });
})();
