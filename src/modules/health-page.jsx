// ─── Schlaf und Gesundheit (HealthPage) ───
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

// ─── Schlaf & Gesundheit (Apple Health über iPhone-Kurzbefehl) ────────────────
const fmtHM = m => m==null ? "–" : `${Math.floor(m/60)}h ${String(Math.round(m%60)).padStart(2,"0")}m`;
const SLEEP_COL = { deep:"#4361EE", core:"#4CC9F0", rem:"#A78BFA", awake:"#FFD166" };
function HealthPage({health,data,isMobile,notify}){
  const sleep = Object.values(health?.sleep||{}).sort((a,b)=>a.date.localeCompare(b.date));
  const daily = Object.values(health?.daily||{}).sort((a,b)=>a.date.localeCompare(b.date));
  const hkWorkouts = (data.workouts||[]).filter(w=>w.health);
  const last = sleep[sleep.length-1];
  const last7 = sleep.slice(-7), last14 = sleep.slice(-14);
  const avg = (arr,k) => { const v=arr.map(x=>x[k]).filter(x=>x!=null&&x>0); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null; };
  // neuester Tag MIT Werten (leere Test-/Teil-Einträge überspringen)
  const today = [...daily].reverse().find(d=>Object.keys(d).some(k=>!["date","receivedAt"].includes(k)&&d[k]!=null));
  const lastReceived = Math.max(0, ...[...sleep,...daily,...Object.values(health?.workouts||{})].map(x=>x.receivedAt||0));
  const hasData = sleep.length || daily.length || hkWorkouts.length;
  const [setupOpen,setSetupOpen] = useState(!hasData);
  const [token,setToken] = useState("");
  const [tokLoading,setTokLoading] = useState(false);
  const apiUrl = `${location.origin}/api/health`;

  const getToken = async () => {
    setTokLoading(true);
    try {
      const idt = await firebase.auth().currentUser.getIdToken();
      const r = await fetch("/api/health-token", { method:"POST", headers:{ Authorization:"Bearer "+idt } });
      const j = await r.json().catch(()=>({}));
      if (!r.ok) throw new Error(j.error || ("HTTP "+r.status));
      setToken(j.token);
    } catch(e) { notify("Token konnte nicht erzeugt werden: "+e.message, "error"); }
    setTokLoading(false);
  };
  const copy = (txt,label) => { navigator.clipboard?.writeText(txt).then(()=>notify(`${label} kopiert ✅`)).catch(()=>notify("Kopieren nicht möglich – bitte manuell markieren","error")); };

  const card = {background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:18,padding:isMobile?16:20,marginBottom:16};
  const h3 = {fontSize:13,fontWeight:800,color:"#888",textTransform:"uppercase",letterSpacing:"0.5px",margin:"0 0 12px"};
  const tile = (v,l,c,sub) => (
    <div key={l} style={{background:"rgba(0,0,0,0.25)",borderRadius:14,padding:"12px 10px",minWidth:0}}>
      <div style={{fontSize:isMobile?19:22,fontWeight:800,color:c,fontFamily:"'DM Sans',sans-serif",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{v}</div>
      <div style={{fontSize:11,color:"#888",marginTop:2}}>{l}</div>
      {sub&&<div style={{fontSize:10,color:"#555",marginTop:2}}>{sub}</div>}
    </div>
  );
  const step = (n,title,body) => (
    <div style={{display:"flex",gap:12,marginBottom:14}}>
      <div style={{flexShrink:0,width:24,height:24,borderRadius:12,background:"#FF6B35",color:"#000",fontWeight:900,fontSize:12,display:"flex",alignItems:"center",justifyContent:"center"}}>{n}</div>
      <div style={{fontSize:13,color:"#ccc",lineHeight:1.55,minWidth:0}}><b style={{color:"#F0EDE8"}}>{title}</b><div>{body}</div></div>
    </div>
  );
  const code = t => <code style={{background:"rgba(255,255,255,0.08)",padding:"1px 6px",borderRadius:6,fontSize:12,wordBreak:"break-all"}}>{t}</code>;

  const maxH = Math.max(600, ...last14.map(s=>s.asleepMin||0));
  const stepsMax = Math.max(1, ...daily.slice(-7).map(d=>d.steps||0));

  return (
    <div style={s.page} className="fadeIn">
      <div style={s.pageHead}><div><h1 style={s.pageTitle}>Schlaf & Gesundheit</h1><p style={s.pageSub}>{lastReceived ? `Apple Watch · zuletzt aktualisiert ${new Date(lastReceived).toLocaleString("de-DE",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}` : "Apple Watch noch nicht verbunden"}</p></div></div>

      {last && (
        <div style={card}>
          <div style={h3}>😴 Letzte Nacht · {new Date(last.date).toLocaleDateString("de-DE",{weekday:"short",day:"numeric",month:"short"})}</div>
          <div style={{display:"flex",alignItems:"baseline",gap:10,flexWrap:"wrap",marginBottom:6}}>
            <div style={{fontSize:isMobile?34:40,fontWeight:900,fontFamily:"'DM Sans',sans-serif",color:"#F0EDE8",letterSpacing:"-1px"}}>{fmtHM(last.asleepMin)}</div>
            {avg(last7,"asleepMin") && <div style={{fontSize:12,color:(last.asleepMin>=avg(last7,"asleepMin")?"#00D9C0":"#FFD166")}}>{last.asleepMin>=avg(last7,"asleepMin")?"▲":"▼"} Ø 7 Tage {fmtHM(avg(last7,"asleepMin"))}</div>}
          </div>
          <div style={{fontSize:13,color:"#888",marginBottom:14}}>🌙 {last.bedtime} → ☀️ {last.wakeTime}</div>
          {(last.deepMin+last.coreMin+last.remMin)>0 && <>
            <div style={{display:"flex",height:14,borderRadius:7,overflow:"hidden",marginBottom:10,background:"rgba(255,255,255,0.05)"}}>
              {["deep","core","rem","awake"].map(k=>{const m=last[k+"Min"]||0;return m>0&&<div key={k} style={{width:`${m/(last.asleepMin+(last.awakeMin||0))*100}%`,background:SLEEP_COL[k]}}/>;})}
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6}}>
              {[["deep","Tief"],["core","Kern"],["rem","REM"],["awake","Wach"]].map(([k,l])=>(
                <div key={k} style={{minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:"#888"}}><span style={{width:8,height:8,borderRadius:4,background:SLEEP_COL[k],flexShrink:0}}/>{l}</div>
                  <div style={{fontSize:14,fontWeight:700,color:"#F0EDE8",marginTop:2,whiteSpace:"nowrap"}}>{fmtHM(last[k+"Min"])}</div>
                </div>
              ))}
            </div>
          </>}
        </div>
      )}

      {last14.length>1 && (
        <div style={card}>
          <div style={h3}>📊 Schlaf der letzten {last14.length} Nächte</div>
          <div style={{position:"relative",height:140,display:"flex",alignItems:"flex-end",gap:isMobile?4:8,paddingTop:10}}>
            <div style={{position:"absolute",left:0,right:0,bottom:`${480/maxH*100}%`,borderTop:"1px dashed rgba(0,217,192,0.4)"}}><span style={{position:"absolute",right:0,top:-16,fontSize:10,color:"#00D9C0"}}>8h</span></div>
            {last14.map(n=>(
              <div key={n.date} title={`${n.date}: ${fmtHM(n.asleepMin)}`} style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",justifyContent:"flex-end",height:"100%"}}>
                <div style={{height:`${(n.asleepMin||0)/maxH*100}%`,borderRadius:"6px 6px 2px 2px",background:(n.asleepMin>=420?"#4CC9F0":"rgba(76,201,240,0.45)")}}/>
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:isMobile?4:8,marginTop:6}}>
            {last14.map(n=><div key={n.date} style={{flex:1,minWidth:0,textAlign:"center",fontSize:9,color:"#555"}}>{new Date(n.date).getDate()}</div>)}
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginTop:14}}>
            {tile(fmtHM(avg(last7,"asleepMin")),"Ø Schlaf (7T)","#4CC9F0")}
            {tile(fmtHM(avg(last7,"deepMin")),"Ø Tiefschlaf","#4361EE")}
            {tile(fmtHM(avg(last7,"remMin")),"Ø REM","#A78BFA")}
          </div>
        </div>
      )}

      {today && (
        <div style={card}>
          <div style={h3}>❤️ Tageswerte · {new Date(today.date).toLocaleDateString("de-DE",{weekday:"short",day:"numeric",month:"short"})}</div>
          <div style={{display:"grid",gridTemplateColumns:isMobile?"repeat(2,1fr)":"repeat(4,1fr)",gap:8}}>
            {tile(today.steps!=null?today.steps.toLocaleString("de-DE"):"–","Schritte","#00D9C0")}
            {tile(today.restingHR!=null?`${today.restingHR}`:"–","Ruhepuls (bpm)","#EF476F",avg(daily.slice(-7),"restingHR")?`Ø 7T: ${Math.round(avg(daily.slice(-7),"restingHR"))}`:null)}
            {tile(today.hrv!=null?`${today.hrv}`:"–","HRV (ms)","#A78BFA",avg(daily.slice(-7),"hrv")?`Ø 7T: ${Math.round(avg(daily.slice(-7),"hrv"))}`:null)}
            {tile(today.kcal!=null?`${today.kcal}`:"–","Aktive kcal","#FF6B6B")}
          </div>
          {daily.filter(d=>d.steps).length>1 && <>
            <div style={{fontSize:11,color:"#666",margin:"16px 0 6px"}}>Schritte · 7 Tage</div>
            <div style={{display:"flex",alignItems:"flex-end",gap:6,height:60}}>
              {daily.slice(-7).map(d=><div key={d.date} title={`${d.date}: ${d.steps||0}`} style={{flex:1,height:`${(d.steps||0)/stepsMax*100}%`,minHeight:2,borderRadius:4,background:(d.steps||0)>=10000?"#00D9C0":"rgba(0,217,192,0.4)"}}/>)}
            </div>
          </>}
        </div>
      )}

      <HealthMetricsSection health={health} isMobile={isMobile}/>

      {hkWorkouts.length>0 && (
        <div style={card}>
          <div style={h3}>⌚ Watch-Trainings</div>
          {hkWorkouts.slice(-5).reverse().map(w=>(
            <div key={w.id} style={{display:"flex",justifyContent:"space-between",gap:10,padding:"10px 0",borderTop:"1px solid rgba(255,255,255,0.05)",fontSize:13}}>
              <div style={{minWidth:0}}><div style={{fontWeight:700,color:"#F0EDE8",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{w.name}</div><div style={{color:"#666",fontSize:11}}>{new Date(w.date).toLocaleDateString("de-DE",{day:"numeric",month:"short"})} · {w.duration} min</div></div>
              <div style={{textAlign:"right",flexShrink:0,color:"#aaa",fontSize:12}}>{w.health.km?`${w.health.km} km · `:""}{w.health.kcal?`${w.health.kcal} kcal`:""}<div style={{color:"#EF476F"}}>{w.health.hrAvg?`Ø ${w.health.hrAvg} bpm`:""}</div></div>
            </div>
          ))}
        </div>
      )}

      <div style={{...card,borderColor:"rgba(255,107,53,0.25)"}}>
        <button onClick={()=>setSetupOpen(o=>!o)} style={{all:"unset",cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"center",width:"100%",gap:10}}>
          <span style={{fontSize:15,fontWeight:800,color:"#F0EDE8"}}>🔗 Apple Watch verbinden</span>
          <span style={{color:"#FF6B35",fontSize:13,flexShrink:0}}>{setupOpen?"Einklappen ▲":"Anleitung ▼"}</span>
        </button>
        {setupOpen && <div style={{marginTop:16}}>
          <p style={{fontSize:13,color:"#999",lineHeight:1.55,marginTop:0}}>Die Uhr speichert Trainings, Puls und Schlaf in Apple Health. Zwei Kurzbefehl-Automationen auf dem iPhone schicken die Daten automatisch hierher – Trainings landen im Verlauf, Schlaf & Tageswerte auf dieser Seite.</p>

          {step(1,"Persönlichen Schlüssel erzeugen",<>
            {!token ? <button style={{...s.primaryBtn,marginTop:8}} onClick={getToken} disabled={tokLoading}>{tokLoading?"Erzeuge…":"🔑 Schlüssel erzeugen"}</button> : <>
              <div style={{marginTop:8,padding:10,borderRadius:10,background:"rgba(0,0,0,0.3)",fontSize:11,fontFamily:"monospace",wordBreak:"break-all",color:"#FFD166"}}>{token}</div>
              <div style={{display:"flex",gap:8,marginTop:8,flexWrap:"wrap"}}>
                <button style={{...s.secBtn,padding:"6px 12px",fontSize:12}} onClick={()=>copy("Bearer "+token,"Header-Wert")}>📋 „Bearer …“ kopieren</button>
                <button style={{...s.secBtn,padding:"6px 12px",fontSize:12}} onClick={()=>copy(apiUrl,"URL")}>📋 URL kopieren</button>
              </div>
              <div style={{fontSize:11,color:"#666",marginTop:6}}>Geheim halten – wer ihn hat, kann Daten in deinen Account schicken.</div>
            </>}
          </>)}

          <div style={{margin:"14px 0",padding:14,borderRadius:14,background:"rgba(6,214,160,0.08)",border:"1px solid rgba(6,214,160,0.35)",fontSize:13,color:"#ccc",lineHeight:1.6}}>
            <div style={{fontWeight:800,color:"#06D6A0",marginBottom:6}}>⭐ Empfohlen: alles mit EINER Automation</div>
            App <b>„Health Auto Export“</b> (App Store, Premium nötig) installieren und Health-Zugriff auf <i>alles</i> erlauben, dann:<br/>
            • <b>Automations → +</b> → Typ <b>REST API</b><br/>
            • URL: <i>URL kopieren</i> (Schritt 1) einfügen<br/>
            • <b>Headers → +</b>: Key {code("Authorization")}, Value: <i>„Bearer …“ kopieren</i> einfügen<br/>
            • Data Type <b>Health Metrics</b>: <i>alle auswählen</i> · zweite Automation mit Data Type <b>Workouts</b><br/>
            • Format <b>JSON</b>, Date Range <b>Last 7 Days</b>, Aggregate <b>Days</b>, Sync Cadence z. B. <b>1 Stunde</b><br/>
            • Unten <b>„Manual Export“</b> einmal antippen → Werte erscheinen hier.<br/>
            <span style={{color:"#888",fontSize:12}}>Schritte, Gewicht, Fett %, Puls, HRV, Schlaf, Kilometer, Kalorien und alle Watch-Trainings kommen damit automatisch – die Kurzbefehle unten brauchst du dann nicht.</span>
          </div>
          <div style={{fontSize:12,color:"#666",margin:"4px 0 10px"}}>Alternative ohne Zusatz-App (Kurzbefehle):</div>

          {step(2,"Kurzbefehl „FitForge Training“ anlegen",<>
            Kurzbefehle-App → <b>+</b> → Aktionen:<br/>
            • <b>Health-Samples suchen</b>: Typ <i>Trainings</i>, sortiert nach <i>Startdatum</i>, <i>Neueste zuerst</i>, Limit <i>1</i><br/>
            • <b>Health-Samples suchen</b>: <i>Aktive Energie</i>, Startdatum zwischen Start- und Enddatum des Trainings → <b>Statistik berechnen</b>: <i>Summe</i><br/>
            • <b>Health-Samples suchen</b>: <i>Herzfrequenz</i>, gleicher Zeitraum<br/>
            • (Laufen/Gehen) <b>Health-Samples suchen</b>: <i>Gehen + Laufen Distanz</i>, gleicher Zeitraum → <i>Summe</i><br/>
            • <b>Inhalte von URL abrufen</b>: URL {code(apiUrl)}, Methode <i>POST</i>, Header {code("Authorization")} = dein „Bearer …“-Wert, Hauptteil <i>JSON</i>:<br/>
            {code("type")} = {code("workout")}, {code("name")} = Trainingstyp, {code("start")} / {code("end")} = Start-/Enddatum (<i>Datumsformat: ISO 8601</i>), {code("kcal")} = Summe Energie, {code("hr")} = Herzfrequenz-Samples, {code("km")} = Summe Distanz
          </>)}

          {step(3,"Automation: nach jedem Watch-Training",<>Kurzbefehle → <b>Automation</b> → <b>+</b> → <i>Apple Watch-Training</i> → <i>Endet</i> (alle Trainings) → <b>Sofort ausführen</b> → Kurzbefehl „FitForge Training“.</>)}

          {step(4,"Kurzbefehl „FitForge Schlaf & Tag“",<>
            • <b>Health-Samples suchen</b>: <i>Schlafanalyse</i>, Startdatum <i>in den letzten 1 Tagen</i><br/>
            • <b>Wiederholen mit jedem</b>: <b>Text</b> {code("Wert;Startdatum;Enddatum")} (Daten als ISO 8601) → nach der Schleife <b>Text kombinieren</b> mit <i>Neue Zeile</i><br/>
            • <b>Inhalte von URL abrufen</b> (wie oben) mit JSON {code("type")} = {code("sleep")}, {code("samples")} = kombinierter Text<br/>
            • Für Tageswerte: <i>Schritte</i> (gestern, Summe), <i>Ruhepuls</i>, <i>Herzfrequenzvariabilität</i> suchen und ein zweites <b>Inhalte von URL abrufen</b> mit {code("type")} = {code("daily")}, {code("date")}, {code("steps")}, {code("restingHR")}, {code("hrvList")}
          </>)}

          {step(5,"Automation: jeden Morgen",<><b>Automation</b> → <i>Tageszeit</i> 10:00, täglich → <b>Sofort ausführen</b> → „FitForge Schlaf & Tag“. Uhr nachts tragen und in der Health-App unter <i>Schlaf</i> einen Schlafplan aktivieren.</>)}

          {step(6,"Waage (z. B. Starfit) – Kurzbefehl „FitForge Waage“",<>
            Die Waagen-App muss in Apple Health schreiben dürfen (Health → Profil → Apps → Starfit → alles erlauben). Dann:<br/>
            • <b>Health-Samples suchen</b>: <i>Gewicht</i>, Startdatum <i>in den letzten 1 Tagen</i>, Neueste zuerst, Limit 1<br/>
            • genauso für <i>Körperfettanteil</i>, <i>Fettfreie Körpermasse</i> und <i>Body-Mass-Index</i> (was die Waage liefert)<br/>
            • <b>Inhalte von URL abrufen</b> (wie oben) mit JSON {code("type")} = {code("body")}, {code("date")} = Startdatum des Gewichts, {code("weight")}, {code("bodyFat")}, {code("leanMass")}, {code("bmi")}<br/>
            • <b>Automation</b>: Tageszeit 10:00 täglich (oder direkt nach dem Wiegen: <i>App „Starfit“ wird geschlossen</i>) → Sofort ausführen.<br/>
            Gewicht landet automatisch im Gewichtsverlauf, alle Werte unter <i>Fortschritt</i>.
          </>)}

          {step(7,"Mehr Werte: VO₂max, Blutsauerstoff, Blutdruck & Co.",<>
            Im Kurzbefehl „FitForge Schlaf & Tag“ einfach weitere Felder ins {code("daily")}-JSON schreiben – jeweils <b>Health-Samples suchen</b> (gestern) und entweder den Wert oder die ganze Liste mit Endung {code("List")} schicken (z. B. {code("hrvList")}). Die App rechnet Summe bzw. Durchschnitt selbst.<br/>
            <div style={{marginTop:8,display:"flex",flexWrap:"wrap",gap:4}}>{FF_HEALTH_GROUPS.flatMap(([,ms])=>ms).map(([k,l])=><span key={k} title={l} style={{fontSize:11,padding:"2px 7px",borderRadius:8,background:"rgba(255,255,255,0.06)",color:"#bbb"}}><b style={{color:"#FFD166",fontFamily:"monospace"}}>{k}</b> {l}</span>)}</div>
          </>)}

          {step(8,"Verlauf importieren (z. B. das letzte Jahr)",<>
            Einmalig einen Kurzbefehl „FitForge Verlauf“ anlegen: <b>Health-Samples suchen</b> (z. B. <i>Ruhepuls</i>, Startdatum <i>in den letzten 365 Tagen</i>) → <b>Wiederholen mit jedem</b>: Text {code("Wert;Startdatum")} (ISO 8601) → <b>Text kombinieren</b> mit <i>Neue Zeile</i> → <b>Inhalte von URL abrufen</b> mit JSON {code("type")} = {code("series")}, {code("metric")} = {code("restingHR")}, {code("samples")} = kombinierter Text.<br/>
            Für jeden gewünschten Wert wiederholen (Schlüssel siehe oben). Mehrere Werte pro Tag werden automatisch zusammengefasst – erneutes Senden überschreibt nur, nichts wird doppelt gezählt.
          </>)}

          <div style={{fontSize:12,color:"#777",lineHeight:1.5,marginTop:4}}>💡 Überschneidet sich ein Watch-Training zeitlich mit einem in FitForge geloggten Training, werden Puls & Kalorien automatisch daran angehängt – kein Duplikat.</div>
        </div>}
      </div>
    </div>
  );
}

function ProfilePage({user,setUser,notify,isMobile,onRescue,onExport,latestWeight}){
  const [form,setForm]=useState({...user,weight:latestWeight!=null?String(latestWeight):user.weight||""});
  const [uploading,setUploading]=useState(false);
  const fileRef=useRef();
  const [newSupp,setNewSupp]=useState({name:"",amount:"",days:[]});

  const handleAv=async e=>{
    const f=e.target.files[0];
    if(!f)return;
    setUploading(true);
    try{
      const url=await uploadToStorage(f,`avatar/${Date.now()}_${f.name}`);
      setForm(prev=>({...prev,avatar:url}));
      notify("Profilbild hochgeladen! 📸");
    }catch{
      // fallback to base64
      readFile(f).then(d=>setForm(prev=>({...prev,avatar:d})));
    }
    setUploading(false);
  };

  const save=async()=>{
    if(form.username&&form.username.trim()){
      const taken=await isUsernameTaken(form.username,getUid()).catch(()=>false);
      if(taken)return notify("Dieser Benutzername ist schon vergeben","error");
    }
    const updatedForm = { ...form, updatedAt: Date.now() };
    setForm(updatedForm);
    setUser(updatedForm);
    upsertUserProfile(getUid(),updatedForm).catch(e=>console.warn("upsertUserProfile:",e.message));
    notify("Profil gespeichert! ✅");
  };

  return(<div style={s.page}><div style={s.pageHead}><div><h1 style={s.pageTitle}>Mein Profil</h1><p style={s.pageSub}>Daten & Einstellungen</p></div></div><div style={{display:"grid",gridTemplateColumns:isMobile?"minmax(0,1fr)":"minmax(0,1fr) minmax(0,1fr)",gap:22}}>
  <div style={{...s.card, background:"#16161A", backdropFilter:"none", WebkitBackdropFilter:"none"}}><h3 style={s.cardTitle}>Persönliche Daten</h3><div style={{display:"flex",alignItems:"center",gap:18,marginBottom:24}}><div className="avCircle" style={{width:76,height:76,borderRadius:"50%",background:"rgba(255,255,255,0.04)",border:"2px dashed rgba(255,255,255,0.15)",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",position:"relative",overflow:"hidden",flexShrink:0}} onClick={()=>fileRef.current.click()}>{form.avatar?<img src={form.avatar} alt="av" style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:"50%"}}/>:<span style={{fontSize:28,fontFamily:"'DM Sans',sans-serif",fontWeight:800,color:"#FF6B35"}}>{getInitials(form)}</span>}<div className="avOverlay" style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.55)",display:"flex",alignItems:"center",justifyContent:"center",opacity:0,transition:"opacity 0.2s"}}>{IC.camera}</div></div><input ref={fileRef} type="file" accept="image/*" style={{display:"none"}} onChange={handleAv}/><div><div style={{fontFamily:"'DM Sans',sans-serif",fontWeight:800,fontSize:16}}>{form.firstName||form.lastName?`${form.firstName} ${form.lastName}`.trim():"Dein Name"}</div></div></div>
  <div style={{...s.formGrid, gridTemplateColumns:isMobile?"minmax(0,1fr)":"minmax(0,1fr) minmax(0,1fr)"}}><div style={s.fg}><label style={s.lbl}>Vorname</label><input style={s.inp} value={form.firstName} onChange={e=>setForm(f=>({...f,firstName:e.target.value}))} placeholder="Max"/></div><div style={s.fg}><label style={s.lbl}>Nachname</label><input style={s.inp} value={form.lastName} onChange={e=>setForm(f=>({...f,lastName:e.target.value}))} placeholder="Mustermann"/></div></div>
  <div style={s.fg}><label style={s.lbl}>Benutzername</label><input style={s.inp} value={form.username||""} onChange={e=>setForm(f=>({...f,username:e.target.value.replace(/\s+/g,"")}))} placeholder="z.B. mirco_ff"/><div style={{fontSize:11,color:"#666",marginTop:5}}>Damit dich Freunde finden können.</div></div>
  <div style={s.fg}><label style={s.lbl}>E-Mail</label><input style={s.inp} type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="max@beispiel.de"/></div>
  <div style={{...s.formGrid, gridTemplateColumns:isMobile?"minmax(0,1fr)":"minmax(0,1fr) minmax(0,1fr)"}}><div style={s.fg}><label style={s.lbl}>Gewicht (kg)</label><input style={s.inp} type="number" value={form.weight} onChange={e=>setForm(f=>({...f,weight:e.target.value}))} placeholder="80"/></div><div style={s.fg}><label style={s.lbl}>Größe (cm)</label><input style={s.inp} type="number" value={form.height} onChange={e=>setForm(f=>({...f,height:e.target.value}))} placeholder="180"/></div></div>
  <div style={s.fg}><label style={s.lbl}>Fitnessziel</label><select style={s.inp} value={form.goal} onChange={e=>setForm(f=>({...f,goal:e.target.value}))}>{["Muskelaufbau","Gewichtsverlust","Ausdauer","Fitness & Gesundheit","Kraft steigern"].map(g=><option key={g}>{g}</option>)}</select></div>
  </div>
  <FriendsCard user={form} notify={notify}/>
  <div style={{...s.card, background:"#16161A", backdropFilter:"none", WebkitBackdropFilter:"none"}}><h3 style={{...s.cardTitle,color:"#FFB703",display:"flex",alignItems:"center",gap:8}}><svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg> Arbeitswoche & Zeiten</h3>
     <p style={{fontSize:12,color:"#666",marginBottom:16,marginTop:4}}>Diese Zeiten nutzt die KI, um dein Training optimal um deinen Job herum zu planen.</p>
     <div style={s.fg}><label style={s.lbl}>Arbeitstage</label><div style={{display:"flex",flexWrap:"wrap",gap:6}}>{FULL_WEEKDAYS.map(d=><button key={d} onClick={()=>{const wd=form.workDays||[];const nd=wd.includes(d)?wd.filter(x=>x!==d):[...wd,d];setForm(f=>({...f,workDays:nd}))}} style={{...s.dayToggle,background:(form.workDays||[]).includes(d)?"#FFB70320":"rgba(255,255,255,0.04)",borderColor:(form.workDays||[]).includes(d)?"#FFB703":"rgba(255,255,255,0.08)",color:(form.workDays||[]).includes(d)?"#FFB703":"#888"}}>{d}</button>)}</div></div>
     <div style={{...s.formGrid, gridTemplateColumns:isMobile?"minmax(0,1fr)":"minmax(0,1fr) minmax(0,1fr)"}}><div style={s.fg}><label style={s.lbl}>Arbeitsbeginn</label><input style={s.inp} type="time" value={form.workStart||"08:00"} onChange={e=>setForm(f=>({...f,workStart:e.target.value}))}/></div><div style={s.fg}><label style={s.lbl}>Arbeitsende</label><input style={s.inp} type="time" value={form.workEnd||"17:00"} onChange={e=>setForm(f=>({...f,workEnd:e.target.value}))}/></div></div>
     <div style={{fontSize:11,fontWeight:700,color:"#555",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:10,marginTop:6,display:"flex",alignItems:"center",gap:6}}><span style={{fontSize:14}}>☕</span> Frühstückspause (Pause 1)</div>
     <div style={{...s.formGrid, gridTemplateColumns:isMobile?"minmax(0,1fr)":"minmax(0,1fr) minmax(0,1fr)"}}><div style={s.fg}><label style={s.lbl}>Beginn</label><input style={s.inp} type="time" value={form.break1Start||"09:30"} onChange={e=>setForm(f=>({...f,break1Start:e.target.value}))}/></div><div style={s.fg}><label style={s.lbl}>Ende</label><input style={s.inp} type="time" value={form.break1End||"10:00"} onChange={e=>setForm(f=>({...f,break1End:e.target.value}))}/></div></div>
     <div style={{fontSize:11,fontWeight:700,color:"#555",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:10,marginTop:6,display:"flex",alignItems:"center",gap:6}}><span style={{fontSize:14}}>🍱</span> Mittagspause (Pause 2)</div>
    <div style={{...s.formGrid, gridTemplateColumns:isMobile?"minmax(0,1fr)":"minmax(0,1fr) minmax(0,1fr)"}}><div style={s.fg}><label style={s.lbl}>Beginn</label><input style={s.inp} type="time" value={form.break2Start||"12:30"} onChange={e=>setForm(f=>({...f,break2Start:e.target.value}))}/></div><div style={s.fg}><label style={s.lbl}>Ende</label><input style={s.inp} type="time" value={form.break2End||"13:15"} onChange={e=>setForm(f=>({...f,break2End:e.target.value}))}/></div></div>
  </div>
  <div style={{...s.card, background:"#16161A", backdropFilter:"none", WebkitBackdropFilter:"none"}}><h3 style={s.cardTitle}>Ernährungsziele</h3><div style={s.fg}><label style={s.lbl}>Tageskalorienziel</label><input style={s.inp} type="number" value={form.calorieGoal||""} onChange={e=>setForm(f=>({...f,calorieGoal:parseInt(e.target.value)||2500}))} placeholder="2500"/></div><div style={s.fg}><label style={s.lbl}>Proteinziel (g/Tag)</label><input style={s.inp} type="number" value={form.proteinGoal||""} onChange={e=>setForm(f=>({...f,proteinGoal:parseInt(e.target.value)||150}))} placeholder="150"/></div><div style={s.fg}><label style={s.lbl}>Trinkziel (ml/Tag)</label><input style={s.inp} type="number" value={form.waterGoal||""} onChange={e=>setForm(f=>({...f,waterGoal:parseInt(e.target.value)||2500}))} placeholder="2500"/></div><div style={{height:1,background:"rgba(255,255,255,0.08)",margin:"18px 0"}}/><h3 style={{...s.cardTitle,marginBottom:14}}>Benachrichtigungen</h3><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0",borderBottom:"1px solid rgba(255,255,255,0.08)"}}><div><div style={{fontWeight:700,fontSize:15}}>Erinnerungen</div><div style={{color:"#666",fontSize:11,marginTop:2}}>Wenn Training ansteht</div></div><div style={{...s.toggle,...(form.notificationsEnabled?s.toggleOn:{})}} onClick={()=>setForm(f=>({...f,notificationsEnabled:!f.notificationsEnabled}))}><div style={{...s.thumb,...(form.notificationsEnabled?s.thumbOn:{})}}/></div></div>{form.notificationsEnabled&&<div style={{...s.fg,marginTop:14}}><label style={s.lbl}>Erinnerungszeit</label><input style={s.inp} type="time" value={form.reminderTime||"08:00"} onChange={e=>setForm(f=>({...f,reminderTime:e.target.value}))}/></div>}<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"12px 0"}}><div><div style={{fontWeight:700,fontSize:15}}>Daily Check-in bei jedem Login</div><div style={{color:"#666",fontSize:11,marginTop:2}}>Statt nur einmal pro Tag, jedes Mal beim Öffnen der App anzeigen</div></div><div style={{...s.toggle,...(form.checkinEveryLogin?s.toggleOn:{})}} onClick={()=>setForm(f=>({...f,checkinEveryLogin:!f.checkinEveryLogin}))}><div style={{...s.thumb,...(form.checkinEveryLogin?s.thumbOn:{})}}/></div></div></div>
  <div style={{...s.card, background:"#16161A", backdropFilter:"none", WebkitBackdropFilter:"none"}}>
    <h3 style={{...s.cardTitle,marginBottom:14}}>💊 Supplements</h3>
    <div style={{display:"flex", flexDirection:"column", gap:10, marginBottom:16}}>
      {(form.supplements||[]).map(sp=>(
        <div key={sp.id} style={{display:"flex",alignItems:"center",gap:10,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"10px 14px"}}>
          <div style={{flex:1, minWidth:0}}>
            <div style={{fontWeight:700,fontSize:13}}>{sp.name}{sp.amount?` · ${sp.amount}`:""}</div>
            <div style={{fontSize:10,color:"#666",marginTop:2}}>{(sp.days||[]).length===7?"Täglich":(sp.days||[]).join(", ")||"Keine Tage gewählt"}</div>
          </div>
          <button style={{background:"transparent",border:"none",color:"#EF476F",cursor:"pointer",padding:4,display:"flex"}} onClick={()=>{const next=(form.supplements||[]).filter(x=>x.id!==sp.id);setForm(f=>({...f,supplements:next}));setUser(u=>({...u,supplements:next,updatedAt:Date.now()}));}}>{IC.trash}</button>
        </div>
      ))}
      {!(form.supplements||[]).length && <div style={{color:"#666",fontSize:12,textAlign:"center",padding:"10px 0"}}>Noch keine Supplements eingetragen.</div>}
    </div>
    <div style={{borderTop:"1px solid rgba(255,255,255,0.08)", paddingTop:14}}>
      <div style={{display:"grid",gridTemplateColumns:isMobile?"minmax(0,1fr)":"minmax(0,1fr) minmax(0,1fr)",gap:11,marginBottom:11}}>
        <div style={s.fg}><label style={s.lbl}>Name</label><input style={s.inp} value={newSupp.name} onChange={e=>setNewSupp(v=>({...v,name:e.target.value}))} placeholder="z.B. Kreatin"/></div>
        <div style={s.fg}><label style={s.lbl}>Menge</label><input style={s.inp} value={newSupp.amount} onChange={e=>setNewSupp(v=>({...v,amount:e.target.value}))} placeholder="z.B. 5g"/></div>
      </div>
      <div style={s.fg}>
        <label style={s.lbl}>Tage</label>
        <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
          {FULL_WEEKDAYS.map(d=>(
            <button key={d} onClick={()=>setNewSupp(v=>({...v, days:(v.days||[]).includes(d)?(v.days||[]).filter(x=>x!==d):[...(v.days||[]),d]}))}
              style={{...s.dayToggle, background:(newSupp.days||[]).includes(d)?"#A78BFA20":"rgba(255,255,255,0.04)", borderColor:(newSupp.days||[]).includes(d)?"#A78BFA":"rgba(255,255,255,0.08)", color:(newSupp.days||[]).includes(d)?"#A78BFA":"#888"}}>{d}</button>
          ))}
        </div>
      </div>
      <button style={{...s.secBtn, width:"100%"}} disabled={!newSupp.name.trim()} onClick={()=>{
        if(!newSupp.name.trim())return;
        const newItem={id:Date.now(),name:newSupp.name.trim(),amount:newSupp.amount.trim(),days:newSupp.days||[]};
        const next=[...(form.supplements||[]),newItem];
        setForm(f=>({...f,supplements:next}));
        setUser(u=>({...u,supplements:next,updatedAt:Date.now()}));
        setNewSupp({name:"",amount:"",days:[]});
        notify("Supplement gespeichert! ✅");
      }}>{IC.plus} Supplement hinzufügen</button>
    </div>
  </div>
  </div>
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:22,gap:12}}>
    <button style={{...s.primaryBtn,flex:1}} onClick={save}>💾 Speichern</button>
  </div>
  {onExport&&<div style={{marginTop:28,padding:"14px 16px",borderRadius:14,border:"1px solid rgba(0,217,192,0.25)",background:"rgba(0,217,192,0.05)"}}>
    <div style={{fontSize:13,fontWeight:700,color:"#00D9C0",marginBottom:4}}>💾 Eigene Sicherung</div>
    <div style={{fontSize:12,color:"#999",lineHeight:1.5,marginBottom:10}}>Lädt alle Trainings, Pläne, PRs, Ernährung, Wochenpläne und Gesundheitsdaten als Datei herunter (ohne Fotos). Ab und zu an einem sicheren Ort ablegen.</div>
    <button style={{...s.secBtn,width:"100%",justifyContent:"center",borderColor:"rgba(0,217,192,0.4)",color:"#00D9C0"}} onClick={onExport}>⬇️ Alle Daten herunterladen</button>
  </div>}
  {onRescue&&<div style={{marginTop:16,padding:"14px 16px",borderRadius:14,border:"1px solid rgba(255,209,102,0.25)",background:"rgba(255,209,102,0.05)"}}>
    <div style={{fontSize:13,fontWeight:700,color:"#FFD166",marginBottom:4}}>🛟 Datenrettung</div>
    <div style={{fontSize:12,color:"#999",lineHeight:1.5,marginBottom:10}}>Fehlen Workouts, Pläne oder Gewichtseinträge? Die Tiefensuche durchsucht den Speicher dieses Geräts (LocalStorage &amp; Offline-Cache) und stellt gefundene Daten wieder her.</div>
    <button style={{...s.secBtn,width:"100%",justifyContent:"center",borderColor:"rgba(255,209,102,0.4)",color:"#FFD166"}} onClick={onRescue}>🔍 Daten retten (Tiefensuche)</button>
  </div>}
  </div>);}
