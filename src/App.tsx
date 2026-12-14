import { useRef, useState } from "react";
import { Activity, ArrowUpRight, History, Image as ImageIcon, ScanLine, ShieldCheck, UploadCloud, Wrench } from "lucide-react";

type Scan = { name: string; date: string };
export default function App() {
  const input = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState("Overview");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [scans, setScans] = useState<Scan[]>(() => {
    try { return JSON.parse(localStorage.getItem("fixlens-scans") || "[]"); } catch { return []; }
  });
  const [demo, setDemo] = useState(false);
  const selectFile = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return alert("Choose an image file.");
    if (f.size > 10 * 1024 * 1024) return alert("Image must be under 10 MB.");
    setFile(f); setPreview(URL.createObjectURL(f)); setDemo(false); setPage("AI Scanner");
  };
  const saveDemo = () => {
    if (!file) return;
    const next = [{ name: file.name, date: new Date().toLocaleString() }, ...scans].slice(0, 20);
    setScans(next); localStorage.setItem("fixlens-scans", JSON.stringify(next)); setDemo(true);
  };
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><span className="brandIcon"><ScanLine/></span><div><b>fixlens<span>ai</span></b><small>VISUAL INTELLIGENCE</small></div></div>
      <p className="eyebrow">WORKSPACE</p>
      {["Overview", "AI Scanner", "Repair Assistant", "Scan History"].map((p, i) => <button className={page === p ? "nav active" : "nav"} onClick={() => setPage(p)} key={p}>{[<Activity/>,<ScanLine/>,<Wrench/>,<History/>][i]}{p}</button>)}
      <div className="sideFoot"><b>Starter workspace</b><small>Free development mode</small></div>
    </aside>
    <main>
      <header><span>Workspace / <b>{page}</b></span><label>● SYSTEM READY</label></header>
      <section className="content">
        <div className="heading"><div><p className="eyebrow">FIXLENS CONTROL CENTER</p><h1>{page === "Overview" ? "See the problem." : page}</h1><p className="muted">Visual diagnostics, intelligent insights, and repair workflows.</p></div><button className="primary" onClick={() => setPage("AI Scanner")}>New scan <ArrowUpRight size={16}/></button></div>
        {page === "Overview" && <>
          <div className="hero"><div><span className="chip">✦ YOUR AI WORKSPACE</span><h2>Understand the risk.<br/><em>Fix it smarter.</em></h2><p>Bring visual inspections and repair workflows into one focused workspace.</p><button className="light" onClick={() => setPage("AI Scanner")}>Start an inspection <ArrowUpRight size={16}/></button></div><div className="orb"><ScanLine size={64}/></div></div>
          <div className="stats"><article><small>Total scans</small><strong>{scans.length}</strong><span>Saved in this browser</span></article><article><small>Reports generated</small><strong>{demo ? 1 : 0}</strong><span>Demo workspace</span></article><article><small>System status</small><strong>Ready</strong><span>AI provider not connected</span></article></div>
          <div className="panel"><h3>Recent activity</h3>{scans.slice(0,4).map((s,i)=><p className="scanrow" key={i}><ImageIcon size={18}/><b>{s.name}</b><small>{s.date}</small></p>)}{!scans.length && <p className="muted">No scans yet. Start by uploading an image.</p>}</div>
        </>}
        {page === "AI Scanner" && <div className="panel"><h3>Visual inspection</h3><p className="muted">Upload a clear image of the item you want to inspect.</p>{!preview ? <button className="drop" onClick={() => input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();selectFile(e.dataTransfer.files[0]);}}><UploadCloud size={34}/><b>Drop an image here or browse</b><small>PNG, JPG, WEBP · Up to 10 MB</small></button> : <div className="preview"><img src={preview}/><div><b>{file?.name}</b><p className="muted">{((file?.size || 0)/1024/1024).toFixed(2)} MB</p><p className="safe"><ShieldCheck size={16}/> Image passed basic upload checks</p><button className="primary" onClick={saveDemo}>Create demo report</button><button className="secondary" onClick={()=>{setFile(null);setPreview("");setDemo(false);}}>Remove image</button></div></div>}{demo && <div className="notice"><b>Demo report created.</b><p>This is a workflow demonstration only. It does not analyze the image. Real vision AI will be connected in Phase 2.</p></div>}<input ref={input} hidden type="file" accept="image/*" onChange={e=>selectFile(e.target.files?.[0])}/></div>}
        {page === "Repair Assistant" && <div className="panel"><h3><Wrench/> Repair Assistant</h3><div className="notice"><b>Safety first</b><p>Disconnect power before inspecting electrical equipment. For hazardous, pressurized, or high-voltage systems, contact a qualified technician.</p></div><p className="muted">Run an image inspection first. AI-guided repair recommendations will be enabled after the vision service is integrated.</p><button className="primary" onClick={()=>setPage("AI Scanner")}>Open AI Scanner</button></div>}
        {page === "Scan History" && <div className="panel"><h3>Inspection history</h3>{scans.map((s,i)=><p className="scanrow" key={i}><ImageIcon size={18}/><b>{s.name}</b><small>{s.date}</small></p>)}{!scans.length && <p className="muted">No saved scans yet.</p>}</div>}
      </section>
      <footer>FIXLENS AI · PHASE 1 FOUNDATION <span>BUILT FOR CLEARER DECISIONS</span></footer>
    </main>
  </div>;
}