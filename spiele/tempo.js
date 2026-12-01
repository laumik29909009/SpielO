// =============================================================
//  Tempo des Raums (Host wählt in der Lobby): Faktor für Wartezeiten, die auf Animationen warten
//  gemütlich 1,5 · normal 1,2 (etwas ruhiger als früher) · flott 0,85
// =============================================================
const TEMPO = { gemuetlich: 1.5, normal: 1.2, flott: 0.85, turbo: 0.2 }; // turbo nur über God-Mode
module.exports = { TEMPO, tf: (raum) => TEMPO[raum?.tempo] || TEMPO.normal };
