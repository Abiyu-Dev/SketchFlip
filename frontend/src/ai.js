const FORMAT = `Canvas is 800x450, origin top-left. A frame is
{"bg":"#hex","caption":"short text","shapes":[S]}
S is one of:
{"id":"ship","type":"line","pts":[[x,y],...],"closed":true,"color":"#hex","fill":"#hex","w":3}
{"id":"sun","type":"circle","x":0,"y":0,"r":10,"color":"#hex","fill":"#hex","w":3}
{"id":"boom","type":"text","x":0,"y":0,"text":"BOOM","size":32,"color":"#hex"}
"closed" and "fill" are optional. Shapes draw in array order.`;

const ANIMATOR = `You are a flipbook animator. ${FORMAT}
Each frame continues from the one before it: keep the same ids, colors and proportions, and move things in small, smooth steps. Every frame is complete (include unchanged shapes). Use at most 35 shapes. Reply with JSON only.`;

const FORMAT_3D = (names) => `A frame is a 3D scene in meters. x is right, y is up, z is toward the viewer. The ground is y=0.
{"sky":"day|sunset|night|space","caption":"short text","camera":{"pos":[x,y,z],"look":[x,y,z],"fov":45},"objects":[O]}
O is {"id":"car1","model":"NAME","pos":[x,y,z],"ry":0,"scale":1,"color":"#hex"}
"ry" is the turn in degrees around the up axis. Models face +x when ry is 0. "color" is optional.
NAME must be one of: ${names.join(", ")}.
Real sizes: car 4 m long, person 1.75 m, house 6 m, tree 5 m. Keep the whole action inside x -25..25, z -15..15.`;

const ANIMATOR_3D = (names) => `You are a 3D animator. ${FORMAT_3D(names)}
Each frame continues from the one before it: keep the same ids and models, and change positions, turns and the camera in small, smooth steps. Every frame is complete (include unchanged objects). Use at most 25 objects. Keep the camera steady unless the story needs a move. Reply with JSON only.`;
const API_URL = import.meta.env.VITE_API_BASE_URL || "";
async function call(cfg, system, prompt, signal) {
  for (let attempt = 0; ; attempt++) {
    const API_URL = import.meta.env.VITE_API_BASE_URL || "";

    const res = await fetch(`${API_URL}/api/generate/`, {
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

export async function animate({ cfg, story, total, fps, batch, plan, frames, signal, onPlan, onFrames, onStatus, mode = "2d", names = [] }) {
  const d3 = mode === "3d";
  const system = d3 ? ANIMATOR_3D(names) : ANIMATOR;
  if (!plan) {
    onStatus("Planning the story");
    const look = d3 ? `model (one of: ${names.join(", ")}), color, start position in meters` : "shapes, colors, size";
    plan = await call(cfg, "You storyboard short animations. Reply with JSON only.",
      `Story: ${story}\nTotal: ${total} frames at ${fps} fps.\nReturn {"characters":[{"id":"","look":"${look}"}],"beats":[{"from":1,"to":8,"action":""}]} covering every frame.`, signal);
    onPlan(plan);
  }
  const done = [...frames];
  while (done.length < total) {
    const from = done.length + 1, to = Math.min(total, done.length + batch);
    onStatus(`Drawing frames ${from} to ${to} of ${total}`);
    const out = await call(cfg, system,
      `Story: ${story}\nPlan: ${JSON.stringify(plan)}\nFPS: ${fps}. Total frames: ${total}.\nPrevious frame (${from - 1}): ${done.length ? JSON.stringify(done.at(-1)) : "none, this is the start"}\nDraw frames ${from} to ${to} in order, each built on the one before. Return {"frames":[...]} with exactly ${to - from + 1} frames.`, signal);
    const next = (out.frames || []).filter((f) => Array.isArray(d3 ? f?.objects : f?.shapes)).slice(0, to - from + 1);
    if (!next.length) throw new Error("The model returned no frames. Press Continue to retry.");
    done.push(...next);
    onFrames([...done]);
  }
}
