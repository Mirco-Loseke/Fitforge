// Schnell-Logging für Apple Kurzbefehle (z. B. 1-Tipp +250 ml Wasser ohne App-Start).
// Auth: ?token=<health-token> oder Authorization: Bearer <health-token>
import { getAdmin, uidFromToken } from "./_lib.js";

const TZ = "Europe/Berlin";

function berlinDateAndTime() {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value || "00";
  return {
    dateStr: `${get("year")}-${get("month")}-${get("day")}`,
    timeStr: `${get("hour")}:${get("minute")}`,
  };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({ error: "GET oder POST erwartet" });
  }

  try {
    const auth = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
    const token = String(req.query?.token || req.body?.token || auth || "").trim();
    const uid = uidFromToken(token);
    if (!uid) return res.status(401).json({ error: "Ungültiger Token" });

    const type = String(req.query?.type || req.body?.type || "water").toLowerCase();
    if (type !== "water") {
      return res.status(400).json({ error: "Aktuell wird nur type=water unterstützt" });
    }

    const amount = Math.max(50, Math.min(2000, parseInt(req.query?.amount || req.body?.amount || "250", 10) || 250));
    const { dateStr, timeStr } = berlinDateAndTime();

    const db = getAdmin().firestore();
    const nutRef = db.collection("fitforge").doc(`${uid}_nutrition`);
    const userRef = db.collection("fitforge").doc(`${uid}_user`);

    const [totalMl, userSnap] = await Promise.all([
      db.runTransaction(async (tx) => {
        const snap = await tx.get(nutRef);
        const cur = snap.exists ? (snap.data()?.value || {}) : {};
        const day = cur[dateStr] || { calories: 0, protein: 0, carbs: 0, fat: 0, meals: [], waterLog: [] };
        const waterLog = Array.isArray(day.waterLog) ? [...day.waterLog] : [];
        waterLog.push({ id: Date.now(), ml: amount, time: timeStr });
        const nextVal = { ...cur, [dateStr]: { ...day, waterLog } };
        tx.set(nutRef, { value: nextVal, updatedAt: Date.now() }, { merge: true });
        return waterLog.reduce((a, w) => a + (Number(w?.ml) || 0), 0);
      }),
      userRef.get(),
    ]);

    const waterGoal = parseInt(userSnap.exists ? userSnap.data()?.value?.waterGoal : 2500, 10) || 2500;
    return res.status(200).json({
      ok: true,
      added: amount,
      totalMl: Math.round(totalMl),
      waterGoal,
      message: `+${amount} ml eingetragen (${Math.round(totalMl)} / ${waterGoal} ml)`,
    });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Quick-Log-Fehler" });
  }
}
