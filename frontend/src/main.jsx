import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { animate } from "./ai";
import { draw } from "./draw";
import { frameAt } from "./blend";
import { exportMp4, BOIL_RATE } from "./export";
import { modelNames } from "./three/catalog";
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
  const [smooth, setSmooth] = useState(true);
  const [mode, setMode] = useState("3d");
  const [names, setNames] = useState([]);
  const canvas = useRef(), abort = useRef(), stage = useRef();
  const total = Math.min(600, Math.max(1, Math.round(opt.fps * opt.seconds)));
  const local = cfg.provider === "ollama";
  const [installed, setInstalled] = useState([]);

  async function loadModels(url = cfg.base_url) {
    try {
      const r = await fetch(`/api/ollama/models/?base_url=${encodeURIComponent(url)}`);
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setInstalled(d.models);
      setStatus(d.models.length ? "" : "Ollama is running but has no models. Run: ollama pull llama3.1");
      if (d.models.length && !d.models.includes(cfg.model)) setCfg((c) => ({ ...c, model: d.models[0] }));
    } catch (e) { setInstalled([]); setStatus(e.message || "Could not reach Ollama."); }
  }
  function pickProvider(provider) {
    const base_url = provider === "ollama" ? "http://127.0.0.1:11434" : "https://api.openai.com/v1";
    setCfg({ ...cfg, provider, base_url, model: "" });
    setInstalled([]);
    if (provider === "ollama") { setOpt({ ...opt, batch: 1 }); loadModels(base_url); }
  }

  useEffect(() => {
    modelNames().then(setNames);
  }, []);

  const d3 = mode === "3d";

  useEffect(() => {
    if (recording || playing) return;
    if (d3) {
      if (!stage.current && canvas.current) {
        import("./three/stage.js").then(({ Stage }) => {
          stage.current = new Stage(canvas.current, 800, 450);
          stage.current.render(frames[i]);
        });
      } else if (stage.current) {
        stage.current.render(frames[i]);
      }
    } else {
      const ctx = canvas.current?.getContext("2d");
      if (ctx) draw(ctx, frames[i], i);
    }
  }, [frames, i, recording, playing, d3]);

  useEffect(() => {
    if (!playing || !frames.length) return;
    const t0 = performance.now(), start = i;
    let raf, last = -1;
    if (d3) {
      const tick = (now) => {
        Promise.all([import("./three/blend3d.js"), import("./blend.js")]).then(([{ blend3d }, { frameAt }]) => {
          const pos = (start + ((now - t0) * opt.fps) / 1000) % frames.length;
          stage.current?.render(frameAt(frames, pos, smooth, blend3d));
          const k = Math.floor(pos);
          if (k !== last) { last = k; setI(k); }
          raf = requestAnimationFrame(tick);
        });
      };
      raf = requestAnimationFrame(tick);
    } else {
      const ctx = canvas.current?.getContext("2d");
      const tick = (now) => {
        const pos = (start + ((now - t0) * opt.fps) / 1000) % frames.length;
        draw(ctx, frameAt(frames, pos, smooth), 0, Math.floor((pos / opt.fps) * BOIL_RATE));
        const k = Math.floor(pos);
        if (k !== last) { last = k; setI(k); }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(raf);
  }, [playing, frames, opt.fps, smooth, d3]);

  async function run(fresh) {
    if ((!local && !cfg.api_key) || !cfg.model || !story.trim()) return setStatus(local ? "Pick a model and write a story first." : "Add your API key, model name and story first.");
    abort.current = new AbortController();
    setBusy(true); setPlaying(false);
    if (fresh) { setFrames([]); setPlan(null); setI(0); }
    try {
      const opts = { cfg, story, total, fps: opt.fps, batch: Math.max(1, opt.batch),
        plan: fresh ? null : plan, frames: fresh ? [] : frames, signal: abort.current.signal,
        onPlan: setPlan, onStatus: setStatus,
        onFrames: (f) => { setFrames(f); setI(f.length - 1); } };
      if (d3) {
        opts.mode = "3d";
        opts.names = names;
        if (stage.current && frames.length) await stage.current.preload(f => f);
      }
      await animate(opts);
      setStatus("Done. Press Play."); setI(0);
    } catch (e) {
      setStatus(e.name === "AbortError" ? "Stopped. Press Continue to resume." : e.message);
    }
    setBusy(false);
  }

  async function exportVideo() {
    setPlaying(false); setRecording(true);
    try {
      if (d3) await stage.current?.preload(frames);
      const blob = await exportMp4({ frames, fps: opt.fps, smooth, mode,
        onProgress: (n, of) => n % 10 === 0 && setStatus(`Saving video ${Math.round((n / of) * 100)}%`) });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "sketchflip.mp4"; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      setStatus("Video saved.");
    } catch (e) { setStatus(e.message); }
    setRecording(false);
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
        <div className="row">
          <label><input type="radio" name="mode" value="2d" checked={!d3} onChange={() => { setMode("2d"); setFrames([]); }} disabled={busy} />
            2D hand-drawn</label>
          <label><input type="radio" name="mode" value="3d" checked={d3} onChange={() => { setMode("3d"); setFrames([]); }} disabled={busy} />
            3D realistic</label>
        </div>
        <label>Provider
          <select value={cfg.provider} disabled={busy} onChange={(e) => pickProvider(e.target.value)}>
            <option value="gemini">Google Gemini</option>
            <option value="anthropic">Anthropic</option>
            <option value="openai">OpenAI-compatible</option>
            <option value="ollama">Ollama (local, free)</option>
          </select>
        </label>
        {local && installed.length > 0 ? (
          <label>Installed model
            <select {...field("model")}>{installed.map((m) => <option key={m}>{m}</option>)}</select>
          </label>
        ) : (
          <label>Model name<input {...field("model")} placeholder={local ? "For example llama3.1" : "Copy it from your provider"} /></label>
        )}
        {local && <div className="row"><button type="button" onClick={() => loadModels()}>Refresh models</button></div>}
        {!local && <label>API key<input type="password" {...field("api_key")} /></label>}
        {(cfg.provider === "openai" || local) && <label>{local ? "Ollama address" : "Base URL"}<input {...field("base_url")} /></label>}
        <label>Story<textarea rows="5" maxLength="5000" value={story} onChange={(e) => setStory(e.target.value)} /></label>
        <div className="row">{num("fps", "Frames per second", 24)}{num("seconds", "Seconds", 60)}{num("batch", "Frames per call", 8)}</div>
        <label className="check"><input type="checkbox" checked={smooth} onChange={(e) => setSmooth(e.target.checked)} />
          Smooth motion (adds in-between frames to the preview and the video)</label>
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
