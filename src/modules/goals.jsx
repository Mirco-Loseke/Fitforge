// ─── Ziele ───
// HINWEIS: GoalsPage wird derzeit nirgends angezeigt (Menuepunkt "goals" zeigt ForgePointsPage). Kandidat zum Entfernen.
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

function GoalsPage({user,setUser,data,notify,isMobile}){
  const [goals,setGoals]=useState(()=>{try{const r=localStorage.getItem("ff_goals");return r?JSON.parse(r):[
    {id:1,title:"10kg abnehmen",category:"Gewicht",target:10,current:3,unit:"kg",deadline:"2025-06-01",color:"#FF6B35",icon:"⚖️",done:false},
    {id:2,title:"5x pro Woche trainieren",category:"Training",target:5,current:3,unit:"x/Woche",deadline:"2025-04-01",color:"#00D9C0",icon:"💪",done:false},
    {id:3,title:"100kg Bankdrücken",category:"Kraft",target:100,current:85,unit:"kg",deadline:"2025-12-01",color:"#A78BFA",icon:"🏋️",done:false},
  ];}catch{return[];}});
  const [showAdd,setShowAdd]=useState(false);
  const [newGoal,setNewGoal]=useState({title:"",category:"Training",target:"",current:"",unit:"",deadline:"",color:"#FF6B35",icon:"🎯"});
  const [editId,setEditId]=useState(null);

  const [rewards,setRewards]=useState(()=>{try{const r=localStorage.getItem("ff_rewards");return r?JSON.parse(r):[
    {id:1,title:"Neues Gym-Shirt",cost:5000,redeemed:false},
    {id:2,title:"Cheat Meal",cost:2000,redeemed:false}
  ];}catch{return[];}});
  const [showAddReward, setShowAddReward] = useState(false);
  const [newReward, setNewReward] = useState({title:"", cost:""});
  const [showLegend, setShowLegend] = useState(false);

  useEffect(()=>localStorage.setItem("ff_goals",JSON.stringify(goals)),[goals]);
  useEffect(()=>localStorage.setItem("ff_rewards",JSON.stringify(rewards)),[rewards]);

  const fp = user.forgePoints || 0;

  const saveReward = () => {
    if(!newReward.title || !newReward.cost) return notify("Titel und Kosten ausfüllen", "error");
    setRewards(r=>[...r,{...newReward, id:Date.now(), cost: parseInt(newReward.cost)||0, redeemed: false}]);
    setShowAddReward(false);
    setNewReward({title:"", cost:""});
    notify("Belohnung hinzugefügt! 🎁");
  };

  const redeemReward = (id, cost) => {
    if (fp < cost) return notify("Nicht genug Forge Points!", "error");
    setUser(u => ({...u, forgePoints: (u.forgePoints||0) - cost, updatedAt: Date.now()}));
    setRewards(r => r.map(x => x.id === id ? {...x, redeemed: true} : x));
    notify("Belohnung erfolgreich eingelöst! 🎉");
  };
  const deleteReward = id => {
    setRewards(r => r.filter(x => x.id !== id));
    notify("Belohnung gelöscht");
  };

  const saveGoal=()=>{
    if(!newGoal.title||!newGoal.target)return notify("Titel und Ziel ausfüllen","error");
    if(editId){
      setGoals(g=>g.map(x=>x.id===editId?{...x,...newGoal,target:parseFloat(newGoal.target),current:parseFloat(newGoal.current)||0}:x));
      notify("Ziel aktualisiert! ✅");
    } else {
      setGoals(g=>[...g,{...newGoal,id:Date.now(),target:parseFloat(newGoal.target),current:parseFloat(newGoal.current)||0,done:false}]);
      notify("Ziel hinzugefügt! 🎯");
    }
    setShowAdd(false);setEditId(null);
    setNewGoal({title:"",category:"Training",target:"",current:"",unit:"",deadline:"",color:"#FF6B35",icon:"🎯"});
  };

  const updateProgress=(id,val)=>setGoals(g=>g.map(x=>x.id===id?{...x,current:parseFloat(val)||0,done:parseFloat(val)>=x.target}:x));
  const delGoal=id=>{setGoals(g=>g.filter(x=>x.id!==id));notify("Ziel gelöscht");};
  const toggleDone=id=>setGoals(g=>g.map(x=>x.id===id?{...x,done:!x.done}:x));

  const ICONS=["🎯","💪","⚖️","🏋️","🏃","🥗","❤️","🧘","🚴","🏊","⚡","🔥"];
  const CATS=["Training","Gewicht","Kraft","Ausdauer","Ernährung","Gesundheit"];
  const COLORS=["#FF6B35","#00D9C0","#FFD166","#A78BFA","#EF476F","#06D6A0","#4361EE","#F72585"];

  const totalGoals=goals.length;
  const doneGoals=goals.filter(g=>g.done).length;
  const avgProgress=totalGoals?Math.round(goals.reduce((a,g)=>a+Math.min(g.current/g.target*100,100),0)/totalGoals):0;
  const totalWorkouts=data.workouts.length;
  const thisWeekW=data.workouts.filter(w=>new Date(w.date)>=new Date(Date.now()-7*864e5)).length;

  return(
    <div style={{...s.page, padding: isMobile ? "10px 10px 80px" : s.page.padding}}>
      <div style={s.pageHead}>
        <div><h1 style={s.pageTitle}>Meine Ziele</h1><p style={s.pageSub}>Verfolge deinen Fortschritt</p></div>
        <button style={s.primaryBtn} onClick={()=>{setShowAdd(o=>!o);setEditId(null);setNewGoal({title:"",category:"Training",target:"",current:"",unit:"",deadline:"",color:"#FF6B35",icon:"🎯"});}}>{IC.plus} {isMobile ? "" : "Neues Ziel"}</button>
      </div>

      <div style={{display:"grid",gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)",gap:12,marginBottom:28}}>
        {[[`${doneGoals}/${totalGoals}`,"Erreicht","#FF6B35","🎯"],[`${avgProgress}%`,"Ø Fortschritt","#00D9C0","📈"],[totalWorkouts,"Trainings","#A78BFA","💪"],[thisWeekW,"Diese Woche","#FFD166","🔥"]].map(([v,l,c,ic],i)=>(
          <div key={i} style={{...s.statCard, padding: isMobile ? 12 : 18, textAlign:"center"}} className="statCard">
            <div style={{fontSize: isMobile ? 18 : 22,marginBottom:6}}>{ic}</div>
            <div style={{fontFamily:"'DM Sans',sans-serif",fontSize: isMobile ? 20 : 24,fontWeight:800,color:c}}>{v}</div>
            <div style={{fontSize:10,color:"#666",marginTop:4}}>{l}</div>
          </div>
        ))}
      </div>

      {showAdd&&<div style={{...s.card, padding: isMobile ? 16 : 22, marginBottom:24}} className="fadeIn">
        <h3 style={{fontFamily:"'DM Sans',sans-serif",fontSize:18,fontWeight:800,margin:"0 0 16px"}}>{editId?"Ziel bearbeiten":"Neues Ziel"}</h3>
        <div style={{marginBottom:14}}>
          <label style={s.lbl}>Icon</label>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
            {ICONS.map(ic=><button key={ic} style={{width:38,height:38,borderRadius:9,background:newGoal.icon===ic?"#FF6B3530":"rgba(255,255,255,0.04)",border:`1px solid ${newGoal.icon===ic?"#FF6B35":"rgba(255,255,255,0.08)"}`,cursor:"pointer",fontSize:18}} onClick={()=>setNewGoal(g=>({...g,icon:ic}))}>{ic}</button>)}
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns: isMobile ? "minmax(0,1fr)" : "2fr minmax(0,1fr)",gap:11,marginBottom:11}}>
          <div><label style={s.lbl}>Titel</label><input style={s.inp} value={newGoal.title} onChange={e=>setNewGoal(g=>({...g,title:e.target.value}))} placeholder="z.B. 10kg abnehmen"/></div>
          <div><label style={s.lbl}>Kategorie</label><select style={s.inp} value={newGoal.category} onChange={e=>setNewGoal(g=>({...g,category:e.target.value}))}>{CATS.map(c=><option key={c}>{c}</option>)}</select></div>
        </div>
        <div style={{display:"grid",gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)",gap:11,marginBottom:11}}>
          <div><label style={s.lbl}>Zielwert</label><input type="number" style={s.inp} value={newGoal.target} onChange={e=>setNewGoal(g=>({...g,target:e.target.value}))} placeholder="100"/></div>
          <div><label style={s.lbl}>Aktuell</label><input type="number" style={s.inp} value={newGoal.current} onChange={e=>setNewGoal(g=>({...g,current:e.target.value}))} placeholder="0"/></div>
          <div><label style={s.lbl}>Einheit</label><input style={s.inp} value={newGoal.unit} onChange={e=>setNewGoal(g=>({...g,unit:e.target.value}))} placeholder="kg"/></div>
          <div><label style={s.lbl}>Deadline</label><input type="date" style={s.inp} value={newGoal.deadline} onChange={e=>setNewGoal(g=>({...g,deadline:e.target.value}))}/></div>
        </div>
        <div style={{marginBottom:16}}>
          <label style={s.lbl}>Farbe</label>
          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>{COLORS.map(c=><div key={c} onClick={()=>setNewGoal(g=>({...g,color:c}))} style={{width:24,height:24,borderRadius:"50%",background:c,cursor:"pointer",outline:newGoal.color===c?`3px solid ${c}`:"none",outlineOffset:2}} className="colorSwatch"/>)}</div>
        </div>
        <div style={{display:"flex",gap:11}}>
          <button style={s.secBtn} onClick={()=>{setShowAdd(false);setEditId(null);}}>Abbrechen</button>
          <button style={s.primaryBtn} onClick={saveGoal}>Speichern</button>
        </div>
      </div>}

      <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
        {goals.map(goal=>{
          const pct=Math.min(goal.current/goal.target*100,100);
          const daysLeft=goal.deadline?Math.ceil((new Date(goal.deadline)-new Date())/864e5):null;
          return(
            <div key={goal.id} style={{background:"rgba(255,255,255,0.03)",border:`1px solid ${goal.done?"#06D6A0":"rgba(255,255,255,0.06)"}`,borderRadius:16,padding:20,position:"relative",opacity:goal.done?0.8:1,backdropFilter:"blur(15px)",WebkitBackdropFilter:"blur(15px)"}} className="statCard">
              {goal.done&&<div style={{position:"absolute",top:14,right:14,background:"#06D6A020",border:"1px solid #06D6A0",borderRadius:8,padding:"3px 10px",fontSize:10,color:"#06D6A0",fontWeight:700}}>✓ Erreicht</div>}
              <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:14}}>
                <div style={{width:40,height:40,borderRadius:10,background:goal.color+"20",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{goal.icon}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontFamily:"'DM Sans',sans-serif",fontSize:15,fontWeight:800,marginBottom:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{goal.title}</div>
                  <div style={{fontSize:11,color:"#888"}}>{goal.category}</div>
                </div>
              </div>
              <div style={{marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                  <span style={{fontSize:13,fontWeight:700,color:goal.color}}>{goal.current} {goal.unit}</span>
                  <span style={{fontSize:11,color:"#666"}}>Ziel: {goal.target} {goal.unit}</span>
                </div>
                <div style={{height:6,background:"rgba(255,255,255,0.06)",borderRadius:3,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${pct}%`,background:goal.color,borderRadius:3,transition:"width 0.5s"}}/>
                </div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:12}}>
                <input type="number" style={s.setInp} value={goal.current} onChange={e=>updateProgress(goal.id,e.target.value)} placeholder="Aktuell"/>
                {daysLeft!==null&&<span style={{fontSize:10,color:daysLeft<7?"#EF476F":"#666"}}>
                  {daysLeft>0?`⏳ ${daysLeft}T`:daysLeft===0?"🎯 Heute!":"❌ Aus"}
                </span>}
              </div>
              <div style={{display:"flex",gap:8}}>
                <button className="action-btn-success" style={{flex:1,background:"transparent",border:`1px solid ${goal.done?"rgba(255,255,255,0.06)":"#06D6A030"}`,borderRadius:8,padding:"6px",color:goal.done?"#555":"#06D6A0",cursor:"pointer",fontSize:11,fontFamily:"'DM Sans',sans-serif"}} onClick={()=>toggleDone(goal.id)}>
                  {goal.done?"↩ Reset":"✓ Done"}
                </button>
                <button className="action-btn-edit" style={{background:"transparent",border:"1px solid rgba(255,255,255,0.06)",borderRadius:8,padding:"6px 10px",color:"#555",cursor:"pointer",fontSize:11}} onClick={()=>{setEditId(goal.id);setNewGoal({...goal,target:String(goal.target),current:String(goal.current)});setShowAdd(true);}}>{IC.edit}</button>
                <button className="action-btn-danger" style={{background:"transparent",border:"1px solid rgba(255,255,255,0.06)",borderRadius:8,padding:"6px 10px",color:"#555",cursor:"pointer",fontSize:11}} onClick={()=>delGoal(goal.id)}>{IC.trash}</button>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{marginTop:40, marginBottom:24}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
          <div>
            <h2 style={{fontFamily:"'DM Sans',sans-serif",fontSize:24,fontWeight:800}}>Forge Points Shop</h2>
            <p style={s.pageSub}>Löse deine gesammelten Punkte ein</p>
          </div>
          <div style={{display:"flex", alignItems:"center", gap:12}}>
            <button style={{width:28, height:28, borderRadius:"50%", background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.2)", color:"#fff", fontSize:13, fontWeight:900, cursor:"pointer", display:"flex", justifyContent:"center", alignItems:"center"}} onClick={()=>setShowLegend(true)}>i</button>
            <div style={{background:"linear-gradient(135deg, #FFD166, #FF9F1C)",color:"#000",padding:"8px 16px",borderRadius:12,fontWeight:900,fontSize:18,boxShadow:"0 4px 15px rgba(255,159,28,0.3)"}}>
              🪙 {fp} FP
            </div>
          </div>
        </div>

        <button style={{...s.primaryBtn, marginBottom: 16}} onClick={()=>setShowAddReward(!showAddReward)}>{IC.plus} Neue Belohnung</button>

        {showAddReward && <div style={{...s.card, padding: isMobile ? 16 : 22, marginBottom:24}} className="fadeIn">
          <h3 style={{fontFamily:"'DM Sans',sans-serif",fontSize:18,fontWeight:800,margin:"0 0 16px"}}>Belohnung erstellen</h3>
          <div style={{display:"grid",gridTemplateColumns: isMobile ? "minmax(0,1fr)" : "2fr minmax(0,1fr)",gap:11,marginBottom:11}}>
            <div><label style={s.lbl}>Titel (z.B. Neues Shirt)</label><input style={s.inp} value={newReward.title} onChange={e=>setNewReward(r=>({...r,title:e.target.value}))}/></div>
            <div><label style={s.lbl}>Kosten (FP)</label><input type="number" style={s.inp} value={newReward.cost} onChange={e=>setNewReward(r=>({...r,cost:e.target.value}))}/></div>
          </div>
          <div style={{display:"flex",gap:11}}>
            <button style={s.secBtn} onClick={()=>setShowAddReward(false)}>Abbrechen</button>
            <button style={s.primaryBtn} onClick={saveReward}>Speichern</button>
          </div>
        </div>}

        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
          {rewards.map(r => {
            const pct = Math.min((fp / r.cost) * 100, 100);
            return (
              <div key={r.id} style={{background:"rgba(255,255,255,0.03)",border:`1px solid ${r.redeemed?"#06D6A0":"rgba(255,255,255,0.06)"}`,borderRadius:16,padding:20,opacity:r.redeemed?0.6:1,position:"relative"}} className="statCard">
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                  <div style={{fontFamily:"'DM Sans',sans-serif",fontSize:16,fontWeight:800}}>{r.title}</div>
                  <div style={{fontSize:13,fontWeight:800,color:"#FFD166"}}>🪙 {r.cost}</div>
                </div>
                {!r.redeemed ? (
                  <>
                    <div style={{height:6,background:"rgba(255,255,255,0.06)",borderRadius:3,overflow:"hidden",marginBottom:12}}>
                      <div style={{height:"100%",width:`${pct}%`,background:"#FFD166",borderRadius:3,transition:"width 0.5s"}}/>
                    </div>
                    <div style={{display:"flex",gap:8}}>
                      <button className="action-btn-primary" style={{flex:1,background:fp>=r.cost?"#FFD166":"#333",color:fp>=r.cost?"#000":"#888",border:"none",borderRadius:8,padding:"8px",fontWeight:700,cursor:fp>=r.cost?"pointer":"not-allowed"}} onClick={() => fp>=r.cost && redeemReward(r.id, r.cost)}>
                        {fp>=r.cost ? "Einlösen" : "Sparen..."}
                      </button>
                      <button className="action-btn-danger" style={{background:"transparent",border:"1px solid rgba(255,255,255,0.06)",borderRadius:8,padding:"8px",color:"#555",cursor:"pointer"}} onClick={()=>deleteReward(r.id)}>{IC.trash}</button>
                    </div>
                  </>
                ) : (
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                    <div style={{color:"#06D6A0",fontWeight:700,fontSize:13}}>✓ Eingelöst</div>
                    <button className="action-btn-danger" style={{background:"transparent",border:"none",color:"#555",cursor:"pointer"}} onClick={()=>deleteReward(r.id)}>{IC.trash}</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {showLegend && (
        <div style={s.overlay2} onClick={()=>setShowLegend(false)}>
          <div style={{...s.modal, padding:24, maxWidth:400}} onClick={e=>e.stopPropagation()} className="dropIn">
            <h2 style={{...s.modalTitle, marginBottom:16, display:"flex", alignItems:"center", gap:8}}>
              🪙 FP Legende
            </h2>
            <p style={{fontSize:13, color:"#ccc", marginBottom:20, lineHeight:1.5}}>
              So werden deine <b>Forge Points</b> berechnet, damit das System für alle Sportarten fair bleibt:
            </p>
            <div style={{display:"flex", flexDirection:"column", gap:16, marginBottom:24}}>
              <div style={{background:"rgba(255,255,255,0.05)", padding:16, borderRadius:12}}>
                <div style={{fontWeight:800, color:"#F0EDE8", marginBottom:8}}>🏋️ Basis & Kraft</div>
                <div style={{fontSize:13, color:"#aaa", display:"grid", gridTemplateColumns:"minmax(0,1fr) auto", gap:4}}>
                  <span>Trainings-Abschluss</span><span style={{color:"#FFD166", fontWeight:700}}>+100</span>
                  <span>Pro Übung</span><span style={{color:"#FFD166", fontWeight:700}}>+20</span>
                  <span>Pro Satz</span><span style={{color:"#FFD166", fontWeight:700}}>+10</span>
                  <span>Pro 100kg Volumen</span><span style={{color:"#FFD166", fontWeight:700}}>+1</span>
                </div>
              </div>
              <div style={{background:"rgba(255,255,255,0.05)", padding:16, borderRadius:12}}>
                <div style={{fontWeight:800, color:"#F0EDE8", marginBottom:8}}>🏃 Cardio & Ausdauer</div>
                <div style={{fontSize:13, color:"#aaa", display:"grid", gridTemplateColumns:"minmax(0,1fr) auto", gap:4}}>
                  <span>Pro gelaufenem km</span><span style={{color:"#FFD166", fontWeight:700}}>+20</span>
                  <span>Pro aktiver Minute</span><span style={{color:"#FFD166", fontWeight:700}}>+2</span>
                </div>
              </div>
              <div style={{background:"rgba(255,107,53,0.1)", padding:16, borderRadius:12, border:"1px solid rgba(255,107,53,0.2)"}}>
                <div style={{fontWeight:800, color:"#FF6B35", marginBottom:8}}>🔥 Bonus</div>
                <div style={{fontSize:13, color:"#aaa", display:"grid", gridTemplateColumns:"minmax(0,1fr) auto", gap:4}}>
                  <span>Neuer Rekord (PR)</span><span style={{color:"#FF6B35", fontWeight:900}}>+150</span>
                </div>
              </div>
            </div>
            <button style={{...s.primaryBtn, width:"100%"}} onClick={()=>setShowLegend(false)}>Verstanden</button>
          </div>
        </div>
      )}
    </div>
  );
}
