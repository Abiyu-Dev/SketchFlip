# Development guide

Deep dive into SketchFlip's architecture, design decisions, and internals.

## Architecture overview

SketchFlip is a client-heavy app with a thin backend proxy. The browser does all rendering; the backend just forwards requests to LLMs.

```
User browser
    ↓
React (main.jsx)
    ├→ AI.js (prompts, calls backend)
    ├→ Blend.js (frame interpolation)
    ├→ Draw.js or three/stage.js (rendering)
    └→ Export.js (MP4 encoding)
         ↓
    Backend (Django)
         ├→ Providers.py (LLM logic)
         └→ Views.py (REST endpoints)
              ↓
         External LLM (Gemini, Anthropic, Ollama, etc.)
```

## Frame generation flow

### 2D frames

```
user input (story, seconds, fps)
    ↓
animate() in ai.js
    ├→ call backend /api/generate/ with SYSTEM="storyboard"
    │    └→ backend calls LLM, gets JSON: {characters, beats}
    │
    ├→ for each batch of frames:
    │    ├→ call backend with SYSTEM="animator"
    │    │    └→ backend calls LLM, gets {frames: [...]}
    │    └→ validate frames (must have .shapes array)
    │
    └→ onFrames callback updates React state
         └→ component re-renders
```

Each frame is:
```json
{
  "bg": "#fffdf7",
  "caption": "text",
  "shapes": [
    {"type": "line", "pts": [[0,0], [100,100]], "color": "#222", "w": 3, "closed": true, "fill": "#ff0000"},
    {"type": "circle", "x": 50, "y": 50, "r": 20, "color": "#000"},
    {"type": "text", "x": 10, "y": 10, "text": "Hello", "size": 28, "color": "#000"}
  ]
}
```

### 3D frames

Same generation flow, but:
- LLM gets SYSTEM="animator_3d" with object catalog (car, house, tree, ...).
- LLM outputs `{frames: [{sky, caption, camera, objects}]}`.
- Validation: `.objects` array required.

Each frame is:
```json
{
  "sky": "day",
  "caption": "A car drives by",
  "camera": {"pos": [0, 5, 20], "look": [0, 2, 0], "fov": 45},
  "objects": [
    {"id": "car1", "model": "car", "pos": [0, 0, 0], "ry": 90, "scale": 1, "color": "#c0392b"}
  ]
}
```

## Frame blending (smoothing)

When you enable "Smooth motion", SketchFlip interpolates between AI keyframes.

### 2D blending (blend.js)

For each pair of keyframes `a` and `b`:
1. Find matching shapes by `id` (or by position + type).
2. For each numeric property (x, y, r, w, size), use `Interpolation.CatmullRom()` from tween.js.
   - CatmullRom uses 4 points: `[prev, a, b, next]`.
   - Gives C1 continuous curves (smooth velocity).
3. Colors: mix RGB channels linearly.
4. Shapes that appear/disappear: fade in/out via `alpha`.

Result: smooth motion even if the AI only gives 1 frame per second.

### 3D blending (three/blend3d.js)

Same idea:
1. Match objects by `id`.
2. Interpolate `pos` (position), `ry` (rotation), `scale`.
3. For rotation, use `wrap()` to take the short way around (350 → 10 is 20 degrees, not 340).
4. Interpolate `camera.pos` and `camera.look` and `camera.fov`.
5. Sky and caption switch at t=0.5 (not smoothed).

## Rendering

### 2D (draw.js)

```javascript
draw(ctx, frame, index) {
  // Frame index used to seed the wobble RNG
  // So frame 0 always looks the same, frame 1 always looks the same, etc.
  
  ctx.fillRect(...); // background
  
  for (const shape of frame.shapes) {
    if (shape.type === "line" || "circle")
      path(ctx, pts, closed, rng); // rng() returns a seeded wobble offset
      ctx.stroke(); // roughjs-style jagged line
  }
}
```

The wobble is **deterministic per frame**. So if you pause and play, the lines don't flicker. Wobble frequency is 12 Hz (BOIL_RATE).

### 3D (three/stage.js)

```javascript
render(frame) {
  // Set sky: background color, lighting, fog
  // Set camera: position, lookat, fov
  // For each object in frame:
  //   - Reuse or create a mesh from builders[name]() or glTF cache
  //   - Set position, rotation, scale
  //   - Set visibility (fade with scale * alpha)
  
  renderer.render(scene, camera);
}
```

Objects fade by scaling down (uniform scale), not by reducing opacity. This keeps shadows and lighting consistent.

## MP4 export (export.js)

Uses `mediabunny`, which wraps the browser's WebCodecs API.

**2D path:**
1. Create an offscreen canvas (1280×720).
2. Scale context to draw 2D at that resolution (src is 800×450).
3. For each output frame k (at 30 fps):
   - Calculate input position: `k * fps / outFps` (e.g., k=10 at 8 fps input = frame 2.67).
   - Blend between frames 2 and 3.
   - Draw to canvas.
   - `source.add(timestamp, duration)` encodes the frame.

**3D path:**
1. Create an offscreen canvas and Three.js stage on it.
2. Same loop, but render with `stage.render()` instead of `draw()`.
3. Preload glTF models first (async).

Both output H.264 (Chrome/Edge) or VP9 (Firefox), depending on browser support.

## Backend (Django)

### Providers.py

Handles all LLM logic. Each provider has its own:
- **Request format** (how to send the prompt).
- **Response format** (how to extract the text).
- **API endpoint**.

Example: Ollama uses a POST to `http://127.0.0.1:11434/api/chat` with `{"model", "messages", "options"}` and returns `{"message": {"content": "..."}}.

### Views.py

REST endpoints:
- `POST /api/generate/`: Takes provider, model, api_key, system, prompt. Returns `{"text": "..."}` or `{"error": "..."}`.
- `GET /api/ollama/models/`: Lists installed Ollama models. Returns `{"models": ["qwen:7b", ...]}`.

### Security

- API keys are **not logged or stored** (they're POSTed and immediately used).
- Base URL is validated against a whitelist (HOSTS).
- Model names are regex-validated (alphanumeric, dash, colon, slash only).

## Frontend state (main.jsx)

Key state variables:
- `cfg`: provider, api_key, model, base_url.
- `story`: user text.
- `opt`: fps, seconds, batch size.
- `frames`: array of rendered frames.
- `plan`: storyboard (characters, beats).
- `i`: current frame index.
- `playing`, `busy`, `recording`: playback and generation state.
- `mode`: "2d" or "3d".
- `smooth`: enable frame blending.
- `installed`: list of Ollama models (fetched on demand).

### Effects (useEffect hooks)

1. **Load model names** (on mount): fetch Ollama catalog.
2. **Static render** (on frame/mode change): draw frame at index i (or render 3D).
3. **Playback loop** (on play): `requestAnimationFrame` loop, advances frame every 1/fps seconds.

Playback uses rAF, not `setInterval`, so it's tied to screen refresh. Smooth blending happens here: `frameAt(frames, pos, smooth, blendFunc)`.

## Performance tuning

### Bundle size

- **2D only:** ~150 kB gzipped (no three.js).
- **3D adds:** ~400 kB for three.js + builders + stage.
- **Total:** ~180 kB gzipped for both modes combined (Vite code-split).

Lazy import: `import("./three/stage.js")` only loads when 3D mode is used.

### Generation time

Varies by provider and model:
- Cloud (Gemini, Claude): 10–30s per batch.
- Ollama on GPU (7B model): 20–60s per batch.
- Ollama on CPU (3B model): 2–5 min per batch.

Batch size matters: 1 frame is simpler for the LLM, but 4 frames amortizes the API call overhead.

### Export time

MP4 encoding is slow on CPU:
- 10 seconds of animation (300 frames at 30 fps): ~1 min on Chrome, ~2 min on Firefox.
- Use GPU encoding if available (Chrome on NVIDIA/AMD is fast).

## Extending SketchFlip

### Add a new provider

1. Update `backend/api/providers.py`:
   ```python
   if provider == "myapi":
       d = post("https://myapi.com/v1/chat", headers, body)
       return d["response"]["text"]
   ```

2. Update `backend/api/views.py` to include "myapi" in the choice field.

3. Update `frontend/src/main.jsx` to show it in the dropdown.

### Add a new 3D object

1. Add builder function to `src/three/builders.js`.
2. Add size to `SIZES`.
3. AI automatically learns the new name via the prompt.

### Add a new feature (e.g., object colors from hex palette)

1. Extend the frame schema in `src/ai.js` (update FORMAT).
2. Update the AI prompt to explain the new field.
3. Update rendering (draw.js or stage.js) to use the field.
4. Update blending (blend.js or blend3d.js) to interpolate the field if needed.
5. Test with mocked LLM responses.

## Testing strategy

**No tests are included**, but here's how to add them:

**Backend (pytest):**
```python
# backend/api/tests.py
from unittest import mock
from django.test import Client
from .providers import ask, ProviderError

def test_ollama():
    with mock.patch("requests.post") as m:
        m.return_value.json.return_value = {"message": {"content": "{}"}}
        result = ask("ollama", "", "qwen", "", "s", "p")
        assert result == "{}"
```

**Frontend (vitest + React Testing Library):**
```javascript
// frontend/src/__tests__/blend.test.js
import { describe, it, expect } from "vitest";
import { blendFrames, frameAt } from "../blend";

describe("blendFrames", () => {
  it("should blend two 2D frames", () => {
    const a = { shapes: [{x: 0, y: 0}] };
    const b = { shapes: [{x: 100, y: 100}] };
    const result = blendFrames(a, b, 0.5);
    expect(result.shapes[0].x).toBeCloseTo(50, 1);
  });
});
```

## Debugging tips

**Backend:**
- Add `print()` statements in `providers.py` to log requests/responses.
- Use `curl` to test endpoints: `curl -X POST http://localhost:8000/api/generate/ -H "Content-Type: application/json" -d '{...}'`.

**Frontend:**
- Open DevTools (F12).
- In Console, inspect `window.sessionStorage` for cached data.
- Use React DevTools to inspect component state.
- Check Network tab to see API calls and responses.

**3D rendering:**
- In stage.js, `console.log(this.scene)` to inspect the Three.js scene graph.
- Use Three.js Inspector (Chrome extension) to debug lighting and shadows.

## Design decisions

**Why no database?**
- SketchFlip is stateless. Frames are computed on-demand, not stored.
- Users own their API keys; we don't manage credentials.

**Why mediabunny for MP4 export?**
- It wraps the browser's WebCodecs API (H.264/VP9).
- Avoids server-side video encoding (slow, expensive).
- Works offline (after initial load).

**Why blending with splines (CatmullRom)?**
- Smooth velocity (C1 continuous).
- Avoids linear interpolation artifacts (jerky motion).
- Minimal overhead (just a cubic polynomial per value).

**Why 3D objects are scaled to fit, not prescaled?**
- glTF models have different sizes (some 1m, some 10m).
- Scaling on load normalizes them to a canonical size (car = 4.2m).
- Makes the LLM's job easier (all cars are the same size).

**Why fade with scale, not opacity?**
- Opacity doesn't affect shadows. Scaling (s*alpha) is both visual and physically correct.
- Avoids overlap artifacts when objects fade.

---

**Questions or ideas?** File an issue on GitHub!
