// Test: Health-Auto-Export-Paket → FitForge-Einträge.  node scripts/test-health-hae.mjs
import { _test } from "../api/health.js";
const { fromHAE, parseHaeSleep, parseSleep, splitNights, parseWorkout, parseDate } = _test;
let ok = 0, bad = 0;
const eq = (name, a, b) => { const p = JSON.stringify(a) === JSON.stringify(b); p ? ok++ : bad++; console.log(p ? "OK  " : "FAIL", name, p ? "" : `→ ${JSON.stringify(a)} statt ${JSON.stringify(b)}`); };
const body = { data: {
  metrics: [
    { name: "step_count", units: "count", data: [{ date: "2026-12-02 00:00:00 +0100", qty: 8412 }, { date: "2026-12-03 00:00:00 +0100", qty: 2100 }] },
    { name: "walking_running_distance", units: "m", data: [{ date: "2026-12-02 00:00:00 +0100", qty: 6234 }] },
    { name: "active_energy", units: "kJ", data: [{ date: "2026-12-02 00:00:00 +0100", qty: 2092 }] },
    { name: "heart_rate", units: "count/min", data: [{ date: "2026-12-02 00:00:00 +0100", Min: 48, Avg: 71.4, Max: 160 }] },
    { name: "resting_heart_rate", units: "count/min", data: [{ date: "2026-12-02 00:00:00 +0100", qty: 54 }] },
    { name: "weight_body_mass", units: "kg", data: [{ date: "2026-12-02 06:58:00 +0100", qty: 121.6 }, { date: "2026-12-02 07:10:00 +0100", qty: 121.1 }] },
    { name: "body_fat_percentage", units: "%", data: [{ date: "2026-12-02 07:10:00 +0100", qty: 28.4 }] },
    { name: "sleep_analysis", units: "hr", data: [{ date: "2026-12-02 00:00:00 +0100", totalSleep: 7.25, deep: 1, rem: 1.5, core: 4.75, awake: 0.3, sleepStart: "2026-12-01 23:05:00 +0100", sleepEnd: "2026-12-02 06:40:00 +0100" }] },
    { name: "unbekannt_xyz", units: "x", data: [{ date: "2026-12-02 00:00:00 +0100", qty: 1 }] },
  ],
  workouts: [{ name: "Outdoor Run", start: "2026-12-02 17:30:00 +0100", end: "2026-12-02 18:05:00 +0100", duration: 2100,
    distance: { qty: 5.42, units: "km" }, activeEnergyBurned: { qty: 1700, units: "kJ" }, heartRate: { avg: { qty: 152.3 }, max: { qty: 178 } } }],
} };
const errors = [];
const items = fromHAE(body, errors);
eq("Datum mit +0100", parseDate("2026-12-02 07:10:00 +0100").toISOString(), "2026-12-02T06:10:00.000Z");
const ser = (m) => items.find(i => i.type === "series" && i.metric === m);
eq("Schritte", ser("steps").samples.map(s => s.value), [8412, 2100]);
eq("Distanz m→km", ser("distanceKm").samples[0].value, 6.234);
eq("kJ→kcal", Math.round(ser("kcal").samples[0].value), 500);
eq("Puls Ø/Min/Max", [ser("hrAvg"), ser("hrMin"), ser("hrMax")].map(s => s.samples[0].value), [71.4, 48, 160]);
const b = items.find(i => i.type === "body");
eq("Waage: letzter Wert + Fett", [b.weight, b.bodyFat, b.date], [121.1, 28.4, "2026-12-02 07:10:00 +0100"]);
const s = parseHaeSleep(items.find(i => i.type === "haeSleep"));
eq("Schlaf", [s.date, s.asleepMin, s.deepMin, s.bedtime, s.wakeTime], ["2026-12-02", 435, 60, "23:05", "06:40"]);
const w = parseWorkout(items.find(i => i.type === "workout"));
eq("Training", [w.name, w.date, w.startTime, w.duration, w.km, w.kcal, w.hrAvg, w.hrMax], ["Outdoor Run", "2026-12-02", "17:30", 35, 5.42, 406, 152, 178]);
eq("Unbekanntes ignoriert, keine Fehler", errors, []);
// Einzelne Schlafphasen über 2 Nächte
const raw = [
  { value: "Core", start: "2026-12-01 23:00:00 +0100", end: "2026-12-02 03:00:00 +0100" },
  { value: "Deep", start: "2026-12-02 03:00:00 +0100", end: "2026-12-02 04:00:00 +0100" },
  { value: "Core", start: "2026-12-02 23:30:00 +0100", end: "2026-12-03 06:30:00 +0100" },
];
const nights = splitNights(raw).map(n => parseSleep({ samples: n }));
eq("Zwei Nächte getrennt", nights.map(n => [n.date, n.asleepMin]), [["2026-12-02", 300], ["2026-12-03", 420]]);
console.log(`\n${ok} OK, ${bad} Fehler`); process.exit(bad ? 1 : 0);
