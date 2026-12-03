import fs from "node:fs";
const src = fs.readFileSync(process.argv[2], "utf8");
const store = {};
const ls = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
const docs = {};
const FieldValue = { arrayUnion: (...items) => ({ __union: items }) };
const db = { collection: () => ({ doc: (id) => ({
  set: async (upd) => { const d = docs[id] || (docs[id] = {}); for (const [k, v] of Object.entries(upd)) { if (v && v.__union) { d[k] = d[k] || []; v.__union.forEach(it => { if (!d[k].some(x => JSON.stringify(x) === JSON.stringify(it))) d[k].push(it); }); } else d[k] = v; } },
  get: async () => ({ exists: !!docs[id], data: () => docs[id] }),
}) }) };
const stableStr = v => JSON.stringify(v);
const window = { firebaseDb: db, firebase: { firestore: { FieldValue } } };
const fn = new Function("window", "localStorage", "stableStr", "dbg", src + "\nreturn { ffJournalWrite, ffJournalRestore, ffKeepFilledFields };");
const { ffJournalWrite, ffJournalRestore, ffKeepFilledFields } = fn(window, ls, stableStr, null);
const full = { workouts: [{ id: 1, date: "2026-04-02", name: "Push" }, { id: 2, date: "2026-05-10", name: "Pull" }, { id: 3, date: "2026-06-01", name: "Beine" }],
  weightHistory: [{ date: "2026-04-01", value: 120 }, { date: "2026-05-01", value: 118 }], measurements: [{ date: "2026-04-01", waist: 110 }], deletedWorkoutIds: [] };
ffJournalWrite("U", full);
await new Promise(r => setTimeout(r, 10));
const ok = (c, m) => { console.log((c ? "OK   " : "FAIL ") + m); if (!c) process.exitCode = 1; };
ok(Object.keys(docs).sort().join() === "U_journal_2026-04,U_journal_2026-05,U_journal_2026-06", "Monats-Dokumente angelegt");
// Gerät mit altem Stand: nur Training 1, Gewicht weg, Training 3 absichtlich gelöscht
let miss = await ffJournalRestore("U", { workouts: [full.workouts[0]], weightHistory: [], measurements: [], deletedWorkoutIds: [3], deletedWeightDates: ["2026-05-01"] });
ok(miss.workouts.map(w => w.id).join() === "2", "fehlendes Training 2 kommt zurück, gelöschtes 3 nicht");
ok(miss.weights.map(h => h.date).join() === "2026-04-01", "Gewicht zurück, gelöschtes Gewicht nicht");
ok(miss.measurements.length === 1, "Messungen zurück, wenn alle fehlen");
// Bearbeitete Version gewinnt
ffJournalWrite("U", { workouts: [{ id: 2, date: "2026-05-10", name: "Pull (bearbeitet)" }] });
await new Promise(r => setTimeout(r, 10));
miss = await ffJournalRestore("U", { workouts: [], deletedWorkoutIds: [] });
ok(miss.workouts.find(w => w.id === 2).name === "Pull (bearbeitet)", "neueste Version eines Trainings wird genommen");
ok((await ffJournalRestore("U", full)).workouts.length === 0, "nichts zurück, wenn alles da ist");
// Wiederholtes Speichern schickt nichts doppelt
const before = JSON.stringify(docs); ffJournalWrite("U", full); await new Promise(r => setTimeout(r, 10));
ok(JSON.stringify(docs) === before, "keine doppelten Einträge");
// Profil-Schutz
const u = ffKeepFilledFields({ name: "Mirco", weight: "121", goal: "" }, { name: "", weight: "120", goal: "Abnehmen" });
ok(u.name === "Mirco" && u.weight === "120" && u.goal === "Abnehmen", "leere Felder überschreiben keine gefüllten, neue Werte gewinnen");
