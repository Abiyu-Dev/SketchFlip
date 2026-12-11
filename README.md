# SketchFlip
Type a story, get a hand-drawn flipbook animation. An AI model writes drawing data frame by frame; your browser draws it.
React + Django REST Framework. Bring your own API key (Gemini, Anthropic, or any OpenAI-compatible provider), or run free local models with Ollama: see [docs/OLLAMA.md](docs/OLLAMA.md).

## Run 
1. Install Python 3.10+ (tick "Add to PATH"), Node.js LTS and Git.
2. Unzip, then open two Command Prompt windows in the `sketchflip` folder.

Window 1 (backend):

    cd backend
    python -m venv venv
    venv\Scripts\activate
    pip install -r requirements.txt
    python manage.py runserver

Window 2 (frontend):

    cd frontend
    npm install
    npm run dev

3. Open http://localhost:5173

Next time, skip `python -m venv venv` and the two install commands.





## Notes
- Your key goes from the browser to your local backend to the provider. It is not saved or logged.
- Each batch is one API call. "Frames per call = 1" is strict frame-by-frame but uses more quota.
- For another OpenAI-compatible host, set `EXTRA_API_HOSTS=host1,host2` before starting the backend.
- This setup is for local use. Before hosting it publicly, add HTTPS, rate limiting and a production server.
