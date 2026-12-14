import { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity, ArrowUpRight, ScanLine, Wrench, LayoutDashboard, History,
  Settings2, UploadCloud, Image as ImageIcon, ShieldCheck, Zap, Search,
  FileText, ChevronRight, X, Sparkles, CircleHelp, Menu
} from "lucide-react";

type Scan = { id: string; name: string; date: string; status: string; risk: string };
const starterScans: Scan[] = [
  { id: "FX-2048", name: "Gear assembly", date: "Today · 10:42 AM", status: "Completed", risk: "Medium" },
  { id: "FX-2047", name: "Pump housing", date: "Yesterday · 4:18 PM", status: "Completed", risk: "Low" },
  { id: "FX-2046", name: "Circuit board", date: "Dec 11 · 2:06 PM", status: "Review", risk: "High" }
];

export default function App() {
  const [active, setActive] = useState("Overview");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scans, setScans] = useState<Scan[]>(() => {
    try { return JSON.parse(localStorage.getItem("fixlens-scans") || "null") || starterScans; }
    catch { return starterScans; }
  });
  const inputRef = useRef<HTMLInputElement>(null);

  const nav = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "AI Scanner", icon: ScanLine },
    { label: "Repair Assistant", icon: Wrench },
    { label: "Scan History", icon: History }
  ];

  const chooseFile = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) { alert("Please select an image file."); return; }
    if (f.size > 10 * 1024 * 1024) { alert("Please choose an image smaller than 10 MB."); return; }
    setFile(f); setPreview(URL.createObjectURL(f)); setResult(false); setActive("AI Scanner");
  };

  const runDemo = () => {
    if (!file) return;
    setAnalyzing(true); setResult(false);
    window.setTimeout(() => {
      const next: Scan = {
        id: `FX-${Math.floor(2050 + Math.random() * 7000)}`,
        name: file.name,
        date: new Date().toLocaleString(),
        status: "Demo result",
        risk: "Needs review"
      };
      const updated = [next, ...scans].slice(0, 20);
      setScans(updated);
      localStorage.setItem("fixlens-scans", JSON.stringify(updated));
      setAnalyzing(false); setResult(true);
    }, 1300);
  };

  const stats = useMemo(() => [
    { label: "Total scans", value: scans.length.toString(), delta: "Saved in this browser", icon: ScanLine },
    { label: "Reports generated", value: result ? "1" : "0", delta: "Demo workspace", icon: FileText },
    { label: "System status", value: "Ready", delta: "AI provider not connected", icon: Activity }
  ], [scans.length, result]);

  const pageTitle = active === "Overview" ? "Good to see you." : active;
  const pageSub = active === "Overview"
    ? "Your visual diagnostics workspace is ready."
    : active === "AI Scanner"
    ? "Upload an image to begin a visual inspection."
    : active === "Repair Assistant"
    ? "Turn inspection findings into clear next steps."
    : "Review the scans saved in this browser.";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><ScanLine size={21}/></div>
          <div><strong>fixlens<span>ai</span></strong><small>VISUAL INTELLIGENCE</small></div>
          <button className="mobile-close icon-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X/></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {nav.map(item => {
            const Icon = item.icon;
            return <button key={item.label} className={`nav-item ${active === item.label ? "selected" : ""}`} onClick={() => { setActive(item.label); setMobileOpen(false); }}>
              <Icon size={18}/><span>{item.label}</span>{active === item.label && <i/>}
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon"><Zap size={16}/></div>
            <div><b>Starter workspace</b><small>Free development mode</small></div>
          </div>
          <button className="nav-item"><Settings2 size={18}/><span>Settings</span></button>
          <button className="nav-item"><CircleHelp size={18}/><span>Help center</span></button>
          <div className="profile"><div className="avatar">F</div><div><b>FixLens User</b><small>Local workspace</small></div><span className="online-dot"/></div>
        </div>
      </aside>

      {mobileOpen && <button className="scrim" onClick={() => setMobileOpen(false)} aria-label="Close navigation"/>}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-btn" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu/></button>
          <div className="crumb">Workspace <ChevronRight size={14}/> <b>{active}</b></div>
          <div className="top-actions"><div className="status-pill"><span/> SYSTEM OPERATIONAL</div><button className="help-btn"><CircleHelp size={16}/> Help</button></div>
        </header>

        <div className="content">
          <motion.div className="page-heading" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}>
            <div><div className="eyebrow"><span className="eyebrow-line"/> FIXLENS CONTROL CENTER</div><h1>{pageTitle}</h1><p>{pageSub}</p></div>
            <button className="primary-btn" onClick={() => setActive("AI Scanner")}><ScanLine size={17}/> New scan <ArrowUpRight size={16}/></button>
          </motion.div>

          {active === "Overview" && <>
            <section className="hero-panel">
              <div className="hero-copy">
                <div className="hero-chip"><Sparkles size={13}/> YOUR AI WORKSPACE</div>
                <h2>See the problem.<br/><em>Understand the fix.</em></h2>
                <p>Bring visual inspections, intelligent insights, and repair workflows into one focused workspace.</p>
                <button className="hero-btn" onClick={() => setActive("AI Scanner")}>Start an inspection <ArrowUpRight size={16}/></button>
              </div>
              <div className="orb-scene" aria-hidden="true">
                <div className="orb-ring ring-one"/><div className="orb-ring ring-two"/><div className="orb-ring ring-three"/>
                <div className="orb-core"><ScanLine size={48}/></div>
                <div className="float-tag tag-a"><span className="tiny-dot"/> VISION ENGINE</div>
                <div className="float-tag tag-b"><Activity size={13}/> ANALYSIS READY</div>
                <div className="crosshair cross-a">+</div><div className="crosshair cross-b">+</div>
              </div>
              <div className="hero-gridline"/>
            </section>

            <div className="section-head"><div><h3>Workspace overview</h3><p>A quick look at your inspection activity.</p></div><span className="muted-label">LOCAL DEMO DATA</span></div>
            <div className="stats-grid">{stats.map((s,i)=>{const Icon=s.icon;return <motion.div className="stat-card" key={s.label} initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{delay:i*.07}}><div className="stat-top"><span>{s.label}</span><Icon size={18}/></div><strong>{s.value}</strong><small>{s.delta}</small></motion.div>})}</div>

            <div className="two-col">
              <section className="panel quick-panel">
                <div className="panel-head"><div><h3>Start with an image</h3><p>Upload a photo for visual inspection.</p></div><div className="panel-icon"><UploadCloud size={19}/></div></div>
                <button className="dropzone compact-drop" onClick={() => inputRef.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();chooseFile(e.dataTransfer.files[0]);}}>
                  <div className="upload-icon"><UploadCloud size={22}/></div><b>Drop an image here or <span>browse files</span></b><small>JPG, PNG, WEBP · Up to 10 MB</small>
                </button>
                <input ref={inputRef} type="file" accept="image/*" hidden onChange={e=>chooseFile(e.target.files?.[0])}/>
                <button className="text-link" onClick={() => setActive("AI Scanner")}>Open scanner <ArrowUpRight size={14}/></button>
              </section>
              <section className="panel activity-panel">
                <div className="panel-head"><div><h3>Recent activity</h3><p>Your latest inspection records.</p></div><button className="subtle-btn" onClick={() => setActive("Scan History")}>View all <ArrowUpRight size={14}/></button></div>
                <ScanRows scans={scans.slice(0,3)}/>
              </section>
            </div>
          </>}

          {active === "AI Scanner" && <section className="panel scanner-panel">
            <div className="panel-head"><div><h3>Visual inspection</h3><p>Choose a clear image of the item you want to inspect.</p></div><div className="panel-icon"><ScanLine size={19}/></div></div>
            {!preview ? <button className="dropzone large-drop" onClick={() => inputRef.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();chooseFile(e.dataTransfer.files[0]);}}>
              <div className="upload-icon big"><UploadCloud size={28}/></div><b>Drag and drop your image</b><span>or click to browse your device</span><small>PNG, JPG or WEBP · Maximum file size 10 MB</small>
            </button> : <div className="preview-layout"><div className="preview-image"><img src={preview} alt="Selected inspection preview"/><button className="remove-image" onClick={()=>{setFile(null);setPreview("");setResult(false);}}><X size={15}/> Remove</button></div><div className="file-details"><div className="eyebrow">IMAGE SELECTED</div><h4>{file?.name}</h4><p>{file ? `${(file.size/1024/1024).toFixed(2)} MB · ${file.type}` : ""}</p><div className="file-ready"><ShieldCheck size={16}/> Image passed basic upload checks</div><button className="primary-btn full-btn" disabled={analyzing} onClick={runDemo}>{analyzing ? "Preparing demo analysis…" : "Run demo inspection"} <ArrowUpRight size={16}/></button><small className="disclaimer">Demo mode only. Connect a vision AI provider in a later phase for real analysis.</small></div></div>}
            <input ref={inputRef} type="file" accept="image/*" hidden onChange={e=>chooseFile(e.target.files?.[0])}/>
            <AnimatePresence>{analyzing && <motion.div className="analysis-loading" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><div className="loading-bar"/><span><Activity size={15}/> Preparing a sample report…</span></motion.div>}</AnimatePresence>
            {result && <motion.div className="demo-result" initial={{opacity:0,y:10}} animate={{opacity:1,y:0}}><div className="result-heading"><div><div className="eyebrow">SAMPLE OUTPUT · NOT AI DIAGNOSIS</div><h3>Demo inspection report</h3></div><span className="demo-badge">DEMO</span></div><div className="result-grid"><div><small>Inspection status</small><b>Manual review recommended</b></div><div><small>Visual risk</small><b>Unverified</b></div><div><small>Next step</small><b>Connect vision AI</b></div></div><p className="result-note">This is placeholder output to demonstrate the report workflow. It does not interpret the uploaded image or identify a real fault.</p></motion.div>}
          </section>}

          {active === "Repair Assistant" && <section className="panel assistant-panel"><div className="assistant-intro"><div className="assistant-symbol"><Wrench size={26}/></div><div><div className="eyebrow">GUIDED REPAIR WORKSPACE</div><h2>Repair Assistant</h2><p>Use inspection findings to organize safe next steps.</p></div></div><div className="notice"><ShieldCheck size={18}/><div><b>Safety first</b><p>Disconnect power before inspecting electrical equipment. For hazardous, pressurized, or high-voltage systems, consult a qualified technician.</p></div></div><div className="assistant-empty"><div className="empty-icon"><Search size={23}/></div><h3>No inspection report selected</h3><p>Run an image inspection first. Your report can be used as context for repair guidance once the AI service is connected.</p><button className="primary-btn" onClick={()=>setActive("AI Scanner")}>Open AI Scanner <ArrowUpRight size={15}/></button></div></section>}

          {active === "Scan History" && <section className="panel history-panel"><div className="panel-head"><div><h3>Inspection history</h3><p>Records stored locally in this browser.</p></div><div className="panel-icon"><History size={19}/></div></div><ScanRows scans={scans}/>{scans.length===0&&<div className="empty-state">No scans saved yet. Start with the AI Scanner.</div>}</section>}
        </div>
        <footer><span>FIXLENS AI <b>·</b> PHASE 1 FOUNDATION</span><span>BUILT FOR CLEARER DECISIONS <Sparkles size={12}/></span></footer>
      </main>
    </div>
  );
}

function ScanRows({scans}:{scans:Scan[]}) {
  return <div className="scan-rows">{scans.map(s=><div className="scan-row" key={s.id}><div className="scan-thumb"><ImageIcon size={17}/></div><div className="scan-info"><b>{s.name}</b><small>{s.id} · {s.date}</small></div><span className={`risk risk-${s.risk.toLowerCase().replace(" ","-")}`}>{s.risk}</span><span className="row-status">{s.status}</span></div>)}</div>;
}