import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { animate } from "./ai";
import { draw } from "./draw";
import "./style.css";

const BMC = import.meta.env.VITE_BMC_URL || "https://buymeacoffee.com/YOUR_NAME";

function App() {
  const [cfg, setCfg] = useState({ provider: "gemini", api_key: "", model: "", base_url: "https://api.openai.com/v1" });
  const [story, setStory] = useState("An alien ship arrives and destroys the Earth.");
  const [opt, setOpt] = useState({ fps: 8, seconds: 4, batch: 4 });
  const [frames, setFrames] = useState([]);
  const [plan, setPlan] = useState(null);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const canvas = useRef(), abort = useRef();
  const total = Math.min(600, Math.max(1, Math.round(opt.fps * opt.seconds)));

  useEffect(() => { if (!recording) draw(canvas.current.getContext("2d"), frames[i], i); }, [frames, i, recording]);
  useEffect(() => {
    if (!playing || !frames.length) return;
    const t = setInterval(() => setI((n) => (n + 1) % frames.length), 1000 / opt.fps);
    return () => clearInterval(t);
  }, [playing, frames.length, opt.fps]);

  async function run(fresh) {
    if (!cfg.api_key || !cfg.model || !story.trim()) return setStatus("Add your API key, model name and story first.");
    abort.current = new AbortController();
    setBusy(true); setPlaying(false);
    if (fresh) { setFrames([]); setPlan(null); setI(0); }
    try {
      await animate({ cfg, story, total, fps: opt.fps, batch: Math.max(1, opt.batch),
        plan: fresh ? null : plan, frames: fresh ? [] : frames, signal: abort.current.signal,
        onPlan: setPlan, onStatus: setStatus,
        onFrames: (f) => { setFrames(f); setI(f.length - 1); } });
      setStatus("Done. Press Play."); setI(0);
    } catch (e) {
      setStatus(e.name === "AbortError" ? "Stopped. Press Continue to resume." : e.message);
    }
    setBusy(false);
  }

  function exportVideo() {
    const ctx = canvas.current.getContext("2d");
    const rec = new MediaRecorder(canvas.current.captureStream(30), { mimeType: "video/webm" });
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(chunks, { type: "video/webm" }));
      a.download = "sketchflip.webm"; a.click();
      setRecording(false);
    };
    setPlaying(false); setRecording(true);
    let n = 0;
    draw(ctx, frames[0], 0); rec.start();
    const t = setInterval(() => {
      if (++n >= frames.length) { clearInterval(t); rec.stop(); } else draw(ctx, frames[n], n);
    }, 1000 / opt.fps);
  }

  const field = (k) => ({ value: cfg[k], onChange: (e) => setCfg({ ...cfg, [k]: e.target.value }) });
  const num = (k, label, max) => (
    <label>{label}
      <input type="number" min="1" max={max} value={opt[k]} disabled={busy}
        onChange={(e) => setOpt({ ...opt, [k]: Math.min(max, +e.target.value) })} />
    </label>
  );

  return (
    <main>
      <header><h1>SketchFlip</h1><a href={BMC} target="_blank" rel="noreferrer">Buy me a coffee</a></header>
      <section className="stage">
        <canvas ref={canvas} width="800" height="450" aria-label="Animation preview" />
        <p>{frames[i]?.caption || "Your first page is blank. Write a story and press Animate."}</p>
        <input type="range" aria-label="Frame" min="0" max={Math.max(0, frames.length - 1)} value={i}
          onChange={(e) => { setPlaying(false); setI(+e.target.value); }} />
        <div className="row">
          <button disabled={!frames.length || busy || recording} onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>
          <button disabled={!frames.length || busy || recording} onClick={exportVideo}>{recording ? "Saving video" : "Save video"}</button>
          <span>Frame {frames.length ? i + 1 : 0} of {frames.length}</span>
        </div>
      </section>
      <section className="controls">
        <label>Provider
          <select {...field("provider")}>
            <option value="gemini">Google Gemini</option>
            <option value="anthropic">Anthropic</option>
            <option value="openai">OpenAI-compatible</option>
          </select>
        </label>
        <label>Model name<input {...field("model")} placeholder="Copy it from your provider" /></label>
        <label>API key<input type="password" {...field("api_key")} /></label>
        {cfg.provider === "openai" && <label>Base URL<input {...field("base_url")} /></label>}
        <label>Story<textarea rows="5" maxLength="5000" value={story} onChange={(e) => setStory(e.target.value)} /></label>
        <div className="row">{num("fps", "Frames per second", 24)}{num("seconds", "Seconds", 60)}{num("batch", "Frames per call", 8)}</div>
        <div className="row">
          {busy ? <button onClick={() => abort.current.abort()}>Stop</button>
            : <button className="go" disabled={recording} onClick={() => run(true)}>Animate {total} frames</button>}
          {!busy && frames.length > 0 && frames.length < total && <button onClick={() => run(false)}>Continue</button>}
        </div>
        <p role="status">{status}</p>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
