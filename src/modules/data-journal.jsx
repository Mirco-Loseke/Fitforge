// ─── Unverlierbares Trainings-Protokoll (Journal) ───────────────────────────
// Problem früher: Alle Trainings stehen als EINE Liste in fitforge/<uid>_data. Jedes Gerät schreibt die
// Liste komplett neu → ein Gerät mit altem/leerem Stand konnte Wochen an Trainings überschreiben.
// Lösung: Jedes Training, jeder Gewichtseintrag und jede Messung wird ZUSÄTZLICH in ein Monats-Protokoll
// fitforge/<uid>_journal_<JJJJ-MM> geschrieben – ausschließlich per arrayUnion (nur hinzufügen, nie
// ersetzen, nie löschen; Firestore-Regeln verbieten Schrumpfen und Löschen). Beim Start vergleicht
// ffJournalRestore das Protokoll mit den Daten und holt alles zurück, was fehlt und NICHT absichtlich
// gelöscht wurde (Tombstones deletedWorkoutIds / deletedWeightDates).

const FF_JOURNAL_START = "2025-01"; // ältester Monat, der beim Wiederherstellen gelesen wird

const ffJournalMonth = (d) => (/^\d{4}-\d{2}/.test(String(d || "")) ? String(d).slice(0, 7) : new Date().toISOString().slice(0, 7));

// Kurzer Hash, damit dasselbe Element nicht bei jedem Speichern erneut hochgeschickt wird
const ffJournalHash = (str) => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + str.length.toString(36); };

const ffJournalWrite = (uid, val) => {
  try {
    if (!window.firebaseDb || !uid || !val || !window.firebase?.firestore?.FieldValue) return;
    const seenKey = `ff_${uid}_journal_seen`;
    let seen;
    try { seen = new Set(JSON.parse(localStorage.getItem(seenKey) || "[]")); } catch (e) { seen = new Set(); }
    const byMonth = {}, hashes = {};
    let added = 0;
    const add = (month, field, item) => {
      const h = field[0] + ffJournalHash(stableStr(item));
      if (seen.has(h) || (hashes[month] || []).includes(h)) return;
      added++;
      (hashes[month] = hashes[month] || []).push(h);
      ((byMonth[month] = byMonth[month] || {})[field] = byMonth[month][field] || []).push(item);
    };
    (val.workouts || []).forEach(w => { if (w && w.id != null) add(ffJournalMonth(w.date), "workouts", w); });
    (val.weightHistory || []).forEach(h => { if (h && h.date) add(ffJournalMonth(h.date), "weights", h); });
    (val.measurements || []).forEach(m => { if (m) add(ffJournalMonth(m.date), "measurements", m); });
    if (!added) return;
    const FV = window.firebase.firestore.FieldValue;
    Object.entries(byMonth).forEach(([month, fields]) => {
      const upd = { updatedAt: Date.now() };
      Object.entries(fields).forEach(([f, arr]) => { upd[f] = FV.arrayUnion(...arr); });
      // Erst als "gesichert" merken, wenn der SERVER den Schreibvorgang bestätigt hat – sonst beim nächsten Speichern erneut senden
      window.firebaseDb.collection("fitforge").doc(`${uid}_journal_${month}`).set(upd, { merge: true })
        .then(() => {
          let cur; try { cur = new Set(JSON.parse(localStorage.getItem(seenKey) || "[]")); } catch (e) { cur = new Set(); }
          hashes[month].forEach(h => cur.add(h));
          try { localStorage.setItem(seenKey, JSON.stringify([...cur].slice(-5000))); } catch (e) { /* Speicher voll – dann eben nochmal senden */ }
        })
        .catch(e => console.warn("Journal-Sicherung fehlgeschlagen:", e.message));
    });
    if (window.dbg) dbg(`🛡️ Journal: ${added} Einträge gesichert`, "#0f0");
  } catch (e) { console.warn("Journal:", e); }
};

// Liest alle Monats-Protokolle vom SERVER und liefert, was in `current` fehlt.
// Ergebnis: { workouts:[...], weights:[...], measurements:[...] } – leer, wenn alles da ist.
const ffJournalRestore = async (uid, current) => {
  const out = { workouts: [], weights: [], measurements: [] };
  if (!window.firebaseDb || !uid || !current) return out;
  const months = [];
  const d = new Date(FF_JOURNAL_START + "-01T12:00:00"), end = new Date();
  while (d <= end) { months.push(d.toISOString().slice(0, 7)); d.setMonth(d.getMonth() + 1); }
  const snaps = await Promise.all(months.map(m =>
    window.firebaseDb.collection("fitforge").doc(`${uid}_journal_${m}`).get({ source: "server" }).catch(() => null)));
  const delW = new Set((current.deletedWorkoutIds || []).map(String));
  const delG = new Set(current.deletedWeightDates || []);
  const haveW = new Set((current.workouts || []).map(w => String(w && w.id)));
  const haveG = new Set((current.weightHistory || []).map(h => h && h.date));
  const latestW = new Map(), latestG = new Map(), meas = [];
  snaps.forEach(s => {
    if (!s || !s.exists) return;
    const v = s.data();
    (v.workouts || []).forEach(w => { if (w && w.id != null) latestW.set(String(w.id), w); }); // spätere Version gewinnt
    (v.weights || []).forEach(h => { if (h && h.date) latestG.set(h.date, h); });
    (v.measurements || []).forEach(m => m && meas.push(m));
  });
  latestW.forEach((w, id) => { if (!haveW.has(id) && !delW.has(id)) out.workouts.push(w); });
  latestG.forEach((h, date) => { if (!haveG.has(date) && !delG.has(date)) out.weights.push(h); });
  // Messungen haben keine Löschmarken → nur zurückholen, wenn lokal ALLE fehlen
  if (!(current.measurements || []).length && meas.length) {
    const byKey = new Map(); meas.forEach(m => byKey.set(stableStr(m), m)); out.measurements = [...byKey.values()];
  }
  return out;
};

// Profil-Schutz: ausgefüllte Cloud-Felder (Name, Gewicht, Ziele …) nie durch leere Werte ersetzen
const ffIsFilled = (v) => !(v == null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length));
const ffKeepFilledFields = (serverVal, next) => {
  if (!serverVal || typeof serverVal !== "object" || Array.isArray(serverVal) || !next || typeof next !== "object") return next;
  let out = next;
  Object.entries(serverVal).forEach(([f, v]) => {
    if (ffIsFilled(v) && !ffIsFilled(next[f])) { if (out === next) out = { ...next }; out[f] = v; }
  });
  return out;
};
