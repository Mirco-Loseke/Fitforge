// ─── iOS Widgets, Kalender-Abo & Kurzbefehle (iPhone & iPad) ───
// Modul im gemeinsamen Scope (kein import/export, siehe CLAUDE.md).

function buildFitForgeScriptableCode(token, origin) {
  const base = origin || "https://fitforge-webapp.vercel.app";
  return `// FitForge Live-Widget für iPhone & iPad (Scriptable)
const TOKEN = ${JSON.stringify(token)};
const BASE = ${JSON.stringify(base)};

async function loadData() {
  const req = new Request(BASE + "/api/widget?token=" + encodeURIComponent(TOKEN));
  req.timeoutInterval = 12;
  return await req.loadJSON();
}

function addBar(parent, pct, colorHex, width) {
  const bg = parent.addStack();
  bg.size = new Size(width, 6);
  bg.backgroundColor = new Color("#262936");
  bg.cornerRadius = 3;
  const fillW = Math.max(4, Math.min(width, Math.round(width * Math.min(1, Math.max(0, pct)))));
  const fill = bg.addStack();
  fill.size = new Size(fillW, 6);
  fill.backgroundColor = new Color(colorHex);
  fill.cornerRadius = 3;
  bg.addSpacer();
}

async function createWidget() {
  const w = new ListWidget();
  const grad = new LinearGradient();
  grad.colors = [new Color("#11131a"), new Color("#191d2b")];
  grad.locations = [0, 1];
  w.backgroundGradient = grad;
  w.setPadding(12, 14, 12, 14);
  w.url = BASE + "/?open=ai-food";

  let d;
  try {
    d = await loadData();
    if (!d || !d.ok) throw new Error(d?.error || "Keine Daten");
  } catch (e) {
    const t = w.addText("FitForge Widget");
    t.textColor = Color.white();
    t.font = Font.boldSystemFont(14);
    w.addSpacer(4);
    const err = w.addText("Fehler: " + e.message);
    err.textColor = new Color("#FF6B6B");
    err.font = Font.systemFont(11);
    return w;
  }

  const isSmall = config.widgetFamily === "small";
  const barW = isSmall ? 120 : 140;

  // Kopfzeile
  const head = w.addStack();
  head.centerAlignContent();
  const title = head.addText("⚡ FITFORGE");
  title.textColor = new Color("#FF6B35");
  title.font = Font.boldSystemFont(11);
  head.addSpacer();
  const timeTxt = head.addText(d.time || "");
  timeTxt.textColor = new Color("#8E95A8");
  timeTxt.font = Font.systemFont(10);
  w.addSpacer(8);

  if (isSmall) {
    const kcal = w.addText(d.calories + " / " + d.calorieGoal + " kcal");
    kcal.textColor = Color.white();
    kcal.font = Font.boldSystemFont(14);
    w.addSpacer(3);
    addBar(w, d.calories / (d.calorieGoal || 2500), "#FF6B35", barW);
    w.addSpacer(6);

    const wat = w.addText("💧 " + d.waterMl + " / " + d.waterGoal + " ml");
    wat.textColor = new Color("#38BDF8");
    wat.font = Font.semiboldSystemFont(12);
    w.addSpacer(3);
    addBar(w, d.waterMl / (d.waterGoal || 2500), "#38BDF8", barW);
    w.addSpacer(6);

    const hint = w.addText(d.nextEvent ? ("📅 " + (d.nextEvent.startTime || "") + " " + d.nextEvent.title) : "🍽️ Tippen: KI-Essen");
    hint.textColor = new Color("#A3ACB9");
    hint.font = Font.systemFont(10);
    hint.lineLimit = 1;
    return w;
  }

  // Mittleres / Großes Widget: 2 Spalten (Links Ernährung+Wasser, Rechts Plan+Buttons)
  const cols = w.addStack();
  cols.layoutHorizontally();

  const left = cols.addStack();
  left.layoutVertically();
  left.url = BASE + "/?open=nutrition";

  const kcal = left.addText("🔥 " + d.calories + " / " + d.calorieGoal);
  kcal.textColor = Color.white();
  kcal.font = Font.boldSystemFont(14);
  left.addSpacer(3);
  addBar(left, d.calories / (d.calorieGoal || 2500), "#FF6B35", barW);
  left.addSpacer(3);
  const macros = left.addText("P " + d.protein + "g · K " + d.carbs + "g · F " + d.fat + "g");
  macros.textColor = new Color("#9CA3AF");
  macros.font = Font.systemFont(10);
  left.addSpacer(8);

  const wat = left.addText("💧 " + d.waterMl + " / " + d.waterGoal + " ml");
  wat.textColor = new Color("#38BDF8");
  wat.font = Font.semiboldSystemFont(12);
  left.addSpacer(3);
  addBar(left, d.waterMl / (d.waterGoal || 2500), "#38BDF8", barW);

  cols.addSpacer(14);

  const right = cols.addStack();
  right.layoutVertically();

  const planHdr = right.addText("📅 HEUTE");
  planHdr.textColor = new Color("#9CA3AF");
  planHdr.font = Font.boldSystemFont(10);
  right.addSpacer(4);

  if (d.todayPlan && d.todayPlan.length) {
    d.todayPlan.slice(0, 2).forEach((ev) => {
      const row = right.addText((ev.startTime ? ev.startTime + " " : "") + ev.title);
      row.textColor = Color.white();
      row.font = Font.systemFont(11);
      row.lineLimit = 1;
      right.addSpacer(2);
    });
  } else {
    const empty = right.addText("Kein Termin im Plan");
    empty.textColor = new Color("#6B7280");
    empty.font = Font.systemFont(11);
  }

  right.addSpacer();

  // Direkt-Buttons
  const btns = right.addStack();
  btns.layoutHorizontally();
  btns.spacing = 6;

  const foodBtn = btns.addStack();
  foodBtn.backgroundColor = new Color("#FF6B35");
  foodBtn.cornerRadius = 8;
  foodBtn.setPadding(5, 8, 5, 8);
  foodBtn.url = BASE + "/?open=ai-food";
  const foodTxt = foodBtn.addText("🍽️ +KI");
  foodTxt.textColor = Color.white();
  foodTxt.font = Font.boldSystemFont(11);

  const woBtn = btns.addStack();
  woBtn.backgroundColor = new Color("#2563EB");
  woBtn.cornerRadius = 8;
  woBtn.setPadding(5, 8, 5, 8);
  woBtn.url = BASE + "/?open=workout";
  const woTxt = woBtn.addText("🏋️");
  woTxt.textColor = Color.white();
  woTxt.font = Font.boldSystemFont(11);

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

function IosWidgetsCard({ notify }) {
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

          {/* 3. Kurzbefehl Wasser */}
          <div style={{ background: "#38BDF814", border: "1px solid #38BDF830", borderRadius: 12, padding: 12 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>3. Kurzbefehl „💧 +250 ml Wasser“ (1 Tipp ohne App-Start)</div>
            <div style={{ fontSize: 12, color: "var(--muted, #9CA3AF)", margin: "4px 0 8px" }}>
              Diesen Link in der Apple-App <b>Kurzbefehle</b> mit der Aktion „Inhalte von URL abrufen“ aufrufen.
            </div>
            <button
              onClick={() => copyText(waterQuickUrl, "Wasser-Kurzbefehl-Link")}
              style={{ background: "#0284C7", color: "#fff", border: "none", borderRadius: 8, padding: "8px 12px", fontWeight: 700, cursor: "pointer", fontSize: 12 }}
            >
              📋 Wasser-Link kopieren (+250 ml)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
