// ─── Uebungs-Bibliothek (Liste, Muskelkarte, Uebung anlegen/bearbeiten) ───
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

// ─── BIBLIOTHEK ───────────────────────────────────────────────────────────────
const MUSCLE_GROUPS=["Arme","Rücken","Brust","Schultern","Bauch","Oberschenkel","Unterschenkel","Gesäß"];
const TRAINING_TYPES=["Krafttraining","Entspannung","Cardio","HIIT","Mobility / Beweglichkeit","Stretching / Dehnen"];
const MUSCLE_COLORS={Arme:"#FF6B35",Rücken:"#A78BFA",Brust:"#00D9C0",Schultern:"#4361EE",Bauch:"#EF476F",Oberschenkel:"#FFD166",Unterschenkel:"#06D6A0",Gesäß:"#F72585"};
const TYPE_COLORS={Krafttraining:"#3B82F6",Entspannung:"#10B981",Cardio:"#F59E0B",HIIT:"#EF476F","Mobility / Beweglichkeit":"#CBFF8C","Stretching / Dehnen":"#FF9F1C"};

function LibraryPage({library,setLibrary,notify}){
  const [filterMuscle,setFilterMuscle]=useState([]);
  const [filterType,setFilterType]=useState([]);
  const [search,setSearch]=useState("");
  const [showForm,setShowForm]=useState(false);
  const [editEx,setEditEx]=useState(null);
  const [detailEx,setDetailEx]=useState(null);
  const [showFilters, setShowFilters] = useState(false);

  const filtered=library.filter(ex=>{
    const matchSearch=!search||ex.name.toLowerCase().includes(search.toLowerCase());
    const matchMuscle=!filterMuscle.length||filterMuscle.some(m=>ex.muscles?.includes(m));
    const matchType=!filterType.length||filterType.some(t=>ex.types?.includes(t));
    return matchSearch&&matchMuscle&&matchType;
  });

  const [equipModalEx, setEquipModalEx] = useState(null);
  const [descModalEx, setDescModalEx] = useState(null);

  const delEx=id=>{
    // Tombstone merken, damit ein veralteter Cloud-Snapshot die Löschung nicht rückgängig macht
    try{const t=JSON.parse(localStorage.getItem("ff_lib_deleted")||"[]");if(!t.includes(id)){t.push(id);localStorage.setItem("ff_lib_deleted",JSON.stringify(t.slice(-500)));}}catch(e){}
    setLibrary(l=>l.filter(e=>e.id!==id));notify("Übung gelöscht");
  };
  const saveEx=ex=>{
    // _m = Zuletzt-geändert-Zeitstempel, damit beim Zusammenführen die neuere Version gewinnt
    if(editEx){setLibrary(l=>l.map(e=>e.id===editEx.id?{...editEx,...ex,_m:Date.now()}:e));notify("Übung aktualisiert ✏️");}
    else{setLibrary(l=>[...l,{...ex,id:Date.now(),_m:Date.now()}]);notify("Übung gespeichert! 💪");}
    setShowForm(false);setEditEx(null);
  };

  const toggleArr=(arr,setArr,val)=>setArr(a=>a.includes(val)?a.filter(x=>x!==val):[...a,val]);

  return(
    <div style={s.page}>
      <div style={s.pageHead}>
        <div><h1 style={s.pageTitle}>Bibliothek</h1><p style={s.pageSub}>{library.length} Übungen gespeichert</p></div>
        <button style={s.primaryBtn} onClick={()=>{setEditEx(null);setShowForm(true);}}>{IC.plus} Übung erstellen</button>
      </div>

      {/* Search + Filter */}
      <div style={{background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:16,padding:20,marginBottom:22,backdropFilter:"blur(15px)",WebkitBackdropFilter:"blur(15px)"}}>
        <div style={{display:"flex",gap:10,marginBottom:18}}>
          <div style={{position:"relative",flex:1}}>
            <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",color:"#666",display:"flex"}}>{IC.search}</span>
            <input style={{...s.inp,paddingLeft:36}} placeholder="Übung suchen..." value={search} onChange={e=>setSearch(e.target.value)}/>
          </div>
          <button
            style={{...s.iconCircle, width:40, height:40, borderRadius:11, position:"relative", ...(showFilters?s.iconOn:{})}}
            onClick={()=>setShowFilters(!showFilters)}
            title="Filter ein/ausblenden"
          >
            {IC.filter}
            {(filterMuscle.length+filterType.length)>0&&<span style={{position:"absolute",top:-5,right:-5,minWidth:16,height:16,borderRadius:8,background:"linear-gradient(135deg,#FF6B35,#FF8C5A)",color:"#fff",fontSize:9,fontWeight:900,display:"flex",alignItems:"center",justifyContent:"center",padding:"0 4px",boxShadow:"0 0 10px rgba(255,107,53,0.5)"}}>{filterMuscle.length+filterType.length}</span>}
          </button>
          {(filterMuscle.length||filterType.length)>0&&<button style={{...s.secBtn,padding:"10px 14px",fontSize:11, borderRadius:9}} onClick={()=>{setFilterMuscle([]);setFilterType([]);}}>✕ Reset</button>}
        </div>

        {showFilters && (
          <div className="dropIn" style={{background:"rgba(255,255,255,0.02)", padding:16, borderRadius:14, border:"1px solid rgba(255,255,255,0.06)", marginBottom:5}}>
            <div style={{marginBottom:18}}>
              <div style={{fontSize:11,fontWeight:700,color:"#666",textTransform:"uppercase",letterSpacing:"1px",marginBottom:10}}>Muskelgruppe</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {MUSCLE_GROUPS.map(m=>(
                  <button key={m} onClick={()=>toggleArr(filterMuscle,setFilterMuscle,m)} style={{background:filterMuscle.includes(m)?MUSCLE_COLORS[m]+"30":"rgba(255,255,255,0.04)",border:`1px solid ${filterMuscle.includes(m)?MUSCLE_COLORS[m]:"rgba(255,255,255,0.08)"}`,borderRadius:20,padding:"6px 14px",color:filterMuscle.includes(m)?MUSCLE_COLORS[m]:"#888",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",transition:"all 0.15s"}}>{m}</button>
                ))}
              </div>
            </div>
            <div>
              <div style={{fontSize:11,fontWeight:700,color:"#666",textTransform:"uppercase",letterSpacing:"1px",marginBottom:10}}>Trainingsart</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {TRAINING_TYPES.map(t=>(
                  <button key={t} onClick={()=>toggleArr(filterType,setFilterType,t)} style={{background:filterType.includes(t)?TYPE_COLORS[t]+"30":"rgba(255,255,255,0.04)",border:`1px solid ${filterType.includes(t)?TYPE_COLORS[t]:"rgba(255,255,255,0.08)"}`,borderRadius:20,padding:"6px 14px",color:filterType.includes(t)?TYPE_COLORS[t]:"#888",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",transition:"all 0.15s"}}>{t}</button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Exercises Grid */}
      {(search||filterMuscle.length>0||filterType.length>0)&&filtered.length>0&&(
        <div style={{fontSize:12,fontWeight:700,color:"#666",marginBottom:12}}>{filtered.length} von {library.length} Übungen</div>
      )}
      {!filtered.length ? (
        <div style={{textAlign:"center",padding:"80px 20px",color:"#555",border:"2px dashed #1E1E24",borderRadius:18}}>
          <div style={{fontSize:48,marginBottom:16}}>🏋️</div>
          <div style={{fontSize:16,fontWeight:600,marginBottom:8,color:"#888"}}>{library.length?'Keine Übungen gefunden':'Noch keine Übungen'}</div>
          <div style={{fontSize:13}}>{library.length?'Filter anpassen':'Erstelle deine erste Übung über den Button oben!'}</div>
        </div>
      ) : (
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(260px,1fr))",gap:16}}>
          {filtered.map(ex => (
            <LibraryCard key={ex.id} ex={ex} setDetailEx={setDetailEx} setEditEx={setEditEx} setShowForm={setShowForm} delEx={delEx} setEquipModalEx={setEquipModalEx} setDescModalEx={setDescModalEx} />
          ))}
        </div>
      )}

      {/* Equipment Picker Modal */}
      {equipModalEx && (
        <EquipmentPickerModal 
          exercise={equipModalEx} 
          onSave={(items) => {
            setLibrary(l => l.map(e => e.id === equipModalEx.id ? { ...e, equipment: items, _m: Date.now() } : e));
            setEquipModalEx(null);
            notify("Geräte aktualisiert! ⚙️");
          }} 
          onClose={() => setEquipModalEx(null)} 
        />
      )}

      {/* Exercise Form Modal */}
      {showForm && <ExerciseFormModal exercise={editEx} onSave={saveEx} onClose={()=>{setShowForm(false);setEditEx(null);}}/>}

      {/* Detail Modal */}
      {detailEx && <ExerciseDetailModal exercise={detailEx} onClose={()=>setDetailEx(null)} onEdit={()=>{setEditEx(detailEx);setDetailEx(null);setShowForm(true);}} onDelete={()=>{delEx(detailEx.id);setDetailEx(null);}}/>}

      {/* Description Edit Modal */}
      {descModalEx && (
        <DescriptionEditModal 
          exercise={descModalEx} 
          onSave={(desc) => {
            setLibrary(l => l.map(e => e.id === descModalEx.id ? { ...e, description: desc, _m: Date.now() } : e));
            setDescModalEx(null);
            notify("Beschreibung aktualisiert! 📝");
          }} 
          onClose={() => setDescModalEx(null)} 
        />
      )}
    </div>
  );
}

// Helper component to keep the code clean
function LibraryCard({ex, setDetailEx, setEditEx, setShowForm, delEx, setEquipModalEx, setDescModalEx}) {
  const accent=MUSCLE_COLORS[(ex.muscles||[])[0]]||"#FF6B35";
  return (
    <div style={{background:"linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.02) 100%)",border:"1px solid rgba(255,255,255,0.15)",borderTop:`3px solid ${accent}`,borderRadius:16,overflow:"hidden",transition:"transform 0.2s,box-shadow 0.2s",cursor:"pointer", display:"flex", flexDirection:"column", height:"100%", backdropFilter:"blur(24px) saturate(180%)", WebkitBackdropFilter:"blur(24px) saturate(180%)", boxShadow: "inset 0 1px 2px rgba(255,255,255,0.2), 0 8px 32px rgba(0,0,0,0.4)"}} className="planCard libCard" onClick={()=>setDetailEx(ex)}>
      <div className="libMedia" style={{height:120,background:`linear-gradient(160deg, ${accent}0E 0%, rgba(255,255,255,0.02) 60%)`,display:"flex",alignItems:"center",justifyContent:"center",position:"relative",overflow:"hidden", flexShrink:0}}>
        {ex.thumbnail?(
          <MediaDisplay src={ex.thumbnail} style={{width:"100%",height:"100%",objectFit:"contain"}}/>
        ):(
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:8,color:accent+"55"}}>
            <svg width="48" height="48" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1"><path d="M6.5 6.5h11M6.5 17.5h11"/><rect x="2" y="5" width="3" height="14" rx="1.5"/><rect x="19" y="5" width="3" height="14" rx="1.5"/><path d="M5 12h14"/></svg>
          </div>
        )}
        <div style={{position:"absolute",left:0,right:0,bottom:0,height:44,background:"linear-gradient(180deg,transparent,rgba(13,13,15,0.55))",pointerEvents:"none"}}/>
        <div style={{position:"absolute",top:8,right:8,background:"#FF6B35",borderRadius:"50%",width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",cursor:"pointer",boxShadow:"0 4px 12px rgba(255,107,53,0.3)"}} onClick={e=>{e.stopPropagation();setDescModalEx(ex);}}>
          <span style={{fontSize:13,fontWeight:900,fontFamily:"'DM Sans',sans-serif"}}>i</span>
        </div>
      </div>
      <div style={{padding:"14px 16px", flex: 1, display: "flex", flexDirection: "column"}}>
        <div style={{fontFamily:"'DM Sans',sans-serif",fontWeight:800,fontSize:15,marginBottom:12,letterSpacing:"-0.3px"}}>{ex.name}</div>
        
        {/* Row 1: Muskelgruppen Label */}
        <div style={{fontSize:9,fontWeight:700,color:"#666",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>Muskelgruppen</div>
        {/* Row 2: Muskelgruppen Tags */}
        <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:12}}>
          {(ex.muscles||[]).length > 0 
            ? ex.muscles.map(m=><span key={m} style={{fontSize:9,background:MUSCLE_COLORS[m]+"15",color:MUSCLE_COLORS[m],borderRadius:7,padding:"2px 8px",fontWeight:800}}>{m}</span>)
            : <span style={{fontSize:9,color:"#444",fontStyle:"italic"}}>Keine angegeben</span>
          }
        </div>

        {/* Row 3: Trainingsart Label */}
        <div style={{fontSize:9,fontWeight:700,color:"#666",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:5}}>Trainingsart</div>
        {/* Row 4: Trainingsart Tags */}
        <div style={{display:"flex",flexWrap:"wrap",gap:4,marginBottom:14}}>
          {(ex.types||[]).length > 0
            ? ex.types.map(t=><span key={t} style={{fontSize:9,background:TYPE_COLORS[t]+"15",color:TYPE_COLORS[t],borderRadius:7,padding:"2px 8px",fontWeight:800}}>{t}</span>)
            : <span style={{fontSize:9,color:"#444",fontStyle:"italic"}}>Keine angegeben</span>
          }
        </div>

        <div style={{display:"flex",justifyContent:"flex-end",gap:10,borderTop:"1px solid rgba(255,255,255,0.05)",paddingTop:12, marginTop: "auto"}}>
          <button 
            style={{
              width: 32, height: 32,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: ex.equipment?.length ? "#FFB703" : "#666",
              filter: ex.equipment?.length ? "drop-shadow(0 0 6px rgba(255,183,3,0.4))" : "none",
              background: ex.equipment?.length ? "rgba(255,183,3,0.12)" : "rgba(255,255,255,0.03)",
              border: ex.equipment?.length ? "1px solid rgba(255,183,3,0.3)" : "1px solid rgba(255,255,255,0.05)",
              borderRadius: 8,
              cursor: "pointer",
              transition: "all 0.2s"
            }} 
            className="iconBtn" 
            onClick={e=>{e.stopPropagation();setEquipModalEx(ex);}}
          >
            {IC.dumbbell}
          </button>
          <button 
            style={{
              width: 32, height: 32,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: ex.hiitTimer?.enabled ? "#FF6B35" : "#666",
              filter: ex.hiitTimer?.enabled ? "drop-shadow(0 0 6px rgba(255,107,53,0.5))" : "none",
              background: ex.hiitTimer?.enabled ? "rgba(255,107,53,0.12)" : "rgba(255,255,255,0.03)",
              border: ex.hiitTimer?.enabled ? "1px solid rgba(255,107,53,0.3)" : "1px solid rgba(255,255,255,0.05)",
              borderRadius: 8,
              cursor: "pointer",
              transition: "all 0.2s"
            }} 
            className="iconBtn" 
            onClick={e=>{e.stopPropagation();setEditEx(ex);setShowForm(true);}}
            title="HIIT Timer konfigurieren"
          >
            {IC.timer}
          </button>
          <button 
            style={{
              width: 32, height: 32,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#666",
              background: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.05)",
              borderRadius: 8,
              cursor: "pointer",
              transition: "all 0.2s"
            }} 
            className="iconBtn" 
            onClick={e=>{e.stopPropagation();setEditEx(ex);setShowForm(true);}}
          >
            {IC.edit}
          </button>
          <button 
            style={{
              width: 32, height: 32,
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#EF476F88",
              background: "rgba(239,71,111,0.05)",
              border: "1px solid rgba(239,71,111,0.1)",
              borderRadius: 8,
              cursor: "pointer",
              transition: "all 0.2s"
            }} 
            className="iconBtn" 
            onClick={e=>{e.stopPropagation();delEx(ex.id);}}
          >
            {IC.trash}
          </button>
        </div>
      </div>
    </div>
  );
}


function ExerciseFormModal({exercise,onSave,onClose}){
  const [name,setName]=useState(exercise?.name||"");
  const [desc,setDesc]=useState(exercise?.description||"");
  const [sets,setSets]=useState(exercise?.sets||"");
  const [reps,setReps]=useState(exercise?.reps||"");
  const [weight,setWeight]=useState(exercise?.weight||"");
  const [kcal,setKcal]=useState(exercise?.kcal||"");
  const [km,setKm]=useState(exercise?.km||"");
  const [incline,setIncline]=useState(exercise?.incline||"");
  const [tempo,setTempo]=useState(exercise?.tempo||"");
  const [trackSets,setTrackSets]=useState(exercise?.trackSets??true);
  const [trackReps,setTrackReps]=useState(exercise?.trackReps??true);
  const [trackWeight,setTrackWeight]=useState(exercise?.trackWeight??true);
  const [trackKcal,setTrackKcal]=useState(exercise?.trackKcal??false);
  const [trackKm,setTrackKm]=useState(exercise?.trackKm??false);
  const [trackIncline,setTrackIncline]=useState(exercise?.trackIncline??false);
  const [trackTempo,setTrackTempo]=useState(exercise?.trackTempo??false);

  const [muscles,setMuscles]=useState(exercise?.muscles||[]);
  const [types,setTypes]=useState(exercise?.types||[]);
  const [equipment,setEquipment]=useState(exercise?.equipment||[]);
  const [trackGPS,setTrackGPS]=useState(exercise?.trackGPS||false);

  const [hiitEnabled, setHiitEnabled] = useState(exercise?.hiitTimer?.enabled || false);
  const [hiitDuration, setHiitDuration] = useState(exercise?.hiitTimer?.duration || 30);
  const [thumbnail,setThumbnail]=useState(exercise?.thumbnail||null);
  const [uploading,setUploading]=useState(false);
  const fileRef=useRef();

  const toggleArr=(arr,setArr,val)=>setArr(a=>a.includes(val)?a.filter(x=>x!==val):[...a,val]);

  const handleImg=async(file)=>{
    if(!file)return;
    setUploading(true);
    try{
      // Try Firebase Storage first
      const url=await uploadToStorage(file,`exercises/${Date.now()}_${file.name}`);
      setThumbnail(url);
      setUploading(false);
    }catch{
      // Fallback: base64
      if (file.type.includes("video")) {
        readFile(file).then(d=>{ setThumbnail(d); setUploading(false); });
      } else {
        const reader=new FileReader();
        reader.onload=async(e)=>{
          const img=new Image();
          img.onload=()=>{
            const canvas=document.createElement("canvas");
            const MAX=300;
            let w=img.width,h=img.height;
            if(w>h){if(w>MAX){h=h*(MAX/w);w=MAX;}}else{if(h>MAX){w=w*(MAX/h);h=MAX;}}
            canvas.width=w;canvas.height=h;
            canvas.getContext("2d").drawImage(img,0,0,w,h);
            setThumbnail(canvas.toDataURL("image/jpeg",0.75));
            setUploading(false);
          };
          img.src=e.target.result;
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const save=()=>{
    if(!name.trim())return;
    onSave({name:name.trim(),description:desc,sets,reps,weight,kcal,km,incline,tempo,trackSets,trackReps,trackWeight,trackKcal,trackKm,trackIncline,trackTempo,trackGPS,muscles,types,equipment,thumbnail, hiitTimer: { enabled: hiitEnabled, duration: parseInt(hiitDuration) || 30 }});

  };


  return ReactDOM.createPortal(
    <div style={s.overlay2} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...s.modal,maxWidth:520,maxHeight:"88vh",overflowY:"auto",background:"rgba(16,16,22,0.97)",backdropFilter:"blur(32px) saturate(180%)",WebkitBackdropFilter:"blur(32px) saturate(180%)",border:"1px solid rgba(255,255,255,0.2)",boxShadow:"inset 0 1px 1px rgba(255,255,255,0.1), 0 32px 80px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.05)"}}>
        <h2 style={s.modalTitle}>{exercise?"Übung bearbeiten":"Neue Übung"}</h2>

        <div style={s.fg}><label style={s.lbl}>Name *</label><input style={s.inp} value={name} onChange={e=>setName(e.target.value)} placeholder="z. B. Bankdrücken"/></div>
        
        {/* New Field Grid */}
        {/* Tracking Configuration */}
        <div style={{fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:"1px",marginBottom:10,paddingTop:14,borderTop:"1px solid rgba(255,255,255,0.07)"}}>Angezeigte Felder (Tracken)</div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:9,marginBottom:14}}>
          {[
            ["Sets",trackSets,setTrackSets,"#00D9C0"],
            ["Reps",trackReps,setTrackReps,"#FF6B35"],
            ["Weight",trackWeight,setTrackWeight,"#A78BFA"],
            ["kcal",trackKcal,setTrackKcal,"#FF6B6B"],
            ["km",trackKm,setTrackKm,"#4CC9F0"],
            ["Incline",trackIncline,setTrackIncline,"#FFD166"],
            ["km/h",trackTempo,setTrackTempo,"#EF476F"],
            ["GPS Track",trackGPS,setTrackGPS,"#06D6A0"]
          ].map(([label,val,set,color])=>(


            <div key={label} onClick={()=>set(!val)} style={{background:val?color+"15":"rgba(255,255,255,0.04)",border:`1px solid ${val?color:"rgba(255,255,255,0.08)"}`,borderRadius:9,padding:"8px 4px",textAlign:"center",cursor:"pointer",transition:"all 0.2s"}}>
              <div style={{fontSize:9,fontWeight:700,color:val?color:"#666",marginBottom:4}}>{label}</div>
              <div style={{width:16,height:16,borderRadius:4,border:`1px solid ${val?color:"#333"}`,margin:"0 auto",display:"flex",alignItems:"center",justifyContent:"center",background:val?color:"transparent"}}>
                {val&&<svg width="10" height="10" fill="none" viewBox="0 0 24 24" stroke="#fff" strokeWidth="4"><path d="M5 13l4 4L19 7"/></svg>}
              </div>
            </div>
          ))}
        </div>

        {/* Value Inputs (only visible if tracked or always for defaults) */}
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(60px, 1fr))",gap:9,marginBottom:14}}>
          <div style={{...s.fg,opacity:trackSets?1:0.3}}><label style={{...s.lbl,fontSize:10,color:"#00D9C0"}}>Sätze</label><input style={{...s.inp,padding:"8px"}} type="number" value={sets} onChange={e=>setSets(e.target.value)} placeholder="0" disabled={!trackSets}/></div>
          <div style={{...s.fg,opacity:trackReps?1:0.3}}><label style={{...s.lbl,fontSize:10,color:"#FF6B35"}}>Wdh</label><input style={{...s.inp,padding:"8px"}} type="number" value={reps} onChange={e=>setReps(e.target.value)} placeholder="0" disabled={!trackReps}/></div>
          <div style={{...s.fg,opacity:trackWeight?1:0.3}}><label style={{...s.lbl,fontSize:10,color:"#A78BFA"}}>kg</label><input style={{...s.inp,padding:"8px"}} type="number" value={weight} onChange={e=>setWeight(e.target.value)} placeholder="0" disabled={!trackWeight}/></div>
          <div style={{...s.fg,opacity:trackKcal?1:0.3}}><label style={{...s.lbl,fontSize:10,color:"#FF6B6B"}}>kcal</label><input style={{...s.inp,padding:"8px"}} type="number" value={kcal} onChange={e=>setKcal(e.target.value)} placeholder="0" disabled={!trackKcal}/></div>
          <div style={{...s.fg,opacity:trackKm?1:0.3}}><label style={{...s.lbl,fontSize:10,color:"#4CC9F0"}}>km</label><input style={{...s.inp,padding:"8px"}} type="number" value={km} onChange={e=>setKm(e.target.value)} placeholder="0" disabled={!trackKm}/></div>
          <div style={{...s.fg,opacity:trackIncline?1:0.3}}><label style={{...s.lbl,fontSize:10,color:"#FFD166"}}>Steig.</label><input style={{...s.inp,padding:"8px"}} type="text" value={incline} onChange={e=>setIncline(e.target.value)} placeholder="%" disabled={!trackIncline}/></div>
          <div style={{...s.fg,opacity:trackTempo?1:0.3}}><label style={{...s.lbl,fontSize:10,color:"#EF476F"}}>km/h</label><input style={{...s.inp,padding:"8px"}} type="text" value={tempo} onChange={e=>setTempo(e.target.value)} placeholder="km/h" disabled={!trackTempo}/></div>

        </div>

        {/* HIIT Timer Config */}
        <div style={{background:"rgba(255,255,255,0.02)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:12, padding:"12px 16px", marginBottom:18}}>
          <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: hiitEnabled ? 12 : 0}}>
            <div style={{display:"flex", alignItems:"center", gap:10}}>
              <div style={{color: hiitEnabled ? "#FF6B35" : "#444", filter: hiitEnabled ? "drop-shadow(0 0 5px rgba(255,107,53,0.4))" : "none"}}>{IC.timer}</div>
              <div>
                <div style={{fontWeight:700, fontSize:13, color: hiitEnabled ? "#F0EDE8" : "#888"}}>HIIT Timer</div>
                <div style={{fontSize:10, color:"#555"}}>Automatischer Countdown für Sätze</div>
              </div>
            </div>
            <div style={{...s.toggle, ...(hiitEnabled?s.toggleOn:{})}} onClick={()=>setHiitEnabled(!hiitEnabled)}>
              <div style={{...s.thumb, ...(hiitEnabled?s.thumbOn:{})}}/>
            </div>
          </div>
          {hiitEnabled && (
            <div style={{display:"flex", alignItems:"center", gap:12, paddingTop:10, borderTop:"1px solid rgba(255,255,255,0.05)"}} className="fadeIn">
              <label style={{fontSize:11, fontWeight:700, color:"#666"}}>Dauer (Sekunden):</label>
              <input 
                type="number" 
                style={{...s.inp, width:70, padding:"6px 10px", textAlign:"center", fontSize:13, fontWeight:800, color:"#FF6B35"}} 
                value={hiitDuration} 
                onChange={e=>setHiitDuration(e.target.value)}
              />
            </div>
          )}
        </div>


        <div style={s.fg}><label style={s.lbl}>Beschreibung</label><textarea style={{...s.inp,minHeight:70,resize:"vertical"}} value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Ausführung, Hinweise..."/></div>

        <div style={s.fg}>
          <label style={s.lbl}>Bild</label>
          <div style={{display:"flex",gap:10,alignItems:"center"}}>
            <input type="file" accept="image/*,video/*" ref={fileRef} style={{display:"none"}} onChange={e=>handleImg(e.target.files[0])}/>
            {thumbnail?(
              <div style={{width:80,height:60,borderRadius:10,overflow:"hidden",flexShrink:0,position:"relative",cursor:"pointer",background:"#0D0D0F"}} onClick={()=>fileRef.current.click()}>
                <MediaDisplay src={thumbnail} style={{width:"100%",height:"100%",objectFit:"contain"}}/>
                <div style={{position:"absolute",inset:0,background:"rgba(0,0,0,0.4)",display:"flex",alignItems:"center",justifyContent:"center",opacity:0,transition:"opacity 0.2s"}} onMouseEnter={e=>e.currentTarget.style.opacity=1} onMouseLeave={e=>e.currentTarget.style.opacity=0}><span style={{color:"#fff",fontSize:11}}>Ändern</span></div>
              </div>
            ):null}
            <button style={{...s.secBtn,padding:"10px 14px",fontSize:13}} onClick={()=>fileRef.current.click()}>
              {uploading?"⏳ ...":thumbnail?"Bild ändern":"📷 Bild hochladen"}
            </button>
          </div>
        </div>

        <div style={s.fg}>
          <label style={s.lbl}>Muskelgruppen</label>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {MUSCLE_GROUPS.map(m=>(
              <button key={m} onClick={()=>toggleArr(muscles,setMuscles,m)} style={{background:muscles.includes(m)?MUSCLE_COLORS[m]+"22":"rgba(255,255,255,0.04)",border:`1px solid ${muscles.includes(m)?MUSCLE_COLORS[m]:"rgba(255,255,255,0.08)"}`,borderRadius:20,padding:"6px 14px",color:muscles.includes(m)?MUSCLE_COLORS[m]:"#888",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",transition:"all 0.15s"}}>{m}</button>
            ))}
          </div>
        </div>

        <div style={{...s.fg,marginBottom:18}}>
          <label style={s.lbl}>Trainingsart</label>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {TRAINING_TYPES.map(t=>(
              <button key={t} onClick={()=>toggleArr(types,setTypes,t)} style={{background:types.includes(t)?TYPE_COLORS[t]+"22":"rgba(255,255,255,0.04)",border:`1px solid ${types.includes(t)?TYPE_COLORS[t]:"rgba(255,255,255,0.08)"}`,borderRadius:20,padding:"6px 14px",color:types.includes(t)?TYPE_COLORS[t]:"#888",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",transition:"all 0.15s"}}>{t}</button>
            ))}
          </div>
        </div>

        <div style={{...s.fg,marginBottom:22}}>
          <label style={s.lbl}>Benötigte Geräte</label>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {EQUIPMENT_OPTIONS.map(opt=>(
              <button key={opt} onClick={()=>toggleArr(equipment,setEquipment,opt)} style={{background:equipment.includes(opt)?"#FFB70322":"rgba(255,255,255,0.04)",border:`1px solid ${equipment.includes(opt)?"#FFB703":"rgba(255,255,255,0.08)"}`,borderRadius:20,padding:"6px 14px",color:equipment.includes(opt)?"#FFB703":"#888",cursor:"pointer",fontSize:12,fontWeight:600,fontFamily:"'DM Sans',sans-serif",transition:"all 0.15s"}}>{opt}</button>
            ))}
          </div>
        </div>

        <div style={{display:"flex",gap:10}}>
          <button style={s.secBtn} onClick={onClose}>Abbrechen</button>
          <button style={{...s.primaryBtn,flex:1}} onClick={save} disabled={!name.trim()}>💾 Speichern</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

// Körper-Silhouette (vorne/hinten) mit hervorgehobenen Muskelgruppen
function MuscleBodyMap({muscles=[]}){
  if(!muscles.length)return null;
  const on=m=>muscles.includes(m);
  const fill=(m)=>on(m)?MUSCLE_COLORS[m]+"CC":"rgba(255,255,255,0.05)";
  const glow=(m)=>on(m)?{filter:`drop-shadow(0 0 5px ${MUSCLE_COLORS[m]}90)`}:{};
  const base="#1B1B21", baseStroke="rgba(255,255,255,0.09)";

  const Silhouette=({back})=>(
    <svg viewBox="0 0 100 205" style={{width:"100%",maxWidth:110,height:"auto",display:"block"}}>
      {/* Grundkörper */}
      <circle cx="50" cy="13" r="9.5" fill={base} stroke={baseStroke}/>
      <rect x="45" y="21" width="10" height="8" rx="3" fill={base}/>
      <path d="M28 34 Q50 24 72 34 L74 70 Q66 80 62 88 L62 100 L38 100 L38 88 Q34 80 26 70 Z" fill={base} stroke={baseStroke}/>
      <path d="M27 36 Q22 40 20 52 L15 82 Q14 90 18 92 L23 93 Q26 90 26 84 L30 55 Z" fill={base} stroke={baseStroke}/>
      <path d="M73 36 Q78 40 80 52 L85 82 Q86 90 82 92 L77 93 Q74 90 74 84 L70 55 Z" fill={base} stroke={baseStroke}/>
      <path d="M38 100 L36 140 Q36 150 38 168 L40 195 L47 195 L48 150 L48 108 Z" fill={base} stroke={baseStroke}/>
      <path d="M62 100 L64 140 Q64 150 62 168 L60 195 L53 195 L52 150 L52 108 Z" fill={base} stroke={baseStroke}/>
      {/* Schultern */}
      <ellipse cx="31" cy="37" rx="7" ry="5.5" fill={fill("Schultern")} style={glow("Schultern")}/>
      <ellipse cx="69" cy="37" rx="7" ry="5.5" fill={fill("Schultern")} style={glow("Schultern")}/>
      {/* Arme (Ober- + Unterarm) */}
      <ellipse cx="23.5" cy="52" rx="5" ry="11" fill={fill("Arme")} style={glow("Arme")}/>
      <ellipse cx="76.5" cy="52" rx="5" ry="11" fill={fill("Arme")} style={glow("Arme")}/>
      <ellipse cx="19.5" cy="76" rx="4" ry="10" fill={fill("Arme")} style={glow("Arme")}/>
      <ellipse cx="80.5" cy="76" rx="4" ry="10" fill={fill("Arme")} style={glow("Arme")}/>
      {back?(
        <>
          {/* Rücken */}
          <path d="M34 42 Q50 38 66 42 L64 68 Q50 74 36 68 Z" fill={fill("Rücken")} style={glow("Rücken")}/>
          {/* Gesäß */}
          <ellipse cx="43.5" cy="95" rx="8" ry="7" fill={fill("Gesäß")} style={glow("Gesäß")}/>
          <ellipse cx="56.5" cy="95" rx="8" ry="7" fill={fill("Gesäß")} style={glow("Gesäß")}/>
        </>
      ):(
        <>
          {/* Brust */}
          <ellipse cx="41.5" cy="47" rx="8.5" ry="6.5" fill={fill("Brust")} style={glow("Brust")}/>
          <ellipse cx="58.5" cy="47" rx="8.5" ry="6.5" fill={fill("Brust")} style={glow("Brust")}/>
          {/* Bauch */}
          <rect x="42.5" y="57" width="15" height="24" rx="5" fill={fill("Bauch")} style={glow("Bauch")}/>
        </>
      )}
      {/* Oberschenkel */}
      <ellipse cx="42" cy="120" rx="6.5" ry="17" fill={fill("Oberschenkel")} style={glow("Oberschenkel")}/>
      <ellipse cx="58" cy="120" rx="6.5" ry="17" fill={fill("Oberschenkel")} style={glow("Oberschenkel")}/>
      {/* Unterschenkel */}
      <ellipse cx="42.5" cy="163" rx="5" ry="14" fill={fill("Unterschenkel")} style={glow("Unterschenkel")}/>
      <ellipse cx="57.5" cy="163" rx="5" ry="14" fill={fill("Unterschenkel")} style={glow("Unterschenkel")}/>
    </svg>
  );

  return (
    <div style={{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:14,padding:"12px 10px 6px",marginBottom:16}}>
      <div style={{display:"flex",justifyContent:"center",gap:24}}>
        <div style={{textAlign:"center"}}>
          <Silhouette back={false}/>
          <div style={{fontSize:9,fontWeight:800,color:"#555",textTransform:"uppercase",letterSpacing:0.5,marginTop:4}}>Vorne</div>
        </div>
        <div style={{textAlign:"center"}}>
          <Silhouette back={true}/>
          <div style={{fontSize:9,fontWeight:800,color:"#555",textTransform:"uppercase",letterSpacing:0.5,marginTop:4}}>Hinten</div>
        </div>
      </div>
    </div>
  );
}

function ExerciseDetailModal({exercise,onClose,onEdit,onDelete}){
  return(
    <div style={s.overlay2} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...s.modal,maxWidth:480}}>
        <h2 style={{...s.modalTitle,marginBottom:12}}>{exercise.name}</h2>
        {exercise.thumbnail && <div style={{width:"100%",height:200,borderRadius:12,overflow:"hidden",marginBottom:16,background:"#0D0D0F"}}><MediaDisplay src={exercise.thumbnail} style={{width:"100%",height:"100%",objectFit:"contain"}}/></div>}
        {exercise.description&&<p style={{color:"#aaa",fontSize:14,lineHeight:1.6,marginBottom:16}}>{exercise.description}</p>}
        <MuscleBodyMap muscles={exercise.muscles||[]}/>
        <div style={{display:"flex",flexWrap:"wrap",gap:5,marginBottom:20}}>
          {(exercise.muscles||[]).map(m=><span key={m} style={{fontSize:11,background:MUSCLE_COLORS[m]+"20",color:MUSCLE_COLORS[m],borderRadius:10,padding:"3px 10px",fontWeight:700}}>{m}</span>)}
          {(exercise.types||[]).map(t=><span key={t} style={{fontSize:11,background:TYPE_COLORS[t]+"20",color:TYPE_COLORS[t],borderRadius:10,padding:"3px 10px",fontWeight:700}}>{t}</span>)}
        </div>
        <div style={{display:"flex",gap:10}}>
          <button style={s.secBtn} onClick={onClose}>Schließen</button>
          <button style={{...s.secBtn, background: "rgba(239,71,111,0.15)", borderColor: "#EF476F", color: "#EF476F", textShadow: "0 0 10px rgba(239,71,111,0.5)", boxShadow: "0 0 15px rgba(239,71,111,0.3), inset 0 0 10px rgba(239,71,111,0.2)"}} onClick={onDelete}>{IC.trash} Löschen</button>
          <button style={{...s.primaryBtn, flex:1, background: "rgba(0,217,192,0.15)", borderColor: "#00D9C0", color: "#00D9C0", textShadow: "0 0 10px rgba(0,217,192,0.5)", boxShadow: "0 0 15px rgba(0,217,192,0.3), inset 0 0 10px rgba(0,217,192,0.2)"}} onClick={onEdit}>{IC.edit} Bearbeiten</button>
        </div>
      </div>
    </div>
  );
}

function EquipmentPickerModal({exercise,onSave,onClose}){
  const [selected,setSelected]=useState(exercise?.equipment||[]);
  const toggle=(opt)=>setSelected(s=>s.includes(opt)?s.filter(x=>x!==opt):[...s,opt]);

  return ReactDOM.createPortal(
    <div style={{...s.overlay2, zIndex: 1000}} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...s.modal,maxWidth:360,maxHeight:"88vh",overflowY:"auto",background:"rgba(16,16,22,0.97)",backdropFilter:"blur(32px) saturate(180%)",WebkitBackdropFilter:"blur(32px) saturate(180%)",border:"1px solid rgba(255,255,255,0.2)",boxShadow:"inset 0 1px 1px rgba(255,255,255,0.1), 0 32px 80px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.05)"}} className="dropIn">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{color:"#FFB703"}}>{IC.dumbbell}</div>
            <h3 style={{...s.modalTitle,margin:0,fontSize:17}}>Geräte auswählen</h3>
          </div>
          <button style={{background:"transparent",border:"none",color:"#666",cursor:"pointer",display:"flex"}} onClick={onClose}>{IC.x}</button>
        </div>
        <p style={{fontSize:12,color:"#666",marginBottom:16,marginTop:-8}}>Welches Equipment wird für "{exercise.name}" benötigt?</p>
        
        <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:20}}>
          {EQUIPMENT_OPTIONS.map(opt=>{
            const isSel=selected.includes(opt);
            return(
              <div key={opt} onClick={()=>toggle(opt)} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 14px",background:isSel?"rgba(255,183,3,0.05)":"rgba(255,255,255,0.03)",border:`1px solid ${isSel?"#FFB703":"rgba(255,255,255,0.07)"}`,borderRadius:12,cursor:"pointer",transition:"all 0.15s"}}>
                <div style={{width:20,height:20,borderRadius:6,border:`2px solid ${isSel?"#FFB703":"#333"}`,background:isSel?"#FFB703":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,transition:"all 0.2s"}}>
                  {isSel&&<svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="#000" strokeWidth="3.5"><path d="M5 13l4 4L19 7"/></svg>}
                </div>
                <span style={{fontSize:14,fontWeight:600,color:isSel?"#F0EDE8":"#888"}}>{opt}</span>
              </div>
            );
          })}
        </div>
        
        <div style={{display:"flex",gap:10}}>
          <button style={{...s.secBtn,flex:1}} onClick={onClose}>Abbrechen</button>
          <button style={{...s.primaryBtn,flex:1.5}} onClick={()=>onSave(selected)}>✓ Speichern</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function DescriptionEditModal({exercise,onSave,onClose}){
  const [desc,setDesc]=useState(exercise?.description||"");

  return ReactDOM.createPortal(
    <div style={{...s.overlay2, zIndex: 1000}} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...s.modal,maxWidth:420,maxHeight:"88vh",overflowY:"auto",background:"rgba(16,16,22,0.97)",backdropFilter:"blur(32px) saturate(180%)",WebkitBackdropFilter:"blur(32px) saturate(180%)",border:"1px solid rgba(255,255,255,0.2)",boxShadow:"inset 0 1px 1px rgba(255,255,255,0.1), 0 32px 80px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.05)"}} className="dropIn">
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{color:"#A78BFA"}}>{IC.alert}</div>
            <h3 style={{...s.modalTitle,margin:0,fontSize:17}}>Beschreibung anpassen</h3>
          </div>
          <button style={{background:"transparent",border:"none",color:"#666",cursor:"pointer",display:"flex"}} onClick={onClose}>{IC.x}</button>
        </div>
        <div style={s.fg}>
          <label style={s.lbl}>Beschreibung – {exercise.name}</label>
          <textarea 
            style={{...s.inp,minHeight:140,resize:"vertical",fontSize:14,lineHeight:1.6}} 
            value={desc} 
            onChange={e=>setDesc(e.target.value)} 
            placeholder="Ausführung, Hinweise, Tipps..."
            autoFocus
          />
        </div>
        <div style={{display:"flex",gap:10,marginTop:6}}>
          <button style={s.secBtn} onClick={onClose}>Abbrechen</button>
          <button style={{...s.primaryBtn,flex:1}} onClick={()=>onSave(desc)}>💾 Speichern</button>
        </div>
      </div>
    </div>,
    document.body
  );
}
