// ─── Verlauf: Trainingshistorie, Übungs-Fortschritt, Dropdown FFSelect ───
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

// Generisches, gestyltes Dropdown (statt nativem <select>) im App-Design
function FFSelect({ value, onChange, options, width, accent = "#FF6B35" }) {
  const [open, setOpen] = useState(false);
  const sel = options.find(o => o.value === value) || options[0];
  const active = sel.value !== "all";
  const color = sel.color || accent;
  return (
    <div style={{ position: "relative", width: width || "auto", minWidth: 130 }}>
      <button type="button" onClick={() => setOpen(o => !o)} style={{
        display: "flex", alignItems: "center", gap: 8, width: "100%",
        padding: "9px 32px 9px 12px", borderRadius: 12, cursor: "pointer",
        fontFamily: "'DM Sans',sans-serif", fontWeight: 700, fontSize: 12, textAlign: "left",
        background: active ? `linear-gradient(135deg, ${color}1A 0%, rgba(18,18,24,0.6) 100%)` : "rgba(255,255,255,0.04)",
        border: `1px solid ${active ? color : "rgba(255,255,255,0.1)"}`,
        color: active ? color : "#aaa",
        appearance: "none", WebkitAppearance: "none",
        boxShadow: open ? `inset 0 1px 0 rgba(255,255,255,0.06), 0 0 0 3px ${color}20` : "inset 0 1px 0 rgba(255,255,255,0.06)",
        transition: "border-color 0.2s, background 0.2s, box-shadow 0.2s"
      }}>
        {sel.dot && <span style={{ width: 8, height: 8, borderRadius: "50%", background: sel.dot, flexShrink: 0 }}/>}
        {sel.icon && <span style={{ flexShrink: 0 }}>{sel.icon}</span>}
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sel.label}</span>
        <span style={{ position: "absolute", right: 10, top: "50%", transform: open ? "translateY(-50%) rotate(180deg)" : "translateY(-50%)", transition: "transform 0.2s", display: "flex", pointerEvents: "none" }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={active ? color : "#666"} strokeWidth="2.2"><path d="M6 9l6 6 6-6"/></svg>
        </span>
      </button>
      {open && <>
        <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={() => setOpen(false)}/>
        <div className="dropIn" style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, minWidth: "100%", width: "max-content", maxWidth: 280, zIndex: 41, background: "#16161A", border: "1px solid #1E1E24", borderRadius: 12, overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.6)", maxHeight: 280, overflowY: "auto" }}>
          {options.map((o, i) => (
            <div key={o.value} className="dropdownOptRow" style={{
              display: "flex", alignItems: "center", gap: 9, padding: "10px 13px", cursor: "pointer",
              fontSize: 12, fontWeight: 600,
              color: value === o.value ? (o.color || accent) : "#aaa",
              background: value === o.value ? `${o.color || accent}10` : "transparent",
              borderTop: i > 0 ? "1px solid rgba(255,255,255,0.06)" : "none"
            }} onClick={() => { onChange(o.value); setOpen(false); }}>
              {o.dot && <span style={{ width: 8, height: 8, borderRadius: "50%", background: o.dot, flexShrink: 0 }}/>}
              {o.icon && <span style={{ fontSize: 14, flexShrink: 0 }}>{o.icon}</span>}
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{o.label}</span>
              {value === o.value && <span style={{ color: o.color || accent, display: "flex", flexShrink: 0 }}>{IC.check}</span>}
            </div>
          ))}
        </div>
      </>}
    </div>
  );
}

// Fortschrittskurve einer Übung über alle Trainings (Max-Gewicht, Volumen, e1RM)
function ExerciseProgressModal({ name, workouts, onClose, isMobile }) {
  const [metric, setMetric] = useState("max");
  const points = React.useMemo(() => {
    const res = [];
    [...workouts].sort((a, b) => new Date(a.date) - new Date(b.date)).forEach(w => {
      (w.exercises || []).forEach(ex => {
        if (ex.isHiit || ex.name !== name) return;
        let maxW = 0, vol = 0, e1rm = 0;
        (ex.sets || []).forEach(st => {
          if (st.done === false) return;
          const wt = parseFloat(st.weight) || 0, reps = parseInt(st.reps) || 0;
          if (wt > maxW) maxW = wt;
          vol += wt * reps;
          const est = reps > 0 ? wt * (1 + reps / 30) : wt;
          if (est > e1rm) e1rm = est;
        });
        if (maxW > 0 || vol > 0) res.push({ date: w.date, max: maxW, vol, e1rm: Math.round(e1rm * 10) / 10 });
      });
    });
    return res.slice(-20);
  }, [name, workouts]);

  const METRICS = [["max", "Max-Gewicht", "kg", "#FF6B35"], ["vol", "Volumen", "kg", "#A78BFA"], ["e1rm", "e1RM", "kg", "#FFD166"]];
  const [, mLabel, mUnit, mColor] = METRICS.find(m => m[0] === metric);
  const vals = points.map(p => p[metric]);
  const vMax = Math.max(1, ...vals), vMin = Math.min(...vals, vMax);
  const W = 320, H = 150, L = 10, R = 310, T = 14, B = 122;
  const X = i => points.length > 1 ? L + (i / (points.length - 1)) * (R - L) : (L + R) / 2;
  const Y = v => B - ((v - vMin * 0.9) / Math.max(1, vMax - vMin * 0.9)) * (B - T);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${X(i).toFixed(1)},${Y(p[metric]).toFixed(1)}`).join(" ");
  const first = vals[0] || 0, last = vals[vals.length - 1] || 0;
  const delta = first > 0 ? Math.round((last - first) / first * 100) : null;

  return (
    <Overlay onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="dropIn" style={{ ...s.modal, maxWidth: 480, maxHeight: "85vh", overflowY: "auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <h3 style={{ ...s.modalTitle, margin: 0, fontSize: 17 }}>📈 {name}</h3>
          <button style={{ background: "transparent", border: "none", color: "#666", cursor: "pointer" }} onClick={onClose}>{IC.x}</button>
        </div>
        <div style={{ fontSize: 11, color: "#666", marginBottom: 14 }}>{points.length} Trainings mit dieser Übung{delta !== null && delta !== 0 && <> · <b style={{ color: delta > 0 ? "#06D6A0" : "#EF476F" }}>{delta > 0 ? "▲ +" : "▼ "}{delta}%</b> seit dem ersten Eintrag</>}</div>
        <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
          {METRICS.map(([key, label, , color]) => (
            <button key={key} onClick={() => setMetric(key)} style={{ flex: 1, padding: "7px 0", borderRadius: 10, cursor: "pointer", fontSize: 11, fontWeight: 800, background: metric === key ? `${color}1F` : "rgba(255,255,255,0.03)", border: `1px solid ${metric === key ? color : "rgba(255,255,255,0.08)"}`, color: metric === key ? color : "#888", transition: "all 0.2s" }}>{label}</button>
          ))}
        </div>
        {points.length < 2 ? (
          <div style={{ textAlign: "center", padding: "30px 0", color: "#666", fontSize: 13, fontStyle: "italic" }}>Noch nicht genug Daten – mindestens 2 Trainings mit dieser Übung nötig.</div>
        ) : (
          <>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
              <defs>
                <linearGradient id="exProgFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={mColor} stopOpacity="0.25" />
                  <stop offset="100%" stopColor={mColor} stopOpacity="0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75].map(f => <line key={f} x1={L} y1={T + (B - T) * f} x2={R} y2={T + (B - T) * f} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />)}
              <path d={`${path} L${X(points.length - 1).toFixed(1)},${B} L${X(0).toFixed(1)},${B} Z`} fill="url(#exProgFill)" className="fadeIn" />
              <path className="lineDraw" pathLength="1" d={path} fill="none" stroke={mColor} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 4px ${mColor}70)` }} />
              {points.map((p, i) => (
                <g key={i}>
                  <circle cx={X(i)} cy={Y(p[metric])} r="3" fill={mColor} className="fadeIn">
                    <title>{`${new Date(p.date).toLocaleDateString("de-DE")}: ${p[metric]} ${mUnit}`}</title>
                  </circle>
                  {(i === 0 || i === points.length - 1 || p[metric] === vMax) && (
                    <text x={X(i)} y={Y(p[metric]) - 7} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"} fontSize="8" fontWeight="800" fill={p[metric] === vMax ? "#FFD166" : "#888"}>{p[metric]}</text>
                  )}
                </g>
              ))}
              {points.map((p, i) => (points.length <= 8 || i % Math.ceil(points.length / 6) === 0 || i === points.length - 1) ? (
                <text key={"d" + i} x={X(i)} y={H - 8} textAnchor="middle" fontSize="7" fill="#555">{new Date(p.date).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}</text>
              ) : null)}
            </svg>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, fontSize: 11 }}>
              <span style={{ color: "#666" }}>Best: <b style={{ color: "#FFD166" }}>{vMax} {mUnit}</b></span>
              <span style={{ color: "#666" }}>Zuletzt: <b style={{ color: mColor }}>{last} {mUnit}</b></span>
            </div>
          </>
        )}
      </div>
    </Overlay>
  );
}

function History({data,setData,selWO,setSelWO,notify,library,setWeeklyReport,isMobile,challenges}){

  const [addToChallengeWO, setAddToChallengeWO] = useState(null);

  const handleAssignToChallenge = async (challengeId) => {
    const w = addToChallengeWO;
    if (!w) return;
    const uid = getUid();
    
    try {
      const challengeRef = window.firebaseDoc(window.firebaseDb, "challenges", challengeId);
      const snap = await challengeRef.get();
      if (!snap.exists) {
        notify("Diese Challenge existiert nicht mehr.", "error");
        return;
      }
      
      const freshData = snap.data();
      const processed = freshData.processedWorkouts || [];
      if (processed.includes(w.id)) {
        notify("Dieses Training wurde dieser Challenge bereits gutgeschrieben!", "error");
        setAddToChallengeWO(null);
        return;
      }
      
      let contribution = 0;
      if (freshData.type === "workouts") {
        contribution = 1;
      } else if (freshData.type === "weight") {
        contribution = (w.exercises||[]).reduce((a,e) => {
          if (e.isHiit) return a; 
          return a + (e.sets||[]).reduce((b,s) => b + (s.done !== false ? (parseFloat(s.weight)||0) * (parseInt(s.reps)||0) : 0), 0);
        }, 0);
      } else if (freshData.type === "km") {
        contribution = (w.exercises||[]).reduce((a,e) => a + (e.sets||[]).reduce((b,s) => b + (parseFloat(s.km)||0), 0), 0);
      } else if (freshData.type === "hiit") {
        contribution = w.hiitMode ? 1 : 0;
      } else if (freshData.type === "sets") {
        contribution = w.hiitMode ? 0 : (w.exercises||[]).reduce((a,e) => a + (e.sets||[]).filter(s => s.done !== false).length, 0);
      } else if (freshData.type === "stretch") {
        const plan = data.plans.find(p => p.id === w.planId);
        const isStretch = (plan && (plan.types || []).some(t => t === "Mobility / Dehnen" || t === "Stretching / Dehnen" || t === "Mobility / Beweglichkeit")) || /dehnen|stretching|mobility/i.test(plan?.name || "") || /dehnen|stretching|mobility/i.test(w.name || "");
        contribution = isStretch ? 1 : 0;
      }
      
      if (contribution <= 0) {
        notify("Dieses Training enthält keine relevanten Werte für diese Challenge.", "warning");
        setAddToChallengeWO(null);
        return;
      }
      
      const progress = { ...(freshData.progress || {}) };
      const currentProgress = progress[uid] || 0;
      progress[uid] = currentProgress + contribution;
      
      const currentValue = Object.values(progress).reduce((a, b) => a + b, 0);
      const processedWorkouts = [...processed, w.id];
      const progressLog = [...(freshData.progressLog || []), { date: w.date || todayStr(), uid, amount: contribution, ts: Date.now() }];

      let status = freshData.status || "active";
      let winner = freshData.winner || null;
      if (freshData.mode === "race") {
        if (status === "active" && progress[uid] >= freshData.targetValue) {
          status = "completed";
          winner = uid;
        }
      } else if (currentValue >= freshData.targetValue) {
        status = "completed";
      }

      await challengeRef.update({
        progress,
        currentValue,
        status,
        processedWorkouts,
        progressLog,
        ...(winner ? { winner } : {})
      });
      
      const unitLabel = freshData.type === "km" ? "km" : freshData.type === "weight" ? "kg" : freshData.type === "sets" ? "Sätze" : freshData.type === "hiit" ? "HIIT-Trainings" : freshData.type === "stretch" ? "Dehn-Trainings" : "Trainings";
      notify(`+${contribution} ${unitLabel} erfolgreich zu „${freshData.title}“ hinzugefügt! 🏆`);
      setAddToChallengeWO(null);
    } catch(e) {
      notify(`Fehler beim Hinzufügen zur Challenge: ${e.message}`, "error");
    }
  };

  const sorted=[...data.workouts].sort((a,b)=>new Date(b.date)-new Date(a.date));
  const del=id=>{
    // Ausgelagerte GPS-Strecken des Trainings mit entfernen (sonst verwaiste Dokumente)
    const wo=data.workouts.find(w=>w.id===id);
    (wo?.exercises||[]).forEach(ex=>{const ref=ex.sets?.[0]?.routeRef;if(ref&&window.firebaseDb)window.firebaseDoc(window.firebaseDb,"fitforge",ref).delete().catch(()=>{});});
    setData(d=>({...d,workouts:d.workouts.filter(w=>w.id!==id),deletedWorkoutIds:[...(d.deletedWorkoutIds||[]),id]}));setSelWO(null);notify("Training gelöscht");};
  const [compMode, setCompMode] = useState(false);
  const [compSel, setCompSel] = useState([]);
  const [showComp, setShowComp] = useState(false);
  const [filters, setFilters] = useState({plan:"all", type:"all", range:"all", search:""});
  const [exGraph, setExGraph] = useState(null);

  const woVol = w => (w.exercises||[]).reduce((a,e) => {
    if (e.isHiit) return a;
    return a + (e.sets||[]).reduce((b,st) => b + (st.done !== false ? (parseFloat(st.weight)||0) * (parseInt(st.reps)||0) : 0), 0);
  }, 0);

  const typeOptions = React.useMemo(() => {
    const set = new Set(data.plans.flatMap(p => p.types || []));
    return [...set].sort();
  }, [data.plans]);

  const activeFilterCount = (filters.plan!=="all"?1:0)+(filters.type!=="all"?1:0)+(filters.range!=="all"?1:0)+(filters.search.trim()?1:0);

  const filtered = sorted.filter(w => {
    if (filters.plan !== "all" && w.planId !== filters.plan) return false;
    if (filters.type !== "all") {
      if (filters.type === "__hiit") { if (!w.hiitMode) return false; }
      else {
        const plan = data.plans.find(p => p.id === w.planId);
        if (!((plan?.types) || []).includes(filters.type)) return false;
      }
    }
    if (filters.range !== "all") {
      const days = parseInt(filters.range);
      if (new Date(w.date) < new Date(Date.now() - days * 86400000)) return false;
    }
    if (filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      const inName = (w.name || "").toLowerCase().includes(q);
      const inEx = (w.exercises || []).some(e => (e.name || "").toLowerCase().includes(q));
      if (!inName && !inEx) return false;
    }
    return true;
  });
  
  const getWeekNumber = (d) => {
    const t = new Date(d.getTime());
    t.setHours(0, 0, 0, 0);
    t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
    const s = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil((((t - s) / 864e5) + 1) / 7);
  };
  
  const getWeekRange = (d) => {
    const t = new Date(d.getTime());
    const day = t.getDay() || 7;
    const mon = new Date(t.getTime());
    mon.setDate(t.getDate() - day + 1);
    const sun = new Date(t.getTime());
    sun.setDate(t.getDate() - day + 7);
    return `${mon.toLocaleDateString("de-DE", {day:"2-digit", month:"2-digit"})} - ${sun.toLocaleDateString("de-DE", {day:"2-digit", month:"2-digit"})}`;
  };

  const grouped = filtered.reduce((acc, w) => {
    const d = new Date(w.date);
    const wn = getWeekNumber(d);
    const yr = d.getFullYear();
    const key = `${yr}-W${wn}`;
    if (!acc[key]) acc[key] = { wn, yr, dateRange: getWeekRange(d), workouts: [] };
    acc[key].workouts.push(w);
    return acc;
  }, {});

  if(selWO){
    const w=data.workouts.find(x=>x.id===selWO);
    if(!w){setSelWO(null);return null;}
    const plan=data.plans.find(p=>p.id===w.planId);
    const vol = (w.exercises||[]).reduce((a,e) => {
      if (e.isHiit) return a; 
      return a + (e.sets||[]).reduce((b,s) => b + (s.done !== false ? (parseFloat(s.weight)||0) * (parseInt(s.reps)||0) : 0), 0);
    }, 0);
    const wKcal = (w.exercises||[]).reduce((a,e) => a + (e.sets||[]).reduce((b,s) => b + (parseFloat(s.kcal)||0), 0), 0);
    const wKm = (w.exercises||[]).reduce((a,e) => a + (e.sets||[]).reduce((b,s) => b + (parseFloat(s.km)||0), 0), 0);

    return(
      <div style={selWO?{...s.page,paddingTop:20}:{...s.page}} className="fadeIn">
        <button style={{...s.backBtn, marginBottom:12}} onClick={()=>setSelWO(null)}>← Zurück</button>
        <div style={{...s.wDetail, borderTop: `6px solid ${plan?.color || "rgba(255,255,255,0.1)"}`, position: "relative", marginTop:0}}>
          {plan && <div style={{position:"absolute", top:0, left:20, background:plan.color, padding:"4px 12px", borderRadius:"0 0 10px 10px", fontSize:10, fontWeight:900, color:"#000", textTransform:"uppercase"}}>{plan.name}</div>}
          {w.photo&&<img src={w.photo} alt="w" style={{width:"100%",height:210,objectFit:"cover",borderRadius:13,marginBottom:18}}/>}
          <div style={{display:"flex",justifyContent:"flex-end",gap:8,alignItems:"flex-start",marginBottom:10, flexWrap: "wrap"}}>
            {vol > 0 && <div style={{fontSize:11,fontWeight:800,color:"#A78BFA",background:"#A78BFA15",padding:"4px 10px",borderRadius:8}}>{vol}kg Volumen</div>}
            {wKcal > 0 && <div style={{fontSize:11,fontWeight:800,color:"#FF6B6B",background:"#FF6B6B15",padding:"4px 10px",borderRadius:8}}>{wKcal} kcal</div>}
            {wKm > 0 && <div style={{fontSize:11,fontWeight:800,color:"#4CC9F0",background:"#4CC9F015",padding:"4px 10px",borderRadius:8}}>{wKm.toFixed(1)} km</div>}
          </div>


          <div style={{color:"#888",fontSize:13,display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18,flexWrap:"wrap",gap:10}}>
            <span>📅 {new Date(w.date).toLocaleDateString("de-DE",{weekday:"long",day:"numeric",month:"long"})}</span>
            <button 
              style={{...s.secBtn, padding:"6px 12px", fontSize:12, borderColor:"#FFD166", color:"#FFD166", display:"flex", alignItems:"center", gap:6, background:"rgba(255,209,102,0.15)", textShadow:"0 0 10px rgba(255,209,102,0.3)"}} 
              onClick={() => setAddToChallengeWO(w)}
            >
              🏆 Zu Challenge hinzufügen
            </button>
            <button style={{...s.secBtn, padding:"6px 12px", fontSize:12, borderColor:"rgba(167,139,250,0.45)", color:"#A78BFA", background:"rgba(167,139,250,0.08)"}} onClick={()=>window.ffOpenAI?.({autoSend:true, task:"analyze", prompt:`Analysiere mein Training "${w.name}" vom ${w.date} (id ${w.id}) im Vergleich zu früheren Einheiten.`})}>✨ Analysieren</button>
          </div>
          
          <div style={{display:"flex",background:"rgba(255,255,255,0.03)",borderRadius:16,overflow:"hidden",marginBottom:26,border:"1px solid rgba(255,255,255,0.07)"}}>
            {[
              [`${w.duration} min`, "Dauer", "#FF6B35"],
              [(w.exercises||[]).length, "Übungen", "#00D9C0"],
              [w.source==="apple_watch" ? "⌚ Watch" : w.hiitMode ? "HIIT" : "Klassik", "Modus", "#FFD166"],
              [`${w.startTime||"--:--"} - ${w.endTime||"--:--"}`, "Zeit", "#F0EDE8"]
            ].map(([v,l,c],i)=>(
              <div key={i} style={{flex:1,padding:isMobile?10:14,textAlign:"center",borderRight:i<3?"1px solid rgba(255,255,255,0.06)":"none"}}>
                <div style={{fontFamily:"'DM Sans',sans-serif",fontSize:isMobile?14:18,fontWeight:800,color:c}}>{v}</div>
                <div style={{fontSize:9,color:"#666",marginTop:4}}>{l}</div>
              </div>
            ))}
          </div>
          
          {w.note&&<div style={{color:"#aaa",fontStyle:"italic",fontSize:14,marginBottom:22,padding:16,background:"rgba(255,255,255,0.03)",borderRadius:14,border:"1px solid rgba(255,255,255,0.07)"}}>„{w.note}"</div>}

          {w.health && (()=>{
            const h=w.health;
            const pace = h.km>0 && w.duration>0 ? (()=>{const p=w.duration/h.km;return `${Math.floor(p)}:${String(Math.round((p%1)*60)).padStart(2,"0")} /km`;})() : null;
            const tiles=[
              h.hrAvg&&[`${h.hrAvg}`,"Ø Puls","#EF476F"],
              h.hrMax&&[`${h.hrMax}`,"Max Puls","#EF476F"],
              h.kcal&&[`${h.kcal}`,"kcal aktiv","#FF6B6B"],
              h.km&&[`${h.km.toFixed?h.km.toFixed(2):h.km}`,"km","#4CC9F0"],
              pace&&[pace,"Pace","#00D9C0"]
            ].filter(Boolean);
            return (
              <div style={{marginBottom:26,padding:16,borderRadius:16,background:"rgba(239,71,111,0.06)",border:"1px solid rgba(239,71,111,0.2)"}}>
                <div style={{fontSize:13,fontWeight:800,color:"#F0EDE8",marginBottom:12,display:"flex",alignItems:"center",gap:8}}>⌚ Apple Watch{h.name&&h.name!==w.name?<span style={{fontWeight:500,color:"#888"}}>· {h.name}</span>:null}</div>
                {tiles.length ? <div style={{display:"grid",gridTemplateColumns:`repeat(${Math.min(tiles.length, isMobile?3:5)},1fr)`,gap:8}}>
                  {tiles.map(([v,l,c])=>(
                    <div key={l} style={{background:"rgba(0,0,0,0.25)",borderRadius:12,padding:"10px 6px",textAlign:"center",minWidth:0}}>
                      <div style={{fontSize:isMobile?15:18,fontWeight:800,color:c,fontFamily:"'DM Sans',sans-serif",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{v}</div>
                      <div style={{fontSize:10,color:"#777",marginTop:3}}>{l}</div>
                    </div>
                  ))}
                </div> : <div style={{fontSize:12,color:"#888"}}>Keine Messwerte übertragen.</div>}
              </div>
            );
          })()}
          
          {w.earnedPoints && (
            <div style={{background:"linear-gradient(135deg, rgba(255,209,102,0.1) 0%, rgba(255,159,28,0.1) 100%)", borderRadius:16, border:"1px solid rgba(255,209,102,0.2)", padding:20, marginBottom:26}}>
              <div style={{display:"flex", alignItems:"center", gap:10, marginBottom:12}}>
                <div style={{fontSize:24}}>🪙</div>
                <div>
                  <div style={{fontSize:18, fontWeight:900, color:"#FFD166", fontFamily:"'DM Sans',sans-serif"}}>+ {w.earnedPoints} Forge Points</div>
                  <div style={{fontSize:12, color:"#aaa"}}>Verdient in diesem Workout</div>
                </div>
              </div>
              {w.ptsBreakdown && (
                <div style={{display:"grid", gridTemplateColumns:isMobile?"minmax(0,1fr)":"repeat(2, 1fr)", gap:8, fontSize:13}}>
                  <div style={{display:"flex", justifyContent:"space-between", background:"rgba(0,0,0,0.2)", padding:"8px 12px", borderRadius:8}}>
                    <span style={{color:"#888"}}>Workout Basis</span>
                    <span style={{fontWeight:700, color:"#F0EDE8"}}>+ {w.ptsBreakdown.workout}</span>
                  </div>
                  <div style={{display:"flex", justifyContent:"space-between", background:"rgba(0,0,0,0.2)", padding:"8px 12px", borderRadius:8}}>
                    <span style={{color:"#888"}}>Übungen beendet</span>
                    <span style={{fontWeight:700, color:"#F0EDE8"}}>+ {w.ptsBreakdown.exercises}</span>
                  </div>
                  <div style={{display:"flex", justifyContent:"space-between", background:"rgba(0,0,0,0.2)", padding:"8px 12px", borderRadius:8}}>
                    <span style={{color:"#888"}}>Sätze absolviert</span>
                    <span style={{fontWeight:700, color:"#F0EDE8"}}>+ {w.ptsBreakdown.sets}</span>
                  </div>
                  {w.ptsBreakdown.volume > 0 && (
                    <div style={{display:"flex", justifyContent:"space-between", background:"rgba(0,0,0,0.2)", padding:"8px 12px", borderRadius:8}}>
                      <span style={{color:"#888"}}>Volumen (Gewicht)</span>
                      <span style={{fontWeight:700, color:"#F0EDE8"}}>+ {w.ptsBreakdown.volume}</span>
                    </div>
                  )}
                  {w.ptsBreakdown.distance > 0 && (
                    <div style={{display:"flex", justifyContent:"space-between", background:"rgba(0,0,0,0.2)", padding:"8px 12px", borderRadius:8}}>
                      <span style={{color:"#888"}}>Distanz</span>
                      <span style={{fontWeight:700, color:"#F0EDE8"}}>+ {w.ptsBreakdown.distance}</span>
                    </div>
                  )}
                  {w.ptsBreakdown.duration > 0 && (
                    <div style={{display:"flex", justifyContent:"space-between", background:"rgba(0,0,0,0.2)", padding:"8px 12px", borderRadius:8}}>
                      <span style={{color:"#888"}}>Aktive Zeit</span>
                      <span style={{fontWeight:700, color:"#F0EDE8"}}>+ {w.ptsBreakdown.duration}</span>
                    </div>
                  )}
                  {w.ptsBreakdown.prs > 0 && (
                    <div style={{display:"flex", justifyContent:"space-between", background:"rgba(255,107,53,0.1)", border:"1px solid rgba(255,107,53,0.2)", padding:"8px 12px", borderRadius:8}}>
                      <span style={{color:"#FF6B35", fontWeight:700}}>Neu aufgestellte Rekorde (PR)</span>
                      <span style={{fontWeight:900, color:"#FF6B35"}}>+ {w.ptsBreakdown.prs}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          
          <div style={{display:"flex",flexDirection:"column",gap:16}}>
            {(w.exercises||[]).map((ex,i)=>{
              if (ex.isHiit) {
                return (
                  <div key={i} style={{...s.exBlock,background:"rgba(255,209,102,0.04)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",border:"1px solid #FFD16644",padding:18}} className="hiit-glow">
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div>
                        <div style={{fontSize:10,fontWeight:900,color:"#FFD166",textTransform:"uppercase",letterSpacing:1,marginBottom:4}}>⚡ HIIT Interval</div>
                        <div style={{fontWeight:800,fontSize:17,color:"#fff"}}>{ex.name}</div>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <div style={{fontFamily:"'DM Sans',sans-serif",fontSize:22,fontWeight:800,color:"#FFD166"}}>{ex.duration}s</div>
                        <div style={{fontSize:10,color:"#666",fontWeight:700}}>GEHALTEN</div>
                      </div>
                    </div>
                  </div>
                );
              }

              const eVol = (ex.sets||[]).reduce((a,s)=>a+(parseFloat(s.weight)||0)*(parseInt(s.reps)||0),0);
              const eKcal = (ex.sets||[]).reduce((a,s)=>a+(parseFloat(s.kcal)||0),0);
              const eKm = (ex.sets||[]).reduce((a,s)=>a+(parseFloat(s.km)||0),0);
              
              const libEx = library?.find(l => l.name === ex.name);
              const tr = libEx ? libEx.trackReps !== false : (ex.sets||[]).some(s => parseInt(s.reps) > 0);
              const tw = libEx ? libEx.trackWeight !== false : (ex.sets||[]).some(s => parseFloat(s.weight) > 0);
              const tk = libEx ? libEx.trackKcal : (ex.sets||[]).some(s => parseFloat(s.kcal) > 0);
              const tm = libEx ? libEx.trackKm : (ex.sets||[]).some(s => parseFloat(s.km) > 0);
              const ti = libEx ? libEx.trackIncline : (ex.sets||[]).some(s => s.incline);
              const tt = libEx ? libEx.trackTempo : (ex.sets||[]).some(s => s.tempo);

              let gtc = "40px";
              if(tr) gtc += " 1fr";
              if(tw) gtc += " 1fr";
              if(tk) gtc += " 1fr";
              if(tm) gtc += " 1fr";
              if(ti) gtc += " 1fr";
              if(tt) gtc += " 1fr";

              return(
                <div key={i} style={{...s.exBlock,background:"rgba(255,255,255,0.03)",backdropFilter:"blur(10px)",WebkitBackdropFilter:"blur(10px)",border:"1px solid rgba(255,255,255,0.07)",padding:18}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,minWidth:0}}>
                      <div style={{fontWeight:800,fontSize:16}}>{ex.name}</div>
                      <button title="Fortschritt anzeigen" style={{background:"rgba(255,107,53,0.1)",border:"1px solid rgba(255,107,53,0.25)",borderRadius:8,padding:"3px 8px",fontSize:12,cursor:"pointer",color:"#FF6B35",flexShrink:0,lineHeight:1.2}} onClick={e=>{e.stopPropagation();setExGraph(ex.name);}}>📈</button>
                    </div>
                    <div style={{display:"flex",gap:6}}>
                      {eVol > 0 && <div style={{fontSize:10,fontWeight:700,color:"#A78BFA",background:"#A78BFA15",padding:"3px 8px",borderRadius:6}}>{eVol}kg</div>}
                      {eKcal > 0 && <div style={{fontSize:10,fontWeight:700,color:"#FF6B6B",background:"#FF6B6B15",padding:"3px 8px",borderRadius:6}}>{eKcal} kcal</div>}
                      {eKm > 0 && <div style={{fontSize:10,fontWeight:700,color:"#4CC9F0",background:"#4CC9F015",padding:"3px 8px",borderRadius:6}}>{eKm.toFixed(1)} km</div>}
                    </div>
                  </div>
                  <div style={{...s.setsH,color:"#555",gridTemplateColumns:gtc,marginBottom:8}}>
                    <span>Satz</span>
                    {tr && <span style={{textAlign:"center"}}>Wdh</span>}
                    {tw && <span style={{textAlign:"center"}}>kg</span>}
                    {tk && <span style={{textAlign:"center"}}>kcal</span>}
                    {tm && <span style={{textAlign:"center"}}>km</span>}
                    {ti && <span style={{textAlign:"center"}}>%</span>}
                    {tt && <span style={{textAlign:"center"}}>km/h</span>}

                  </div>
                  {(ex.sets||[]).map((set,si)=>(
                    <div key={si} style={{...s.setRow,gridTemplateColumns:gtc,marginBottom:6}}>
                      <span style={{...s.setN,width:26,height:26}}>{si+1}</span>
                      {tr && <span style={{background:"rgba(255,107,53,0.08)",border:"1px solid rgba(255,107,53,0.15)",borderRadius:9,padding:"8px",fontSize:12,textAlign:"center",color:"#FF6B35",fontWeight:700}}>{set.reps || 0}</span>}
                      {tw && <span style={{background:"rgba(167,139,250,0.08)",border:"1px solid rgba(167,139,250,0.15)",borderRadius:9,padding:"8px",fontSize:12,textAlign:"center",color:"#A78BFA",fontWeight:700}}>{set.weight || 0}</span>}
                      {tk && <span style={{background:"rgba(255,107,107,0.08)",border:"1px solid rgba(255,107,107,0.15)",borderRadius:9,padding:"8px",fontSize:12,textAlign:"center",color:"#FF6B6B",fontWeight:700}}>{set.kcal || 0}</span>}
                      {tm && <span style={{background:"rgba(76,201,240,0.08)",border:"1px solid rgba(76,201,240,0.15)",borderRadius:9,padding:"8px",fontSize:12,textAlign:"center",color:"#4CC9F0",fontWeight:700}}>{set.km || 0}</span>}
                      {ti && <span style={{background:"rgba(255,209,102,0.08)",border:"1px solid rgba(255,209,102,0.15)",borderRadius:9,padding:"8px",fontSize:12,textAlign:"center",color:"#FFD166",fontWeight:700}}>{set.incline || "-"}</span>}
                      {tt && <span style={{background:"rgba(239,71,111,0.08)",border:"1px solid rgba(239,71,111,0.15)",borderRadius:9,padding:"8px",fontSize:12,textAlign:"center",color:"#EF476F",fontWeight:700}}>{set.tempo || "-"}</span>}
                    </div>
                  ))}
                  {ex.sets && ex.sets[0] && ((ex.sets[0].routePath && ex.sets[0].routePath.length > 0) || ex.sets[0].routeRef) && (
                    <RouteView set={ex.sets[0]} targetPace={ex.targetPace} />
                  )}
                  {ex.sets && ex.sets[0] && ex.targetPace && (!ex.sets[0].routePath || ex.sets[0].routePath.length === 0) && !ex.sets[0].routeRef && (() => {
                    const actualPaceStr = formatPace(parseFloat(ex.sets[0].tempo || 0));
                    if (actualPaceStr === "-:--") return null;
                    
                    const parsePace = (str) => {
                      if (!str || !str.includes(':')) return 0;
                      const parts = str.split(':');
                      return (parseInt(parts[0]) || 0) * 60 + (parseInt(parts[1]) || 0);
                    };
                    
                    const targetSecs = parsePace(ex.targetPace);
                    const actualSecs = parsePace(actualPaceStr);
                    const diff = actualSecs - targetSecs;
                    
                    const diffFormatted = diff < 0 
                      ? `-${Math.abs(Math.round(diff))}s (Schneller)` 
                      : (diff > 0 ? `+${Math.round(diff)}s (Langsamer)` : `Punktlandung! 🎉`);
                    const diffColor = diff < 0 ? "#06D6A0" : (diff > 0 ? "#EF476F" : "#FFD166");
                    
                    return (
                      <div style={{marginTop: 15, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 12, padding: 12}}>
                        <div style={{fontSize: 10, fontWeight: 800, color: "#666", textTransform: "uppercase", marginBottom: 6}}>Pace Soll-Ist-Vergleich</div>
                        <div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
                          <div>
                            <div style={{fontSize: 11, color: "#888"}}>Ziel-Pace: <span style={{color: "#fff", fontWeight: "bold"}}>{ex.targetPace} /km</span></div>
                            <div style={{fontSize: 11, color: "#888", marginTop: 2}}>Ist-Pace: <span style={{color: "#fff", fontWeight: "bold"}}>{actualPaceStr} /km</span></div>
                          </div>
                          <div style={{textAlign: "right"}}>
                            <div style={{fontSize: 12, fontWeight: 900, color: diffColor}}>{diffFormatted}</div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              );

            })}
          </div>
          
          <button style={{display:"flex",alignItems:"center",gap:8,background:"rgba(239,71,111,0.15)",color:"#EF476F",border:"1px solid #EF476F",borderRadius:12,padding:"11px 15px",marginTop:30,width:"100%",justifyContent:"center",fontSize:14,fontWeight:600,textShadow:"0 0 10px rgba(239,71,111,0.5)",boxShadow:"0 0 15px rgba(239,71,111,0.3), inset 0 0 10px rgba(239,71,111,0.2)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)"}} onClick={()=>del(w.id)}>
            {IC.trash} Training aus Verlauf löschen
          </button>
        </div>
        {exGraph && <ExerciseProgressModal name={exGraph} workouts={data.workouts} onClose={()=>setExGraph(null)} isMobile={isMobile}/>}
      </div>
    );
  }

  return(
    <div style={{...s.page, padding: isMobile ? "10px 10px 80px" : s.page.padding, position: "relative"}}>
      <div style={{...s.pageHead, display: "flex", justifyContent: "space-between", alignItems: "flex-start"}}>
        <div><h1 style={{...s.pageTitle, fontSize: isMobile ? 26 : 32}}>Verlauf</h1><p style={s.pageSub}>{data.workouts.length} abgeschlossene Trainings</p></div>
        <div style={{display: "flex", gap: 10, alignItems: "center"}}>
           {!compMode ? (
             <button style={{...s.secBtn, background: "rgba(255,209,102,0.15)", borderColor: "#FFD166", color: "#FFD166", textShadow: "0 0 10px rgba(255,209,102,0.5)", boxShadow: "0 0 15px rgba(255,209,102,0.3), inset 0 0 10px rgba(255,209,102,0.2)", padding: "7px 13px", borderRadius: 10, display: "flex", gap: 6, alignItems: "center"}} onClick={() => setCompMode(true)}>
               {IC.plans} Wochenvergleich
             </button>
           ) : (
             <button style={{...s.secBtn, background: "rgba(239,71,111,0.15)", borderColor: "#EF476F", color: "#EF476F", textShadow: "0 0 10px rgba(239,71,111,0.5)", boxShadow: "0 0 15px rgba(239,71,111,0.3), inset 0 0 10px rgba(239,71,111,0.2)", padding: "7px 13px", borderRadius: 10, display: "flex", gap: 6, alignItems: "center"}} onClick={() => { setCompMode(false); setCompSel([]); }}>
               {IC.x} Vergleich beenden
             </button>
           )}
        </div>
      </div>

      {compMode && (
        <div style={{background: "#FFD16615", border: "1px solid #FFD16633", padding: 14, borderRadius: 16, marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 10, zIndex: 10, backdropFilter: "blur(10px)"}}>
          <div style={{fontSize: 13, fontWeight: 800, color: "#FFD166"}}>Wähle 2 Wochen zum Vergleich ({compSel.length}/2)</div>
          <button 
            disabled={compSel.length !== 2} 
            style={{...s.primaryBtn, background: compSel.length === 2 ? "#FFD166" : "#222", color: "#000", padding: "6px 16px", borderRadius: 8, fontSize: 12, opacity: compSel.length === 2 ? 1 : 0.5}}
            onClick={() => setShowComp(true)}
          >Vergleichen</button>
        </div>
      )}
      {/* Filterleiste */}
      {sorted.length > 0 && !compMode && (
        <div className="chalCardIn" style={{display:"flex", gap:8, marginBottom:16, flexWrap:"wrap", alignItems:"center"}}>
          <input
            style={{...s.inp, flex:"1 1 160px", minWidth:140, padding:"9px 12px", fontSize:13, borderRadius:12}}
            placeholder="🔍 Übung oder Training suchen…"
            value={filters.search}
            onChange={e=>setFilters(f=>({...f, search:e.target.value}))}
          />
          <FFSelect
            value={filters.plan}
            onChange={v=>setFilters(f=>({...f, plan:v}))}
            options={[
              {value:"all", label:"Alle Pläne", icon:"📋"},
              ...data.plans.map(p=>({value:p.id, label:p.name, dot:p.color, color:p.color}))
            ]}
          />
          <FFSelect
            value={filters.type}
            onChange={v=>setFilters(f=>({...f, type:v}))}
            options={[
              {value:"all", label:"Alle Arten", icon:"🎯"},
              {value:"__hiit", label:"HIIT", icon:"⚡", color:"#FFD166"},
              ...typeOptions.map(t=>({value:t, label:t, dot:TYPE_COLORS[t]||"#888", color:TYPE_COLORS[t]}))
            ]}
          />
          <FFSelect
            value={filters.range}
            onChange={v=>setFilters(f=>({...f, range:v}))}
            options={[
              {value:"all", label:"Gesamter Zeitraum", icon:"🗓️"},
              {value:"30", label:"Letzte 30 Tage", icon:"🗓️"},
              {value:"90", label:"Letzte 3 Monate", icon:"🗓️"},
              {value:"365", label:"Letztes Jahr", icon:"🗓️"}
            ]}
          />
          {activeFilterCount > 0 && (
            <button style={{...s.secBtn, padding:"8px 12px", fontSize:11, borderColor:"#EF476F", color:"#EF476F", display:"flex", alignItems:"center", gap:5}} onClick={()=>setFilters({plan:"all", type:"all", range:"all", search:""})}>
              {IC.x} Zurücksetzen ({activeFilterCount})
            </button>
          )}
        </div>
      )}

      {/* Heatmap + Trainingsarten-Verteilung */}
      {sorted.length > 0 && !compMode && (()=>{
        // Aktivitäts-Heatmap: letzte 12 Wochen, Score = Volumen + Dauer
        const dayScore = {};
        data.workouts.forEach(w => { dayScore[w.date] = (dayScore[w.date]||0) + woVol(w) + (parseInt(w.duration)||0)*10; });
        const nowD = new Date(); nowD.setHours(12,0,0,0);
        const dow = (nowD.getDay()+6)%7; // Mo=0
        const monday = new Date(nowD.getTime() - dow*86400000);
        const weeks = [];
        for (let wi=11; wi>=0; wi--) {
          const col = [];
          for (let di=0; di<7; di++) {
            const d = new Date(monday.getTime() - wi*7*86400000 + di*86400000);
            const ds = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
            col.push({ds, future: d > nowD, score: dayScore[ds]||0, label: d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})});
          }
          weeks.push(col);
        }
        const maxScore = Math.max(1, ...weeks.flat().map(c=>c.score));
        // Trainingsarten-Verteilung: letzte 4 Wochen
        const cutoff = Date.now() - 28*86400000;
        const typeCount = {}; let typeTotal = 0;
        data.workouts.forEach(w => {
          if (new Date(w.date) < cutoff) return;
          if (w.hiitMode) { typeCount["⚡ HIIT"]=(typeCount["⚡ HIIT"]||0)+1; typeTotal++; }
          const plan = data.plans.find(p=>p.id===w.planId);
          const types = (plan?.types)||[];
          // Ohne hinterlegte Arten nicht verschlucken: Watch-Import bzw. Trainingsname als Kategorie
          const eff = types.length ? types : w.hiitMode ? [] : [w.source==="apple_watch" ? "⌚ Apple Watch" : (plan?.name || w.name || "Sonstiges")];
          eff.forEach(t => { typeCount[t]=(typeCount[t]||0)+1; typeTotal++; });
        });
        const distEntries = Object.entries(typeCount).sort((a,b)=>b[1]-a[1]).slice(0,6);
        return (
          <div style={{display:"grid", gridTemplateColumns:isMobile?"minmax(0,1fr)":"3fr 2fr", gap:12, marginBottom:20}}>
            <div className="chalCardIn" style={{animationDelay:"0.05s", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"14px 16px"}}>
              <div style={{fontSize:11, fontWeight:800, color:"#888", textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:10}}>🔥 Aktivität · letzte 12 Wochen</div>
              <div style={{display:"flex", gap:3, justifyContent:"space-between"}}>
                {weeks.map((col,wi)=>(
                  <div key={wi} style={{display:"flex", flexDirection:"column", gap:3, flex:1}}>
                    {col.map(cell=>(
                      <div key={cell.ds} title={cell.future?"":`${cell.label}${cell.score>0?` · aktiv`:" · kein Training"}`} style={{
                        width:"100%", aspectRatio:"1", borderRadius:3,
                        background: cell.future ? "transparent" : cell.score>0 ? `rgba(255,107,53,${Math.max(0.2, Math.min(1, cell.score/maxScore)).toFixed(2)})` : "rgba(255,255,255,0.045)",
                        boxShadow: cell.score/maxScore > 0.7 ? "0 0 5px rgba(255,107,53,0.5)" : "none"
                      }}/>
                    ))}
                  </div>
                ))}
              </div>
              <div style={{display:"flex", justifyContent:"space-between", marginTop:6, fontSize:9, color:"#555"}}>
                <span>{weeks[0][0].label}</span><span>heute</span>
              </div>
            </div>
            <div className="chalCardIn" style={{animationDelay:"0.1s", background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"14px 16px"}}>
              <div style={{fontSize:11, fontWeight:800, color:"#888", textTransform:"uppercase", letterSpacing:"0.5px", marginBottom:10}}>🎯 Trainingsarten · 4 Wochen</div>
              {distEntries.length === 0 ? (
                <div style={{fontSize:11, color:"#555", fontStyle:"italic", padding:"14px 0", textAlign:"center"}}>Keine Trainings in den letzten 4 Wochen.</div>
              ) : (
                <div style={{display:"flex", flexDirection:"column", gap:7}}>
                  {distEntries.map(([t, cnt], i)=>{
                    const pct = Math.round(cnt/typeTotal*100);
                    const color = TYPE_COLORS[t] || "#FFD166";
                    return (
                      <div key={t}>
                        <div style={{display:"flex", justifyContent:"space-between", fontSize:10, marginBottom:2}}>
                          <span style={{color:"#aaa", fontWeight:700, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{t}</span>
                          <span style={{color, fontWeight:900, flexShrink:0}}>{pct}%</span>
                        </div>
                        <div style={{width:"100%", height:5, background:"rgba(255,255,255,0.04)", borderRadius:3, overflow:"hidden"}}>
                          <div className="chalBarIn" style={{width:`${pct}%`, height:"100%", background:color, borderRadius:3, opacity:0.85, animationDelay:`${0.2+i*0.08}s`, boxShadow:`0 0 6px ${color}60`}}/>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {!sorted.length&&<div style={{textAlign:"center",padding:"70px 20px",border:"2px dashed rgba(255,255,255,0.08)",borderRadius:18,background:"rgba(255,255,255,0.02)"}}>
        <div style={{width:64,height:64,margin:"0 auto 16px",borderRadius:"50%",background:"rgba(255,107,53,0.08)",border:"1px dashed rgba(255,107,53,0.3)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:28}}>🏋️</div>
        <div style={{fontSize:15,fontWeight:800,color:"#888",marginBottom:6}}>Noch keine Trainings aufgezeichnet</div>
        <div style={{fontSize:12,color:"#555"}}>Starte dein erstes Training – dein Verlauf erscheint dann hier.</div>
      </div>}
      {sorted.length > 0 && !filtered.length && (
        <div className="fadeIn" style={{textAlign:"center",padding:"40px 20px",border:"2px dashed rgba(255,255,255,0.08)",borderRadius:18,background:"rgba(255,255,255,0.02)"}}>
          <div style={{fontSize:28,marginBottom:8}}>🔍</div>
          <div style={{fontSize:14,fontWeight:800,color:"#888",marginBottom:6}}>Keine Trainings passen zu den Filtern</div>
          <button style={{...s.secBtn, padding:"7px 14px", fontSize:12, marginTop:4}} onClick={()=>setFilters({plan:"all", type:"all", range:"all", search:""})}>Filter zurücksetzen</button>
        </div>
      )}
      <div style={{display:"flex",flexDirection:"column",gap: isMobile ? 28 : 36}}>
        {Object.values(grouped).map((group, gi) => (
          <div key={gi} style={{background:"linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0) 60%), rgba(18,18,24,0.5)", backdropFilter:"blur(30px) saturate(200%)", WebkitBackdropFilter:"blur(30px) saturate(200%)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:22, padding: isMobile ? 16 : 20, boxShadow:"inset 0 1px 1px rgba(255,255,255,0.07), 0 12px 48px rgba(0,0,0,0.5)"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",paddingLeft:4,marginBottom:18, borderBottom:"1px solid rgba(255,255,255,0.06)", paddingBottom:12}}>
              <div style={{display:"flex",alignItems:"baseline",gap:10,flexWrap:"wrap"}}>
                {compMode && (
                  <input 
                    type="checkbox" 
                    checked={compSel.includes(gi)}
                    disabled={!compSel.includes(gi) && compSel.length >= 2}
                    onChange={(e) => {
                      if (e.target.checked) setCompSel([...compSel, gi]);
                      else setCompSel(compSel.filter(id => id !== gi));
                    }}
                    style={{width: 20, height: 20, accentColor: "#FFD166", cursor: "pointer"}}
                  />
                )}
                <span style={{fontSize:24,fontWeight:900,fontFamily:"'DM Sans',sans-serif",color:"#F0EDE8"}}>KW {group.wn}</span>
                <span style={{fontSize:14,fontWeight:700,color:"#666"}}>({group.dateRange})</span>
                {!isMobile&&<span style={{fontSize:10,fontWeight:800,color:"#FF6B35",background:"rgba(255,107,53,0.12)",border:"1px solid rgba(255,107,53,0.25)",borderRadius:8,padding:"3px 9px",alignSelf:"center"}}>{group.workouts.length}x · {(()=>{const m=group.workouts.reduce((a,w)=>a+(parseInt(w.duration)||0),0);return m>=120?`${Math.round(m/60)}h`:`${m}min`;})()}</span>}
                {(()=>{
                  const prev = Object.values(grouped)[gi+1];
                  if (!prev) return null;
                  const volOf = g => g.workouts.reduce((a,w)=>a+woVol(w),0);
                  const minOf = g => g.workouts.reduce((a,w)=>a+(parseInt(w.duration)||0),0);
                  const mk = (c,p) => p>0 ? Math.round((c-p)/p*100) : null;
                  const dv = mk(volOf(group), volOf(prev));
                  const dm = mk(minOf(group), minOf(prev));
                  const chip = (d,lbl) => (d===null||d===0) ? null : (
                    <span key={lbl} title={`${lbl} im Vergleich zur vorherigen Woche in der Liste`} style={{fontSize:10,fontWeight:900,color:d>0?"#06D6A0":"#EF476F",background:d>0?"rgba(6,214,160,0.1)":"rgba(239,71,111,0.1)",border:`1px solid ${d>0?"rgba(6,214,160,0.25)":"rgba(239,71,111,0.25)"}`,borderRadius:8,padding:"3px 8px",alignSelf:"center",whiteSpace:"nowrap"}}>
                      {d>0?"▲":"▼"} {Math.abs(d)}% {lbl}
                    </span>
                  );
                  return <>{chip(dv,"Vol.")}{chip(dm,"Zeit")}</>;
                })()}
              </div>
              {!compMode && (
                <button 
                  style={{...s.secBtn, padding:"7px 15px", fontSize:12, fontWeight:800, display:"flex", alignItems:"center", gap:8, background:"rgba(255,107,53,0.15)", border:"1px solid #FF6B35", color:"#FF6B35", textShadow:"0 0 10px rgba(255,107,53,0.5)", boxShadow:"0 0 15px rgba(255,107,53,0.4), inset 0 0 10px rgba(255,107,53,0.2)", borderRadius:12}}
                  onClick={()=>setWeeklyReport(group)}
                >
                  {IC.stats} Bericht
                </button>
              )}
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:16}}>
              {group.workouts.map(w=>{
                const plan=data.plans.find(p=>p.id===w.planId);
                const assignedTo=(challenges||[]).filter(c=>(c.processedWorkouts||[]).includes(w.id));
                return(
                  <div key={w.id} style={{...s.histCard,padding:18, borderLeft:`5px solid ${plan?.color || "rgba(255,255,255,0.2)"}`, borderTop:"1px solid rgba(255,255,255,0.1)", borderRight:"1px solid rgba(255,255,255,0.06)", borderBottom:"1px solid rgba(255,255,255,0.06)", background:plan?`linear-gradient(135deg, ${plan.color}1A 0%, ${plan.color}08 40%, rgba(18,18,24,0.55) 100%)`:"linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0) 60%), rgba(18,18,24,0.5)", backdropFilter:"blur(24px) saturate(190%)", WebkitBackdropFilter:"blur(24px) saturate(190%)", boxShadow:plan?`inset 0 1px 1px rgba(255,255,255,0.1), 0 8px 32px rgba(0,0,0,0.35)`:"inset 0 1px 1px rgba(255,255,255,0.08), 0 8px 32px rgba(0,0,0,0.3)", flexDirection:"column", alignItems:"stretch", borderRadius:16, position:"relative", overflow:"visible"}} className="histCard" onClick={()=>setSelWO(w.id)}>
                    {w.earnedPoints && (
                      <div style={{
                        position: "absolute",
                        top: "-10px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        background: "linear-gradient(135deg, #FFD166 0%, #FF9F1C 100%)",
                        color: "#0D0D0F",
                        padding: "3px 8px",
                        borderRadius: "6px",
                        fontSize: "10px",
                        fontWeight: "900",
                        fontFamily: "'DM Sans',sans-serif",
                        display: "flex",
                        alignItems: "center",
                        gap: 3,
                        boxShadow: "0 2px 8px rgba(255,209,102,0.4)",
                        zIndex: 10
                      }}>
                        <span>F.P.</span>
                        <span>🪙</span>
                        <span>+{w.earnedPoints}</span>
                      </div>
                    )}
                    {assignedTo.length > 0 && (
                      <div title={assignedTo.map(c => c.title).join(", ")} style={{
                        position: "absolute",
                        bottom: "-10px",
                        right: 14,
                        background: "linear-gradient(135deg, rgba(255,209,102,0.18) 0%, rgba(255,159,28,0.14) 100%)",
                        border: "1px solid rgba(255,209,102,0.4)",
                        backdropFilter: "blur(8px)",
                        WebkitBackdropFilter: "blur(8px)",
                        color: "#FFD166",
                        padding: "3px 9px",
                        borderRadius: "8px",
                        fontSize: "10px",
                        fontWeight: "900",
                        fontFamily: "'DM Sans',sans-serif",
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        boxShadow: "0 2px 10px rgba(255,209,102,0.2)",
                        zIndex: 10,
                        whiteSpace: "nowrap"
                      }}>
                        <span>🏆</span>
                        <span>{assignedTo.length > 1 ? `${assignedTo.length} Challenges` : assignedTo[0].title.length > 16 ? assignedTo[0].title.slice(0,14)+"…" : assignedTo[0].title}</span>
                      </div>
                    )}
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <div style={{fontFamily:"'DM Sans',sans-serif",fontWeight:800,fontSize:isMobile?16:18,color:plan?.color || "#F0EDE8"}}>{w.name}</div>
                        {w.hiitMode && <div style={{display:"flex",color:"#FFD166",filter:"drop-shadow(0 0 5px rgba(255,209,102,0.5))"}} className="hiit-glow">{IC.bolt}</div>}
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <div style={{display:"flex",gap:4,fontSize:10,fontWeight:700,color:"#888",alignItems:"center"}}>
                          <strong style={{fontWeight:900,color:"#F0EDE8"}}>{(() => {
                            const parts = (w.date || "").split('-');
                            return parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : "";
                          })()},</strong>
                          <span>{w.startTime || "--"}</span>
                          <span style={{color:"#444"}}>-</span>
                          <span>{w.endTime || "--"}</span>
                        </div>
                        <span style={{fontSize:16,color:"#444",marginLeft:2}}>→</span>
                      </div>
                    </div>
                    
                    <div style={{display:"grid",gridTemplateColumns: w.hiitMode ? "repeat(2,1fr)" : "repeat(3,1fr)",gap:10,marginBottom:12}}>
                      <div style={{textAlign:"center",padding:"10px 8px",background:"rgba(255,107,53,0.06)",borderRadius:12,border:"1px solid rgba(255,107,53,0.18)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",boxShadow:"inset 0 1px 0 rgba(255,107,53,0.12)"}}>
                        <div style={{fontSize:10,color:"#666",marginBottom:2,textTransform:"uppercase",fontWeight:700}}>Dauer</div>
                        <div style={{fontSize:13,fontWeight:800,color:"#FF6B35"}}>{w.duration} min</div>
                      </div>
                      {!w.hiitMode && (() => {
                        const cardVol = Math.round((w.exercises||[]).reduce((a,e)=>a+(e.sets||[]).reduce((b,s)=>b+(parseFloat(s.weight)||0)*(parseFloat(s.reps)||0),0),0));
                        const cardKcal = Math.round((w.exercises||[]).reduce((a,e) => a + (e.sets||[]).reduce((b,s) => b + (parseFloat(s.kcal)||0), 0), 0));
                        if (cardVol > 0) {
                          return (
                            <div style={{textAlign:"center",padding:"10px 8px",background:"rgba(167,139,250,0.06)",borderRadius:12,border:"1px solid rgba(167,139,250,0.18)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",boxShadow:"inset 0 1px 0 rgba(167,139,250,0.12)"}}>
                              <div style={{fontSize:10,color:"#666",marginBottom:2,textTransform:"uppercase",fontWeight:700}}>Volumen</div>
                              <div style={{fontSize:13,fontWeight:800,color:"#A78BFA"}}>{cardVol}kg</div>
                            </div>
                          );
                        } else if (cardKcal > 0) {
                          return (
                            <div style={{textAlign:"center",padding:"10px 8px",background:"rgba(255,107,107,0.06)",borderRadius:12,border:"1px solid rgba(255,107,107,0.18)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",boxShadow:"inset 0 1px 0 rgba(255,107,107,0.12)"}}>
                              <div style={{fontSize:10,color:"#666",marginBottom:2,textTransform:"uppercase",fontWeight:700}}>Kalorien</div>
                              <div style={{fontSize:13,fontWeight:800,color:"#FF6B6B"}}>{cardKcal}</div>
                            </div>
                          );
                        } else {
                          return (
                            <div style={{textAlign:"center",padding:"10px 8px",background:"rgba(167,139,250,0.06)",borderRadius:12,border:"1px solid rgba(167,139,250,0.18)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",boxShadow:"inset 0 1px 0 rgba(167,139,250,0.12)"}}>
                              <div style={{fontSize:10,color:"#666",marginBottom:2,textTransform:"uppercase",fontWeight:700}}>Volumen</div>
                              <div style={{fontSize:13,fontWeight:800,color:"#A78BFA"}}>0kg</div>
                            </div>
                          );
                        }
                      })()}
                      <div style={{textAlign:"center",padding:"10px 8px",background:"rgba(0,217,192,0.06)",borderRadius:12,border:"1px solid rgba(0,217,192,0.18)",backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",boxShadow:"inset 0 1px 0 rgba(0,217,192,0.12)"}}>
                        <div style={{fontSize:10,color:"#666",marginBottom:2,textTransform:"uppercase",fontWeight:700}}>Übungen</div>
                        <div style={{fontSize:13,fontWeight:800,color:"#00D9C0"}}>
                          {w.exercises.length}
                        </div>
                      </div>
                    </div>


                    {plan && <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",gap:10,marginTop:6}}>
                      <div>
                        <div style={{fontSize:10,fontWeight:800,color:"#555",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:8}}>Muskelgruppen</div>
                        <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                          {(plan.muscles||[]).map(m=>(
                            <span key={m} style={{fontSize:8,color:MUSCLE_COLORS[m],background:MUSCLE_COLORS[m]+"15",border:`1px solid ${MUSCLE_COLORS[m]}40`,borderRadius:8,padding:"3px 8px",fontWeight:800}}>
                              {m}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <div style={{fontSize:10,fontWeight:800,color:"#555",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:8}}>Trainingsart</div>
                        <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                          {(plan.types||[]).map(t=>(
                            <span key={t} style={{fontSize:8,color:TYPE_COLORS[t],background:TYPE_COLORS[t]+"15",border:`1px solid ${TYPE_COLORS[t]}40`,borderRadius:8,padding:"3px 8px",fontWeight:800}}>
                              {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {showComp && (
        <div style={s.overlay2} onClick={() => setShowComp(false)}>
          <div style={{...s.modal, maxWidth: 900, width: "95vw", height: "90vh", overflowY: "auto", padding: isMobile ? 12 : 30}} onClick={e => e.stopPropagation()}>
            <div style={{display:"flex", justifyContent:"space-between", alignItems: "center", marginBottom: isMobile ? 15 : 30}}>
               <h2 style={s.modalTitle}>Wochenvergleich</h2>
               <button style={{...s.secBtn, width: 34, height: 34, padding: 0, display: "flex", alignItems: "center", justifyContent: "center"}} onClick={() => setShowComp(false)}>{IC.x}</button>
            </div>

            <div style={{display: "grid", gridTemplateColumns: isMobile ? "minmax(0,1fr)" : "minmax(0,1fr) minmax(0,1fr)", gap: isMobile ? 25 : 30}}>
               {compSel.map(idx => {
                  const group = Object.values(grouped)[idx];
                  return (
                    <div key={idx} style={{background: "rgba(255,255,255,0.04)", backdropFilter:"blur(16px)", WebkitBackdropFilter:"blur(16px)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: 20}}>
                       <div style={{fontFamily: "'DM Sans',sans-serif", fontSize: 20, fontWeight: 900, color: "#FFD166", marginBottom: 5}}>KW {group.wn}</div>
                       <div style={{fontSize: 12, color: "#666", marginBottom: 20, display: "flex", alignItems: "center", gap: 6}}>
                         {IC.calendar} {group.dateRange} ({group.workouts.length} Trainings)
                       </div>
                       
                       <WeeklyReportMinimal workouts={group.workouts} isMobile={isMobile} />
                    </div>
                  );
               })}
            </div>
          </div>
        </div>
      )}
      {addToChallengeWO && (() => {
        const uid = getUid();
        const active = (challenges || []).filter(c => c.status === "active" && (c.participants || []).includes(uid));
        return (
          <Overlay onClick={e => e.target === e.currentTarget && setAddToChallengeWO(null)}>
            <div style={{...s.modal, maxWidth: 420, maxHeight:"80vh", overflowY:"auto"}}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14}}>
                <h3 style={{...s.modalTitle, margin:0}}>🏆 Challenge auswählen</h3>
                <button style={{background:"transparent", border:"none", color:"#666", cursor:"pointer"}} onClick={() => setAddToChallengeWO(null)}>{IC.x}</button>
              </div>
              
              <p style={{fontSize:13, color:"#888", marginBottom:16}}>Wähle eine aktive Challenge, um das Training „<strong>{addToChallengeWO.name}</strong>“ anzurechnen:</p>
              
              {active.length === 0 ? (
                <div style={{textAlign:"center", padding:"20px 0", color:"#666", fontStyle:"italic", fontSize:13}}>Du nimmst aktuell an keinen aktiven Challenges teil.</div>
              ) : (
                <div style={{display:"flex", flexDirection:"column", gap:10, marginBottom:16}}>
                  {active.map(c => {
                    const unitLabel = c.type === "km" ? "km" : c.type === "weight" ? "kg" : c.type === "hiit" ? "HIIT-Trainings" : c.type === "sets" ? "Sätze" : c.type === "stretch" ? "Dehn-Trainings" : "Trainings";
                    const isAlreadyAssigned = (c.processedWorkouts || []).includes(addToChallengeWO.id);
                    return (
                      <div key={c.id} style={{display:"flex", alignItems:"center", justifyStyle:"space-between", justifyContent:"space-between", background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:12, padding:"12px 14px", gap:10}}>
                        <div style={{flex:1, minWidth:0}}>
                          <div style={{fontWeight:700, fontSize:13, color:"#F0EDE8", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{c.title}</div>
                          <div style={{fontSize:11, color:"#888", marginTop:2}}>Ziel: {c.targetValue} {unitLabel} · Fortschritt: {c.currentValue}</div>
                        </div>
                        {isAlreadyAssigned ? (
                          <span style={{fontSize:11, fontWeight:700, color:"#666", background:"rgba(255,255,255,0.03)", padding:"6px 12px", borderRadius:8}}>Bereits angerechnet</span>
                        ) : (
                          <button 
                            style={{...s.secBtn, padding:"6px 12px", fontSize:11, borderColor: "#FFD166", color: "#FFD166"}}
                            onClick={() => handleAssignToChallenge(c.id)}
                          >
                            Zuweisen
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              <button style={{...s.secBtn, width:"100%"}} onClick={() => setAddToChallengeWO(null)}>Abbrechen</button>
            </div>
          </Overlay>
        );
      })()}
    </div>
  );
}
