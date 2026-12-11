# Contributing to SketchFlip

Thanks for considering a contribution! This guide will help you get started.

## Setup

1. Clone the repo:
   ```bash
   git clone https://github.com/abiyudev/sketchflip.git
   cd sketchflip
   ```

2. Backend:
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # on Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

3. Frontend:
   ```bash
   cd frontend
   npm install
   ```

## Running locally

**Terminal 1 (backend):**
```bash
cd backend
source venv/bin/activate
python manage.py runserver
```

**Terminal 2 (frontend):**
```bash
cd frontend
npm run dev
```

Then open http://localhost:5173.

## Project structure

```
backend/
  api/
    providers.py    — LLM provider logic (gemini, anthropic, openai, ollama)
    views.py        — REST endpoints
  config/
    settings.py     — Django configuration
    urls.py         — Route definitions
  manage.py         — Django management CLI
  requirements.txt  — Python dependencies

frontend/
  src/
    main.jsx        — React root component, UI state
    ai.js           — Prompts, frame generation loop
    blend.js        — Frame interpolation (2D and 3D)
    draw.js         — 2D rendering with roughjs
    export.js       — MP4 export via mediabunny
    three/
      builders.js   — Built-in 3D objects
      stage.js      — Three.js scene, rendering, lighting
      blend3d.js    — 3D frame interpolation
      catalog.js    — Model loading and manifest
      sample.js     — Test scene
    style.css       — Styling
  vite.config.js    — Vite bundler config
  package.json      — Node dependencies

docs/
  OLLAMA.md         — Ollama setup and troubleshooting
  3D.md             — 3D animation guide

CLAUDE.md           — Development rules (for AI-assisted coding)
THIRD_PARTY_NOTICES.md — Dependencies and licenses
```

## Code style

- **Python:** Follow PEP 8. Use `black` for formatting (not enforced, but appreciated).
- **JavaScript:** Use ES6+, React hooks. Prettier is not configured, but keep code readable.
- **Git commits:** Keep them focused. Write clear messages. Example:
  ```
  Add Ollama provider support

  - New ollama() handler in providers.py
  - API endpoint at /api/ollama/models/
  - UI mode selector in main.jsx
  ```

## Making changes

### Adding a new LLM provider

1. Add a handler in `backend/api/providers.py`, function `ask()`:
   ```python
   if provider == "myapi":
       d = post("https://myapi.com/v1/chat", headers, body)
       return d["response"]["text"]
   ```

2. Update `backend/api/views.py`, the `GenerateSerializer` choices:
   ```python
   provider = serializers.ChoiceField(["gemini", "anthropic", "openai", "ollama", "myapi"])
   ```

3. Add validation if needed (e.g., API key format, base URL whitelist).

4. Update frontend `src/main.jsx` to show it in the provider dropdown:
   ```javascript
   <option value="myapi">My API</option>
   ```

5. Test with a mocked API (see backend tests below).

### Adding a new 3D object (built-in)

1. Add a function to `src/three/builders.js`:
   ```javascript
   export const builders = {
     // ... existing objects ...
     helicopter(c = 0x333333) {
       const fuselage = mesh(cyl(0.4, 0.3, 3), mat(c), 0, 1.5, 0);
       const rotor = mesh(box(5, 0.05, 0.3), mat(c), 0, 3, 0);
       return group(fuselage, rotor);
     }
   };
   ```

2. Add its size to `SIZES`:
   ```javascript
   export const SIZES = { ..., helicopter: 6 };
   ```

3. Test: Run `npm run dev`, pick 3D mode, and use the sample scene (it won't include your object, but you can edit `sample.js` to test).

### Adding a glTF model slot

1. Download a `.glb` file (or use an existing model).
2. Place it in `public/models/my-model.glb`.
3. Add to `public/models/manifest.json`:
   ```json
   {"my_object": "my-model.glb"}
   ```
4. The AI can now use `"model": "my_object"` in frames.

**To set a custom size:**
Add to `SIZES` in `src/three/builders.js`:
```javascript
export const SIZES = { ..., my_object: 5 };
```

### Modifying prompts

Prompts are in `src/ai.js`. Each has a `FORMAT` (data structure), a `SYSTEM` (behavior), and a user `prompt` (task).

**2D example:**
```javascript
const ANIMATOR = `You are a flipbook animator. ${FORMAT}
Each frame continues from the one before it...`;
```

**3D example:**
```javascript
const ANIMATOR_3D = (names) => `You are a 3D animator. ${FORMAT_3D(names)}
Each frame continues from the one before it...`;
```

To adjust: edit the string directly, then test with `npm run dev`.

### Adding UI features

UI is in `src/main.jsx`. It's a single React component with hooks for state and effects.

**To add a toggle:**
```javascript
const [myFeature, setMyFeature] = useState(false);
// In the form:
<label className="check">
  <input type="checkbox" checked={myFeature} onChange={(e) => setMyFeature(e.target.checked)} />
  My feature
</label>
```

**To add a dropdown:**
```javascript
const [quality, setQuality] = useState("medium");
// In the form:
<select value={quality} onChange={(e) => setQuality(e.target.value)}>
  <option value="low">Low</option>
  <option value="medium">Medium</option>
  <option value="high">High</option>
</select>
```

Then wire it into the animation logic (e.g., pass to `animate()`).

## Testing

### Backend tests

```bash
cd backend
python -m pytest api/
```

Currently there are no tests in the repo. Add them like this:

```python
# backend/api/tests.py
from django.test import TestCase, Client
from .providers import ask, ProviderError
from unittest import mock

class ProviderTests(TestCase):
    def test_ollama_no_key(self):
        with mock.patch("requests.post") as mock_post:
            mock_post.return_value.status_code = 200
            mock_post.return_value.json.return_value = {"message": {"content": "{}"}}
            result = ask("ollama", "", "qwen:7b", "", "s", "p")
            assert result == "{}"
```

### Frontend build & bundle check

```bash
cd frontend
npm run build
```

Check the output sizes. The bundle should be ~640 kB (gzipped: ~180 kB for 2D, +100 kB for 3D).

### Manual testing checklist

Before submitting a PR:

- [ ] Backend starts without errors: `python manage.py runserver`
- [ ] Frontend builds and starts: `npm run dev`
- [ ] 2D mode works: pick a provider, write a story, animate, play, export MP4
- [ ] 3D mode works: same as above, but pick 3D mode
- [ ] Ollama works: pick Ollama (local, free), select a model, animate
- [ ] Stop and Continue work: press Stop mid-animation, then Continue
- [ ] MP4 export works: check the file plays in a media player

## Common issues

**Backend doesn't start**
- Python version? Must be 3.10+: `python --version`.
- Virtual env activated? `source venv/bin/activate`.
- Dependencies installed? `pip install -r requirements.txt`.

**Frontend doesn't start**
- Node version? Should be LTS (18+): `node --version`.
- Dependencies installed? `npm install`.
- Port 5173 in use? Kill the process: `lsof -ti:5173 | xargs kill -9`.

**Tests fail**
- Venv activated? `source venv/bin/activate`.
- Pytest installed? `pip install pytest pytest-django`.
- Test database isolated? Tests use an in-memory SQLite by default.

**Bundle is huge**
- Three.js is ~400 kB (unavoidable if 3D is enabled).
- If you remove 3D mode, delete `src/three/` and imports, saves ~400 kB.

## Performance considerations

- **API calls:** Ollama is slow (10–30s per batch on CPU). Cache results if possible.
- **Rendering:** 3D MP4 export is slow (scales with clip length). Consider showing a progress bar.
- **Memory:** Avoid storing all frames in memory at once. SketchFlip keeps them in state; consider using IndexedDB for very long clips.

## Documentation

- Keep docs updated when you change user-facing behavior.
- Write code comments for complex logic (e.g., spline blending, provider detection).
- Update README.md if you add features.
- Add code examples if you add new providers or 3D objects.

## Submitting a PR

1. Fork the repo (or create a branch if you have push access).
2. Create a feature branch: `git checkout -b feature/my-feature`.
3. Make your changes.
4. Test thoroughly (see checklist above).
5. Commit with clear messages: `git commit -m "Add my feature"`.
6. Push: `git push origin feature/my-feature`.
7. Open a PR with a description of what changed and why.

**PR template (optional):**
```
## What does this PR do?
Briefly describe the feature or fix.

## Why?
Why is this change needed?

## How to test?
Step-by-step instructions for someone to verify it works.

## Screenshots / output?
Paste MP4 export, error message, etc. if relevant.
```

## Questions?

Open an issue on GitHub or reach out to the maintainer. We're here to help!

---

**Happy coding!** 🎬
