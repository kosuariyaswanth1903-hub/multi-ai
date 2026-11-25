"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUp, BrainCircuit, Check, ChevronDown, CircleHelp,
  Command, Cpu, KeyRound, Layers3, LoaderCircle, Menu, MessageSquare,
  PanelLeftClose, Plus, Settings2, ShieldCheck, Sparkles, Trash2, X
} from "lucide-react";
import { checkHealth, runCollective, sendChat, type Provider } from "@/lib/api";

type Message = { id: string; role: "user" | "assistant"; content: string; mode?: string; stages?: {role:string;content:string}[] };

const models: Record<Provider, {label:string; id:string}[]> = {
  gemini: [
    { label: "Gemini 2.5 Flash", id: "gemini-2.5-flash" },
    { label: "Gemini 2.5 Pro", id: "gemini-2.5-pro" }
  ],
  openrouter: [
    { label: "Gemini 2.0 Flash (OpenRouter)", id: "google/gemini-2.0-flash-001" },
    { label: "DeepSeek Chat", id: "deepseek/deepseek-chat" },
    { label: "Llama 3.3 70B", id: "meta-llama/llama-3.3-70b-instruct" }
  ]
};

export default function Home() {
  const [provider, setProvider] = useState<Provider>("gemini");
  const [model, setModel] = useState("gemini-2.5-flash");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [mode, setMode] = useState<"chat"|"collective">("chat");
  const [busy, setBusy] = useState(false);
  const [apiOnline, setApiOnline] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showSetup, setShowSetup] = useState(true);

  const selectedModel = useMemo(() => models[provider].find(m => m.id === model)?.label || model, [provider, model]);

  useEffect(() => {
    checkHealth().then(setApiOnline);
    const interval = window.setInterval(() => checkHealth().then(setApiOnline), 30000);
    return () => window.clearInterval(interval);
  }, []);

  function changeProvider(next: Provider) {
    setProvider(next);
    setModel(models[next][0].id);
  }

  async function submit() {
    const prompt = message.trim();
    if (!prompt || busy) return;
    if (!apiKey.trim()) {
      setError("Add your provider API key in the connection panel before sending a prompt.");
      setShowSetup(true);
      return;
    }
    if (!apiOnline) {
      setError("The MULTI-AI backend is offline. Check your Render deployment and API URL.");
      return;
    }
    const userMessage: Message = { id: crypto.randomUUID(), role: "user", content: prompt };
    setMessages(prev => [...prev, userMessage]);
    setMessage("");
    setError("");
    setBusy(true);
    try {
      const payload = { provider, model, message: prompt };
      if (mode === "collective") {
        const result = await runCollective(apiKey.trim(), payload);
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(), role: "assistant", content: result.answer,
          mode: "Collective workflow", stages: result.stages
        }]);
      } else {
        const result = await sendChat(apiKey.trim(), payload);
        setMessages(prev => [...prev, {
          id: crypto.randomUUID(), role: "assistant", content: result.answer, mode: "Single model"
        }]);
      }
    } catch (e) {
      const text = e instanceof Error ? e.message : "Unexpected error.";
      setError(text);
      setMessages(prev => [...prev, {
        id: crypto.randomUUID(), role: "assistant",
        content: `I couldn't complete that request: ${text}`
      }]);
    } finally {
      setBusy(false);
    }
  }

  function resetChat() {
    setMessages([]);
    setError("");
  }

  return (
    <main className="shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <aside className={`sidebar glass ${sidebarOpen ? "" : "sidebar-hidden"}`}>
        <div className="brand">
          <div className="brand-mark"><BrainCircuit size={22}/></div>
          <div><strong>MULTI<span>·</span>AI</strong><small>COLLECTIVE INTELLIGENCE</small></div>
          <button className="icon-button sidebar-toggle" onClick={() => setSidebarOpen(false)} aria-label="Collapse sidebar"><PanelLeftClose size={17}/></button>
        </div>
        <button className="new-chat" onClick={resetChat}><Plus size={17}/> New workspace</button>
        <div className="nav-label">WORKSPACE</div>
        <button className="nav-item active"><MessageSquare size={17}/> AI workspace</button>
        <button className="nav-item" onClick={() => setShowSetup(v => !v)}><Settings2 size={17}/> Connections & settings</button>
        <div className="sidebar-spacer"/>
        <div className="security-card">
          <div className="security-icon"><ShieldCheck size={17}/></div>
          <div><strong>BYOK protection</strong><p>Your key is held in page memory and not saved by this app.</p></div>
        </div>
        <div className="profile-row"><div className="avatar">Y</div><div><strong>Personal workspace</strong><small>Local session</small></div><button className="icon-button"><Settings2 size={16}/></button></div>
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="top-left">
            {!sidebarOpen && <button className="icon-button" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar"><Menu size={18}/></button>}
            <div className="crumb">Workspace <span>/</span> <b>AI workspace</b></div>
          </div>
          <div className="top-right">
            <div className={`status ${apiOnline ? "online" : "offline"}`}><span/>{apiOnline ? "API connected" : "API offline"}</div>
            <button className="icon-button help-button" title="About this build"><CircleHelp size={18}/></button>
          </div>
        </header>

        <div className="content">
          <div className="hero">
            <div className="eyebrow"><span className="eyebrow-dot"/> MULTI-MODEL WORKSPACE <span className="eyebrow-line"/></div>
            <h1>Think beyond<br/><span>one AI.</span></h1>
            <p className="hero-copy">Bring models and specialist agents into one human-supervised workspace. Ask once. Compare perspectives. Make better decisions.</p>
            <div className="feature-pills"><span><Layers3 size={14}/> Multi-agent workflow</span><span><ShieldCheck size={14}/> Human in control</span><span><Activity size={14}/> Provider choice</span></div>
          </div>

          {showSetup && (
            <section className="connection-card glass">
              <div className="card-heading">
                <div className="card-icon"><KeyRound size={18}/></div>
                <div><h2>Connect an AI provider</h2><p>Use your own provider API key. It is not stored in a database.</p></div>
                <button className="icon-button close-card" onClick={() => setShowSetup(false)} aria-label="Close setup"><X size={17}/></button>
              </div>
              <div className="connection-controls">
                <label className="field"><span>PROVIDER</span><div className="select-wrap"><select value={provider} onChange={e => changeProvider(e.target.value as Provider)}><option value="gemini">Google Gemini</option><option value="openrouter">OpenRouter</option></select><ChevronDown size={15}/></div></label>
                <label className="field"><span>MODEL</span><div className="select-wrap"><select value={model} onChange={e => setModel(e.target.value)}>{models[provider].map(m => <option key={m.id} value={m.id}>{m.label}</option>)}</select><ChevronDown size={15}/></div></label>
                <label className="field key-field"><span>API KEY</span><div className="key-input"><input type={showKey ? "text" : "password"} value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder={provider === "gemini" ? "Paste Gemini API key" : "Paste OpenRouter API key"} autoComplete="off"/><button type="button" onClick={() => setShowKey(v => !v)}>{showKey ? "Hide" : "Show"}</button></div></label>
              </div>
              <div className="card-foot"><span><ShieldCheck size={14}/> Key stays in this tab's memory; clearing or refreshing removes it.</span><span className="model-tag"><Cpu size={13}/>{selectedModel}</span></div>
            </section>
          )}

          {messages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Sparkles size={21}/></div>
              <h2>What should we work on?</h2>
              <p>Start with a question, a problem, or an idea. Choose a single model or run the collective workflow.</p>
              <div className="suggestions">
                {["Explain a complex topic with examples","Review an application architecture","Create a step-by-step project roadmap"].map((s, i) => <button key={s} onClick={() => setMessage(s)}><span>0{i+1}</span>{s}<ArrowUp size={14}/></button>)}
              </div>
            </div>
          ) : (
            <div className="conversation">
              {messages.map(m => <article className={`message ${m.role}`} key={m.id}>
                <div className="message-avatar">{m.role === "user" ? "Y" : <BrainCircuit size={17}/>}</div>
                <div className="message-body">
                  <div className="message-meta"><strong>{m.role === "user" ? "You" : "MULTI-AI"}</strong>{m.mode && <span>{m.mode}</span>}</div>
                  <div className="message-content">{m.content}</div>
                  {m.stages && <details className="stages"><summary>View agent reasoning summaries ({m.stages.length} stages)</summary>{m.stages.map((s,i)=><div className="stage" key={i}><strong>{s.role}</strong><p>{s.content}</p></div>)}</details>}
                </div>
              </article>)}
              {busy && <div className="thinking"><LoaderCircle size={17}/> Agents are working on your request…</div>}
              <div id="bottom"/>
            </div>
          )}

          {error && <div className="error-banner"><X size={15}/>{error}</div>}
          <div className="composer-wrap">
            <div className="mode-switch">
              <button className={mode === "chat" ? "selected" : ""} onClick={() => setMode("chat")}><MessageSquare size={14}/> Single model</button>
              <button className={mode === "collective" ? "selected" : ""} onClick={() => setMode("collective")}><Layers3 size={14}/> Collective workflow <span className="beta">BETA</span></button>
            </div>
            <div className="composer glass">
              <textarea value={message} onChange={e => setMessage(e.target.value)} onKeyDown={e => {if (e.key === "Enter" && !e.shiftKey) {e.preventDefault(); submit();}}} placeholder="Message MULTI-AI… (Enter to send, Shift + Enter for a new line)" rows={2}/>
              <div className="composer-bottom"><span><Command size={13}/> Your provider key is required</span><button className="send-button" onClick={submit} disabled={busy || !message.trim()} aria-label="Send message">{busy ? <LoaderCircle size={17} className="spin"/> : <ArrowUp size={18}/>}</button></div>
            </div>
            <p className="disclaimer">AI responses can be inaccurate. Review important outputs. Collective mode makes multiple provider calls and may use more of your API quota.</p>
          </div>
        </div>
      </section>
    </main>
  );
}
