// Liefert den FitForge-Wochenplan (Trainings & Mahlzeiten) als abonnierbaren Apple-Kalender-Feed (.ics).
// Auth: ?token=<health-token>
import { getAdmin, uidFromToken } from "./_lib.js";

const APP_URL = "https://fitforge-webapp.vercel.app";

const TYPE_ICON = {
  training: "🏋️",
  meal: "🥗",
  stretching: "🧘",
  rest: "💤",
  other: "📌",
};

function escIcs(str) {
  return String(str || "")
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function addDaysYmd(ymd, days) {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function toIcsLocal(ymd, hhmm) {
  const cleanDate = ymd.replace(/-/g, "");
  const [h = "09", m = "00"] = String(hhmm || "09:00").split(":");
  return `${cleanDate}T${h.padStart(2, "0")}${m.padStart(2, "0")}00`;
}

function plusMinutes(hhmm, mins) {
  const [h = 9, m = 0] = String(hhmm || "09:00").split(":").map((n) => parseInt(n, 10) || 0);
  const total = Math.min(23 * 60 + 55, h * 60 + m + mins);
  const nh = String(Math.floor(total / 60)).padStart(2, "0");
  const nm = String(total % 60).padStart(2, "0");
  return `${nh}:${nm}`;
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return res.status(405).send("GET erwartet");

  try {
    const token = String(req.query?.token || "").trim();
    const uid = uidFromToken(token);
    if (!uid) return res.status(401).send("Ungültiger Token");

    const db = getAdmin().firestore();
    const wpSnap = await db.collection("fitforge").doc(`${uid}_weekPlans`).get();
    const weekPlans = wpSnap.exists ? (wpSnap.data()?.value || {}) : {};

    const nowStamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//FitForge//Wochenplan//DE",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "X-WR-CALNAME:FitForge Plan",
      "X-WR-TIMEZONE:Europe/Berlin",
      "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
      "X-PUBLISHED-TTL:PT1H",
    ];

    const weekKeys = Object.keys(weekPlans).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();

    for (const weekKey of weekKeys) {
      const entriesByDay = weekPlans[weekKey]?.entries || {};
      for (let dayIdx = 0; dayIdx < 7; dayIdx++) {
        const list = entriesByDay[dayIdx];
        if (!Array.isArray(list)) continue;
        const ymd = addDaysYmd(weekKey, dayIdx);

        for (const e of list) {
          if (!e) continue;
          const type = e.type || "other";
          const icon = TYPE_ICON[type] || "📌";
          const title = e.title || e.planName || "FitForge Termin";
          const startTime = /^\d{1,2}:\d{2}$/.test(String(e.startTime || "")) ? e.startTime : "09:00";
          const endTime = /^\d{1,2}:\d{2}$/.test(String(e.endTime || ""))
            ? e.endTime
            : plusMinutes(startTime, type === "training" ? 60 : 30);

          const deepLink =
            type === "meal"
              ? `${APP_URL}/?open=ai-food`
              : type === "training"
              ? `${APP_URL}/?open=workout`
              : `${APP_URL}/?open=wochenplan`;

          const descParts = [];
          if (e.notes) descParts.push(String(e.notes));
          descParts.push(
            type === "meal"
              ? `Direkt per KI loggen: ${deepLink}`
              : `In FitForge öffnen: ${deepLink}`
          );

          const evUid = `${e.id || `${weekKey}-${dayIdx}-${startTime}`}@fitforge-webapp.vercel.app`;
          lines.push(
            "BEGIN:VEVENT",
            `UID:${escIcs(evUid)}`,
            `DTSTAMP:${nowStamp}`,
            `DTSTART;TZID=Europe/Berlin:${toIcsLocal(ymd, startTime)}`,
            `DTEND;TZID=Europe/Berlin:${toIcsLocal(ymd, endTime)}`,
            `SUMMARY:${escIcs(`${icon} ${title}`)}`,
            `DESCRIPTION:${escIcs(descParts.join("\n"))}`,
            `URL:${deepLink}`,
            "BEGIN:VALARM",
            "TRIGGER:-PT15M",
            "ACTION:DISPLAY",
            `DESCRIPTION:${escIcs(`${icon} ${title}`)}`,
            "END:VALARM",
            "END:VEVENT"
          );
        }
      }
    }

    lines.push("END:VCALENDAR");

    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Content-Disposition", 'inline; filename="fitforge-plan.ics"');
    res.setHeader("Cache-Control", "no-cache, max-age=300");
    return res.status(200).send(lines.join("\r\n"));
  } catch (e) {
    return res.status(500).send("Kalender-Fehler: " + (e.message || "unbekannt"));
  }
}
