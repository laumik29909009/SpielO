// =============================================================
//  Feldzug 3D: die Sechseck-Karte als kleines Diorama
//  - jedes Gebiet ist ein Stück Land in der Farbe des Besitzers, Grenzen als feine Linien
//  - in der Mitte steht ein Gebäude, das mit den Truppen wächst: Haus → Turm → Burg (Teamfarbe eingefärbt)
//  - Bäume, Hügel und Berge als Schmuck (immer gleich verteilt, damit die Karte wiedererkennbar bleibt)
//  - Angriffe: Geschosse fliegen im Bogen, erobertes Land bekommt eine Fahne
//  Modelle: KayKit Medieval Hexagon Pack (CC0, Kay Lousberg), umgewandelt mit scripts/feldzug-modelle.py
//  three.js und Modelle werden erst geladen, wenn die 3D-Karte gebraucht wird; ohne WebGL bleibt die 2D-Karte.
// =============================================================
window.Feldzug3D = (() => {
  let THREE = null, laden = null, roh = null;
  const webglDa = () => { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; } };
  const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.animationen === "aus";
  const S3 = Math.sqrt(3);
  const zelleXZ = (r, c) => [S3 * (c + 0.5 * (r & 1)), 1.5 * r];
  const mitteXZ = ([cx, ry]) => [S3 * cx, 1.5 * ry];
  const LAND_H = 0.32;
  // Gebäude nach Truppenzahl
  const stufeVon = (t) => (t >= 10 ? "burg" : t >= 5 ? "turm" : "haus");
  const GROESSE = { haus: 0.95, turm: 0.62, burg: 0.5 };
  // gleichmäßiger Zufall aus Koordinaten (gleiche Karte → gleiche Bäume)
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };

  async function vorbereiten() {
    if (!THREE) { laden ||= import("/vendor/three.module.min.js").then((m) => { THREE = m; }); await laden; }
    if (!roh) {
      const [json, bin] = await Promise.all([fetch("/feldzug3d/modelle.json").then((r) => r.json()), fetch("/feldzug3d/modelle.bin").then((r) => r.arrayBuffer())]);
      roh = {};
      for (const [name, m] of Object.entries(json.modelle)) {
        const p = new Int16Array(bin, m.pos, m.ecken * 3), n = new Int8Array(bin, m.nor, m.ecken * 3);
        const f = new Uint8Array(bin, m.farbe, m.ecken * 3), team = new Uint8Array(bin, m.team, m.ecken);
        const idx = m.idx32 ? new Uint32Array(bin, m.idx, m.dreiecke * 3) : new Uint16Array(bin, m.idx, m.dreiecke * 3);
        const pos = new Float32Array(m.ecken * 3), nor = new Float32Array(m.ecken * 3), farbe = new Float32Array(m.ecken * 3);
        const c = new THREE.Color();
        for (let i = 0; i < m.ecken; i++) {
          for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p[i * 3 + k] * m.skala + m.mitte[k]; nor[i * 3 + k] = n[i * 3 + k] / 127; }
          c.setRGB(f[i * 3] / 255, f[i * 3 + 1] / 255, f[i * 3 + 2] / 255, THREE.SRGBColorSpace);
          farbe[i * 3] = c.r; farbe[i * 3 + 1] = c.g; farbe[i * 3 + 2] = c.b;
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
        g.setAttribute("color", new THREE.BufferAttribute(farbe, 3));
        g.setIndex(new THREE.BufferAttribute(idx, 1));
        g.translate(0, -m.min[1], 0); // Boden auf y = 0
        roh[name] = { g, team };
      }
    }
  }

  class Karte3D {
    constructor(el, karte, opts) {
      this.el = el; this.k = karte; this.opts = opts;
      this.geoCache = {}; this.gebiete = {}; this.anim = []; this.zoom = 1; this.pan = [0, 0];
      const r = this.renderer = new THREE.WebGLRenderer({ antialias: true });
      r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0;
      GN.grafikAnwenden?.(r);
      el.appendChild(r.domElement);
      const sz = this.szene = new THREE.Scene();
      sz.background = new THREE.Color("#1b4a66");
      sz.fog = new THREE.Fog("#1b4a66", 40, 90);
      this.kamera = new THREE.PerspectiveCamera(32, 1, 0.5, 600);
      sz.add(new THREE.HemisphereLight("#eaf4ff", "#2f4a2a", 1.5));
      const sonne = this.sonne = new THREE.DirectionalLight("#fff3dc", 2.4);
      sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048); sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.02;
      sz.add(sonne, sonne.target);
      this.aufbauen();
      this.groesse();
      this.ro = new ResizeObserver(() => this.groesse()); this.ro.observe(el);
      this.zeigerBinden();
      this.uhr = new THREE.Clock();
      const schleife = () => {
        if (!el.isConnected) return this.entsorgen(); // Ansicht gewechselt → aufräumen
        this.raf = requestAnimationFrame(schleife);
        if (!document.hidden) this.bild();
      };
      schleife();
    }

    // ---------- Aufbau ----------
    aufbauen() {
      if (this.k.form === "umriss") return this.aufbauenUmriss();
      const k = this.k, sz = this.szene;
      // Grenzen der Karte
      let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
      for (const g of k.gebiete) for (const [r, c] of g.felder) { const [x, z] = zelleXZ(r, c); minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
      this.mitte = [(minX + maxX) / 2, (minZ + maxZ) / 2];
      this.ausdehnung = [maxX - minX + 2.4, maxZ - minZ + 2.6];
      // Meer mit sanften Wellen (leichter Farbverlauf)
      const meer = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: "#2b78a0", roughness: 0.35, metalness: 0.05 }));
      meer.rotation.x = -Math.PI / 2; meer.position.y = -0.02; meer.receiveShadow = true;
      sz.add(meer);
      // Sandiger Sockel unter allen Feldern (Küste)
      const sockelGeo = new THREE.CylinderGeometry(1.06, 1.12, 0.14, 6);
      const sockelMat = new THREE.MeshStandardMaterial({ color: "#d8c08a", roughness: 0.9 });
      const alle = k.gebiete.flatMap((g) => g.felder);
      const sockel = new THREE.InstancedMesh(sockelGeo, sockelMat, alle.length);
      const m4 = new THREE.Matrix4();
      alle.forEach(([r, c], i) => { const [x, z] = zelleXZ(r, c); m4.makeTranslation(x, 0.05, z); sockel.setMatrixAt(i, m4); });
      sockel.receiveShadow = true; sz.add(sockel);
      // Land pro Gebiet (eigene Gruppe: hebt sich beim Auswählen)
      const landGeo = new THREE.CylinderGeometry(1, 1, LAND_H, 6);
      landGeo.translate(0, LAND_H / 2, 0);
      const zelle = {};
      for (const g of k.gebiete) for (const [r, c] of g.felder) zelle[`${r},${c}`] = g.id;
      for (const g of k.gebiete) {
        const gruppe = new THREE.Group();
        gruppe.userData.gid = g.id;
        const mat = new THREE.MeshStandardMaterial({ color: "#7fae5a", roughness: 0.85, emissive: "#000000" });
        const land = new THREE.InstancedMesh(landGeo, mat, g.felder.length);
        land.userData.gid = g.id;
        g.felder.forEach(([r, c], i) => { const [x, z] = zelleXZ(r, c); m4.makeTranslation(x, 0.1, z); land.setMatrixAt(i, m4); });
        land.castShadow = true; land.receiveShadow = true;
        gruppe.add(land);
        // Mittelpunkt und Mittel-Feld (dort steht das Gebäude, dort wächst nichts)
        const [mx, mz] = mitteXZ(g.mitte);
        let mittelFeld = g.felder[0], best = 1e9;
        for (const [r, c] of g.felder) { const [x, z] = zelleXZ(r, c); const d = (x - mx) ** 2 + (z - mz) ** 2; if (d < best) { best = d; mittelFeld = [r, c]; } }
        // Schmuck: Bäume, Hügel, Berge
        for (const [r, c] of g.felder) {
          if (r === mittelFeld[0] && c === mittelFeld[1]) continue;
          const h = hash(r + 7, c + 13), [x, z] = zelleXZ(r, c);
          const art = h < 0.09 ? "baumA" : h < 0.15 ? "baumB" : h < 0.19 ? "huegel" : h < 0.21 ? "berg" : null;
          if (!art) continue;
          const deko = new THREE.Mesh(roh[art].g, this.vertexMat());
          const s = art === "berg" ? 0.62 : art === "huegel" ? 0.5 : 0.42 + hash(c, r) * 0.12;
          deko.scale.setScalar(s);
          deko.position.set(x + (hash(r, c + 1) - 0.5) * 0.5, 0.1 + LAND_H, z + (hash(r + 1, c) - 0.5) * 0.5);
          deko.rotation.y = hash(c + 3, r + 5) * Math.PI * 2;
          deko.castShadow = true; deko.receiveShadow = true;
          deko.userData.gid = g.id;
          gruppe.add(deko);
        }
        // Grenze: Kanten zu anderen Gebieten und zur Küste als feine dunkle Linie
        const punkte = [];
        const RICHT = { 0: [[0, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0]], 1: [[0, 1], [1, 1], [1, 0], [0, -1], [-1, 0], [-1, 1]] };
        for (const [r, c] of g.felder) {
          const [x, z] = zelleXZ(r, c);
          RICHT[r & 1].forEach(([dr, dc], i) => {
            if (zelle[`${r + dr},${c + dc}`] === g.id) return;
            // Ecken i und i+1 eines spitzen Sechsecks (wie in der 2D-Karte: Winkel 60°·i − 30°)
            const a1 = ((60 * i - 30) * Math.PI) / 180, a2 = ((60 * (i + 1) - 30) * Math.PI) / 180;
            punkte.push(x + Math.cos(a1) * 0.985, 0.1 + LAND_H + 0.012, z + Math.sin(a1) * 0.985, x + Math.cos(a2) * 0.985, 0.1 + LAND_H + 0.012, z + Math.sin(a2) * 0.985);
          });
        }
        const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(punkte, 3));
        const linie = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#2a1c12", transparent: true, opacity: 0.75 }));
        gruppe.add(linie);
        // Zahl über dem Gebäude
        const schild = this.schild();
        schild.position.set(mx, 0.1 + LAND_H + 1.55, mz);
        gruppe.add(schild);
        this.szene.add(gruppe);
        this.gebiete[g.id] = { gruppe, land, mat, mitte: [mx, mz], schild, gebaeude: null, stufe: null, besitzer: null, t: null, hoch: 0, zielHoch: 0, puls: 0 };
      }
      this.pfeilGruppe = new THREE.Group(); sz.add(this.pfeilGruppe);
    }
    // Weltkarte: echte Länderumrisse als Platten in Besitzerfarbe, dicke dunkle Grenzen, Truppen-Scheiben, gestrichelte Seewege
    aufbauenUmriss() {
      const k = this.k, sz = this.szene, H = this.landH = 0.9;
      this.umriss = true; this.neigung = 1.12;
      this.mitte = [k.breite / 2, k.hoehe / 2];
      this.ausdehnung = [k.breite + 2, k.hoehe + 3];
      sz.fog = null;
      sz.background = new THREE.Color("#1d5a80");
      const meer = new THREE.Mesh(new THREE.PlaneGeometry(k.breite * 3, k.hoehe * 4), new THREE.MeshStandardMaterial({ color: "#27739c", roughness: 0.45, metalness: 0.05 }));
      meer.rotation.x = -Math.PI / 2; meer.position.set(k.breite / 2, -0.02, k.hoehe / 2); meer.receiveShadow = true;
      sz.add(meer);
      const randMat = new THREE.MeshBasicMaterial({ color: "#14100c", side: THREE.DoubleSide });
      // Hohe Karten (Deutschland, Ländle) werden kleiner dargestellt als die breite Welt → Schilder/Figuren größer
      const f = this.kartenFaktor = Math.min(2, Math.max(1, (k.hoehe * 1.75) / k.breite));
      for (const g of k.gebiete) {
        const gruppe = new THREE.Group();
        gruppe.userData.gid = g.id;
        const formen = g.umriss.map((r) => new THREE.Shape(r.map(([x, y]) => new THREE.Vector2(x, -y))));
        const geo = new THREE.ExtrudeGeometry(formen, { depth: H, bevelEnabled: false, steps: 1 });
        geo.rotateX(-Math.PI / 2); // Umriss liegt jetzt in x/z, Oberseite bei y = H
        const mat = new THREE.MeshStandardMaterial({ color: "#8fbf63", roughness: 0.7, emissive: "#000000" });
        const land = new THREE.Mesh(geo, mat);
        land.castShadow = true; land.receiveShadow = true; land.userData.gid = g.id;
        gruppe.add(land);
        gruppe.add(new THREE.Mesh(this.randBand(g.umriss, H + 0.015, 0.14), randMat));
        const [mx, my] = g.mitte;
        const schild = this.schild();
        schild.scale.set(1.9 * f, 1.9 * f, 1);
        schild.position.set(mx, H + 1.1, my);
        gruppe.add(schild);
        sz.add(gruppe);
        // Figurengröße nach Gebietsgröße (Fläche des größten Teils), damit kleine Gebiete nicht überlaufen
        const flaeche = Math.max(...g.umriss.map((r) => Math.abs(r.reduce((a, [x1, y1], i) => { const [x2, y2] = r[(i + 1) % r.length]; return a + x1 * y2 - x2 * y1; }, 0) / 2)));
        const figur = Math.max(1.1, Math.min(2.6, Math.sqrt(flaeche) * 0.32)) * Math.min(f, 1.4);
        this.gebiete[g.id] = { gruppe, land, mat, mitte: [mx, my], schild, umriss: true, figur, gebaeude: null, stufe: null, besitzer: null, t: null, hoch: 0, zielHoch: 0, puls: 0 };
      }
      // Seewege: gestrichelt, über den Kartenrand hinweg (Alaska ↔ Fernost)
      const punkte = [];
      for (const [a, b] of k.seewege) {
        let [x1, z1] = this.gebiete[a].mitte, [x2, z2] = this.gebiete[b].mitte;
        if (Math.abs(x1 - x2) > k.breite / 2) {
          if (x1 > x2) [x1, z1, x2, z2] = [x2, z2, x1, z1];
          const zm = (z1 + z2) / 2;
          punkte.push([[x1, z1], [-1.5, zm]], [[x2, z2], [k.breite + 1.5, zm]]);
        } else punkte.push([[x1, z1], [x2, z2]]);
      }
      for (const [[x1, z1], [x2, z2]] of punkte) {
        const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x1, 0.3, z1), new THREE.Vector3(x2, 0.3, z2)]);
        const l = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: "#ffffff", dashSize: 0.7, gapSize: 0.5, transparent: true, opacity: 0.8 }));
        l.computeLineDistances(); sz.add(l);
      }
      this.pfeilGruppe = new THREE.Group(); sz.add(this.pfeilGruppe);
    }
    // Dicke Linie entlang der Umrisse als flaches Band (WebGL-Linien sind immer nur 1 Pixel breit)
    randBand(ringe, y, breite) {
      const pos = [];
      const w = breite / 2;
      for (const r of ringe) for (let i = 0; i < r.length; i++) {
        const [x1, z1] = r[i], [x2, z2] = r[(i + 1) % r.length];
        const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz) || 1;
        const nx = (-dz / l) * w, nz = (dx / l) * w;
        // etwas über die Ecken hinaus, damit keine Lücken entstehen
        const ex = (dx / l) * w, ez = (dz / l) * w;
        const a = [x1 - ex + nx, y, z1 - ez + nz], b = [x1 - ex - nx, y, z1 - ez - nz], c = [x2 + ex - nx, y, z2 + ez - nz], d = [x2 + ex + nx, y, z2 + ez + nz];
        pos.push(...a, ...b, ...c, ...a, ...c, ...d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      return g;
    }
    // Spielfigur „Soldat“ aus Grundformen (Sockel, Körper und Helm in Spielerfarbe, Kopf hautfarben), zu einer Geometrie zusammengefügt
    soldatGeo(farbe) {
      const key = "soldat" + farbe;
      if (this.geoCache[key]) return this.geoCache[key];
      const teile = [
        [new THREE.CylinderGeometry(0.34, 0.38, 0.12, 14), 0.06, "#2b2118"],
        [new THREE.CylinderGeometry(0.17, 0.27, 0.72, 12), 0.48, farbe],
        [new THREE.SphereGeometry(0.17, 12, 10), 0.98, "#f1c9a0"],
        [new THREE.ConeGeometry(0.2, 0.26, 12), 1.2, new THREE.Color(farbe).multiplyScalar(0.7).getStyle()],
      ];
      const pos = [], nor = [], col = [], c = new THREE.Color();
      for (const [g0, y, f] of teile) {
        const g = g0.toNonIndexed(); g.translate(0, y, 0);
        c.set(f);
        const P = g.getAttribute("position"), N = g.getAttribute("normal");
        for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(c.r, c.g, c.b); }
        g.dispose(); g0.dispose();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      return (this.geoCache[key] = geo);
    }
    // Umriss-Karten: eine Figur je Truppe (höchstens 5), ab 10 Truppen steht dahinter eine Burg
    figurenSetzen(e, gid, t, farbe) {
      const n = Math.min(5, t), burg = t >= 10, key = `${n}|${burg}|${farbe}`;
      if (e.figurenKey === key) return;
      const neu = e.figuren && !ruhig();
      if (e.figuren) e.gruppe.remove(e.figuren);
      e.figurenKey = key;
      const grp = e.figuren = e.gebaeude = new THREE.Group();
      const [mx, mz] = e.mitte, H = this.landH;
      const PLATZ = [[0, 0.35], [-0.85, 0.05], [0.85, 0.05], [-0.45, 0.85], [0.45, 0.85]];
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(this.soldatGeo(farbe), this.vertexMat());
        m.castShadow = true; m.userData.gid = gid;
        m.position.set(PLATZ[i][0], 0, PLATZ[i][1]); m.rotation.y = (hash(i, mx * 7) - 0.5) * 0.8;
        grp.add(m);
      }
      if (burg) {
        const b = new THREE.Mesh(this.geo("burg", farbe), this.vertexMat());
        b.scale.setScalar(0.55); b.position.set(0, 0, -0.75); b.castShadow = true; b.userData.gid = gid;
        grp.add(b);
      }
      grp.position.set(mx, H, mz);
      const s = e.figur;
      grp.scale.setScalar(neu ? 0.01 : s);
      e.gruppe.add(grp);
      if (neu) this.animieren(380, (q) => grp.scale.setScalar(s * (q < 0.7 ? (q / 0.7) * 1.12 : 1.12 - ((q - 0.7) / 0.3) * 0.12)));
    }
    vertexMat() { return (this._vmat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); }
    // Gebäude-Geometrie in Spielerfarbe (Teamteile eingefärbt), zwischengespeichert
    geo(name, farbe) {
      const key = name + farbe;
      if (this.geoCache[key]) return this.geoCache[key];
      const { g, team } = roh[name];
      const neu = g.clone();
      const col = neu.getAttribute("color").clone();
      const c = new THREE.Color(farbe);
      for (let i = 0; i < team.length; i++) if (team[i]) col.setXYZ(i, c.r, c.g, c.b);
      neu.setAttribute("color", col);
      return (this.geoCache[key] = neu);
    }
    schild() {
      const can = document.createElement("canvas"); can.width = 128; can.height = 128;
      const tex = new THREE.CanvasTexture(can); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      sp.renderOrder = 10; sp.scale.set(1.35, 1.35, 1);
      sp.userData.can = can;
      return sp;
    }
    schildMalen(sp, zahl, farbe, markiert) {
      const ctx = sp.userData.can.getContext("2d");
      ctx.clearRect(0, 0, 128, 128);
      ctx.beginPath(); ctx.arc(64, 64, 52, 0, Math.PI * 2);
      ctx.fillStyle = farbe; ctx.fill();
      ctx.lineWidth = markiert ? 12 : 8; ctx.strokeStyle = markiert ? "#ffd54a" : "#fff"; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = `900 ${String(zahl).length >= 3 ? 44 : 58}px system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 6; ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.strokeText(zahl, 64, 68); ctx.fillText(zahl, 64, 68);
      sp.material.map.needsUpdate = true;
    }

    // ---------- Zustand anwenden ----------
    // info: { sel, ziel, angreifbar:Set, erreichbar:Set, waehlbar:Set, farben }
    aktualisieren(z, info) {
      for (const [gid, x] of Object.entries(z.gebiete)) {
        const e = this.gebiete[gid];
        if (!e) continue;
        const farbe = info.farben[x.b] || "#888";
        const stufe = stufeVon(x.t);
        if (e.besitzer !== x.b) {
          const alt = e.besitzer;
          e.besitzer = x.b;
          // Land: Besitzerfarbe, mit etwas Wiese gemischt, damit es nach Land aussieht
          const c = new THREE.Color(farbe).lerp(new THREE.Color("#f4ecd8"), 0.1);
          if (alt && e.grund && !ruhig()) this.farbUebergang(e, c); else e.grund = c;
          if (alt) this.fahne(e, farbe);
        }
        if (e.umriss) this.figurenSetzen(e, gid, x.t, farbe);
        else if (e.stufe !== stufe || e.gebaeudeFarbe !== farbe) {
          const neu = !!e.gebaeude;
          if (e.gebaeude) e.gruppe.remove(e.gebaeude);
          const m = new THREE.Mesh(this.geo(stufe, farbe), this.vertexMat());
          m.castShadow = true; m.receiveShadow = true;
          m.position.set(e.mitte[0], 0.1 + LAND_H, e.mitte[1]);
          m.rotation.y = hash(e.mitte[0] * 10, e.mitte[1] * 10) * Math.PI * 2;
          m.userData.gid = gid;
          const s = GROESSE[stufe];
          m.scale.setScalar(neu && !ruhig() ? 0.01 : s);
          e.gruppe.add(m);
          e.gebaeude = m; e.stufe = stufe; e.gebaeudeFarbe = farbe;
          if (neu && !ruhig()) this.animieren(380, (t) => m.scale.setScalar(s * (t < 0.7 ? (t / 0.7) * 1.15 : 1.15 - ((t - 0.7) / 0.3) * 0.15)));
        }
        const markiert = gid === info.sel || gid === info.ziel;
        const schildKey = `${x.t}|${farbe}|${markiert}`;
        if (e.schildKey !== schildKey) { e.schildKey = schildKey; this.schildMalen(e.schild, x.t, farbe, markiert); }
        e.schild.position.y = e.umriss ? this.landH + e.figur * (x.t >= 10 ? 2.1 : 1.7) : 0.1 + LAND_H + (stufe === "burg" ? 2.55 : stufe === "turm" ? 1.95 : 1.4);
        e.zielHoch = (gid === info.sel ? 0.28 : gid === info.ziel ? 0.14 : 0) * (e.umriss ? 2 : 1);
        e.puls = info.angreifbar.has(gid) ? 1 : info.erreichbar.has(gid) ? 2 : 0;
        e.dunkel = info.dimmen && !info.waehlbar.has(gid) && !info.angreifbar.has(gid) && !info.erreichbar.has(gid) && gid !== info.sel && gid !== info.ziel;
      }
    }
    farbUebergang(e, ziel) {
      const von = e.grund.clone();
      e.grund = von.clone();
      this.animieren(500, (t) => e.grund.copy(von).lerp(ziel, t));
    }
    fahne(e, farbe) {
      if (ruhig()) return;
      const f = new THREE.Mesh(this.geo("fahne", farbe), this.vertexMat());
      f.scale.setScalar(2.2); f.castShadow = true;
      const [x, z] = e.mitte;
      const boden = e.umriss ? this.landH : 0.1 + LAND_H;
      f.position.set(x + 0.55, 3, z + 0.35);
      if (e.umriss) f.scale.setScalar(4);
      e.gruppe.add(f);
      this.animieren(600, (t) => { f.position.y = boden + (1 - t * t) * 2.6; });
      setTimeout(() => this.animieren(500, (t) => f.scale.setScalar(2.2 * (1 - t)), () => e.gruppe.remove(f)), (GN.ms ? GN.ms(2600) : 2600));
    }

    // ---------- Effekte ----------
    // Geschosse fliegen im Bogen vom Angreifer zum Ziel
    kampf(von, nach, farbe, anzahl = 3, erobert = false) {
      const a = this.gebiete[von], b = this.gebiete[nach];
      if (!a || !b) return;
      const start = new THREE.Vector3(a.mitte[0], 1.2, a.mitte[1]), ende = new THREE.Vector3(b.mitte[0], 0.6, b.mitte[1]);
      const mitte = start.clone().lerp(ende, 0.5); mitte.y += 1.6 + start.distanceTo(ende) * 0.25;
      const kurve = new THREE.QuadraticBezierCurve3(start, mitte, ende);
      // Bogen als gestrichelte Linie
      const lg = new THREE.BufferGeometry().setFromPoints(kurve.getPoints(30));
      const linie = new THREE.Line(lg, new THREE.LineDashedMaterial({ color: farbe, dashSize: 0.25, gapSize: 0.15, transparent: true, opacity: 0.9 }));
      linie.computeLineDistances(); this.pfeilGruppe.add(linie);
      setTimeout(() => this.pfeilGruppe.remove(linie), GN.ms ? GN.ms(2600) : 2600);
      if (ruhig()) return;
      const kugelGeo = (this._kugel ||= new THREE.SphereGeometry(0.13, 10, 8));
      for (let i = 0; i < Math.min(3, anzahl); i++) {
        const kugel = new THREE.Mesh(kugelGeo, new THREE.MeshStandardMaterial({ color: "#3a3a3a", roughness: 0.4, metalness: 0.4 }));
        kugel.castShadow = true; kugel.visible = false;
        this.pfeilGruppe.add(kugel);
        setTimeout(() => {
          kugel.visible = true;
          this.animieren(650, (t) => kugel.position.copy(kurve.getPoint(t)), () => { this.pfeilGruppe.remove(kugel); this.treffer(b, i === 0 && erobert); });
        }, i * 140);
      }
    }
    treffer(e, gross) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 24), new THREE.MeshBasicMaterial({ color: "#ffcf5a", transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(e.mitte[0], (e.umriss ? this.landH : 0.1 + LAND_H) + 0.05, e.mitte[1]);
      this.pfeilGruppe.add(ring);
      this.animieren(gross ? 700 : 450, (t) => { ring.scale.setScalar(1 + t * (gross ? 6 : 3)); ring.material.opacity = 0.9 * (1 - t); }, () => this.pfeilGruppe.remove(ring));
      if (e.gebaeude) { const s = e.gebaeude.scale.x; this.animieren(220, (t) => e.gebaeude.scale.set(s * (1 + Math.sin(t * Math.PI) * 0.12), s * (1 - Math.sin(t * Math.PI) * 0.12), s * (1 + Math.sin(t * Math.PI) * 0.12))); }
      if (gross) this.wackeln = 0.25;
    }
    // Truppen ziehen über eigenes Land (Verschieben): eine Kugel in Spielerfarbe
    marsch(von, nach, farbe) {
      const a = this.gebiete[von], b = this.gebiete[nach];
      if (!a || !b || ruhig()) return;
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), new THREE.MeshStandardMaterial({ color: farbe, emissive: farbe, emissiveIntensity: 0.3 }));
      this.pfeilGruppe.add(k);
      const s = new THREE.Vector3(a.mitte[0], 0.7, a.mitte[1]), z = new THREE.Vector3(b.mitte[0], 0.7, b.mitte[1]);
      this.animieren(900, (t) => { k.position.copy(s).lerp(z, t); k.position.y = 0.7 + Math.sin(t * Math.PI) * 0.8; }, () => this.pfeilGruppe.remove(k));
    }
    // schwebender Text (z. B. „+3“)
    puls(gid, text) {
      const e = this.gebiete[gid];
      if (!e) return;
      const can = document.createElement("canvas"); can.width = 256; can.height = 96;
      const ctx = can.getContext("2d");
      ctx.font = "900 64px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 10; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.strokeText(text, 128, 50); ctx.fillStyle = "#fff"; ctx.fillText(text, 128, 50);
      const tex = new THREE.CanvasTexture(can); tex.colorSpace = THREE.SRGBColorSpace;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
      sp.renderOrder = 11; sp.scale.set(1.6, 0.6, 1);
      const y0 = e.schild.position.y + 0.5;
      sp.position.set(e.mitte[0], y0, e.mitte[1]);
      this.szene.add(sp);
      this.animieren(1400, (t) => { sp.position.y = y0 + t * 1.2; sp.material.opacity = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3; }, () => { this.szene.remove(sp); tex.dispose(); });
    }

    // ---------- Kamera, Größe, Bedienung ----------
    groesse() {
      const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
      this.renderer.setSize(w, h, false);
      if (this.umriss) {
        const f = Math.max(1, Math.min(2.4, 900 / w));
        const g = Math.min(2.8, f * (this.kartenFaktor || 1));
        for (const e of Object.values(this.gebiete)) e.schild.scale.set(1.9 * g, 1.9 * g, 1);
        this.schildFaktor = g;
      }
      this.kamera.aspect = w / h;
      this.kamera.updateProjectionMatrix();
      this.kameraSetzen();
    }
    kameraSetzen() {
      const [bx, bz] = this.ausdehnung, a = this.kamera.aspect;
      const fov = (this.kamera.fov * Math.PI) / 180;
      // Abstand so, dass die ganze Karte (Breite und Tiefe, schräg gesehen) ins Bild passt
      const passtH = (bz * 0.92) / 2 / Math.tan(fov / 2), passtB = bx / 2 / Math.tan(fov / 2) / a;
      const d = Math.max(passtH, passtB) * 1.08 / this.zoom;
      const neigung = this.neigung || 0.95; // ~54° von oben (Weltkarte steiler)
      const [mx, mz] = this.mitte;
      const zx = mx + this.pan[0], zz = mz + this.pan[1];
      this.kamera.position.set(zx, Math.sin(neigung) * d + 1, zz + Math.cos(neigung) * d);
      this.kamera.lookAt(zx, 0, zz);
      const s = this.sonne;
      s.position.set(mx - bx * 0.25, Math.max(22, bx * 0.45), mz + bz * 0.3); s.target.position.set(mx, 0, mz);
      const r = Math.max(bx, bz) * 0.7;
      Object.assign(s.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: Math.max(70, bx * 1.4) });
      s.shadow.camera.updateProjectionMatrix();
    }
    zoomen(f) {
      this.zoom = Math.max(1, Math.min(4, this.zoom * f));
      if (this.zoom === 1) this.pan = [0, 0];
      this.kameraSetzen();
    }
    zeigerBinden() {
      const dom = this.renderer.domElement;
      const ray = new THREE.Raycaster(), maus = new THREE.Vector2();
      let unten = null, gezogen = false;
      const finger = new Map();
      let pinch = null;
      const abstand = () => { const [a, b] = [...finger.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
      dom.addEventListener("pointerdown", (ev) => {
        finger.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (finger.size === 2) { pinch = { d: abstand(), zoom: this.zoom }; gezogen = true; return; }
        unten = { x: ev.clientX, y: ev.clientY, pan: [...this.pan] }; gezogen = false;
      });
      const loslassen = (ev) => { finger.delete(ev.pointerId); if (finger.size < 2) pinch = null; };
      dom.addEventListener("pointercancel", (ev) => { loslassen(ev); unten = null; });
      dom.addEventListener("pointermove", (ev) => {
        if (finger.has(ev.pointerId)) finger.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        if (pinch && finger.size === 2) {
          this.zoom = Math.max(1, Math.min(4, pinch.zoom * (abstand() / (pinch.d || 1))));
          if (this.zoom === 1) this.pan = [0, 0];
          this.kameraSetzen();
          return;
        }
        if (!unten || this.zoom <= 1) return;
        const dx = ev.clientX - unten.x, dy = ev.clientY - unten.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) gezogen = true;
        if (!gezogen) return;
        const f = this.ausdehnung[0] / (this.el.clientWidth || 1) / this.zoom;
        const g = this.ausdehnung[0] / 2;
        this.pan = [Math.max(-g, Math.min(g, unten.pan[0] - dx * f)), Math.max(-g, Math.min(g, unten.pan[1] - dy * f * 1.3))];
        this.kameraSetzen();
      });
      dom.addEventListener("pointerup", (ev) => {
        const warPinch = !!pinch || finger.size > 1;
        loslassen(ev);
        const war = unten; unten = null;
        if (warPinch) return;
        if (!war || gezogen) return;
        const b = dom.getBoundingClientRect();
        maus.set(((ev.clientX - b.left) / b.width) * 2 - 1, -((ev.clientY - b.top) / b.height) * 2 + 1);
        ray.setFromCamera(maus, this.kamera);
        const ziele = Object.values(this.gebiete).flatMap((e) => [e.land, e.gebaeude].filter(Boolean));
        const t = ray.intersectObjects(ziele, false)[0];
        const gid = t?.object.userData.gid;
        if (gid) this.opts.tippen?.(gid);
      });
      dom.addEventListener("wheel", (ev) => { if (!ev.ctrlKey && Math.abs(ev.deltaY) < 1) return; ev.preventDefault(); this.zoomen(ev.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
    }

    // ---------- Animation ----------
    animieren(ms, schritt, fertig) {
      this.anim.push({ start: performance.now(), ms: ruhig() ? 1 : ms, schritt, fertig });
    }
    bild() {
      const jetzt = performance.now(), zeit = this.uhr.getElapsedTime();
      this.anim = this.anim.filter((a) => {
        const t = Math.min(1, (jetzt - a.start) / a.ms);
        a.schritt(t < 1 ? 1 - (1 - t) ** 3 : 1);
        if (t >= 1) { a.fertig?.(); return false; }
        return true;
      });
      for (const e of Object.values(this.gebiete)) {
        e.hoch += (e.zielHoch - e.hoch) * 0.2;
        e.gruppe.position.y = e.hoch;
        // Hervorheben: angreifbare Gebiete pulsieren rot, erreichbare hell
        const p = 0.5 + 0.5 * Math.sin(zeit * 5);
        if (e.puls === 1) e.mat.emissive.setRGB(0.45 * p, 0.04 * p, 0.04 * p);
        else if (e.puls === 2) e.mat.emissive.setRGB(0.22 * p, 0.22 * p, 0.22 * p);
        else if (e.hoch > 0.05) e.mat.emissive.setRGB(0.12, 0.1, 0.02);
        else e.mat.emissive.setRGB(0, 0, 0);
        if (e.grund) { const ziel = e.dunkel ? 0.55 : 1; e.hell = (e.hell ?? 1) + (ziel - (e.hell ?? 1)) * 0.2; e.mat.color.copy(e.grund).multiplyScalar(e.hell); }
      }
      if (this.wackeln > 0) {
        this.wackeln = Math.max(0, this.wackeln - 0.016);
        this.kamera.position.x += (Math.random() - 0.5) * this.wackeln * 0.3;
        this.kamera.position.y += (Math.random() - 0.5) * this.wackeln * 0.3;
        if (this.wackeln === 0) this.kameraSetzen();
      }
      this.renderer.render(this.szene, this.kamera);
    }
    entsorgen() {
      cancelAnimationFrame(this.raf);
      this.ro?.disconnect();
      this.szene.traverse((o) => { o.geometry?.dispose?.(); if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose?.(); m.dispose?.(); }); });
      this.renderer.dispose();
      this.renderer.domElement.remove();
    }
  }

  return {
    moeglich: webglDa,
    async einhaengen(el, karte, opts) {
      await vorbereiten();
      return new Karte3D(el, karte, opts);
    },
  };
})();
