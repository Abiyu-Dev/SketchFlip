const FORMAT = `Canvas is 800x450, origin top-left. A frame is
{"bg":"#hex","caption":"short text","shapes":[S]}
S is one of:
{"id":"ship","type":"line","pts":[[x,y],...],"closed":true,"color":"#hex","fill":"#hex","w":3}
{"id":"sun","type":"circle","x":0,"y":0,"r":10,"color":"#hex","fill":"#hex","w":3}
{"id":"boom","type":"text","x":0,"y":0,"text":"BOOM","size":32,"color":"#hex"}
"closed" and "fill" are optional. Shapes draw in array order.`;

const ANIMATOR = `You are a flipbook animator. ${FORMAT}
Each frame continues from the one before it: keep the same ids, colors and proportions, and move things in small, smooth steps. Every frame is complete (include unchanged shapes). Use at most 35 shapes. Reply with JSON only.`;

async function call(cfg, system, prompt, signal) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch("/api/generate/", {
      method: "POST", signal, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...cfg, system, prompt }),
    });
    const data = await res.json().catch(() => ({ error: "Backend is not responding. Is it running?" }));
    try {
      if (!res.ok) throw new Error(data.error || JSON.stringify(data));
      const t = data.text;
      return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
    } catch (e) {
      const retry = res.ok || [429, 502, 503].includes(res.status);
      if (!retry || attempt >= 3) throw e;
      await new Promise((r) => setTimeout(r, (attempt + 1) * 8000));
      signal.throwIfAborted();
    }
  }
}

export async function animate({ cfg, story, total, fps, batch, plan, frames, signal, onPlan, onFrames, onStatus }) {
  if (!plan) {
    onStatus("Planning the story");
    plan = await call(cfg, "You storyboard short animations. Reply with JSON only.",
      `Story: ${story}\nTotal: ${total} frames at ${fps} fps.\nReturn {"characters":[{"id":"","look":"shapes, colors, size"}],"beats":[{"from":1,"to":8,"action":""}]} covering every frame.`, signal);
    onPlan(plan);
  }
  const done = [...frames];
  while (done.length < total) {
    const from = done.length + 1, to = Math.min(total, done.length + batch);
    onStatus(`Drawing frames ${from} to ${to} of ${total}`);
    const out = await call(cfg, ANIMATOR,
      `Story: ${story}\nPlan: ${JSON.stringify(plan)}\nFPS: ${fps}. Total frames: ${total}.\nPrevious frame (${from - 1}): ${done.length ? JSON.stringify(done.at(-1)) : "none, this is the start"}\nDraw frames ${from} to ${to} in order, each built on the one before. Return {"frames":[...]} with exactly ${to - from + 1} frames.`, signal);
    const next = (out.frames || []).filter((f) => Array.isArray(f?.shapes)).slice(0, to - from + 1);
    if (!next.length) throw new Error("The model returned no frames. Press Continue to retry.");
    done.push(...next);
    onFrames([...done]);
  }
}
