// =============================================================
//  Casino 3D: Roulette-Rad mit echter Kugel
//  - Kessel aus Holz, drehender Zahlenkranz mit Fächern und Stegen, goldenes Drehkreuz in der Mitte
//  - Die Kugel läuft gegen die Drehrichtung am Rand, verliert Schwung, springt über die Stege
//    und bleibt genau im Fach der gezogenen Zahl liegen (die Zahl kommt immer vom Server)
//  three.js wird erst geladen, wenn das Rad gebraucht wird; ohne WebGL bleibt das flache Rad.
// =============================================================
window.Roulette3D = (() => {
  let THREE = null, laden = null;
  const webglDa = () => GN.webglDa();
  const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.animationen === "aus";
  const R_AUSSEN = 1.0, R_INNEN = 0.64, R_RAND = 1.18;

  // Zahlenkranz als Textur (oben = Fach 0, im Uhrzeigersinn wie am echten Rad)
  function kranzTextur(rad, rot) {
    const S = 1024, c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d"), m = S / 2, schritt = (Math.PI * 2) / rad.length;
    g.fillStyle = "#3b220c"; g.fillRect(0, 0, S, S);
    rad.forEach((n, i) => {
      const a0 = (i - 0.5) * schritt - Math.PI / 2, a1 = (i + 0.5) * schritt - Math.PI / 2;
      g.beginPath(); g.arc(m, m, m * 0.995, a0, a1); g.arc(m, m, m * R_INNEN, a1, a0, true); g.closePath();
      g.fillStyle = n === 0 ? "#0f8a4b" : rot.includes(n) ? "#b3141f" : "#17171c"; g.fill();
      g.strokeStyle = "#c9a54a"; g.lineWidth = 3; g.stroke();
      g.save(); g.translate(m, m); g.rotate(i * schritt); g.fillStyle = "#fff"; g.font = "800 44px system-ui, sans-serif";
      g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), 0, -m * 0.88); g.restore();
    });
    // innerer Holzring
    const v = g.createRadialGradient(m, m, 0, m, m, m * R_INNEN);
    v.addColorStop(0, "#6b4219"); v.addColorStop(1, "#3b220c");
    g.beginPath(); g.arc(m, m, m * R_INNEN - 2, 0, Math.PI * 2); g.fillStyle = v; g.fill();
    g.strokeStyle = "#c9a54a"; g.lineWidth = 4; g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }

  class Rad {
    constructor(el, opts) {
      this.el = el; this.rad = opts.rad; this.n = opts.rad.length; this.schritt = (Math.PI * 2) / this.n;
      const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      r.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      r.shadowMap.enabled = true; r.toneMapping = THREE.NeutralToneMapping;
      GN.grafikAnwenden?.(r);
      r.domElement.className = "rl-3d";
      el.appendChild(r.domElement);
      const sz = this.szene = new THREE.Scene();
      this.kamera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      this.kamera.position.set(0, 3.1, 2.35); this.kamera.lookAt(0, -0.1, 0.12);
      sz.add(new THREE.HemisphereLight("#fff4e0", "#2a1608", 1.4));
      const licht = new THREE.SpotLight("#fff1d6", 30, 12, 0.6, 0.5, 1.5);
      licht.position.set(0.8, 4, 1.4); licht.castShadow = true; licht.shadow.mapSize.set(1024, 1024);
      sz.add(licht, licht.target);
      // Kessel: Holzschüssel mit goldener Kante
      const holz = new THREE.MeshStandardMaterial({ color: "#8a6a50", roughness: 0.42, metalness: 0.05 });
      GN.material3d?.auflegen(THREE, holz, "holz", { wiederholen: [8, 1] });
      GN.material3d?.studioLicht(THREE, r, sz, 0.55);
      const profil = [[0.62, -0.18], [1.05, -0.16], [R_RAND, -0.02], [R_RAND + 0.02, 0.14], [R_RAND + 0.2, 0.16], [R_RAND + 0.24, 0.02], [R_RAND + 0.24, -0.25], [0.6, -0.3]].map(([x, y]) => new THREE.Vector2(x, y));
      const kessel = new THREE.Mesh(new THREE.LatheGeometry(profil, 96), holz);
      kessel.receiveShadow = true; sz.add(kessel);
      const goldMat = new THREE.MeshStandardMaterial({ color: "#c9a54a", roughness: 0.3, metalness: 0.85 });
      const kante = new THREE.Mesh(new THREE.TorusGeometry(R_RAND + 0.22, 0.025, 10, 96), goldMat);
      kante.rotation.x = Math.PI / 2; kante.position.y = 0.16; sz.add(kante);
      // Bahn der Kugel (schräge Lauffläche)
      const bahn = new THREE.Mesh(new THREE.RingGeometry(R_AUSSEN, R_RAND, 96, 1), new THREE.MeshStandardMaterial({ color: "#2f1a09", roughness: 0.4, side: THREE.DoubleSide }));
      bahn.rotation.x = -Math.PI / 2; bahn.position.y = -0.09; bahn.receiveShadow = true; sz.add(bahn);
      // Drehteil: Zahlenkranz, Stege, Drehkreuz
      const dreh = this.dreh = new THREE.Group(); sz.add(dreh);
      const kranz = new THREE.Mesh(new THREE.CircleGeometry(R_AUSSEN, 128), new THREE.MeshStandardMaterial({ map: kranzTextur(this.rad, opts.rot), roughness: 0.5 }));
      kranz.rotation.x = -Math.PI / 2; kranz.position.y = -0.12; kranz.receiveShadow = true; dreh.add(kranz);
      const steg = new THREE.BoxGeometry(0.012, 0.045, R_AUSSEN - 0.78);
      for (let i = 0; i < this.n; i++) {
        const a = (i + 0.5) * this.schritt, rr = (R_AUSSEN + 0.78) / 2;
        const s = new THREE.Mesh(steg, goldMat);
        s.position.set(Math.sin(a) * rr, -0.1, -Math.cos(a) * rr); s.rotation.y = -a; s.castShadow = true;
        dreh.add(s);
      }
      const kreuz = new THREE.Group(); dreh.add(kreuz);
      const kegel = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 32), goldMat); kegel.position.y = 0.02; kreuz.add(kegel);
      for (let k = 0; k < 4; k++) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 12), goldMat);
        arm.rotation.z = Math.PI / 2; arm.rotation.y = (k * Math.PI) / 4; arm.position.y = 0.06; kreuz.add(arm);
        const knopf = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), goldMat);
        knopf.position.set(Math.cos((k * Math.PI) / 4) * 0.31, 0.06, -Math.sin((k * Math.PI) / 4) * 0.31); kreuz.add(knopf);
      }
      // Kugel
      this.kugel = new THREE.Mesh(new THREE.SphereGeometry(0.034, 24, 18), new THREE.MeshStandardMaterial({ color: "#f4f4f4", roughness: 0.15, metalness: 0.2 }));
      this.kugel.castShadow = true; sz.add(this.kugel);
      this.w = 0; this.anim = null;
      this.groesse();
      this.ro = new ResizeObserver(() => this.groesse()); this.ro.observe(el);
      const schleife = () => {
        if (!el.isConnected) return this.entsorgen();
        this.raf = requestAnimationFrame(schleife);
        if (!document.hidden) this.bild();
      };
      schleife();
    }
    groesse() {
      const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1;
      this.renderer.setSize(w, h, false);
      this.kamera.aspect = w / h; this.kamera.updateProjectionMatrix();
    }
    // Fach i liegt im Drehteil bei Winkel i·Schritt (im Uhrzeigersinn von oben gesehen, 0 = hinten)
    fachPos(i, w, r, y) {
      const a = i * this.schritt + w;
      return [Math.sin(a) * r, y, -Math.cos(a) * r];
    }
    // Kugel landet in der Zahl; ohne Animation sofort
    stellen(zahl, animiert, dauerSek = 8.5) {
      const idx = Math.max(0, this.rad.indexOf(zahl));
      if (!animiert || ruhig()) {
        this.anim = null;
        this.dreh.rotation.y = -this.w;
        this.kugel.position.set(...this.fachPos(idx, this.w, 0.84, -0.08));
        this.kugelImFach = { idx };
        return;
      }
      const start = performance.now(), ms = dauerSek * 1000;
      const w0 = this.w, w1 = w0 + Math.PI * 2 * (2.5 + Math.random());
      const b0 = Math.random() * Math.PI * 2; // Kugel-Startwinkel (Weltwinkel)
      this.kugelImFach = null;
      this.anim = { start, ms, w0, w1, b0, idx, klack: 0 };
    }
    bild() {
      const a = this.anim;
      if (a) {
        const t = Math.min(1, (performance.now() - a.start) / a.ms);
        // Rad: langsam auslaufend
        const ew = 1 - Math.pow(1 - t, 2.2);
        this.w = a.w0 + (a.w1 - a.w0) * ew;
        this.dreh.rotation.y = -this.w;
        // Zielwinkel der Kugel = Fach in Weltkoordinaten zum Schluss
        const ziel = a.idx * this.schritt + a.w1;
        // Kugel läuft gegen die Drehung (−), viele Runden, kommt zum Ziel
        const runden = 6;
        const eb = 1 - Math.pow(1 - t, 2.6);
        const winkel = a.b0 + (ziel - a.b0 - Math.PI * 2 * runden) * eb;
        // Radius: am Rand, ab 60 % nach innen fallen, mit zwei kleinen Sprüngen über die Stege
        let r = R_RAND - 0.05, y = -0.04;
        if (t > 0.6) {
          const f = Math.min(1, (t - 0.6) / 0.32);
          r = (R_RAND - 0.05) + (0.84 - (R_RAND - 0.05)) * (1 - Math.pow(1 - f, 2));
          y = -0.04 - 0.05 * f + Math.abs(Math.sin(f * Math.PI * 3)) * 0.06 * (1 - f);
          const k = Math.floor(f * 3);
          if (k > a.klack && f < 1) { a.klack = k; Ton.klick?.(); }
        }
        // zum Schluss genau im Fach (mit dem Rad mitdrehend)
        if (t >= 0.92) {
          const g = (t - 0.92) / 0.08;
          const [fx, fy, fz] = this.fachPos(a.idx, this.w, 0.84, -0.08);
          const p = [Math.sin(winkel) * r, y, -Math.cos(winkel) * r];
          this.kugel.position.set(p[0] + (fx - p[0]) * g, p[1] + (fy - p[1]) * g, p[2] + (fz - p[2]) * g);
        } else this.kugel.position.set(Math.sin(winkel) * r, y, -Math.cos(winkel) * r);
        if (t >= 1) { this.anim = null; this.kugelImFach = { idx: a.idx }; }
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
    async einhaengen(el, opts) {
      if (!THREE) { laden ||= import("/vendor/three.module.min.js").then((m) => { THREE = m; }); await laden; }
      return new Rad(el, opts);
    },
  };
})();
