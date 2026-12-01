// =============================================================
//  Echte Materialien + Studio-Licht für alle 3D-Szenen (CC0: ambientCG-Texturen, Poly-Haven-HDRI)
//  Dateien: public/material/ (erzeugt mit scripts/material-import.py). Geladen wird erst, wenn eine Szene sie braucht;
//  Handy/Hoch: 512er-Texturen, „Sehr hoch“: 1024er. Ohne Netz/Fehler bleibt einfach die bisherige Farbe.
// =============================================================
(() => {
  const cache = new Map();
  const groesse = () => (GN.figurQualitaet?.() >= 3 ? 1024 : 512);

  // Textur-Paar (Farbe + Normal) für „filz“, „holz“, „leder“ auf ein Material legen
  function auflegen(THREE, material, name, { wiederholen = [4, 4], nurNormal = false, normal = 0.8 } = {}) {
    const px = groesse(), lade = (art) => {
      // eigene Textur je Fläche (eigene Wiederholung); die Datei kommt beim zweiten Mal aus dem Browser-Cache
      const t = new THREE.TextureLoader().load(`/material/${name}_${art}_${px}.jpg`, () => { material.needsUpdate = true; });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(...wiederholen);
      if (art === "farbe") t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    if (!nurNormal) material.map = lade("farbe");
    material.normalMap = lade("normal"); material.normalScale = new THREE.Vector2(normal, normal);
    material.needsUpdate = true;
    return material;
  }

  // Studio-HDRI (256×128 Half-Float) als Umgebung für Spiegelungen und weiches Licht
  const studioRoh = () => (cache.get("studio") || cache.set("studio", fetch("/material/studio.bin").then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null)).get("studio"));
  const umgebungen = new WeakMap();
  async function studio(THREE, renderer) {
    if (umgebungen.has(renderer)) return umgebungen.get(renderer);
    const buf = await studioRoh();
    if (!buf) return null;
    const tex = new THREE.DataTexture(new Uint16Array(buf), 256, 128, THREE.RGBAFormat, THREE.HalfFloatType);
    tex.mapping = THREE.EquirectangularReflectionMapping; tex.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(tex).texture;
    pm.dispose(); tex.dispose();
    umgebungen.set(renderer, env);
    return env;
  }
  // Szene bekommt das Studio-Licht, sobald es geladen ist (Stärke dezent, die Szenen haben eigene Lampen)
  function studioLicht(THREE, renderer, szene, staerke = 0.6) {
    studio(THREE, renderer).then((env) => { if (env) { szene.environment = env; szene.environmentIntensity = staerke; } }).catch(() => {});
  }

  GN.material3d = { auflegen, studio, studioLicht };
})();
