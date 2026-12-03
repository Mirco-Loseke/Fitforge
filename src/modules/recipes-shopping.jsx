// ─── Rezepte und Einkaufsliste (Tabs der Ernaehrungsseite) ───
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

// ─── Rezepte & Einkaufsliste (Tabs der Ernährungsseite) ──────────────────────
const SHOP_CATS = [
  ["🥦 Obst & Gemüse", /apfel|banane|beere|himbeer|mango|zitrone|avocado|tomate|gurke|paprika|zucchini|brokkoli|spinat|salat|karotte|möhre|zwiebel|knoblauch|kartoffel|süßkartoffel|champignon|pilz|kräuter|petersilie|schnittlauch|basilikum|ingwer|kohl|lauch|sellerie|obst|gemüse/],
  ["🥩 Fleisch & Fisch", /hähnchen|huhn|pute|rind|hack|steak|schwein|lachs|thunfisch|garnele|fisch|schinken|aufschnitt|wurst/],
  ["🥛 Milch & Eier", /milch|joghurt|quark|skyr|käse|feta|mozzarella|hüttenkäse|frischkäse|butter|sahne|ei\b|eier|sojadrink|haferdrink|tofu/],
  ["🍞 Brot & Getreide", /brot|toast|wrap|tortilla|haferflocken|reis|nudel|spaghetti|pasta|couscous|quinoa|mehl|müsli|reiswaffel/],
  ["🥫 Vorrat & Konserven", /dose|bohnen|kichererbsen|linsen|mais|passiert|gehackte tomaten|kokosmilch|erdnussbutter|honig|nüsse|mandel|chiasamen|samen|protein|pulver|tk\)|tk\b|tiefkühl/],
  ["🧂 Gewürze & Saucen", /salz|pfeffer|gewürz|curry|chili|paprikapulver|oregano|zimt|öl|essig|sojasauce|sauce|soße|senf|ketchup|teriyaki|salsa|brühe/],
  ["🥤 Getränke", /wasser|saft|cola|limo|kaffee|tee\b|drink|getränk/],
];
const shopCat = (name) => { const n = (name || "").toLowerCase(); return (SHOP_CATS.find(([, re]) => re.test(n)) || ["🛒 Sonstiges"])[0]; };
const shopKey = (name, unit) => `${(name || "").toLowerCase().replace(/\(.*?\)/g, "").trim()}|${unit || ""}`;
// Rezept (× Portionen) auf die Liste – gleiche Zutaten + gleiche Einheit werden addiert
const addRecipeToShopping = (list, recipe, portions) => {
  const out = list.map(i => ({ ...i }));
  (recipe.ingredients || []).forEach(ing => {
    const q = parseQty(ing.amount);
    const qty = q ? q.value * (q.count || 1) * portions : null;
    const unit = q ? q.unit : "";
    const key = shopKey(ing.name, unit);
    const ex = out.find(i => !i.checked && shopKey(i.name, i.unit) === key);
    if (ex && qty != null && ex.qty != null) { ex.qty = r1(ex.qty + qty); ex.sources = [...new Set([...(ex.sources || []), recipe.name])]; }
    else out.push({ id: Date.now() + Math.random(), name: ing.name, qty, unit, text: q ? null : (ing.amount || ""), cat: shopCat(ing.name), checked: false, sources: [recipe.name] });
  });
  return out;
};

function RecipesTab({ notify, isMobile, onEat, onShop }) {
  const [custom, setCustom] = useState(() => { try { return JSON.parse(localStorage.getItem("ff_recipes_custom") || "null") || (JSON.parse(localStorage.getItem("ff_recipes") || "[]").filter(r => r.id > 1000)); } catch (e) { return []; } });
  const [favs, setFavs] = useState(() => { try { const f = JSON.parse(localStorage.getItem("ff_recipe_favs") || "null"); if (f) return f; return DEFAULT_RECIPES.filter(r => localStorage.getItem(`ff_fav_recipe_${r.id}`) === "true").map(r => r.id); } catch (e) { return []; } });
  useEffect(() => { try { localStorage.setItem("ff_recipes_custom", JSON.stringify(custom)); } catch (e) {} }, [custom]);
  useEffect(() => { try { localStorage.setItem("ff_recipe_favs", JSON.stringify(favs)); } catch (e) {} }, [favs]);
  const all = [...DEFAULT_RECIPES, ...custom];
  const [q, setQ] = useState(""), [cat, setCat] = useState("Alle"), [tag, setTag] = useState(null), [sort, setSort] = useState("protein");
  const [sel, setSel] = useState(null), [portions, setPortions] = useState(1), [eatType, setEatType] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [nr, setNr] = useState({ name: "", category: "Mittagessen", time: "", kcal: "", protein: "", carbs: "", fat: "", ingredients: "", steps: "" });
  const TAGS = ["⭐ Favoriten", "High Protein", "Schnell", "Vegetarisch", "Vegan", "Low Carb", "Meal Prep"];
  const isVeg = r => (r.tags || []).some(t => /vegan|vegetar/i.test(t));
  const list = all.filter(r => {
    if (cat !== "Alle" && r.category !== cat) return false;
    if (tag === "⭐ Favoriten" && !favs.includes(r.id)) return false;
    if (tag === "Schnell" && !((r.time || 99) <= 15 || (r.tags || []).includes("Schnell"))) return false;
    if (tag === "Vegetarisch" && !isVeg(r)) return false;
    if (tag && !["⭐ Favoriten", "Schnell", "Vegetarisch"].includes(tag) && !(r.tags || []).some(t => t.toLowerCase() === tag.toLowerCase())) return false;
    const s = q.trim().toLowerCase();
    return !s || r.name.toLowerCase().includes(s) || (r.ingredients || []).some(i => (i.name || "").toLowerCase().includes(s)) || (r.tags || []).some(t => t.toLowerCase().includes(s));
  }).sort((a, b) => sort === "protein" ? (b.protein / Math.max(b.kcal, 1)) - (a.protein / Math.max(a.kcal, 1)) : sort === "kcal" ? a.kcal - b.kcal : sort === "time" ? (a.time || 99) - (b.time || 99) : 0);
  const toggleFav = (id) => setFavs(f => f.includes(id) ? f.filter(x => x !== id) : [...f, id]);
  const chip = (on, c = "#FF6B35") => ({ flexShrink: 0, padding: "7px 12px", borderRadius: 10, fontSize: 12, fontWeight: 700, cursor: "pointer", border: `1px solid ${on ? c : "rgba(255,255,255,0.08)"}`, background: on ? c + "22" : "rgba(255,255,255,0.03)", color: on ? c : "#999", whiteSpace: "nowrap" });

  if (sel) {
    const r = sel, col = CAT_COLORS[r.category] || "#FF6B35";
    return (
      <div className="fadeIn">
        <button style={{ ...s.backBtn, marginBottom: 12 }} onClick={() => { setSel(null); setEatType(null); }}>← Alle Rezepte</button>
        <div style={{ ...s.card, padding: 0, overflow: "hidden" }}>
          <div style={{ background: `linear-gradient(135deg,${col}33,rgba(10,10,15,0.6))`, padding: isMobile ? 18 : 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ background: col, color: "#000", borderRadius: 7, padding: "3px 10px", fontSize: 10, fontWeight: 800, alignSelf: "flex-start" }}>{r.category}</span>
              <button onClick={() => toggleFav(r.id)} style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: favs.includes(r.id) ? "#FFD166" : "#555", padding: 0 }}>{favs.includes(r.id) ? "★" : "☆"}</button>
            </div>
            <h2 style={{ fontFamily: "'DM Sans',sans-serif", fontSize: isMobile ? 22 : 26, fontWeight: 800, margin: "10px 0 6px" }}>{r.name}</h2>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{(r.tags || []).map(t => <span key={t} style={{ fontSize: 10, background: "rgba(255,255,255,0.07)", borderRadius: 6, padding: "2px 8px", color: "#aaa" }}>{t}</span>)}</div>
          </div>
          <div style={{ padding: isMobile ? 16 : 24 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 13, color: "#aaa" }}>⏱ {r.time} Min</span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12, color: "#888" }}>Portionen</span>
                <button style={chip(false)} onClick={() => setPortions(p => Math.max(1, p - 1))}>−</button>
                <span style={{ fontWeight: 900, minWidth: 18, textAlign: "center" }}>{portions}</span>
                <button style={chip(false)} onClick={() => setPortions(p => Math.min(12, p + 1))}>+</button>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 8, marginBottom: 18 }}>
              {[["kcal", r.kcal, "#FF6B35", ""], ["Protein", r.protein, "#00D9C0", " g"], ["KH", r.carbs, "#FFD166", " g"], ["Fett", r.fat, "#A78BFA", " g"]].map(([l, v, c, u]) => (
                <div key={l} style={{ background: "rgba(0,0,0,0.25)", borderRadius: 12, padding: "10px 4px", textAlign: "center" }}>
                  <div style={{ fontWeight: 900, color: c, fontSize: 17 }}>{Math.round((v || 0) * portions)}{u}</div><div style={{ fontSize: 10, color: "#777" }}>{l}{portions > 1 ? " gesamt" : ""}</div>
                </div>))}
            </div>
            <h3 style={{ ...s.secTitle, fontSize: 16, marginBottom: 10 }}>Zutaten</h3>
            <div style={{ background: "rgba(255,255,255,0.02)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.05)", marginBottom: 18 }}>
              {(r.ingredients || []).map((ing, i) => { const qq = parseQty(ing.amount); return (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "10px 14px", borderTop: i ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                  <span style={{ fontSize: 14 }}>{ing.name}</span>
                  <span style={{ fontSize: 13, color: "#FF8C60", fontWeight: 700, whiteSpace: "nowrap" }}>{qq ? fmtAmount(qq.value * (qq.count || 1) * portions, qq.unit) : ing.amount}</span>
                </div>); })}
            </div>
            <h3 style={{ ...s.secTitle, fontSize: 16, marginBottom: 10 }}>Zubereitung</h3>
            {(r.steps || []).map((st, i) => (
              <div key={i} style={{ display: "flex", gap: 12, marginBottom: 12 }}>
                <div style={{ width: 24, height: 24, borderRadius: 12, background: "#FF6B35", color: "#fff", fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
                <div style={{ fontSize: 14, lineHeight: 1.55, color: "#ddd" }}>{st}</div>
              </div>))}
            {eatType !== null ? (
              <div style={{ marginTop: 16, padding: 12, borderRadius: 14, background: "rgba(0,217,192,0.07)", border: "1px solid rgba(0,217,192,0.25)" }}>
                <div style={{ fontSize: 12, color: "#aaa", marginBottom: 8 }}>Als welche Mahlzeit eintragen? ({portions} Portion{portions > 1 ? "en" : ""})</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{MEAL_GROUPS.map(g => <button key={g} style={chip(false, "#00D9C0")} onClick={() => { onEat(r, portions, g); setEatType(null); }}>{g}</button>)}</div>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 10, marginTop: 16, flexDirection: isMobile ? "column" : "row" }}>
                <button style={{ ...s.primaryBtn, flex: 1, justifyContent: "center" }} onClick={() => setEatType(mealTypeByTime())}>🍽️ Heute essen</button>
                <button style={{ ...s.secBtn, flex: 1, justifyContent: "center" }} onClick={() => onShop(r, portions)}>🛒 Auf die Einkaufsliste</button>
                {r.id > 1000 && <button style={{ ...s.secBtn, color: "#EF476F", borderColor: "rgba(239,71,111,0.4)", justifyContent: "center" }} onClick={() => { if (confirm("Rezept löschen?")) { setCustom(c => c.filter(x => x.id !== r.id)); setSel(null); notify("Rezept gelöscht"); } }}>🗑</button>}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const saveNew = () => {
    if (!nr.name.trim()) return notify("Name fehlt", "error");
    const ingredients = nr.ingredients.split("\n").map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^([\d.,½¼¾]+\s*[a-zA-ZäöüÄÖÜ]*)\s+(.+)$/); return m ? { name: m[2], amount: m[1] } : { name: l, amount: "" }; });
    setCustom(c => [...c, { id: Date.now(), name: nr.name.trim(), category: nr.category, time: parseInt(nr.time) || 0, kcal: parseInt(nr.kcal) || 0, protein: parseInt(nr.protein) || 0, carbs: parseInt(nr.carbs) || 0, fat: parseInt(nr.fat) || 0, ingredients, steps: nr.steps.split("\n").map(x => x.trim()).filter(Boolean), tags: ["Eigenes Rezept"] }]);
    setShowNew(false); setNr({ name: "", category: "Mittagessen", time: "", kcal: "", protein: "", carbs: "", fat: "", ingredients: "", steps: "" });
    notify("Rezept gespeichert 🍽️");
  };

  return (
    <div className="fadeIn">
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <input style={{ ...s.inp, flex: 1, margin: 0, fontSize: 16, minWidth: 0 }} placeholder="Rezept oder Zutat suchen…" value={q} onChange={e => setQ(e.target.value)} />
        <select value={sort} onChange={e => setSort(e.target.value)} style={{ ...s.inp, margin: 0, width: isMobile ? 118 : 160, fontSize: 13 }}>
          <option value="protein">Meist Protein</option><option value="kcal">Wenig kcal</option><option value="time">Schnellste</option><option value="none">Standard</option>
        </select>
      </div>
      <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 6, marginBottom: 4, scrollbarWidth: "none" }}>
        {["Alle", "Frühstück", "Mittagessen", "Abendessen", "Snack"].map(c => <button key={c} style={chip(cat === c, CAT_COLORS[c] || "#FF6B35")} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 10, marginBottom: 6, scrollbarWidth: "none" }}>
        {TAGS.map(t => <button key={t} style={chip(tag === t, "#A78BFA")} onClick={() => setTag(x => x === t ? null : t)}>{t}</button>)}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: "#777" }}>{list.length} Rezepte</span>
        <button style={{ ...s.secBtn, padding: "6px 12px", fontSize: 12 }} onClick={() => setShowNew(o => !o)}>{showNew ? "Abbrechen" : "+ Eigenes Rezept"}</button>
      </div>
      {showNew && <div style={{ ...s.card, padding: 16, marginBottom: 14 }} className="fadeIn">
        <input style={{ ...s.inp, fontSize: 16 }} placeholder="Name" value={nr.name} onChange={e => setNr(x => ({ ...x, name: e.target.value }))} />
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr)", gap: 8, margin: "8px 0" }}>
          <select style={s.inp} value={nr.category} onChange={e => setNr(x => ({ ...x, category: e.target.value }))}>{["Frühstück", "Mittagessen", "Abendessen", "Snack"].map(c => <option key={c}>{c}</option>)}</select>
          <input style={s.inp} inputMode="numeric" placeholder="Min" value={nr.time} onChange={e => setNr(x => ({ ...x, time: e.target.value }))} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 8, marginBottom: 8 }}>
          {[["kcal", "kcal"], ["protein", "Protein"], ["carbs", "KH"], ["fat", "Fett"]].map(([k, l]) => <input key={k} style={s.inp} inputMode="numeric" placeholder={l} value={nr[k]} onChange={e => setNr(x => ({ ...x, [k]: e.target.value }))} />)}
        </div>
        <textarea style={{ ...s.inp, minHeight: 80, fontSize: 14 }} placeholder={"Zutaten, eine pro Zeile:\n200g Hähnchenbrust\n1 Stück Paprika"} value={nr.ingredients} onChange={e => setNr(x => ({ ...x, ingredients: e.target.value }))} />
        <textarea style={{ ...s.inp, minHeight: 70, fontSize: 14, marginTop: 8 }} placeholder="Zubereitung, ein Schritt pro Zeile" value={nr.steps} onChange={e => setNr(x => ({ ...x, steps: e.target.value }))} />
        <button style={{ ...s.primaryBtn, width: "100%", justifyContent: "center", marginTop: 10 }} onClick={saveNew}>Speichern</button>
      </div>}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "minmax(0,1fr)" : "repeat(auto-fill,minmax(260px,1fr))", gap: 12 }}>
        {list.map(r => { const col = CAT_COLORS[r.category] || "#FF6B35"; const dens = Math.round(r.protein / Math.max(r.kcal, 1) * 1000) / 10; return (
          <div key={r.id} onClick={() => { setSel(r); setPortions(1); }} className="hoverCard" style={{ cursor: "pointer", borderRadius: 16, overflow: "hidden", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ padding: 14, background: `linear-gradient(135deg,${col}22,transparent)` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: "#F0EDE8", lineHeight: 1.3 }}>{r.name}</div>
                <button onClick={e => { e.stopPropagation(); toggleFav(r.id); }} style={{ background: "none", border: "none", fontSize: 18, color: favs.includes(r.id) ? "#FFD166" : "#444", cursor: "pointer", padding: 0 }}>{favs.includes(r.id) ? "★" : "☆"}</button>
              </div>
              <div style={{ display: "flex", gap: 10, fontSize: 12, marginTop: 8, flexWrap: "wrap" }}>
                <span style={{ color: "#FF6B35", fontWeight: 800 }}>{r.kcal} kcal</span>
                <span style={{ color: "#00D9C0", fontWeight: 800 }}>{r.protein} g P</span>
                <span style={{ color: "#888" }}>⏱ {r.time} Min</span>
                {dens >= 8 && <span style={{ color: "#00D9C0", background: "rgba(0,217,192,0.1)", borderRadius: 6, padding: "0 6px", fontSize: 10, fontWeight: 800 }}>💪 {dens} g/100 kcal</span>}
              </div>
            </div>
            <div style={{ padding: "8px 14px 12px", fontSize: 11, color: "#666", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{(r.ingredients || []).map(i => i.name).join(" · ")}</div>
          </div>); })}
      </div>
      {!list.length && <div style={{ textAlign: "center", padding: 40, color: "#555" }}>🥣 Keine passenden Rezepte – Filter lockern?</div>}
    </div>
  );
}

function ShoppingTab({ list, setList, notify, isMobile }) {
  const [input, setInput] = useState("");
  const open = list.filter(i => !i.checked), done = list.filter(i => i.checked);
  const groups = {}; open.forEach(i => { (groups[i.cat || "🛒 Sonstiges"] = groups[i.cat || "🛒 Sonstiges"] || []).push(i); });
  const order = [...SHOP_CATS.map(c => c[0]), "🛒 Sonstiges"];
  const label = (i) => i.qty != null ? fmtAmount(i.qty, i.unit) : (i.text || "");
  const add = () => {
    const t = input.trim(); if (!t) return;
    const m = t.match(/^([\d.,½¼¾]+\s*[a-zA-ZäöüÄÖÜ]*)\s+(.+)$/); const q = m ? parseQty(m[1]) : null; const name = m ? m[2] : t;
    setList(l => [...l, { id: Date.now() + Math.random(), name, qty: q ? q.value * (q.count || 1) : null, unit: q ? q.unit : "", text: q ? null : "", cat: shopCat(name), checked: false, sources: [] }]);
    setInput("");
  };
  const share = async () => {
    const txt = "🛒 Einkaufsliste\n" + order.filter(c => groups[c]).map(c => `\n${c}\n` + groups[c].map(i => `☐ ${i.name}${label(i) ? " – " + label(i) : ""}`).join("\n")).join("\n");
    try { if (navigator.share) await navigator.share({ title: "Einkaufsliste", text: txt }); else { await navigator.clipboard.writeText(txt); notify("Liste kopiert 📋"); } } catch (e) {}
  };
  const row = (i) => (
    <div key={i.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderTop: "1px solid rgba(255,255,255,0.04)", cursor: "pointer", opacity: i.checked ? 0.45 : 1 }} onClick={() => setList(l => l.map(x => x.id === i.id ? { ...x, checked: !x.checked } : x))}>
      <div style={{ width: 22, height: 22, borderRadius: 7, border: `2px solid ${i.checked ? "#06D6A0" : "rgba(255,255,255,0.2)"}`, background: i.checked ? "#06D6A0" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i.checked && <svg width="11" height="11" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="4"><path d="M5 13l4 4L19 7" /></svg>}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 600, textDecoration: i.checked ? "line-through" : "none" }}>{i.name}</div>
        {(i.sources || []).length > 0 && <div style={{ fontSize: 10, color: "#666", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>für {i.sources.join(", ")}</div>}
      </div>
      <span style={{ fontSize: 13, color: "#FF8C60", fontWeight: 700, whiteSpace: "nowrap" }}>{label(i)}</span>
      <button aria-label="Entfernen" onClick={e => { e.stopPropagation(); setList(l => l.filter(x => x.id !== i.id)); }} style={{ background: "none", border: "none", color: "#555", cursor: "pointer", padding: 4, display: "flex" }}>{IC.x}</button>
    </div>
  );
  return (
    <div className="fadeIn">
      <form onSubmit={e => { e.preventDefault(); add(); }} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input style={{ ...s.inp, flex: 1, margin: 0, fontSize: 16, minWidth: 0 }} value={input} onChange={e => setInput(e.target.value)} placeholder="Hinzufügen, z. B. „2 l Milch“" enterKeyHint="done" />
        <button type="submit" style={{ ...s.primaryBtn, padding: "0 16px" }}>{IC.plus}</button>
      </form>
      <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
        <span style={{ fontSize: 12, color: "#777", alignSelf: "center", flex: 1 }}>{open.length} offen · {done.length} erledigt</span>
        {list.length > 0 && <button style={{ ...s.secBtn, padding: "6px 12px", fontSize: 12 }} onClick={share}>📤 Teilen</button>}
        {done.length > 0 && <button style={{ ...s.secBtn, padding: "6px 12px", fontSize: 12 }} onClick={() => setList(l => l.filter(i => !i.checked))}>Erledigte entfernen</button>}
        {list.length > 0 && <button style={{ ...s.secBtn, padding: "6px 12px", fontSize: 12, color: "#EF476F" }} onClick={() => { if (confirm("Ganze Liste leeren?")) setList([]); }}>Leeren</button>}
      </div>
      {order.filter(c => groups[c]).map(c => (
        <div key={c} style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#aaa", margin: "0 0 6px 4px" }}>{c}</div>
          <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 14, overflow: "hidden" }}>{groups[c].map(row)}</div>
        </div>))}
      {done.length > 0 && <div style={{ marginTop: 6 }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: "#666", margin: "0 0 6px 4px" }}>✅ Im Wagen</div>
        <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 14, overflow: "hidden" }}>{done.map(row)}</div>
      </div>}
      {!list.length && <div style={{ textAlign: "center", padding: "44px 20px", color: "#555", background: "rgba(255,255,255,0.02)", borderRadius: 16, border: "1px solid rgba(255,255,255,0.06)" }}><div style={{ fontSize: 36, marginBottom: 10 }}>🛒</div><div style={{ fontSize: 13 }}>Liste leer. Füge Zutaten aus einem Rezept hinzu oder tippe oben einen Artikel ein.</div></div>}
    </div>
  );
}
