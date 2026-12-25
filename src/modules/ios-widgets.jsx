// ─── iOS Widgets, Kalender-Abo & Kurzbefehle (iPhone & iPad) ───
// Modul im gemeinsamen Scope (kein import/export, siehe CLAUDE.md).

function buildFitForgeScriptableCode(token, origin) {
  const base = origin || "https://fitforge-webapp.vercel.app";
  return `// FitForge Widget – Apple Glass Design (SF Symbols)
const TOKEN = ${JSON.stringify(token)};
const BASE = ${JSON.stringify(base)};

async function loadData() {
  const req = new Request(BASE + "/api/widget?token=" + encodeURIComponent(TOKEN));
  req.timeoutInterval = 12;
  return await req.loadJSON();
}

function addSymbol(stack, name, size, color) {
  const sf = SFSymbol.named(name);
  sf.applyFont(Font.mediumSystemFont(size));
  const img = stack.addImage(sf.image);
  img.imageSize = new Size(size, size);
  img.tintColor = color;
  return img;
}

function addGlassBar(parent, pct, colorHex, width) {
  const bg = parent.addStack();
  bg.size = new Size(width, 5);
  bg.backgroundColor = new Color("#FFFFFF", 0.12);
  bg.cornerRadius = 2.5;
  const fillW = Math.max(4, Math.min(width, Math.round(width * Math.min(1, Math.max(0, pct)))));
  const fill = bg.addStack();
  fill.size = new Size(fillW, 5);
  fill.backgroundColor = new Color(colorHex);
  fill.cornerRadius = 2.5;
  bg.addSpacer();
}

async function createWidget() {
  const w = new ListWidget();
  const grad = new LinearGradient();
  grad.colors = [new Color("#141720"), new Color("#1D2230"), new Color("#12151D")];
  grad.locations = [0, 0.55, 1];
  grad.startPoint = new Point(0, 0);
  grad.endPoint = new Point(1, 1);
  w.backgroundGradient = grad;
  w.setPadding(14, 15, 14, 15);
  w.url = BASE + "/?open=ai-food";
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  let d;
  try {
    d = await loadData();
    if (!d || !d.ok) throw new Error(d?.error || "Keine Daten");
  } catch (e) {
    const t = w.addText("FitForge");
    t.textColor = Color.white();
    t.font = Font.semiboldSystemFont(14);
    w.addSpacer(4);
    const err = w.addText(e.message);
    err.textColor = new Color("#FF453A");
    err.font = Font.systemFont(11);
    return w;
  }

  const isLockRect = config.widgetFamily === "accessoryRectangular";
  const isLockCirc = config.widgetFamily === "accessoryCircular";
  const isSmall = config.widgetFamily === "small";

  if (isLockRect) {
    w.backgroundGradient = null;
    w.setPadding(2, 2, 2, 2);
    const r1 = w.addStack();
    r1.centerAlignContent();
    addSymbol(r1, "flame.fill", 11, Color.white());
    r1.addSpacer(4);
    const t1 = r1.addText(d.calories + " / " + d.calorieGoal + " kcal");
    t1.font = Font.semiboldSystemFont(12);
    t1.lineLimit = 1;
    w.addSpacer(2);

    const r2 = w.addStack();
    r2.centerAlignContent();
    addSymbol(r2, "drop.fill", 11, Color.white());
    r2.addSpacer(4);
    const t2 = r2.addText(d.waterMl + " / " + d.waterGoal + " ml");
    t2.font = Font.mediumSystemFont(11.5);
    t2.lineLimit = 1;
    w.addSpacer(2);

    const r3 = w.addStack();
    r3.centerAlignContent();
    addSymbol(r3, d.nextEvent ? "calendar" : "sparkles", 10, Color.white());
    r3.addSpacer(4);
    const t3 = r3.addText(d.nextEvent ? ((d.nextEvent.startTime ? d.nextEvent.startTime + " " : "") + d.nextEvent.title) : "Tippen: KI-Essen");
    t3.font = Font.systemFont(10.5);
    t3.lineLimit = 1;
    return w;
  }

  if (isLockCirc) {
    w.backgroundGradient = null;
    w.setPadding(2, 2, 2, 2);
    const t = w.addText(String(d.calories));
    t.font = Font.boldSystemFont(13);
    t.centerAlignText();
    const sub = w.addText("kcal");
    sub.font = Font.systemFont(9);
    sub.centerAlignText();
    return w;
  }

  const barW = isSmall ? 108 : 112;
  const muted = new Color("#FFFFFF", 0.55);
  const glassBg = new Color("#FFFFFF", 0.08);
  const glassBorder = new Color("#FFFFFF", 0.14);

  // Kopfzeile
  const head = w.addStack();
  head.centerAlignContent();
  const title = head.addText("FitForge");
  title.textColor = new Color("#FFFFFF", 0.9);
  title.font = Font.semiboldSystemFont(12);
  head.addSpacer();
  const timeTxt = head.addText(d.time || "");
  timeTxt.textColor = muted;
  timeTxt.font = Font.mediumSystemFont(10);
  w.addSpacer(10);

  if (isSmall) {
    const kRow = w.addStack();
    kRow.centerAlignContent();
    addSymbol(kRow, "flame.fill", 12, new Color("#FF9F0A"));
    kRow.addSpacer(5);
    const kcal = kRow.addText(d.calories + " / " + d.calorieGoal);
    kcal.textColor = Color.white();
    kcal.font = Font.semiboldSystemFont(13);
    w.addSpacer(4);
    addGlassBar(w, d.calories / (d.calorieGoal || 2500), "#FF9F0A", barW);
    w.addSpacer(8);

    const wRow = w.addStack();
    wRow.centerAlignContent();
    addSymbol(wRow, "drop.fill", 12, new Color("#0A84FF"));
    wRow.addSpacer(5);
    const wat = wRow.addText(d.waterMl + " ml");
    wat.textColor = new Color("#FFFFFF", 0.9);
    wat.font = Font.mediumSystemFont(12);
    w.addSpacer(4);
    addGlassBar(w, d.waterMl / (d.waterGoal || 2500), "#0A84FF", barW);
    w.addSpacer(8);

    const hint = w.addText(d.nextEvent ? ((d.nextEvent.startTime ? d.nextEvent.startTime + " · " : "") + d.nextEvent.title) : "Tippen für KI-Essen");
    hint.textColor = muted;
    hint.font = Font.systemFont(10);
    hint.lineLimit = 1;
    return w;
  }

  // Mittleres / Großes Widget – Oben 2 Glas-Karten, unten 3 große gut getrennte Buttons
  const cols = w.addStack();
  cols.layoutHorizontally();
  cols.spacing = 10;

  // Links: Ernährung & Wasser
  const left = cols.addStack();
  left.layoutVertically();
  left.backgroundColor = glassBg;
  left.borderColor = glassBorder;
  left.borderWidth = 0.75;
  left.cornerRadius = 12;
  left.setPadding(8, 10, 8, 10);
  left.url = BASE + "/?open=nutrition";

  const kRow = left.addStack();
  kRow.centerAlignContent();
  addSymbol(kRow, "flame.fill", 11, new Color("#FF9F0A"));
  kRow.addSpacer(4);
  const kcal = kRow.addText(d.calories + " / " + d.calorieGoal);
  kcal.textColor = Color.white();
  kcal.font = Font.semiboldSystemFont(12);
  kcal.lineLimit = 1;
  left.addSpacer(3);
  addGlassBar(left, d.calories / (d.calorieGoal || 2500), "#FF9F0A", barW);
  left.addSpacer(6);

  const wRow = left.addStack();
  wRow.centerAlignContent();
  addSymbol(wRow, "drop.fill", 11, new Color("#0A84FF"));
  wRow.addSpacer(4);
  const wat = wRow.addText(d.waterMl + " / " + d.waterGoal + " ml");
  wat.textColor = new Color("#FFFFFF", 0.92);
  wat.font = Font.mediumSystemFont(11);
  wat.lineLimit = 1;
  left.addSpacer(3);
  addGlassBar(left, d.waterMl / (d.waterGoal || 2500), "#0A84FF", barW);

  // Rechts: Plan
  const right = cols.addStack();
  right.layoutVertically();
  right.backgroundColor = glassBg;
  right.borderColor = glassBorder;
  right.borderWidth = 0.75;
  right.cornerRadius = 12;
  right.setPadding(8, 10, 8, 10);
  right.url = BASE + "/?open=wochenplan";

  const pHdr = right.addStack();
  pHdr.centerAlignContent();
  addSymbol(pHdr, "calendar", 10, muted);
  pHdr.addSpacer(4);
  const pTxt = pHdr.addText("Heute");
  pTxt.textColor = muted;
  pTxt.font = Font.semiboldSystemFont(10);
  right.addSpacer(4);

  if (d.todayPlan && d.todayPlan.length) {
    d.todayPlan.slice(0, 2).forEach((ev) => {
      const row = right.addText((ev.startTime ? ev.startTime + " " : "") + ev.title);
      row.textColor = new Color("#FFFFFF", 0.92);
      row.font = Font.systemFont(11);
      row.lineLimit = 1;
      right.addSpacer(2);
    });
  } else {
    const empty = right.addText("Kein Termin");
    empty.textColor = muted;
    empty.font = Font.systemFont(11);
  }
  right.addSpacer();

  w.addSpacer(9);

  // Unten: 4 reine Apple-Glass-Icon-Buttons (Essen | +250 ml | Waage | Training)
  const btns = w.addStack();
  btns.layoutHorizontally();
  btns.spacing = 10;

  const makeBtn = (icon, iconColor, url, bgAlpha, borderColor) => {
    const b = btns.addStack();
    b.centerAlignContent();
    b.backgroundColor = new Color("#FFFFFF", bgAlpha);
    b.borderColor = borderColor || new Color("#FFFFFF", 0.20);
    b.borderWidth = 0.75;
    b.cornerRadius = 11;
    b.setPadding(8, 10, 8, 10);
    b.url = url;
    b.addSpacer();
    addSymbol(b, icon, 15, iconColor);
    b.addSpacer();
  };

  makeBtn("sparkles", Color.white(), "shortcuts://run-shortcut?name=FitForge%20Essen", 0.16);
  makeBtn("drop.fill", new Color("#0A84FF"), "shortcuts://run-shortcut?name=FitForge%20Wasser", 0.12);
  makeBtn(
    "scalemass.fill",
    d.weightLoggedToday ? new Color("#30D158") : new Color("#FFD60A"),
    "shortcuts://run-shortcut?name=FitForge%20Gewicht",
    d.weightLoggedToday ? 0.10 : 0.16,
    d.weightLoggedToday ? new Color("#30D158", 0.45) : new Color("#FFD60A", 0.55)
  );
  makeBtn("dumbbell.fill", new Color("#FF9F0A"), BASE + "/?open=workout", 0.12);

  return w;
}

const widget = await createWidget();
if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentMedium();
}
Script.complete();`;
}

function buildMircoTwoWeekEntries() {
  const mk = (type, startTime, endTime, title, notes) => ({
    id: "ff2w_" + Math.random().toString(36).slice(2, 9),
    type,
    startTime,
    endTime,
    title,
    notes,
  });
  const dinners = [
    ["Abendessen: Hähnchen & Reis", "150 g Hähnchenbrust, 60 g Reis (roh), etwas Gemüse oder Brühe (~430 kcal, 38 g Eiweiß)"],
    ["Abendessen: Nudeln & Hähnchen", "70 g Nudeln (roh), 120 g Hähnchen/Putenhack, 150 ml Tomatensoße (~460 kcal, 34 g Eiweiß)"],
    ["Abendessen: Klare Brühe & Hähnchen", "400 ml Hühner-/Gemüsebrühe + 150 g Hähnchenstreifen (~240 kcal, 34 g Eiweiß)"],
    ["Abendessen: Hähnchen & Reis", "150 g Hähnchenbrust, 60 g Reis (roh), etwas Brühe (~430 kcal, 38 g Eiweiß)"],
    ["Abendessen: Protein-Shake / Leicht", "30 g Proteinpulver + 300 ml Wasser/Milch oder 200 g Skyr (~180 kcal, 26 g Eiweiß)"],
  ];
  const entries = {};
  for (let d = 0; d < 5; d++) {
    entries[d] = [
      mk("meal", "09:30", "09:45", "Frühstück: Joghurt", "150–200 g Naturjoghurt oder Skyr + 1 großes Glas Wasser (300 ml)"),
      mk("meal", "12:30", "13:00", "Mittag: Apfel & Joghurt", "1 Apfel + optional 150 g Joghurt + 500 ml Wasser"),
      mk("meal", "17:30", "18:00", dinners[d][0], dinners[d][1]),
    ];
  }
  entries[0].push(mk("training", "19:00", "19:50", "Ergometer + Kurzhanteln (OK)", "30 Min Ergometer + 4 Übungen: KH-Bankdrücken 3×10, KH-Rudern 3×10, Schulterdrücken 3×10, Bizeps-Curls 3×12"));
  entries[1].push(mk("training", "19:00", "19:30", "30 Min Ergometer", "30 Min lockeres bis mittleres Tempo auf dem Rad + 500 ml Wasser"));
  entries[2].push(mk("rest", "19:00", "19:30", "Ruhetag", "Erholung, viel trinken (2,5–3 l Wasser/Tee)"));
  entries[3].push(mk("training", "19:00", "19:50", "Ergometer + Kurzhanteln (GK)", "30 Min Ergometer + 4 Übungen: KH-Kniebeugen 3×12, KH-Rudern 3×10, Bankdrücken 3×10, Trizeps-Drücken 3×12"));
  entries[4].push(mk("rest", "19:00", "19:30", "Ruhetag", "Erholung, viel trinken"));
  entries[5] = [
    mk("meal", "11:30", "12:00", "1. Mahlzeit: Shake / Joghurt", "30 g Protein-Shake (300 ml Wasser/Milch) oder 200 g Joghurt mit 1 Apfel"),
    mk("meal", "17:30", "18:00", "2. Mahlzeit: Fleisch & Reis/Nudeln", "150 g Hähnchen/Pute + 60 g Reis oder 70 g Nudeln + etwas Soße/Brühe"),
    mk("training", "22:00", "22:30", "Abend-Lauf (locker)", "20–30 Min entspannt alleine laufen, lockeres Tempo"),
  ];
  entries[6] = [
    mk("meal", "11:30", "12:00", "1. Mahlzeit: Joghurt & Apfel", "200 g Joghurt/Skyr + 1 Apfel + 500 ml Wasser"),
    mk("meal", "17:30", "18:00", "2. Mahlzeit: Leichtes Abendessen", "150 g Hähnchen + Reis/Nudeln oder klare Brühe mit Hähnchen"),
  ];
  return entries;
}

function IosWidgetsCard({ notify, setWeekPlans }) {
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const origin = typeof window !== "undefined" ? window.location.origin : "https://fitforge-webapp.vercel.app";
  const host = origin.replace(/^https?:\/\//, "");

  const loadToken = async () => {
    setLoading(true);
    setError("");
    try {
      const u = window.firebase?.auth?.()?.currentUser;
      if (!u) throw new Error("Bitte zuerst einloggen.");
      const idt = await u.getIdToken();
      const r = await fetch("/api/health-token", {
        method: "POST",
        headers: { Authorization: "Bearer " + idt },
      });
      const j = await r.json();
      if (!r.ok || !j.token) throw new Error(j.error || "Token konnte nicht geladen werden");
      setToken(j.token);
    } catch (e) {
      setError(e.message || "Fehler beim Laden");
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      notify?.(`${label} kopiert!`);
    } catch {
      notify?.("Kopieren fehlgeschlagen – bitte manuell markieren", "error");
    }
  };

  const calendarHttpsUrl = token ? `${origin}/api/calendar?token=${encodeURIComponent(token)}` : "";
  const calendarWebcalUrl = token ? `webcal://${host}/api/calendar?token=${encodeURIComponent(token)}` : "";
  const waterQuickUrl = token ? `${origin}/api/quick-log?token=${encodeURIComponent(token)}&type=water&amount=250` : "";
  const weightQuickUrl = token ? `${origin}/api/quick-log?token=${encodeURIComponent(token)}&type=weight&kg=` : "";
  const foodQuickUrl = token ? `${origin}/api/quick-log?token=${encodeURIComponent(token)}&type=food&text=` : "";
  const scriptableCode = token ? buildFitForgeScriptableCode(token, origin) : "";

  return (
    <div style={{
      background: "var(--card, #161822)",
      border: "1px solid var(--border, #262936)",
      borderRadius: 16,
      padding: 18,
      marginTop: 16,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700 }}>📱 iPhone &amp; iPad Widgets, Kalender &amp; Kurzbefehle</div>
          <div style={{ fontSize: 12, color: "var(--muted, #9CA3AF)", marginTop: 2 }}>
            Live-Ernährung &amp; Wasser im Scriptable-Widget, Wochenplan im Apple Kalender und 1-Tipp-Wasser per Kurzbefehl.
          </div>
        </div>
        {!token && (
          <button
            onClick={loadToken}
            disabled={loading}
            style={{
              background: "#FF6B35",
              color: "#fff",
              border: "none",
              borderRadius: 10,
              padding: "9px 14px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {loading ? "Lade…" : "🔑 Einrichtung anzeigen"}
          </button>
        )}
      </div>

      {error && (
        <div style={{ marginTop: 10, padding: 10, borderRadius: 10, background: "#EF444418", color: "#F87171", fontSize: 12 }}>
          {error}
          {/* 4. 2-Wochen-Plan 1-Klick Import */}
          {setWeekPlans && (
            <div style={{ background: "#22C55E14", border: "1px solid #22C55E30", borderRadius: 12, padding: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>4. Dein 2-Wochen-Plan (Training + leichtes Essen)</div>
              <div style={{ fontSize: 12, color: "var(--muted, #9CA3AF)", margin: "4px 0 8px" }}>
                Trägt deinen Plan (Mo–Fr 09:30/12:30/17:30 + 19:00 Training, Sa 22:00 Laufen, inkl. Zutaten &amp; Mengen) ab heute für die nächsten 3 Wochen in den Wochenplan ein → erscheint automatisch im Apple Kalender.
              </div>
              <button
                onClick={() => {
                  const ymdLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                  const mon = getMonday(new Date());
                  const w1 = ymdLocal(mon);
                  const w2 = ymdLocal(addDays(mon, 7));
                  const w3 = ymdLocal(addDays(mon, 14));
                  setWeekPlans((wp) => ({
                    ...wp,
                    [w1]: { ...(wp[w1] || {}), entries: buildMircoTwoWeekEntries() },
                    [w2]: { ...(wp[w2] || {}), entries: buildMircoTwoWeekEntries() },
                    [w3]: { ...(wp[w3] || {}), entries: buildMircoTwoWeekEntries() },
                  }));
                  notify?.("📅 Plan ab heute für die nächsten 3 Wochen eingetragen! Im Apple Kalender kurz nach unten ziehen zum Aktualisieren.");
                }}
                style={{ background: "#16A34A", color: "#fff", border: "none", borderRadius: 8, padding: "8px 12px", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
              >
                📅 Plan ab heute (3 Wochen) eintragen
              </button>
            </div>
          )}
        </div>
      )}

      {token && (
        <div style={{ display: "grid", gap: 12, marginTop: 14 }}>
          {/* 1. Scriptable Widget */}
          <div style={{ background: "#FF6B3514", border: "1px solid #FF6B3530", borderRadius: 12, padding: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>1. Scriptable-Widget (Kalorien, Wasser, Plan + KI-Button)</div>
            <div style={{ fontSize: 12, color: "var(--muted, #9CA3AF)", margin: "4px 0 8px" }}>
              Skript kopieren → in der kostenlosen iOS-App <b>Scriptable</b> ein neues Skript erstellen, einfügen, fertig.
            </div>
            <button
              onClick={() => copyText(scriptableCode, "Scriptable-Skript")}
              style={{ background: "#FF6B35", color: "#fff", border: "none", borderRadius: 8, padding: "8px 12px", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
            >
              📋 Scriptable-Skript kopieren
            </button>
          </div>

          {/* 2. Apple Kalender Abo */}
          <div style={{ background: "#3B82F614", border: "1px solid #3B82F630", borderRadius: 12, padding: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>2. Apple Kalender-Abo (Trainings- &amp; Mahlzeiten-Plan)</div>
            <div style={{ fontSize: 12, color: "var(--muted, #9CA3AF)", margin: "4px 0 8px" }}>
              Abonniert deinen FitForge-Wochenplan live im iOS-Kalender (inkl. Direkt-Links in jeden Termin).
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <a
                href={calendarWebcalUrl}
                style={{ background: "#3B82F6", color: "#fff", borderRadius: 8, padding: "8px 12px", fontWeight: 700, fontSize: 12, textDecoration: "none" }}
              >
                📅 Direkt abonnieren (iPhone/iPad)
              </a>
              <button
                onClick={() => copyText(calendarHttpsUrl, "Kalender-Link")}
                style={{ background: "transparent", color: "#93C5FD", border: "1px solid #3B82F660", borderRadius: 8, padding: "8px 12px", fontWeight: 600, cursor: "pointer", fontSize: 12 }}
              >
                📋 Link kopieren
              </button>
            </div>
          </div>

          {/* 3. Kurzbefehle (ohne Browser!) */}
          <div style={{ background: "#38BDF814", border: "1px solid #38BDF830", borderRadius: 12, padding: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>3. Kurzbefehle (ohne Browser &amp; ohne Login!)</div>
            <div style={{ fontSize: 12, color: "var(--muted, #9CA3AF)", margin: "4px 0 8px" }}>
              Exakte Namen in der Apple-App <b>Kurzbefehle</b> vergeben, dann starten die Icons im Widget sie direkt ohne Safari:
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                onClick={() => copyText(waterQuickUrl, "FitForge Wasser Link")}
                style={{ background: "#0284C7", color: "#fff", border: "none", borderRadius: 8, padding: "8px 12px", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
              >
                💧 FitForge Wasser
              </button>
              <button
                onClick={() => copyText(weightQuickUrl, "FitForge Gewicht Link")}
                style={{ background: "#CA8A04", color: "#fff", border: "none", borderRadius: 8, padding: "8px 12px", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
              >
                ⚖️ FitForge Gewicht
              </button>
              <button
                onClick={() => copyText(foodQuickUrl, "FitForge Essen Link")}
                style={{ background: "#7C3AED", color: "#fff", border: "none", borderRadius: 8, padding: "8px 12px", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
              >
                ✨ FitForge Essen
              </button>
            </div>
          </div>
          {/* 4. 2-Wochen-Plan 1-Klick Import */}
          {setWeekPlans && (
            <div style={{ background: "#22C55E14", border: "1px solid #22C55E30", borderRadius: 12, padding: 12 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>4. Dein 2-Wochen-Plan (Training + leichtes Essen)</div>
              <div style={{ fontSize: 12, color: "var(--muted, #9CA3AF)", margin: "4px 0 8px" }}>
                Trägt deinen Plan (Mo–Fr 09:30/12:30/17:30 + 19:00 Training, Sa 22:00 Laufen, inkl. Zutaten &amp; Mengen) ab heute für die nächsten 3 Wochen in den Wochenplan ein → erscheint automatisch im Apple Kalender.
              </div>
              <button
                onClick={() => {
                  const ymdLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                  const mon = getMonday(new Date());
                  const w1 = ymdLocal(mon);
                  const w2 = ymdLocal(addDays(mon, 7));
                  const w3 = ymdLocal(addDays(mon, 14));
                  setWeekPlans((wp) => ({
                    ...wp,
                    [w1]: { ...(wp[w1] || {}), entries: buildMircoTwoWeekEntries() },
                    [w2]: { ...(wp[w2] || {}), entries: buildMircoTwoWeekEntries() },
                    [w3]: { ...(wp[w3] || {}), entries: buildMircoTwoWeekEntries() },
                  }));
                  notify?.("📅 Plan ab heute für die nächsten 3 Wochen eingetragen! Im Apple Kalender kurz nach unten ziehen zum Aktualisieren.");
                }}
                style={{ background: "#16A34A", color: "#fff", border: "none", borderRadius: 8, padding: "8px 12px", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
              >
                📅 Plan ab heute (3 Wochen) eintragen
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
