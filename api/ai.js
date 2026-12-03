// KI-Assistent: anbieter-unabhängiger Proxy. Der API-Schlüssel bleibt auf dem Server.
//
// Einrichtung (Vercel → Settings → Environment Variables):
//   AI_API_KEY    API-Schlüssel des Anbieters – das ist die EINZIGE Pflicht-Einstellung.
//                 Google-Schlüssel (beginnt mit "AIza" oder "AQ.") → Gemini wird automatisch genutzt.
//   AI_PROVIDER   optional: "gemini" | "anthropic" | "openai-compatible" (sonst automatisch erkannt)
//   AI_MODEL      optional; Standard: anthropic → claude-opus-5, gemini → neuestes verfügbares Flash-Modell
//   AI_BASE_URL   nur openai-compatible, z. B. https://api.openai.com/v1,
//                 https://generativelanguage.googleapis.com/v1beta/openai, https://openrouter.ai/api/v1
//   AI_EFFORT     optional (anthropic): low | medium | high – Standard medium (schnelle Antworten)
// Ohne AI_API_KEY antwortet der Endpunkt mit 501 → die App nutzt dann ihre lokale Befehlserkennung.
//
// POST /api/ai  Authorization: Bearer <Firebase-ID-Token>
// Body: { messages:[{role:"user"|"assistant", content}], context:{...}, task?: "chat"|"plan"|"meal"|"analyze"|"progress"|"swap"|"food"|"week"|"photo"|"mealplan"
// Optional: image: "data:image/jpeg;base64,…" – wird an die letzte Nutzer-Nachricht angehängt (Essensfoto)|"progress"|"swap"|"food"|"week" }
// Antwort: { reply: string, actions: [ {type, ...} ] }
import Anthropic from "@anthropic-ai/sdk";
import { cors } from "./_lib.js";

// Öffentlicher Firebase-Web-API-Key (steht ohnehin in index.html) – prüft ID-Tokens ohne Admin-SDK.
const FIREBASE_WEB_KEY = process.env.FIREBASE_WEB_API_KEY || "AIzaSyBHcrBR0fWYVDkdWWAoVfvMEaN0CeoB52M";
async function verifyUser(idToken) {
  if (!idToken) return null;
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_KEY}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken }),
  });
  if (!r.ok) return null;
  const j = await r.json().catch(() => ({}));
  return j.users?.[0]?.localId || null;
}

const providerName = () => {
  const p = (process.env.AI_PROVIDER || "").toLowerCase();
  if (p) return p;
  const k = process.env.AI_API_KEY || "";
  if (k.startsWith("AIza") || k.startsWith("AQ.")) return "gemini"; // Google AI Studio: altes und neues Schlüsselformat
  if (k.startsWith("sk-ant-")) return "anthropic";
  return "openai-compatible";
};

// Gemini: Modelle der Reihe nach probieren, das erste funktionierende merken.
// Nicht jedes Modell ist mit jedem Schlüssel/Tarif nutzbar (z. B. 2.5-Flash nicht im kostenlosen Plan),
// deshalb wird bei "kein Kontingent / nicht erlaubt / unbekannt" automatisch das nächste versucht.
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/openai";
let geminiWorking = null;
const geminiCandidates = (ids) => {
  const clean = [...new Set(ids.map(id => String(id || "").replace(/^models\//, "")))];
  const ok = clean.filter(id => /^gemini-/.test(id) && /flash/.test(id) && !/(image|tts|audio|live|thinking|exp|preview|embedding|native)/.test(id));
  const ver = id => parseFloat((id.match(/gemini-(\d+(?:\.\d+)?)/) || [0, 0])[1]);
  // neueste Version zuerst; innerhalb einer Version: normales Flash vor Lite, "latest"-Aliase zuerst
  ok.sort((a, b) => ver(b) - ver(a) || (/lite/.test(a) - /lite/.test(b)) || (b.endsWith("latest") - a.endsWith("latest")));
  for (const alias of ["gemini-flash-latest", "gemini-flash-lite-latest"]) if (!ok.includes(alias)) ok.push(alias);
  return ok;
};
const pickGeminiModel = (ids) => geminiCandidates(ids)[0] || null;
let geminiListCache = null;
async function geminiModelList() {
  if (process.env.AI_MODEL) return [process.env.AI_MODEL];
  if (!geminiListCache) {
    try {
      const r = await fetch(`${GEMINI_BASE}/models`, { headers: { Authorization: `Bearer ${process.env.AI_API_KEY}` } });
      const j = await r.json();
      geminiListCache = geminiCandidates((j.data || []).map(m => m.id)).slice(0, 8);
    } catch { return ["gemini-flash-latest", "gemini-flash-lite-latest"]; }
  }
  // Zuletzt funktionierendes Modell zuerst, die anderen bleiben als Ausweich-Reihenfolge erhalten
  return geminiWorking ? [geminiWorking, ...geminiListCache.filter(m => m !== geminiWorking)] : geminiListCache;
}
// Fehler, bei denen ein anderes Modell helfen kann (kein Freikontingent, nicht freigeschaltet, unbekannt)
const modelUnusable = (e) => [403, 404, 500, 503, 504].includes(e.status) || /high demand|overloaded|unavailable/i.test(e.message || "") || (e.status === 429 && /limit:\s*0|free.?tier|not.*available|quota.*model/i.test(e.message || "")) || (e.status === 400 && /model/i.test(e.message || ""));
async function callGemini({ system, messages, prefer, onDelta }) {
  let models = await geminiModelList();
  // Von der App gemerktes, zuletzt funktionierendes Modell zuerst (überlebt Neustarts der Server-Instanz)
  if (prefer && /^gemini-[\w.-]+$/.test(prefer) && !process.env.AI_MODEL) models = [prefer, ...models.filter(m => m !== prefer)];
  const deadline = Date.now() + 55000; // Gesamtbudget, damit die App nie endlos wartet
  let lastErr;
  for (const model of models) {
    const left = deadline - Date.now();
    if (left < 5000) break;
    try {
      const out = await callOpenAICompatible({ system, messages, base: GEMINI_BASE, model, timeoutMs: Math.min(onDelta ? 55000 : 40000, left), onDelta });
      if (!process.env.AI_MODEL) geminiWorking = model;
      return { ...out, model };
    } catch (e) {
      lastErr = e;
      if (e.streamed || !modelUnusable(e)) throw e;   // Text schon gesendet bzw. echtes Rate-Limit → nicht weiterprobieren
      if (geminiWorking === model) geminiWorking = null;
    }
  }
  console.warn(`Gemini: kein Modell nutzbar (probiert: ${models.join(", ")}). Letzter Fehler: ${lastErr?.message || "?"}`);
  throw Object.assign(new Error("Gemini ist gerade überlastet. Bitte in einer Minute nochmal versuchen."), { status: 503, friendly: true });
}

const ACTIONS_DOC = `Du kannst die App steuern. Antworte IMMER als reines JSON-Objekt (kein Markdown drumherum):
{"reply": "<kurze Antwort auf Deutsch>", "actions": [ ... ]}
Mögliche actions (nur wenn passend, sonst leeres Array):
- {"type":"navigate","view":"dashboard|log|plans|history|library|stats|fortschritt|gesundheit|wochenplan|nutrition|goals|challenges|profile"}
- {"type":"start_workout","planId":<id aus context.plans>}   – startet das Training sofort
- {"type":"create_plan","plan":{"name":"…","color":"#FF6B35","types":["…"],"exercises":[{"name":"…","sets":3,"reps":"8-10","note":"…"}]}}   – Nutzer bestätigt vor dem Speichern
- {"type":"suggest_meal","meal":{"name":"…","kcal":0,"protein":0,"carbs":0,"fat":0,"ingredients":["…"],"steps":["…"]}}
- {"type":"set_targets","targets":[{"name":"<exakter Übungsname>","weight":82.5,"reps":"8","sets":3,"note":"kurze Begründung"}]}   – Ziele fürs nächste Training (Progression); werden beim nächsten Start vorausgefüllt, Nutzer bestätigt
- {"type":"swap_exercise","from":"<Name aus context.laufendesTraining.uebungen>","to":{"name":"…","sets":3,"reps":"8-10","weight":"","note":"…"}}   – tauscht eine Übung im laufenden Training, Nutzer bestätigt
- {"type":"meal_plan","plan":{"days":[{"day":"Montag","meals":[{"mealType":"Frühstück","name":"…","kcal":0,"protein":0}]}],"shopping":[{"name":"Haferflocken","amount":"500 g"}]}}   – Essensplan mit Einkaufsliste, Nutzer bestätigt die Liste
- {"type":"log_meal","meal":{"name":"…","kcal":0,"protein":0,"carbs":0,"fat":0,"mealType":"Frühstück|Mittagessen|Abendessen|Snack"}}   – trägt Gegessenes ins heutige Ernährungstagebuch ein, Nutzer bestätigt
- {"type":"chart","chart":{"kind":"line|bar","title":"…","unit":"kg|kcal|g|min|…","labels":["01.09","02.09"],"series":[{"name":"…","values":[1,2]}],"goal":<optional Zielwert als gestrichelte Linie>}}   – Diagramm, wird direkt im Chat unter der Antwort angezeigt (max. 3 pro Antwort, max. 4 Serien, max. 60 Punkte). Werte NUR aus dem Kontext übernehmen, nie erfinden.
- {"type":"remember","fact":"<kurzer dauerhafter Fakt über den Nutzer>"}   – merken, wenn der Nutzer etwas Bleibendes erzählt (Verletzung/Beschwerden, Vorlieben/Abneigungen beim Essen oder Training, Equipment, Zeitplan, Ziele). Nicht für Einmaliges, nichts doppelt merken, was schon in context.kiGedaechtnis steht.
- {"type":"forget","fact":"<Fakt aus context.kiGedaechtnis>"}   – wenn etwas nicht mehr stimmt (z. B. "Knie ist wieder gut").
Regeln: Berücksichtige context.kiGedaechtnis IMMER (z. B. keine Übungen, die eine gemerkte Verletzung belasten).
Für Fragen zu Zeiträumen nutze context.alleDaten.monate (Monatswerte der ganzen Historie) und context.zeitraumDetails (Tagesdetails, falls die Frage einen Monat nennt).
Nutze nur planIds aus dem Kontext. Erfinde keine Trainingsdaten – analysiere nur, was im Kontext steht.
Für Anzahlen, Summen und Rekorde nutze IMMER die fertigen Werte aus context.stats (nicht selbst zählen).
navigate/start_workout NUR, wenn der Nutzer ausdrücklich darum bittet (z. B. "öffne…", "zeig mir…", "starte…") – bei Fragen keine Aktion.
Bei Befehlen und kurzen Fragen halte "reply" knapp (Sprachsteuerung auf dem Handy).
Bei Analysen/Auswertungen gehört die KOMPLETTE Auswertung mit allen Abschnitten in "reply" (Zeilenumbrüche als \\n) – keine Einleitung wie "Hier ist deine Analyse" ohne Inhalt, keine weiteren JSON-Felder.`;

const TASK_HINTS = {
  readiness: `Aufgabe: Tagesform-Coach. context.tagesform enthält Score (0–100), Einstufung und Faktoren (Schlaf, HRV, Ruhepuls, Pause), dazu letzteTrainings, plaene, rekorde, ziel.
Empfiehl, WIE heute trainiert werden soll: welcher Plan bzw. welche Muskelgruppe (nicht direkt nach den letzten Trainings dieselbe), Intensität (z. B. "Topsatz 3×5 bei 102,5 kg" oder "–10 % Gewicht"), oder Erholung.
Format in "reply": 1 Satz Einschätzung, dann "• "-Stichpunkte mit 2–4 konkreten Übungen inkl. Gewicht×Wdh. (aus letzteTrainings/rekorde abgeleitet), zum Schluss 1 Satz Grund. Zahlen **fett**. Max. 90 Wörter, keine Aktionen.`,
  story: `Aufgabe: Coach-Fazit für eine Instagram-artige Wochen-Story (context.woche: Trainings, Volumen, Vergleich Vorwoche in %, schwerster Satz).
Schreibe 3 kurze, persönliche, motivierende Sätze (du-Form), mit 1–2 Zahlen **fett**, und als letzte Zeile "🎯 " + ein konkretes, messbares Ziel für nächste Woche. Max. 60 Wörter, keine Aktionen.`,
  plan: "Aufgabe: Erstelle einen passenden Trainingsplan als create_plan-Aktion.",
  weekplan: "Aufgabe: Wochenplaner (Training + Mahlzeiten für Mo–So). Schreibe in \"reply\" AUSSCHLIESSLICH das in der Nutzer-Nachricht beschriebene JSON-Objekt als Text (Schlüssel \"0\" bis \"6\" und \"message\"), keine Aktionen, kein weiterer Text.",
  meal: "Aufgabe: Schlage ein Gericht passend zu Ziel und heutigen Makros vor (suggest_meal).",
  progress: `Aufgabe: Progression fürs nächste Training. Nutze context.analyse.uebungen (e1RM-Verlauf), recentWorkouts und prs.
Pro Kraftübung des gewählten bzw. zuletzt trainierten Plans ein konkretes Ziel (Gewicht in 2,5-kg- bzw. bei Kurzhanteln 1–2-kg-Schritten, Wiederholungen, Sätze).
Doppelte Progression: erst Wiederholungen bis zum oberen Ende, dann Gewicht erhöhen und Wdh. zurücksetzen. Bei Stagnation/Rückschritt halten oder leicht reduzieren.
Antworte mit set_targets (exakte Übungsnamen aus den Trainings) und in "reply" kurz pro Übung "Übung: alt → neu (Grund)".`,
  swap: `Aufgabe: Übung im laufenden Training tauschen (context.laufendesTraining). Wähle eine Alternative mit gleicher Zielmuskulatur, bevorzugt aus context.bibliothek,
berücksichtige den genannten Grund (Gerät besetzt, Schmerzen, kein Equipment). Antworte mit swap_exercise und in "reply" 1–2 Sätze warum. Bei Schmerzen: schonende Alternative und Hinweis, nicht in den Schmerz hinein zu trainieren.
Ist kein Training aktiv, sag das kurz und schlage nur Alternativen vor (ohne Aktion).`,
  food: `Aufgabe: Der Nutzer beschreibt, was er gegessen hat. Schätze realistische Nährwerte (übliche Portionsgrößen, deutsche Lebensmittel) und antworte mit EINER log_meal-Aktion für alles zusammen
(mealType passend zur Uhrzeit context.uhrzeit, falls nicht genannt). In "reply" kurz die Aufschlüsselung pro Lebensmittel mit kcal/Protein.`,
  week: `Aufgabe: Wochenrückblick der letzten 7 Tage (context.analyse, context.stats, recentWorkouts). Überschriften: "## Diese Woche", "## Highlights", "## Ernährung & Gewicht", "## Ziel nächste Woche".
Stichpunkte mit "• ", Zahlen **fett**, Vergleich zur Vorwoche wo möglich. Kurz und motivierend, genau ein messbares Ziel für nächste Woche. Fehlende Daten weglassen.`,
  photo: `Aufgabe: Auf dem Foto ist eine Mahlzeit (oder eine Verpackung/Nährwerttabelle). Erkenne die Lebensmittel, schätze die Portionsgrößen anhand von Teller/Besteck
und die Nährwerte realistisch. Antworte mit EINER log_meal-Aktion (mealType passend zu context.uhrzeit, falls nicht genannt). In "reply" kurz: erkannte Bestandteile mit geschätzter Menge und kcal,
und ehrlich, wie sicher die Schätzung ist. Ist kein Essen zu sehen, sag das und gib keine Aktion zurück.`,
  mealplan: `Aufgabe: Essensplan (Standard: 7 Tage ab morgen, sonst wie gewünscht) passend zu context.user.goal, Gewicht und dem Protein-/kcal-Ziel aus context.analyse.ernaehrung.
Alltagstauglich, günstig, deutsche Supermarkt-Zutaten, Reste clever wiederverwenden (z. B. doppelt kochen), pro Tag Frühstück, Mittagessen, Abendessen und ggf. Snack mit kcal und Protein.
Antworte mit EINER meal_plan-Aktion. "shopping" enthält die zusammengefasste Einkaufsliste für den ganzen Zeitraum mit Mengen ("500 g", "6 Stück", "1 l").
In "reply" nur 2–3 Sätze: Tagesschnitt kcal/Protein und die Idee des Plans (die Details stehen in der Aktion).`,
  insights: `Aufgabe: Gesamt-Check über ALLE Daten (context.alleDaten + context.analyse). Überschriften: "## Kurzfazit", "## Was gut läuft", "## Was nicht gut läuft", "## Zusammenhänge", "## Deine 3 wichtigsten Hebel".
Stichpunkte mit "• ", Zahlen **fett**, ehrlich und konkret. Hebel messbar formulieren ("Protein von **110 g** auf **150 g**/Tag"). Füge 2–3 chart-Aktionen hinzu (z. B. Gewichtsverlauf, kcal/Protein pro Tag mit goal, Trainings/Volumen pro Woche, Schlaf). Bereiche ohne Daten weglassen, lückenhaftes Loggen ehrlich ansprechen.`,
  analyze: `Aufgabe: Gründliche Trainingsanalyse wie ein erfahrener Coach. Grundlage ist context.analyse (alles bereits berechnet – nicht selbst nachzählen).
Gliedere mit diesen Überschriften – schreibe NUR das Wort nach "## ", ohne die Erklärung in Klammern: "## Kurzfazit", "## Fortschritt", "## Umfang & Regelmäßigkeit", "## Balance", "## Erholung & Ernährung", "## Nächste Schritte".
Darunter Stichpunkte mit "• ", wichtige Zahlen **fett**. Inhalt der Abschnitte:
- Kurzfazit (2 Sätze: wo stehst du, Trend insgesamt)
- Fortschritt (pro wichtiger Übung e1RM/Gewicht Start → aktuell, Steigerung in %, Stagnation/Rückschritt klar benennen)
- Umfang & Regelmäßigkeit (Trainings/Woche, Trend, längste Pause, Tage seit letztem Training, bevorzugte Tage/Zeiten)
- Balance (Muskelgruppen viel/wenig trainiert laut muskelSaetzeLetzte28Tage; fehlende Gruppen nennen)
- Erholung & Ernährung (nur mit Daten: Schlaf, Protein/kcal vs. Ziel, Gewichtstrend passend zu context.user.goal)
- Nächste Schritte (3–5 konkrete, messbare Empfehlungen für die nächste Woche, z. B. "Curls: 4×10 mit 10 kg statt 7,5 kg")
Fehlen Daten für einen Abschnitt, lass ihn weg statt zu raten. Wenig Daten ehrlich ansprechen.
Ist analyse.ernaehrung.hinweis gesetzt, sind die Tage nur lückenhaft erfasst: dann KEINE Aussagen wie "zu wenig Kalorien/Protein gegessen" – nur vollständigeres Loggen empfehlen.`,
};
const GENERAL_HINT = `Du hast Zugriff auf ALLE Daten des Nutzers: context.alleDaten (Profil, alle Trainings, Ernährung pro Tag, häufige Lebensmittel, Schlaf, Tageswerte wie Schritte/Ruhepuls/HRV, Körperwerte der Waage, Gewichtsverlauf, Körpermaße, Challenges, Wochenplan, tägliches Befinden 1–5, Monatswerte der ganzen Historie) und context.analyse (fertig berechnete Kennzahlen).
Sei ein ehrlicher, schlauer Personal Coach: lobe konkret, was gut läuft, benenne klar, was schlecht läuft, und erkläre Zusammenhänge zwischen den Bereichen (z. B. wenig Schlaf ↔ schwächere Trainings, Protein ↔ Muskelaufbau, kcal ↔ Gewichtstrend). Gib konkrete, messbare Vorschläge.
Wenn ein Verlauf oder Vergleich hilft (Gewicht, kcal/Protein vs. Ziel, Schlaf, Volumen pro Woche, e1RM einer Übung …), füge passende chart-Aktionen hinzu – bei Auswertungen gerne 1–3 Diagramme.
Beantworte Fragen direkt und natürlich wie in einem Chat; auf Rückfragen beziehe dich auf den bisherigen Verlauf.
Für Fragen zu Training, Fortschritt oder Gewohnheiten nutze context.analyse (Übungen mit e1RM-Verlauf, Wochen, Muskelgruppen, Regelmäßigkeit, Gewicht, Ernährung, Erholung).
e1RM = geschätztes Maximalgewicht für 1 Wiederholung (Epley). Nenne konkrete Zahlen und Daten. Längere Antworten mit "## "-Überschriften und "• "-Stichpunkten gliedern.`;

const systemPrompt = (task) =>
  `Du bist der Fitness-Coach und Sprachassistent in der App FitForge. Heute ist ${new Date().toLocaleDateString("de-DE", { timeZone: "Europe/Berlin" })}.\n${ACTIONS_DOC}\n${GENERAL_HINT}\n${TASK_HINTS[task] || ""}`;

// Beliebige verschachtelte Antwortstruktur in lesbaren Text mit "## "-Überschriften und "• "-Punkten umwandeln
function flattenText(v, title) {
  const head = title && !/^\d+$/.test(title) ? `## ${String(title).replace(/[_-]/g, " ")}\n` : "";
  if (v == null || v === "") return "";
  if (typeof v === "string" || typeof v === "number") return head + String(v);
  if (Array.isArray(v)) return head + v.map(x => typeof x === "object" && x ? flattenText(x) : `• ${x}`).join("\n");
  if (typeof v === "object") return head + Object.entries(v).map(([k, x]) => typeof x === "object" ? flattenText(x, k) : `• **${k}:** ${x}`).join("\n");
  return "";
}

// Echte Zeilenumbrüche/Tabs innerhalb von JSON-Strings escapen (manche Modelle schreiben sie roh)
function escapeRawInStrings(t) {
  let out = "", inStr = false, esc = false;
  for (const c of t) {
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      else if (c === "\n") { out += "\\n"; continue; }
      else if (c === "\r") continue;
      else if (c === "\t") { out += "\\t"; continue; }
    } else if (c === '"') inStr = true;
    out += c;
  }
  return out;
}

function parseModelJson(text) {
  const t = String(text || "").trim();
  const obj = (t.match(/\{[\s\S]*\}/) || [""])[0];
  const candidates = [t, t.replace(/^```(?:json)?\s*|\s*```$/g, ""), obj, escapeRawInStrings(obj)];
  for (const c of candidates) {
    try {
      const j = JSON.parse(c);
      if (j && typeof j === "object") {
        // Manche Modelle legen die eigentliche Auswertung in zusätzliche Felder ("analysis", "sections" …) – mitnehmen
        const extra = Object.entries(j).filter(([k]) => !["reply", "actions"].includes(k)).map(([k, v]) => flattenText(v, k)).filter(Boolean).join("\n\n");
        return { reply: [String(j.reply || ""), extra].filter(Boolean).join("\n\n"), actions: Array.isArray(j.actions) ? j.actions : [] };
      }
    } catch {}
  }
  return { reply: t, actions: [] };
}

async function callAnthropic({ system, messages }) {
  const client = new Anthropic({ apiKey: process.env.AI_API_KEY });
  const model = process.env.AI_MODEL || "claude-opus-5";
  const params = {
    model,
    max_tokens: 16000,
    system,
    messages: messages.map(m => Array.isArray(m.content) ? { ...m, content: m.content.map(c => {
      if (c.type !== "image_url") return c;
      const [, media_type, data] = String(c.image_url?.url || "").match(/^data:([^;]+);base64,(.*)$/) || [];
      return { type: "image", source: { type: "base64", media_type, data } };
    }) } : m),
    output_config: { effort: process.env.AI_EFFORT || "medium" },
  };
  // Server-seitige Fallbacks bei Ablehnungen (Opus 5 / Fable 5.1)
  const useFallbacks = /^claude-(opus-5$|fable-5)/.test(model);
  const res = useFallbacks
    ? await client.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
    : await client.messages.create(params);
  if (res.stop_reason === "refusal") return { reply: "Dazu kann ich leider nichts sagen.", actions: [] };
  const text = res.content.filter(b => b.type === "text").map(b => b.text).join("");
  return parseModelJson(text);
}

async function callOpenAICompatible({ system, messages, base, model, timeoutMs, onDelta }) {
  base = (base || process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  model = model || process.env.AI_MODEL;
  const send = (jsonMode) => fetch(`${base}/chat/completions`, {
    signal: AbortSignal.timeout(timeoutMs || 25000), // hängende/überlastete Modelle nicht ewig abwarten
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AI_API_KEY}` },
    body: JSON.stringify({ model, messages: [{ role: "system", content: system }, ...messages], ...(jsonMode ? { response_format: { type: "json_object" } } : {}), ...(onDelta ? { stream: true } : {}) }),
  });
  if (onDelta) {
    // Streaming (SSE): Textstücke sofort weiterreichen, am Ende komplett parsen
    let r;
    try {
      r = await send(true);
      if (r.status === 400) r = await send(false);
    } catch (e) {
      if (e.name === "TimeoutError" || e.name === "AbortError") throw Object.assign(new Error(`Zeitüberschreitung bei ${model}`), { status: 504 });
      throw e;
    }
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      const body = Array.isArray(j) ? j[0] : j;
      throw Object.assign(new Error(body?.error?.message || `HTTP ${r.status}`), { status: r.status });
    }
    let full = "", buf = "";
    const dec = new TextDecoder();
    try {
      for await (const chunk of r.body) {
        buf += dec.decode(chunk, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop();
        for (const ln of lines) {
          const m = ln.match(/^data:\s*(.*)$/);
          if (!m || m[1] === "[DONE]") continue;
          let ev; try { ev = JSON.parse(m[1]); } catch { continue; }
          const d = ev?.choices?.[0]?.delta?.content;
          if (d) { full += d; onDelta(d); }
        }
      }
    } catch (e) {
      throw Object.assign(new Error(e.name === "TimeoutError" || e.name === "AbortError" ? "Antwort hat zu lange gedauert" : e.message), { status: 504, streamed: !!full, friendly: true });
    }
    return parseModelJson(full);
  }
  let r;
  try {
    r = await send(true);
    if (r.status === 400) r = await send(false); // manche Modelle kennen den JSON-Modus nicht
  } catch (e) {
    if (e.name === "TimeoutError" || e.name === "AbortError") throw Object.assign(new Error(`Zeitüberschreitung bei ${model}`), { status: 504 });
    throw e;
  }
  const j = await r.json().catch(() => ({}));
  const body = Array.isArray(j) ? j[0] : j; // Gemini liefert Fehler teils als Array
  if (!r.ok) throw Object.assign(new Error(body?.error?.message || `HTTP ${r.status}`), { status: r.status });
  return parseModelJson(body?.choices?.[0]?.message?.content);
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "POST erwartet" });
  if (!process.env.AI_API_KEY) return res.status(501).json({ error: "KI noch nicht eingerichtet" });

  try {
    const uid = await verifyUser((req.headers.authorization || "").replace(/^Bearer\s+/i, ""));
    if (!uid) return res.status(401).json({ error: "Nicht eingeloggt" });
  } catch { return res.status(401).json({ error: "Anmeldung konnte nicht geprüft werden" }); }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const history = (Array.isArray(body?.messages) ? body.messages : [])
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-20);
  if (!history.length || history[history.length - 1].role !== "user") return res.status(400).json({ error: "Keine Nachricht" });
  // Kontext (Pläne, letzte Trainings, Ernährung …) als erste Nutzer-Nachricht voranstellen
  const ctx = JSON.stringify(body.context || {}).slice(0, 150000);
  const messages = [{ role: "user", content: `App-Kontext (JSON):\n${ctx}` }, { role: "assistant", content: '{"reply":"Kontext erhalten.","actions":[]}' }, ...history];
  // Essensfoto an die aktuelle Frage hängen (OpenAI-/Gemini-Format; Anthropic wird in callAnthropic umgewandelt)
  if (typeof body.image === "string") {
    if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.image) || body.image.length > 3_500_000) return res.status(400).json({ error: "Bild ungültig oder zu groß" });
    const last = messages[messages.length - 1];
    messages[messages.length - 1] = { role: "user", content: [{ type: "text", text: last.content }, { type: "image_url", image_url: { url: body.image } }] };
  }

  // Streaming (body.stream): Antwort als NDJSON – {"d":"Textstück"} … {"done":true,reply,actions,model}.
  // Header gehen erst mit dem ersten Textstück raus → Fehler davor bleiben normale JSON-Fehler.
  let started = false;
  const onDelta = body.stream ? (d) => {
    if (!started) {
      started = true;
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("X-Accel-Buffering", "no");
    }
    res.write(JSON.stringify({ d }) + "\n");
  } : null;
  try {
    const system = systemPrompt(body.task);
    const provider = providerName();
    const out = provider === "anthropic" ? await callAnthropic({ system, messages })
      : provider === "gemini" ? await callGemini({ system, messages, prefer: typeof body.preferModel === "string" ? body.preferModel : null, onDelta })
      : await callOpenAICompatible({ system, messages, onDelta });
    if (started) { res.write(JSON.stringify({ done: true, ...out }) + "\n"); return res.end(); }
    return res.status(200).json(out);
  } catch (e) {
    if (started || res.headersSent) { try { res.write(JSON.stringify({ error: e.friendly ? e.message : "KI-Antwort abgebrochen – bitte nochmal versuchen" }) + "\n"); } catch {} return res.end(); }
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ error: "Zu viele Anfragen – kurz warten" });
    if (e instanceof Anthropic.AuthenticationError) return res.status(500).json({ error: "KI-Schlüssel ungültig" });
    if (e instanceof Anthropic.APIError) return res.status(502).json({ error: `KI-Fehler ${e.status}` });
    if (e.status === 429) return res.status(429).json({ error: "KI-Limit erreicht – kurz warten und nochmal versuchen" });
    if (e.status === 401 || e.status === 403) return res.status(500).json({ error: "KI-Schlüssel ungültig oder ohne Berechtigung", detail: String(e.message || "").replace(/(key[^:]*:\s*)\S+/gi, "$1[verborgen]").replace(/\b(AIza|AQ\.|sk-)[\w.*-]+/g, "[verborgen]").slice(0, 400) });
    if (e.friendly) return res.status(e.status || 503).json({ error: e.message });
    return res.status(502).json({ error: "KI nicht erreichbar: " + e.message });
  }
}

export const _test = { parseModelJson, providerName, pickGeminiModel, geminiCandidates, modelUnusable, verifyUser };
