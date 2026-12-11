# Using local models with SketchFlip (Ollama)

Free, private, offline. No API key, no rate limits, nothing leaves your computer.

## Install Ollama

1. Download from https://ollama.com/download (Windows, Mac, Linux).
2. Run the installer. It adds `ollama` to your PATH.
3. Test:
   ```bash
   ollama --version
   ```

Ollama runs in the background and listens on `http://127.0.0.1:11434`.

## Download a model

Ollama hosts free, open-source models on https://ollama.com/library. Pick based on your RAM and GPU:

| Model | Size | RAM needed | Speed | Quality | Good for |
|---|---|---|---|---|---|
| `qwen2.5:0.5b` | 0.4 GB | 4 GB | Very fast | Poor | Only ultra-simple scenes, 4 GB machines |
| `qwen2.5:1.5b` | 1 GB | 4–6 GB | Fast | Fair | Simple scenes, weak PCs |
| `llama3.2:3b` | 2 GB | 6–8 GB | Fast | Fair | Simple scenes |
| `llama3.1:8b` | 5 GB | 12–16 GB | Medium | Good | Recommended starting point |
| `qwen2.5:7b` | 5 GB | 12–16 GB | Medium | Good | Follows JSON well, good at structure |
| `llama2:7b` | 4 GB | 12–16 GB | Medium | Fair | Smaller alternative to 8b |
| `qwen2.5:14b` | 9 GB | 20–24 GB | Slow | Very good | Best output, overkill for ads |

**Download example:**
```bash
ollama pull qwen2.5:7b
```

**Check what you have:**
```bash
ollama list
```

## Use in SketchFlip

1. Start Ollama (usually runs in the background, or `ollama serve` from CLI).
2. Start SketchFlip backend and frontend as usual.
3. Open http://localhost:5173.
4. Provider: pick **Ollama (local, free)**.
5. Model: pick from the dropdown (press **Refresh models** if you just downloaded).
6. No API key needed. Write a story and animate.

## Tips for best results

- **First run is slow:** The model loads into memory (30s–2 min). Subsequent frames are faster.
- **Start small:** Try 2–4 seconds at 8 fps for your first test.
- **Frames per call:** 1 or 2 is safest for small models. Raise it only if the model handles it.
- **Stop and Continue work:** Animate 5 frames, review, then Continue for 5 more. Saves time debugging.
- **Simple stories:** "A car drives down the street" works better than complex narratives.
- **3D mode is slower:** The model must write more JSON per frame. Expect 3D generations to take longer.

## For 4 GB RAM machines

Only `qwen2.5:0.5b` and `qwen2.5:1.5b` fit. Even then, they will struggle with complex scenes. Options:

**Option 1: Use a smaller context**
Before starting the backend, set:
```bash
export OLLAMA_NUM_CTX=2048  # Reduces memory by ~50%
```

**Option 2: Close other apps**
Free up RAM (browser, IDE, etc.) before animating.

**Option 3: Run Ollama on another PC**
1. On a stronger computer: `ollama serve` (or start the Ollama app).
2. Set `EXTRA_API_HOSTS` before running SketchFlip backend:
   ```bash
   export EXTRA_API_HOSTS=192.168.1.20
   ```
3. In SketchFlip, Ollama address: `http://192.168.1.20:11434`.

**Option 4: Use a free cloud API**
Google Gemini has a free tier (60 req/min). Set up takes 5 min. See README.

## Troubleshooting

**"Could not reach Ollama. Is it running?"**
- Ollama isn't running. Start it: `ollama serve` or open the Ollama app (macOS).
- Check it's reachable: `curl http://127.0.0.1:11434/api/tags` (should return JSON).

**Model list is empty**
- Download a model: `ollama pull qwen2.5:7b`.
- Press **Refresh models** in SketchFlip.

**"The provider sent an empty or unexpected reply"**
- The model returned broken JSON. Try again.
- Use a larger model (8B instead of 3B).
- Lower "Frames per call" to 1 (each frame is simpler).
- Shorten your story.

**Very slow or hanging**
- Model is running on CPU instead of GPU. Check: `ollama ps`.
- On Windows/Mac, the Ollama app shows GPU status.
- Lower context size: `export OLLAMA_NUM_CTX=4096`.
- Use a smaller model.

**Out of memory**
- Close other apps and try again.
- Lower context size: `export OLLAMA_NUM_CTX=2048`.
- Use a smaller model (3B or 1.5B).
- Run Ollama on another PC.

**Stop isn't working / takes too long**
- Stop halts SketchFlip's side. Ollama may finish the reply in the background.
- Press Stop again or restart Ollama: `ollama ps` then `kill <pid>`.

## Which model for which task?

- **Ads / short clips:** `qwen2.5:7b` or `llama3.1:8b`. Good balance of speed and quality.
- **2D hand-drawn:** Any model works, but output quality matters. Use 7B+.
- **3D realistic:** Better models produce more consistent object placement. Use 8B+.
- **Weak PC (4–8 GB):** `qwen2.5:1.5b` or `llama3.2:3b`. Simple scenes only.
- **Strong PC (20+ GB):** `qwen2.5:14b` for best output.

## Advanced: Run Ollama without the app

If you don't want the Ollama app running, start it from the CLI:
```bash
ollama serve
```

Keep the terminal open. Stop it with Ctrl+C.

## Notes

- Models are downloaded to `~/.ollama/models` (or `%USERPROFILE%\.ollama\models` on Windows).
- Ollama supports running on GPU. Enable in the app settings or via `CUDA_VISIBLE_DEVICES`.
- Each model is a `.gguf` file, compressed and optimized for CPU inference.
- Output quality varies. If a model fails often, try another or a larger size.


