#!/usr/bin/env python3
"""Echte Materialien und Studio-Licht für die 3D-Szenen (alles CC0).

Quellen:  ambientCG (https://ambientcg.com, Texturen 1K-JPG)  ·  Poly Haven (https://polyhaven.com, HDRI 1k .hdr)
Aufruf:   python3 scripts/material-import.py <ordner-mit-entpackten-ambientcg-zips> <studio.hdr>
Ergebnis: public/material/<name>_{farbe,normal}_{512,1024}.jpg  +  public/material/studio.bin (256×128 RGBA Half-Float)
Braucht:  Pillow, numpy, ffmpeg
"""
import pathlib, subprocess, sys
import numpy as np
from PIL import Image

QUELLEN = {"filz": "Fabric034", "holz": "Wood066", "leder": "Leather025"}  # Name im Spiel → ambientCG-ID
ZIEL = pathlib.Path(__file__).resolve().parent.parent / "public" / "material"


def main(ordner, hdr):
    ZIEL.mkdir(parents=True, exist_ok=True)
    ordner = pathlib.Path(ordner)
    for name, aid in QUELLEN.items():
        for art, datei in (("farbe", "Color"), ("normal", "NormalGL")):
            bild = Image.open(next(ordner.glob(f"**/{aid}_1K-JPG_{datei}.jpg"))).convert("RGB")
            for px in (512, 1024):
                bild.resize((px, px), Image.LANCZOS).save(ZIEL / f"{name}_{art}_{px}.jpg", quality=82, optimize=True)
    # HDRI → 256×128 Fließkomma (Half) – klein genug fürs Handy, reicht für weiche Spiegelungen
    roh = subprocess.run(["ffmpeg", "-v", "error", "-i", hdr, "-vf", "scale=256:128:flags=area", "-f", "rawvideo", "-pix_fmt", "gbrpf32le", "-"], check=True, capture_output=True).stdout
    g, b, r = np.frombuffer(roh, dtype="<f4").reshape(3, 128, 256)
    rgba = np.stack([r, g, b, np.ones_like(r)], axis=-1)[::-1]  # three.js erwartet die unterste Zeile zuerst
    rgba.astype("<f2").tofile(ZIEL / "studio.bin")
    assert (ZIEL / "studio.bin").stat().st_size == 256 * 128 * 4 * 2
    for f in sorted(ZIEL.iterdir()): print(f"{f.name:28} {f.stat().st_size // 1024:5} KB")


if __name__ == "__main__":
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
