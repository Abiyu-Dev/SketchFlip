# SketchFlip Release Notes

## v1.0.0 — 3D-ready animations with local model support

A complete rewrite and expansion of SketchFlip. Turn stories into smooth, ad-ready animations with your own AI.

### New in this release

#### Phase 1: Local Ollama models
- **Free, offline inference.** Download models like `qwen2.5:7b` and run them locally. No API key, no rate limits, no internet (after setup).
- **Seamless integration.** Pick "Ollama (local, free)" in the app. SketchFlip auto-detects installed models.
- **4 GB RAM support.** Even weak PCs can run small models like `qwen2.5:1.5b`.
- **Docs:** See [docs/OLLAMA.md](docs/OLLAMA.md) for model sizes, setup, and troubleshooting.

#### Phase 2: Smooth, hand-drawn 2D animation
- **Frame blending.** In-between frames are interpolated via spline curves. Motion is fluid even if the AI only gives 1 frame per second.
- **Roughjs hand-drawn style.** Strokes wobble at 12 Hz for that authentic flipbook feel.
- **MP4 export.** 1280×720 at 30 fps. No more WebM; MP4 plays everywhere.
- **Smooth motion toggle.** Try it on and off; use whatever feels right.

#### Phase 3: Realistic 3D animations
- **14 built-in objects.** Car, house, tree, person, ufo, rocket, earth, building, boat, ball, cloud, mountain, road, box. All modeled with Three.js geometry.
- **Professional lighting.** Key light, fill light, hemisphere lighting. Shadows, fog, four sky presets (day, sunset, night, space).
- **Custom 3D models.** Add `.glb` files to `public/models/` and register in `manifest.json`. Use Sketchfab, Quaternius, or Kenney assets.
- **Camera control.** The AI moves the camera: position, lookat, field of view.
- **Mode toggle.** Switch between 2D and 3D with a radio button. Smooth blending works for both.
- **Docs:** See [docs/3D.md](docs/3D.md) for the frame format, how to add models, and size constraints.

### Technical highlights

- **React + Vite (frontend):** Fast dev experience, lazy-loaded chunks.
- **Django REST Framework (backend):** Minimal proxy; all rendering happens in the browser.
- **Three.js for 3D:** Full WebGL with shadows, materials, and camera control.
- **tween.js for blending:** CatmullRom splines on frame interpolation (position, rotation, colors).
- **mediabunny for MP4:** WebCodecs encoding, no server-side video processing.
- **Vite code-split:** 2D mode is ~150 kB; 3D adds ~400 kB (three.js).

### For developers

- **Fully modular code.** Add new providers, 3D objects, or UI features without touching existing logic.
- **Comprehensive docs:** [CONTRIBUTING.md](CONTRIBUTING.md) for setup and PR guide, [DEVELOPMENT.md](DEVELOPMENT.md) for architecture and internals.
- **No external secrets.** API keys are not logged or stored; all rendering is client-side.
- **Easy to test.** Mocked LLM responses included in the backend; sample 3D scene works without AI calls.

### Breaking changes

This is a rewrite. If you used earlier versions:
- Frame schema changed (2D: `.shapes` array; 3D: `.objects` + `.camera`).
- Backend now has `/api/ollama/models/` endpoint.
- UI completely redesigned (mode selector, model dropdown, 3D stage).

**Migration:** Existing frame data is incompatible. Start fresh with new stories.

### Known limitations

- **No glTF lighting/materials.** Imported models use the stage's global lighting; custom materials are ignored.
- **No animated glTF.** Skeletal animation not supported; only static meshes.
- **No custom skies.** Four presets only; can't load HDRI backgrounds yet.
- **Safari MP4 export fails.** Safari lacks WebCodecs. Use Chrome, Edge, or Firefox.
- **Bundle size.** 3D mode adds 400 kB (three.js). Acceptable trade-off for the feature.

### Installation & usage

**Quick start (5 min):**
```bash
git clone https://github.com/abiyudev/sketchflip.git
cd sketchflip
# Terminal 1
cd backend && python -m venv venv && source venv/bin/activate && pip install -r requirements.txt && python manage.py runserver
# Terminal 2
cd frontend && npm install && npm run dev
# Open http://localhost:5173
```

**With Ollama (10 min):**
1. Install Ollama from https://ollama.com/download.
2. Download a model: `ollama pull qwen2.5:7b`.
3. Use SketchFlip as above, pick "Ollama (local, free)".

See [README.md](README.md) for full setup and [docs/](docs/) for guides.

### Contributors

Built with AI-assisted development (Claude). Code is open and ready for community contributions.

### What's next?

- **Animated glTF support.** Play skeletal animations driven by AI-written keyframes.
- **HDRI skies.** Load 360° sky images for realistic lighting.
- **Audio sync.** Add music or voiceover, sync animations to it.
- **Batch rendering.** Export multiple videos in sequence (useful for YouTube shorts).
- **Web deployment.** Self-hosted instance guide for creators.

---

**Try it now:** Download, run locally, make something beautiful. No signup, no ads, no limits. Just your stories, your AI, your hardware.

**GitHub:** https://github.com/abiyudev/sketchflip
**License:** MIT
