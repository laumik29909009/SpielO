#!/usr/bin/env python3
"""
Geräusche (Karten, Chips, Würfel) als ein kleines MP3-Sprite für public/ton.js bauen.
Quelle: Kenney „Casino Audio“ (CC0, https://kenney.nl/assets/casino-audio, auch auf opengameart.org)
Aufruf:  python3 scripts/geraeusche.py <entpackter Kenney-Ordner mit Audio/>   (braucht ffmpeg)
Ergebnis: public/ton/geraeusche.mp3 + public/ton/geraeusche.json  ({ name: [[start, dauer], …] } in Sekunden)
"""
import json, os, subprocess, sys
if len(sys.argv) < 2: sys.exit(__doc__)
QUELLE = os.path.join(sys.argv[1], "Audio")
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "ton")
GRUPPEN = {
    "karte": ["card-place-1", "card-place-2", "card-place-3", "card-place-4"],
    "austeilen": ["card-slide-1", "card-slide-2", "card-slide-3", "card-slide-4"],
    "mischen": ["card-shuffle"],
    "chip": ["chip-lay-1", "chip-lay-2", "chip-lay-3"],
    "chips": ["chips-stack-1", "chips-stack-2", "chips-stack-3", "chips-stack-4"],
    "gewinn": ["chips-handle-1", "chips-handle-2", "chips-handle-3"],
    "wuerfel": ["dice-throw-1", "dice-throw-2", "dice-throw-3"],
    "schuetteln": ["dice-shake-1", "dice-shake-2", "dice-shake-3"],
    "einWuerfel": ["die-throw-1", "die-throw-2", "die-throw-3"],
}
PAUSE = 0.15
os.makedirs(ZIEL, exist_ok=True)
dauer = lambda f: float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())
teile, karte, t = [], {}, 0.0
for name, dateien in GRUPPEN.items():
    for d in dateien:
        f = os.path.join(QUELLE, d + ".ogg"); l = dauer(f)
        karte.setdefault(name, []).append([round(t, 3), round(l, 3)])
        teile.append(f); t += l + PAUSE
# alles hintereinander, mit kurzer Stille dazwischen
filt = "".join(f"[{i}:a]aresample=44100,aformat=channel_layouts=mono,apad=pad_dur={PAUSE}[a{i}];" for i in range(len(teile)))
filt += "".join(f"[a{i}]" for i in range(len(teile))) + f"concat=n={len(teile)}:v=0:a=1[aus]"
cmd = ["ffmpeg", "-y", "-v", "error"] + sum((["-i", f] for f in teile), []) + ["-filter_complex", filt, "-map", "[aus]", "-b:a", "80k", os.path.join(ZIEL, "geraeusche.mp3")]
subprocess.check_call(cmd)
json.dump(karte, open(os.path.join(ZIEL, "geraeusche.json"), "w"), separators=(",", ":"))
print(f"{len(teile)} Geräusche, {t:.1f} s, {os.path.getsize(os.path.join(ZIEL, 'geraeusche.mp3')) // 1024} KB → {ZIEL}")
