// ─── Freunde & Challenges ───
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

function ShareWithFriendsModal({item,user,onClose,notify}){
  const myUid=getUid();
  const [friends,setFriends]=useState([]);
  const [loading,setLoading]=useState(true);
  const [selected,setSelected]=useState(()=>new Set());
  const [sharing,setSharing]=useState(false);

  useEffect(()=>{
    getFriends(myUid).then(fr=>{
      // Doppelte (falls beidseitige Datensätze) nach uid deduplizieren
      const seen=new Map();
      fr.forEach(f=>{if(!seen.has(f.uid))seen.set(f.uid,f);});
      setFriends([...seen.values()]);
      setLoading(false);
    }).catch(()=>{setLoading(false);});
  },[]);

  const toggle=uid=>setSelected(s=>{const n=new Set(s);n.has(uid)?n.delete(uid):n.add(uid);return n;});

  const doShare=async()=>{
    if(!selected.size)return;
    setSharing(true);
    try{
      const myProfile=await upsertUserProfile(myUid,user).catch(()=>({username:user.username,firstName:user.firstName,lastName:user.lastName,email:user.email}));
      await shareItemWithFriends(myUid,myProfile,[...selected],item.type,item.name,item.payload);
      // WICHTIG: Mit aktivierter Offline-Persistenz gilt ein Schreibvorgang schon
      // als "fertig", sobald er lokal gespeichert ist – nicht wenn er den Server
      // erreicht. Deshalb warten wir explizit auf die Server-Bestätigung, damit der
      // Empfänger das Geteilte auch wirklich bekommt (sonst hängt es nur lokal fest).
      let confirmed=true;
      try{
        await Promise.race([
          window.firebaseDb.waitForPendingWrites(),
          new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),9000))
        ]);
      }catch(e){confirmed=false;}
      if(confirmed){
        notify(`„${item.name}" mit ${selected.size} Freund${selected.size===1?"":"en"} geteilt! 📤`);
      }else{
        notify("Teilen lokal gespeichert, aber noch nicht zum Server gesendet (Verbindung/Warteschlange). Es wird nachgesendet, sobald die Verbindung frei ist.","error");
      }
      onClose();
    }catch(e){notify(`Teilen fehlgeschlagen: ${e.message}`,"error");setSharing(false);}
  };

  const typeLabel=item.type==="plan"?"Trainingsplan":"Wochenplan";

  return(
    <Overlay onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{...s.modal,maxWidth:420,maxHeight:"80vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
          <h3 style={{...s.modalTitle,fontSize:19,margin:0}}>{IC.share} Teilen</h3>
          <button style={{background:"transparent",border:"none",color:"#666",cursor:"pointer",display:"flex"}} onClick={onClose}>{IC.x}</button>
        </div>
        <p style={{fontSize:13,color:"#888",marginBottom:16}}>{typeLabel} „<span style={{color:"#F0EDE8",fontWeight:700}}>{item.name}</span>" mit Freunden teilen:</p>
        {loading?<div style={{color:"#666",fontSize:13,textAlign:"center",padding:"24px 0"}}>Freunde werden geladen…</div>:
          friends.length===0?<div style={{color:"#666",fontSize:13,textAlign:"center",padding:"24px 0",fontStyle:"italic"}}>Du hast noch keine Freunde. Füge zuerst über „Freunde" jemanden hinzu.</div>:
          <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:16}}>
            {friends.map(f=>{
              const sel=selected.has(f.uid);
              return(
                <button key={f.uid} onClick={()=>toggle(f.uid)} style={{display:"flex",alignItems:"center",gap:10,background:sel?"rgba(255,107,53,0.1)":"rgba(255,255,255,0.03)",border:`1px solid ${sel?"#FF6B35":"rgba(255,255,255,0.08)"}`,borderRadius:10,padding:"10px 14px",cursor:"pointer",textAlign:"left",width:"100%"}}>
                  <div style={{width:20,height:20,borderRadius:6,border:`2px solid ${sel?"#FF6B35":"#444"}`,background:sel?"#FF6B35":"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,color:"#fff"}}>{sel&&IC.check}</div>
                  <div style={{flex:1,minWidth:0}}>
                    {(() => {
                      const primary = f.displayName || f.username || f.email || "Freund";
                      const secondaryParts = [];
                      if (f.username && f.username !== primary) secondaryParts.push(f.username);
                      if (f.email && f.email !== primary) secondaryParts.push(f.email);
                      return (
                        <>
                          <div style={{fontWeight:700,fontSize:13,color:"#F0EDE8",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{primary}</div>
                          {secondaryParts.length > 0 && <div style={{fontSize:11,color:"#888",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",marginTop:2}}>{secondaryParts.join(" · ")}</div>}
                        </>
                      );
                    })()}
                  </div>
                </button>
              );
            })}
          </div>
        }
        <div style={{display:"flex",gap:10}}>
          <button style={{...s.secBtn,flex:1}} onClick={onClose}>Abbrechen</button>
          <button style={{...s.primaryBtn,flex:1,justifyContent:"center",opacity:(!selected.size||sharing)?0.5:1}} disabled={!selected.size||sharing} onClick={doShare}>{sharing?"Teilt…":`Teilen${selected.size?` (${selected.size})`:""}`}</button>
        </div>
      </div>
    </Overlay>
  );
}

function FriendsCard({user,notify}){
  const myUid=getUid();
  const [search,setSearch]=useState("");
  const [results,setResults]=useState([]);
  const [searching,setSearching]=useState(false);
  const [incoming,setIncoming]=useState([]);
  const [outgoing,setOutgoing]=useState([]);
  const [friends,setFriends]=useState([]);
  const [loading,setLoading]=useState(true);

  const reload=async()=>{
    if(!myUid)return;
    setLoading(true);
    try{
      const [inc,out,fr]=await Promise.all([getIncomingRequests(myUid),getOutgoingRequests(myUid),getFriends(myUid)]);
      setIncoming(inc);setOutgoing(out);setFriends(fr);
    }catch(e){console.warn("Freunde laden:",e.message);notify(`Freunde/Anfragen laden fehlgeschlagen: ${e.message}`,"error");}
    setLoading(false);
  };

  useEffect(()=>{
    reload();
    if(myUid){
      upsertUserProfile(myUid,user)
        .then(profile=>{if(!profile)notify("Dein Profil konnte nicht synchronisiert werden – die Suche findet dich evtl. nicht.","error");})
        .catch(e=>notify(`Profil-Sync fehlgeschlagen: ${e.message}`,"error"));
    }
  },[]);

  const doSearch=async()=>{
    if(!search.trim())return;
    setSearching(true);
    try{
      // Gesamtzahl der Profile ermitteln – hilft zu unterscheiden zwischen
      // "keine Treffer" und "die Datenbank ist leer / niemand hat sich synchronisiert".
      const allSnap=await window.firebaseDoc(window.firebaseDb,"userProfiles").limit(500).get();
      const total=allSnap.docs.length;
      if(window.dbg) dbg(`🔎 Suche "${search}" – ${total} Profile in der Datenbank`, '#4CC9F0');
      const res=await searchUserProfiles(search,myUid);
      setResults(res);
      if(!res.length){
        // Diagnose: zeige, welche durchsuchbaren Angaben die vorhandenen Profile haben.
        if(window.dbg) allSnap.docs.forEach(d=>{const p=d.data()||{};dbg(`   • Profil: user="${p.username||"-"}" name="${((p.firstName||"")+" "+(p.lastName||"")).trim()||"-"}" mail="${p.email||"-"}"`, '#888');});
        if(total<=1) notify("Es ist noch niemand anderes in der Datenbank. Die andere Person muss die App einmal (online, nicht als lokale Datei) öffnen.","error");
        else notify(`Niemanden gefunden (${total} Profile durchsucht). Tipp: Die gesuchte Person braucht einen Benutzernamen oder muss ihr Profil einmal speichern.`,"error");
      }
    }catch(e){console.warn(e);notify(`Suche fehlgeschlagen: ${e.message}`,"error");}
    setSearching(false);
  };

  const request=async(profile)=>{
    try{
      const myProfile=await upsertUserProfile(myUid,user);
      await sendFriendRequest(myUid,myProfile||user,profile);
      notify(`Anfrage an ${profile.username||profile.email} gesendet! 🤝`);
      reload();
    }catch(e){notify(e.message||"Anfrage fehlgeschlagen","error");}
  };

  const accept=async(req)=>{
    try{await acceptFriendRequest(req.id);notify(`Du bist jetzt mit ${req.fromUsername||req.fromEmail} befreundet! 🎉`);reload();}
    catch(e){notify("Fehler beim Annehmen","error");}
  };
  const decline=async(req)=>{
    try{await removeFriendRequest(req.id);reload();}catch(e){}
  };

  const invite=async()=>{
    if(window.location.protocol==="file:"){
      notify("Einladen funktioniert nur, wenn die App über eine echte Web-Adresse (nicht als lokale Datei) läuft.","error");
      return;
    }
    const url=`${window.location.origin}${window.location.pathname}?ref=${myUid}`;
    const text=`Komm auf FitForge trainieren! ${url}`;
    if(navigator.share){
      try{await navigator.share({title:"FitForge",text,url});return;}
      catch(e){if(e.name==="AbortError")return;}
    }
    if(navigator.clipboard&&window.isSecureContext){
      try{await navigator.clipboard.writeText(url);notify("Link kopiert! 📋");return;}catch(e){}
    }
    notify(`Teilen hier nicht möglich (unsicherer Kontext) – Link von Hand kopieren: ${url}`,"error");
  };

  const isRequested=uid=>outgoing.some(o=>o.to===uid)||friends.some(f=>f.uid===uid);

  return (
    <div style={{...s.card, background:"#16161A", backdropFilter:"none", WebkitBackdropFilter:"none"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <h3 style={s.cardTitle}>👥 Freunde</h3>
        <button style={{...s.secBtn,padding:"6px 14px",fontSize:12}} onClick={invite}>Einladen</button>
      </div>

      <div style={{display:"flex",gap:8,marginBottom:16}}>
        <input style={{...s.inp,flex:1}} placeholder="Benutzername oder E-Mail suchen..." value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&doSearch()}/>
        <button style={{...s.secBtn,padding:"0 16px"}} disabled={!search.trim()||searching} onClick={doSearch}>{searching?"...":"Suchen"}</button>
      </div>

      {results.length>0&&(
        <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:16}}>
          {results.map(p=>(
            <div key={p.uid} style={{display:"flex",alignItems:"center",gap:10,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"10px 14px"}}>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontWeight:700,fontSize:13}}>{p.username||"(kein Username)"}</div>
                <div style={{fontSize:11,color:"#666"}}>{p.email}</div>
              </div>
              <button style={{...s.secBtn,padding:"6px 12px",fontSize:12}} disabled={isRequested(p.uid)} onClick={()=>request(p)}>{isRequested(p.uid)?"Angefragt":"Hinzufügen"}</button>
            </div>
          ))}
        </div>
      )}

      {incoming.length>0&&(
        <div style={{marginBottom:16}}>
          <div style={{fontSize:11,fontWeight:800,color:"#555",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:8}}>Anfragen ({incoming.length})</div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {incoming.map(r=>{
              const primary=r.displayUsername||r.displayName||r.fromUsername||r.displayEmail||r.fromEmail||"Unbekannt";
              const secondaryParts=[];
              if(r.displayName&&r.displayName!==primary) secondaryParts.push(r.displayName);
              const mail=r.displayEmail||r.fromEmail;
              if(mail&&mail!==primary) secondaryParts.push(mail);
              return(
              <div key={r.id} style={{display:"flex",alignItems:"center",gap:10,background:"rgba(255,183,3,0.06)",border:"1px solid rgba(255,183,3,0.25)",borderRadius:10,padding:"10px 14px"}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:700,fontSize:13,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{primary}</div>
                  {secondaryParts.length>0&&<div style={{fontSize:11,color:"#888",marginTop:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{secondaryParts.join(" · ")}</div>}
                </div>
                <button style={{...s.primaryBtn,padding:"6px 12px",fontSize:12}} onClick={()=>accept(r)}>Annehmen</button>
                <button style={{background:"transparent",border:"none",color:"#666",cursor:"pointer",padding:6}} onClick={()=>decline(r)}>{IC.x}</button>
              </div>
            );})}
          </div>
        </div>
      )}

      <div>
        <div style={{fontSize:11,fontWeight:800,color:"#555",textTransform:"uppercase",letterSpacing:"0.5px",marginBottom:8}}>Deine Freunde ({friends.length})</div>
        {loading?<div style={{color:"#666",fontSize:12}}>Lädt...</div>:
          friends.length===0?<div style={{color:"#666",fontSize:12,fontStyle:"italic"}}>Noch keine Freunde. Nutze die Suche oben!</div>:
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {friends.map(f=>{
              const primary = f.displayName || f.username || f.email || "Freund";
              const secondaryParts = [];
              if (f.username && f.username !== primary) secondaryParts.push(f.username);
              if (f.email && f.email !== primary) secondaryParts.push(f.email);
              return (
                <div key={f.id} style={{display:"flex",alignItems:"center",gap:10,background:"rgba(255,255,255,0.03)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:10,padding:"10px 14px"}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontWeight:700,fontSize:13}}>{primary}</div>
                    {secondaryParts.length > 0 && <div style={{fontSize:11,color:"#666",marginTop:2}}>{secondaryParts.join(" · ")}</div>}
                  </div>
                </div>
              );
            })}
          </div>
        }
      </div>
    </div>
  );
}

function ChallengeTypeSelect({value, onChange, height=48}){
  const [open,setOpen]=useState(false);
  const OPTIONS = [
    { value: "workouts", name: "Trainings (Anzahl)",          icon: "🏋️", color: "#06D6A0" },
    { value: "km",       name: "Kilometer (Cardio)",          icon: "🏃", color: "#4CC9F0" },
    { value: "weight",   name: "Volumen (Gesamtgewicht kg)",  icon: "💪", color: "#A78BFA" },
    { value: "hiit",     name: "HIIT-Trainings (Anzahl)",     icon: "⚡", color: "#FFD166" },
    { value: "sets",     name: "Sätze (Anzahl gesamt)",       icon: "🔢", color: "#FF6B35" },
    { value: "stretch",  name: "Dehn-Trainings (Anzahl)",     icon: "🧘", color: "#06D6A0" },
  ];
  const selected = OPTIONS.find(o => o.value === value) || OPTIONS[0];
  
  return (
    <div style={{position:"relative"}}>
      <button type="button" style={{
        ...s.inp, 
        display:"flex", 
        alignItems:"center", 
        height, 
        width:"100%", 
        borderRadius:14, 
        borderColor: selected.color, 
        color: selected.color, 
        background: `linear-gradient(135deg, ${selected.color}18 0%, rgba(18,18,24,0.6) 100%)`, 
        paddingRight:42, 
        paddingLeft:16, 
        cursor:"pointer", 
        appearance:"none", 
        WebkitAppearance:"none", 
        MozAppearance:"none", 
        fontFamily:"'DM Sans',sans-serif", 
        fontWeight:600, 
        fontSize:14, 
        textAlign:"left", 
        boxShadow: open ? "inset 0 1px 0 rgba(255,255,255,0.08), 0 0 0 3px rgba(255,107,53,0.12)" : "inset 0 1px 0 rgba(255,255,255,0.08)"
      }} onClick={()=>setOpen(o=>!o)}>
        <span style={{overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{selected.icon} {selected.name}</span>
        <span style={{position:"absolute", right:16, top:"50%", transform: open ? "translateY(-50%) rotate(180deg)" : "translateY(-50%)", transition:"transform 0.2s", display:"flex", pointerEvents:"none"}}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={selected.color} strokeWidth="2.2"><path d="M6 9l6 6 6-6"/></svg>
        </span>
      </button>
      {open && <>
        <div style={{position:"fixed", inset:0, zIndex:40}} onClick={()=>setOpen(false)}/>
        <div className="dropIn" style={{position:"absolute", top:"calc(100% + 8px)", left:0, right:0, zIndex:41, background:"#16161A", border:"1px solid #1E1E24", borderRadius:14, overflow:"hidden", boxShadow:"0 20px 60px rgba(0,0,0,0.6)", maxHeight:280, overflowY:"auto"}}>
          {OPTIONS.map((o,i)=>(
            <div key={o.value} className="dropdownOptRow" style={{
              display:"flex", 
              alignItems:"center", 
              gap:10, 
              padding:"11px 14px", 
              cursor:"pointer", 
              fontSize:14, 
              fontWeight:600, 
              color: value===o.value ? o.color : "#aaa", 
              borderTop: i>0 ? "1px solid rgba(255,255,255,0.06)" : "none"
            }} onClick={()=>{onChange(o.value); setOpen(false);}}>
              <span style={{fontSize:16, flexShrink:0}}>{o.icon}</span>
              <span style={{flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap"}}>{o.name}</span>
              {value===o.value && <span style={{color:o.color, display:"flex", flexShrink:0}}>{IC.check}</span>}
            </div>
          ))}
        </div>
      </>}
    </div>
  );
}

// Wettrennen-Graph: kumulierte Fortschrittslinien pro Teilnehmer + Soll-Pace-Linie
function ChallengeRaceChart({ c, myUid, userNames, user, unitLabel }) {
  const log = [...(c.progressLog || [])].sort((a, b) => (a.ts || 0) - (b.ts || 0) || String(a.date).localeCompare(String(b.date)));
  if (!log.length) return null;

  const PALETTE = ["#FFD166", "#A78BFA", "#4CC9F0", "#06D6A0", "#EF476F", "#FF9F1C"];
  const start = c.createdAt || new Date(log[0].date + "T00:00").getTime();
  const end = new Date(c.deadline + "T23:59:59").getTime();
  const now = Math.min(Date.now(), end);
  const span = Math.max(1, end - start);
  const target = c.targetValue || 1;

  const parts = c.participants || [];
  let paletteIdx = 0;
  const series = parts.map(pUid => {
    const color = pUid === myUid ? "#FF6B35" : PALETTE[(paletteIdx++) % PALETTE.length];
    let cum = 0;
    const pts = [[start, 0]];
    log.forEach(e => {
      if (e.uid !== pUid) return;
      const t = Math.min(end, Math.max(start, e.ts || new Date(e.date + "T12:00").getTime()));
      cum += e.amount || 0;
      pts.push([t, cum]);
    });
    if (cum > 0 || pUid === myUid) pts.push([now, cum]);
    const name = userNames[pUid] || (pUid === myUid ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.username || "Ich" : "Sportler");
    return { uid: pUid, color, pts, cum, name };
  }).filter(sr => sr.cum > 0 || sr.uid === myUid);
  if (!series.length) return null;

  const yMax = Math.max(target, ...series.map(sr => sr.cum)) * 1.05;
  const W = 300, H = 110, L = 8, R = 294, T = 10, B = 96;
  const X = t => L + ((t - start) / span) * (R - L);
  const Y = v => B - (v / yMax) * (B - T);
  const toPath = pts => pts.map((p, i) => `${i === 0 ? "M" : "L"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ");

  return (
    <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 10, marginTop: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 800, color: "#555", textTransform: "uppercase", marginBottom: 6 }}>📈 Wettrennen</div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
        {/* Ziellinie */}
        <line x1={L} y1={Y(target)} x2={R} y2={Y(target)} stroke="rgba(255,209,102,0.35)" strokeWidth="1" strokeDasharray="2 3"/>
        <text x={R} y={Y(target) - 3} textAnchor="end" fontSize="7" fill="#FFD166" fontWeight="800">Ziel: {c.targetValue} {unitLabel}</text>
        {/* Soll-Pace */}
        <line x1={X(start)} y1={Y(0)} x2={X(end)} y2={Y(target)} stroke="rgba(255,255,255,0.18)" strokeWidth="1" strokeDasharray="4 4"/>
        <text x={X(end) - 2} y={Y(target) + 10} textAnchor="end" fontSize="6.5" fill="#666">Soll-Pace</text>
        {/* Heute-Markierung */}
        {now < end && <line x1={X(now)} y1={T} x2={X(now)} y2={B} stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>}
        {/* Grundlinie */}
        <line x1={L} y1={B} x2={R} y2={B} stroke="rgba(255,255,255,0.1)" strokeWidth="1"/>
        {series.map(sr => (
          <g key={sr.uid}>
            <path className="lineDraw" pathLength="1" d={toPath(sr.pts)} fill="none" stroke={sr.color} strokeWidth={sr.uid === myUid ? 2.2 : 1.6} strokeLinejoin="round" strokeLinecap="round" style={{ filter: `drop-shadow(0 0 3px ${sr.color}70)` }}/>
            <circle cx={X(sr.pts[sr.pts.length - 1][0])} cy={Y(sr.cum)} r="2.6" fill={sr.color}/>
          </g>
        ))}
      </svg>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 4 }}>
        {series.map(sr => (
          <span key={sr.uid} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: sr.uid === myUid ? "#F0EDE8" : "#888", fontWeight: sr.uid === myUid ? 800 : 500 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: sr.color, display: "inline-block" }}/>{sr.name}
          </span>
        ))}
      </div>
    </div>
  );
}

function ChallengesPage({user,setUser,notify,isMobile}){
  const myUid=getUid();
  const [challenges,setChallenges]=useState([]);
  const [tab,setTab]=useState("active");
  const [createOpen,setCreateOpen]=useState(false);
  const [userNames,setUserNames]=useState({});
  const [invitingChallenge,setInvitingChallenge]=useState(null);
  const [friends,setFriends]=useState([]);
  const [friendsLoading,setFriendsLoading]=useState(false);
  const [submitting,setSubmitting]=useState(false);
  const [sendingInvites, setSendingInvites] = useState({});
  const [form,setForm]=useState({
    title:"",
    description:"",
    type:"workouts",
    mode:"coop",
    targetValue:10,
    deadline:"",
    penaltyPoints:100
  });

  // Real-time listener for challenges
  useEffect(()=>{
    if(!myUid)return;
    const chalQuery = window.firebaseDb.collection("challenges").where("participants", "array-contains", myUid);
    const unsub = window.firebaseOnSnapshot(chalQuery, (snap) => {
      if (snap.metadata && snap.metadata.hasPendingWrites) return;
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      setChallenges(list);
      
      setSendingInvites(prev => {
        const next = { ...prev };
        list.forEach(c => {
          (c.invited || []).forEach(uid => {
            if (next[uid]) delete next[uid];
          });
        });
        return next;
      });
    }, (err) => {
      console.warn("Challenges query listener error:", err.message);
    });
    return unsub;
  },[myUid]);

  // Load profiles for participants to display their real names
  useEffect(() => {
    const uids = new Set();
    challenges.forEach(c => {
      (c.participants || []).forEach(uid => {
        if (!userNames[uid]) uids.add(uid);
      });
    });
    if (uids.size > 0) {
      Promise.all([...uids].map(async uid => {
        try {
          const prof = await getUserProfile(uid);
          return { uid, name: prof ? (`${prof.firstName || ""} ${prof.lastName || ""}`.trim() || prof.username || prof.email) : "Sportler" };
        } catch(e) {
          return { uid, name: "Sportler" };
        }
      })).then(res => {
        setUserNames(prev => {
          const next = { ...prev };
          res.forEach(r => { next[r.uid] = r.name; });
          return next;
        });
      });
    }
  }, [challenges]);

  // Check deadline and apply penalties client-side
  useEffect(() => {
    if (!myUid || !challenges.length) return;
    
    const checkFailedChallenges = async () => {
      const today = todayStr();
      for (const c of challenges) {
        const isPastDeadline = c.deadline < today;
        const isParticipant = (c.participants || []).includes(myUid);
        
        // 1. Creator or anyone online can update status to failed in Firestore
        if (c.status === "active" && isPastDeadline) {
          try {
            await window.firebaseDoc(window.firebaseDb, "challenges", c.id).update({ status: "failed" });
          } catch(e) {
            console.warn("Failed challenge status update error:", e.message);
          }
        }

        // 2. Apply penalty locally if failed and not yet applied
        if (c.status === "failed" && isParticipant && (!c.penaltyApplied || c.penaltyApplied[myUid] === false)) {
          try {
            const penalty = parseInt(c.penaltyPoints) || 0;
            if (penalty > 0) {
              setUser(u => {
                const newLog = [...(u.pointsLog || [])];
                if (newLog.some(l => l.type === "challenge_fail" && l.challengeId === c.id)) return u;
                newLog.push({
                  id: Date.now(),
                  date: today,
                  points: -penalty,
                  label: `Challenge fehlgeschlagen: ${c.title}`,
                  type: "challenge_fail",
                  challengeId: c.id,
                  emoji: "❌"
                });
                return { ...u, forgePoints: Math.max(0, (u.forgePoints || 0) - penalty), pointsLog: newLog, updatedAt: Date.now() };
              });
            }
            
            // Set penaltyApplied[myUid] = true in Firestore
            const challengeRef = window.firebaseDoc(window.firebaseDb, "challenges", c.id);
            const freshSnap = await challengeRef.get();
            if (freshSnap.exists) {
              const freshApplied = { ...(freshSnap.data().penaltyApplied || {}), [myUid]: true };
              await challengeRef.update({ penaltyApplied: freshApplied });
            }
            notify(`Challenge „${c.title}“ fehlgeschlagen! -${penalty} FP ❌`, "error");
          } catch(e) {
            console.warn("Applying penalty error:", e.message);
          }
        }
      }
    };

    checkFailedChallenges();
  }, [challenges, myUid]);

  // Load friends for inviting
  const openInvite = (challenge) => {
    setInvitingChallenge(challenge);
    setFriendsLoading(true);
    getFriends(myUid).then(fr => {
      const seen = new Map();
      fr.forEach(f => { if(!seen.has(f.uid)) seen.set(f.uid, f); });
      setFriends([...seen.values()]);
      setFriendsLoading(false);
    }).catch(() => setFriendsLoading(false));
  };

  const inviteFriend = async (friendUid) => {
    const liveChallenge = challenges.find(c => c.id === invitingChallenge?.id) || invitingChallenge;
    if (!liveChallenge) return;
    setSendingInvites(prev => ({ ...prev, [friendUid]: true }));
    try {
      const myProfile = await upsertUserProfile(myUid, user).catch(() => ({ username: user.username, firstName: user.firstName, lastName: user.lastName, email: user.email }));
      const payload = {
        challengeId: liveChallenge.id,
        title: liveChallenge.title,
        targetValue: liveChallenge.targetValue,
        type: liveChallenge.type,
        deadline: liveChallenge.deadline,
        penaltyPoints: liveChallenge.penaltyPoints
      };
      await shareItemWithFriends(myUid, myProfile, [friendUid], "challenge", liveChallenge.title, payload);
      
      const challengeRef = window.firebaseDoc(window.firebaseDb, "challenges", liveChallenge.id);
      const freshSnap = await challengeRef.get();
      if (freshSnap.exists) {
        const freshData = freshSnap.data();
        const invited = [...new Set([...(freshData.invited || []), friendUid])];
        await challengeRef.update({ invited });
      }
      
      notify("Einladung gesendet! 🤝");
    } catch(e) {
      notify(`Einladung fehlgeschlagen: ${e.message}`, "error");
      setSendingInvites(prev => ({ ...prev, [friendUid]: false }));
    }
  };

  const createChallenge = async () => {
    if (!form.title.trim() || !form.deadline) return notify("Bitte fülle alle Pflichtfelder aus.", "error");
    setSubmitting(true);
    try {
      const id = `chal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newChal = {
        id,
        title: form.title.trim(),
        description: form.description.trim(),
        creator: myUid,
        creatorName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.username || user.email || "Sportler",
        type: form.type,
        mode: form.mode || "coop",
        winner: null,
        progressLog: [],
        targetValue: parseFloat(form.targetValue) || 10,
        currentValue: 0,
        deadline: form.deadline,
        participants: [myUid],
        progress: { [myUid]: 0 },
        penaltyApplied: { [myUid]: false },
        penaltyPoints: parseInt(form.penaltyPoints) || 100,
        status: "active",
        createdAt: Date.now()
      };
      await window.firebaseDoc(window.firebaseDb, "challenges", id).set(newChal);
      notify("Challenge erstellt! 🏆");
      setCreateOpen(false);
      setForm({ title:"", description:"", type:"workouts", mode:"coop", targetValue:10, deadline:"", penaltyPoints:100 });
    } catch(e) {
      notify(`Erstellung fehlgeschlagen: ${e.message}`, "error");
    }
    setSubmitting(false);
  };

  const activeChallenges = challenges.filter(c => c.status === "active");
  const pastChallenges = challenges.filter(c => c.status !== "active");
  const list = tab === "active" ? activeChallenges : pastChallenges;
  const wonCount = challenges.filter(c => c.status === "completed").length;
  const lostCount = challenges.filter(c => c.status === "failed").length;
  const winRate = (wonCount + lostCount) > 0 ? Math.round(wonCount / (wonCount + lostCount) * 100) : null;

  return (
    <div style={{...s.page, padding: isMobile ? "10px 10px 80px" : s.page.padding, position: "relative"}}>
      <div style={{...s.pageHead, display: "flex", justifyContent: "space-between", alignItems: "center"}}>
        <div>
          <h1 style={{...s.pageTitle, fontSize: isMobile ? 26 : 32}}><span style={{display:"inline-block", animation:"trophyFloat 3s ease-in-out infinite", marginRight:8}}>🏆</span>Challenges</h1>
          <p style={s.pageSub}>{activeChallenges.length} aktive Challenges mit deinen Freunden</p>
        </div>
        <button style={s.primaryBtn} onClick={() => setCreateOpen(true)}>{IC.plus} Neue Challenge</button>
      </div>

      {/* Stats overview */}
      <div style={{display:"grid", gridTemplateColumns: isMobile ? "repeat(2,1fr)" : "repeat(4,1fr)", gap:12, marginBottom:22}}>
        {[
          {label:"Aktiv", value:activeChallenges.length, color:"#06D6A0", icon:"🔥"},
          {label:"Gewonnen", value:wonCount, color:"#FFD166", icon:"🏅"},
          {label:"Verloren", value:lostCount, color:"#EF476F", icon:"💀"},
          {label:"Erfolgsquote", value:winRate === null ? "–" : `${winRate}%`, color:"#A78BFA", icon:"📈"}
        ].map((st,i)=>(
          <div key={st.label} className="statCard chalCardIn" style={{animationDelay:`${i*0.07}s`, background:`linear-gradient(160deg, ${st.color}14 0%, rgba(255,255,255,0.02) 60%)`, border:`1px solid ${st.color}30`, borderRadius:16, padding:"14px 16px", display:"flex", flexDirection:"column", gap:4}}>
            <div style={{display:"flex", alignItems:"center", justifyContent:"space-between"}}>
              <span style={{fontSize:10, fontWeight:800, color:"#888", textTransform:"uppercase", letterSpacing:"0.5px"}}>{st.label}</span>
              <span style={{fontSize:14}}>{st.icon}</span>
            </div>
            <div style={{fontFamily:"'DM Sans',sans-serif", fontWeight:900, fontSize:24, color:st.color, textShadow:`0 0 18px ${st.color}50`}}>{st.value}</div>
          </div>
        ))}
      </div>

      <div style={{display:"flex", gap:10, marginBottom:20, borderBottom:"1px solid rgba(255,255,255,0.06)", paddingBottom:10}}>
        <button onClick={() => setTab("active")} style={{background:"transparent", border:"none", color:tab==="active"?"#FF6B35":"#666", fontWeight:800, fontSize:14, padding:"6px 12px", cursor:"pointer", borderBottom:tab==="active"?"2px solid #FF6B35":"none", transition:"color 0.2s"}}>Aktiv ({activeChallenges.length})</button>
        <button onClick={() => setTab("history")} style={{background:"transparent", border:"none", color:tab==="history"?"#FF6B35":"#666", fontWeight:800, fontSize:14, padding:"6px 12px", cursor:"pointer", borderBottom:tab==="history"?"2px solid #FF6B35":"none", transition:"color 0.2s"}}>Verlauf ({pastChallenges.length})</button>
      </div>

      {list.length === 0 ? (
        <div className="chalCardIn" style={{textAlign:"center",padding:"50px 20px",border:"2px dashed rgba(255,255,255,0.08)",borderRadius:18,background:"rgba(255,255,255,0.02)"}}>
          <div style={{fontSize:38,marginBottom:10, display:"inline-block", animation:"trophyFloat 3s ease-in-out infinite"}}>🏆</div>
          <div style={{fontSize:15,fontWeight:800,color:"#888",marginBottom:6}}>Keine Challenges gefunden</div>
          <div style={{fontSize:12,color:"#555"}}>Erstelle eine neue Challenge und lade deine Freunde ein!</div>
        </div>
      ) : (
        <div style={{display:"grid", gridTemplateColumns: isMobile ? "minmax(0,1fr)" : "repeat(2, 1fr)", gap: 16}}>
          {list.map((c, cardIdx) => {
            const isRace = c.mode === "race";
            const bestProgress = Math.max(0, ...Object.values(c.progress || {}));
            const progressPercent = Math.min(100, Math.round(((isRace ? bestProgress : c.currentValue) / c.targetValue) * 100)) || 0;
            const winnerName = c.winner ? (userNames[c.winner] || (c.winner === myUid ? "Ich" : "Sportler")) : null;
            const unitLabel = c.type === "km" ? "km" : c.type === "weight" ? "kg" : c.type === "hiit" ? "HIIT-Trainings" : c.type === "sets" ? "Sätze" : c.type === "stretch" ? "Dehn-Trainings" : "Trainings";
            const deadlineFormatted = new Date(c.deadline).toLocaleDateString("de-DE");
            const daysLeft = Math.ceil((new Date(c.deadline + "T23:59:59") - new Date()) / 86400000);
            const isDone = c.status === "completed";
            const isFailed = c.status === "failed";
            const accent = isDone ? "#FFD166" : isFailed ? "#EF476F" : "#FF6B35";
            const RING_R = 34, RING_C = 2 * Math.PI * RING_R;
            const ringOffset = RING_C * (1 - progressPercent / 100);
            const gradId = `chalGrad_${c.id}`;
            const ranked = [...(c.participants || [])].sort((a, b) => ((c.progress || {})[b] || 0) - ((c.progress || {})[a] || 0));
            const topProgress = Math.max(1, ...ranked.map(p => (c.progress || {})[p] || 0));
            const medals = ["🥇", "🥈", "🥉"];
            const urgency = daysLeft <= 2 ? "#EF476F" : daysLeft <= 7 ? "#FFD166" : "#06D6A0";

            return (
              <div key={c.id} className="chalCard chalCardIn" style={{...s.card, animationDelay:`${cardIdx*0.08}s`, background:`linear-gradient(150deg, ${accent}12 0%, rgba(255,255,255,0.02) 45%, rgba(18,18,24,0.5) 100%)`, border:`1px solid ${accent}30`, borderRadius:18, padding: 18, position:"relative", overflow:"hidden", ...(isDone ? {animation:`chalCardIn 0.5s cubic-bezier(0.16,1,0.3,1) ${cardIdx*0.08}s both, winGlow 2.5s ease-in-out infinite`} : {}), ...(isFailed ? {filter:"saturate(0.75)"} : {})}}>
                {/* decorative glow blob */}
                <div style={{position:"absolute", top:-60, right:-60, width:160, height:160, borderRadius:"50%", background:`radial-gradient(circle, ${accent}22 0%, transparent 70%)`, pointerEvents:"none"}}/>

                <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12, marginBottom:10}}>
                  <div style={{flex:1, minWidth:0}}>
                    <div style={{display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", marginBottom:6}}>
                      <h3 style={{...s.cardTitle, margin: 0, fontSize: 16, color:"#F0EDE8"}}>{c.title}</h3>
                      {isRace && (
                        <span style={{fontSize:10, fontWeight:900, padding:"3px 8px", borderRadius:6, background:"rgba(167,139,250,0.12)", color:"#A78BFA", border:"1px solid rgba(167,139,250,0.25)"}}>⚔️ Duell</span>
                      )}
                      <span style={{
                        fontSize: 10, fontWeight: 900, padding: "3px 8px", borderRadius: 6,
                        background: c.status === "active" ? "rgba(6,214,160,0.12)" : isDone ? "rgba(255,209,102,0.12)" : "rgba(239,71,111,0.12)",
                        color: c.status === "active" ? "#06D6A0" : isDone ? "#FFD166" : "#EF476F",
                        border: `1px solid ${c.status === "active" ? "rgba(6,214,160,0.2)" : isDone ? "rgba(255,209,102,0.2)" : "rgba(239,71,111,0.2)"}`
                      }}>
                        {c.status === "active" ? "Aktiv" : isDone ? (isRace && winnerName ? `🥇 ${winnerName}` : "🏅 Erfolgreich") : "Fehlgeschlagen"}
                      </span>
                    </div>
                    <p style={{fontSize: 12, color: "#888", margin: 0, lineHeight: 1.4}}>{c.description || "Keine Beschreibung vorhanden."}</p>
                  </div>

                  {/* Progress ring */}
                  <div style={{position:"relative", width:76, height:76, flexShrink:0}}>
                    <svg width="76" height="76" viewBox="0 0 76 76">
                      <defs>
                        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#A78BFA"/>
                          <stop offset="100%" stopColor={accent}/>
                        </linearGradient>
                      </defs>
                      <circle cx="38" cy="38" r={RING_R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6"/>
                      <circle className="ringIn" cx="38" cy="38" r={RING_R} fill="none" stroke={`url(#${gradId})`} strokeWidth="6" strokeLinecap="round"
                        strokeDasharray={RING_C} strokeDashoffset={ringOffset}
                        transform="rotate(-90 38 38)" style={{filter:`drop-shadow(0 0 6px ${accent}60)`, animationDelay:`${0.2 + cardIdx*0.08}s`}}/>
                    </svg>
                    <div style={{position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center"}}>
                      <span style={{fontFamily:"'DM Sans',sans-serif", fontWeight:900, fontSize:16, color:accent}}>{progressPercent}%</span>
                    </div>
                  </div>
                </div>

                <div style={{display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)", gap:8, marginBottom:14, fontSize:11}}>
                  <div style={{background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.06)", padding:"8px 6px", borderRadius:10, textAlign:"center"}}>
                    <div style={{fontSize:9, color:"#666", textTransform:"uppercase", fontWeight:800, marginBottom:2}}>Frist</div>
                    <strong style={{color:"#F0EDE8", fontSize:11}}>{deadlineFormatted}</strong>
                  </div>
                  <div style={{background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.06)", padding:"8px 6px", borderRadius:10, textAlign:"center"}}>
                    <div style={{fontSize:9, color:"#666", textTransform:"uppercase", fontWeight:800, marginBottom:2}}>Verbleibend</div>
                    {c.status === "active" ? (
                      <strong style={{color:urgency, fontSize:11, ...(daysLeft <= 2 ? {animation:"urgentPulse 1.2s ease-in-out infinite"} : {})}}>
                        {daysLeft <= 0 ? "Heute!" : daysLeft === 1 ? "1 Tag" : `${daysLeft} Tage`} ⏳
                      </strong>
                    ) : (
                      <strong style={{color:"#666", fontSize:11}}>Beendet</strong>
                    )}
                  </div>
                  <div style={{background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.06)", padding:"8px 6px", borderRadius:10, textAlign:"center"}}>
                    <div style={{fontSize:9, color:"#666", textTransform:"uppercase", fontWeight:800, marginBottom:2}}>Strafe</div>
                    <strong style={{color:"#EF476F", fontSize:11}}>-{c.penaltyPoints} FP</strong>
                  </div>
                </div>

                {/* Progress bar */}
                <div style={{marginBottom:14}}>
                  <div style={{display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:5, fontSize:12}}>
                    <span style={{color:"#888"}}>{isRace ? "Führender" : "Gemeinsamer Fortschritt"}</span>
                    <strong style={{color:"#FFD166"}}>{isRace ? bestProgress : c.currentValue} / {c.targetValue} {unitLabel}</strong>
                  </div>
                  <div style={{width:"100%", height:10, background:"rgba(255,255,255,0.05)", borderRadius:5, overflow:"hidden", position:"relative"}}>
                    <div className="chalBarIn" style={{width:`${progressPercent}%`, height:"100%", background:`linear-gradient(90deg, #A78BFA 0%, ${accent} 100%)`, borderRadius:5, position:"relative", overflow:"hidden", animationDelay:`${0.25 + cardIdx*0.08}s`, boxShadow:`0 0 10px ${accent}50`}}>
                      {c.status === "active" && progressPercent > 5 && (
                        <div style={{position:"absolute", top:0, left:0, height:"100%", width:"35%", background:"linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.35) 50%, transparent 100%)", animation:"chalShimmer 2.4s ease-in-out infinite"}}/>
                      )}
                    </div>
                  </div>
                </div>

                {/* Race chart (nur wenn Fortschritts-Log vorhanden) */}
                <ChallengeRaceChart c={c} myUid={myUid} userNames={userNames} user={user} unitLabel={unitLabel}/>

                {/* Participant leaderboard */}
                <div style={{borderTop:"1px solid rgba(255,255,255,0.06)", paddingTop:10, marginTop:10}}>
                  <div style={{fontSize:11, fontWeight:800, color:"#555", textTransform:"uppercase", marginBottom:8}}>{isRace ? "⚔️ Duell-Stand" : "Rangliste"} ({ranked.length})</div>
                  <div style={{display:"flex", flexDirection:"column", gap:8}}>
                    {ranked.map((pUid, rank) => {
                      const pProgress = (c.progress || {})[pUid] || 0;
                      const pPercent = Math.round((pProgress / c.targetValue) * 100) || 0;
                      const relWidth = Math.min(100, Math.round((pProgress / (isRace ? c.targetValue : topProgress)) * 100)) || 0;
                      const isMe = pUid === myUid;
                      const name = userNames[pUid] || (isMe ? `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.username || "Ich" : "Sportler");
                      const barColor = isMe ? "#FF6B35" : rank === 0 ? "#FFD166" : "#A78BFA";
                      return (
                        <div key={pUid}>
                          <div style={{display:"flex", justifyContent:"space-between", fontSize:12, alignItems:"center", marginBottom:3}}>
                            <span style={{color: isMe ? "#FF6B35" : "#aaa", fontWeight: isMe ? 800 : 500, display:"flex", alignItems:"center", gap:5}}>
                              <span style={{fontSize:12, width:16, display:"inline-block"}}>{medals[rank] || `${rank+1}.`}</span>
                              {name} {isMe && <span style={{fontSize:10, color:"#FF6B35", background:"rgba(255,107,53,0.12)", border:"1px solid rgba(255,107,53,0.25)", padding:"1px 6px", borderRadius:5}}>Ich</span>}
                            </span>
                            <span style={{color:"#ccc", fontWeight:700, fontSize:11}}>{pProgress} {unitLabel} · {pPercent}%</span>
                          </div>
                          <div style={{width:"100%", height:5, background:"rgba(255,255,255,0.04)", borderRadius:3, overflow:"hidden"}}>
                            <div className="chalBarIn" style={{width:`${relWidth}%`, height:"100%", background:barColor, borderRadius:3, opacity:0.85, animationDelay:`${0.35 + rank*0.1 + cardIdx*0.08}s`, boxShadow:`0 0 6px ${barColor}60`}}/>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {c.status === "active" && (
                  <button style={{...s.secBtn, width:"100%", marginTop:14, padding:"8px 0", fontSize:12, justifyContent:"center", display:"flex", alignItems:"center", gap:6}} onClick={() => openInvite(c)}>
                    {IC.plus} Freunde einladen
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Creation Modal */}
      {createOpen && (
        <Overlay onClick={e => e.target === e.currentTarget && setCreateOpen(false)}>
          <div style={{...s.modal, maxWidth: 450, maxHeight:"90vh", overflowY:"auto"}}>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14}}>
              <h3 style={{...s.modalTitle, margin:0}}>🏆 Neue Challenge</h3>
              <button style={{background:"transparent", border:"none", color:"#666", cursor:"pointer"}} onClick={() => setCreateOpen(false)}>{IC.x}</button>
            </div>
            
            <div style={{display:"flex", flexDirection:"column", gap:14, marginBottom:20}}>
              <div>
                <label style={s.lbl}>Name der Challenge *</label>
                <input style={s.inp} placeholder="Z.B. 100km Laufen im Juli" value={form.title} onChange={e => setForm({...form, title:e.target.value})}/>
              </div>

              <div>
                <label style={s.lbl}>Beschreibung</label>
                <textarea style={{...s.inp, height:60, resize:"none", fontFamily:"inherit"}} placeholder="Z.B. Wir laufen diesen Monat gemeinsam 100km für die Ausdauer!" value={form.description} onChange={e => setForm({...form, description:e.target.value})}/>
              </div>

              <div>
                <label style={s.lbl}>Modus</label>
                <div style={{display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)", gap:8}}>
                  {[
                    {key:"coop", icon:"🤝", label:"Gemeinsam", desc:"Alle zahlen aufs gleiche Ziel ein"},
                    {key:"race", icon:"⚔️", label:"Duell", desc:"Wer zuerst das Ziel erreicht, gewinnt"}
                  ].map(m => (
                    <button key={m.key} onClick={() => setForm({...form, mode:m.key})} style={{
                      textAlign:"left", cursor:"pointer", borderRadius:12, padding:"10px 12px",
                      background: form.mode === m.key ? "rgba(255,107,53,0.12)" : "rgba(255,255,255,0.03)",
                      border: `1px solid ${form.mode === m.key ? "#FF6B35" : "rgba(255,255,255,0.08)"}`,
                      transition:"border-color 0.2s, background 0.2s"
                    }}>
                      <div style={{fontSize:13, fontWeight:800, color: form.mode === m.key ? "#FF6B35" : "#aaa", display:"flex", alignItems:"center", gap:6}}>{m.icon} {m.label}</div>
                      <div style={{fontSize:10, color:"#666", marginTop:3, lineHeight:1.3}}>{m.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)", gap:10}}>
                <div>
                  <label style={s.lbl}>Ziel-Typ</label>
                  <ChallengeTypeSelect value={form.type} onChange={val => setForm({...form, type:val})}/>
                </div>
                <div>
                  <label style={s.lbl}>Zielwert <span style={{color:"#666", fontWeight:400}}>
                    ({form.type==="km" ? "km" : form.type==="weight" ? "kg" : form.type==="sets" ? "Sätze" : form.type==="hiit" ? "HIIT-Einheiten" : form.type==="stretch" ? "Dehn-Einheiten" : "Trainings"})
                  </span></label>
                  <input 
                    type="number" 
                    style={s.inp} 
                    value={form.targetValue} 
                    placeholder={form.type==="km" ? "z.B. 100" : form.type==="weight" ? "z.B. 5000" : form.type==="sets" ? "z.B. 200" : form.type==="hiit" ? "z.B. 10" : form.type==="stretch" ? "z.B. 8" : "z.B. 20"}
                    onChange={e => setForm({...form, targetValue:e.target.value})}
                  />
                </div>
              </div>

              <div style={{display:"grid", gridTemplateColumns:"minmax(0,1fr) minmax(0,1fr)", gap:10}}>
                <div>
                  <label style={s.lbl}>Frist (Zieldatum) *</label>
                  <input type="date" style={s.inp} value={form.deadline} onChange={e => setForm({...form, deadline:e.target.value})}/>
                </div>
                <div>
                  <label style={s.lbl}>F.P. Strafe bei Fehlschlag</label>
                  <input type="number" style={s.inp} value={form.penaltyPoints} onChange={e => setForm({...form, penaltyPoints:e.target.value})}/>
                </div>
              </div>
            </div>

            <div style={{display:"flex", gap:10}}>
              <button style={{...s.secBtn, flex:1}} onClick={() => setCreateOpen(false)}>Abbrechen</button>
              <button style={{...s.primaryBtn, flex:1, justifyContent:"center"}} disabled={submitting} onClick={createChallenge}>{submitting ? "Erstellt..." : "Erstellen"}</button>
            </div>
          </div>
        </Overlay>
      )}

      {invitingChallenge && (() => {
        const liveChallenge = challenges.find(c => c.id === invitingChallenge.id) || invitingChallenge;
        return (
          <Overlay onClick={e => e.target === e.currentTarget && setInvitingChallenge(null)}>
            <div style={{...s.modal, maxWidth: 400, maxHeight:"80vh", overflowY:"auto"}}>
              <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14}}>
                <h3 style={{...s.modalTitle, margin:0}}>👥 Freunde einladen</h3>
                <button style={{background:"transparent", border:"none", color:"#666", cursor:"pointer"}} onClick={() => setInvitingChallenge(null)}>{IC.x}</button>
              </div>
              
              <p style={{fontSize:13, color:"#888", marginBottom:16}}>Lade Freunde zur Challenge „<span style={{color:"#F0EDE8", fontWeight:700}}>{liveChallenge.title}</span>“ ein:</p>
              
              {friendsLoading ? <div style={{color:"#666", fontSize:13, textAlign:"center", padding:"24px 0"}}>Lade Freunde...</div> :
                friends.length === 0 ? <div style={{color:"#666", fontSize:13, textAlign:"center", padding:"24px 0", fontStyle:"italic"}}>Du hast noch keine Freunde hinzugefügt.</div> :
                <div style={{display:"flex", flexDirection:"column", gap:8, marginBottom:16}}>
                  {friends.map(f => {
                     const alreadyIn = (liveChallenge.participants || []).includes(f.uid);
                     const isInvited = (liveChallenge.invited || []).includes(f.uid) || sendingInvites[f.uid];
                     return (
                       <div key={f.uid} style={{display:"flex", alignItems:"center", gap:10, background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.08)", borderRadius:10, padding:"10px 14px"}}>
                         <div style={{flex:1, minWidth:0}}>
                           <div style={{fontWeight:700, fontSize:13}}>{f.displayName || f.username || f.email || "Freund"}</div>
                           {f.username && f.email && <div style={{fontSize:11, color:"#888"}}>{f.email}</div>}
                         </div>
                         {alreadyIn ? (
                           <span style={{fontSize:12, fontWeight:700, color:"#06D6A0", background:"rgba(6,214,160,0.1)", border:"1px solid rgba(6,214,160,0.2)", padding:"6px 12px", borderRadius:10}}>Beigetreten</span>
                         ) : isInvited ? (
                           <span style={{fontSize:12, fontWeight:700, color:"#FFD166", background:"rgba(255,209,102,0.1)", border:"1px solid rgba(255,209,102,0.2)", padding:"6px 12px", borderRadius:10}}>
                             {sendingInvites[f.uid] ? "Eingeladen..." : "Eingeladen"}
                           </span>
                         ) : (
                           <button 
                             style={{...s.secBtn, padding:"6px 12px", fontSize:12, borderColor: "#FF6B35", color: "#FF6B35"}} 
                             disabled={sendingInvites[f.uid]}
                             onClick={() => inviteFriend(f.uid)}
                           >
                             Einladen
                           </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              }
              <button style={{...s.secBtn, width:"100%"}} onClick={() => setInvitingChallenge(null)}>Fertig</button>
            </div>
          </Overlay>
        );
      })()}
    </div>
  );
}
