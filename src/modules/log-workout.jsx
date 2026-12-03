// ─── Training loggen (LogWorkout) + Effekte: CountUp, RestRing, PRFlash, FinishCelebration ───
// Aus index.html ausgelagert (gemeinsamer Scope, siehe CLAUDE.md).

// Zahl zählt weich hoch (easeOutCubic)
function CountUp({ to, dur = 1200, delay = 0, dec = 0 }) {
  const [v, setV] = useState(0);
  const cur = useRef(0);
  useEffect(() => {
    let raf, start; const from = cur.current, target = +to || 0;
    const t0 = setTimeout(() => {
      const step = (ts) => { if (!start) start = ts; const p = Math.min(1, (ts - start) / dur); const x = from + (target - from) * (1 - Math.pow(1 - p, 3)); cur.current = x; setV(x); if (p < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => { clearTimeout(t0); cancelAnimationFrame(raf); };
  }, [to]);
  return <>{v.toLocaleString("de-DE", { minimumFractionDigits: dec, maximumFractionDigits: dec })}</>;
}
// Schwebender Pausen-Ring nach jedem Satz
function RestRing({ rest, onAdd, onDone }) {
  const [now, setNow] = useState(Date.now());
  const beeped = useRef({});
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, []);
  const msLeft = Math.max(0, rest.end - now), left = Math.ceil(msLeft / 1000);
  useEffect(() => {
    if (left <= 3 && left > 0 && !beeped.current[left]) { beeped.current[left] = 1; try { playBeep(660, 0.08, 0.15); } catch (e) {} }
    if (left === 0) { try { playBeep(990, 0.35, 0.3); } catch (e) {} ffVibrate([200, 100, 200]); const t = setTimeout(onDone, 700); return () => clearTimeout(t); }
  }, [left]);
  useEffect(() => { beeped.current = {}; }, [rest.end]);
  const R = 30, C = 2 * Math.PI * R, prog = Math.min(1, msLeft / (rest.total * 1000));
  const urgent = left <= 3;
  const col = left === 0 ? "#06D6A0" : urgent ? "#EF476F" : "#FF6B35";
  return (<ToBody>
    <div style={{ position: "fixed", left: 0, right: 0, margin: "0 auto", width: "fit-content", bottom: "calc(92px + env(safe-area-inset-bottom))", zIndex: 9000, display: "flex", alignItems: "center", gap: 12, padding: "8px 10px 8px 8px", borderRadius: 44, background: "rgba(16,16,22,0.9)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", border: `1px solid ${col}55`, boxShadow: `0 12px 40px rgba(0,0,0,0.55), 0 0 30px ${col}25`, animation: "ffFlyIn 0.5s cubic-bezier(0.16,1,0.3,1) both", transition: "border-color 0.3s, box-shadow 0.3s" }}>
      <div style={{ position: "relative", width: 70, height: 70, animation: urgent && left > 0 ? "restPulse 0.5s ease-in-out infinite" : "none" }}>
        <svg width="70" height="70" viewBox="0 0 70 70">
          <circle cx="35" cy="35" r={R} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <circle cx="35" cy="35" r={R} fill="none" stroke={col} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${prog * C} ${C}`} transform="rotate(-90 35 35)" style={{ transition: "stroke-dasharray 0.2s linear, stroke 0.3s", filter: `drop-shadow(0 0 6px ${col}90)` }} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: left >= 60 ? 15 : 20, fontWeight: 900, color: "#fff", fontVariantNumeric: "tabular-nums" }}>{left === 0 ? "Los!" : left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : left}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontSize: 10, fontWeight: 900, color: "#888", textTransform: "uppercase", letterSpacing: 1 }}>{left === 0 ? "Nächster Satz" : "Pause"}</div>
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={onAdd} style={{ border: "1px solid rgba(255,255,255,0.12)", background: "rgba(255,255,255,0.06)", color: "#ddd", borderRadius: 14, padding: "6px 10px", fontSize: 12, fontWeight: 800, cursor: "pointer" }}>+15 s</button>
          <button onClick={onDone} style={{ border: "none", background: "linear-gradient(135deg,#FF6B35,#FF8C60)", color: "#fff", borderRadius: 14, padding: "6px 12px", fontSize: 12, fontWeight: 800, cursor: "pointer" }}>Weiter ›</button>
        </div>
      </div>
    </div>
  </ToBody>);
}
// Neuer Rekord während des Trainings
function PRFlash({ fx, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 3200); return () => clearTimeout(t); }, [fx.t]);
  return (<ToBody>
    <div onClick={onDone} style={{ position: "fixed", inset: 0, zIndex: 9400, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "radial-gradient(circle at 50% 45%, rgba(255,209,102,0.22), rgba(0,0,0,0.8) 65%)", animation: "fadeIn 0.25s both" }}>
      <div style={{ textAlign: "center", animation: "finishIn 0.6s cubic-bezier(0.16,1,0.3,1) both" }}>
        <div style={{ fontSize: 88, lineHeight: 1, animation: "trophyIn 0.9s cubic-bezier(0.34,1.56,0.64,1) both", filter: "drop-shadow(0 0 26px rgba(255,209,102,0.7))" }}>🏆</div>
        <div style={{ fontSize: 13, fontWeight: 900, letterSpacing: 4, color: "#FFD166", textTransform: "uppercase", marginTop: 12 }}>Neuer Rekord!</div>
        <div style={{ fontSize: 22, fontWeight: 900, color: "#fff", marginTop: 6 }}>{fx.name}</div>
        <div style={{ fontSize: 48, fontWeight: 900, color: "#FFD166", animation: "prGlow 1.2s ease-in-out infinite", marginTop: 2 }}>
          {fx.diff > 0 ? <>+<CountUp to={fx.diff} dec={fx.diff % 1 ? 1 : 0} dur={900} delay={350} /> kg</> : <>+{fx.r - fx.oldR} Wdh.</>}
        </div>
        <div style={{ fontSize: 13, color: "#bbb", marginTop: 4 }}>{fx.w} kg × {fx.r} · vorher {fx.oldW} kg × {fx.oldR}</div>
      </div>
    </div>
  </ToBody>);
}
// Abschluss-Bildschirm nach dem Speichern
function FinishCelebration({ fx, onClose }) {
  useEffect(() => {
    ffConfetti({ big: true, gold: fx.prNames.length > 0 }); ffVibrate([80, 60, 80, 60, 160]);
    const t = setTimeout(() => ffConfetti({ gold: fx.prNames.length > 0 }), 1100);
    return () => clearTimeout(t);
  }, []);
  const tiles = [
    ["⏱️", "Minuten", fx.duration, 0],
    fx.volume > 0 ? ["🏋️", "kg bewegt", fx.volume, 0] : ["📍", "km", fx.km, 1],
    ["✅", fx.hiit ? "Übungen" : "Sätze", fx.sets, 0],
    ["🪙", "Forge Points", fx.points, 0],
  ];
  return (<ToBody>
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 9500, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, background: "radial-gradient(circle at 50% 28%, rgba(255,107,53,0.28), rgba(5,5,7,0.95) 62%)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", animation: "fadeIn 0.3s both", overflow: "hidden" }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "100%", maxWidth: 420, textAlign: "center", position: "relative", animation: "finishIn 0.7s cubic-bezier(0.16,1,0.3,1) both" }}>
        <div style={{ position: "absolute", left: "50%", top: 48, width: 460, height: 460, pointerEvents: "none", background: "repeating-conic-gradient(from 0deg, rgba(255,209,102,0.10) 0deg 8deg, transparent 8deg 22deg)", borderRadius: "50%", WebkitMaskImage: "radial-gradient(circle, #000 20%, transparent 68%)", maskImage: "radial-gradient(circle, #000 20%, transparent 68%)", animation: "raysSpin 24s linear infinite", transform: "translate(-50%,-50%)" }} />
        <div style={{ position: "relative", fontSize: 80, lineHeight: 1, animation: "trophyIn 1s cubic-bezier(0.34,1.56,0.64,1) 0.1s both", filter: "drop-shadow(0 0 24px rgba(255,140,96,0.6))" }}>{fx.prNames.length ? "🏆" : "💪"}</div>
        <h2 className="heroFly" style={{ animationDelay: "0.3s", position: "relative", fontSize: 30, fontWeight: 900, margin: "16px 0 4px", letterSpacing: "-0.5px", background: "linear-gradient(135deg,#fff,#FFD166 60%,#FF8C60)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>Training geschafft!</h2>
        <div className="heroFly" style={{ animationDelay: "0.4s", fontSize: 14, color: "#aaa", marginBottom: 20 }}>{fx.name}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          {tiles.map(([ic, l, v, dec], k) => (
            <div key={l} className="ffCardIn" style={{ animationDelay: (0.5 + k * 0.1) + "s", padding: "14px 10px", borderRadius: 16, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)" }}>
              <div style={{ fontSize: 18 }}>{ic}</div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#FF8C60", fontVariantNumeric: "tabular-nums" }}><CountUp to={v} dec={dec} delay={600 + k * 120} /></div>
              <div style={{ fontSize: 10, fontWeight: 800, color: "#777", textTransform: "uppercase", letterSpacing: 0.5 }}>{l}</div>
            </div>
          ))}
        </div>
        {fx.prNames.length > 0 && <div className="ffCardIn" style={{ animationDelay: "1s", marginTop: 12, padding: "12px 14px", borderRadius: 16, background: "linear-gradient(135deg,rgba(255,209,102,0.14),rgba(255,107,53,0.06))", border: "1px solid rgba(255,209,102,0.35)", textAlign: "left" }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: "#FFD166", textTransform: "uppercase", letterSpacing: 1, marginBottom: 6, animation: "prGlow 1.6s ease-in-out infinite" }}>🏆 {fx.prNames.length === 1 ? "Neuer Rekord" : `${fx.prNames.length} neue Rekorde`}</div>
          {fx.prNames.map(n => <div key={n} style={{ fontSize: 13, color: "#eee", padding: "2px 0" }}>• {n}</div>)}
        </div>}
        <button className="heroFly" onClick={onClose} style={{ ...s.primaryBtn, animationDelay: "1.1s", width: "100%", justifyContent: "center", marginTop: 18, padding: "14px", fontSize: 15 }}>Weiter</button>
      </div>
    </div>
  </ToBody>);
}

const formatPace = (kmh) => {
  if (!kmh || isNaN(kmh) || kmh <= 0.1) return "-:--";
  const minsPerKm = 60 / kmh;
  const m = Math.floor(minsPerKm);
  const s = Math.floor((minsPerKm - m) * 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const calcDist = (lat1, lon1, lat2, lon2) => {
  const p = 0.017453292519943295; const c = Math.cos;
  const a = 0.5 - c((lat2 - lat1) * p)/2 + c(lat1 * p) * c(lat2 * p) * (1 - c((lon2 - lon1) * p))/2;
  return 12742 * Math.asin(Math.sqrt(a));
};

function LogWorkout({user,setUser,data,setData,notify,prs,onSavePR,library,activeWorkout,setActiveWorkout,presetPlanId,isMobile,stretchFilter,setStretchFilter,updateChallengesProgress}){

  const resolvePhoto = ex => {
    if (!ex) return null;
    const p = ex.photo;
    if (p) {
      if (p.startsWith("data:") || p.startsWith("http")) return p;
      if (p.startsWith("ex_")) return data.exercisePhotos?.[p] || null;
    }
    return library.find(l => l.id === ex.libId || l.name === ex.name)?.thumbnail || null;
  };

  const [step,setStep]=useState(activeWorkout?.step || 1);
  const [planId,setPlanId]=useState(activeWorkout?.planId || presetPlanId || data.plans[0]?.id || null);
  const [date,setDate]=useState(activeWorkout?.date || todayStr());
  const [exercises,setExercises]=useState(activeWorkout?.exercises || []);
  const [curEx,setCurEx]=useState(activeWorkout?.curEx || 0);
  const [curRound,setCurRound]=useState(activeWorkout?.curRound || 1);
  const [totalRounds,setTotalRounds]=useState(activeWorkout?.totalRounds || "");
  const [totalSets,setTotalSets]=useState(activeWorkout?.totalSets || "");
  const [repeatRounds,setRepeatRounds]=useState(activeWorkout?.repeatRounds || false);
  const [timer,setTimer]=useState(activeWorkout?.timer || 0);
  const [running,setRunning]=useState(activeWorkout?.running || false);
  const [sets,setSets]=useState(activeWorkout?.sets || {});
  const [showInfo,setShowInfo]=useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [startTime,setStartTime]=useState(activeWorkout?.startTime || null);
  const [endTime,setEndTime]=useState(activeWorkout?.endTime || null);
  const [hiitConfig, setHiitConfig] = useState(null);
  const [exTimer, setExTimer] = useState(0);
  const [exTimerActive, setExTimerActive] = useState(false);
  const [lastCurEx, setLastCurEx] = useState(-1);
  const [hiitMode, setHiitMode] = useState(activeWorkout?.hiitMode || false);
  const [hiitDurations, setHiitDurations] = useState(activeWorkout?.hiitDurations || {});
  const [showHiitConfig, setShowHiitConfig] = useState(false);
  const [selectedHiitVal, setSelectedHiitVal] = useState(null);
  const [hiitStatus, setHiitStatus] = useState(activeWorkout?.hiitStatus || {}); // Tracks actual seconds done per ex
  const [voiceVolume, setVoiceVolume] = useState(() => ls("voice_volume", 0.8));
  const [gpsData, setGpsData] = useState(activeWorkout?.gpsData || {});
  const mapRef = useRef(null);
  const mapInst = useRef(null);
  const polyRef = useRef(null);
  const watchId = useRef(null);
  const timerRef = useRef(timer);

  const workerRef = useRef(null);
  const wakeLockRef = useRef(null);
  const lastTickTimeRef = useRef(Date.now());


  useEffect(() => {
    localStorage.setItem("ff_voice_volume", JSON.stringify(voiceVolume));
  }, [voiceVolume]);

  const requestWakeLock = async () => {
    if ('wakeLock' in navigator) {
      try {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        if (window.dbg) dbg('💡 Wake Lock aktiv', '#0f0');
      } catch (err) {
        if (window.dbg) dbg('❌ Wake Lock Fehler: ' + err.message, '#f55');
      }
    }
  };

  const releaseWakeLock = async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
        if (window.dbg) dbg('💤 Wake Lock deaktiviert', '#888');
      } catch (err) {
        console.warn('Wake lock release error:', err);
      }
    }
  };

  const noSleepVideoRef = useRef(null);

  useEffect(() => {
    // Video-Trick nur, wenn es kein Wake-Lock gibt – ein laufendes Video stoppt auf iOS sonst Spotify
    if (running) {
      if (!noSleepVideoRef.current) {
        const video = document.createElement('video');
        video.setAttribute('playsinline', '');
        video.setAttribute('loop', '');
        video.setAttribute('muted', ''); video.muted = true; video.defaultMuted = true;
        video.style.display = 'none';
        video.src = 'data:video/mp4;base64,AAAAHGZ0eXBpc29tAAAAAGlzb21tcDQxAAAAFmZyZWUAAAAGbWRhdAAAANhmoW8HAAADiW1vb3YAAABsbXZoZAAAAAB8JbcafCW3GgAAB9EAAAfRAQABAAAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAOV0cmFrAAAAXHRraGQAAAADfCW3GnwltxoAAAABAAAAAAAAB9EAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAFAAAAAAAQAAAAAAAHBlZHRzAAAAHGVsc3QAAAAAAAAAAQAAABAAAAAAAwAAAAAAAIBtZGlhAAAAIG1kaGQAAAAAfCW3GnwltxoAAAH0AAAQAAAAAQAAAAAAHWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAAOWG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAKRzdGJsAAAAvHN0c2QAAAAAAAAAAQAAAKxwbXA0AAAAAAAAAAEAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAFAAUAEgAAABIAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEEAAAAMZXNkcwAAAAADgICAIwAAAAsWAQgAAQAAAAAAAAAAAAAAAACAgIgAAAHBCAAAeOIAAAIAAAANbXAxYgAAAAAAAACFCAAAeOIAAAYAAQADAAwAAAAuc3R0cwAAAAAAAAABAAAAAQAAAAMAAAAcc3RzYwAAAAAAAAABAAAAAQAAAAEAAAABAAAAFHN0c3oAAAAAAAAADQAAAAEAAAAUc3RjbwAAAAAAAAABAAAALAAAAGR1ZHRhAAAAWG1ldGEAAAAAAAAAIWhkbHIAAAAAAAAAAG1kaXJhcHBsAAAAAAAAAAAAAAAAK2lsc3QAAAAjqXRvbwAAABtkYXRhAAAAAQAAAABMYXZmNTUuMzMuMTAw';
        document.body.appendChild(video);
        noSleepVideoRef.current = video;
      }
      if (!('wakeLock' in navigator)) noSleepVideoRef.current.play().catch(e => console.warn("NoSleep play blocked:", e));
      requestWakeLock();
    } else {
      if (noSleepVideoRef.current) {
        noSleepVideoRef.current.pause();
      }
      releaseWakeLock();
    }
    return () => { 
      releaseWakeLock(); 
      if (noSleepVideoRef.current) noSleepVideoRef.current.pause();
    };
  }, [running]);

  useEffect(() => {
    workerRef.current = new Worker(timerWorkerUrl);
    workerRef.current.onmessage = (e) => {
      if (e.data === 'tick') {
        window.dispatchEvent(new CustomEvent('worker-tick'));
      }
    };
    return () => {
      workerRef.current.terminate();
    };
  }, []);

  useEffect(() => {
    if (running) {
      lastTickTimeRef.current = Date.now();
      workerRef.current.postMessage('start');
    } else {
      workerRef.current.postMessage('stop');
    }
  }, [running]);

  useEffect(() => { timerRef.current = timer; }, [timer]);

  useEffect(() => {
    if (step === 2 && running && exercises[curEx]?.trackGPS) {
      if ('geolocation' in navigator) {
        if (!gpsData[curEx]) setGpsData(p => ({...p, [curEx]: { path: [], dist: 0, lastPos: null, maxSpeed: 0 }}));
        watchId.current = navigator.geolocation.watchPosition((pos) => {
          // 1. Filter out poor accuracy readings (e.g. > 30 meters)
          const accuracy = pos.coords.accuracy;
          if (accuracy && accuracy > 30) {
            if (window.dbg) dbg('⚠️ GPS ungenau (Acc: ' + accuracy + 'm) - ignoriert', '#ff9');
            return;
          }

          const lat = pos.coords.latitude; 
          const lng = pos.coords.longitude;
          const t = pos.timestamp || Date.now();
          const alt = pos.coords.altitude || 0;
          
          // Use device-reported speed if available and valid (0 is valid!)
          let currentSpeed = (pos.coords.speed !== null && pos.coords.speed !== undefined && pos.coords.speed >= 0) 
            ? (pos.coords.speed * 3.6) 
            : null;

          setGpsData(prev => {
            const current = prev[curEx] || { path: [], dist: 0, lastPos: null, maxSpeed: 0 };
            let newDist = current.dist;
            let speed = currentSpeed;

            if (current.lastPos) {
              const stepDist = calcDist(current.lastPos.lat, current.lastPos.lng, lat, lng);
              const dtMs = t - current.lastPos.t;
              
              // Only process updates at least 1 second apart to avoid tiny dt speed spikes
              if (dtMs < 1000) return prev;

              // Calculate speed if not reported by device
              if (speed === null) {
                const dtHours = dtMs / 3600000;
                speed = dtHours > 0 ? (stepDist / dtHours) : 0;
              }

              // Discard unrealistic speed spikes (glitches)
              if (speed > 80) {
                if (window.dbg) dbg('⚠️ GPS Geschwindigkeits-Peak ignoriert: ' + speed.toFixed(1) + ' km/h', '#f99');
                return prev;
              }

              // Filter out GPS drift / standing jitter: only add distance if moved > 5 meters
              if (stepDist >= 0.005) {
                newDist += stepDist;
              } else {
                if (currentSpeed === null) speed = 0; // Assume stationary if no device speed
                // DO NOT add stepDist to newDist and DO NOT update distance baseline (lastPos)
              }
            } else {
              if (speed === null) speed = 0;
            }

            const maxSpeed = Math.max(current.maxSpeed || 0, speed);
            const newPoint = { lat, lng, t, speed, alt };
            
            // Only update distance baseline (lastPos) if we actually moved or if it's the first point
            const nextLastPos = (!current.lastPos || (calcDist(current.lastPos.lat, current.lastPos.lng, lat, lng) >= 0.005)) 
              ? newPoint 
              : current.lastPos;

            const newPath = [...current.path, newPoint];

            if (mapInst.current) {
              mapInst.current.setView([lat, lng], 16);
              
              if (!polyRef.current) {
                polyRef.current = window.L.featureGroup().addTo(mapInst.current);
              }
              
              if (current.lastPos) {
                let color = '#06D6A0';
                if (speed < 4) color = '#EF476F';
                else if (speed < 8) color = '#FFD166';
                else if (speed < 15) color = '#06D6A0';
                else color = '#A78BFA';
                
                window.L.polyline([[current.lastPos.lat, current.lastPos.lng], [lat, lng]], {color, weight: 5, opacity: 0.9}).addTo(polyRef.current);
              }
              
              if (!mapInst.current.posMarker) {
                 mapInst.current.posMarker = window.L.circleMarker([lat, lng], { radius: 7, color: '#fff', weight: 2, fillColor: '#05b586', fillOpacity: 1 }).addTo(mapInst.current);
              } else {
                 mapInst.current.posMarker.setLatLng([lat, lng]);
              }
            }
            
            setSets(old => {
              const ns = JSON.parse(JSON.stringify(old));
              if (ns[curEx] && ns[curEx][0]) {
                ns[curEx][0].km = newDist.toFixed(2);
                const tz = timerRef.current || 1;
                ns[curEx][0].tempo = ((newDist / tz) * 3600).toFixed(1);
                ns[curEx][0].kcal = Math.round(newDist * 70);
                ns[curEx][0].routePath = newPath;
                ns[curEx][0].currentSpeed = speed.toFixed(1);
                ns[curEx][0].maxSpeed = maxSpeed.toFixed(1);
              }
              return ns;
            });

            return {...prev, [curEx]: {...current, path: newPath, dist: newDist, lastPos: nextLastPos, maxSpeed}};
          });
        }, (err) => console.log('GPS err:', err), { enableHighAccuracy: true });
      }
    } else {
      if (watchId.current) { 
        navigator.geolocation.clearWatch(watchId.current); 
        watchId.current = null; 
      }
      // Reset lastPos on pause to prevent distance/speed jumps upon resume
      setGpsData(prev => {
        const current = prev[curEx];
        if (current) {
          return {
            ...prev,
            [curEx]: { ...current, lastPos: null }
          };
        }
        return prev;
      });
    }
    return () => { if (watchId.current) { navigator.geolocation.clearWatch(watchId.current); watchId.current = null; } };
  }, [step, running, curEx]);

  useEffect(() => {
    if (step === 2 && exercises[curEx]?.trackGPS && mapRef.current) {
      if (!mapInst.current) {
        mapInst.current = window.L.map(mapRef.current).setView([51.1657, 10.4515], 14);
        window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { className: 'ff-dark-tiles', maxZoom: 19,
          attribution: '&copy; OSM'
        }).addTo(mapInst.current);
        const p = gpsData[curEx]?.path || [];
        polyRef.current = window.L.featureGroup().addTo(mapInst.current);
        if (p.length > 0) {
          for (let i = 1; i < p.length; i++) {
            const p1 = p[i-1];
            const p2 = p[i];
            const segmentSpeed = p2.speed || 0;
            let color = '#06D6A0';
            if (segmentSpeed < 4) color = '#EF476F';
            else if (segmentSpeed < 8) color = '#FFD166';
            else if (segmentSpeed < 15) color = '#06D6A0';
            else color = '#A78BFA';
            window.L.polyline([[p1.lat, p1.lng], [p2.lat, p2.lng]], {color, weight: 5, opacity: 0.9}).addTo(polyRef.current);
          }
          const bounds = polyRef.current.getBounds();
          if (bounds.isValid()) mapInst.current.fitBounds(bounds, {padding: [20,20]});
        } else {
          mapInst.current.on('locationfound', function(e) {
            if (!mapInst.current.posMarker) {
              mapInst.current.posMarker = window.L.circleMarker(e.latlng, { radius: 7, color: '#fff', weight: 2, fillColor: '#05b586', fillOpacity: 1 }).addTo(mapInst.current);
            } else {
              mapInst.current.posMarker.setLatLng(e.latlng);
            }
          });
          mapInst.current.on('locationerror', function(e) {
            alert("Achtung: Dein Safari-Browser blockiert das GPS! Bitte erlaube den Standort in den iPhone-Einstellungen, damit die Karte zu dir springt.");
          });
          mapInst.current.locate({setView: true, maxZoom: 16});
        }
      }
    } else {
      if (mapInst.current) { mapInst.current.remove(); mapInst.current = null; polyRef.current = null; }
    }
  }, [step, curEx]);

  
  useEffect(() => {
    if (step > 1) {
      setActiveWorkout({ step, planId, date, exercises, curEx, curRound, totalRounds, totalSets, repeatRounds, timer, running, sets, startTime, endTime, exTimer, exTimerActive, hiitMode, hiitDurations, gpsData, hiitStatus });
    } else if (activeWorkout) { setActiveWorkout(null); }
  }, [step, planId, date, exercises, curEx, curRound, totalRounds, totalSets, repeatRounds, timer, running, sets, startTime, endTime, exTimer, exTimerActive, hiitMode, hiitDurations, gpsData, hiitStatus]);

  useEffect(() => { if (activeWorkout && activeWorkout.timer !== timer) setTimer(activeWorkout.timer); }, [activeWorkout?.timer]);

  useEffect(()=>{
    if (step !== 1) return; // Only initialize/update when not in an active workout
    const plan=data.plans.find(p=>String(p.id)===String(planId));
    if(plan){
      const exs=(plan.exercises||[]).map(e=>{
        const exObj = typeof e==="string"?{name:e}:e;
        const libMatch = library.find(l => l.id === exObj.libId || l.name === exObj.name);
        if (libMatch) {
          return { ...exObj, photo: libMatch.thumbnail, description: libMatch.description, hiitTimer: libMatch.hiitTimer, 
            trackSets: exObj.trackSets ?? libMatch.trackSets ?? true, trackReps: exObj.trackReps ?? libMatch.trackReps ?? true,
            trackWeight: exObj.trackWeight ?? libMatch.trackWeight ?? true, trackKcal: libMatch.trackKcal, trackKm: libMatch.trackKm,
            trackIncline: libMatch.trackIncline, trackTempo: libMatch.trackTempo, trackGPS: libMatch.trackGPS,
            sets: libMatch.sets || exObj.sets || 1, reps: libMatch.reps || exObj.reps || "", weight: libMatch.weight || exObj.weight || "",

            kcal: libMatch.kcal || "", km: libMatch.km || "", incline: libMatch.incline || "", tempo: libMatch.tempo || "" };

        }
        return exObj;
      }).map(ex => {
        // Von der KI gesetzte Ziele (📈 Steigerung) haben Vorrang vor den Plan-Standardwerten
        const t = user.aiTargets?.[String(ex.name || "").toLowerCase().trim()];
        if (!t) return ex;
        return { ...ex, ...(t.weight !== "" && t.weight != null ? { weight: String(t.weight) } : {}), ...(t.reps ? { reps: String(t.reps).match(/\d+/)?.[0] || ex.reps } : {}), ...(t.sets ? { sets: t.sets } : {}), aiTarget: t };
      });
      setExercises(exs);
      const initSets={};
      exs.forEach((ex,i)=>{
        const count = parseInt(ex.sets) || 1;
        const setObj = { preset:true, done:false };
        if (ex.trackReps !== false) setObj.reps = ex.reps || "";
        if (ex.trackWeight !== false) setObj.weight = ex.weight || "";
        if (ex.trackKcal === true) setObj.kcal = ex.kcal || "";
        if (ex.trackKm === true) setObj.km = ex.km || "";
        if (ex.trackIncline === true) setObj.incline = ex.incline || "";
        if (ex.trackTempo === true) setObj.tempo = ex.tempo || "";
        
        initSets[i] = Array.from({length:count}, ()=>({...setObj}));

      });
      setSets(initSets);
    }
  },[planId, library, step]);

  const getExFields = (ex) => {
    const f = [];
    if (ex.trackReps !== false) f.push({ key: 'reps', label: 'WDH', unit: 'WDH', color: '#FF6B35' });
    if (ex.trackWeight !== false) f.push({ key: 'weight', label: 'kg', unit: 'kg', color: '#A78BFA' });
    if (ex.trackKcal === true) f.push({ key: 'kcal', label: 'kcal', unit: 'kcal', color: '#FF6B6B' });
    if (ex.trackKm === true) f.push({ key: 'km', label: 'km', unit: 'km', color: '#4CC9F0' });
    if (ex.trackIncline === true) f.push({ key: 'incline', label: 'Steigung', unit: '%', color: '#FFD166' });
    if (ex.trackTempo === true) f.push({ key: 'tempo', label: 'km/h', unit: 'km/h', color: '#EF476F' });

    return f;
  };

  const fmtTimer=t=>{const m=Math.floor(t/60),s=t%60;return`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`;};
  // +/- Stepper für Satz-Felder
  const STEP_SIZE = { weight: 2.5, reps: 1, km: 0.5, kcal: 10, incline: 0.5, tempo: 0.5 };
  const bumpSet = (si, k, cur, dir) => {
    const v = parseFloat(String(cur ?? "").replace(",", ".")) || 0;
    const nv = Math.max(0, Math.round((v + dir * (STEP_SIZE[k] || 1)) * 100) / 100);
    updSet(curEx, si, k, String(nv)); ffVibrate(8);
  };
  const renderSetField = (si, set, f) => (
    <div key={f.key} style={{display:"flex", alignItems:"stretch", flex:1, minWidth:96, height:40, background:f.color+"0D", border:`1px solid ${f.color}26`, borderRadius:10, overflow:"hidden"}}>
      {(f.key==="weight"||f.key==="reps") && <button className="stepBtn" style={{color:f.color}} onClick={()=>bumpSet(si, f.key, set[f.key], -1)}>−</button>}
      <div style={{flex:1, minWidth:0, display:"flex", alignItems:"center", justifyContent:"center", gap:2}}>
        <input inputMode="decimal" style={{width:"100%", minWidth:0, height:38, background:"transparent", color:f.color, padding:"0 2px", fontSize:14, fontWeight:800, border:"none", textAlign:"right", outline:"none"}} type="text" value={set[f.key]||""} onFocus={e=>e.target.select()} onChange={e=>updSet(curEx, si, f.key, e.target.value)} placeholder="0"/>
        <span style={{fontSize:9, color:f.color+"99", fontWeight:800, paddingRight:4, flexShrink:0}}>{f.unit}</span>
      </div>
      {(f.key==="weight"||f.key==="reps") && <button className="stepBtn" style={{color:f.color}} onClick={()=>bumpSet(si, f.key, set[f.key], 1)}>+</button>}
    </div>
  );
  // Wischen zwischen Übungen
  const swipeRef = useRef(null);
  const onSwipeStart = e => {
    if (e.target.closest && e.target.closest("input,textarea,button,.leaflet-container")) { swipeRef.current = null; return; }
    const t = e.touches[0]; swipeRef.current = { x: t.clientX, y: t.clientY };
  };
  const onSwipeEnd = e => {
    const s0 = swipeRef.current; swipeRef.current = null; if (!s0) return;
    const t = e.changedTouches[0]; const dx = t.clientX - s0.x, dy = t.clientY - s0.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    if (dx < 0 && curEx < exercises.length - 1) { setCurEx(i => i + 1); ffVibrate(12); }
    else if (dx > 0 && curEx > 0) { setCurEx(i => i - 1); ffVibrate(12); }
  };
  // Display wieder wachhalten, wenn man zur App zurückkehrt
  useEffect(() => {
    const h = () => { if (document.visibilityState === 'visible' && running) requestWakeLock(); };
    document.addEventListener('visibilitychange', h);
    return () => document.removeEventListener('visibilitychange', h);
  }, [running]);
  // GPS: Sprachansage + Vibration bei jedem Kilometer
  const lastKmRef = useRef({});
  useEffect(() => {
    if (step !== 2 || !exercises[curEx]?.trackGPS) return;
    const km = parseFloat(sets[curEx]?.[0]?.km || 0);
    const whole = Math.floor(km);
    const prev = lastKmRef.current[curEx] || 0;
    if (whole > prev) {
      lastKmRef.current[curEx] = whole;
      const path = gpsData[curEx]?.path || [];
      const secs = path.length ? (Date.now() - path[0].t) / 1000 : timer;
      const prevT = lastKmRef.current["t" + curEx] || 0;
      lastKmRef.current["t" + curEx] = secs;
      const tp = String(exercises[curEx]?.targetPace || "").split(":");
      const targetSecs = tp.length === 2 ? (parseInt(tp[0]) * 60 + parseInt(tp[1])) || 0 : 0;
      ffVibrate([120, 80, 120]);
      try { speak(ffRunCoachLine({ km: whole, elapsedSecs: secs, splitSecs: whole - prev === 1 ? secs - prevT : 0, targetSecs }), voiceVolume); } catch (e) {}
    }
  }, [sets, curEx, step]);
  // KI-Coach: Übung im laufenden Training ersetzen
  useEffect(() => {
    if (step !== 2) return;
    window.ffSwapExercise = (from, to) => {
      const key = String(from || "").toLowerCase().trim();
      let idx = exercises.findIndex(e => String(e.name || "").toLowerCase().trim() === key);
      if (idx < 0) idx = curEx;
      if (!exercises[idx] || !to?.name) return false;
      const lib = library.find(l => l.name?.toLowerCase() === to.name.toLowerCase());
      const old = exercises[idx];
      const ex = { ...old, name: to.name, libId: lib?.id, photo: lib?.thumbnail || null, description: lib?.description || to.note || "", note: to.note || old.note,
        sets: to.sets || old.sets, reps: to.reps != null ? String(to.reps).match(/\d+/)?.[0] || "" : old.reps, weight: to.weight != null && to.weight !== "" ? String(to.weight) : "", swappedFrom: old.name };
      setExercises(xs => xs.map((e, i) => i === idx ? ex : e));
      setSets(prev => {
        const n = JSON.parse(JSON.stringify(prev || {}));
        const count = Math.max(parseInt(ex.sets) || 1, (n[idx] || []).length);
        n[idx] = Array.from({ length: count }, () => ({ preset: true, done: false, ...(ex.trackReps !== false ? { reps: ex.reps || "" } : {}), ...(ex.trackWeight !== false ? { weight: ex.weight || "" } : {}) }));
        return n;
      });
      setCurEx(idx);
      return true;
    };
    return () => { delete window.ffSwapExercise; };
  }, [step, exercises, curEx, library]);

  const [rest, setRest] = useState(null);          // { end, total } – Pausen-Ring
  const [prFx, setPrFx] = useState(null);          // Live-Rekord-Einblendung
  const [finishFx, setFinishFx] = useState(null);  // Abschluss-Bildschirm
  const prBestRef = useRef({});
  const exWrapRef = useRef(null);
  const prevExRef = useRef(curEx);
  useEffect(() => { // nächste/vorherige Übung gleitet aus der passenden Richtung herein
    const d = curEx - prevExRef.current; prevExRef.current = curEx;
    if (!d || step !== 2 || !exWrapRef.current?.animate) return;
    exWrapRef.current.animate([{ opacity: 0, transform: `translateX(${d > 0 ? 56 : -56}px)` }, { opacity: 1, transform: "none" }], { duration: 460, easing: "cubic-bezier(0.16,1,0.3,1)" });
  }, [curEx]);
  useEffect(() => { if (step !== 2) setRest(null); }, [step]);
  // Satz abgehakt: Vibration, Live-Rekord prüfen, Pause starten
  const onSetDone = (ei, set) => {
    ffVibrate(35);
    const ex = exercises[ei] || {};
    const w = parseFloat(set?.weight) || 0, r = parseInt(set?.reps) || 0;
    const key = String(ex.name || "").toLowerCase().trim();
    const old = prs[key] || {}, ow = parseFloat(old.weight) || 0, or = parseInt(old.reps) || 0;
    const base = Math.max(ow, prBestRef.current[key] || 0);
    if (w > 0 && ow > 0 && (w > base || (w === ow && base === ow && r > or && !prBestRef.current[key + "|r" + r]))) {
      prBestRef.current[key] = Math.max(prBestRef.current[key] || 0, w); prBestRef.current[key + "|r" + r] = 1;
      setPrFx({ name: ex.name, w, r, diff: Math.round((w - ow) * 10) / 10, oldW: ow, oldR: or, t: Date.now() });
      ffConfetti({ gold: true }); ffVibrate([60, 40, 140]);
    }
    if (!hiitMode && !ex.trackGPS) { const secs = parseInt(ex.rest || ex.restTime || user.restSeconds) || 90; setRest({ end: Date.now() + secs * 1000, total: secs }); }
  };

  const updSet=(ei,si,k,v)=>setSets(s=>{
    const n = JSON.parse(JSON.stringify(s));
    if(!n[ei]) n[ei] = [];
    if(!n[ei][si]) {
      const baseEx = exercises[ei] || {};
      const setObj = { preset:true, done:false };
      if (baseEx.trackReps !== false) setObj.reps = baseEx.reps || "";
      if (baseEx.trackWeight !== false) setObj.weight = baseEx.weight || "";
      if (baseEx.trackKcal === true) setObj.kcal = baseEx.kcal || "";
      if (baseEx.trackKm === true) setObj.km = baseEx.km || "";
      if (baseEx.trackIncline === true) setObj.incline = baseEx.incline || "";
      if (baseEx.trackTempo === true) setObj.tempo = baseEx.tempo || "";
      
      while(n[ei].length <= si) {
        n[ei].push({...setObj});
      }
    }
    if(n[ei][si]){
      n[ei][si][k] = v;
      n[ei][si].preset = false;
    }
    return n;
  });
  const goNext=()=>{
    const tSets = parseInt(totalSets) || 1;
    const tRounds = parseInt(totalRounds) || 1;
    ffVibrate(15);
    if(curEx < exercises.length - 1) setCurEx(i=>i+1);
    else if(repeatRounds && curRound < tRounds){ setCurEx(0); setCurRound(r=>r+1); notify(`Durchgang ${curRound+1} gestartet! 💪`); }
    else { ffVibrate([80,60,80,60,200]); setStep(3); setRunning(false); setEndTime(new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"})); }
  };
  const toggleSetDone=(ei,si)=>{
    if (ei === undefined || si === undefined) return;
    { const cur = sets[ei]?.[si]; if (!cur?.done) onSetDone(ei, cur || { weight: exercises[ei]?.weight, reps: exercises[ei]?.reps }); }
    setSets(prevSets => {
      const n = typeof prevSets === 'string' ? JSON.parse(prevSets) : JSON.parse(JSON.stringify(prevSets));
      if (!n[ei]) n[ei] = [];
      const baseEx = exercises[ei] || {};
      
      if (!n[ei][si]) {
        const setObj = { preset:true, done:false };
        if (baseEx.trackReps !== false) setObj.reps = baseEx.reps || "";
        if (baseEx.trackWeight !== false) setObj.weight = baseEx.weight || "";
        if (baseEx.trackKcal === true) setObj.kcal = baseEx.kcal || "";
        if (baseEx.trackKm === true) setObj.km = baseEx.km || "";
        if (baseEx.trackIncline === true) setObj.incline = baseEx.incline || "";
        if (baseEx.trackTempo === true) setObj.tempo = baseEx.tempo || "";
        
        while (n[ei].length <= si) {
          n[ei].push({...setObj});
        }
      }
      
      if (n[ei][si]) {
        n[ei][si].done = !n[ei][si].done;
        if (n[ei][si].done) playBeep(880, 0.4, 0.1);
      }
      return n;
    });
  };

  const save=()=>{
    const plan=data.plans.find(p=>String(p.id)===String(planId));
    const parsed=exercises.map((ex,ei)=>{
      if (hiitMode) {
        const dur = hiitStatus[ei] || 0;
        if (dur === 0) return null;
        return { name: ex.name, duration: dur, isHiit: true };
      }
      const sArr = sets[ei] || [];
      const valid = sArr.filter(s => s.done);
      return valid.length > 0 ? { name: ex.name, sets: valid, targetPace: ex.targetPace || null, trackGPS: ex.trackGPS || false } : null;
    }).filter(Boolean);
    
    if(parsed.length === 0) return notify("Keine Fortschritte zum Speichern!", "error");
    if (user.aiTargets && setUser) { const used = parsed.map(p => String(p.name || "").toLowerCase().trim()); if (used.some(k => user.aiTargets[k])) setUser(u => { const t = { ...(u.aiTargets || {}) }; used.forEach(k => delete t[k]); return { ...u, aiTargets: t, updatedAt: Date.now() }; }); }
    
    // Config-Werte robust zu Zahlen machen: 0 ist ein gültiger Wert und darf
    // NICHT auf den Standard zurückfallen (deshalb kein "||" bei der Nutzung).
    const pcfgRaw = {...DEFAULT_POINTS_CONFIG, ...(user.pointsConfig||{})};
    const pcfg = {};
    Object.keys(DEFAULT_POINTS_CONFIG).forEach(k => {
      const n = parseFloat(pcfgRaw[k]);
      pcfg[k] = isFinite(n) ? n : DEFAULT_POINTS_CONFIG[k];
    });
    let earnedPoints = pcfg.workoutBase;
    let ptsBreakdown = { workout: pcfg.workoutBase, exercises: 0, sets: 0, prs: 0, volume: 0, distance: 0, duration: 0 };
    let prCount = 0;
    let prNames = [];

    let totalVolume = 0;
    let totalKm = 0;
    const workoutDuration = Math.round(timer/60);

    if (!hiitMode) {
      parsed.forEach(ex=>{
        ptsBreakdown.exercises += pcfg.perExercise;
        earnedPoints += pcfg.perExercise;

        ex.sets.forEach(s => {
          ptsBreakdown.sets += pcfg.perSet;
          earnedPoints += pcfg.perSet;
          totalVolume += (parseFloat(s.weight)||0)*(parseFloat(s.reps)||0);
          totalKm += (parseFloat(s.km)||0);
        });

        const bestW=ex.sets.reduce((b,s)=>{
           const curVal = (parseFloat(s.weight)||0)*(parseFloat(s.reps)||0);
           const bestVal = (parseFloat(b.weight)||0)*(parseFloat(b.reps)||0);
           return curVal > bestVal ? s : b;
        },{reps:0,weight:0});
        const bestKm = ex.sets.reduce((b,s) => (parseFloat(s.km)||0) > (parseFloat(b.km)||0) ? s : b, {km:0});
        const bestKcal = ex.sets.reduce((b,s) => (parseFloat(s.kcal)||0) > (parseFloat(b.kcal)||0) ? s : b, {kcal:0});

        const oldPr = prs[ex.name.toLowerCase().trim()] || {};
        const oldPrW = parseFloat(oldPr.weight) || 0;
        const oldPrR = parseFloat(oldPr.reps) || 0;
        if ((parseFloat(bestW.weight) > oldPrW) || (parseFloat(bestW.weight) === oldPrW && parseFloat(bestW.reps) > oldPrR && oldPrW > 0)) {
           prCount++;
           prNames.push(ex.name);
        }

        onSavePR(ex.name, bestW.weight, bestW.reps, bestKm.km, bestKcal.kcal);
      });
    } else {
      parsed.forEach(ex => {
        ptsBreakdown.exercises += pcfg.perExercise;
        earnedPoints += pcfg.perExercise;
      });
    }

    if (totalVolume > 0) {
      const volPoints = Math.floor(totalVolume / 100 * pcfg.perVolume100);
      ptsBreakdown.volume = volPoints;
      earnedPoints += volPoints;
    }

    if (totalKm > 0) {
      const distPoints = Math.floor(totalKm * pcfg.perKm);
      ptsBreakdown.distance = distPoints;
      earnedPoints += distPoints;
    }

    if (workoutDuration > 0) {
      const durPoints = workoutDuration * pcfg.perMinute;
      ptsBreakdown.duration = durPoints;
      earnedPoints += durPoints;
    }

    if (prCount > 0) {
      ptsBreakdown.prs = prCount * pcfg.perPr;
      earnedPoints += ptsBreakdown.prs;
    }

    if (updateChallengesProgress) {
      const isStretch = (plan && (plan.types || []).some(t => t === "Mobility / Dehnen" || t === "Stretching / Dehnen" || t === "Mobility / Beweglichkeit")) || /dehnen|stretching|mobility/i.test(plan?.name || "") || stretchFilter;
      const setCount = hiitMode ? 0 : parsed.reduce((acc, ex) => acc + (ex.sets || []).length, 0);
      updateChallengesProgress(totalVolume, totalKm, { isHiit: hiitMode, setCount, isStretch });
    }

    if(setUser) setUser(u => {
      const newLog=[...(u.pointsLog||[])];
      newLog.push({id:Date.now(),date,points:earnedPoints,label:`Training abgeschlossen: ${plan?.name||"Training"}`,type:"workout",emoji:CHECKIN_ICONS.training});
      return {...u,forgePoints:(u.forgePoints||0)+earnedPoints,pointsLog:newLog, updatedAt: Date.now()};
    });

    setData(d=>({...d,workouts:[{ id:Date.now(), planId:parseInt(planId), name:plan?.name||"Training", date, duration:workoutDuration, exercises:parsed, startTime, endTime, hiitMode, earnedPoints, ptsBreakdown },...d.workouts]}));
    setFinishFx({ name: plan?.name || "Training", duration: workoutDuration, volume: Math.round(totalVolume), km: Math.round(totalKm * 10) / 10, sets: hiitMode ? parsed.length : parsed.reduce((a, e) => a + (e.sets || []).length, 0), hiit: hiitMode, points: earnedPoints, prNames });
    setRest(null); prBestRef.current = {};
    notify(`Training gespeichert! +${earnedPoints} Forge Points 🪙`);
    setStep(1);setTimer(0);setRunning(false);setCurEx(0);setCurRound(1);setStartTime(null);setEndTime(null); setActiveWorkout(null); setHiitStatus({});
  };

  // Audible alerts and timers
  const stateRef = useRef({ running, exTimerActive, hiitMode, curEx, voiceVolume, goNext, notify, exTimer });
  useEffect(() => {
    stateRef.current = { running, exTimerActive, hiitMode, curEx, voiceVolume, goNext, notify, exTimer };
  }, [running, exTimerActive, hiitMode, curEx, voiceVolume, goNext, notify, exTimer]);

  useEffect(() => {
    const handleTick = () => {
      const { running, exTimerActive, hiitMode, curEx, voiceVolume, goNext } = stateRef.current;
      if (!running) {
        lastTickTimeRef.current = Date.now();
        return;
      }
      
      const now = Date.now();
      const diffInMs = now - lastTickTimeRef.current;
      const ticks = Math.floor(diffInMs / 1000);
      
      if (ticks > 0) {
        lastTickTimeRef.current += ticks * 1000;
        
        // 1. Increment global timer in one step
        setTimer(v => v + ticks);
        
        // 2. Handle exercise countdown timer
        if (stateRef.current.exTimerActive) {
          const currentExTimer = stateRef.current.exTimer;
          
          if (currentExTimer > 0) {
            const exElapsed = Math.min(ticks, currentExTimer);
            const nextTime = currentExTimer - exElapsed;
            
            // Decrement exercise timer
            setExTimer(nextTime);
            
            // Record elapsed time for the current exercise
            setHiitStatus(s => ({
              ...s,
              [curEx]: (s[curEx] || 0) + exElapsed
            }));
            
            if (nextTime <= 0) {
              setExTimerActive(false);
              if (hiitMode) {
                playBeep(880, 0.6, 0.4);
                goNext();
              } else {
                playBeep(880, 0.4, 0.2);
              }
            } else if (ticks === 1 && hiitMode) {
              // Only play countdown announcements in real-time ticking
              if (nextTime === 3) speak("3", voiceVolume);
              if (nextTime === 2) speak("2", voiceVolume);
              if (nextTime === 1) speak("1", voiceVolume);
              if (nextTime <= 3 && nextTime > 0) playBeep(440, 0.1, 0.15);
            }
          }
        }
      }
    };

    window.addEventListener('worker-tick', handleTick);
    // Also handle visibility change to catch up immediately when returning to the app
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') handleTick();
    };
    window.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('worker-tick', handleTick);
      window.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    if (step === 2 && curEx !== lastCurEx) {
      setLastCurEx(curEx);
      playBeep(660, 0.3, 0.1); // Mid beep for new exercise
      if (hiitMode) {
        const exName = exercises[curEx]?.name || "Nächste Übung";
        const roundTxt = repeatRounds ? `Durchgang ${curRound}. ` : "";
        speak(`${roundTxt}${exName} startet`, voiceVolume);
      }
      if (hiitMode && hiitDurations[curEx]) {
        setExTimer(hiitDurations[curEx]);
        setExTimerActive(true);
      } else if (exercises[curEx]?.hiitTimer?.enabled) {
        setExTimer(exercises[curEx].hiitTimer.duration || 30);
        setExTimerActive(false);
      }
    }
    if (step === 3) {
      playBeep(880, 1.2, 0.2); // Success sound
      if (hiitMode) speak("Training Ende", voiceVolume);
    }
  }, [curEx, step, exercises, hiitMode, hiitDurations, curRound, voiceVolume]);


  const plan=data.plans.find(p=>String(p.id)===String(planId));
  const curExData=exercises[curEx];
  const curSets = repeatRounds ? (sets[curEx]||[]).slice((curRound-1)*(parseInt(totalSets)||1), curRound*(parseInt(totalSets)||1)) : (sets[curEx]||[]);

  return(<div style={{...s.page, padding: isMobile ? "10px 10px 80px" : s.page.padding}}>
    <div style={s.pageHead}>
      <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", width:"100%"}}>
        <div><h1 style={{...s.pageTitle, fontSize: isMobile ? 26 : 32}}>Training starten</h1><p style={s.pageSub}>Schritt {step} von 3</p></div>
      </div>
    </div>
    <div style={{...s.stepBar, gap: isMobile ? 4 : 8}}>{[[1,"Setup"],[2,"Training"],[3,"Fertig"]].map(([n,lbl])=>(<div key={n} style={{display:"flex",alignItems:"center",flex:n<3?1:"none"}}>
      <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:5}}>
        <div style={{...s.stepDot, width: isMobile ? 32 : 40, height: isMobile ? 32 : 40, fontSize: isMobile ? 12 : 14, ...(step>=n?{...s.stepOn,background:"linear-gradient(135deg,#FF6B35,#FF8C5A)",boxShadow:step===n?"0 0 18px rgba(255,107,53,0.55)":"none"}:{})}}>{step>n?IC.check:n}</div>
        <span style={{fontSize:9,fontWeight:800,textTransform:"uppercase",letterSpacing:0.5,color:step>=n?"#FF6B35":"#444",transition:"color 0.3s"}}>{lbl}</span>
      </div>
      {n<3&&<div style={{flex:1,height:2,borderRadius:1,marginBottom:14,background:step>n?"linear-gradient(90deg,#FF6B35,#FF8C5A)":"#1E1E24",transition:"background 0.3s"}}/>}
    </div>))}</div>
    <div style={plan ? {...s.logCard, position: "relative", borderTop: `6px solid ${plan.color}`, borderRight: "none", borderBottom: "none", borderLeft: "none", paddingTop: 46, padding: isMobile ? 16 : 24, width: "100%", maxWidth: "100%", boxSizing: "border-box", minWidth: 0} : {...s.logCard, padding: isMobile ? 16 : 24, width: "100%", maxWidth: "100%", boxSizing: "border-box", minWidth: 0}}>
      {plan && <div style={{position: "absolute", top: 0, left: 24, background: plan.color, padding: "4px 14px", borderRadius: "0 0 10px 10px", color: "#000", fontSize: 11, fontWeight: 900, textTransform: "uppercase"}}>{plan.name}</div>}

      {step===1&&<div className="fadeIn">
        <h3 style={s.logTitle}>Plan & Datum</h3>
        {stretchFilter && (
          <div style={{display:"flex",alignItems:"center",gap:10,background:"rgba(203,255,140,0.08)",border:"1px solid rgba(203,255,140,0.25)",borderRadius:12,padding:"10px 14px",marginBottom:14}}>
            <span style={{fontSize:20}}>🧘</span>
            <div style={{flex:1}}>
              <div style={{fontSize:13,fontWeight:700,color:"#CBFF8C"}}>Dehnen & Mobility</div>
              <div style={{fontSize:11,color:"#888",marginTop:1}}>Nur Pläne mit Mobility / Stretching werden angezeigt</div>
            </div>
            <button onClick={()=>setStretchFilter(false)} style={{background:"transparent",border:"none",color:"#666",cursor:"pointer",fontSize:18,lineHeight:1,padding:2}}>✕</button>
          </div>
        )}
        <div style={{display:"flex", flexDirection: "row", gap: isMobile ? 8 : 14, marginBottom:20, alignItems: "flex-end"}}>
          <div style={{flex: 1, minWidth: 0}}>
            <label style={s.lbl}>Trainingsplan</label>
            <PlanSelect value={planId} onChange={setPlanId} plans={stretchFilter ? data.plans.filter(p=>(p.types||[]).some(t=>t==="Mobility / Beweglichkeit"||t==="Stretching / Dehnen")) : data.plans} allowNone height={isMobile ? 54 : 58}/>
          </div>
          <div style={{flex: isMobile ? "0 0 135px" : 1, minWidth: 0}}>
            <label style={s.lbl}>Datum</label>
            <input style={{...s.inp, display: "block", height: 48, lineHeight: "48px", width: "100%", minWidth: 0, boxSizing: "border-box", appearance: "none", fontSize: isMobile ? 13 : 14, fontFamily: "'DM Sans', sans-serif", background: "linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(18,18,24,0.6) 100%)", borderColor: "rgba(255,255,255,0.12)", backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)", padding: 0, colorScheme: "dark", textAlign: "center"}} type="date" value={date} onChange={e=>setDate(e.target.value)}/>
          </div>
        </div>

        <div style={{display:"flex", gap:10, marginBottom:20}}>
          <button 
            style={{flex: 1, height: 48, borderRadius: 12, background: repeatRounds ? "linear-gradient(135deg, rgba(59,130,246,0.2) 0%, rgba(59,130,246,0.08) 100%)" : "linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(18,18,24,0.5) 100%)", border: `1px solid ${repeatRounds ? "rgba(59,130,246,0.5)" : "rgba(255,255,255,0.1)"}`, backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", boxShadow: repeatRounds ? "inset 0 1px 0 rgba(59,130,246,0.25), 0 4px 16px rgba(59,130,246,0.15)" : "inset 0 1px 0 rgba(255,255,255,0.07), 0 4px 12px rgba(0,0,0,0.2)", display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, transition: "all 0.3s cubic-bezier(0.16,1,0.3,1)", cursor: "pointer"}}
            onClick={() => setRepeatRounds(!repeatRounds)}
          >
            <span style={{color: repeatRounds ? "#3B82F6" : "#444", display: "flex"}}>{IC.repeat}</span>
            <span style={{fontSize: 12, fontWeight: 800, color: repeatRounds ? "#3B82F6" : "#666", textTransform: "uppercase", letterSpacing: 0.5}}>Wiederholen</span>
          </button>
          <button 
            style={{flex: 1, height: 48, borderRadius: 12, background: hiitMode ? "linear-gradient(135deg, rgba(255,209,102,0.2) 0%, rgba(255,209,102,0.06) 100%)" : "linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(18,18,24,0.5) 100%)", border: `1px solid ${hiitMode ? "rgba(255,209,102,0.5)" : "rgba(255,255,255,0.1)"}`, backdropFilter: "blur(20px)", WebkitBackdropFilter: "blur(20px)", boxShadow: hiitMode ? "inset 0 1px 0 rgba(255,209,102,0.25), 0 4px 16px rgba(255,209,102,0.12)" : "inset 0 1px 0 rgba(255,255,255,0.07), 0 4px 12px rgba(0,0,0,0.2)", display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, transition: "all 0.3s cubic-bezier(0.16,1,0.3,1)", cursor: "pointer"}}
            onClick={() => setHiitMode(!hiitMode)}
          >
            <span style={{color: hiitMode ? "#FFD166" : "#444", display: "flex"}}>{IC.bolt}</span>
            <span style={{fontSize: 12, fontWeight: 800, color: hiitMode ? "#FFD166" : "#666", textTransform: "uppercase", letterSpacing: 0.5}}>HIIT Modus</span>
          </button>
        </div>

        {(repeatRounds || hiitMode) && (
          <div style={{background: "#0D0D0F", borderRadius: 16, padding: 18, border: "1px solid #1A1A1F", marginBottom: 20, animation: "slideDown 0.3s ease"}}>
            {repeatRounds && (
              <div style={{display: "flex", flexDirection: "column", gap: 12, marginBottom: hiitMode ? 18 : 0}}>
                <div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
                  <label style={{fontSize: 12, fontWeight: 800, color: "#aaa"}}>Anzahl Durchgänge</label>
                  <input type="number" style={{...s.inp, width: 70, padding: "8px 10px", textAlign: "center", background: "#1A1A1F", color: "#3B82F6", border: "1px solid #3B82F622"}} value={totalRounds} onFocus={e=>e.target.select()} onChange={e=>setTotalRounds(e.target.value)} placeholder="1"/>
                </div>
                <div style={{display: "flex", justifyContent: "space-between", alignItems: "center"}}>
                  <label style={{fontSize: 12, fontWeight: 800, color: "#aaa"}}>Sätze pro Übung</label>
                  <input type="number" style={{...s.inp, width: 70, padding: "8px 10px", textAlign: "center", background: "#1A1A1F", color: "#3B82F6", border: "1px solid #3B82F622"}} value={totalSets} onFocus={e=>e.target.select()} onChange={e=>setTotalSets(e.target.value)} placeholder="1"/>
                </div>
              </div>
            )}
            {repeatRounds && hiitMode && <div style={{height: 1, background: "#1A1A1F", margin: "12px 0"}}/>}
            {hiitMode && (
              <div>
                <div style={{fontSize: 11, fontWeight: 900, color: "#666", textTransform: "uppercase", marginBottom: 10}}>Standard Intervalle (Sekunden)</div>
                <div style={{display: "flex", flexWrap: "wrap", gap: 6}}>
                  {[20, 30, 45, 60, 90, 120].map(sVal => (
                    <button 
                      key={sVal} 
                      className={selectedHiitVal === sVal ? "hiit-glow" : ""}
                      style={{flex: 1, minWidth: 50, padding: "8px 0", borderRadius: 8, background: selectedHiitVal === sVal ? "rgba(255, 209, 102, 0.2)" : "#FFD16608", border: selectedHiitVal === sVal ? "1px solid #FFD166" : "1px solid #FFD1661A", color: "#FFD166", fontSize: 10, fontWeight: 800, transition: "0.2s"}} 
                      onClick={() => {
                        const nx = {}; 
                        exercises.forEach((_,idx) => nx[idx] = sVal); 
                        setHiitDurations(nx);
                        setSelectedHiitVal(sVal);
                      }}
                    >{sVal}s</button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {plan&&<div style={{background:"rgba(255,255,255,0.02)",borderRadius:12,padding:isMobile ? 12 : 16,marginBottom:20,border:"1px solid rgba(255,255,255,0.06)",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)", width: "100%", maxWidth: "100%", boxSizing: "border-box", minWidth: 0}}>
          {exercises.map((e,i)=>(<div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 0",borderBottom:i<exercises.length-1?"1px solid #1A1A1F":"none", width: "100%", maxWidth: "100%", minWidth: 0, boxSizing: "border-box"}}>
            {hiitMode && (
              <div style={{position:"relative", display:"flex", alignItems:"center"}}>
                <input style={{width:54, height:44, background: "#FFD16608", color: "#FFD166CC", padding: "4px 4px 4px 4px", borderRadius: 10, fontSize: 10, fontWeight: 800, border: "1px solid #FFD1661F", textAlign: "center", outline: "none"}} value={hiitDurations[i]||""} onFocus={e=>e.target.select()} onChange={val=>{setHiitDurations({...hiitDurations,[i]:parseInt(val.target.value)||0});}} placeholder="30"/>
                <span style={{position:"absolute", right:4, bottom:4, fontSize:8, color:"#FFD16666", pointerEvents:"none"}}>sek</span>
              </div>
            )}
            <div style={{width:44,height:44,background:"rgba(255,255,255,0.05)",borderRadius:10,display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",flexShrink:0}}>
              {resolvePhoto(e) ? <img src={resolvePhoto(e)} style={{width:"100%",height:"100%",objectFit:"cover"}}/> : IC.dumbbell}
            </div>
            <div style={{flex:1, display:"flex", flexDirection: isMobile ? "column" : "row", alignItems: isMobile ? "stretch" : "center", justifyContent:"space-between", gap: isMobile ? 8 : 10, minWidth:0}}>
              <div style={{fontSize:14, fontWeight:700, color:"#F0EDE8", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis"}}>{e.name}</div>
              <div style={{display:"flex", gap:6, alignItems:"center", flexWrap: "wrap", justifyContent: isMobile ? "flex-start" : "flex-end", width: isMobile ? "100%" : "auto", minWidth: 0}}>
                {e.trackGPS && (
                  <div style={{position:"relative", display:"flex", alignItems:"center", background: "#06D6A015", padding: "4px 8px", borderRadius: 8, border: "1px solid #06D6A030", gap: 8}}>
                    <span style={{fontSize:10, fontWeight:800, color:"#06D6A0"}}>ZIEL-PACE:</span>
                    <input 
                      style={{width:60, background: "transparent", color: "#06D6A0", fontSize: 12, fontWeight: 900, border: "none", textAlign: "right", outline: "none"}} 
                      value={e.targetPace||""} 
                      onFocus={ev=>ev.target.select()} 
                      onChange={val=>{const nx=[...exercises];nx[i].targetPace=val.target.value;setExercises(nx);}} 
                      placeholder="5:30"
                    />
                    <span style={{fontSize:9, color:"#06D6A066", fontWeight:800}}>min/km</span>
                  </div>
                )}
                {getExFields(e).map(f => (
                  <div key={f.key} style={{position:"relative", display:"flex", alignItems:"center"}}>
                    <input 
                      style={{width:74, background: f.color+"08", color: f.color+"CC", padding: "4px 28px 4px 6px", borderRadius: 8, fontSize: 10, fontWeight: 800, border: `1px solid ${f.color}1F`, textAlign: "left", outline: "none"}} 
                      value={e[f.key]||""} 
                      onFocus={e=>e.target.select()} 
                      onChange={val=>{const nx=[...exercises];nx[i][f.key]=val.target.value;setExercises(nx);}} 
                      placeholder="0"
                    />
                    <span style={{position:"absolute", right:6, fontSize:8, color:f.color+"66", pointerEvents:"none", fontWeight:800}}>{f.unit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>))}
        </div>}
        <button style={s.primaryBtn} onClick={()=>{
          if(!planId) return notify("Plan wählen","error");
          const rounds = repeatRounds ? (parseInt(totalRounds)||1) : 1;
          const setsPerEx = repeatRounds ? (parseInt(totalSets)||1) : 1;
          const ns = {};
          exercises.forEach((ex,i)=>{ 
            const count = repeatRounds? (rounds*setsPerEx) : (parseInt(ex.sets)||1);
            const setObj = { preset: true, done: false };
            if (ex.trackReps !== false) setObj.reps = ex.reps || "";
            if (ex.trackWeight !== false) setObj.weight = ex.weight || "";
            if (ex.trackKcal === true) setObj.kcal = ex.kcal || "";
            if (ex.trackKm === true) setObj.km = ex.km || "";
            if (ex.trackIncline === true) setObj.incline = ex.incline || "";
            if (ex.trackTempo === true) setObj.tempo = ex.tempo || "";
            
            ns[i] = Array.from({length:count}, ()=>({...setObj}));
          });

          if (exercises.some(e => e.trackGPS) && 'geolocation' in navigator) {
            navigator.geolocation.getCurrentPosition(() => {}, () => {});
          }

          setSets(ns); setStep(2); setRunning(true); setTimer(0); setStartTime(new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"}));
          lastTickTimeRef.current = Date.now();
          if (hiitMode && hiitDurations[0]) {

            setExTimer(hiitDurations[0]);
            setExTimerActive(true);
            speak("3. 2. 1. Training startet", voiceVolume);
          }
          playBeep(440, 0.8, 0.15);
          setTimeout(() => playBeep(554, 0.8, 0.15), 200);
        }}>Training starten</button>

        {hiitMode && (
          <div style={{marginTop: 15, background: "rgba(255,255,255,0.02)", padding: 16, borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)"}}>
            <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: 10}}>
              <div style={{fontSize: 11, fontWeight: 800, color: "#aaa", textTransform: "uppercase"}}>Sprach-Lautstärke</div>
              <div style={{fontSize: 12, fontWeight: 900, color: "#FFD166"}}>{Math.round(voiceVolume * 100)}%</div>
            </div>
            <input 
              type="range" 
              min="0" max="1" step="0.1" 
              style={{width: "100%", accentColor: "#FFD166"}} 
              value={voiceVolume} 
              onChange={e => {
                const v = parseFloat(e.target.value);
                setVoiceVolume(v);
                if (v > 0) speak("Test", v);
              }}
            />
          </div>
        )}

        {showHiitConfig && (
          <div style={s.overlay2} onClick={() => setShowHiitConfig(false)}>
            <div style={{...s.modal, maxWidth: 450, padding: 25}} onClick={e => e.stopPropagation()}>
              <div style={{display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20}}>
                <h3 style={{...s.modalTitle, margin: 0}}>HIIT Konfiguration</h3>
                <button style={{background: "transparent", border: "none", color: "#666", cursor: "pointer"}} onClick={() => setShowHiitConfig(false)}>{IC.x}</button>
              </div>
              
              <div style={{background: "rgba(255,255,255,0.02)", padding: 16, borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)", marginBottom: 20, display: "flex", justifyContent: "space-between", alignItems: "center"}}>
                <div>
                  <div style={{fontWeight: 800, fontSize: 15, color: "#fff"}}>HIIT Modus</div>
                  <div style={{fontSize: 12, color: "#666"}}>Übergänge und Timer automatisieren</div>
                </div>
                <div style={{...s.toggle, ...(hiitMode ? s.toggleOn : {})}} onClick={() => setHiitMode(!hiitMode)}>
                  <div style={{...s.thumb, ...(hiitMode ? s.thumbOn : {})}}/>
                </div>
              </div>

              <div style={{fontSize: 11, fontWeight: 800, color: "#666", textTransform: "uppercase", letterSpacing: 1, marginBottom: 12}}>Übungszeiten (Sekunden)</div>
              <div style={{display: "flex", flexDirection: "column", gap: 10, maxHeight: 300, overflowY: "auto", paddingRight: 4, marginBottom: 20}}>
                {exercises.map((ex, i) => (
                  <div key={i} style={{display: "flex", alignItems: "center", gap: 12, background: "rgba(255,255,255,0.03)", padding: 12, borderRadius: 10, border: "1px solid rgba(255,255,255,0.06)"}}>
                    <div style={{width: 32, height: 32, borderRadius: 8, background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0}}>
                      {ex.photo ? <img src={ex.photo} style={{width: "100%", height: "100%", objectFit: "cover"}}/> : IC.dumbbell}
                    </div>
                    <div style={{flex: 1, minWidth: 0}}>
                      <div style={{fontSize: 13, fontWeight: 700, color: "#aaa", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"}}>{ex.name}</div>
                      <div style={{display:"flex", gap:4, marginTop: 4}}>
                        <div style={{background: "#3B82F610", color: "#3B82F6", padding: "2px 6px", borderRadius: 6, fontSize: 9, fontWeight: 800}}>
                          {ex.sets} Sätze
                        </div>
                        {ex.reps && (
                          <div style={{background: "#FF6B3510", color: "#FF6B35", padding: "2px 6px", borderRadius: 6, fontSize: 9, fontWeight: 800}}>
                            {ex.reps} WDH
                          </div>
                        )}
                        {ex.weight && (
                          <div style={{background: "#A78BFA10", color: "#A78BFA", padding: "2px 6px", borderRadius: 6, fontSize: 9, fontWeight: 800}}>
                            {ex.weight} kg
                          </div>
                        )}
                      </div>
                    </div>
                    <input 
                      type="number" 
                      style={{...s.inp, width: 60, padding: "6px 8px", textAlign: "center", border: "1px solid #FF6B3544"}} 
                      value={hiitDurations[i] || ""} 
                      onChange={e => setHiitDurations({...hiitDurations, [i]: parseInt(e.target.value) || 0})} 
                      placeholder="30"
                    />
                  </div>
                ))}
              </div>
              
              <button style={{...s.primaryBtn, width: "100%"}} onClick={() => setShowHiitConfig(false)}>Konfiguration speichern</button>
            </div>
          </div>
        )}
      </div>}

      {rest && step===2 && <RestRing rest={rest} onAdd={() => setRest(r => r && ({ end: Math.max(r.end, Date.now()) + 15000, total: r.total + 15 }))} onDone={() => setRest(null)} />}
      {prFx && <PRFlash fx={prFx} onDone={() => setPrFx(null)} />}
      {finishFx && <FinishCelebration fx={finishFx} onClose={() => setFinishFx(null)} />}
      {step===2&&<div className="fadeIn" onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd}>
        <div style={{marginBottom:18, display:"flex", gap:10}}>
          <div style={{flex:1, padding:"10px 14px", background:running?"linear-gradient(135deg,rgba(255,107,53,0.14),rgba(255,107,53,0.04))":"rgba(255,255,255,0.03)", borderRadius:16, border:running?"1px solid rgba(255,107,53,0.4)":"1px solid rgba(255,255,255,0.08)", boxShadow:running?"0 0 24px rgba(255,107,53,0.18), inset 0 1px 0 rgba(255,107,53,0.2)":"none", backdropFilter:"blur(10px)", WebkitBackdropFilter:"blur(10px)", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", transition:"all 0.3s"}} onClick={()=>{
            if (!running && exercises[curEx]?.trackGPS && 'geolocation' in navigator) navigator.geolocation.getCurrentPosition(() => {}, () => {});
            setRunning(r=>!r);
          }}>
            <div style={{display:"flex", alignItems:"center", gap:8}}>
              <div style={{fontFamily:"'DM Sans',sans-serif", fontSize:26, fontWeight:800, color:"#FF6B35", letterSpacing:1}}>{fmtTimer(timer)}</div>
              <div style={{color:"#FF6B35", display:"flex"}}>{running ? <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg> : <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>}</div>
            </div>
          </div>
          
          {hiitMode && !exTimerActive && (
            <button 
              className="hiit-glow"
              style={{...s.primaryBtn, flex: 1, background: "rgba(255, 209, 102, 0.15)", border: "2px solid #FFD166", color: "#FFD166", height: 50, fontFamily: "'DM Sans',sans-serif", fontSize: 14, letterSpacing: 1}} 
              onClick={() => {
                playBeep(440, 0.1, 0.1);
                setTimeout(() => playBeep(440, 0.1, 0.1), 300);
                setTimeout(() => playBeep(440, 0.1, 0.1), 600);
                setTimeout(() => { playBeep(880, 0.3, 0.3); setExTimerActive(true); }, 900);
              }}
            >
              HIIT START ⚡
            </button>
          )}

          {(hiitMode || curExData.hiitTimer?.enabled) && exTimerActive && (
            <HiitTimer controlledTime={exTimer} controlledActive={exTimerActive} isMobile={isMobile}/>
          )}
        </div>

        {curExData && <div ref={exWrapRef}>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,marginBottom:10}}>
            <div style={{fontFamily:"'DM Sans',sans-serif",fontSize:isMobile?18:21,fontWeight:900,letterSpacing:"-0.3px",color:"#F0EDE8",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{curExData.name}</div>
            <span style={{flexShrink:0,fontSize:10,fontWeight:900,color:plan?.color||"#FF6B35",background:(plan?.color||"#FF6B35")+"18",border:`1px solid ${(plan?.color||"#FF6B35")}35`,borderRadius:8,padding:"4px 10px"}}>{curEx+1} / {exercises.length}</span>
          </div>
          <div style={{height:4,background:"rgba(255,255,255,0.06)",borderRadius:2,overflow:"hidden",marginBottom:14}}>
            <div style={{height:"100%",width:`${((curEx+1)/Math.max(exercises.length,1))*100}%`,background:`linear-gradient(90deg,${plan?.color||"#FF6B35"},${plan?.color||"#FF6B35"}99)`,borderRadius:2,transition:"width 0.4s cubic-bezier(0.16,1,0.3,1)",boxShadow:`0 0 10px ${(plan?.color||"#FF6B35")}60`}}/>
          </div>
          {/* Progressive-Overload-Vorschlag basierend auf dem letzten Training dieser Übung */}
          {!hiitMode&&!curExData.trackGPS&&(()=>{
            const libEx=library?.find(l=>l.name===curExData.name);
            if(libEx&&libEx.trackWeight===false)return null;
            let lastEx=null;
            for(const w of [...(data.workouts||[])].sort((a,b)=>String(b.date).localeCompare(String(a.date)))){
              if(date&&w.date>=date)continue; // nur frühere Trainings
              const ex=(w.exercises||[]).find(e=>!e.isHiit&&e.name===curExData.name);
              if(ex&&(ex.sets||[]).some(st=>parseFloat(st.weight)>0)){lastEx={ex,date:w.date};break;}
            }
            if(!lastEx)return null;
            const doneSets=(lastEx.ex.sets||[]).filter(st=>st.done!==false&&(parseFloat(st.weight)>0||parseInt(st.reps)>0));
            if(!doneSets.length)return null;
            const maxW=Math.max(...doneSets.map(st=>parseFloat(st.weight)||0));
            const repsAtMax=doneSets.filter(st=>(parseFloat(st.weight)||0)===maxW).map(st=>parseInt(st.reps)||0);
            const minReps=Math.min(...repsAtMax),maxReps=Math.max(...repsAtMax);
            const allDone=(lastEx.ex.sets||[]).every(st=>st.done!==false);
            const readyToIncrease=allDone&&minReps>=8;
            const suggestedW=readyToIncrease?maxW+2.5:maxW;
            const repsLabel=minReps===maxReps?`${minReps}`:`${minReps}–${maxReps}`;
            const lastLabel=`${doneSets.length}×${repsLabel} @ ${maxW} kg`;
            const accCol=readyToIncrease?"#06D6A0":"#FFD166";
            return (
              <div className="fadeIn" style={{display:"flex",alignItems:"center",gap:12,background:`linear-gradient(135deg, ${accCol}12 0%, rgba(18,18,24,0.4) 100%)`,border:`1px solid ${accCol}35`,borderRadius:14,padding:"11px 14px",marginBottom:14}}>
                <span style={{fontSize:20,flexShrink:0}}>{readyToIncrease?"📈":"💡"}</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:10,fontWeight:900,color:accCol,textTransform:"uppercase",letterSpacing:0.5,marginBottom:2}}>Overload-Assistent</div>
                  <div style={{fontSize:12,color:"#aaa",lineHeight:1.45}}>
                    Letztes Mal ({new Date(lastEx.date).toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})}): <b style={{color:"#F0EDE8"}}>{lastLabel}</b>
                    {" — "}
                    {readyToIncrease
                      ? <>heute <b style={{color:accCol}}>{suggestedW} kg</b> versuchen!</>
                      : <>Ziel: <b style={{color:accCol}}>8+ Wdh @ {maxW} kg</b> schaffen, dann steigern.</>}
                  </div>
                </div>
              </div>
            );
          })()}
          {hiitMode && curEx < exercises.length - 1 && (
            <div style={{fontSize: 10, fontWeight: 900, color: "#666", textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 8, display: "flex", alignItems: "center", gap: 8}}>
              <span>Als nächstes:</span>
              <span style={{color: "#FFD166"}}>{exercises[curEx + 1].name}</span>
            </div>
          )}
          <div style={{width:"100%",height: curExData.trackGPS ? (isMobile ? 280 : 340) : (isMobile ? 180 : 220), borderRadius:20,overflow:"hidden",marginBottom:16,background:"rgba(255,255,255,0.02)",border:"1px solid rgba(255,255,255,0.08)",position:"relative", boxShadow: "0 10px 30px rgba(0,0,0,0.3)"}}>
            {curExData.trackGPS ? (
              <>
                <div ref={mapRef} style={{width:"100%", height:"100%"}}></div>
                <div className="gpsHud">
                  {[[curSets[0]?.km || "0.00","km","#4CC9F0"],[fmtTimer(timer),"Zeit","#FF6B35"],[formatPace(parseFloat(curSets[0]?.currentSpeed || 0)),"Pace /km","#06D6A0"]].map(([v,l,c]) => (
                    <div key={l}><div style={{fontSize:20,fontWeight:900,color:c,lineHeight:1.1,fontVariantNumeric:"tabular-nums"}}>{v}</div><div style={{fontSize:9,fontWeight:800,color:"#aaa",textTransform:"uppercase",letterSpacing:0.6}}>{l}</div></div>
                  ))}
                </div>
              </>
            ) : (
              resolvePhoto(curExData)?<img src={resolvePhoto(curExData)} style={{width:"100%",height:"100%",objectFit:"contain"}}/>:<div style={{height:"100%",display:"flex",alignItems:"center",justifyContent:"center",color:"#333"}}>{IC.dumbbell}</div>
            )}
            <button style={{position:"absolute",bottom:12,right:12,background:"rgba(255,107,33,0.9)",borderRadius:"50%",width:36,height:36,border:"none",color:"#fff", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:800, zIndex: 1000}} onClick={()=>setShowInfo(true)}>i</button>
          </div>


          {showInfo && (
            <div style={s.overlay2} onClick={()=>setShowInfo(false)}>
              <div style={{...s.modal, maxWidth:400, borderRadius: 24}} onClick={e=>e.stopPropagation()}>
                <h3 style={{...s.modalTitle, color: plan?.color || "#FF6B35"}}>{curExData.name}</h3>
                <div style={{fontSize:14,color:"#aaa",lineHeight:1.6,margin:"20px 0"}}>{curExData.description || "Keine Anleitung verfügbar."}</div>
                <MuscleBodyMap muscles={(library?.find(l=>l.name===curExData.name)?.muscles)||curExData.muscles||[]}/>
                <button style={{...s.primaryBtn, width: "100%"}} onClick={()=>setShowInfo(false)}>Verstanden</button>
              </div>
            </div>
          )}

          {curExData.trackGPS && (() => {
              const dist = parseFloat(curSets[0]?.km || 0);
              const path = gpsData[curEx]?.path || [];
              const elapsedSecs = path.length > 0 ? Math.floor((Date.now() - path[0].t) / 1000) : 0;
              const parts = String(curExData.targetPace || "").split(':');
              const targetSecs = parts.length===2 ? (parseInt(parts[0])*60 + parseInt(parts[1])) || 0 : 0;
              const mmss = (sec) => { const a = Math.abs(Math.round(sec)); return `${Math.floor(a/60)}:${String(a%60).padStart(2,'0')}`; };
              const avgPace = dist > 0.05 ? elapsedSecs / dist : 0;          // Sek. pro km
              const ready = targetSecs > 0 && dist > 0.05;
              const totalDelta = ready ? dist * targetSecs - elapsedSecs : 0;  // + = schneller als Plan
              const perKm = ready ? targetSecs - avgPace : 0;                  // + = schneller pro km
              const ahead = totalDelta >= 0;
              const col = !ready ? "#888" : ahead ? "#06D6A0" : "#EF476F";
              const sgn = v => v >= 0 ? "−" : "+";
              const box = {flex:1, background:"rgba(255,255,255,0.04)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:12, padding:"10px 6px"};
              const lbl = {fontSize:10, color:"#777", fontWeight:800, textTransform:"uppercase", letterSpacing:0.6, marginBottom:3};
              if (!targetSecs) return (
                <div style={{fontSize:12, color:"#777", textAlign:"center", marginBottom:16}}>Tipp: Im Plan eine Ziel-Pace hinterlegen, dann siehst du hier, ob du vor oder hinter deinem Ziel liegst.</div>
              );
              return (
                <div style={{position:"relative", overflow:"hidden", background:`linear-gradient(160deg, ${col}14, rgba(255,255,255,0.02) 60%)`, border:`1px solid ${col}40`, borderRadius:18, padding:16, marginBottom:16, textAlign:"center"}}>
                  <div style={{display:"inline-flex", alignItems:"center", gap:6, padding:"4px 10px", borderRadius:20, background:col+"20", color:col, fontSize:11, fontWeight:900, textTransform:"uppercase", letterSpacing:0.8, marginBottom:8}}>
                    {!ready ? "Warte auf GPS…" : ahead ? "▲ Vor dem Ziel" : "▼ Hinter dem Ziel"}
                  </div>
                  <div style={{fontSize:44, fontWeight:900, color:col, lineHeight:1, fontVariantNumeric:"tabular-nums"}}>{ready ? sgn(totalDelta) + mmss(totalDelta) : "–:––"}</div>
                  <div style={{fontSize:11, color:"#888", fontWeight:700, marginTop:4, marginBottom:14}}>Gesamt-Abweichung</div>
                  <div style={{display:"flex", gap:8}}>
                    <div style={box}><div style={lbl}>Ziel</div><div style={{fontSize:18, fontWeight:900, color:"#F0EDE8"}}>{mmss(targetSecs)}<span style={{fontSize:10, color:"#777"}}> /km</span></div></div>
                    <div style={box}><div style={lbl}>Dein Ø</div><div style={{fontSize:18, fontWeight:900, color:"#A78BFA"}}>{avgPace ? mmss(avgPace) : "–:––"}<span style={{fontSize:10, color:"#777"}}> /km</span></div></div>
                    <div style={box}><div style={lbl}>Pro km</div><div style={{fontSize:18, fontWeight:900, color:col}}>{ready ? sgn(perKm) + mmss(perKm) : "–:––"}</div></div>
                  </div>
                </div>
              );
          })()}


          {exercises.length > 1 && (
            <div style={{display:"flex",justifyContent:"center",gap:5,marginBottom:12}}>
              {exercises.map((_,i) => <div key={i} onClick={()=>setCurEx(i)} style={{height:6,width:i===curEx?20:6,borderRadius:3,background:i===curEx?"#FF6B35":i<curEx?"#FF6B3555":"rgba(255,255,255,0.12)",transition:"all .25s",cursor:"pointer"}}/>)}
            </div>
          )}
          {!hiitMode && !curExData.trackGPS && (
             <div style={{marginBottom:15,borderBottom:"1px solid #1E1E24",paddingBottom:10,display:"flex",justifyContent:"space-between",fontSize:11,fontWeight:800,color:"#fff"}}>

                <span>
                   Satz <span>{(() => {
                      const tSetsNum = parseInt(totalSets) || 1;
                      if (!repeatRounds) return curSets.filter(s=>s.done).length + 1;
                      const setsInThisRound = curSets.slice((curRound-1)*tSetsNum, curRound*tSetsNum);
                      return setsInThisRound.filter(s=>s.done).length + 1;
                   })()}</span> / <span>{repeatRounds ? (parseInt(totalSets)||1) : curSets.length}</span>
                </span>
                <span>{repeatRounds ? <span>Durchgang {curRound}</span> : ""}</span>
                <span>Übung <span>{curEx+1}</span> / <span>{exercises.length}</span></span>
             </div>
          )}

          {curSets.length > 0 && !hiitMode && !curExData.trackGPS && (
            <>
              <VoiceSetButton notify={notify} onResult={(p) => {
                if (p.next) { goNext(); return; }
                const tS = parseInt(totalSets) || 1;
                const offs = repeatRounds ? (curRound-1)*tS : 0;
                const loc = curSets.findIndex(x => !x.done);
                const si = offs + (loc === -1 ? Math.max(0, curSets.length - 1) : loc);
                if (p.weight) updSet(curEx, si, "weight", p.weight);
                if (p.reps) updSet(curEx, si, "reps", p.reps);
                if (p.done && loc !== -1) setTimeout(() => toggleSetDone(curEx, si), 50);
                notify(`Satz ${si - offs + 1}: ${p.weight ? p.weight + " kg" : ""}${p.weight && p.reps ? " × " : ""}${p.reps ? p.reps + " Wdh." : ""}${p.done ? " ✓" : ""}`);
              }}/>

              {!repeatRounds ? (
                // Normal Mode: Show all sets
                curSets.map((set, si) => (
                  <div key={si} className={set.done?"setDoneFx":""} style={{display:"grid", gridTemplateColumns: `34px minmax(0,1fr) 40px`, gap:10, alignItems:"center", marginBottom:12, background: set.done?"#06D6A020":"#0D0D0F", padding:12, borderRadius:14, border:`1px solid ${set.done?"#06D6A088":"#1E1E24"}`, transition:"background 0.3s, border-color 0.3s"}}>
                    <div style={{...s.setN, background:set.done?"#06D6A0":"#1F1F24", color:set.done?"#000":"#666"}}>{si+1}</div>
                    
                    <div style={{display: "flex", gap: 8, flex: 1, flexWrap: "wrap"}}>
                      {getExFields(curExData).map(f => renderSetField(si, set, f))}
                    </div>

                    {curSets.length > 1 && (
                      <button className={set.done?"checkPop":""} style={{background:set.done?"#06D6A0":"transparent", border:`2px solid ${set.done?"#06D6A0":"#2A2A30"}`, color:set.done?"#000":"#06D6A0", borderRadius:8, height:34, transition:"all 0.2s", display: "flex", alignItems: "center", justifyContent: "center"}} onClick={()=>toggleSetDone(curEx, si)}>{IC.check}</button>
                    )}
                  </div>
                ))
              ) : (
                // Multi-Round Mode: Show ONLY sets of current round
                (() => {
                  const safeTotalSets = parseInt(totalSets) || 1;
                  const roundSetsItems = [];
                  for(let i=0; i < safeTotalSets; i++) {
                     const siGlobal = (curRound-1)*safeTotalSets + i;
                     // Robust local state lookup with fallback
                     const set = (sets[curEx] && sets[curEx][siGlobal]) 
                        ? sets[curEx][siGlobal] 
                        : {reps: exercises[curEx]?.reps || "", weight: exercises[curEx]?.weight || "", done:false};
                     
                     roundSetsItems.push({siGlobal, set});
                  }
                  return roundSetsItems.map(({siGlobal, set}) => (
                    <div key={`${curRound}-${siGlobal}`} className={set.done?"setDoneFx":""} style={{
                      display:"grid", 
                      gridTemplateColumns: safeTotalSets > 1 ? "34px minmax(0,1fr) 40px" : "34px minmax(0,1fr)", 
                      gap:10, 
                      alignItems:"center", 
                      marginBottom:12, 
                      background: set.done ? "rgba(6, 214, 160, 0.25)" : "#0D0D0F", 
                      padding:12, 
                      borderRadius:14, 
                      border: `1px solid ${set.done ? "#06D6A0" : "#1E1E24"}`,
                      boxShadow: set.done ? "0 0 15px rgba(6, 214, 160, 0.15)" : "none",
                      transition: "all 0.2s ease"
                    }}>
                      <div style={{...s.setN, background:set.done?"#06D6A0":"#1F1F24", color:set.done?"#000":"#666"}}>{siGlobal+1}</div>
                      
                      <div style={{display: "flex", gap: 8, flex: 1, flexWrap: "wrap"}}>
                        {getExFields(curExData).map(f => renderSetField(siGlobal, set, f))}
                      </div>

                      {safeTotalSets > 1 && (
                        <button className={set.done?"checkPop":""} style={{
                          background: set.done ? "#06D6A0" : "transparent", 
                          border: `2px solid ${set.done ? "#06D6A0" : "#2A2A30"}`, 
                          color: set.done ? "#000" : "#06D6A0", 
                          borderRadius: 8, 
                          height: 34, 
                          display: "flex", 
                          alignItems: "center", 
                          justifyContent: "center",
                          transition: "all 0.2s ease"
                        }} onClick={()=>toggleSetDone(curEx, siGlobal)}>{IC.check}</button>
                      )}
                    </div>
                  ));
                })()
              )}
            </>
          )}

          <div style={{display:"flex", gap:10, marginTop:22, alignItems: "center"}}>
            <button className="wkBtn wkBtn-ghost" style={{width: 54, flexShrink: 0, padding: 0}} onClick={() => {
              if (curEx > 0) setCurEx(i => i - 1);
              else notify("Erste Übung erreicht", "info");
            }} title="Zurück">{IC.arrowLeft}</button>

            <div style={{flex: 1, display: "flex", gap: 10}}>
              {!hiitMode && (
                (() => {
                  const tSetsNum = parseInt(totalSets) || 1;
                  const tRoundsNum = parseInt(totalRounds) || 1;
                  const setsInViewArray = (sets[curEx] || []).slice(repeatRounds?(curRound-1)*tSetsNum : 0, repeatRounds?curRound*tSetsNum : (sets[curEx]||[]).length);

                  const allDone = setsInViewArray.length > 0 && setsInViewArray.every(s => s.done);
                  const showFinishSet = !allDone && setsInViewArray.length > 0;
                  const isLast = (curEx >= exercises.length - 1) && (!repeatRounds || curRound >= tRoundsNum);

                  return (
                    <div style={{display: "flex", gap: 10, width: "100%"}}>
                      {showFinishSet && (
                        <button className="wkBtn wkBtn-done" style={{flex: 1.4}}
                          onClick={() => {
                            const idx = repeatRounds ? (curRound-1)*tSetsNum : 0;
                            const targetIdx = setsInViewArray.findIndex(s => !s.done);
                            const finalSi = targetIdx === -1 ? idx : (repeatRounds ? idx + targetIdx : targetIdx);
                            toggleSetDone(curEx, finalSi);
                          }}
                        >
                          {IC.check} {setsInViewArray.length > 1 ? "Satz fertig" : "Fertig"}
                        </button>
                      )}
                      <button className={"wkBtn " + (showFinishSet ? "wkBtn-ghost" : "wkBtn-next")} style={{flex: 1, whiteSpace: "nowrap", padding: "0 10px", ...(showFinishSet ? {color: "#FF6B35", borderColor: "rgba(255,107,53,0.35)", background: "rgba(255,107,53,0.08)"} : {})}} onClick={goNext}>
                        {isLast ? (showFinishSet ? "Ende" : "Training abschließen") : "Weiter"} <span style={{fontSize:15,lineHeight:1}}>{isLast ? "🏁" : "→"}</span>
                      </button>
                    </div>
                  );
                })()
              )}

              {hiitMode && (
                 <button className="wkBtn wkBtn-hiit" style={{flex: 1}} onClick={goNext}>
                   Überspringen <span style={{fontSize:16}}>→</span>
                 </button>
              )}
            </div>
          </div>
          <button className="wkBtn wkBtn-quit" style={{width:"100%",marginTop:14}} onClick={()=>setShowEndModal(true)}>
            <span style={{width:10,height:10,borderRadius:2,background:"#EF476F",display:"inline-block"}}/> Training beenden
          </button>
        </div>}

        {hiitConfig && (
          <div style={s.overlay2} onClick={()=>setHiitConfig(null)}>
            <div style={{...s.modal, maxWidth:360, padding:25, textAlign:"center"}} onClick={e=>e.stopPropagation()}>
              <h3 style={s.modalTitle}>HIIT Timer</h3>
              <HiitTimer duration={hiitConfig.duration} onFinish={()=>{hiitConfig.onFinish(); setHiitConfig(null);}} isMobile={isMobile}/>
              <button style={{...s.secBtn, marginTop:20, width:"100%"}} onClick={()=>setHiitConfig(null)}>Abbrechen</button>
            </div>
          </div>
        )}

        {showEndModal && ReactDOM.createPortal((() => {
          const allSets = Object.values(sets || {}).flat().filter(Boolean);
          const doneSets = allSets.filter(x => x.done).length;
          const vol = allSets.filter(x => x.done).reduce((a,x) => a + (parseFloat(x.weight)||0)*(parseFloat(x.reps)||0), 0);
          const pct = allSets.length ? Math.round(doneSets / allSets.length * 100) : 0;
          const mm = Math.floor(timer/60), ss = timer%60;
          const stat = (v,l,c) => (
            <div style={{flex:1,background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:14,padding:"12px 6px"}}>
              <div style={{fontSize:19,fontWeight:900,color:c,letterSpacing:"-0.3px"}}>{v}</div>
              <div style={{fontSize:10,color:"#777",fontWeight:700,textTransform:"uppercase",letterSpacing:0.6,marginTop:2}}>{l}</div>
            </div>
          );
          return (
          <div style={{...s.overlay2, zIndex: 1000, alignItems: isMobile ? "flex-end" : "center", background:"rgba(0,0,0,0.6)", backdropFilter:"blur(6px)", WebkitBackdropFilter:"blur(6px)"}} onClick={()=>setShowEndModal(false)}>
            <div className="wkSheet" style={{width:"100%", maxWidth:420, padding:"14px 22px calc(22px + env(safe-area-inset-bottom))", borderRadius: isMobile ? "28px 28px 0 0" : 28, textAlign:"center", background:"linear-gradient(180deg,rgba(26,26,32,0.98),rgba(14,14,18,0.98))", border:"1px solid rgba(255,255,255,0.09)", boxShadow:"0 -20px 60px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.08)", position:"relative", overflow:"hidden"}} onClick={e=>e.stopPropagation()}>
              <div style={{position:"absolute",top:-80,left:"50%",transform:"translateX(-50%)",width:260,height:160,borderRadius:"50%",background:"#FF6B35",opacity:0.1,filter:"blur(50px)",pointerEvents:"none"}}/>
              {isMobile && <div style={{width:40,height:4,borderRadius:2,background:"rgba(255,255,255,0.18)",margin:"0 auto 18px"}}/>}
              <div style={{position:"relative",width:76,height:76,margin:"4px auto 14px"}}>
                <svg width="76" height="76" viewBox="0 0 76 76" style={{transform:"rotate(-90deg)"}}>
                  <defs><linearGradient id="wkEndG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF7A45"/><stop offset="1" stopColor="#06D6A0"/></linearGradient></defs>
                  <circle cx="38" cy="38" r="32" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="6"/>
                  <circle cx="38" cy="38" r="32" fill="none" stroke="url(#wkEndG)" strokeWidth="6" strokeLinecap="round" strokeDasharray={2*Math.PI*32} strokeDashoffset={2*Math.PI*32*(1-pct/100)} style={{transition:"stroke-dashoffset .8s ease"}}/>
                </svg>
                <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:900,color:"#F0EDE8"}}>{pct}%</div>
              </div>
              <h3 style={{fontSize:22,fontWeight:900,color:"#F0EDE8",margin:"0 0 6px",letterSpacing:"-0.4px"}}>Training beenden?</h3>
              <p style={{fontSize:13.5,color:"#8A8A92",margin:"0 0 18px",lineHeight:1.5}}>{doneSets>0 ? "Starke Arbeit bis hier – willst du deinen Fortschritt sichern?" : "Du hast noch keinen Satz abgeschlossen."}</p>
              <div style={{display:"flex",gap:8,marginBottom:20}}>
                {stat(`${String(mm).padStart(2,"0")}:${String(ss).padStart(2,"0")}`,"Dauer","#FF6B35")}
                {stat(`${doneSets}/${allSets.length}`,"Sätze","#06D6A0")}
                {stat(vol>=1000?`${(vol/1000).toFixed(1)}t`:`${Math.round(vol)}kg`,"Volumen","#4CC9F0")}
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                <button className="wkBtn wkBtn-done" style={{width:"100%"}} onClick={save}>{IC.check} Speichern & beenden</button>
                <button className="wkBtn wkBtn-ghost" style={{width:"100%"}} onClick={()=>setShowEndModal(false)}>Weiter trainieren</button>
                <button className="wkBtn wkBtn-danger" style={{width:"100%",height:46,fontSize:13}} onClick={()=>{setStep(1); setTimer(0); setRunning(false); setShowEndModal(false); setActiveWorkout(null); notify("Training verworfen", "info");}}>{IC.x} Verwerfen</button>
              </div>
            </div>
          </div>);
        })(), document.body
        )}
      </div>}

      {step===3 && <div className="fadeIn">
        <div style={{position:"relative",overflow:"hidden",background:"linear-gradient(160deg,rgba(6,214,160,0.12) 0%,rgba(6,214,160,0.03) 45%,rgba(13,13,15,0.6) 100%)",border:"1px solid rgba(6,214,160,0.3)",borderRadius:22,padding:"32px 20px 26px",textAlign:"center",marginBottom:20,boxShadow:"inset 0 1px 1px rgba(6,214,160,0.2), 0 12px 40px rgba(0,0,0,0.4)"}}>
          <div style={{position:"absolute",top:-60,left:"50%",transform:"translateX(-50%)",width:220,height:140,borderRadius:"50%",background:"#06D6A0",opacity:0.12,filter:"blur(40px)",pointerEvents:"none"}}/>
          <div style={{width:72,height:72,margin:"0 auto 14px",borderRadius:"50%",background:"linear-gradient(135deg,rgba(6,214,160,0.25),rgba(6,214,160,0.08))",border:"1px solid rgba(6,214,160,0.4)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:34,boxShadow:"0 0 30px rgba(6,214,160,0.3)"}}>🏆</div>
          <div style={{fontFamily:"'DM Sans',sans-serif",fontSize:30,fontWeight:900,color:"#06D6A0",marginBottom:6,letterSpacing:"-0.5px",textShadow:"0 0 30px rgba(6,214,160,0.4)"}}>Geschafft! 🎉</div>
          <div style={{fontSize:13,color:"#888",marginBottom:20}}>Starke Leistung – Training abgeschlossen</div>
          <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}>
            {[[fmtTimer(timer),"Dauer","#FF6B35"],[exercises.length,"Übungen","#00D9C0"],[Object.values(sets).reduce((a,arr)=>a+(arr||[]).filter(x=>x.done).length,0)||Object.values(sets).reduce((a,arr)=>a+(arr||[]).length,0),"Sätze","#A78BFA"]].map(([v,l,c])=>(
              <div key={l} style={{minWidth:86,padding:"12px 16px",background:"rgba(255,255,255,0.04)",border:`1px solid ${c}30`,borderRadius:14,backdropFilter:"blur(10px)",WebkitBackdropFilter:"blur(10px)"}}>
                <div style={{fontFamily:"'DM Sans',sans-serif",fontSize:19,fontWeight:900,color:c,lineHeight:1}}>{v}</div>
                <div style={{fontSize:9,fontWeight:800,color:"#666",marginTop:5,textTransform:"uppercase",letterSpacing:0.5}}>{l}</div>
              </div>
            ))}
          </div>
        </div>
        {(() => {
          const volOf = exs => (exs||[]).reduce((a,e)=>a+(e.sets||[]).reduce((b,x)=>b+(parseFloat(x.weight)||0)*(parseFloat(x.reps)||0),0),0);
          const curVol = Object.values(sets||{}).flat().filter(x=>x&&x.done).reduce((b,x)=>b+(parseFloat(x.weight)||0)*(parseFloat(x.reps)||0),0);
          const prevW = (data.workouts||[]).find(w => String(w.planId) === String(planId));
          const prevVol = prevW ? volOf(prevW.exercises) : 0;
          const diff = prevVol > 0 ? Math.round((curVol - prevVol) / prevVol * 100) : null;
          const doneSets = Object.values(sets||{}).flat().filter(x=>x&&x.done).length;
          const shareImg = async () => {
            const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const g = c.getContext("2d");
            const bg = g.createLinearGradient(0,0,0,1350); bg.addColorStop(0,"#1A1A22"); bg.addColorStop(1,"#0D0D0F"); g.fillStyle = bg; g.fillRect(0,0,1080,1350);
            const glow = g.createRadialGradient(540,260,0,540,260,520); glow.addColorStop(0,"rgba(255,107,53,0.35)"); glow.addColorStop(1,"rgba(255,107,53,0)"); g.fillStyle = glow; g.fillRect(0,0,1080,800);
            g.textAlign = "center"; g.fillStyle = "#FF6B35"; g.font = "900 54px 'DM Sans',sans-serif"; g.fillText("FITFORGE", 540, 150);
            g.fillStyle = "#F0EDE8"; g.font = "900 96px 'DM Sans',sans-serif"; g.fillText("Workout done 💪", 540, 330);
            g.fillStyle = "#888"; g.font = "600 44px 'DM Sans',sans-serif"; g.fillText((plan?.name || "Training") + " · " + new Date().toLocaleDateString("de-DE"), 540, 410);
            const tiles = [[fmtTimer(timer),"DAUER","#FF6B35"],[String(doneSets),"SÄTZE","#A78BFA"],[curVol>=1000?(curVol/1000).toFixed(1)+" t":Math.round(curVol)+" kg","VOLUMEN","#4CC9F0"],[diff!==null?(diff>=0?"+":"")+diff+" %":String(exercises.length),diff!==null?"VS. LETZTES MAL":"ÜBUNGEN",diff!==null&&diff<0?"#EF476F":"#06D6A0"]];
            tiles.forEach(([v,l,col],i) => {
              const x = 90 + (i%2)*470, y = 520 + Math.floor(i/2)*330;
              g.fillStyle = "rgba(255,255,255,0.05)"; g.strokeStyle = col + "66"; g.lineWidth = 3;
              g.beginPath(); g.roundRect ? g.roundRect(x,y,430,290,40) : g.rect(x,y,430,290); g.fill(); g.stroke();
              g.fillStyle = col; g.font = "900 96px 'DM Sans',sans-serif"; g.fillText(v, x+215, y+165);
              g.fillStyle = "#999"; g.font = "800 32px 'DM Sans',sans-serif"; g.fillText(l, x+215, y+235);
            });
            const blob = await new Promise(r => c.toBlob(r, "image/png"));
            const file = new File([blob], "fitforge-workout.png", { type: "image/png" });
            if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: "FitForge Workout" }); } catch (e) {} }
            else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "fitforge-workout.png"; a.click(); }
          };
          return (<>
            {diff !== null && (
              <div style={{display:"flex",alignItems:"center",gap:12,padding:"14px 16px",marginBottom:14,borderRadius:16,background:diff>=0?"rgba(6,214,160,0.08)":"rgba(239,71,111,0.08)",border:`1px solid ${diff>=0?"rgba(6,214,160,0.3)":"rgba(239,71,111,0.3)"}`}}>
                <div style={{fontSize:26}}>{diff>=0?"📈":"📉"}</div>
                <div style={{flex:1}}>
                  <div style={{fontSize:20,fontWeight:900,color:diff>=0?"#06D6A0":"#EF476F"}}>{diff>=0?"+":""}{diff} % Volumen</div>
                  <div style={{fontSize:12,color:"#888"}}>im Vergleich zum letzten Mal ({prevVol>=1000?(prevVol/1000).toFixed(1)+" t":Math.round(prevVol)+" kg"})</div>
                </div>
              </div>
            )}
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              <button className="wkBtn wkBtn-done" style={{width:"100%"}} onClick={save}>{IC.check} Training speichern</button>
              <div style={{display:"flex",gap:10}}>
                <button className="wkBtn wkBtn-ghost" style={{flex:1}} onClick={shareImg}>📸 Teilen</button>
                <button className="wkBtn wkBtn-danger" style={{flex:1}} onClick={()=>{if(window.confirm("Möchtest du das Training wirklich verwerfen?")) {setStep(1); setTimer(0); setRunning(false); setActiveWorkout(null); notify("Training verworfen", "info");}}}>{IC.x} Verwerfen</button>
              </div>
            </div>
          </>);
        })()}
      </div>}
    </div>
  </div>);
}
