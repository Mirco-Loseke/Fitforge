// ─── Wochenplan inkl. KI-Wochenplaner ───
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

// ─── WOCHENPLAN ───────────────────────────────────────────────────────────────
const WP_DAY_NAMES=["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
const WP_DAY_SHORT=["Mo","Di","Mi","Do","Fr","Sa","So"];
const MEAL_PRESETS=["Frühstück","Mittagessen","Abendessen","Snack","Pre-Workout","Post-Workout"];
const ENTRY_TYPES={
  training:{color:"#3B82F6",bg:"#1e3a5f",label:"Training",icon:"🏋️"},
  meal:    {color:"#22C55E",bg:"#14532d",label:"Mahlzeit", icon:"🥗"},
  stretching:{color:"#FF9F1C",bg:"#4a2c0a",label:"Dehnen", icon:"🧘"},
  rest:    {color:"#6B7280",bg:"#1f2937",label:"Ruhetag",  icon:"💤"},
  other:   {color:"#F59E0B",bg:"#451a03",label:"Sonstiges",icon:"📌"},
};

function getMonday(d){const date=new Date(d);const day=date.getDay();const diff=date.getDate()-day+(day===0?-6:1);date.setDate(diff);date.setHours(0,0,0,0);return date;}
function addDays(d,n){const r=new Date(d);r.setDate(r.getDate()+n);return r;}
function fmtShort(d){return d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"});}
function uid(){return Math.random().toString(36).slice(2,9);}

function WochenplanPage({weekPlans,setWeekPlans,data,user,library,notify,favFoods=[],nutrition={}}){
  const [currentMonday,setCurrentMonday]=useState(()=>getMonday(new Date()));
  const [showEntryForm,setShowEntryForm]=useState(false);
  const [editEntry,setEditEntry]=useState(null);
  const [entryDay,setEntryDay]=useState(0);
  const [showTemplates,setShowTemplates]=useState(false);
  const [saveName,setSaveName]=useState("");
  const [showSaveModal,setShowSaveModal]=useState(false);
  const [templates,setTemplates]=useState(()=>{try{return JSON.parse(localStorage.getItem("ff_wptemplates")||"[]");}catch{return [];}});
  
  const [viewMode, setViewMode] = useState(() => window.innerWidth <= 768 ? 1 : 7);
  const [dayOffset, setDayOffset]=useState(0);
  const [timelineMode, setTimelineMode]=useState(false);

  const switchToMode = (m) => {
    setViewMode(m);
    if (m === 7) { setDayOffset(0); return; }
    
    const now = new Date();
    const monday = getMonday(now);
    const isThisWeek = weekKey === monday.toISOString().split("T")[0];
    
    if (!isThisWeek) { setDayOffset(0); return; }
    
    const todayIdx = (now.getDay() + 6) % 7; 
    if (m === 1) {
      setDayOffset(todayIdx);
    } else if (m === 3) {
      setDayOffset(Math.min(todayIdx, 4));
    }
  };

  useEffect(()=>localStorage.setItem("ff_wptemplates",JSON.stringify(templates)),[templates]);

  const [magicModal, setMagicModal] = useState(false);
  window.showMagicModal = () => setMagicModal(true);
  // Import geteilter Wochenpläne in die lokalen Vorlagen (von der Benachrichtigung aus)
  useEffect(()=>{
    window.ffAddWeekTemplate=(name,entries)=>setTemplates(t=>[...t,{id:uid(),name,entries:entries||{},savedAt:Date.now(),favorite:true}]);
    return ()=>{if(window.ffAddWeekTemplate)delete window.ffAddWeekTemplate;};
  },[]);

  const weekKey=currentMonday.toISOString().split("T")[0];
  const weekData=weekPlans[weekKey]||{entries:{}};// entries: {dayIndex: [entry,...]}

  const setWeekData=updater=>{
    setWeekPlans(wp=>{
      const cur=wp[weekKey]||{entries:{}};
      const next=typeof updater==="function"?updater(cur):{...cur,...updater};
      return{...wp,[weekKey]:next};
    });
  };

  const getDayEntries=dayIdx=>(weekData.entries[dayIdx]||[]).slice().sort((a,b)=>a.startTime.localeCompare(b.startTime));

  const addEntry=(dayIdx,entry)=>{
    if(entry.recurring){
      // Wiederkehrender Eintrag: in dieser + den nächsten 8 Wochen anlegen (gleicher Wochentag)
      const seriesId=entry.seriesId||uid();
      setWeekPlans(wp=>{
        const next={...wp};
        for(let i=0;i<9;i++){
          const key=addDays(currentMonday,i*7).toISOString().split("T")[0];
          const cur=next[key]||{entries:{}};
          const dayArr=[...((cur.entries||{})[dayIdx]||[])];
          if(dayArr.some(e=>e.seriesId===seriesId))continue;
          dayArr.push({...entry,id:uid(),seriesId});
          next[key]={...cur,entries:{...(cur.entries||{}),[dayIdx]:dayArr}};
        }
        return next;
      });
      notify("Eintrag angelegt & für 8 Folgewochen wiederholt! 🔁");
      return;
    }
    setWeekData(w=>({...w,entries:{...w.entries,[dayIdx]:[...(w.entries[dayIdx]||[]),{...entry,id:uid()}]}}));
    notify("Eintrag hinzugefügt! ✅");
  };

  const updateEntry=(dayIdx,entryId,updated)=>{
    setWeekData(w=>({...w,entries:{...w.entries,[dayIdx]:(w.entries[dayIdx]||[]).map(e=>e.id===entryId?{...e,...updated}:e)}}));
    notify("Eintrag aktualisiert ✏️");
  };

  const deleteEntry=(dayIdx,entryId)=>{
    setWeekData(w=>({
      ...w,
      deletedEntryIds:[...(w.deletedEntryIds||[]), entryId],
      entries:{...w.entries,[dayIdx]:(w.entries[dayIdx]||[]).filter(e=>e.id!==entryId)}
    }));
    notify("Eintrag gelöscht");
  };

  // Drag & Drop: Eintrag zwischen Tagen verschieben
  const [dragInfo,setDragInfo]=useState(null);   // {dayIdx, entryId}
  const [dragOverDay,setDragOverDay]=useState(null);
  const moveEntry=(fromDay,toDay,entryId)=>{
    if(fromDay===toDay)return;
    setWeekData(w=>{
      const ent=(w.entries[fromDay]||[]).find(e=>e.id===entryId);
      if(!ent)return w;
      return{...w,entries:{...w.entries,[fromDay]:(w.entries[fromDay]||[]).filter(e=>e.id!==entryId),[toDay]:[...(w.entries[toDay]||[]),ent]}};
    });
    notify(`Eintrag zu ${WP_DAY_NAMES[toDay]} verschoben 📅`);
  };

  // Eintrag auf andere Wochentage duplizieren
  const [dupInfo,setDupInfo]=useState(null);     // {dayIdx, entry}
  const [dupDays,setDupDays]=useState([]);
  const duplicateEntry=(entry,days)=>{
    if(!days.length)return;
    setWeekData(w=>{
      const ne={...w.entries};
      days.forEach(d=>{ne[d]=[...(ne[d]||[]),{...entry,id:uid()}];});
      return{...w,entries:ne};
    });
    setDupInfo(null);setDupDays([]);
    notify(`Eintrag auf ${days.length} Tag${days.length===1?"":"e"} kopiert 📋`);
  };

  // Vorlage auf eine frei wählbare Woche anwenden
  const [applyTmpl,setApplyTmpl]=useState(null);
  const [applyDate,setApplyDate]=useState("");
  const loadTemplateToWeek=(tmpl,dateStr)=>{
    if(!dateStr)return;
    const mon=getMonday(new Date(dateStr));
    const key=mon.toISOString().split("T")[0];
    setWeekPlans(wp=>({...wp,[key]:{...(wp[key]||{entries:{}}),entries:{...tmpl.entries}}}));
    setApplyTmpl(null);setShowTemplates(false);
    notify(`Vorlage „${tmpl.name}" auf KW ab ${fmtShort(mon)} angewendet! 📅`);
  };

  // Ist-Abgleich: wurde an diesem Tag ein Training mit diesem Plan absolviert?
  const isTrainingDone=(entry,dayISO)=>entry.type==="training"&&(data.workouts||[]).some(w=>w.date===dayISO&&String(w.planId)===String(entry.planId));

  // Erweiterter Erledigt-Check für den Erfüllungsgrad (Training, Dehnen, Mahlzeit)
  const isEntryDone=(entry,dayISO)=>{
    if(entry.type==="training")return isTrainingDone(entry,dayISO);
    if(entry.type==="stretching")return (data.workouts||[]).some(w=>{
      if(w.date!==dayISO)return false;
      const plan=data.plans.find(p=>p.id===w.planId);
      return /dehn|stretch|mobility/i.test(w.name||"")||((plan?.types)||[]).some(t=>/dehn|stretch|mobility/i.test(t));
    });
    if(entry.type==="meal")return ((nutrition[dayISO]||{}).meals||[]).length>0;
    return null; // rest/other zählen nicht
  };

  // Wochen-Erfüllungsgrad über alle zählbaren Einträge
  const weekStats=(()=>{
    let total=0,done=0;
    for(let d=0;d<7;d++){
      const dd=addDays(currentMonday,d);
      const iso=`${dd.getFullYear()}-${String(dd.getMonth()+1).padStart(2,"0")}-${String(dd.getDate()).padStart(2,"0")}`;
      getDayEntries(d).forEach(e=>{
        const st=isEntryDone(e,iso);
        if(st===null)return;
        total++;
        if(st)done++;
      });
    }
    return {total,done,pct:total>0?Math.round(done/total*100):0};
  })();

  // Vorwoche mit einem Klick in die aktuelle Woche kopieren
  const copyPrevWeek=()=>{
    const prevKey=addDays(currentMonday,-7).toISOString().split("T")[0];
    const prev=weekPlans[prevKey];
    const count=prev?Object.values(prev.entries||{}).reduce((a,arr)=>a+(arr||[]).length,0):0;
    if(!count){notify("Die Vorwoche hat keine Einträge.","error");return;}
    setWeekData(w=>{
      const ne={...w.entries};
      Object.entries(prev.entries||{}).forEach(([d,arr])=>{
        ne[d]=[...(ne[d]||[]),...(arr||[]).map(e=>({...e,id:uid()}))];
      });
      return{...w,entries:ne};
    });
    notify(`${count} Einträge aus der Vorwoche übernommen! 📋`);
  };

  const prevWeek=()=>setCurrentMonday(d=>addDays(d,-7));
  const nextWeek=()=>setCurrentMonday(d=>addDays(d,7));
  const goToday = () => {
    const now = new Date();
    setCurrentMonday(getMonday(now));
    const todayIdx = (now.getDay() + 6) % 7;
    if (viewMode === 1) setDayOffset(todayIdx);
    else if (viewMode === 3) setDayOffset(Math.min(todayIdx, 4));
    else setDayOffset(0);
  };

  const isCurrentWeek=getMonday(new Date()).toISOString().split("T")[0]===weekKey;

  const saveTemplate=()=>{
    if(!saveName.trim())return;
    const tmpl={id:uid(),name:saveName.trim(),entries:weekData.entries,savedAt:Date.now(),favorite:false};
    setTemplates(t=>[...t,tmpl]);
    setShowSaveModal(false);setSaveName("");
    notify(`Woche als Vorlage „${saveName}" gespeichert! 💾`);
  };

  const loadTemplate=(tmpl)=>{
    setWeekData(w=>({...w,entries:{...tmpl.entries}}));
    setShowTemplates(false);
    notify(`Vorlage „${tmpl.name}" geladen! 📅`);
  };

  const loadTemplateNextWeek=(tmpl)=>{
    const nextWeekKey=addDays(getMonday(new Date()),7).toISOString().split("T")[0];
    setWeekPlans(wp=>({...wp,[nextWeekKey]:{...(wp[nextWeekKey]||{entries:{}}),entries:{...tmpl.entries}}}));
    setShowTemplates(false);
    notify(`Vorlage „${tmpl.name}" für nächste Woche übernommen! 📅`);
  };

  const toggleTemplateFavorite=id=>{setTemplates(t=>t.map(x=>x.id===id?{...x,favorite:!x.favorite}:x));};

  const deleteTemplate=id=>{setTemplates(t=>t.filter(x=>x.id!==id));};

  const today=new Date();
  
  const exportToICal = () => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//FitForge//NONSGML v1.0//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];

    Object.entries(weekData.entries).forEach(([dayIdx, entries]) => {
      const dayDate = addDays(currentMonday, parseInt(dayIdx));
      const year = dayDate.getFullYear();
      const month = String(dayDate.getMonth() + 1).padStart(2, '0');
      const day = String(dayDate.getDate()).padStart(2, '0');
      const dateTag = `${year}${month}${day}`;

      entries.forEach(e => {
        const start = (e.startTime || "08:00").replace(':', '');
        let endH = parseInt((e.startTime || "08:00").split(':')[0]) + 1;
        let endM = (e.startTime || "08:00").split(':')[1] || "00";
        const end = String(endH).padStart(2, '0') + endM;
        
        ics.push('BEGIN:VEVENT');
        ics.push(`DTSTART:${dateTag}T${start}00`);
        ics.push(`DTEND:${dateTag}T${end}00`);
        
        let summary = "FitForge: " + (e.type === 'training' ? 'Workout' : (e.title || e.mealName || e.type));
        if (e.type === 'training') {
          const plan = data.plans.find(p => String(p.id) === String(e.planId));
          if (plan) {
            summary = `💪 Training: ${plan.name}`;
            ics.push(`URL:${window.location.origin}${window.location.pathname}?openPlan=${plan.id}`);
          }
        } else if (e.type === 'meal') {
          summary = `🥗 Mahlzeit: ${e.mealPreset}${e.mealName ? ' (' + e.mealName + ')' : ''}`;
        } else if (e.type === 'stretching') {
          summary = `🧘 Dehnen${e.stretchName ? ': ' + e.stretchName : ''}`;
        }

        ics.push(`SUMMARY:${summary}`);
        ics.push(`DESCRIPTION:${e.notes || ''}`);
        ics.push('END:VEVENT');
      });
    });

    ics.push('END:VCALENDAR');
    const blob = new Blob([ics.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `FitForge_${weekKey}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    notify("Wochenplan als Kalender-Datei (.ics) exportiert! 📅");
  };

  // Adaptive Dichte: Karten-Größe richtet sich nach dem vollsten sichtbaren Tag,
  // damit der Platz optimal genutzt wird (wenig Einträge → groß, viele → kompakt)
  const visibleMax=Math.max(0,...WP_DAY_NAMES.slice(dayOffset,dayOffset+viewMode).map((_,i)=>getDayEntries(dayOffset+i).length));
  const density=viewMode===7?(visibleMax>=5?"dense":visibleMax>=3?"compact":"roomy"):"roomy";
  const entryPad=density==="dense"?"5px 7px":density==="compact"?"7px 8px":"10px 11px";
  const entryTitleSize=density==="dense"?11:density==="compact"?12:13;
  const dayMinHeight=viewMode===1?420:viewMode===3?400:(visibleMax<=1?230:visibleMax<=2?290:visibleMax<=4?360:440);

  // Timeline-Ansicht: Stundenraster 05–23 Uhr
  const t2m=t=>{const p=(t||"08:00").split(":");return (parseInt(p[0])||0)*60+(parseInt(p[1])||0);};
  const TL_START=5*60, TL_END=23*60, TL_PXH=38;
  const tlY=mins=>(Math.max(TL_START,Math.min(TL_END,mins))-TL_START)/60*TL_PXH;
  const tlHeight=(TL_END-TL_START)/60*TL_PXH;

  return(
    <div style={{padding:"28px 24px 56px",maxWidth:1100,margin:"0 auto"}}>
      {/* Header */}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:24,flexWrap:"wrap",gap:12}}>
        <div style={{display:"flex",alignItems:"center",gap:16}}>
          <div>
            <h1 style={s.pageTitle}>Wochenplan</h1>
            <div style={{display:"flex", alignItems:"center", gap:8, color:"#666", fontSize:11, fontWeight:700, textTransform:"uppercase", letterSpacing:1}}>
              <span style={{color:"#FF6B35",background:"rgba(255,107,53,0.12)",borderRadius:6,padding:"1px 7px"}}>KW {(()=>{const d=new Date(currentMonday);d.setDate(d.getDate()+3);const w1=new Date(d.getFullYear(),0,4);return 1+Math.round(((d-w1)/864e5-(3-(w1.getDay()+6)%7))/7);})()}</span>
              {fmtShort(currentMonday)} – {fmtShort(addDays(currentMonday,6))}
              {isCurrentWeek && <span style={{color:"#FF6B35"}}>●</span>}
            </div>
          </div>

          {/* Wochen-Erfüllungsgrad */}
          {weekStats.total>0&&(()=>{
            const rr=15,circ=2*Math.PI*rr;
            const full=weekStats.done===weekStats.total;
            const col=full?"#06D6A0":"#FF6B35";
            return (
              <div title={`${weekStats.done} von ${weekStats.total} geplanten Einträgen erledigt`} style={{display:"flex",alignItems:"center",gap:8,background:"rgba(255,255,255,0.03)",border:`1px solid ${full?"rgba(6,214,160,0.35)":"rgba(255,255,255,0.08)"}`,borderRadius:14,padding:"6px 12px 6px 8px",boxShadow:full?"0 0 18px rgba(6,214,160,0.15)":"none"}}>
                <svg width="38" height="38" viewBox="0 0 38 38">
                  <circle cx="19" cy="19" r={rr} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="4"/>
                  <circle cx="19" cy="19" r={rr} fill="none" stroke={col} strokeWidth="4" strokeLinecap="round"
                    strokeDasharray={`${weekStats.pct/100*circ} ${circ}`} transform="rotate(-90 19 19)"
                    style={{transition:"stroke-dasharray 0.6s cubic-bezier(0.16,1,0.3,1)",filter:`drop-shadow(0 0 4px ${col}70)`}}/>
                  <text x="19" y="23" textAnchor="middle" fontSize="10" fontWeight="900" fill={col} fontFamily="DM Sans,sans-serif">{full?"✓":`${weekStats.pct}%`}</text>
                </svg>
                <div>
                  <div style={{fontSize:13,fontWeight:900,color:"#F0EDE8",fontFamily:"'DM Sans',sans-serif",lineHeight:1.1}}>{weekStats.done}/{weekStats.total}</div>
                  <div style={{fontSize:9,fontWeight:700,color:"#666",textTransform:"uppercase",letterSpacing:0.5}}>erledigt</div>
                </div>
              </div>
            );
          })()}

          <div style={{display:"flex", background:"rgba(255, 255, 255, 0.04)", padding:4, borderRadius:12, border:"1px solid rgba(255, 255, 255, 0.08)", backdropFilter:"blur(10px)", WebkitBackdropFilter:"blur(10px)"}}>
            {[1,3,7].map(m => (
              <button
                key={m}
                onClick={()=>switchToMode(m)}
                style={{
                  border:"none", padding:"6px 12px", borderRadius:9, cursor:"pointer", fontSize:11, fontWeight:800,
                  background:viewMode===m?"#FF6B35":"transparent",
                  color:viewMode===m?"#000":"#888",
                  transition:"all 0.2s"
                }}
              >
                {m}T
              </button>
            ))}
            <button
              onClick={()=>setTimelineMode(t=>!t)}
              title="Timeline-Ansicht (Stundenraster)"
              style={{
                border:"none", padding:"6px 12px", borderRadius:9, cursor:"pointer", fontSize:11, fontWeight:800,
                background:timelineMode?"#4CC9F0":"transparent",
                color:timelineMode?"#000":"#888",
                transition:"all 0.2s"
              }}
            >
              🕐
            </button>
          </div>
        </div>

        <div style={{display:"flex", alignItems:"center", gap:14}}>
          <div style={{display:"flex", gap:8}}>
            <button onClick={prevWeek} style={{...s.secBtn, padding:8, borderRadius:10}} title="Vorherige Woche">{IC.chevLeft}</button>
            {!isCurrentWeek && (
              <button 
                onClick={goToday} 
                style={{...s.secBtn, padding:"6px 14px", fontSize:13, display:"flex", alignItems:"center", gap:8, justifyContent:"center"}}
              >
                <span style={{display:"flex", alignItems:"center"}}>{IC.calendar}</span>
                <span>Heute</span>
              </button>
            )}
            <button onClick={nextWeek} style={{...s.secBtn, padding:8, borderRadius:10}} title="Nächste Woche">{IC.chevRight}</button>
          </div>
          <div style={{width:1, height:24, background:"rgba(255, 255, 255, 0.08)"}} />
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            <button style={{...s.secBtn,padding:"9px 13px",fontSize:13,display:"flex",alignItems:"center",gap:6,background:"rgba(76,201,240,0.1)",borderColor:"rgba(76,201,240,0.3)",color:"#4CC9F0"}} onClick={copyPrevWeek} title="Alle Einträge der Vorwoche in diese Woche kopieren">📋 Vorwoche</button>
            <button style={{...s.secBtn,padding:"9px 13px",fontSize:13,display:"flex",alignItems:"center",gap:6,background:"rgba(6,214,160,0.1)",borderColor:"rgba(6,214,160,0.3)",color:"#06D6A0"}} onClick={exportToICal}>📅 iCal</button>
            <button style={{...s.secBtn,padding:"9px 13px",fontSize:13,display:"flex",alignItems:"center",gap:6,position:"relative"}} onClick={()=>setShowTemplates(true)}>
              📋 Vorlagen
              {templates.length>0&&<span style={{minWidth:16,height:16,borderRadius:8,background:"linear-gradient(135deg,#FF6B35,#FF8C5A)",color:"#fff",fontSize:9,fontWeight:900,display:"inline-flex",alignItems:"center",justifyContent:"center",padding:"0 4px"}}>{templates.length}</span>}
            </button>
            <button style={{...s.secBtn,padding:"9px 13px",fontSize:13,display:"flex",alignItems:"center",gap:6,background:"rgba(255,209,102,0.1)",borderColor:"rgba(255,209,102,0.35)",color:"#FFD166"}} onClick={()=>setShowSaveModal(true)} title="Aktuelle Woche als Vorlage speichern">💾 Woche speichern</button>
          </div>
        </div>
      </div>

      {/* Day Slider Navigation for 1T or 3T */}
      {viewMode < 7 && (
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18, background:"rgba(255, 255, 255, 0.04)", padding:"8px 16px", borderRadius:16, border:"1px solid rgba(255, 255, 255, 0.08)", backdropFilter:"blur(10px)", WebkitBackdropFilter:"blur(10px)"}}>
          <button 
            disabled={dayOffset <= 0}
            onClick={()=>setDayOffset(Math.max(0, dayOffset-1))}
            style={{background:"transparent", border:"none", color:dayOffset<=0?"#333":"#FF6B35", cursor:dayOffset<=0?"default":"pointer", display:"flex", padding:10}}
          >
            {IC.chevLeft}
          </button>
          
          <div style={{textAlign:"center"}}>
            <span style={{fontSize:13, fontWeight:900, color:"#F0EDE8", fontFamily:"'DM Sans',sans-serif"}}>
              {viewMode === 1 ? WP_DAY_NAMES[dayOffset] : `${WP_DAY_NAMES[dayOffset]} – ${WP_DAY_NAMES[Math.min(6, dayOffset + 2)]}`}
            </span>
            <div style={{fontSize:10, color:"#666", fontWeight:700, marginTop:2}}>
               Innerhalb der Woche wechseln
            </div>
          </div>

          <button 
            disabled={dayOffset >= (7 - viewMode)}
            onClick={()=>setDayOffset(Math.min(7-viewMode, dayOffset+1))}
            style={{background:"transparent", border:"none", color:dayOffset>=(7-viewMode)?"#333":"#FF6B35", cursor:dayOffset>=(7-viewMode)?"default":"pointer", display:"flex", padding:10}}
          >
            {IC.chevRight}
          </button>
        </div>
      )}

      {/* Week grid */}
      <div className={viewMode === 7 ? "wp-grid-7-scroll" : ""} style={{display:"grid", gridTemplateColumns: viewMode === 1 ? "minmax(0,1fr)" : viewMode === 3 ? "repeat(3, 1fr)" : "repeat(7, 1fr)", gap:14, alignItems:"stretch", minHeight: timelineMode ? undefined : "max(420px, calc(100vh - 360px))"}}>
        {WP_DAY_NAMES.slice(dayOffset, dayOffset + viewMode).map((_, idx) => {
          const dayIdx = dayOffset + idx;
          const dayDate=addDays(currentMonday,dayIdx);
          const isToday=dayDate.toDateString()===today.toDateString();
          const entries=getDayEntries(dayIdx);
          const isRest=entries.some(e=>e.type==="rest");
          const dayISO=`${dayDate.getFullYear()}-${String(dayDate.getMonth()+1).padStart(2,"0")}-${String(dayDate.getDate()).padStart(2,"0")}`;
          const isPast = dayDate.setHours(0,0,0,0) < new Date().setHours(0,0,0,0);
          const isDropTarget=dragOverDay===dayIdx&&dragInfo&&dragInfo.dayIdx!==dayIdx;
          return(
            <div key={dayIdx}
              onDragOver={e=>{if(dragInfo){e.preventDefault();setDragOverDay(dayIdx);}}}
              onDragLeave={()=>setDragOverDay(d=>d===dayIdx?null:d)}
              onDrop={e=>{e.preventDefault();if(dragInfo){moveEntry(dragInfo.dayIdx,dayIdx,dragInfo.entryId);}setDragInfo(null);setDragOverDay(null);}}
              style={{
              background:isPast ? "rgba(255,255,255,0.01)" : isRest ? "rgba(255,255,255,0.02)" : isToday ? "linear-gradient(180deg, rgba(59,130,246,0.09) 0%, rgba(59,130,246,0.02) 100%)" : "rgba(255,255,255,0.03)",
              border:`1px solid ${isToday?"rgba(59,130,246,0.55)":isRest?"rgba(255,255,255,0.06)":isPast?"rgba(255,255,255,0.02)":"rgba(255,255,255,0.06)"}`,
              borderRadius:14, minHeight:dayMinHeight, display:"flex", flexDirection:"column", transition:"all 0.3s", overflow:"hidden",
              backdropFilter:"blur(10px)", WebkitBackdropFilter:"blur(10px)",
              boxShadow:isDropTarget?"0 0 28px rgba(255,107,53,0.35), inset 0 0 0 2px #FF6B35":isToday?"0 0 24px rgba(59,130,246,0.14), inset 0 1px 0 rgba(59,130,246,0.2)":"none",
              opacity: isPast&&!isDropTarget ? 0.6 : 1
            }}>
              {/* Day header */}
              <div style={{padding:"10px 10px 8px",borderBottom:`1px solid ${isToday?"rgba(59,130,246,0.25)":"rgba(255,255,255,0.05)"}`,display:"flex",justifyContent:"space-between",alignItems:"center",background:isToday?"rgba(59, 130, 246, 0.12)":isRest?"rgba(255,255,255,0.02)":"transparent"}}>
                <div style={{display:"flex", alignItems:"center", gap:6,minWidth:0}}>
                  <div style={{minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:5}}>
                      <span style={{fontSize:11,fontWeight:700,color:isToday?"#3B82F6":"#666",textTransform:"uppercase",letterSpacing:"0.5px"}}>{WP_DAY_SHORT[dayIdx]}</span>
                      {isToday&&<span style={{fontSize:7.5,fontWeight:900,color:"#fff",background:"#3B82F6",borderRadius:5,padding:"2px 5px",letterSpacing:0.5,boxShadow:"0 0 10px rgba(59,130,246,0.5)"}}>HEUTE</span>}
                    </div>
                    <div style={{fontFamily:"'DM Sans',sans-serif",fontWeight:800,fontSize:15,color:isToday?"#F0EDE8":"#aaa"}}>{fmtShort(dayDate)}</div>
                  </div>
                  {(()=>{
                    const countable=entries.map(e=>isEntryDone(e,dayISO)).filter(st=>st!==null);
                    if(!countable.length)return null;
                    const doneCnt=countable.filter(Boolean).length;
                    if(doneCnt===countable.length)return <div title="Alle Einträge erledigt" style={{color:"#06D6A0",fontSize:14,filter:"drop-shadow(0 0 4px rgba(6,214,160,0.5))"}}>{IC.check}</div>;
                    if((isPast||isToday)&&doneCnt>0)return <span title={`${doneCnt}/${countable.length} erledigt`} style={{fontSize:9,fontWeight:900,color:"#FFD166",background:"rgba(255,209,102,0.12)",border:"1px solid rgba(255,209,102,0.3)",borderRadius:6,padding:"2px 5px"}}>{doneCnt}/{countable.length}</span>;
                    if(isPast)return <span title="Geplante Einträge verpasst" style={{width:8,height:8,borderRadius:"50%",background:"#EF476F",display:"inline-block",boxShadow:"0 0 6px rgba(239,71,111,0.5)"}}/>;
                    return null;
                  })()}
                </div>
                <button className="wpAddBtn" onClick={()=>{setEntryDay(dayIdx);setEditEntry(null);setShowEntryForm(true);}} style={{width:26,height:26,borderRadius:"50%",background:"linear-gradient(135deg,#FF6B35,#FF8C5A)",border:"none",color:"#fff",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:16,lineHeight:1,boxShadow:"0 2px 10px rgba(255,107,53,0.3)",transition:"all 0.2s"}}>+</button>
              </div>

              {/* Timeline-Ansicht */}
              {timelineMode&&(()=>{
                const dayName=WP_DAY_NAMES[dayIdx];
                const isWorkDay=(user.workDays||[]).includes(dayName);
                const workBlocks=[];
                if(isWorkDay&&user.workStart&&user.workEnd){
                  workBlocks.push({from:t2m(user.workStart),to:t2m(user.workEnd),label:"Arbeit"});
                }
                const nowMins=(()=>{const n=new Date();return n.getHours()*60+n.getMinutes();})();
                return (
                  <div style={{flex:1,position:"relative",margin:"8px 6px 10px",height:tlHeight,minHeight:tlHeight}}>
                    {/* Stundenlinien */}
                    {Array.from({length:(TL_END-TL_START)/60+1},(_,h)=>{
                      const mins=TL_START+h*60;
                      return (
                        <div key={h} style={{position:"absolute",top:tlY(mins),left:0,right:0,borderTop:`1px solid rgba(255,255,255,${mins%120===0?0.06:0.03})`,pointerEvents:"none"}}>
                          {mins%120===0&&<span style={{position:"absolute",top:-6,left:0,fontSize:7.5,color:"#444",fontWeight:700}}>{String(mins/60).padStart(2,"0")}</span>}
                        </div>
                      );
                    })}
                    {/* Arbeitszeit-Block */}
                    {workBlocks.map((b,bi)=>(
                      <div key={bi} style={{position:"absolute",top:tlY(b.from),height:Math.max(10,tlY(b.to)-tlY(b.from)),left:0,right:0,background:"repeating-linear-gradient(45deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 6px, transparent 6px, transparent 12px)",border:"1px dashed rgba(255,255,255,0.08)",borderRadius:6,pointerEvents:"none",display:"flex",alignItems:"flex-start",justifyContent:"flex-end",padding:3}}>
                        <span style={{fontSize:7.5,fontWeight:800,color:"#555",textTransform:"uppercase",letterSpacing:0.5}}>💼 {b.label}</span>
                      </div>
                    ))}
                    {/* Jetzt-Linie */}
                    {isToday&&nowMins>=TL_START&&nowMins<=TL_END&&(
                      <div style={{position:"absolute",top:tlY(nowMins),left:-2,right:-2,borderTop:"2px solid #EF476F",zIndex:5,pointerEvents:"none",boxShadow:"0 0 8px rgba(239,71,111,0.5)"}}>
                        <span style={{position:"absolute",left:-3,top:-3.5,width:6,height:6,borderRadius:"50%",background:"#EF476F"}}/>
                      </div>
                    )}
                    {/* Einträge als Blöcke */}
                    {entries.map(entry=>{
                      const meta=ENTRY_TYPES[entry.type]||ENTRY_TYPES.other;
                      const plan=entry.type==="training"?data.plans.find(p=>p.id===parseInt(entry.planId)):null;
                      const title=entry.type==="training"?(plan?.name||"Training")
                        :entry.type==="meal"?(entry.mealPreset||entry.mealName||"Mahlzeit")
                        :entry.type==="stretching"?(entry.stretchName||"Dehnen")
                        :entry.type==="rest"?"Ruhetag"
                        :(entry.title||"Eintrag");
                      const from=t2m(entry.startTime);
                      const to=entry.endTime?t2m(entry.endTime):from+60;
                      const top=tlY(from);
                      const h=Math.max(24,tlY(Math.max(to,from+30))-top);
                      const done=isEntryDone(entry,dayISO)===true;
                      const col=done?"#06D6A0":(plan?.color||meta.color);
                      return (
                        <div key={entry.id} draggable
                          onDragStart={e=>{e.dataTransfer.effectAllowed="move";setDragInfo({dayIdx,entryId:entry.id});}}
                          onDragEnd={()=>{setDragInfo(null);setDragOverDay(null);}}
                          onClick={()=>{setEntryDay(dayIdx);setEditEntry(entry);setShowEntryForm(true);}}
                          title={`${title} · ${entry.startTime}${entry.endTime?" – "+entry.endTime:""}`}
                          style={{position:"absolute",top,height:h,left:2,right:2,zIndex:3,cursor:"grab",overflow:"hidden",
                            background:done?"rgba(6,214,160,0.14)":meta.bg,border:`1px solid ${col}55`,borderLeft:`3px solid ${col}`,borderRadius:7,padding:"3px 6px",
                            boxShadow:done?"0 0 10px rgba(6,214,160,0.15)":"0 2px 8px rgba(0,0,0,0.3)"}}>
                          <div style={{display:"flex",alignItems:"center",gap:3,minWidth:0}}>
                            <span style={{fontSize:9,flexShrink:0}}>{done?"✅":meta.icon}</span>
                            {entry.recurring&&<span style={{fontSize:8,flexShrink:0}}>🔁</span>}
                            <span style={{fontSize:10,fontWeight:800,color:done?"#06D6A0":"#F0EDE8",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{title}</span>
                          </div>
                          {h>=36&&<div style={{fontSize:8.5,color:"#888",marginTop:1}}>{entry.startTime}{entry.endTime?` – ${entry.endTime}`:""}</div>}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Entries */}
              {!timelineMode&&(
              <div style={{flex:1,padding:"8px 8px 10px",display:"flex",flexDirection:"column",gap:5,overflowY:"auto"}}>
                {!entries.length&&(
                  <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:10,padding:"16px 8px"}}>
                    {isPast?(
                      <div style={{textAlign:"center",color:"#2A2A30"}}>
                        <div style={{fontSize:22,marginBottom:6,opacity:0.4}}>—</div>
                        <div style={{fontSize:11,fontWeight:600,color:"#333",letterSpacing:"0.3px"}}>Keine Einträge</div>
                      </div>
                    ):(
                      <div style={{textAlign:"center",border:"1.5px dashed rgba(255,255,255,0.08)",borderRadius:12,padding:"20px 12px",width:"100%",boxSizing:"border-box"}}>
                        <div style={{fontSize:24,marginBottom:8,opacity:0.5}}>＋</div>
                        <div style={{fontSize:11,fontWeight:600,color:"#3A3A44",lineHeight:1.5}}>Noch kein Eintrag</div>
                        <div style={{fontSize:10,color:"#2E2E38",marginTop:4}}>Tippe + um etwas hinzuzufügen</div>
                      </div>
                    )}
                  </div>
                )}
                {entries.map(entry=>{
                  const meta=ENTRY_TYPES[entry.type]||ENTRY_TYPES.other;
                  const plan=entry.type==="training"?data.plans.find(p=>p.id===parseInt(entry.planId)):null;
                  const title=entry.type==="training"?(plan?.name||"Trainingsplan")
                    :entry.type==="meal"?(entry.mealPreset||(entry.mealName||"Mahlzeit"))
                    :entry.type==="stretching"?(entry.stretchName||"Dehnen")
                    :entry.type==="rest"?"Ruhetag"
                    :(entry.title||"Eintrag");
                  const done=isTrainingDone(entry,dayISO);
                  return(
                    <div key={entry.id} className="wpEntry" draggable
                      onDragStart={e=>{e.dataTransfer.effectAllowed="move";setDragInfo({dayIdx,entryId:entry.id});}}
                      onDragEnd={()=>{setDragInfo(null);setDragOverDay(null);}}
                      style={{background:done?"rgba(6,214,160,0.1)":meta.bg,border:`1px solid ${done?"rgba(6,214,160,0.45)":meta.color+"40"}`,borderLeft:`3px solid ${done?"#06D6A0":plan?.color||meta.color}`,borderRadius:9,padding:entryPad,cursor:"grab",transition:"all 0.15s", textDecoration: isPast&&!done ? "line-through" : "none", boxShadow:done?"0 0 12px rgba(6,214,160,0.12)":"none", flex:"1 1 0", minHeight:density==="dense"?44:density==="compact"?58:74, display:"flex", flexDirection:"column", justifyContent:"center"}}
                      onClick={()=>{setEntryDay(dayIdx);setEditEntry(entry);setShowEntryForm(true);}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:4}}>
                        <div style={{flex:1,minWidth:0}}>
                          {density==="dense"?(
                            <div style={{display:"flex",alignItems:"center",gap:4,minWidth:0}}>
                              <span style={{fontSize:11,flexShrink:0}}>{done?"✅":meta.icon}</span>
                              {entry.recurring&&<span style={{fontSize:9,flexShrink:0}} title="Wiederkehrender Eintrag">🔁</span>}
                              <span style={{fontSize:entryTitleSize,fontWeight:700,color:done?"#06D6A0":"#F0EDE8",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{title}</span>
                            </div>
                          ):(
                            <>
                              <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:2}}>
                                <span style={{fontSize:12}}>{done?"✅":meta.icon}</span>
                                <span style={{fontSize:10,fontWeight:700,color:done?"#06D6A0":meta.color,textTransform:"uppercase",letterSpacing:"0.3px"}}>{done?"Absolviert":meta.label}</span>
                                {entry.recurring&&<span style={{fontSize:9}} title="Wiederkehrender Eintrag (8 Wochen)">🔁</span>}
                              </div>
                              <div style={{fontSize:entryTitleSize,fontWeight:700,color:done?"#06D6A0":"#F0EDE8",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{title}</div>
                            </>
                          )}
                          <div style={{fontSize:density==="dense"?9:10,color:"#888",marginTop:density==="dense"?1:2}}>
                            {entry.startTime}{entry.endTime&&" – "+entry.endTime}
                            {entry.type==="training"&&plan&&<span style={{marginLeft:6,color:plan.color}}>●</span>}
                          </div>
                          {density!=="dense"&&entry.type==="meal"&&entry.calories&&<div style={{fontSize:10,color:"#22C55E",marginTop:1}}>{entry.calories} kcal</div>}
                          {density==="roomy"&&entry.notes&&<div style={{fontSize:10,color:"#666",marginTop:2,fontStyle:"italic",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{entry.notes}</div>}
                        </div>
                        <div style={{display:"flex",flexDirection:"column",gap:2,flexShrink:0}}>
                          <button title="Auf andere Tage kopieren" onClick={e=>{e.stopPropagation();setDupInfo({dayIdx,entry});setDupDays([]);}} style={{background:"transparent",border:"none",color:"#555",cursor:"pointer",padding:2,display:"flex",borderRadius:4,transition:"color 0.15s"}} onMouseEnter={e=>e.currentTarget.style.color="#4CC9F0"} onMouseLeave={e=>e.currentTarget.style.color="#555"}>{IC.copy}</button>
                          <button onClick={e=>{e.stopPropagation();deleteEntry(dayIdx,entry.id);}} style={{background:"transparent",border:"none",color:"#555",cursor:"pointer",padding:2,display:"flex",borderRadius:4,transition:"color 0.15s"}} onMouseEnter={e=>e.currentTarget.style.color="#EF476F"} onMouseLeave={e=>e.currentTarget.style.color="#555"}>{IC.x}</button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div style={{display:"flex",gap:8,marginTop:16,flexWrap:"wrap"}}>
        {Object.entries(ENTRY_TYPES).map(([k,v])=>(
          <div key={k} style={{display:"flex",alignItems:"center",gap:6,background:v.color+"10",border:`1px solid ${v.color}25`,borderRadius:9,padding:"4px 10px"}}>
            <div style={{width:8,height:8,borderRadius:3,background:v.color}}/>
            <span style={{fontSize:11,fontWeight:700,color:"#999"}}>{v.icon} {v.label}</span>
          </div>
        ))}
      </div>

      {/* Entry Form Modal */}
      {showEntryForm&&(
        <WPEntryModal
          dayName={WP_DAY_NAMES[entryDay]}
          editEntry={editEntry}
          plans={data.plans}
          library={library}
          dayEntries={getDayEntries(entryDay)}
          favFoods={favFoods}
          nutrition={nutrition}
          onSave={entry=>{
            if(editEntry){updateEntry(entryDay,editEntry.id,entry);}
            else{addEntry(entryDay,entry);}
            setShowEntryForm(false);setEditEntry(null);
          }}
          onDelete={()=>{if(editEntry){deleteEntry(entryDay,editEntry.id);}setShowEntryForm(false);setEditEntry(null);}}
          onClose={()=>{setShowEntryForm(false);setEditEntry(null);}}
        />
      )}

      {/* Save template modal */}
      {showSaveModal&&(
        <Overlay onClick={e=>e.target===e.currentTarget&&setShowSaveModal(false)}>
          <div style={{...s.modal,maxWidth:380}}>
            <h3 style={{...s.modalTitle,fontSize:19,marginBottom:16}}>Woche als Vorlage speichern</h3>
            <input style={{...s.inp,marginBottom:16}} placeholder="Vorlagenname..." value={saveName} onChange={e=>setSaveName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&saveTemplate()}/>
            <div style={{display:"flex",gap:10}}>
              <button style={s.secBtn} onClick={()=>setShowSaveModal(false)}>Abbrechen</button>
              <button style={{...s.primaryBtn,flex:1}} onClick={saveTemplate} disabled={!saveName.trim()}>{IC.save} Speichern</button>
            </div>
          </div>
        </Overlay>
      )}

      {/* Templates Modal */}
      {showTemplates&&(
        <Overlay onClick={e=>e.target===e.currentTarget&&setShowTemplates(false)}>
          <div style={{...s.modal,maxWidth:420,maxHeight:"80vh",overflowY:"auto"}}>
            <h3 style={{...s.modalTitle,fontSize:19,marginBottom:16}}>📋 Vorlagen</h3>
            {!templates.length&&<div style={{color:"#666",textAlign:"center",padding:"30px 0",fontSize:13}}>Noch keine Vorlagen gespeichert.<br/>Speichere eine aktuelle Woche als Vorlage!</div>}
            {[...templates].sort((a,b)=>(b.favorite?1:0)-(a.favorite?1:0)).map(tmpl=>(
              <div key={tmpl.id} style={{background:tmpl.favorite?"linear-gradient(135deg,rgba(255,209,102,0.08),rgba(255,255,255,0.02))":"rgba(255,255,255,0.02)",border:tmpl.favorite?"1px solid rgba(255,209,102,0.3)":"1px solid rgba(255,255,255,0.06)",borderRadius:12,padding:"13px 16px",marginBottom:10,boxShadow:tmpl.favorite?"0 0 16px rgba(255,209,102,0.08)":"none"}}>
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                  <button style={{background:"transparent",border:"none",color:tmpl.favorite?"#FFD166":"#2A2A30",cursor:"pointer",padding:4,flexShrink:0,display:"flex"}} onClick={()=>toggleTemplateFavorite(tmpl.id)}>{IC.star}</button>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:700,fontSize:14}}>{tmpl.name}</div>
                    <div style={{fontSize:11,color:"#666",marginTop:2}}>
                      {Object.values(tmpl.entries).flat().length} Einträge · Gespeichert {new Date(tmpl.savedAt).toLocaleDateString("de-DE")}
                    </div>
                  </div>
                  <button title="Mit Freunden teilen" style={{...s.cardIconBtn, color:"#4CC9F0", filter:"drop-shadow(0 0 6px rgba(76,201,240,0.6))"}} className="cardIconBtn" onClick={()=>window.ffShareItem&&window.ffShareItem({type:"weekplan",name:tmpl.name,payload:{entries:tmpl.entries}})}>{IC.share}</button>
                  <button style={{...s.cardIconBtn, color:"#EF476F", filter:"drop-shadow(0 0 6px rgba(239,71,111,0.8))"}} className="cardIconBtn" onClick={()=>deleteTemplate(tmpl.id)}>{IC.trash}</button>
                </div>
                <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                  <button style={{...s.secBtn,flex:1,minWidth:100,padding:"7px 10px",fontSize:12}} onClick={()=>loadTemplate(tmpl)}>{IC.copy} Diese Woche</button>
                  <button style={{...s.secBtn,flex:1,minWidth:100,padding:"7px 10px",fontSize:12,borderColor:"#FF6B35",color:"#FF6B35"}} onClick={()=>loadTemplateNextWeek(tmpl)}>{IC.copy} Nächste Woche</button>
                  <button style={{...s.secBtn,flex:1,minWidth:100,padding:"7px 10px",fontSize:12,borderColor:"rgba(76,201,240,0.4)",color:"#4CC9F0"}} onClick={()=>{setApplyTmpl(tmpl);setApplyDate(addDays(getMonday(new Date()),14).toISOString().split("T")[0]);}}>📅 Andere Woche…</button>
                </div>
              </div>
            ))}
            <button style={{...s.secBtn,width:"100%",marginTop:8}} onClick={()=>setShowTemplates(false)}>Schließen</button>
          </div>
        </Overlay>
      )}

      {/* Eintrag auf andere Tage kopieren */}
      {dupInfo&&(
        <Overlay onClick={e=>e.target===e.currentTarget&&setDupInfo(null)}>
          <div style={{...s.modal,maxWidth:380}}>
            <h3 style={{...s.modalTitle,fontSize:19,marginBottom:6}}>Eintrag kopieren</h3>
            <div style={{fontSize:13,color:"#888",marginBottom:16}}>
              „{(ENTRY_TYPES[dupInfo.entry.type]||ENTRY_TYPES.other).icon} {dupInfo.entry.type==="training"?(data.plans.find(p=>p.id===parseInt(dupInfo.entry.planId))?.name||"Training"):dupInfo.entry.mealPreset||dupInfo.entry.mealName||dupInfo.entry.stretchName||dupInfo.entry.title||"Eintrag"}" auf weitere Tage übernehmen:
            </div>
            <div style={{display:"flex",gap:6,marginBottom:18,flexWrap:"wrap"}}>
              {WP_DAY_SHORT.map((d,i)=>(
                <button key={i} disabled={i===dupInfo.dayIdx}
                  onClick={()=>setDupDays(ds=>ds.includes(i)?ds.filter(x=>x!==i):[...ds,i])}
                  style={{width:40,height:40,borderRadius:10,cursor:i===dupInfo.dayIdx?"default":"pointer",fontSize:12,fontWeight:800,fontFamily:"'DM Sans',sans-serif",transition:"all 0.15s",
                    background:i===dupInfo.dayIdx?"rgba(255,255,255,0.03)":dupDays.includes(i)?"linear-gradient(135deg,#FF6B35,#FF8C5A)":"rgba(255,255,255,0.05)",
                    border:dupDays.includes(i)?"1px solid #FF6B35":"1px solid rgba(255,255,255,0.1)",
                    color:i===dupInfo.dayIdx?"#333":dupDays.includes(i)?"#fff":"#888",
                    boxShadow:dupDays.includes(i)?"0 0 12px rgba(255,107,53,0.35)":"none"}}>{d}</button>
              ))}
            </div>
            <div style={{display:"flex",gap:10}}>
              <button style={s.secBtn} onClick={()=>setDupInfo(null)}>Abbrechen</button>
              <button style={{...s.primaryBtn,flex:1,opacity:dupDays.length?1:0.5}} disabled={!dupDays.length} onClick={()=>duplicateEntry(dupInfo.entry,dupDays)}>{IC.copy} Auf {dupDays.length||0} Tag{dupDays.length===1?"":"e"} kopieren</button>
            </div>
          </div>
        </Overlay>
      )}

      {/* Vorlage auf beliebige Woche anwenden */}
      {applyTmpl&&(
        <Overlay onClick={e=>e.target===e.currentTarget&&setApplyTmpl(null)}>
          <div style={{...s.modal,maxWidth:380}}>
            <h3 style={{...s.modalTitle,fontSize:19,marginBottom:6}}>Vorlage anwenden</h3>
            <div style={{fontSize:13,color:"#888",marginBottom:16}}>Wähle ein beliebiges Datum – „{applyTmpl.name}" wird auf die Woche angewendet, in der dieser Tag liegt.</div>
            <input type="date" style={{...s.inp,marginBottom:8,colorScheme:"dark",textAlign:"center"}} value={applyDate} onChange={e=>setApplyDate(e.target.value)}/>
            {applyDate&&<div style={{fontSize:12,fontWeight:700,color:"#4CC9F0",marginBottom:16,textAlign:"center"}}>→ Woche {fmtShort(getMonday(new Date(applyDate)))} – {fmtShort(addDays(getMonday(new Date(applyDate)),6))}</div>}
            <div style={{display:"flex",gap:10}}>
              <button style={s.secBtn} onClick={()=>setApplyTmpl(null)}>Abbrechen</button>
              <button style={{...s.primaryBtn,flex:1,opacity:applyDate?1:0.5}} disabled={!applyDate} onClick={()=>loadTemplateToWeek(applyTmpl,applyDate)}>📅 Anwenden</button>
            </div>
          </div>
        </Overlay>
      )}

      {magicModal&&<MagicAssistantModal currentMonday={currentMonday} data={data} recipes={DEFAULT_RECIPES} user={user} library={library} onApply={(entries)=>{setWeekData({entries});setMagicModal(false);notify("Wochenplan automatisch generiert! 🪄");}} onClose={()=>setMagicModal(false)} notify={notify}/>}
    </div>
  );
}

function WPMealPicker({favFoods=[], nutrition={}, onSelect}){
  const [search,setSearch]=useState("");
  const [tab,setTab]=useState("favs");
  const q=search.toLowerCase();
  const recentMeals=React.useMemo(()=>{
    const seen=new Set(); const list=[];
    Object.values(nutrition).forEach(day=>{
      (day.meals||[]).forEach(m=>{
        if(m.name&&!seen.has(m.name.toLowerCase())){seen.add(m.name.toLowerCase());list.push({name:m.name,kcal:m.calories||0,tag:"Kürzlich"});}
      });
    });
    return list.slice(0,20);
  },[nutrition]);
  const favItems=favFoods.filter(f=>f.name.toLowerCase().includes(q)).map(f=>({name:f.name,kcal:f.calories||0,tag:"⭐ Favorit"}));
  const favRecipes=DEFAULT_RECIPES.filter(r=>localStorage.getItem(`ff_fav_recipe_${r.id}`)==="true"&&r.name.toLowerCase().includes(q)).map(r=>({name:r.name,kcal:r.kcal,tag:r.category}));
  const allRecipes=DEFAULT_RECIPES.filter(r=>r.name.toLowerCase().includes(q)).map(r=>({name:r.name,kcal:r.kcal,tag:r.category}));
  const recentFiltered=recentMeals.filter(m=>m.name.toLowerCase().includes(q));
  const tabs=[["favs","⭐ Favoriten"],["recent","🕐 Kürzlich"],["recipes","📚 Meine Rez."],["all","🗂️ Alle"]];
  const items=tab==="favs"?favItems:tab==="recent"?recentFiltered:tab==="recipes"?favRecipes:allRecipes;
  const CAT_COLORS={"Frühstück":"#FFD166","Mittagessen":"#06D6A0","Abendessen":"#4CC9F0","Snack":"#A78BFA","⭐ Favorit":"#FFD166","Kürzlich":"#888","Pre-Workout":"#FF6B35","Post-Workout":"#00D9C0"};
  return(
    <div style={{borderTop:"1px solid rgba(255,255,255,0.07)",paddingTop:12,marginTop:4}}>
      <div style={{fontSize:10,fontWeight:800,color:"#555",textTransform:"uppercase",letterSpacing:"1.5px",marginBottom:8}}>Aus Mahlzeiten wählen</div>
      <div style={{position:"relative",marginBottom:8}}>
        <input style={{...s.inp,paddingLeft:32}} placeholder="Suchen…" value={search} onChange={e=>setSearch(e.target.value)}/>
        <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",fontSize:14,color:"#555",pointerEvents:"none"}}>🔍</span>
      </div>
      <div style={{display:"flex",gap:4,marginBottom:8,overflowX:"auto",paddingBottom:2}}>
        {tabs.map(([k,l])=>(
          <button key={k} onClick={()=>setTab(k)} style={{
            flexShrink:0,padding:"5px 10px",borderRadius:20,border:"none",cursor:"pointer",
            background:tab===k?"rgba(255,107,53,0.18)":"rgba(255,255,255,0.05)",
            color:tab===k?"#FF6B35":"#666",fontSize:11,fontWeight:700,
            fontFamily:"'DM Sans',sans-serif",transition:"all 0.15s",
            outline:tab===k?"1px solid rgba(255,107,53,0.35)":"none",
          }}>{l}</button>
        ))}
      </div>
      <div style={{maxHeight:190,overflowY:"auto",display:"flex",flexDirection:"column",gap:4,paddingRight:2}}>
        {items.length===0&&(
          <div style={{color:"#444",fontSize:12,textAlign:"center",padding:"18px 0",fontStyle:"italic"}}>
            {tab==="favs"?"Noch keine Favoriten gespeichert.":tab==="recent"?"Noch keine Mahlzeiten geloggt.":tab==="recipes"?"Keine Lieblingsrezepte markiert.":"Keine Treffer."}
          </div>
        )}
        {items.map((item,i)=>(
          <div key={i} onClick={()=>onSelect(item.name,item.kcal)} className="wp-meal-item" style={{
            display:"flex",alignItems:"center",gap:10,padding:"9px 12px",borderRadius:11,
            background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.06)",
            cursor:"pointer",transition:"background 0.15s,border-color 0.15s",
          }}>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:12,fontWeight:700,color:"#F0EDE8",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{item.name}</div>
              <div style={{fontSize:10,marginTop:1,color:CAT_COLORS[item.tag]||"#666",fontWeight:600}}>{item.tag}</div>
            </div>
            {item.kcal>0&&<div style={{fontSize:11,fontWeight:800,color:"#FF6B35",flexShrink:0}}>{item.kcal} kcal</div>}
            <div style={{width:22,height:22,borderRadius:"50%",background:"rgba(255,107,53,0.15)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:13,color:"#FF6B35",fontWeight:800}}>+</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WPEntryModal({dayName,editEntry,plans,library=[],dayEntries,onSave,onDelete,onClose,favFoods=[],nutrition={}}){
  const [type,setType]=useState(editEntry?.type||"training");
  const [planId,setPlanId]=useState(editEntry?.planId||String(plans[0]?.id||""));
  const [mealPreset,setMealPreset]=useState(editEntry?.mealPreset||"Frühstück");
  const [mealName,setMealName]=useState(editEntry?.mealName||"");
  const [calories,setCalories]=useState(editEntry?.calories||"");
  const [startTime,setStartTime]=useState(editEntry?.startTime||"08:00");
  const [endTime,setEndTime]=useState(editEntry?.endTime||"");
  const [notes,setNotes]=useState(editEntry?.notes||"");
  const [title,setTitle]=useState(editEntry?.title||"");
  const stretchOptions = library.filter(ex=>(ex.types||[]).includes("Stretching / Dehnen")).map(ex=>ex.name);
  const [stretchName,setStretchName]=useState(editEntry?.stretchName||stretchOptions[0]||"");
  const [recurring,setRecurring]=useState(false);

  // Prevent duplicate training plans on same day
  const usedPlanIds=dayEntries.filter(e=>e.type==="training"&&e.id!==editEntry?.id).map(e=>String(e.planId));
  const availablePlans=plans.filter(p=>!usedPlanIds.includes(String(p.id)));

  const handleSave=()=>{
    const base={type,startTime,endTime,notes};
    if(type==="training"){if(!planId)return;base.planId=planId;}
    if(type==="meal"){base.mealPreset=mealPreset;base.mealName=mealName;base.calories=calories;}
    if(type==="stretching"){base.stretchName=stretchName;}
    if(type==="other"){base.title=title;}
    if(!editEntry&&recurring){base.recurring=true;}
    if(editEntry?.recurring){base.recurring=true;base.seriesId=editEntry.seriesId;}
    onSave(base);
  };

  const inp={...s.inp};
  const lbl={...s.lbl};

  return(
    <Overlay onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...s.modal,maxWidth:460,maxHeight:"88vh",overflowY:"auto",background:"rgba(16,16,22,0.97)",backdropFilter:"blur(32px) saturate(180%)",WebkitBackdropFilter:"blur(32px) saturate(180%)",border:"1px solid rgba(255,255,255,0.2)",boxShadow:"inset 0 1px 1px rgba(255,255,255,0.1), 0 32px 80px rgba(0,0,0,0.85)"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <h3 style={{fontFamily:"'DM Sans',sans-serif",fontSize:18,fontWeight:800,margin:0}}>
            {editEntry?"Eintrag bearbeiten":"Neuer Eintrag"} – {dayName}
          </h3>
          <button style={{background:"transparent",border:"none",color:"#666",cursor:"pointer",display:"flex"}} onClick={onClose}>{IC.x}</button>
        </div>

        {/* Type selector */}
        <div style={{display:"grid",gridTemplateColumns:`repeat(${Object.keys(ENTRY_TYPES).length},1fr)`,gap:6,marginBottom:18}}>
          {Object.entries(ENTRY_TYPES).map(([k,v])=>(
            <button key={k} onClick={()=>setType(k)} style={{background:type===k?v.bg:"rgba(255,255,255,0.04)",border:`1px solid ${type===k?v.color:"rgba(255,255,255,0.08)"}`,borderRadius:10,padding:"8px 4px",cursor:"pointer",textAlign:"center",transition:"all 0.15s",fontFamily:"'DM Sans',sans-serif"}}>
              <div style={{fontSize:16,marginBottom:3}}>{v.icon}</div>
              <div style={{fontSize:10,fontWeight:700,color:type===k?v.color:"#666"}}>{v.label}</div>
            </button>
          ))}
        </div>

        {/* Type-specific fields */}
        {type==="training"&&(
          <div style={s.fg}>
            <label style={lbl}>Trainingsplan</label>
            {!availablePlans.length&&!editEntry?(
              <div style={{background:"rgba(255,255,255,0.04)",borderRadius:9,padding:"12px",color:"#888",fontSize:13}}>Alle Trainingspläne sind für diesen Tag bereits eingetragen.</div>
            ):(
              <PlanSelect value={planId} onChange={setPlanId} plans={(editEntry&&plans.find(p=>String(p.id)===String(editEntry.planId))?[plans.find(p=>String(p.id)===String(editEntry.planId))]:[]).concat(availablePlans.filter(p=>String(p.id)!==String(editEntry?.planId)))}/>
            )}
          </div>
        )}

        {type==="meal"&&(
          <>
            <div style={s.fg}>
              <label style={lbl}>Mahlzeit-Typ</label>
              <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
                {MEAL_PRESETS.map(mp=>(
                  <button key={mp} onClick={()=>setMealPreset(mp)} style={{
                    background:mealPreset===mp?"rgba(255,107,53,0.15)":"rgba(255,255,255,0.04)",
                    border:`1px solid ${mealPreset===mp?"#FF6B35":"rgba(255,255,255,0.08)"}`,
                    borderRadius:10, padding:"7px 12px", cursor:"pointer",
                    fontSize:12, fontWeight:700, color:mealPreset===mp?"#FF6B35":"#888",
                    fontFamily:"'DM Sans',sans-serif", transition:"all 0.15s",
                  }}>{mp}</button>
                ))}
              </div>
            </div>
            {mealName?(
              <div style={{display:"flex",alignItems:"center",gap:10,background:"rgba(6,214,160,0.07)",border:"1px solid rgba(6,214,160,0.2)",borderRadius:12,padding:"11px 14px",marginBottom:12}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:700,color:"#F0EDE8"}}>{mealName}</div>
                  {calories&&<div style={{fontSize:11,color:"#06D6A0",marginTop:2}}>{calories} kcal</div>}
                </div>
                <button onClick={()=>{setMealName("");setCalories("");}} style={{background:"transparent",border:"none",color:"#555",cursor:"pointer",fontSize:18,lineHeight:1}}>✕</button>
              </div>
            ):(
              <div style={{...s.fg,marginBottom:4}}>
                <label style={lbl}>Eigene Bezeichnung</label>
                <input style={inp} placeholder="z.B. Chicken Bowl" value={mealName} onChange={e=>setMealName(e.target.value)}/>
              </div>
            )}
            <WPMealPicker favFoods={favFoods} nutrition={nutrition} onSelect={(name,kcal)=>{setMealName(name);if(kcal)setCalories(String(kcal));}}/>
            <div style={{...s.fg,marginTop:10}}><label style={lbl}>Kalorien (optional)</label><input style={inp} type="number" placeholder="kcal" value={calories} onChange={e=>setCalories(e.target.value)}/></div>
          </>
        )}

        {type==="stretching"&&(
          <div style={s.fg}>
            <label style={lbl}>Übung</label>
            {!stretchOptions.length?(
              <div style={{background:"rgba(255,255,255,0.04)",borderRadius:9,padding:"12px",color:"#888",fontSize:13}}>Keine Übungen mit Tag „Stretching / Dehnen" in der Bibliothek. Füge das Tag bei einer Übung hinzu.</div>
            ):(
              <CustomSelect value={stretchName} onChange={setStretchName} options={stretchOptions} accentColor="#FF9F1C"/>
            )}
          </div>
        )}

        {type==="rest"&&(
          <div style={{background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.06)",backdropFilter:"blur(5px)",WebkitBackdropFilter:"blur(5px)",borderRadius:12,padding:14,marginBottom:14,display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:28}}>💤</span>
            <div><div style={{fontWeight:700,fontSize:14}}>Ruhetag</div><div style={{fontSize:12,color:"#9ca3af",marginTop:2}}>Dieser Tag wird als Ruhetag markiert.</div></div>
          </div>
        )}

        {type==="other"&&(
          <div style={s.fg}><label style={lbl}>Titel</label><input style={inp} placeholder="z. B. Arzttermin, Supplements..." value={title} onChange={e=>setTitle(e.target.value)}/></div>
        )}

        {/* Time */}
        <div className="wp-time-grid" style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)",gap:10,marginBottom:14}}>
          <div><label style={lbl}>Startzeit *</label><input style={inp} type="time" value={startTime} onChange={e=>setStartTime(e.target.value)}/></div>
          <div><label style={lbl}>Endzeit (optional)</label><input style={inp} type="time" value={endTime} onChange={e=>setEndTime(e.target.value)}/></div>
        </div>
        <div style={{...s.fg,marginBottom:14}}><label style={lbl}>Notizen (optional)</label><textarea style={{...inp,minHeight:56,resize:"vertical"}} placeholder="Hinweise, Ziele..." value={notes} onChange={e=>setNotes(e.target.value)}/></div>

        {/* Wiederkehrend */}
        {!editEntry?(
          <div onClick={()=>setRecurring(r=>!r)} style={{display:"flex",alignItems:"center",gap:12,background:recurring?"rgba(76,201,240,0.08)":"rgba(255,255,255,0.03)",border:`1px solid ${recurring?"rgba(76,201,240,0.4)":"rgba(255,255,255,0.08)"}`,borderRadius:12,padding:"11px 14px",marginBottom:20,cursor:"pointer",transition:"all 0.2s"}}>
            <span style={{fontSize:18}}>🔁</span>
            <div style={{flex:1}}>
              <div style={{fontSize:13,fontWeight:800,color:recurring?"#4CC9F0":"#aaa"}}>Jede Woche wiederholen</div>
              <div style={{fontSize:10,color:"#666",marginTop:2}}>Wird automatisch in die nächsten 8 Wochen eingetragen ({dayName})</div>
            </div>
            <div style={{...s.toggle,...(recurring?{...s.toggleOn,background:"#4CC9F0"}:{})}}><div style={{...s.thumb,...(recurring?s.thumbOn:{})}}/></div>
          </div>
        ):editEntry.recurring?(
          <div style={{display:"flex",alignItems:"center",gap:10,background:"rgba(76,201,240,0.06)",border:"1px solid rgba(76,201,240,0.2)",borderRadius:12,padding:"9px 14px",marginBottom:20}}>
            <span style={{fontSize:14}}>🔁</span>
            <span style={{fontSize:11,color:"#4CC9F0",fontWeight:700}}>Teil einer wöchentlichen Serie – Änderungen gelten nur für diesen Termin.</span>
          </div>
        ):<div style={{marginBottom:6}}/>}

        <div style={{display:"flex",gap:8}}>
          {editEntry&&<button style={{...s.secBtn,padding:"11px 13px",color:"#EF476F",borderColor:"#EF476F44"}} onClick={onDelete}>{IC.trash}</button>}
          <button style={s.secBtn} onClick={onClose}>Abbrechen</button>
          <button style={{...s.primaryBtn,flex:1}} onClick={handleSave}>💾 Speichern</button>
        </div>
      </div>
    </Overlay>
  );
}

// ─── KI-WOCHENPLANER ────────────────────────────────────────────────────────
// Läuft über /api/ai (Schlüssel bleibt auf dem Server). Früher: Gemini direkt aus dem Browser mit eigenem Schlüssel.
const FitAssistantService = {
  generateRealAI: async (prompt, data, recipes, user, library) => {
    const systemPrompt = `Du bist ein hochintelligenter Fitness-Assistent für die App 'FitForge'. 
Aufgabe: Erstelle einen Wochenplan (0=Montag bis 6=Sonntag) im JSON Format.
WICHTIG: Antworte AUSSCHLIESSLICH mit dem puren JSON Objekt ohne Markdown-Code-Blocks.

Kontext:
- Aktuelle Trainingspläne des Nutzers: ${JSON.stringify(data.plans.map(p => ({id:p.id, name:p.name, muscles:p.muscles})))}
- Übungs-Bibliothek (Metadaten für Typ & Muskeln): ${JSON.stringify(library.map(ex => ({name:ex.name, types:ex.types, muscles:ex.muscles})))}
- Verfügbare Rezepte: ${JSON.stringify(recipes.map(r => ({id:r.id, name:r.name, k:r.kcal})))}
- Arbeitszeiten des Nutzers (falls Arbeitswoche): ${JSON.stringify({days:user.workDays, shift:`${user.workStart}-${user.workEnd}`, break1:`${user.break1Start}-${user.break1End}`, break2:`${user.break2Start}-${user.break2End}`})}
- Nutzer-Prompt: "${prompt}"

Beachte extrem präzise alle Muskelgruppen (z.B. "nur Brust") oder Trainingsarten (z.B. "nur Entspannung") die im Prompt genannt werden. Wähle nur passende Pläne aus.

Extrem Wichtige Regeln für Zeit-Management:
1. Prüfe den TYP am Anfang des Prompts.
2. Bei "Arbeitswoche": Plane Training AUSNAHMSLOS außerhalb der Arbeitszeiten (${user.workStart} - ${user.workEnd}). Bevorzugt abends (ab ${user.workEnd}) oder morgens (vor ${user.workStart}).
3. Nutze die Pausenzeiten (Frühstück: ${user.break1Start}-${user.break1End}, Mittag: ${user.break2Start}-${user.break2End}) für Mahlzeiten, falls es sich um Arbeitstage handelt.
4. Berücksichtige Negationen (z.B. "keine Beine" -> keine Pläne mit Beinen).
5. Variiere die Mahlzeiten (cycle durch die Rezepte).
6. Beachte Frequenzwünsche (z.B. "3x Cardio").
7. Nutze bestehende Trainingspläne (planId als String).
8. Format für jeden Tag (Array von Items): 
   { id: "unique_id", type: "training"|"meal"|"rest"|"other", startTime: "HH:mm", planId: "ID", mealName: "Name", calories: 500, title: "Titel", notes: "Info" }

Struktur:
{
  "0": [items],
  "1": [items],
  ...
  "6": [items],
  "message": "Kurze, motivierende Zusammenfassung des Plans in Deutsch."
}`;
    const reply = await ffAskAI({ task: "weekplan", prompt: systemPrompt });
    const txt = String(reply || "").replace(/```json/g, "").replace(/```/g, "");
    const a = txt.indexOf("{"), b = txt.lastIndexOf("}");
    if (a < 0 || b < a) throw new Error("Die KI hat keinen Plan geliefert – bitte nochmal versuchen");
    return JSON.parse(txt.slice(a, b + 1));
  }
};

function MagicAssistantModal({currentMonday,data,recipes,user,library,onApply,onClose,notify}){
  const [prompt,setPrompt]=useState("");
  const [loading,setLoading]=useState(false);
  const [result,setResult]=useState(null);
  const [history,setHistory]=useState([]);
  const [weekType, setWeekType] = useState("work"); // 'work' or 'holiday'

  const generate = async () => {
    if(!prompt.trim()) return;
    setLoading(true);
    setHistory(h => [...h, {type:"user", text:prompt}]);
    try {
      const fullPrompt = `TYP: ${weekType === 'work' ? 'Arbeitswoche' : 'Urlaub/Frei'}. PROMPT: ${prompt}`;
      const aiResponse = await FitAssistantService.generateRealAI(fullPrompt, data, recipes, user, library);
      const { message, ...weekMap } = aiResponse;
      setResult(weekMap);
      setHistory(h => [...h, {type:"ai", text: message || "Plan erstellt!"}]);
    } catch (e) {
      setHistory(h => [...h, {type:"ai", text: "Das hat nicht geklappt: " + e.message}]);
    }
    setLoading(false);
    setPrompt("");
  };

  return(
    <div style={s.overlay2} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...s.modal,maxWidth:520,background:"rgba(15,15,22,0.92)",backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",padding:0,overflow:"hidden",display:"flex",flexDirection:"column",maxHeight:"85vh",border:"1px solid rgba(167,139,250,0.2)"}}>
        {/* Header */}
        <div style={{padding:"20px 24px",background:"linear-gradient(135deg,rgba(167,139,250,0.15),transparent)",borderBottom:"1px solid rgba(255,255,255,0.07)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:36,height:36,borderRadius:10,background:"#A78BFA",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"}}>{IC.sparkles}</div>
            <div>
              <h3 style={{margin:0,fontSize:17,fontFamily:"'DM Sans',sans-serif",fontWeight:800}}>KI-Planner PRO</h3>
              <div style={{fontSize:11,color:"#06D6A0",fontWeight:700,textTransform:"uppercase"}}>KI-Coach</div>
            </div>
          </div>
          <div style={{display:"flex",gap:10}}>
            <button style={{background:"transparent",border:"none",color:"#666",cursor:"pointer"}} onClick={onClose}>{IC.x}</button>
          </div>
        </div>
        
        
        {/* Chat / Content */}
        <div style={{flex:1,overflowY:"auto",padding:24,display:"flex",flexDirection:"column",gap:16,minHeight:300}}>
          {!history.length && (
            <div style={{textAlign:"center",marginTop:40,color:"#444"}}>
              <div style={{fontSize:40,marginBottom:14}}>✨</div>
              <h4 style={{color:"#888",marginBottom:8}}>Wie kann ich dir helfen?</h4>
              <p style={{fontSize:13,lineHeight:1.5}}>Schreibe mir deine Ziele für die Woche (z.B. „2x Beine, 3x Cardio, vegetarisch") und ich erstelle dir einen Plan!</p>
            </div>
          )}
          
          {history.map((msg,i)=>(
            <div key={i} style={{alignSelf:msg.type==="user"?"flex-end":"flex-start",maxWidth:"85%",display:"flex",flexDirection:"column",gap:4}}>
              <div style={{padding:"12px 16px",borderRadius:14,fontSize:14,lineHeight:1.5,background:msg.type==="user"?"#3B82F6":"rgba(255,255,255,0.05)",color:msg.type==="user"?"#fff":"#aaa",border:msg.type==="user"?"none":"1px solid rgba(255,255,255,0.08)",borderBottomLeftRadius:msg.type!=="user"?2:14,borderBottomRightRadius:msg.type==="user"?2:14}}>
                {msg.text}
              </div>
            </div>
          ))}
          
          {loading && (
            <div style={{display:"flex",gap:6,padding:"8px 16px"}}>
              <div style={{width:8,height:8,borderRadius:"50%",background:"#3B82F6",animation:"fadeIn 0.6s infinite alternate"}}></div>
              <div style={{width:8,height:8,borderRadius:"50%",background:"#3B82F6",animation:"fadeIn 0.6s 0.2s infinite alternate"}}></div>
              <div style={{width:8,height:8,borderRadius:"50%",background:"#3B82F6",animation:"fadeIn 0.6s 0.4s infinite alternate"}}></div>
            </div>
          )}
          
          {result && !loading && (
            <div style={{marginTop:8,background:"rgba(6,214,160,0.05)",border:"1px solid rgba(6,214,160,0.2)",borderRadius:12,padding:16}}>
              <div style={{display:"flex",alignItems:"center",gap:8,color:"#06D6A0",fontSize:13,fontWeight:700,marginBottom:12}}>
                <span style={{fontSize:16}}>✅</span> Plan bereit zum Anwenden
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(2,1fr)",gap:8}}>
                <button style={{...s.secBtn,padding:"10px",fontSize:12}} onClick={()=>setResult(null)}>Verwerfen</button>
                <button style={{...s.primaryBtn,padding:"10px",fontSize:12,background:"#06D6A0"}} onClick={()=>onApply(result)}>Woche füllen</button>
              </div>
            </div>
          )}
        </div>
        
        {/* Input */}
        <div style={{padding:20,background:"rgba(255,255,255,0.02)",borderTop:"1px solid rgba(255,255,255,0.06)"}}>
          <div style={{display:"flex",gap:10}}>
            <textarea 
              style={{...s.inp,flex:1,minHeight:48,maxHeight:120,resize:"none",padding:"12px 16px"}} 
              placeholder="Deine Wünsche..." 
              value={prompt} 
              onChange={e=>setPrompt(e.target.value)}
              onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();generate();}}}
            />
            <button 
              style={{width:48,height:48,borderRadius:10,background:prompt.trim()?"#3B82F6":"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",color:"#fff",cursor:prompt.trim()?"pointer":"default",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.2s"}}
              onClick={generate}
              disabled={!prompt.trim() || loading}
            >
              <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
