import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "./lib/supabase";
import { jsPDF } from "jspdf";
import { Activity, ArrowRight, ArrowUpRight, History, Image as ImageIcon, ScanLine, ShieldCheck, UploadCloud, Wrench, LoaderCircle, AlertTriangle, Send, MessageCircle } from "lucide-react";

type Scan = { id?: string; name: string; date: string; analysis?: string; findings?: Findings | null };
type ChatMessage = { role: "user" | "assistant"; text: string };
type Findings = {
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
  const [loading, setLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [cloudBusy, setCloudBusy] = useState(false);
  const [historySearch, setHistorySearch] = useState("");


  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !user) return;
    let cancelled = false;
    setCloudBusy(true);
    supabase.from("inspections").select("id,image_name,created_at,report").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) { setAuthError("Could not load cloud history: " + error.message); setCloudBusy(false); return; }
        const cloudScans = (data || []).map((row: any) => ({ id: row.id, name: row.image_name || row.asset_name || "Inspection", date: new Date(row.created_at).toLocaleString(), analysis: typeof row.report?.analysis === "string" ? row.report.analysis : JSON.stringify(row.report || {}), findings: row.report?.findings && typeof row.report.findings === "object" ? row.report.findings as Findings : null }));
        setScans(cloudScans);
              if (!cancelled) setCloudBusy(false);
      }, (loadError) => {
        if (!cancelled) { setAuthError(loadError instanceof Error ? loadError.message : "Could not load cloud history."); setCloudBusy(false); }
      });
    return () => { cancelled = true; };
  }, [user]);

  const handleAuth = async () => {
    if (!supabase) return;
    setAuthBusy(true); setAuthError(""); setAuthNotice("");
    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: authEmail.trim(), password: authPassword, options: { data: { display_name: authName.trim() } } });
        if (error) throw error;
        if (!data.session) setAuthNotice("Account created. Check your email to confirm your address, then sign in.");
        else setAuthNotice("Your account is ready.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail.trim(), password: authPassword });
        if (error) throw error;
      }
    } catch (e) { setAuthError(e instanceof Error ? e.message : "Authentication failed."); }
    finally { setAuthBusy(false); }
  };

  const saveInspectionToCloud = async (report: string, reportFindings: Findings | null, imageName: string) => {
    if (!supabase || !user) return;
    const { error } = await supabase.from("inspections").insert({ user_id: user.id, image_name: imageName, asset_name: reportFindings?.assetType || "Visual inspection", severity: reportFindings?.severity || null, report: { analysis: report, findings: reportFindings } });
    if (error) setError("Analysis completed, but cloud save failed: " + error.message);
  };

  const selectFile = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) return alert("Choose an image file.");
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) return alert("Choose a JPEG, PNG, or WEBP image.");
    if (f.size > 3 * 1024 * 1024) return alert("Choose an image under 3 MB.");
    setFile(f); setPreview(URL.createObjectURL(f)); setAnalysis(""); setFindings(null); setModelUsed(""); setFallbackUsed(false); setError(""); setPage("AI Scanner");
  };

  const sendRepairMessage = async () => {
    const message = chatInput.trim();
    if (!message || chatLoading) return;
    const nextMessages = [...chatMessages, { role: "user" as const, text: message }];
    setChatMessages(nextMessages); setChatInput(""); setChatError(""); setChatLoading(true);
    try {
      const response = await fetch("/api/repair-chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, history: chatMessages.slice(-8), findings }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The repair assistant could not respond.");
      setChatMessages([...nextMessages, { role: "assistant", text: String(data.reply || "I could not prepare a response.") }]);
    } catch (e) { setChatError(e instanceof Error ? e.message : "Please try again."); }
    finally { setChatLoading(false); }
  };

  const downloadInspectionPdf = async () => {
    if (!analysis) return;
    try {
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 16;
      const contentWidth = pageWidth - margin * 2;
      let y = 18;
      const reportId = "FL-" + Date.now().toString(36).toUpperCase();
      const addText = (value: string, size = 10, bold = false, color: [number, number, number] = [45, 58, 68]) => {
        doc.setFont("helvetica", bold ? "bold" : "normal");
        doc.setFontSize(size);
        doc.setTextColor(...color);
        const lines = doc.splitTextToSize(value, contentWidth);
        const height = lines.length * (size * 0.42) + 2;
        if (y + height > pageHeight - 16) { doc.addPage(); y = 18; }
        doc.text(lines, margin, y);
        y += height;
      };
      const section = (heading: string, value?: string | string[]) => {
        if (!value || (Array.isArray(value) && !value.length)) return;
        y += 3;
        addText(heading.toUpperCase(), 9, true, [25, 145, 151]);
        const textValue = Array.isArray(value) ? value.map((item, index) => (index + 1) + ". " + item).join("\n") : value;
        addText(textValue, 10);
      };

      doc.setFillColor(8, 20, 29);
      doc.rect(0, 0, pageWidth, 42, "F");
      doc.setTextColor(225, 248, 250);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(19);
      doc.text("FixLens AI", margin, 18);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(160, 190, 198);
      doc.text("VISUAL INSPECTION REPORT", margin, 26);
      doc.text("Report ID: " + reportId, margin, 34);
      doc.text(new Date().toLocaleString(), pageWidth - margin, 34, { align: "right" });
      y = 52;

      if (preview) {
        try {
          const image = new Image();
          image.src = preview;
          await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Image preview unavailable")); });
          const canvas = document.createElement("canvas");
          const scale = Math.min(1, 1200 / image.width);
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const context = canvas.getContext("2d");
          if (context) {
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            const imageData = canvas.toDataURL("image/jpeg", 0.82);
            const ratio = canvas.width / canvas.height;
            const imageWidth = Math.min(76, contentWidth);
            const imageHeight = imageWidth / ratio;
            if (y + imageHeight > pageHeight - 18) { doc.addPage(); y = 18; }
            doc.addImage(imageData, "JPEG", margin, y, imageWidth, Math.min(imageHeight, 70));
            y += Math.min(imageHeight, 70) + 5;
          }
        } catch { addText("Inspection image could not be embedded in this PDF.", 9, false, [120, 120, 120]); }
      }

      if (findings) {
        addText(findings.assetType || "Visual inspection", 15, true, [20, 45, 58]);
        addText("Severity: " + (findings.severity || "Unable to assess"), 10, true, [170, 100, 35]);
        section("Visible condition", findings.visibleCondition);
        section("Detected issue", findings.issueTitle || (findings.issueDetected ? "Potential issue detected" : "No clear issue detected"));
        section("Severity reason", findings.severityReason);
        section("Visible evidence", findings.evidence);
        section("Possible causes · not confirmed", findings.possibleCauses);
        section("Recommended next steps", findings.recommendedActions);
        section("Professional support", findings.professionalHelp);
        section("Safety note", findings.safetyNote);
        if (findings.costEstimate) {
          const cost = findings.costEstimate.min != null && findings.costEstimate.max != null
            ? "₹" + findings.costEstimate.min.toLocaleString("en-IN") + " – ₹" + findings.costEstimate.max.toLocaleString("en-IN")
            : "Not reliably estimable";
          section("Indicative repair cost · India", cost + ". Confidence: " + (findings.costEstimate.confidence || "Low") + ". " + (findings.costEstimate.basis || "") + " " + (findings.costEstimate.exclusions ? "Exclusions: " + findings.costEstimate.exclusions : ""));
        }
      } else {
        section("AI analysis", analysis);
      }
      y += 5;
      addText("Disclaimer: AI-generated visual guidance can be inaccurate. This report is not a substitute for professional inspection. For hazardous or high-risk work, stop and contact a qualified professional.", 8, false, [105, 105, 105]);
      doc.save("FixLens-Inspection-" + reportId + ".pdf");
    } catch (e) {
      setError(e instanceof Error ? "Could not create PDF: " + e.message : "Could not create the PDF. Please try again.");
    }
  };

  const runAnalysis = async () => {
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
      const next = [{ name: file.name, date: new Date().toLocaleString(), analysis: report, findings: data.findings && typeof data.findings === "object" ? data.findings as Findings : null }, ...scans].slice(0, 20);
      setScans(next);
      localStorage.setItem("fixlens-scans", JSON.stringify(next));
      await saveInspectionToCloud(report, data.findings && typeof data.findings === "object" ? data.findings as Findings : null, file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally { setLoading(false); }
  };

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><span className="brandIcon"><ScanLine/></span><div><b>fixlens<span>ai</span></b><small>VISUAL INTELLIGENCE</small></div></div>
      <p className="eyebrow">WORKSPACE</p>
      {["Overview", "AI Scanner", "Repair Assistant", "Scan History", "Account"].map((p, i) => <button className={page === p ? "nav active" : "nav"} onClick={() => setPage(p)} key={p}>{[<Activity/>,<ScanLine/>,<Wrench/>,<History/>,<ShieldCheck/>][i]}{p}</button>)}
      <div className="sideFoot"><b>{user ? user.email : "Guest workspace"}</b><small>{user ? "Cloud sync enabled" : "Local history only"}</small></div>
    </aside>
    <main>
      <header><span>Workspace / <b>{page}</b></span><label>{user ? "● ACCOUNT SYNCED" : "● GUEST MODE"}</label></header>
      <section className="content">
        <div className="heading"><div><p className="eyebrow">FIXLENS CONTROL CENTER</p><h1>{page === "Overview" ? "See the problem." : page}</h1><p className="muted">Visual diagnostics, intelligent insights, and repair workflows.</p></div><button className="primary" onClick={() => setPage("AI Scanner")}>New scan <ArrowUpRight size={16}/></button></div>
        {page === "Overview" && <>
          <div className="hero"><div><span className="chip">✦ YOUR AI WORKSPACE</span><h2>Understand the risk.<br/><em>Fix it smarter.</em></h2><p>Bring visual inspections and repair workflows into one focused workspace.</p><button className="light" onClick={() => setPage("AI Scanner")}>Start an inspection <ArrowUpRight size={16}/></button></div><div className="orb"><ScanLine size={64}/></div></div>
          <div className="stats"><article><small>Total scans</small><strong>{scans.length}</strong><span>Saved in this browser</span></article><article><small>AI reports</small><strong>{scans.filter(s=>s.analysis).length}</strong><span>Reports saved locally</span></article><article><small>System status</small><strong>Ready</strong><span>Gemini API connection</span></article></div>
          <div className="panel"><h3>Recent activity</h3>{scans.slice(0,4).map((s,i)=><p className="scanrow" key={i}><ImageIcon size={18}/><b>{s.name}</b><small>{s.date}</small></p>)}{!scans.length && <p className="muted">No scans yet. Start by uploading an image.</p>}</div>
        </>}
        {page === "AI Scanner" && <div className="panel"><h3>Visual inspection</h3><p className="muted">Upload a clear image of the item you want to inspect.</p>{!preview ? <button className="drop" onClick={() => input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();selectFile(e.dataTransfer.files[0]);}}><UploadCloud size={34}/><b>Drop an image here or browse</b><small>PNG, JPG, WEBP · Up to 3 MB</small></button> : <div className="preview"><img src={preview} alt="Selected inspection preview"/><div><b>{file?.name}</b><p className="muted">{((file?.size || 0)/1024/1024).toFixed(2)} MB</p><p className="safe"><ShieldCheck size={16}/> Image passed basic upload checks</p><button className="primary" disabled={loading} onClick={runAnalysis}>{loading ? <><LoaderCircle className="spin"/> Analyzing image…</> : <>Analyze with AI <ArrowUpRight size={16}/></>}</button><button className="secondary" disabled={loading} onClick={()=>{setFile(null);setPreview("");setAnalysis("");setFindings(null);setError("");}}>Remove image</button></div></div>}{input && <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>selectFile(e.target.files?.[0])}/>}
          {error && <div className="error"><AlertTriangle size={17}/><span>{error}</span></div>}
          {analysis && <div className="report"><div className="reportTitle"><div><p className="eyebrow">FIXLENS AI · INSPECTION REPORT</p><h3>Inspection findings</h3><small className="muted">Model: {modelUsed}{fallbackUsed ? " · Automatic fallback used" : " · Primary model"}</small></div><button className="primary no-print" onClick={downloadInspectionPdf}>Download PDF <ArrowUpRight size={15}/></button></div>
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
        {page === "Account" && <div className="accountGrid">
          <div className="panel"><p className="eyebrow">PERSONAL WORKSPACE</p><h3>{user ? "Your account" : "Sign in to FixLens AI"}</h3>
            {!supabaseConfigured ? <div className="error">Cloud authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the Vercel project, then redeploy.</div> : user ? <><p className="muted">Signed in as {user.email}. Your inspection reports can sync across devices.</p><div className="stats accountStats"><article><small>Cloud inspections</small><strong>{scans.length}</strong><span>Private to your account</span></article><article><small>Sync status</small><strong>{cloudBusy ? "Syncing" : "Ready"}</strong><span>Supabase database</span></article></div><button className="secondary" onClick={async()=>{await supabase?.auth.signOut();setScans([]);setPage("Overview");}}>Sign out</button></> : <><div className="authTabs"><button className={authMode==="signin"?"active":""} onClick={()=>{setAuthMode("signin");setAuthError("");setAuthNotice("");}}>Sign in</button><button className={authMode==="signup"?"active":""} onClick={()=>{setAuthMode("signup");setAuthError("");setAuthNotice("");}}>Create account</button></div>{authMode==="signup" && <label className="authField">Name<input value={authName} onChange={e=>setAuthName(e.target.value)} placeholder="Your name"/></label>}<label className="authField">Email<input type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="you@example.com"/></label><label className="authField">Password<input type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="At least 6 characters"/></label><button className="primary" disabled={authBusy||!authEmail||authPassword.length<6||(authMode==="signup"&&!authName.trim())} onClick={handleAuth}>{authBusy?"Please wait…":authMode==="signup"?"Create account":"Sign in"}</button>{authNotice&&<p className="safe">{authNotice}</p>}{authError&&<div className="error">{authError}</div>}</>}
            {!user && <div className="guestAccess"><div className="guestDivider"><span>OR</span></div><button className="secondary guestButton" onClick={()=>{setAuthError("");setAuthNotice("");setPage("AI Scanner");}}>Continue as Guest <ArrowRight size={16}/></button><p className="muted">Use FixLens AI without creating an account. Your scans stay on this device and won't sync to the cloud.</p></div>}
          </div><div className="panel"><h3>Cloud scan history</h3><p className="muted">Sign in to keep inspection reports attached to your account. Only your account can read or delete its records.</p>{user ? <p>{cloudBusy?"Loading your saved inspections…":`${scans.length} inspection(s) loaded from your cloud history.`}</p> : <p className="muted">Your current guest scans remain in this browser until you sign in and run new scans.</p>}</div>
        </div>}
        {page === "Scan History" && <div className="panel"><div className="historyHeading"><div><h3>Inspection history {user ? "· Cloud" : "· This device"}</h3><p className="muted">Find and reopen previous inspection reports.</p></div><span className="historyCount">{scans.length} saved</span></div><input className="historySearch" value={historySearch} onChange={e=>setHistorySearch(e.target.value)} placeholder="Search by image or asset name…"/>{cloudBusy && <p className="muted">Loading cloud history…</p>}{scans.filter(s=>(s.name+" "+(s.findings?.assetType || "")).toLowerCase().includes(historySearch.trim().toLowerCase())).map((s,i)=><article className="historyCard" key={s.id || i}><div className="historyCardTop"><div className="historyFile"><ImageIcon size={18}/><div><b>{s.name}</b><small>{s.date}</small></div></div><span className="severity">{s.findings?.severity || "Saved report"}</span></div>{s.findings?.assetType && <p className="muted historyAsset">{s.findings.assetType}{s.findings.issueTitle ? " · " + s.findings.issueTitle : ""}</p>}<div className="historyActions"><button className="primary" onClick={()=>{setAnalysis(s.analysis || "");setFindings(s.findings || null);setPreview("");setFile(null);setError("");setPage("AI Scanner");}}>Open report <ArrowUpRight size={14}/></button>{user && s.id && <button className="secondary" onClick={async()=>{const {error}=await supabase!.from("inspections").delete().eq("id",s.id).eq("user_id",user.id);if(error)setAuthError(error.message);else setScans(prev=>prev.filter(x=>x.id!==s.id));}}>Delete</button>}</div></article>)}{!scans.length && <p className="muted">No saved scans yet. Your completed inspections will appear here.</p>}{scans.length>0 && !scans.some(s=>(s.name+" "+(s.findings?.assetType || "")).toLowerCase().includes(historySearch.trim().toLowerCase())) && <p className="muted">No inspections match your search.</p>}</div>}
      </section>
      <footer>FIXLENS AI · PHASE 2 · GEMINI VISION <span>BUILT FOR CLEARER DECISIONS</span></footer>
    </main>
  </div>;
}