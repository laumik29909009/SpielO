#!/usr/bin/env python3
"""
Feldzug: eigene Weltkarte aus den Landesgrenzen von Natural Earth (gemeinfrei) bauen.
Eigene Einteilung in 46 Gebiete und 6 Kontinente (kein Nachbau eines geschützten Spielbretts).

Aufruf:  python3 scripts/feldzug-welt.py <quelle.geojson> [--karte welt|europa|deutschland|laendle] [--bild vorschau.png]
Quellen: welt, europa:  Natural Earth ne_50m_admin_0_countries.geojson (gemeinfrei, github.com/nvkelso/natural-earth-vector)
         deutschland:   geoBoundaries DEU ADM2 (Regierungsbezirke), laendle: DEU ADM3 (Kreise) – © GeoBasis-DE / BKG, dl-de/by-2-0
                        (www.geoboundaries.org/api/current/gbOpen/DEU/ADM2/ → simplifiedGeometryGeoJSON)
Ergebnis: daten/feldzug/<karte>.json  (Umrisse in Karten-Einheiten, Nachbarn, Seewege, Mittelpunkte)
"""
import json, math, os, sys
from shapely.geometry import shape, box, mapping, Polygon, MultiPolygon, LineString
from shapely.ops import unary_union, transform, polylabel

if len(sys.argv) < 2:
    sys.exit(__doc__)
QUELLE = sys.argv[1]
BILD = sys.argv[sys.argv.index("--bild") + 1] if "--bild" in sys.argv else None
KARTE = sys.argv[sys.argv.index("--karte") + 1] if "--karte" in sys.argv else "welt"
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "daten", "feldzug", KARTE + ".json")
# Einstellungen je Karte: Eigenschaft mit dem Namen/Code, Abstand für „Nachbarn“ (Grad), kleinste Inselfläche (Grad²)
NAME, SCHLUESSEL, NACHBAR_ABSTAND, MIN_FLAECHE = "Weltkarte", "ADM0_A3", 0.15, 0.35
QUELLE_TEXT = "Landesgrenzen: Natural Earth (gemeinfrei); Einteilung: SpielO"

# ---------- Kontinente: Name, Bonus, Farbe (für Ränder/Legende) ----------
KONTINENTE = {
    "na": ("Nordamerika", 5, "#d9a441"),
    "sa": ("Südamerika", 2, "#c0563f"),
    "eu": ("Europa", 5, "#5b7fc7"),
    "af": ("Afrika", 3, "#b8863b"),
    "as": ("Asien", 7, "#4f9a5a"),
    "oz": ("Ozeanien", 2, "#9a5bb5"),
}
# ---------- Gebiete: id, Name, Kontinent, Teile (Ländercode, optional Ausschnitt lon/lat) ----------
B = lambda x1, y1, x2, y2: (x1, y1, x2, y2)
GEBIETE = [
    # Nordamerika (9)
    ("alaska", "Alaska", "na", [("USA", B(-170, 50, -129, 72))]),
    ("kanadaW", "Kanada-West", "na", [("CAN", B(-142, 40, -110, 72))]),
    ("kanadaM", "Kanada-Mitte", "na", [("CAN", B(-110, 40, -85, 72))]),
    ("kanadaO", "Kanada-Ost", "na", [("CAN", B(-85, 40, -50, 72)), ("SPM", None)]),
    ("groenland", "Grönland", "na", [("GRL", None)]),
    ("usaW", "USA-West", "na", [("USA", B(-126, 24, -100, 50))]),
    ("usaO", "USA-Ost", "na", [("USA", B(-100, 24, -65, 50))]),
    ("mexiko", "Mexiko", "na", [("MEX", None)]),
    ("mittelam", "Mittelamerika", "na", [(c, None) for c in ["GTM", "BLZ", "SLV", "HND", "NIC", "CRI", "PAN", "CUB", "JAM", "HTI", "DOM", "BHS", "PRI"]]),
    # Südamerika (4)
    ("nordsa", "Nördliches Südamerika", "sa", [(c, None) for c in ["COL", "VEN", "GUY", "SUR", "TTO"]] + [("FRA", B(-55, 1, -51, 6))]),
    ("anden", "Andenstaaten", "sa", [(c, None) for c in ["ECU", "PER", "BOL", "CHL"]]),
    ("brasilien", "Brasilien", "sa", [("BRA", None)]),
    ("conosur", "Cono Sur", "sa", [(c, None) for c in ["ARG", "URY", "PRY", "FLK"]]),
    # Europa (9)
    ("island", "Island", "eu", [("ISL", None), ("FRO", None)]),
    ("britannien", "Britische Inseln", "eu", [("GBR", B(-11, 49, 3, 61)), ("IRL", None), ("IMN", None)]),
    ("skandinavien", "Skandinavien", "eu", [("NOR", B(4, 57, 32, 72)), ("SWE", None), ("FIN", None), ("DNK", B(7, 54, 16, 58)), ("ALD", None)]),
    ("iberien", "Iberien", "eu", [("ESP", B(-10, 35, 5, 44.5)), ("PRT", B(-10, 36, -6, 43)), ("AND", None)]),
    ("westeuropa", "Westeuropa", "eu", [("FRA", B(-6, 41, 10, 52)), ("BEL", None), ("NLD", B(3, 50, 8, 54)), ("LUX", None), ("MCO", None)]),
    ("mitteleuropa", "Mitteleuropa", "eu", [(c, None) for c in ["DEU", "POL", "CZE", "AUT", "CHE", "LIE", "SVK", "HUN"]]),
    ("suedeuropa", "Südeuropa", "eu", [(c, None) for c in ["ITA", "SMR", "VAT", "MLT", "SVN", "HRV", "BIH", "SRB", "MNE", "KOS", "ALB", "MKD", "GRC", "BGR"]]),
    ("osteuropa", "Osteuropa", "eu", [(c, None) for c in ["UKR", "BLR", "LTU", "LVA", "EST", "MDA", "ROU"]] + [("RUS", B(19, 54, 23, 56))]),
    ("russlandW", "Westrussland", "eu", [("RUS", B(26, 41, 50, 71))]),
    # Afrika (7)
    ("nordafrika", "Nordafrika", "af", [(c, None) for c in ["MAR", "SAH", "DZA", "TUN", "LBY"]]),
    ("nil", "Ägypten & Sudan", "af", [(c, None) for c in ["EGY", "SDN", "SDS"]]),
    ("westafrika", "Westafrika", "af", [(c, None) for c in ["MRT", "MLI", "NER", "SEN", "GMB", "GNB", "GIN", "SLE", "LBR", "CIV", "BFA", "GHA", "TGO", "BEN", "NGA"]]),
    ("zentralafrika", "Zentralafrika", "af", [(c, None) for c in ["TCD", "CAF", "CMR", "GNQ", "GAB", "COG", "COD"]]),
    ("ostafrika", "Ostafrika", "af", [(c, None) for c in ["ETH", "ERI", "DJI", "SOM", "SOL", "KEN", "UGA", "RWA", "BDI", "TZA"]]),
    ("suedafrika", "Südliches Afrika", "af", [(c, None) for c in ["AGO", "ZMB", "MWI", "MOZ", "ZWE", "BWA", "NAM", "ZAF", "LSO", "SWZ"]]),
    ("madagaskar", "Madagaskar", "af", [("MDG", None), ("COM", None)]),
    # Asien (12)
    ("ural", "Ural", "as", [("RUS", B(50, 41, 70, 78))]),
    ("westsibirien", "Westsibirien", "as", [("RUS", B(70, 45, 95, 78))]),
    ("ostsibirien", "Ostsibirien", "as", [("RUS", B(95, 45, 125, 78))]),
    ("fernost", "Russisch-Fernost", "as", [("RUS", B(125, 40, 180, 78))]),
    ("zentralasien", "Zentralasien", "as", [(c, None) for c in ["KAZ", "UZB", "TKM", "KGZ", "TJK"]]),
    ("persien", "Iran & Afghanistan", "as", [(c, None) for c in ["IRN", "AFG", "PAK"]]),
    ("nahost", "Naher Osten", "as", [(c, None) for c in ["TUR", "SYR", "IRQ", "JOR", "ISR", "PSX", "LBN", "SAU", "YEM", "OMN", "ARE", "QAT", "KWT", "BHR", "CYP", "CYN", "GEO", "ARM", "AZE"]]),
    ("indien", "Indien", "as", [(c, None) for c in ["IND", "NPL", "BTN", "BGD", "LKA", "KAS"]]),
    ("china", "China", "as", [(c, None) for c in ["CHN", "TWN", "HKG", "MAC"]]),
    ("mongolei", "Mongolei", "as", [("MNG", None)]),
    ("japan", "Japan & Korea", "as", [(c, None) for c in ["JPN", "KOR", "PRK"]]),
    ("suedostasien", "Südostasien", "as", [(c, None) for c in ["MMR", "THA", "LAO", "KHM", "VNM"]]),
    # Ozeanien (5)
    ("inselwelt", "Indonesien & Philippinen", "oz", [("IDN", B(94, -11, 135, 6)), ("MYS", None), ("BRN", None), ("SGP", None), ("PHL", None), ("TLS", None)]),
    ("neuguinea", "Neuguinea", "oz", [("PNG", None), ("IDN", B(135, -11, 142, 0)), ("SLB", None)]),
    ("australienW", "Westaustralien", "oz", [("AUS", B(112, -45, 135, -10))]),
    ("australienO", "Ostaustralien", "oz", [("AUS", B(135, -45, 154, -10))]),
    ("neuseeland", "Neuseeland", "oz", [("NZL", B(165, -48, 179, -34))]),
]
# Seewege (gestrichelte Verbindungen über Wasser)
SEEWEGE = [
    ("alaska", "fernost"), ("groenland", "island"), ("groenland", "kanadaO"), ("groenland", "kanadaM"), ("island", "britannien"), ("island", "skandinavien"),
    ("britannien", "westeuropa"), ("britannien", "skandinavien"), ("iberien", "nordafrika"), ("suedeuropa", "nordafrika"), ("suedeuropa", "nil"),
    ("brasilien", "westafrika"), ("madagaskar", "ostafrika"), ("madagaskar", "suedafrika"), ("japan", "fernost"), ("ostafrika", "nahost"),
    ("inselwelt", "suedostasien"), ("inselwelt", "neuguinea"), ("inselwelt", "australienW"), ("neuguinea", "australienO"), ("neuseeland", "australienO"),
    ("mittelam", "usaO"), ("skandinavien", "mitteleuropa"), ("nahost", "suedeuropa"), ("inselwelt", "china"), ("japan", "china"), ("persien", "nahost"),
]

# ---------- Europa (Natural Earth, Ländercodes) ----------
if KARTE == "europa":
    NAME, NACHBAR_ABSTAND, MIN_FLAECHE = "Europa", 0.08, 0.05
    KONTINENTE = {
        "nord": ("Skandinavien", 3, "#6c9bd2"), "brit": ("Britische Inseln", 2, "#8a6fb5"), "west": ("Westeuropa", 3, "#d9a441"),
        "sued": ("Südeuropa", 3, "#c0563f"), "mitte": ("Mitteleuropa", 5, "#4f9a5a"), "ost": ("Osteuropa", 4, "#b8863b"), "balkan": ("Balkan", 4, "#3f9ba0"),
    }
    GEBIETE = [
        ("island", "Island", "nord", [("ISL", None)]),
        ("norwegen", "Norwegen", "nord", [("NOR", B(4, 57, 32, 71.5))]),
        ("schweden", "Schweden", "nord", [("SWE", None)]),
        ("finnland", "Finnland", "nord", [("FIN", None)]),
        ("daenemark", "Dänemark", "nord", [("DNK", B(7, 54, 16, 58))]),
        ("irland", "Irland", "brit", [("IRL", None), ("GBR", B(-8.5, 53.9, -5.3, 55.4))]),
        ("schottland", "Schottland", "brit", [("GBR", B(-9, 55.05, 2, 61))]),
        ("england", "England & Wales", "brit", [("GBR", B(-6, 49, 2, 55.05)), ("IMN", None)]),
        ("frankreichN", "Nordfrankreich", "west", [("FRA", B(-5.5, 46.4, 9, 51.5))]),
        ("frankreichS", "Südfrankreich", "west", [("FRA", B(-2, 41, 10, 46.4)), ("MCO", None), ("AND", None)]),
        ("benelux", "Benelux", "west", [("BEL", None), ("NLD", None), ("LUX", None)]),
        ("schweiz", "Schweiz", "west", [("CHE", None), ("LIE", None)]),
        ("portugal", "Portugal", "sued", [("PRT", B(-10, 36, -6, 42.5))]),
        ("spanien", "Spanien", "sued", [("ESP", B(-10, 35.5, 5, 44.5))]),
        ("italienN", "Norditalien", "sued", [("ITA", B(6, 42.2, 14, 47.5)), ("SMR", None), ("VAT", None)]),
        ("italienS", "Süditalien", "sued", [("ITA", B(8, 36, 19, 42.2)), ("MLT", None)]),
        ("deutschlandN", "Norddeutschland", "mitte", [("DEU", B(5, 50.6, 15.5, 55.5))]),
        ("deutschlandS", "Süddeutschland", "mitte", [("DEU", B(5, 47, 15.5, 50.6))]),
        ("polen", "Polen", "mitte", [("POL", None)]),
        ("tschechien", "Tschechien", "mitte", [("CZE", None)]),
        ("oesterreich", "Österreich", "mitte", [("AUT", None)]),
        ("ungarn", "Ungarn & Slowakei", "mitte", [("HUN", None), ("SVK", None)]),
        ("baltikum", "Baltikum", "ost", [("EST", None), ("LVA", None), ("LTU", None)]),
        ("belarus", "Belarus", "ost", [("BLR", None)]),
        ("ukraineW", "Westukraine", "ost", [("UKR", B(22, 44, 31, 53))]),
        ("ukraineO", "Ostukraine", "ost", [("UKR", B(31, 44, 41, 53))]),
        ("russland", "Westrussland", "ost", [("RUS", B(19, 43, 45, 69))]),
        ("kroatien", "Kroatien & Bosnien", "balkan", [("SVN", None), ("HRV", None), ("BIH", None)]),
        ("serbien", "Serbien & Montenegro", "balkan", [("SRB", None), ("MNE", None), ("KOS", None), ("MKD", None)]),
        ("rumaenien", "Rumänien & Moldau", "balkan", [("ROU", None), ("MDA", None)]),
        ("bulgarien", "Bulgarien", "balkan", [("BGR", None)]),
        ("griechenland", "Griechenland & Albanien", "balkan", [("GRC", B(19, 34.5, 29, 42)), ("ALB", None)]),
        ("tuerkei", "Türkei", "balkan", [("TUR", B(25, 35, 45, 43)), ("CYP", None), ("CYN", None)]),
    ]
    SEEWEGE = [("island", "norwegen"), ("island", "schottland"), ("schottland", "norwegen"), ("irland", "england"), ("england", "frankreichN"),
               ("england", "benelux"), ("daenemark", "norwegen"), ("daenemark", "schweden"), ("schweden", "baltikum"), ("finnland", "baltikum"),
               ("italienS", "griechenland"), ("frankreichS", "italienS"), ("spanien", "italienS"), ("russland", "tuerkei")]

# ---------- Deutschland (Regierungsbezirke; Stadtstaaten mit dem Umland zusammen) ----------
if KARTE == "deutschland":
    NAME, SCHLUESSEL, NACHBAR_ABSTAND, MIN_FLAECHE = "Deutschland", "shapeName", 0.02, 0.004
    QUELLE_TEXT = "Grenzen: © GeoBasis-DE / BKG, dl-de/by-2-0 (über geoBoundaries); Einteilung: SpielO"
    KONTINENTE = {
        "nord": ("Norden", 4, "#6c9bd2"), "west": ("Nordrhein-Westfalen", 3, "#d9a441"), "mitte": ("Mitte", 4, "#8a6fb5"),
        "ost": ("Osten", 4, "#c0563f"), "bw": ("Baden-Württemberg", 2, "#4f9a5a"), "bayern": ("Bayern", 4, "#3f9ba0"),
    }
    n = lambda *namen: [(x, None) for x in namen]
    GEBIETE = [
        ("sh", "Schleswig-Holstein & Hamburg", "nord", n("Schleswig-Holstein", "Hamburg")),
        ("mv", "Mecklenburg-Vorpommern", "nord", n("Mecklenburg-Vorpommern")),
        ("weserems", "Weser-Ems & Bremen", "nord", n("Weser-Ems", "Bremen")),
        ("lueneburg", "Lüneburg", "nord", n("Lüneburg")),
        ("hannover", "Hannover", "nord", n("Hannover")),
        ("braunschweig", "Braunschweig", "nord", n("Braunschweig")),
        ("muenster", "Münster", "west", n("Münster")),
        ("detmold", "Ostwestfalen", "west", n("Detmold")),
        ("arnsberg", "Sauerland & Ruhr-Ost", "west", n("Arnsberg")),
        ("duesseldorf", "Düsseldorf & Niederrhein", "west", n("Düsseldorf")),
        ("koeln", "Köln & Bonn", "west", n("Köln")),
        ("kassel", "Nordhessen", "mitte", n("Kassel")),
        ("giessen", "Mittelhessen", "mitte", n("Gießen")),
        ("darmstadt", "Südhessen & Frankfurt", "mitte", n("Darmstadt")),
        ("koblenz", "Koblenz & Westerwald", "mitte", n("Koblenz")),
        ("trier", "Trier & Eifel", "mitte", n("Trier")),
        ("pfalz", "Rheinhessen-Pfalz", "mitte", n("Rheinhessen-Pfalz")),
        ("saarland", "Saarland", "mitte", n("Saarland")),
        ("brandenburg", "Berlin-Brandenburg", "ost", n("Brandenburg", "Berlin")),
        ("sachsenanhalt", "Sachsen-Anhalt", "ost", n("Sachsen-Anhalt")),
        ("thueringen", "Thüringen", "ost", n("Thüringen")),
        ("leipzig", "Leipzig", "ost", n("Leipzig")),
        ("dresden", "Dresden & Lausitz", "ost", n("Dresden")),
        ("chemnitz", "Chemnitz & Erzgebirge", "ost", n("Chemnitz")),
        ("stuttgart", "Stuttgart & Württemberg", "bw", n("Stuttgart")),
        ("karlsruhe", "Karlsruhe & Nordbaden", "bw", n("Karlsruhe")),
        ("freiburg", "Freiburg & Schwarzwald", "bw", n("Freiburg")),
        ("tuebingen", "Tübingen & Oberschwaben", "bw", n("Tübingen")),
        ("unterfranken", "Unterfranken", "bayern", n("Unterfranken")),
        ("oberfranken", "Oberfranken", "bayern", n("Oberfranken")),
        ("mittelfranken", "Mittelfranken", "bayern", n("Mittelfranken")),
        ("oberpfalz", "Oberpfalz", "bayern", n("Oberpfalz")),
        ("niederbayern", "Niederbayern", "bayern", n("Niederbayern")),
        ("schwaben", "Bayerisch-Schwaben", "bayern", n("Schwaben")),
        ("oberbayern", "Oberbayern", "bayern", n("Oberbayern")),
    ]
    SEEWEGE = []

# ---------- Heimatkarte Baden-Württemberg (Kreise; Stadtkreise mit dem Umland zusammen) ----------
if KARTE == "laendle":
    NAME, SCHLUESSEL, NACHBAR_ABSTAND, MIN_FLAECHE = "Ländle", "shapeName", 0.01, 0.002
    QUELLE_TEXT = "Grenzen: © GeoBasis-DE / BKG, dl-de/by-2-0 (über geoBoundaries); Einteilung: SpielO"
    KONTINENTE = {
        "region": ("Region Stuttgart", 4, "#c0563f"), "franken": ("Heilbronn-Franken", 3, "#d9a441"), "ostwue": ("Ostwürttemberg 🏠", 2, "#e07a3f"),
        "nordbaden": ("Nordbaden", 4, "#6c9bd2"), "suedbaden": ("Südbaden & Schwarzwald", 5, "#4f9a5a"), "alb": ("Alb & Oberschwaben", 4, "#8a6fb5"),
    }
    n = lambda *namen: [(x, None) for x in namen]
    GEBIETE = [
        ("stuttgart", "Stuttgart", "region", n("Stuttgart, Stadtkreis")),
        ("boeblingen", "Böblingen", "region", n("Böblingen")),
        ("esslingen", "Esslingen", "region", n("Esslingen")),
        ("ludwigsburg", "Ludwigsburg", "region", n("Ludwigsburg")),
        ("remsmurr", "Rems-Murr", "region", n("Rems-Murr-Kreis")),
        ("goeppingen", "Göppingen", "region", n("Göppingen")),
        ("heilbronn", "Heilbronn", "franken", n("Heilbronn, Stadtkreis", "Heilbronn, Landkreis")),
        ("hohenlohe", "Hohenlohe", "franken", n("Hohenlohekreis")),
        ("hall", "Schwäbisch Hall", "franken", n("Schwäbisch Hall")),
        ("maintauber", "Main-Tauber", "franken", n("Main-Tauber-Kreis")),
        ("ostalb", "Ostalb · Schechingen", "ostwue", n("Ostalbkreis")),
        ("heidenheim", "Heidenheim", "ostwue", n("Heidenheim")),
        ("kurpfalz", "Mannheim & Heidelberg", "nordbaden", n("Mannheim, Stadtkreis", "Heidelberg, Stadtkreis", "Rhein-Neckar-Kreis")),
        ("odenwald", "Neckar-Odenwald", "nordbaden", n("Neckar-Odenwald-Kreis")),
        ("karlsruhe", "Karlsruhe", "nordbaden", n("Karlsruhe, Stadtkreis", "Karlsruhe, Landkreis")),
        ("rastatt", "Rastatt & Baden-Baden", "nordbaden", n("Rastatt", "Baden-Baden, Stadtkreis")),
        ("pforzheim", "Pforzheim & Enzkreis", "nordbaden", n("Pforzheim, Stadtkreis", "Enzkreis")),
        ("calw", "Calw", "nordbaden", n("Calw")),
        ("freudenstadt", "Freudenstadt", "nordbaden", n("Freudenstadt")),
        ("ortenau", "Ortenau", "suedbaden", n("Ortenaukreis")),
        ("emmendingen", "Emmendingen", "suedbaden", n("Emmendingen")),
        ("freiburg", "Freiburg & Breisgau", "suedbaden", n("Freiburg im Breisgau, Stadtkreis", "Breisgau-Hochschwarzwald")),
        ("loerrach", "Lörrach", "suedbaden", n("Lörrach")),
        ("waldshut", "Waldshut", "suedbaden", n("Waldshut")),
        ("schwarzwaldbaar", "Schwarzwald-Baar", "suedbaden", n("Schwarzwald-Baar-Kreis")),
        ("rottweil", "Rottweil", "suedbaden", n("Rottweil")),
        ("tuttlingen", "Tuttlingen", "suedbaden", n("Tuttlingen")),
        ("konstanz", "Konstanz", "suedbaden", n("Konstanz")),
        ("tuebingen", "Tübingen", "alb", n("Tübingen, Landkreis")),
        ("reutlingen", "Reutlingen", "alb", n("Reutlingen")),
        ("zollernalb", "Zollernalb", "alb", n("Zollernalbkreis")),
        ("ulm", "Ulm & Alb-Donau", "alb", n("Ulm, Stadtkreis", "Alb-Donau-Kreis")),
        ("sigmaringen", "Sigmaringen", "alb", n("Sigmaringen")),
        ("biberach", "Biberach", "alb", n("Biberach")),
        ("ravensburg", "Ravensburg", "alb", n("Ravensburg")),
        ("bodensee", "Bodensee", "alb", n("Bodenseekreis")),
    ]
    SEEWEGE = [("konstanz", "bodensee")]  # Fähre über den Bodensee

# ---------- Länder/Bezirke einlesen (gleicher Name mehrfach = Teile zusammenlegen) ----------
laender = {}
for f in json.load(open(QUELLE))["features"]:
    code = f["properties"][SCHLUESSEL]
    g = shape(f["geometry"]).buffer(0)
    laender[code] = unary_union([laender[code], g]) if code in laender else g

def teil(code, ausschnitt):
    g = laender.get(code)
    if g is None:
        print("  ⚠ fehlt:", code); return None
    return g.intersection(box(*ausschnitt)) if ausschnitt else g

# ---------- Projektion (Miller) und Karten-Einheiten ----------
def miller(lon, lat):
    lat = max(-80, min(84, lat))
    return lon, math.degrees(1.25 * math.log(math.tan(math.pi / 4 + 0.4 * math.radians(lat))))

roh = {}
for gid, name, kont, teile in GEBIETE:
    g = unary_union([t for t in (teil(c, a) for c, a in teile) if t is not None and not t.is_empty]).buffer(0)
    # kleine Inselchen weglassen (bleibt das größte Stück)
    polys = list(g.geoms) if isinstance(g, MultiPolygon) else [g]
    groesste = max(p.area for p in polys)
    polys = [p for p in polys if p.area >= min(groesste, max(MIN_FLAECHE, groesste * 0.02))]
    roh[gid] = MultiPolygon(polys) if len(polys) > 1 else polys[0]

# Nachbarn über gemeinsame Grenzen (in Längen/Breiten, vor dem Vereinfachen)
nachbarn = {gid: set() for gid in roh}
ids = list(roh)
for i, a in enumerate(ids):
    for b in ids[i + 1:]:
        if roh[a].distance(roh[b]) < NACHBAR_ABSTAND:
            nachbarn[a].add(b); nachbarn[b].add(a)
for a, b in SEEWEGE:
    assert a in roh and b in roh, (a, b)
    nachbarn[a].add(b); nachbarn[b].add(a)

proj = {gid: transform(lambda x, y, z=None: miller(x, y), g) for gid, g in roh.items()}
alle = unary_union(list(proj.values()))
minx, miny, maxx, maxy = alle.bounds
BREITE = 100.0
s = BREITE / (maxx - minx)
HOEHE = (maxy - miny) * s
def einheiten(x, y, z=None):
    return (x - minx) * s, (maxy - y) * s  # y nach unten wie im SVG

ergebnis_gebiete = []
ecken_gesamt = 0
for gid, name, kont, _ in GEBIETE:
    g = transform(einheiten, proj[gid]).simplify(0.12, preserve_topology=True)
    polys = list(g.geoms) if isinstance(g, MultiPolygon) else [g]
    ringe = []
    for p in polys:
        r = [[round(x, 2), round(y, 2)] for x, y in list(p.exterior.coords)[:-1]]
        if len(r) >= 3:
            ringe.append(r); ecken_gesamt += len(r)
    groesster = max(polys, key=lambda p: p.area)
    m = polylabel(groesster, tolerance=0.05)
    ergebnis_gebiete.append({"id": gid, "name": name, "kontinent": kont, "mitte": [round(m.x, 2), round(m.y, 2)],
                             "nachbarn": sorted(nachbarn[gid]), "umriss": ringe})

# Erreichbarkeit prüfen
start = ergebnis_gebiete[0]["id"]; gesehen = {start}; offen = [start]
while offen:
    x = offen.pop()
    for n in nachbarn[x]:
        if n not in gesehen: gesehen.add(n); offen.append(n)
assert len(gesehen) == len(GEBIETE), f"nicht alles erreichbar: {set(roh) - gesehen}"

seewege = [[a, b] for a, b in SEEWEGE]
daten = {"id": KARTE, "name": NAME, "breite": round(BREITE, 2), "hoehe": round(HOEHE, 2),
         "kontinente": {k: {"name": n, "bonus": b, "farbe": f} for k, (n, b, f) in KONTINENTE.items()},
         "gebiete": ergebnis_gebiete, "seewege": seewege,
         "quelle": QUELLE_TEXT}
json.dump(daten, open(ZIEL, "w"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(ergebnis_gebiete)} Gebiete, {ecken_gesamt} Ecken, {os.path.getsize(ZIEL) // 1024} KB → {ZIEL}")
for g in ergebnis_gebiete:
    print(f"  {g['name']:26} {KONTINENTE[g['kontinent']][0]:12} Nachbarn: {len(g['nachbarn'])}  ({', '.join(g['nachbarn'])})")

if BILD:
    from PIL import Image, ImageDraw
    f = 14
    im = Image.new("RGB", (int(BREITE * f), int(HOEHE * f)), "#1b4a66")
    d = ImageDraw.Draw(im)
    for g in ergebnis_gebiete:
        for r in g["umriss"]:
            d.polygon([(x * f, y * f) for x, y in r], fill=KONTINENTE[g["kontinent"]][2], outline="#111")
    for a, b in SEEWEGE:
        ma = next(x["mitte"] for x in ergebnis_gebiete if x["id"] == a); mb = next(x["mitte"] for x in ergebnis_gebiete if x["id"] == b)
        if abs(ma[0] - mb[0]) < 60: d.line([(ma[0] * f, ma[1] * f), (mb[0] * f, mb[1] * f)], fill="#ffffff", width=1)
    for g in ergebnis_gebiete:
        x, y = g["mitte"]; d.ellipse([x * f - 6, y * f - 6, x * f + 6, y * f + 6], fill="#fff"); d.text((x * f + 8, y * f - 6), g["name"], fill="#fff")
    im.save(BILD)
    print("Vorschau:", BILD)
