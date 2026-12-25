// Liefert kompakte Tagesdaten (Ernährung, Wasser, heutiger Wochenplan) für das iOS Scriptable-Widget.
// Auth: ?token=<health-token> oder Authorization: Bearer <health-token>
import { getAdmin, uidFromToken } from "./_lib.js";

const TZ = "Europe/Berlin";

function berlinNow() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t)?.value || "00";
  const dateStr = `${get("year")}-${get("month")}-${get("day")}`;
  const timeStr = `${get("hour")}:${get("minute")}`;
  const d = new Date(`${dateStr}T12:00:00Z`);
  const dow = d.getUTCDay(); // 0=So..6=Sa
  const dayIdx = (dow + 6) % 7; // 0=Mo..6=So
  const monday = new Date(d);
  monday.setUTCDate(monday.getUTCDate() - dayIdx);
  const weekKey = monday.toISOString().slice(0, 10);
  return { dateStr, timeStr, dayIdx, weekKey };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).json({ error: "GET erwartet" });

  try {
    const auth = (req.headers.authorization || "").replace(/^Bearer\s+/i, "").trim();
    const token = String(req.query?.token || auth || "").trim();
    const uid = uidFromToken(token);
    if (!uid) return res.status(401).json({ error: "Ungültiger Token" });

    const db = getAdmin().firestore();
    const [nutSnap, userSnap, wpSnap, dataSnap] = await Promise.all([
      db.collection("fitforge").doc(`${uid}_nutrition`).get(),
      db.collection("fitforge").doc(`${uid}_user`).get(),
      db.collection("fitforge").doc(`${uid}_weekPlans`).get(),
      db.collection("fitforge").doc(`${uid}_data`).get(),
    ]);

    const { dateStr, timeStr, dayIdx, weekKey } = berlinNow();
    const nutrition = nutSnap.exists ? (nutSnap.data()?.value || {}) : {};
    const user = userSnap.exists ? (userSnap.data()?.value || {}) : {};
    const weekPlans = wpSnap.exists ? (wpSnap.data()?.value || {}) : {};
    const appData = dataSnap.exists ? (dataSnap.data()?.value || {}) : {};
    const weightHistory = Array.isArray(appData.weightHistory) ? appData.weightHistory : [];
    const weightLoggedToday = weightHistory.some((w) => w && String(w.date || "").slice(0, 10) === dateStr);

    const todayNut = nutrition[dateStr] || {};
    const meals = Array.isArray(todayNut.meals) ? todayNut.meals : [];
    const waterLog = Array.isArray(todayNut.waterLog) ? todayNut.waterLog : [];

    const calories = meals.length
      ? Math.round(meals.reduce((a, m) => a + (Number(m?.calories) || 0), 0))
      : Math.round(Number(todayNut.calories) || 0);
    const protein = meals.length
      ? Math.round(meals.reduce((a, m) => a + (Number(m?.protein) || 0), 0))
      : Math.round(Number(todayNut.protein) || 0);
    const carbs = meals.length
      ? Math.round(meals.reduce((a, m) => a + (Number(m?.carbs) || 0), 0))
      : Math.round(Number(todayNut.carbs) || 0);
    const fat = meals.length
      ? Math.round(meals.reduce((a, m) => a + (Number(m?.fat) || 0), 0))
      : Math.round(Number(todayNut.fat) || 0);
    const waterMl = Math.round(waterLog.reduce((a, w) => a + (Number(w?.ml) || 0), 0));

    const calorieGoal = parseInt(user.calorieGoal, 10) || 2500;
    const proteinGoal = parseInt(user.proteinGoal, 10) || 150;
    const waterGoal = parseInt(user.waterGoal, 10) || 2500;

    const rawEntries = weekPlans?.[weekKey]?.entries?.[dayIdx] || [];
    const todayPlan = (Array.isArray(rawEntries) ? rawEntries : [])
      .slice()
      .sort((a, b) => String(a?.startTime || "").localeCompare(String(b?.startTime || "")))
      .map((e) => ({
        type: e.type || "other",
        title: e.title || e.planName || "Termin",
        startTime: e.startTime || "",
        endTime: e.endTime || "",
      }));

    const nextEvent =
      todayPlan.find((e) => e.startTime && e.startTime >= timeStr) ||
      todayPlan[0] ||
      null;

    const lastMeal = meals.length ? meals[meals.length - 1]?.name || "" : "";

    return res.status(200).json({
      ok: true,
      date: dateStr,
      time: timeStr,
      calories,
      calorieGoal,
      protein,
      proteinGoal,
      carbs,
      fat,
      mealsCount: meals.length,
      lastMeal,
      waterMl,
      waterGoal,
      weightLoggedToday,
      nextEvent,
      todayPlan: todayPlan.slice(0, 4),
    });
  } catch (e) {
    return res.status(500).json({ error: e.message || "Widget-Fehler" });
  }
}
