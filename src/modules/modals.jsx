// ─── Dialoge: Wochenbericht, PRs, Plan-Editor, Check-in, Rettung, Fotos ───
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

function WeeklyReportMinimal({workouts, isMobile}) {
  const totalD = workouts.reduce((a,w)=>a+(parseInt(w.duration)||0),0);
  const getVol = w => (w.exercises||[]).reduce((a,e) => e.isHiit ? a : a + (e.sets||[]).reduce((b,s)=>b+(parseFloat(s.weight)||0)*(parseFloat(s.reps)||0),0), 0);
  const getKcal = w => (w.exercises||[]).reduce((a,e) => a + (e.sets||[]).reduce((b,s)=>b+(parseFloat(s.kcal)||0),0), 0);
  const getKm = w => (w.exercises||[]).reduce((a,e) => a + (e.sets||[]).reduce((b,s)=>b+(parseFloat(s.km)||0),0), 0);
  
  const totalVol = workouts.reduce((a,w)=>a+getVol(w),0);
  const totalKcal = workouts.reduce((a,w)=>a+getKcal(w),0);
  const totalKm = workouts.reduce((a,w)=>a+getKm(w),0);
  const totalSets = workouts.reduce((a,w)=>a+(w.exercises||[]).reduce((b,e)=>b+(e.isHiit ? 1 : (e.sets||[]).length),0),0);


  const muscleDistribution = {};
  workouts.forEach(w => {
    (w.exercises||[]).forEach(e => {
        // Find in library to get muscles if not stored
        const libEx = (window._lib||[]).find(l => l.name === e.name);
        (libEx?.muscles || []).forEach(m => muscleDistribution[m] = (muscleDistribution[m]||0) + 1);
    });
  });

  return (
    <div>
      <div style={{display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 10, marginBottom: 20}}>
        <div style={{background: "rgba(255,255,255,0.04)", padding: 12, borderRadius: 14, textAlign: "center", border: "1px solid rgba(255,255,255,0.08)"}}>
          <div style={{fontSize: 18, fontWeight: 900, color: "#06D6A0"}}>{totalD} min</div>
          <div style={{fontSize: 9, color: "#666", textTransform: "uppercase", marginTop: 4}}>Dauer</div>
        </div>
        <div style={{background: "rgba(255,255,255,0.04)", padding: 12, borderRadius: 14, textAlign: "center", border: "1px solid rgba(255,255,255,0.08)"}}>
          <div style={{fontSize: 18, fontWeight: 900, color: "#A78BFA"}}>{Math.round(totalVol/1000)}t</div>
          <div style={{fontSize: 9, color: "#666", textTransform:"uppercase", marginTop: 4}}>Volumen</div>
        </div>
        {totalKcal > 0 && (
          <div style={{background: "rgba(255,255,255,0.04)", padding: 12, borderRadius: 14, textAlign: "center", border: "1px solid #FF6B6B33"}}>
            <div style={{fontSize: 18, fontWeight: 900, color: "#FF6B6B"}}>{totalKcal}</div>
            <div style={{fontSize: 9, color: "#666", textTransform: "uppercase", marginTop: 4}}>Kcal</div>
          </div>
        )}
        {totalKm > 0 && (
          <div style={{background: "rgba(255,255,255,0.04)", padding: 12, borderRadius: 14, textAlign: "center", border: "1px solid #4CC9F033"}}>
            <div style={{fontSize: 18, fontWeight: 900, color: "#4CC9F0"}}>{totalKm.toFixed(1)}km</div>
            <div style={{fontSize: 9, color: "#666", textTransform: "uppercase", marginTop: 4}}>Distanz</div>
          </div>
        )}
        <div style={{background: "rgba(255,255,255,0.04)", padding: 12, borderRadius: 14, textAlign: "center", border: "1px solid rgba(255,255,255,0.08)"}}>
          <div style={{fontSize: 18, fontWeight: 900, color: "#FF6B35"}}>{totalSets}</div>
          <div style={{fontSize: 9, color: "#666", textTransform: "uppercase", marginTop: 4}}>Sätze</div>
        </div>
        <div style={{background: "rgba(255,255,255,0.04)", padding: 12, borderRadius: 14, textAlign: "center", border: "1px solid rgba(255,255,255,0.08)"}}>
          <div style={{fontSize: 18, fontWeight: 900, color: "#FFD166"}}>{workouts.length}</div>
          <div style={{fontSize: 9, color: "#666", textTransform: "uppercase", marginTop: 4}}>Workouts</div>
        </div>
      </div>


      <h4 style={{fontSize: 11, fontWeight: 900, color: "#444", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 15}}>Muskelfokus</h4>
      <div style={{display: "flex", flexDirection: "column", gap: 8}}>
        {Object.entries(muscleDistribution).sort((a,b)=>b[1]-a[1]).slice(0, 5).map(([m, count]) => (
          <div key={m} style={{display: "flex", alignItems: "center", gap: 10}}>
            <div style={{fontSize: 11, fontWeight: 800, color: "#aaa", width: 80}}>{m}</div>
            <div style={{flex: 1, height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden"}}>
               <div style={{height: "100%", background: MUSCLE_COLORS[m] || "#FF6B35", width: `${Math.min(100, (count/workouts.length)*100)}%`}} />
            </div>
          </div>
        ))}
        {Object.keys(muscleDistribution).length === 0 && <div style={{fontSize: 11, color: "#444"}}>Kein Fokus ermittelbar</div>}
      </div>

      <h4 style={{fontSize: 11, fontWeight: 900, color: "#444", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12, marginTop: 25}}>Trainingsverlauf</h4>
      <div style={{display: "flex", flexDirection: "column", gap: 6}}>
        {workouts.map((w, wi) => (
          <div key={wi} style={{fontSize: 11, background: "#080808", padding: "8px 12px", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center"}}>
            <div style={{fontWeight: 700}}>{w.name}</div>
            <div style={{color: "#666"}}>{new Date(w.date).toLocaleDateString("de-DE", {weekday: 'short'})}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
function PRPage({prs,setPrs,notify}){
  const [exName,setExName]=useState(""),  [w,setW]=useState(""), [r,setR]=useState(""), [date,setDate]=useState(todayStr());
  const entries=Object.entries(prs).sort((a,b)=>a[0].localeCompare(b[0]));
  const save=()=>{if(!exName.trim()||!w||!r)return notify("Alle Felder ausfüllen","error");const key=exName.toLowerCase().trim();setPrs(p=>({...p,[key]:{name:exName.trim(),weight:parseFloat(w),reps:parseInt(r),date}}));notify(`PR für ${exName} gespeichert! 🏆`);setExName("");setW("");setR("");};
  const del=key=>{setPrs(p=>{const n={...p};delete n[key];return n;});notify("PR gelöscht");};
  return(<div style={s.page}><div style={s.pageHead}><div><h1 style={s.pageTitle}>Bestleistungen</h1><p style={s.pageSub}>Deine persönlichen Rekorde</p></div></div>
    <div style={{...s.card,marginBottom:26}}><h3 style={{...s.cardTitle,marginBottom:14}}>Neuen PR eintragen</h3><div style={{display:"grid",gridTemplateColumns:"2fr minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)",gap:11,alignItems:"end"}}><div style={s.fg}><label style={s.lbl}>Übung</label><input style={s.inp} value={exName} onChange={e=>setExName(e.target.value)} placeholder="Bankdrücken" onKeyDown={e=>e.key==="Enter"&&save()}/></div><div style={s.fg}><label style={s.lbl}>Gewicht (kg)</label><input style={s.inp} type="number" value={w} onChange={e=>setW(e.target.value)} placeholder="100"/></div><div style={s.fg}><label style={s.lbl}>Wdh.</label><input style={s.inp} type="number" value={r} onChange={e=>setR(e.target.value)} placeholder="5"/></div><div style={s.fg}><label style={s.lbl}>Datum</label><input style={s.inp} type="date" value={date} onChange={e=>setDate(e.target.value)}/></div></div><button style={{...s.primaryBtn,marginTop:7}} onClick={save}>{IC.star} PR speichern</button></div>
    {!entries.length&&<div style={{textAlign:"center",padding:"50px 18px",color:"#555",background:"rgba(255,255,255,0.02)",borderRadius:14,border:"1px solid rgba(255,255,255,0.06)"}}><div style={{fontSize:36,marginBottom:10}}>🏆</div>Noch keine Bestleistungen.</div>}
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(190px,1fr))",gap:14}}>{entries.map(([key,pr])=>(<div key={key} style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:14,padding:18,position:"relative",backdropFilter:"blur(15px)",WebkitBackdropFilter:"blur(15px)"}} className="statCard"><div style={{fontSize:24,marginBottom:7}}>🏆</div><div style={{fontFamily:"'DM Sans',sans-serif",fontSize:14,fontWeight:800,marginBottom:5}}>{pr.name||key}</div><div style={{fontFamily:"'DM Sans',sans-serif",fontSize:26,fontWeight:800,color:"#FFD166"}}>{pr.weight}<span style={{fontSize:13,color:"#888",fontWeight:400}}>kg</span></div><div style={{color:"#888",fontSize:12,marginTop:3}}>{pr.reps} Wdh.</div><div style={{color:"#555",fontSize:10,marginTop:3}}>{pr.date&&fmtDate(pr.date)}</div><button className="cardIconBtn" style={{...s.cardIconBtn,position:"absolute",top:11,right:11, color:"#EF476F", filter:"drop-shadow(0 0 6px rgba(239,71,111,0.8))"}} onClick={()=>del(key)}>{IC.trash}</button></div>))}</div>
  </div>);}
function PlanModal({data,setData,editPlan,onClose,notify,library=[]}){
  const isEdit=!!editPlan;
  const [form,setForm]=useState(isEdit?{...editPlan,exercises:editPlan.exercises.map(e=>typeof e==="string"?{name:e,photo:null}:e)}:{name:"",color:"#FF6B35",days:[],exercises:[]});
  const [exInput,setExInput]=useState("");
  const [showLibPicker,setShowLibPicker]=useState(false);
  const [libSearch,setLibSearch]=useState("");
  const [libFilterM,setLibFilterM]=useState([]);
  const [libFilterT,setLibFilterT]=useState([]);
  const fileRefs=useRef({});
  const toggleDay=day=>setForm(f=>({...f,days:f.days.includes(day)?f.days.filter(d=>d!==day):[...f.days,day]}));
  const addEx=()=>{if(!exInput.trim())return;setForm(f=>({...f,exercises:[...f.exercises,{name:exInput.trim(),photo:null}]}));setExInput("");};
  const addFromLib=libEx=>{
    if(form.exercises.find(e=>e.libId===libEx.id))return notify("Übung bereits im Plan","error");
    setForm(f=>({...f,exercises:[...f.exercises,{
      name:libEx.name,
      photo:null,
      libId:libEx.id,
      muscles:libEx.muscles,
      types:libEx.types,
      sets:libEx.sets||"",
      reps:libEx.reps||"",
      weight:libEx.weight||"",
      incline:libEx.incline||"",
      tempo:libEx.tempo||"",
      trackSets:libEx.trackSets??true,
      trackReps:libEx.trackReps??true,
      trackWeight:libEx.trackWeight??true,
      trackKcal:libEx.trackKcal??false,
      trackKm:libEx.trackKm??false,
      trackIncline:libEx.trackIncline??false,
      trackTempo:libEx.trackTempo??false
    }]}));
    notify(`${libEx.name} hinzugefügt! 💪`);
  };
  const setExPhoto=async(idx,file)=>{
    if(!file)return;
    const url = await uploadToStorage(file, `plans/${Date.now()}_${file.name}`);
    setForm(f=>{
      const e=[...f.exercises];
      e[idx]={...e[idx],photo:url};
      return{...f,exercises:e};
    });
  };
  const save=()=>{
    if(!form.name)return notify("Bitte Namen eingeben","error");
    
    // Extract base64 photos to exercisePhotos
    const nextExPhotos = { ...(data.exercisePhotos || {}) };
    const exercises = (form.exercises || []).map((ex, idx) => {
      if (ex && ex.photo && ex.photo.startsWith("data:")) {
        const photoId = `ex_${form.id || Date.now()}_${idx}_${Date.now()}`;
        nextExPhotos[photoId] = ex.photo;
        return { ...ex, photo: photoId };
      }
      return ex;
    });
    
    const updatedForm = { ...form, exercises, updatedAt: Date.now() };
    
    setData(d => {
      const plans = isEdit 
        ? d.plans.map(p => p.id === form.id ? updatedForm : p)
        : [...d.plans, { id: Date.now(), ...updatedForm }];
      return { ...d, plans, exercisePhotos: nextExPhotos };
    });
    
    notify(isEdit?"Plan aktualisiert! ✅":"Plan erstellt! 🎉");
    onClose();
  };

  const libFiltered=(library||[]).filter(ex=>{
    const ms=!libFilterM.length||libFilterM.some(m=>ex.muscles?.includes(m));
    const ts=!libFilterT.length||libFilterT.some(t=>ex.types?.includes(t));
    const ss=!libSearch||ex.name.toLowerCase().includes(libSearch.toLowerCase());
    return ms&&ts&&ss;
  });

  return(<>
    <div style={s.overlay2} className="mobile-fullscreen-overlay" onClick={onClose}><div style={{...s.modal,maxWidth:560,maxHeight:"88vh",overflowY:"auto",background:"rgba(16,16,22,0.97)",backdropFilter:"blur(32px) saturate(180%)",WebkitBackdropFilter:"blur(32px) saturate(180%)",border:"1px solid rgba(255,255,255,0.2)",boxShadow:"inset 0 1px 1px rgba(255,255,255,0.1), 0 32px 80px rgba(0,0,0,0.85)"}} onClick={e=>e.stopPropagation()} className="dropIn mobile-fullscreen-modal">
    <h2 style={s.modalTitle}>{isEdit?"Plan bearbeiten":"Neuer Trainingsplan"}</h2>
    <div style={s.fg}><label style={s.lbl}>Name</label><input style={s.inp} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Push Pull Legs" autoFocus/></div>
    
    <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",gap:16,marginBottom:18}}>
      <div style={s.fg}>
        <label style={s.lbl}>Muskelgruppen</label>
        <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
          {MUSCLE_GROUPS.map(m=>(
            <button key={m} onClick={()=>setForm(f=>({...f,muscles:f.muscles?.includes(m)?f.muscles.filter(x=>x!==m):[...(f.muscles||[]),m]}))} style={{background:form.muscles?.includes(m)?MUSCLE_COLORS[m]+"22":"rgba(255,255,255,0.04)",border:`1px solid ${form.muscles?.includes(m)?MUSCLE_COLORS[m]:"rgba(255,255,255,0.08)"}`,borderRadius:8,padding:"4px 10px",color:form.muscles?.includes(m)?MUSCLE_COLORS[m]:"#666",cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:"'DM Sans',sans-serif"}}>{m}</button>
          ))}
        </div>
      </div>
      <div style={s.fg}>
        <label style={s.lbl}>Trainingsart</label>
        <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
          {TRAINING_TYPES.map(t=>(
            <button key={t} onClick={()=>setForm(f=>({...f,types:f.types?.includes(t)?f.types.filter(x=>x!==t):[...(f.types||[]),t]}))} style={{background:form.types?.includes(t)?TYPE_COLORS[t]+"22":"rgba(255,255,255,0.04)",border:`1px solid ${form.types?.includes(t)?TYPE_COLORS[t]:"rgba(255,255,255,0.08)"}`,borderRadius:8,padding:"4px 10px",color:form.types?.includes(t)?TYPE_COLORS[t]:"#666",cursor:"pointer",fontSize:11,fontWeight:700,fontFamily:"'DM Sans',sans-serif"}}>{t}</button>
          ))}
        </div>
      </div>
    </div>

    <div style={s.fg}><label style={s.lbl}>Farbe</label><div style={{display:"flex",alignItems:"center",gap:12}}><div style={{width:38,height:38,borderRadius:9,background:form.color,border:"2px solid #3A3A40",flexShrink:0}}/><input type="color" value={form.color} onChange={e=>setForm(f=>({...f,color:e.target.value}))} style={{flex:1,height:38,borderRadius:9,border:"1px solid #2A2A30",background:"transparent",cursor:"pointer",padding:2}}/></div><div style={{display:"flex",gap:7,flexWrap:"wrap",marginTop:9}}>{["#FF6B35","#EF476F","#FFD166","#06D6A0","#00D9C0","#118AB2","#A78BFA","#F72585","#7209B7","#4361EE","#4CC9F0","#FF9F1C","#2EC4B6","#CBFF8C","#FF6B6B"].map(c=>(<div key={c} onClick={()=>setForm(f=>({...f,color:c}))} style={{width:22,height:22,borderRadius:"50%",background:c,cursor:"pointer",outline:form.color===c?`3px solid ${c}`:"none",outlineOffset:2}} className="colorSwatch"/>))}</div></div>
    <div style={s.fg}><label style={s.lbl}>Trainingstage</label><div style={{display:"flex",gap:7,flexWrap:"wrap"}}>{FULL_WEEKDAYS.map((day,i)=><button key={day} onClick={()=>toggleDay(day)} style={{...s.dayToggle,...(form.days.includes(day)?{background:form.color,color:"#fff",borderColor:form.color}:{})}}>{WEEKDAYS[i]}</button>)}</div></div>
    <div style={s.fg}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:9}}>
        <label style={{...s.lbl,margin:0}}>Übungen</label>
        {library&&library.length>0&&<button style={{background:"#3B82F620",border:"1px solid #3B82F640",borderRadius:8,padding:"5px 12px",color:"#3B82F6",cursor:"pointer",fontSize:12,fontWeight:700,fontFamily:"'DM Sans',sans-serif",display:"flex",alignItems:"center",gap:5}} onClick={()=>setShowLibPicker(true)}>{IC.library} Aus Bibliothek</button>}
      </div>
      <div style={{display:"flex",gap:9,marginBottom:9}}><input style={{...s.inp,flex:1}} value={exInput} onChange={e=>setExInput(e.target.value)} placeholder="Übung manuell hinzufügen..." onKeyDown={e=>e.key==="Enter"&&addEx()}/><button style={s.addBtn} onClick={addEx}>{IC.plus}</button></div>
      <div style={{display:"flex",flexDirection:"column",gap:8}}>{form.exercises.map((ex,idx)=>{
        const photoToShow = ex.photo || library.find(l=>l.id===ex.libId || l.name===ex.name)?.thumbnail;
        return (
        <div key={idx} style={{display:"flex",flexDirection:"column",gap:10,background:"rgba(255,255,255,0.03)",borderRadius:12,padding:"10px 14px",border:ex.libId?"1px solid #3B82F630":"1px solid rgba(255,255,255,0.06)"}}>
          <div style={{display:"flex",alignItems:"center",gap:9}}>
            {ex.libId&&<div style={{fontSize:9,color:"#3B82F6",fontWeight:700,background:"#3B82F610",border:"1px solid #3B82F630",borderRadius:4,padding:"1px 5px",flexShrink:0}}>Bibl.</div>}
            <div style={{position:"relative",flexShrink:0,cursor:"pointer"}} onClick={()=>fileRefs.current[idx]?.click()}>{photoToShow?<MediaDisplay src={photoToShow} style={{width:40,height:40,borderRadius:8,objectFit:"cover"}}/>:<div style={{width:40,height:40,borderRadius:8,background:"#1A1A1F",border:"1px dashed #3A3A40",display:"flex",alignItems:"center",justifyContent:"center",color:"#555"}}>{IC.camera}</div>}<input ref={el=>fileRefs.current[idx]=el} type="file" accept="image/*,video/*" style={{display:"none"}} onChange={e=>setExPhoto(idx,e.target.files[0])}/></div>
            <input style={{flex:1,fontSize:14,fontWeight:700,background:"transparent",border:"none",color:"#F0EDE8",padding:"4px 0",fontFamily:"'DM Sans',sans-serif",outline:"none"}} value={ex.name} onChange={e=>setForm(f=>{const exArr=[...f.exercises];exArr[idx]={...exArr[idx],name:e.target.value};return{...f,exercises:exArr};})} placeholder="Name..."/>
            <button style={{background:"transparent",border:"none",color:"#444",cursor:"pointer",padding:8}} onClick={()=>setForm(f=>({...f,exercises:f.exercises.filter((_,i)=>i!==idx)}))}>{IC.trash}</button>
          </div>

          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",paddingTop:4,borderTop:"1px solid rgba(255,255,255,0.05)"}}>
            <div style={{display:"flex",gap:4}}>
              {[
                ["S", "trackSets", "#00D9C0"],
                ["W", "trackReps", "#FF6B35"],
                ["K", "trackWeight", "#A78BFA"],
                ["C", "trackKcal", "#FF6B6B"],
                ["M", "trackKm", "#4CC9F0"],
                ["%", "trackIncline", "#FFD166"],
                ["T", "trackTempo", "#EF476F"]
              ].map(([lbl, key, color]) => {
                const isRealActive = ex[key] === undefined ? (key === "trackSets" || key === "trackReps" || key === "trackWeight" ? true : false) : ex[key];
                return (
                  <button key={key} onClick={() => setForm(f => {
                    const exs = [...f.exercises];
                    exs[idx] = { ...exs[idx], [key]: !isRealActive };
                    return { ...f, exercises: exs };
                  })} style={{width:24, height:24, borderRadius:6, border: `1px solid ${isRealActive ? color : "#2A2A30"}`, background: isRealActive ? color + "20" : "transparent", color: isRealActive ? color : "#444", fontSize: 9, fontWeight: 800, cursor: "pointer", transition: "all 0.2s"}}>
                    {lbl}
                  </button>
                );
              })}
            </div>

            <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap",justifyContent:"flex-end",flex:1,marginLeft:10}}>
              {(ex.trackSets !== false) && <div style={{display:"flex",alignItems:"center",gap:3}}><span style={{fontSize:9,color:"#666"}}>Sätze</span><input type="number" style={{width:32,background:"#1A1A1F",border:"1px solid #2A2A30",borderRadius:4,padding:"2px",color:"#00D9C0",fontSize:10,textAlign:"center",outline:"none"}} value={ex.sets||""} onChange={e=>setForm(f=>{const exs=[...f.exercises];exs[idx]={...exs[idx],sets:e.target.value};return{...f,exercises:exs};})}/></div>}
              {(ex.trackReps !== false) && <div style={{display:"flex",alignItems:"center",gap:3}}><span style={{fontSize:9,color:"#666"}}>Wdh</span><input type="number" style={{width:32,background:"#1A1A1F",border:"1px solid #2A2A30",borderRadius:4,padding:"2px",color:"#FF6B35",fontSize:10,textAlign:"center",outline:"none"}} value={ex.reps||""} onChange={e=>setForm(f=>{const exs=[...f.exercises];exs[idx]={...exs[idx],reps:e.target.value};return{...f,exercises:exs};})}/></div>}
              {(ex.trackWeight !== false) && <div style={{display:"flex",alignItems:"center",gap:3}}><span style={{fontSize:9,color:"#666"}}>kg</span><input type="number" style={{width:38,background:"#1A1A1F",border:"1px solid #2A2A30",borderRadius:4,padding:"2px",color:"#A78BFA",fontSize:10,textAlign:"center",outline:"none"}} value={ex.weight||""} onChange={e=>setForm(f=>{const exs=[...f.exercises];exs[idx]={...exs[idx],weight:e.target.value};return{...f,exercises:exs};})}/></div>}
              {ex.trackKcal === true && <div style={{display:"flex",alignItems:"center",gap:3}}><span style={{fontSize:9,color:"#666"}}>kcal</span><input type="number" style={{width:38,background:"#1A1A1F",border:"1px solid #2A2A30",borderRadius:4,padding:"2px",color:"#FF6B6B",fontSize:10,textAlign:"center",outline:"none"}} value={ex.kcal||""} onChange={e=>setForm(f=>{const exs=[...f.exercises];exs[idx]={...exs[idx],kcal:e.target.value};return{...f,exercises:exs};})}/></div>}
              {ex.trackKm === true && <div style={{display:"flex",alignItems:"center",gap:3}}><span style={{fontSize:9,color:"#666"}}>km</span><input type="number" style={{width:38,background:"#1A1A1F",border:"1px solid #2A2A30",borderRadius:4,padding:"2px",color:"#4CC9F0",fontSize:10,textAlign:"center",outline:"none"}} value={ex.km||""} onChange={e=>setForm(f=>{const exs=[...f.exercises];exs[idx]={...exs[idx],km:e.target.value};return{...f,exercises:exs};})}/></div>}
              {ex.trackIncline === true && <div style={{display:"flex",alignItems:"center",gap:3}}><span style={{fontSize:9,color:"#666"}}>%</span><input type="text" style={{width:32,background:"#1A1A1F",border:"1px solid #2A2A30",borderRadius:4,padding:"2px",color:"#FFD166",fontSize:10,textAlign:"center",outline:"none"}} value={ex.incline||""} onChange={e=>setForm(f=>{const exs=[...f.exercises];exs[idx]={...exs[idx],incline:e.target.value};return{...f,exercises:exs};})}/></div>}
              {ex.trackTempo === true && <div style={{display:"flex",alignItems:"center",gap:3}}><span style={{fontSize:9,color:"#666"}}>T</span><input type="text" style={{width:32,background:"#1A1A1F",border:"1px solid #2A2A30",borderRadius:4,padding:"2px",color:"#EF476F",fontSize:10,textAlign:"center",outline:"none"}} value={ex.tempo||""} onChange={e=>setForm(f=>{const exs=[...f.exercises];exs[idx]={...exs[idx],tempo:e.target.value};return{...f,exercises:exs};})}/></div>}
            </div>
            </div>
          </div>
        );
      })}</div>
      </div>
      <div style={{display:"flex",gap:11,marginTop:18}}><button style={s.secBtn} onClick={onClose}>Abbrechen</button><button style={{...s.primaryBtn,flex:1}} onClick={save}>{isEdit?"Speichern":"Plan erstellen"}</button></div>
    </div></div>
  {showLibPicker&&<div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.88)",backdropFilter:"blur(6px)",zIndex:200,display:"flex",alignItems:"center",justifyContent:"center",padding:18}} className="mobile-fullscreen-overlay" onClick={()=>setShowLibPicker(false)}>
    <div style={{background:"rgba(16,16,22,0.98)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:18,padding:24,width:"100%",maxWidth:520,maxHeight:"80vh",display:"flex",flexDirection:"column",gap:12,backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)"}} className="mobile-fullscreen-modal" onClick={e=>e.stopPropagation()}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <h3 style={{fontFamily:"'DM Sans',sans-serif",fontSize:17,fontWeight:800,margin:0}}>📚 Übung aus Bibliothek</h3>
        <button style={{background:"transparent",border:"none",color:"#666",cursor:"pointer",display:"flex"}} onClick={()=>setShowLibPicker(false)}>{IC.x}</button>
      </div>
      <input style={s.inp} placeholder="Suchen..." value={libSearch} onChange={e=>setLibSearch(e.target.value)}/>
      <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
        {MUSCLE_GROUPS.map(m=><button key={m} onClick={()=>setLibFilterM(a=>a.includes(m)?a.filter(x=>x!==m):[...a,m])} style={{background:libFilterM.includes(m)?MUSCLE_COLORS[m]+"22":"rgba(255,255,255,0.04)",border:`1px solid ${libFilterM.includes(m)?MUSCLE_COLORS[m]:"rgba(255,255,255,0.08)"}`,borderRadius:16,padding:"3px 10px",color:libFilterM.includes(m)?MUSCLE_COLORS[m]:"#666",cursor:"pointer",fontSize:11,fontWeight:600,fontFamily:"'DM Sans',sans-serif"}}>{m}</button>)}
      </div>
      <div style={{overflowY:"auto",flex:1,display:"flex",flexDirection:"column",gap:7}}>
        {!libFiltered.length&&<div style={{textAlign:"center",padding:"30px",color:"#555",fontSize:13}}>Keine Übungen gefunden</div>}
        {libFiltered.map(ex=>{
          const already=!!form.exercises.find(e=>e.libId===ex.id);
          return(
            <div key={ex.id} style={{display:"flex",alignItems:"center",gap:11,background:"rgba(255,255,255,0.03)",borderRadius:10,padding:"10px 13px",border:`1px solid ${already?"#FF6B3540":"rgba(255,255,255,0.06)"}`}}>
              {ex.thumbnail?<img src={ex.thumbnail} style={{width:40,height:40,borderRadius:7,objectFit:"cover",flexShrink:0}}/>:<div style={{width:40,height:40,borderRadius:7,background:"rgba(255,255,255,0.04)",display:"flex",alignItems:"center",justifyContent:"center",color:"#333",flexShrink:0}}>{IC.muscle}</div>}
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:700,fontSize:13}}>{ex.name}</div>
                <div style={{display:"flex",gap:4,marginTop:3,flexWrap:"wrap"}}>
                  {(ex.muscles||[]).map(m=><span key={m} style={{fontSize:9,background:MUSCLE_COLORS[m]+"20",color:MUSCLE_COLORS[m],borderRadius:8,padding:"1px 6px",fontWeight:700}}>{m}</span>)}
                  {(ex.types||[]).map(t=><span key={t} style={{fontSize:9,background:TYPE_COLORS[t]+"20",color:TYPE_COLORS[t],borderRadius:8,padding:"1px 6px",fontWeight:700}}>{t}</span>)}
                </div>
              </div>
              <button onClick={()=>addFromLib(ex)} disabled={already} style={{background:already?"rgba(255,255,255,0.04)":"#FF6B35",border:`1px solid ${already?"rgba(255,255,255,0.08)":"#FF6B35"}`,borderRadius:8,padding:"6px 12px",color:already?"#555":"#fff",cursor:already?"default":"pointer",fontSize:12,fontWeight:700,fontFamily:"'DM Sans',sans-serif",flexShrink:0,transition:"all 0.15s"}}>{already?"✓ Im Plan":"+ Hinzufügen"}</button>
            </div>
          );
        })}
      </div>
      <button style={{...s.secBtn,width:"100%"}} onClick={()=>setShowLibPicker(false)}>Schließen</button>
    </div>
  </div>}
  </>);
}
function QuickLogModal({data,setData,onClose,notify}){const [name,setName]=useState(""), [dur,setDur]=useState("");const save=()=>{if(!name)return notify("Name fehlt","error");setData(d=>({...d,workouts:[{id:Date.now(),planId:null,name,date:todayStr(),duration:parseInt(dur)||0,note:"",photo:null,exercises:[]},...d.workouts]}));notify("Gestartet! 🚀");onClose();};return(<div style={s.overlay2} onClick={onClose}><div style={s.modal} onClick={e=>e.stopPropagation()} className="dropIn"><h2 style={s.modalTitle}>Schnell-Log</h2><div style={s.fg}><label style={s.lbl}>Name</label><input style={s.inp} value={name} onChange={e=>setName(e.target.value)} placeholder="Training Name" autoFocus/></div><div style={s.fg}><label style={s.lbl}>Dauer (Min)</label><input style={s.inp} type="number" value={dur} onChange={e=>setDur(e.target.value)} placeholder="60"/></div><div style={{display:"flex",gap:11,marginTop:18}}><button style={s.secBtn} onClick={onClose}>Abbrechen</button><button style={{...s.primaryBtn,flex:1}} onClick={save}>Speichern</button></div></div></div>);}

function WeeklyReportModal({report, onClose, data}) {
  const workouts = report.workouts;
  const totalW = workouts.length;
  const totalD = workouts.reduce((a,w)=>a+(parseInt(w.duration)||0),0);
  
  const getVol = w => (w.exercises||[]).reduce((a,e) => {
    if (e.isHiit) return a;
    return a + (e.sets||[]).reduce((b,s)=>b+(parseFloat(s.weight)||0)*(parseFloat(s.reps)||0),0);
  }, 0);
  const totalVol = workouts.reduce((a,w)=>a+getVol(w),0);
  const totalKcal = workouts.reduce((a,w)=>(w.exercises||[]).reduce((b,e)=>b+(e.sets||[]).reduce((c,s)=>c+(parseFloat(s.kcal)||0),0),a),0);
  const totalKm = workouts.reduce((a,w)=>(w.exercises||[]).reduce((b,e)=>b+(e.sets||[]).reduce((c,s)=>c+(parseFloat(s.km)||0),0),a),0);
  const totalHiitSec = workouts.reduce((a,w)=>(w.exercises||[]).reduce((b,e)=>b+(e.isHiit?(e.duration||0):0),a),0);
  
  const muscleDistribution = {};
  const planCounts = {};
  const daysTrained = [];
  const WDS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
  
  workouts.forEach(w => {
    const d = new Date(w.date);
    const dayName = WDS[d.getDay()];
    if(!daysTrained.includes(dayName)) daysTrained.push(dayName);
    
    planCounts[w.name] = (planCounts[w.name]||0) + 1;

    const plan = data.plans.find(p => p.id === w.planId);
    if(plan && plan.muscles) {
      plan.muscles.forEach(m => muscleDistribution[m] = (muscleDistribution[m]||0) + 1);
    }
  });
  
  const sortedMuscles = Object.entries(muscleDistribution).sort((a,b)=>b[1]-a[1]);
  const maxMuscle = Math.max(...Object.values(muscleDistribution), 1);

  const exportImage = () => {
    const el = document.getElementById("report-area");
    if(!window.html2canvas) return alert("Export-Bibliothek wird geladen...");
    html2canvas(el, {
      backgroundColor: "#0D0D0F",
      scale: 2,
      useCORS: true
    }).then(canvas => {
      const link = document.createElement("a");
      link.download = `FitForge_Bericht_KW${report.wn}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    });
  };

  return (
    <div style={s.overlay2} onClick={onClose}>
      <div style={{...s.modal, maxWidth:500, padding:0, background:"#0D0D0F", border:"1px solid #1E1E24", overflow:"hidden"}} onClick={e=>e.stopPropagation()} className="dropIn">
        <div id="report-area" style={{padding:24, background:"#0D0D0F"}}>
          <div style={{display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center", marginBottom:30}}>
            <div style={{color:"#FF6B35", marginBottom:6, transform:"scale(1.5)"}}>{IC.bolt}</div>
            <div style={{fontFamily:"'DM Sans',sans-serif", fontSize:22, fontWeight:900, color:"#FF6B35", letterSpacing:1, marginBottom:16}}>FITFORGE</div>
            <h2 style={{...s.modalTitle, margin:0, fontSize:24}}>Wochenbericht KW {report.wn}</h2>
            <div style={{fontSize:13, color:"#666", marginTop:4}}>{report.dateRange} {report.yr}</div>
          </div>
          
          <div style={{display:"flex", gap:8, marginBottom:24}}>
            {WDS.map(day => {
              const active = daysTrained.includes(day);
              return (
                <div key={day} style={{
                  flex:1, height:40, borderRadius:12, display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:12, fontWeight:800, color:active?"#000":"#444", 
                  background:active?"#00D9C0":"#161618",
                  border:active?"none":"1px solid #1E1E24"
                }}>
                  {day}
                </div>
              );
            })}
          </div>

          <div style={{display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:8, marginBottom:24}}>
            {[
              [totalW, "Workouts", "#FF6B35"],
              [`${totalD}m`, "Gesamtzeit", "#00D9C0"],
              [`${Math.round(totalVol/1000)}k`, "Volumen (kg)", "#A78BFA"],
              [`${totalKcal}`, "Kcal", "#FF6B6B"],
              [`${totalKm.toFixed(1)}k`, "Km", "#4CC9F0"],
              [`${Math.floor(totalHiitSec/60)}m`, "HIIT Zeit", "#FFD166"]
            ].filter(x => x[0] !== "0" && x[0] !== "0.0k").map(([v,l,c], i) => (
              <div key={i} style={{background:"#161618", padding:"12px 4px", borderRadius:16, textAlign:"center", border:"1px solid #1E1E24"}}>
                <div style={{fontFamily:"'DM Sans',sans-serif", fontSize: 16, fontWeight: 800, color:c}}>{v}</div>
                <div style={{fontSize: 8, color:"#666", marginTop: 4, textTransform:"uppercase", fontWeight: 700}}>{l}</div>
              </div>
            ))}
          </div>


          <div style={{display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)", gap:16, marginBottom:24}}>
             <div>
               <h3 style={{fontSize:11, fontWeight:800, color:"#555", textTransform:"uppercase", letterSpacing:1, marginBottom:12}}>Trainingseinheiten</h3>
               <div style={{display:"flex", flexDirection:"column", gap:6}}>
                 {Object.entries(planCounts).map(([name, count]) => (
                   <div key={name} style={{fontSize:12, fontWeight:600, color:"#F0EDE8", background:"#161618", padding:"6px 10px", borderRadius:8, display:"flex", justifyContent:"space-between"}}>
                     <span>{name}</span>
                     <span style={{color:"#FF6B35"}}>{count}x</span>
                   </div>
                 ))}
               </div>
             </div>
             <div>
               <h3 style={{fontSize:11, fontWeight:800, color:"#555", textTransform:"uppercase", letterSpacing:1, marginBottom:12}}>Muskelgruppen</h3>
               <div style={{display:"flex", flexDirection:"column", gap:10}}>
                 {sortedMuscles.slice(0, 4).map(([name, count]) => (
                   <div key={name}>
                     <div style={{display:"flex", justifyContent:"space-between", fontSize:10, fontWeight:700, marginBottom:4}}>
                       <span style={{color:"#888"}}>{name}</span>
                       <span style={{color:"#00D9C0"}}>{count}x</span>
                     </div>
                     <div style={{height:4, background:"#1A1A1F", borderRadius:2, overflow:"hidden"}}>
                       <div style={{height:"100%", width:`${(count/maxMuscle*100)}%`, background:"#00D9C0", borderRadius:2}} />
                     </div>
                   </div>
                 ))}
               </div>
             </div>
          </div>
        </div>

        <div style={{display:"flex", gap:12, padding:20, background:"#161618", borderTop:"1px solid #1E1E24"}}>
          <button style={{...s.secBtn, flex:1, padding:14, fontSize:13, display:"flex", alignItems:"center", justifyContent:"center", gap:8}} onClick={exportImage}>
            {IC.camera} Bild exportieren
          </button>
          <button style={{...s.primaryBtn, flex:1, padding:14, fontSize:13}} onClick={onClose}>
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}

function DailyCheckinModal({checklist, onItemClick, onClose}){
  const doneCount=checklist.filter(c=>c.done).length;
  const total=checklist.length;
  const pct=total>0?Math.round(doneCount/total*100):0;
  const allDone=doneCount===total&&total>0;
  const mealItems=checklist.filter(c=>c.group==="meal");
  const suppItems=checklist.filter(c=>c.group==="supplement");
  const hour=new Date().getHours();
  const greeting=hour<12?"Guten Morgen":hour<17?"Guten Tag":"Guten Abend";
  return (
    <Overlay onClick={onClose} className="checkin-overlay">
      <div style={{
        ...s.modal, maxWidth:500, width:"100%", maxHeight:"92vh",
        padding:0, overflow:"hidden", display:"flex", flexDirection:"column", borderRadius:24,
      }} className="checkin-modal dropIn" onClick={e=>e.stopPropagation()}>

        {/* Header */}
        <div style={{
          padding:"20px 20px 16px", borderBottom:"1px solid rgba(255,255,255,0.07)",
          flexShrink:0, background:"linear-gradient(135deg,rgba(255,107,53,0.07) 0%,transparent 60%)",
        }}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14}}>
            <div>
              <div style={{fontSize:11,color:"#666",fontWeight:700,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:4}}>{greeting}</div>
              <h2 style={{...s.modalTitle,margin:0,fontSize:20}}>Daily Check-in</h2>
            </div>
            <button onClick={onClose} className="checkin-close-btn" style={{
              background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.09)",
              borderRadius:"50%",width:34,height:34,display:"flex",alignItems:"center",
              justifyContent:"center",cursor:"pointer",color:"#666",fontSize:16,
              flexShrink:0,lineHeight:1,transition:"background 0.2s,color 0.2s",
            }}>✕</button>
          </div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:7}}>
            <span style={{fontSize:11,color:"#666",fontWeight:600}}>Fortschritt heute</span>
            <span style={{fontSize:12,fontWeight:800,color:allDone?"#06D6A0":"#F0EDE8"}}>{doneCount} / {total}</span>
          </div>
          <div style={{height:5,background:"rgba(255,255,255,0.07)",borderRadius:10,overflow:"hidden"}}>
            <div style={{
              height:"100%",width:`${pct}%`,borderRadius:10,
              background:allDone?"#06D6A0":`linear-gradient(90deg,#FF6B35 0%,#FFD166 ${Math.min(pct*1.5,100)}%)`,
              transition:"width 0.6s cubic-bezier(0.16,1,0.3,1)",
            }}/>
          </div>
        </div>

        {/* Scrollable content */}
        <div style={{overflowY:"auto",overscrollBehavior:"contain",flex:1,padding:"14px 18px"}}>
          {allDone?(
            <div style={{textAlign:"center",padding:"36px 20px"}}>
              <div style={{fontSize:52,marginBottom:10}}>🎉</div>
              <div style={{fontSize:17,fontWeight:800,color:"#06D6A0",marginBottom:6}}>Alles erledigt!</div>
              <div style={{fontSize:13,color:"#666",lineHeight:1.5}}>Hammer — heute hast du alles abgehakt!</div>
            </div>
          ):(
            <div style={{display:"flex",flexDirection:"column",gap:7}}>
              <ChecklistRow item={checklist.find(c=>c.group==="weight")} onClick={onItemClick}/>
              {mealItems.length>0&&(
                <div>
                  <ChecklistGroupHeader label="Mahlzeiten" items={mealItems}/>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:7}} className="checkin-grid">
                    {mealItems.map(item=><ChecklistChip key={item.key} item={item} onClick={onItemClick}/>)}
                  </div>
                </div>
              )}
              <ChecklistRow item={checklist.find(c=>c.group==="training")} onClick={onItemClick}/>
              <ChecklistRow item={checklist.find(c=>c.group==="stretching")} onClick={onItemClick}/>
              {suppItems.length>0&&(
                <div>
                  <ChecklistGroupHeader label="Supplements" items={suppItems}/>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:7}} className="checkin-grid">
                    {suppItems.map(item=><ChecklistChip key={item.key} item={item} onClick={onItemClick}/>)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{padding:"13px 18px",borderTop:"1px solid rgba(255,255,255,0.06)",flexShrink:0}}>
          <button style={{
            ...s.secBtn,width:"100%",padding:"13px 20px",boxSizing:"border-box",
            borderRadius:14,fontSize:14,fontWeight:700,transition:"background 0.2s,color 0.2s",
          }} className="checkin-later-btn" onClick={onClose}>
            {allDone?"Super, schließen":"Später erledigen"}
          </button>
        </div>
      </div>
    </Overlay>
  );
}

function RescueModal({ progress, workouts, plans, weightHistory, log, onClose, onMerge }) {
  return (
    <div style={s.overlay2} onClick={onClose}>
      <div style={{...s.modal, maxWidth: 540, width: "100%", maxHeight: "88vh", overflowY: "auto", background: "#0D0D0F", border: "1px solid #1E1E24", padding: 24}} onClick={e => e.stopPropagation()} className="dropIn">
        <h2 style={{...s.modalTitle, marginBottom: 8, display: "flex", alignItems: "center", gap: 10}}>
          <span style={{color: "#06D6A0"}}>🛠️</span> Daten-Tiefenrettung
        </h2>
        <p style={{fontSize: 13, color: "#888", marginBottom: 20}}>
          Wir durchsuchen deinen gesamten Browser-Cache nach verlorenen Workouts, Plänen und Gewichtswerten.
        </p>

        {/* Scan Status */}
        <div style={{background: "#16161A", border: "1px solid #1E1E24", borderRadius: 12, padding: 16, marginBottom: 20}}>
          <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12}}>
            <span style={{fontSize: 14, fontWeight: 700}}>Scan-Status:</span>
            <span style={{
              fontSize: 12, 
              fontWeight: 800, 
              padding: "4px 10px", 
              borderRadius: 20, 
              background: progress === "scanning" ? "#FFD16620" : progress === "done" ? "#06D6A020" : "#ef444420",
              color: progress === "scanning" ? "#FFD166" : progress === "done" ? "#06D6A0" : "#ef4444"
            }}>
              {progress === "scanning" ? "Scanne..." : progress === "done" ? "Scan beendet" : "Fehler"}
            </span>
          </div>

          <div style={{height: 120, background: "#0A0A0C", border: "1px solid #141416", borderRadius: 8, padding: 10, overflowY: "auto", fontFamily: "monospace", fontSize: 11, color: "#aaa", whiteSpace: "pre-wrap"}}>
            {log.map((line, idx) => (
              <div key={idx} style={{marginBottom: 4}}>{line}</div>
            ))}
          </div>
        </div>

        {/* Results Info */}
        {progress === "done" && (
          <div style={{marginBottom: 20}}>
            <h3 style={{fontSize: 14, fontWeight: 700, marginBottom: 10, color: "#F0EDE8"}}>Gefundene Daten:</h3>
            <div style={{display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, marginBottom: 16}}>
              <div style={{background: "#16161A", padding: 12, borderRadius: 10, border: "1px solid #1E1E24", textAlign: "center"}}>
                <div style={{fontSize: 20, fontWeight: 800, color: "#06D6A0"}}>{workouts.length}</div>
                <div style={{fontSize: 10, color: "#888", marginTop: 2}}>Workouts</div>
              </div>
              <div style={{background: "#16161A", padding: 12, borderRadius: 10, border: "1px solid #1E1E24", textAlign: "center"}}>
                <div style={{fontSize: 20, fontWeight: 800, color: "#FFD166"}}>{plans.length}</div>
                <div style={{fontSize: 10, color: "#888", marginTop: 2}}>Trainingspläne</div>
              </div>
              <div style={{background: "#16161A", padding: 12, borderRadius: 10, border: "1px solid #1E1E24", textAlign: "center"}}>
                <div style={{fontSize: 20, fontWeight: 800, color: "#4CC9F0"}}>{weightHistory.length}</div>
                <div style={{fontSize: 10, color: "#888", marginTop: 2}}>Gewichtswerte</div>
              </div>
            </div>

            {workouts.length > 0 && (
              <div style={{maxHeight: 180, overflowY: "auto", border: "1px solid #1E1E24", borderRadius: 10, background: "#16161A"}}>
                {workouts.map((w, idx) => (
                  <div key={w.id || idx} style={{display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderBottom: idx < workouts.length - 1 ? "1px solid #141416" : "none"}}>
                    <div>
                      <div style={{fontSize: 13, fontWeight: 700}}>{w.name}</div>
                      <div style={{fontSize: 11, color: "#666"}}>{w.date}</div>
                    </div>
                    <div style={{fontSize: 12, color: "#888"}}>
                      {w.exercises?.length || 0} Übungen
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div style={{display: "flex", gap: 12, marginTop: 24}}>
          <button style={{...s.secBtn, flex: 1, padding: 12}} onClick={onClose}>
            Schließen
          </button>
          {progress === "done" && (workouts.length > 0 || plans.length > 0 || weightHistory.length > 0) && (
            <button style={{...s.primaryBtn, flex: 2, padding: 12, background: "#06D6A0", borderColor: "#06D6A0", color: "#000"}} onClick={onMerge}>
              Daten importieren & zusammenführen
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function PhotoDetailModal({photo, onClose, isMobile}) {
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({x:0, y:0});
  const [dragging, setDragging] = useState(false);
  const [start, setStart] = useState({x:0, y:0});
  const [initialDist, setInitialDist] = useState(null);

  const handleZoom = (delta) => {
    setZoom(prev => {
      const next = Math.min(Math.max(prev + delta, 1), 5);
      if (next === 1) setPos({x:0, y:0});
      return next;
    });
  };

  const handleStart = (e) => {
    if (e.touches && e.touches.length === 2) {
      const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      setInitialDist(dist);
    } else {
      if (zoom <= 1) return;
      setDragging(true);
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      setStart({x: clientX - pos.x, y: clientY - pos.y});
    }
  };

  const handleMove = (e) => {
    if (e.touches && e.touches.length === 2) {
      const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      if (initialDist) {
        const delta = (dist - initialDist) / 150;
        handleZoom(delta);
        setInitialDist(dist);
      }
    } else if (dragging) {
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      setPos({x: clientX - start.x, y: clientY - start.y});
    }
  };

  const handleEnd = () => {
    setDragging(false);
    setInitialDist(null);
  };

  const handleWheel = (e) => {
    if (e.ctrlKey) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.2 : 0.2;
      handleZoom(delta);
    }
  };

  useEffect(() => {
    const el = document.getElementById("photoWrapper");
    if (el) el.addEventListener("wheel", handleWheel, { passive: false });
    return () => { if (el) el.removeEventListener("wheel", handleWheel); };
  }, [zoom]);

  return (
    <div style={s.overlay2} onClick={e => e.target === e.currentTarget && onClose()} onMouseMove={handleMove} onMouseUp={handleEnd} onTouchMove={handleMove} onTouchEnd={handleEnd}>
      <div style={{position:"absolute", top:24, right:24, display:"flex", gap:12, zIndex:120}}>
        <button style={{...s.iconCircle, background:"rgba(0,0,0,0.6)", border:"1px solid rgba(255,255,255,0.1)", width:44, height:44, color:"#fff"}} onClick={() => handleZoom(0.5)}>{IC.plus}</button>
        <button style={{...s.iconCircle, background:"rgba(0,0,0,0.6)", border:"1px solid rgba(255,255,255,0.1)", width:44, height:44, color:"#fff"}} onClick={() => handleZoom(-0.5)}>{IC.minus}</button>
        <button style={{...s.iconCircle, background:"#EF476F", border:"none", color:"#fff", marginLeft:8, width:44, height:44, boxShadow:"0 4px 12px rgba(239,71,111,0.3)"}} onClick={onClose}>{IC.x}</button>
      </div>
      
      <div id="photoWrapper" style={{width:"100%", height:"100%", display:"flex", alignItems:"center", justifyContent:"center", overflow:"hidden", cursor: zoom > 1 ? "grab" : "default"}}
           onMouseDown={handleStart} onTouchStart={handleStart}>
        <img 
          src={photo.url} 
          style={{
            maxWidth:"95%", 
            maxHeight:"95%", 
            objectFit:"contain", 
            transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})`,
            transition: dragging ? "none" : "transform 0.2s cubic-bezier(0.16,1,0.3,1)",
            boxShadow: "0 20px 50px rgba(0,0,0,0.5)",
            borderRadius: 8
          }} 
          draggable="false"
        />
      </div>
      
      <div style={{position:"absolute", bottom:30, left:"50%", transform:"translateX(-50%)", background:"rgba(0,0,0,0.6)", backdropFilter:"blur(8px)", padding:"12px 24px", borderRadius:20, textAlign:"center", color:"#fff"}}>
        <div style={{fontFamily:"'DM Sans',sans-serif", fontWeight:800, fontSize:15}}>{fmtDate(photo.date)}</div>
        <div style={{fontSize:11, color:"#FF6B35", fontWeight:700, textTransform:"uppercase", marginTop:2}}>{photo.tag}</div>
      </div>
    </div>
  );
}
