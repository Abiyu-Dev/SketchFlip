# Using local models (Ollama) with SketchFlip

Local models are free, private, and need no API key. Nothing leaves your computer.

## 1. Install Ollama (Windows 10)
1. Download the installer from https://ollama.com/download and run it.
2. Open Command Prompt and check it works:

       ollama --version

Ollama runs in the background and listens on http://127.0.0.1:11434.

## 2. Download a model
Pick one that fits your memory (RAM, or VRAM if you have a GPU). Windows itself uses about 2 GB, so leave room for it.

| Model | Download size | RAM needed | Good for |
|---|---|---|---|
| `qwen2.5:0.5b` | about 0.4 GB | 4 GB | Very weak PCs, only very simple scenes |
| `qwen2.5:1.5b` | about 1 GB | 4 GB (tight) | Weak PCs, simple scenes |
| `llama3.2:3b` | about 2 GB | 8 GB | Simple scenes |
| `llama3.1:8b` | about 5 GB | 16 GB | Best starting point |
| `qwen2.5:7b` | about 5 GB | 16 GB | Follows JSON format well |
| `qwen2.5:14b` | about 9 GB | 24 GB | Smoother, more detailed scenes |

    ollama pull llama3.1:8b

Check what you have installed with `ollama list`.

### Only 4 GB of RAM?
- Try `qwen2.5:1.5b` or `qwen2.5:0.5b`, close other programs, and keep "Frames per call" at 1. Expect simple drawings.
- Lower the context size to save memory: set `OLLAMA_NUM_CTX=4096` before starting the backend.
- Better: run Ollama on a stronger computer on your network and point SketchFlip at it (see Troubleshooting below).
- Or use a free cloud tier such as Google Gemini instead. Local models are optional.

## 3. Use it in SketchFlip
1. Start the backend and frontend as described in the README.
2. In the Provider list choose **Ollama (local, free)**.
3. Pick your model from the **Installed model** list. Press **Refresh models** if you just downloaded one.
4. Write a story and press **Animate**. No API key is needed.

SketchFlip sets "Frames per call" to 1 for Ollama, because small models make fewer mistakes on short batches. Raise it if your model handles it.

## Tips
- The first call is slow while the model loads into memory. Later calls are faster.
- Start with a short clip (for example 4 seconds at 8 fps) to see how your model does.
- If you see "The provider sent an empty or unexpected reply", try a larger model or lower "Frames per call" to 1.
- Stop and Continue work as usual. Stopping ends the request on SketchFlip's side; Ollama may finish the current reply in the background.
- Models under 3B parameters often return broken JSON.

## Troubleshooting
- **"Could not reach Ollama"**: start it with `ollama serve`, or open the Ollama app from the Start menu.
- **Model list is empty**: run `ollama pull llama3.1:8b`, then press Refresh models.
- **Very slow**: choose a smaller model. Check `ollama ps` to see whether it runs on the GPU or CPU.
- **Ollama on another computer**: SketchFlip only talks to localhost by default. Set `EXTRA_API_HOSTS=192.168.1.20` before starting the backend, then enter `http://192.168.1.20:11434` as the Ollama address. Only do this on a network you trust, since Ollama has no login.
