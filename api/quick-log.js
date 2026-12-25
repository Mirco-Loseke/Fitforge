// Schnell-Logging für Apple Kurzbefehle (ohne Browser-Start):
//   type=water  & amount=250          → +250 ml Wasser
//   type=weight & kg=82,5             → heutiges Gewicht eintragen
//   type=food   & text=Apfel+Joghurt  → Gemini schätzt Makros & trägt Essen direkt ein
// Auth: ?token=<health-token> oder Authorization: Bearer <health-token>
import { getAdmin, uidFromToken } from "./_lib.js";

const TZ = "Europe/Berlin";
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/openai";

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

async function estimateMealWithAI(text) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) throw new Error("AI_API_KEY fehlt auf dem Server");
  const models = [
    process.env.AI_MODEL,
    "gemini-2.5-flash-lite",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-flash-latest",
    "gemini-flash-lite-latest",
  ].filter(Boolean);

  const system = `Du bist ein Ernährungs-Rechner. Antworte NUR als reines JSON-Objekt ohne Markdown:
{"name":"kurzer deutscher Name","calories":0,"protein":0,"carbs":0,"fat":0,"mealType":"Frühstück|Mittagessen|Abendessen|Snack"}
Schätze realistische Nährwerte für normale deutsche Portionen. Alle Zahlen als ganze Zahlen.`;

  let lastErr = "KI nicht erreichbar";
  for (const model of models) {
    try {
      const r = await fetch(`${GEMINI_BASE}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          messages: [
            { role: "system", content: system },
            { role: "user", content: String(text) },
          ],
        }),
      });
      if (!r.ok) {
        lastErr = `HTTP ${r.status}`;
        continue;
      }
      const j = await r.json();
      const raw = j.choices?.[0]?.message?.content || "";
      const m = raw.match(/\{[\s\S]*\}/);
      if (!m) {
        lastErr = "Ungültige KI-Antwort";
        continue;
      }
      const parsed = JSON.parse(m[0]);
      return {
        name: String(parsed.name || text).slice(0, 80),
        calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
        protein: Math.max(0, Math.round(Number(parsed.protein) || 0)),
        carbs: Math.max(0, Math.round(Number(parsed.carbs) || 0)),
        fat: Math.max(0, Math.round(Number(parsed.fat) || 0)),
        mealType: ["Frühstück", "Mittagessen", "Abendessen", "Snack"].includes(parsed.mealType)
          ? parsed.mealType
          : "Snack",
      };
    } catch (e) {
      lastErr = e.message || "Fehler";
    }
  }
  throw new Error("KI gerade überlastet (" + lastErr + ")");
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
    const { dateStr, timeStr } = berlinDateAndTime();
    const db = getAdmin().firestore();

    // ── 1. WASSER ──
    if (type === "water") {
      const amount = Math.max(50, Math.min(2000, parseInt(req.query?.amount || req.body?.amount || "250", 10) || 250));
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
        message: `💧 +${amount} ml eingetragen (${Math.round(totalMl)} / ${waterGoal} ml)`,
      });
    }

    // ── 2. GEWICHT ──
    if (type === "weight") {
      const rawKg = String(req.query?.kg || req.body?.kg || "").trim();
      const m = rawKg.replace(",", ".").match(/(\d+(?:\.\d+)?)/);
      const kg = m ? parseFloat(m[1]) : NaN;
      if (!kg || kg < 30 || kg > 250) {
        return res.status(400).json({ error: `Bitte gültiges Gewicht in kg angeben (erhalten: "${rawKg || "leer"}")` });
      }
      const rounded = Math.round(kg * 10) / 10;
      const dataRef = db.collection("fitforge").doc(`${uid}_data`);
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(dataRef);
        const cur = snap.exists ? (snap.data()?.value || {}) : {};
        const list = Array.isArray(cur.weightHistory) ? [...cur.weightHistory] : [];
        const idx = list.findIndex((w) => w && String(w.date || "").slice(0, 10) === dateStr);
        const entry = { id: Date.now(), date: dateStr, value: rounded };
        if (idx >= 0) list[idx] = entry;
        else list.push(entry);
        tx.set(dataRef, { value: { ...cur, weightHistory: list }, updatedAt: Date.now() }, { merge: true });
      });
      return res.status(200).json({
        ok: true,
        kg: rounded,
        date: dateStr,
        message: `⚖️ ${rounded} kg für heute gespeichert!`,
      });
    }

    // ── 3. ESSEN (KI) ──
    if (type === "food") {
      const text = String(req.query?.text || req.body?.text || "").trim();
      if (!text) return res.status(400).json({ error: "Bitte angeben, was du gegessen hast" });

      const meal = await estimateMealWithAI(text);
      const nutRef = db.collection("fitforge").doc(`${uid}_nutrition`);
      const totalKcal = await db.runTransaction(async (tx) => {
        const snap = await tx.get(nutRef);
        const cur = snap.exists ? (snap.data()?.value || {}) : {};
        const day = cur[dateStr] || { calories: 0, protein: 0, carbs: 0, fat: 0, meals: [], waterLog: [] };
        const meals = Array.isArray(day.meals) ? [...day.meals] : [];
        meals.push({
          id: Date.now(),
          name: meal.name,
          calories: meal.calories,
          protein: meal.protein,
          carbs: meal.carbs,
          fat: meal.fat,
          mealType: meal.mealType,
          time: timeStr,
        });
        const calories = Math.round(meals.reduce((a, m) => a + (Number(m?.calories) || 0), 0));
        const protein = Math.round(meals.reduce((a, m) => a + (Number(m?.protein) || 0), 0));
        const carbs = Math.round(meals.reduce((a, m) => a + (Number(m?.carbs) || 0), 0));
        const fat = Math.round(meals.reduce((a, m) => a + (Number(m?.fat) || 0), 0));
        const nextVal = { ...cur, [dateStr]: { ...day, calories, protein, carbs, fat, meals } };
        tx.set(nutRef, { value: nextVal, updatedAt: Date.now() }, { merge: true });
        return calories;
      });

      return res.status(200).json({
        ok: true,
        meal,
        totalKcal,
        message: `✅ ${meal.name} (${meal.calories} kcal, ${meal.protein}g P) eingetragen! Heute: ${totalKcal} kcal`,
      });
    }

    return res.status(400).json({ error: "Unbekannter Typ (water, weight, food)" });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Quick-Log-Fehler" });
  }
}
