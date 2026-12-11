# SketchFlip

Turn a story into a hand-drawn flipbook or 3D animation. Type a story, pick a style (2D or 3D), and an AI model writes frame data. Your browser renders it smooth and polished. Export to MP4.

**Free, open-source, and you control the AI.** Bring your own API key (Gemini, Anthropic, OpenAI, etc.) or use free local models with Ollama.

## Quick start

**Requirements:** Python 3.10+, Node.js LTS, Git.

1. Clone or unzip this folder. Open two terminals in `sketchflip`.

**Terminal 1 (backend):**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # on Windows: venv\Scripts\activate
pip install -r requirements.txt
python manage.py runserver
```

**Terminal 2 (frontend):**
```bash
cd frontend
npm install
npm run dev
```

3. Open `http://localhost:5173` in a browser.

4. Pick a provider and model, write a story, press **Animate**, then **Play** and **Save video**.

**Next time:** Skip the install steps; just run `source venv/bin/activate && python manage.py runserver` and `npm run dev`.

## Styles

### 2D hand-drawn
Roughjs strokes with a boiling-line wobble (like a real flipbook). Fast, good for ads and sketches.
- 800×450 canvas, smooth blending at your FPS.
- Export: 1280×720 MP4 at 30 fps.

### 3D realistic
Three.js scenes with realistic lighting, shadows, and 14 built-in objects (car, house, tree, person, ufo, rocket, earth, building, boat, ball, cloud, mountain, road, box). Add your own glTF models.
- Full 3D camera control and object animation.
- 4 sky presets: day, sunset, night, space.
- Export: 1280×720 MP4 at 30 fps.

## Providers

Pick one and enter your API key (or use Ollama for free, local):

| Provider | Cost | Setup | Local |
|---|---|---|---|
| **Google Gemini** | Free tier (60 req/min) | Get key at ai.google.com | No |
| **Anthropic Claude** | Paid (but fast, good quality) | Get key at console.anthropic.com | No |
| **OpenAI** | Paid (GPT-4o recommended) | Get key at platform.openai.com | No |
| **OpenAI-compatible** | Varies | Set base URL (e.g., together.ai, deepseek, groq) | No |
| **Ollama (local)** | Free | Install ollama.com, download a model | Yes ✓ |

### Use Ollama for free local models

No API key, nothing leaves your computer, no rate limits. See [docs/OLLAMA.md](docs/OLLAMA.md) for setup.

**Quick start:**
1. Install from https://ollama.com/download.
2. Download a model: `ollama pull qwen2.5:7b` (or llama3.1:8b, llama3.2:3b, etc.).
3. In SketchFlip, pick "Ollama (local, free)", select your model, write a story.

## Add custom 3D objects

Place glTF models in `public/models/` and register them in `public/models/manifest.json`.

**Example:**

1. Download a `.glb` file (see [docs/3D.md](docs/3D.md) for sources).
2. Save it as `public/models/my-car.glb`.
3. Edit `public/models/manifest.json`:
   ```json
   {"my-car": "my-car.glb"}
   ```
4. The AI can now use `"model": "my-car"` in frames. It falls back to the built-in `car` if the glTF fails to load.

The app automatically scales glTF models to match built-in sizes (defined in `src/three/builders.js`). To use a custom size:
- Add the size to `SIZES` in `src/three/builders.js`: `my_object: 5`.
- Reference it in `manifest.json`: `{"my_object": "my-object.glb"}`.

See [docs/3D.md](docs/3D.md) for the full frame format and size constraints.

## Modify the code

SketchFlip is modular and open to changes. Here's the structure:

```
backend/
  api/
    providers.py    — LLM providers (gemini, anthropic, openai, ollama)
    views.py        — /api/generate/ and /api/ollama/models/ endpoints
  config/
    settings.py     — Django config
    urls.py         — Routes
  manage.py         — Django CLI

frontend/
  src/
    main.jsx        — React app, UI, state
    ai.js           — Prompts and frame generation loop
    blend.js        — 2D frame blending (splines, fade in/out)
    draw.js         — 2D rendering (roughjs strokes)
    export.js       — MP4 export via mediabunny
    three/
      builders.js   — 14 built-in 3D objects
      stage.js      — Three.js renderer, lighting, camera
      blend3d.js    — 3D frame blending
      catalog.js    — Model loading and manifest
      sample.js     — Sample 3D scene for testing
    style.css       — Styling
  vite.config.js    — Vite bundler config
```

### Common customizations

**Change the default story:**
Edit `src/main.jsx`, line 13:
```javascript
const [story, setStory] = useState("Your story here.");
```

**Adjust animation settings (FPS, batch size):**
Lines 14 in `src/main.jsx`:
```javascript
const [opt, setOpt] = useState({ fps: 8, seconds: 4, batch: 4 });
```

**Add a new 3D object (built-in shape):**
1. Add a function to `src/three/builders.js`:
   ```javascript
   export const builders = {
     // ... existing objects ...
     helicopter(c = 0x333333) {
       return group(mesh(box(2, 1, 4), mat(c), 0, 1, 0));
     }
   };
   ```
2. Add its size to `SIZES`:
   ```javascript
   export const SIZES = { ..., helicopter: 6 };
   ```
3. The AI can now use `"model": "helicopter"`.

**Change the sky lighting:**
Edit `src/three/stage.js`, the `SKIES` object:
```javascript
const SKIES = {
  day: { sky: 0x9fd0f5, ground: 0x6aa56a, sun: 0xfff2d6, hemi: 1.0, sunI: 2.6, pos: [30, 45, 20] },
  // ... other presets ...
};
```

**Add a new provider (AI API):**
1. Add a handler to `backend/api/providers.py`, function `ask()`.
2. Update `backend/api/views.py` to include it in the choice field.
3. Update `frontend/src/main.jsx` to show it in the provider dropdown.

**Run tests:**
```bash
# Backend
cd backend
python -m pytest api/

# Frontend
cd frontend
npm test
```

(Currently no tests are included. Add them as you modify.)

## Configuration

### Backend environment variables

Set before running `python manage.py runserver`:

```bash
export SECRET_KEY="your-secret"           # Random key for security
export DEBUG="1"                          # Enable debug mode (0 for production)
export EXTRA_API_HOSTS="api.example.com"  # Comma-separated list of allowed API hosts
export OLLAMA_NUM_CTX="8192"              # Context size for Ollama (default 8192, lower for 4GB RAM)
```

### Deployment (not recommended for this version)

This app is designed for local use. Before hosting publicly:
- Add HTTPS and authentication.
- Rate-limit API calls.
- Use a production server (Gunicorn, uWSGI) instead of Django dev server.
- Sanitize user input more aggressively.
- Add CORS headers and CSRF protection.

## Performance tips

**For small AI models (< 7B parameters):**
- Use fewer frames: 2–4 seconds at 8 fps.
- Set "Frames per call" to 1 or 2 (more calls, but each is simpler).
- Keep stories short and descriptive.

**For 3D export (MP4):**
- Rendering is slower than 2D. 10 seconds of animation takes ~1 minute to export.
- Use Chrome/Edge for best performance; Firefox is slower.

**Bundle size:**
- 2D mode: ~150 kB (gzipped).
- 3D mode adds ~400 kB (three.js).
- Load only what you use; both are lazy-loaded.

## Troubleshooting

**"Could not reach the provider"**
- Check your API key.
- Check your internet connection.
- For Ollama, ensure it's running: `ollama serve`.

**"The model returned no frames"**
- Try again (models are flaky sometimes).
- Use a larger model.
- Shorten your story or reduce "Frames per call" to 1.

**"Backend is not running"**
- Start it: `cd backend && python manage.py runserver`.
- Check it's on `http://localhost:8000/api/generate/` (you should get a 405 Method Not Allowed for GET, which is fine).

**MP4 export fails**
- Use Chrome, Edge, or Firefox (not Safari, which lacks WebCodecs).
- Try a shorter clip.
- Check browser console for errors (F12).

**Large bundle size**
- The 3D mode (three.js) is in a separate chunk. Disabling 3D in `main.jsx` saves 400 kB.

## Contributing

This is a free, open-source project. Bug reports and pull requests welcome.

**Before submitting a PR:**
- Test locally (both 2D and 3D, both Ollama and cloud API).
- Keep changes focused; one feature per PR.
- Update docs if you change user-facing behavior.
- Do not commit API keys or secrets.

## License

MIT. See [LICENSE](LICENSE).

## Third-party packages

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for all dependencies, versions, and licenses.

---

**Made with ❤️ for creators, animators, and storytellers.**

Questions? Open an issue on GitHub or email the maintainer.
