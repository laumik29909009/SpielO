#!/usr/bin/env python3
"""
Feldzug 3D: ausgewählte Modelle aus dem KayKit „Medieval Hexagon Pack“ (CC0, Kay Lousberg) in ein
kompaktes eigenes Format umwandeln: public/feldzug3d/modelle.bin + modelle.json

- Farben werden aus der Textur pro Ecke „eingebacken“ (Low-Poly mit Farbflächen → keine Textur nötig)
- Teile in Teamfarbe werden erkannt (Vergleich roter mit blauer Variante) und markiert,
  damit der Browser sie in jeder Spielerfarbe einfärben kann (6 statt 4 Farben)
- Positionen als Int16, Normalen als Int8 → klein genug fürs Handy

Aufruf: python3 scripts/feldzug-modelle.py <Pfad zum KayKit-Ordner>
Quelle: https://github.com/KayKit-Game-Assets/KayKit-Medieval-Hexagon-Pack-1.0
"""
import base64, json, math, struct, sys, os
from PIL import Image

if len(sys.argv) < 2:
    sys.exit(__doc__)
WURZEL = os.path.join(sys.argv[1], "addons/kaykit_medieval_hexagon_pack/Assets/gltf")
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "feldzug3d")

# name → (Datei, Datei der blauen Variante für die Teamfarbe oder None)
MODELLE = {
    "haus": ("buildings/red/building_home_A_red", "buildings/blue/building_home_A_blue"),
    "turm": ("buildings/red/building_tower_A_red", "buildings/blue/building_tower_A_blue"),
    "burg": ("buildings/red/building_castle_red", "buildings/blue/building_castle_blue"),
    "fahne": ("decoration/props/flag_red", "decoration/props/flag_blue"),
    "baumA": ("decoration/nature/trees_A_medium", None),
    "baumB": ("decoration/nature/trees_B_small", None),
    "berg": ("decoration/nature/mountain_A_grass", None),
    "huegel": ("decoration/nature/hills_A_trees", None),
}

TYP = {5120: "b", 5121: "B", 5122: "h", 5123: "H", 5125: "I", 5126: "f"}
ANZ = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}


def lese(pfad):
    g = json.load(open(os.path.join(WURZEL, pfad + ".gltf")))
    puffer = [open(os.path.join(WURZEL, os.path.dirname(pfad), b["uri"]), "rb").read() for b in g["buffers"]]
    bild = Image.open(os.path.join(WURZEL, os.path.dirname(pfad), g["images"][0]["uri"])).convert("RGB")

    def accessor(i):
        a = g["accessors"][i]
        bv = g["bufferViews"][a["bufferView"]]
        n, k = a["count"], ANZ[a["type"]]
        fmt = TYP[a["componentType"]]
        groesse = struct.calcsize(fmt)
        schritt = bv.get("byteStride", groesse * k)
        start = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        daten = puffer[bv["buffer"]]
        return [struct.unpack_from("<" + fmt * k, daten, start + j * schritt) for j in range(n)]

    def matrix(knoten):
        if "matrix" in knoten:
            m = knoten["matrix"]
            return [[m[c * 4 + r] for c in range(4)] for r in range(4)]
        t = knoten.get("translation", [0, 0, 0])
        x, y, z, w = knoten.get("rotation", [0, 0, 0, 1])
        s = knoten.get("scale", [1, 1, 1])
        r = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
             [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
             [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
        return [[r[i][0] * s[0], r[i][1] * s[1], r[i][2] * s[2], t[i]] for i in range(3)] + [[0, 0, 0, 1]]

    def mal(a, b):
        return [[sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]

    pos, nor, farbe, idx = [], [], [], []

    def knoten(i, eltern):
        kn = g["nodes"][i]
        m = mal(eltern, matrix(kn))
        if "mesh" in kn:
            for prim in g["meshes"][kn["mesh"]]["primitives"]:
                at = prim["attributes"]
                p, n, uv = accessor(at["POSITION"]), accessor(at["NORMAL"]), accessor(at["TEXCOORD_0"])
                basis = len(pos)
                for (x, y, z), (nx, ny, nz), (u, v) in zip(p, n, uv):
                    pos.append([m[r][0] * x + m[r][1] * y + m[r][2] * z + m[r][3] for r in range(3)])
                    q = [m[r][0] * nx + m[r][1] * ny + m[r][2] * nz for r in range(3)]
                    l = math.sqrt(sum(c * c for c in q)) or 1
                    nor.append([c / l for c in q])
                    px = min(bild.width - 1, max(0, int((u % 1) * bild.width)))
                    py = min(bild.height - 1, max(0, int((v % 1) * bild.height)))
                    farbe.append(bild.getpixel((px, py)))
                idx.extend(basis + j[0] for j in accessor(prim["indices"]))
        for c in kn.get("children", []):
            knoten(c, m)

    eins = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]
    for i in g["scenes"][g.get("scene", 0)]["nodes"]:
        knoten(i, eins)
    return pos, nor, farbe, idx


bin_daten = bytearray()
manifest = {"quelle": "KayKit Medieval Hexagon Pack 1.0 – Kay Lousberg (CC0)", "modelle": {}}
for name, (datei, blau) in MODELLE.items():
    pos, nor, farbe, idx = lese(datei)
    team = [0] * len(pos)
    if blau:
        _, _, farbe_b, _ = lese(blau)
        if len(farbe_b) == len(farbe):
            team = [1 if sum(abs(a - b) for a, b in zip(f1, f2)) > 40 else 0 for f1, f2 in zip(farbe, farbe_b)]
    mn = [min(p[i] for p in pos) for i in range(3)]
    mx = [max(p[i] for p in pos) for i in range(3)]
    skala = max(mx[i] - mn[i] for i in range(3)) / 2 / 32000 or 1
    mitte = [(mn[i] + mx[i]) / 2 for i in range(3)]

    def ausrichten():
        while len(bin_daten) % 4:
            bin_daten.append(0)

    eintrag = {"ecken": len(pos), "dreiecke": len(idx) // 3, "mitte": mitte, "skala": skala, "min": mn, "max": mx}
    ausrichten(); eintrag["pos"] = len(bin_daten)
    for p in pos:
        bin_daten += struct.pack("<hhh", *[round((p[i] - mitte[i]) / skala) for i in range(3)])
    ausrichten(); eintrag["nor"] = len(bin_daten)
    for n in nor:
        bin_daten += struct.pack("<bbb", *[max(-127, min(127, round(c * 127))) for c in n])
    ausrichten(); eintrag["farbe"] = len(bin_daten)
    for f in farbe:
        bin_daten += bytes(f)
    ausrichten(); eintrag["team"] = len(bin_daten)
    bin_daten += bytes(team)
    ausrichten(); eintrag["idx"] = len(bin_daten)
    groß = len(pos) > 65535
    eintrag["idx32"] = groß
    for i in idx:
        bin_daten += struct.pack("<I" if groß else "<H", i)
    manifest["modelle"][name] = eintrag
    print(f"{name:7} {len(pos):6} Ecken {len(idx)//3:6} Dreiecke  Teamfarbe: {sum(team)} Ecken")

os.makedirs(ZIEL, exist_ok=True)
open(os.path.join(ZIEL, "modelle.bin"), "wb").write(bin_daten)
json.dump(manifest, open(os.path.join(ZIEL, "modelle.json"), "w"), indent=1)
print(f"→ public/feldzug3d/modelle.bin ({len(bin_daten) // 1024} KB)")
