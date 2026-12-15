import { useRef, useState } from "react";
import { Activity, ArrowUpRight, History, Image as ImageIcon, ScanLine, ShieldCheck, UploadCloud, Wrench, LoaderCircle, AlertTriangle, Send, MessageCircle } from "lucide-react";

type Scan = { name: string; date: string; analysis?: string };
type ChatMessage = { role: "user" | "assistant"; text: string };\ntype Findings = {
  assetType?: string;
  visibleCondition?: string;
  issueDetected?: boolean;
  issueTitle?: string;
  severity?: "Low" | "Medium" | "High" | "Unable to assess";
  severityReason?: string;
  evidence?: string[];
  possibleCauses?: string[];
  recommendedActions?: string[];
  professionalHelp?: string;
  safetyNote?: string;
  costEstimate?: { currency?: string; min?: number; max?: number; basis?: string; confidence?: "Low" | "Medium" | "High"; exclusions?: string };
};
export default function App() {
  const input = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState("Overview");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [scans, setScans] = useState<Scan[]>(() => {
    try { return JSON.parse(localStorage.getItem("fixlens-scans") || "[]"); } catch { return []; }
  });
  const [analysis, setAnalysis] = useState("");
  const [findings, setFindings] = useState<Findings | null>(null);
  const [modelUsed, setModelUsed] = useState("");
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);\n  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);\n  const [chatInput, setChatInput] = useState("");\n  const [chatLoading, setChatLoading] = useState(false);\n  const [chatError, setChatError] = useState("");

  const selectFile = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return alert("Choose an image file.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return alert("Choose a JPEG, PNG, or WEBP image.");
    if (f.size > 3 * 1024 * 1024) return alert("Choose an image under 3 MB.");
    setFile(f); setPreview(URL.createObjectURL(f)); setAnalysis(""); setFindings(null); setModelUsed(""); setFallbackUsed(false); setError(""); setPage("AI Scanner");
  };

  const sendRepairMessage = async () => {\n    const message = chatInput.trim();\n    if (!message || chatLoading) return;\n    const nextMessages = [...chatMessages, { role: "user" as const, text: message }];\n    setChatMessages(nextMessages); setChatInput(""); setChatError(""); setChatLoading(true);\n    try {\n      const response = await fetch("/api/repair-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, history: chatMessages.slice(-8), findings }) });\n      const data = await response.json();\n      if (!response.ok) throw new Error(data.error || "The repair assistant could not respond.");\n      setChatMessages([...nextMessages, { role: "assistant", text: String(data.reply || "I could not prepare a response.") }]);\n    } catch (e) { setChatError(e instanceof Error ? e.message : "Please try again."); }\n    finally { setChatLoading(false); }\n  };\n\n  const runAnalysis = async () => {
    if (!file) return;
    setLoading(true); setError(""); setAnalysis(""); setFindings(null); setModelUsed(""); setFallbackUsed(false);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const value = String(reader.result || "");
          resolve(value.split(",")[1] || "");
        };
        reader.onerror = () => reject(new Error("Could not read this image."));
        reader.readAsDataURL(file);
      });
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType: file.type })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Image analysis failed.");
      const report = String(data.analysis || "");
      setAnalysis(report);
      setFindings(data.findings && typeof data.findings === "object" ? data.findings as Findings : null);
      setModelUsed(String(data.model || "Gemini"));
      setFallbackUsed(Boolean(data.fallbackUsed));
      const next = [{ name: file.name, date: new Date().toLocaleString(), analysis: report }, ...scans].slice(0, 20);
      setScans(next);
      localStorage.setItem("fixlens-scans", JSON.stringify(next));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally { setLoading(false); }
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
          <div className="stats"><article><small>Total scans</small><strong>{scans.length}</strong><span>Saved in this browser</span></article><article><small>AI reports</small><strong>{scans.filter(s=>s.analysis).length}</strong><span>Reports saved locally</span></article><article><small>System status</small><strong>Ready</strong><span>Gemini API connection</span></article></div>
          <div className="panel"><h3>Recent activity</h3>{scans.slice(0,4).map((s,i)=><p className="scanrow" key={i}><ImageIcon size={18}/><b>{s.name}</b><small>{s.date}</small></p>)}{!scans.length && <p className="muted">No scans yet. Start by uploading an image.</p>}</div>
        </>}
        {page === "AI Scanner" && <div className="panel"><h3>Visual inspection</h3><p className="muted">Upload a clear image of the item you want to inspect.</p>{!preview ? <button className="drop" onClick={() => input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();selectFile(e.dataTransfer.files[0]);}}><UploadCloud size={34}/><b>Drop an image here or browse</b><small>PNG, JPG, WEBP · Up to 3 MB</small></button> : <div className="preview"><img src={preview} alt="Selected inspection preview"/><div><b>{file?.name}</b><p className="muted">{((file?.size || 0)/1024/1024).toFixed(2)} MB</p><p className="safe"><ShieldCheck size={16}/> Image passed basic upload checks</p><button className="primary" disabled={loading} onClick={runAnalysis}>{loading ? <><LoaderCircle className="spin"/> Analyzing image…</> : <>Analyze with AI <ArrowUpRight size={16}/></>}</button><button className="secondary" disabled={loading} onClick={()=>{setFile(null);setPreview("");setAnalysis("");setFindings(null);setError("");}}>Remove image</button></div></div>}{input && <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>selectFile(e.target.files?.[0])}/>}
          {error && <div className="error"><AlertTriangle size={17}/><span>{error}</span></div>}
          {analysis && <div className="report"><div className="reportTitle"><div><p className="eyebrow">FIXLENS AI · INSPECTION REPORT</p><h3>Inspection findings</h3><small className="muted">Model: {modelUsed}{fallbackUsed ? " · Automatic fallback used" : " · Primary model"}</small></div><button className="primary no-print" onClick={() => window.print()}>Save as PDF <ArrowUpRight size={15}/></button></div>
            {findings ? <div className="findings">
              {preview && <img className="reportImage" src={preview} alt="Inspected item"/>}
              <div className="findingTop"><div><small>INSPECTED ASSET</small><h4>{findings.assetType || "Visual inspection"}</h4></div><div className={`severity severity-${(findings.severity || "Unable to assess").toLowerCase().replace(/ /g, "-")}`}>{findings.severity || "Unable to assess"} severity</div></div>
              <div className="findingBlock"><small>VISIBLE CONDITION</small><p>{findings.visibleCondition || "No description provided."}</p></div>
              <div className="findingBlock"><small>DETECTED ISSUE</small><p><b>{findings.issueTitle || (findings.issueDetected ? "Potential issue detected" : "No clear issue detected")}</b></p></div>
              <div className="findingBlock"><small>SEVERITY REASON</small><p>{findings.severityReason || "The image alone may not be sufficient to assess risk."}</p></div>
              {findings.evidence?.length ? <div className="findingBlock"><small>VISIBLE EVIDENCE</small><ul>{findings.evidence.map((item, i)=><li key={i}>{item}</li>)}</ul></div> : null}
              {findings.possibleCauses?.length ? <div className="findingBlock"><small>POSSIBLE CAUSES · NOT CONFIRMED</small><ul>{findings.possibleCauses.map((item, i)=><li key={i}>{item}</li>)}</ul></div> : null}
              {findings.recommendedActions?.length ? <div className="findingBlock"><small>RECOMMENDED NEXT STEPS</small><ol>{findings.recommendedActions.map((item, i)=><li key={i}>{item}</li>)}</ol></div> : null}
              {findings.professionalHelp && <div className="findingBlock"><small>PROFESSIONAL SUPPORT</small><p>{findings.professionalHelp}</p></div>}
              {findings.safetyNote && <div className="findingSafety"><AlertTriangle size={17}/><p>{findings.safetyNote}</p></div>}
              {findings.costEstimate && <div className="costCard"><div><small>INDICATIVE REPAIR COST · INDIA</small><h4>{findings.costEstimate.min && findings.costEstimate.max ? `₹${findings.costEstimate.min.toLocaleString("en-IN")} – ₹${findings.costEstimate.max.toLocaleString("en-IN")}` : "Not reliably estimable"}</h4><span>Confidence: {findings.costEstimate.confidence || "Low"}</span></div><p>{findings.costEstimate.basis || "An image alone is insufficient to determine a reliable repair cost."}</p>{findings.costEstimate.exclusions && <small>Exclusions: {findings.costEstimate.exclusions}</small>}</div>}
            </div> : <pre>{analysis}</pre>}
            <p className="reportFoot">AI-generated visual guidance can be inaccurate. It is not a substitute for professional inspection.</p></div>}
        </div>}
        {page === "Repair Assistant" && <div className="repairWorkspace">
          <div className="panel repairIntro"><div className="repairIcon"><MessageCircle/></div><div><h3>Interactive Repair Assistant</h3><p className="muted">{findings ? `Context connected: ${findings.assetType || "latest inspection"} · ${findings.severity || "Severity not assessed"} severity` : "No current inspection attached. You can still ask general repair questions."}</p></div></div>
          <div className="notice"><b>Safety first</b><p>For electrical hazards, structural damage, gas leaks, pressurized equipment or vehicle safety systems, stop work and contact a qualified professional. AI guidance cannot replace an on-site inspection.</p></div>
          {!findings && <div className="contextHint"><b>Tip:</b> Run an image inspection first to let the assistant use its findings as context. <button className="textButton" onClick={()=>setPage("AI Scanner")}>Open AI Scanner</button></div>}
          <div className="chatPanel">
            <div className="chatHeader"><div><b>FixLens AI</b><small>Inspection-aware troubleshooting</small></div><span className="onlineDot">● ONLINE</span></div>
            <div className="chatMessages">
              {!chatMessages.length && <div className="chatWelcome"><MessageCircle size={30}/><b>What would you like to understand?</b><p>Ask about possible causes, safe checks, maintenance, or when to contact a technician.</p><div className="suggestions"><button onClick={()=>setChatInput("Explain the inspection findings in simple terms.")}>Explain my findings</button><button onClick={()=>setChatInput("What safe checks can I do next?")}>Safe next checks</button><button onClick={()=>setChatInput("When should I contact a professional?")}>When to call a professional</button></div></div>}
              {chatMessages.map((m,i)=><div className={`chatBubble ${m.role}`} key={i}><small>{m.role === "user" ? "YOU" : "FIXLENS AI"}</small><p>{m.text}</p></div>)}
              {chatLoading && <div className="chatBubble assistant"><small>FIXLENS AI</small><p><LoaderCircle className="spin"/> Preparing guidance…</p></div>}
            </div>
            {chatError && <div className="error">{chatError}</div>}
            <div className="chatComposer"><textarea value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendRepairMessage();}}} placeholder="Ask a repair or troubleshooting question…" maxLength={1500}/><button className="primary" disabled={!chatInput.trim() || chatLoading} onClick={sendRepairMessage}><Send size={16}/> Send</button></div>
            <p className="chatFoot">Avoid sharing passwords, personal data, or sensitive information. Verify important repairs with a qualified technician.</p>
          </div>
        </div>}
        {page === "Scan History" && <div className="panel"><h3>Inspection history</h3>{scans.map((s,i)=><details className="historyItem" key={i}><summary><ImageIcon size={17}/><b>{s.name}</b><small>{s.date}</small></summary>{s.analysis && <pre>{s.analysis}</pre>}</details>)}{!scans.length && <p className="muted">No saved scans yet.</p>}</div>}
      </section>
      <footer>FIXLENS AI · PHASE 2 · GEMINI VISION <span>BUILT FOR CLEARER DECISIONS</span></footer>
    </main>
  </div>;
}