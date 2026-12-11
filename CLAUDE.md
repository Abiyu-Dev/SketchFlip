# SketchFlip

Turns a story into a hand-drawn flipbook animation.
- Frontend: React + Vite in `frontend/`
- Backend: Django REST Framework in `backend/`
- Users bring their own AI provider, model and API key.
- Public, free-to-use GitHub project. Dev machine is Windows 10 (use Git Bash / Unix syntax in shell).

## Goal
Animations smooth and polished enough for short ads and content creators.
Works well with downloaded local Ollama models, with user-facing docs on how to use them.

## Rules
- Work on one phase at a time.
- Keep token use low: read only the files you need, make small edits, and don't rewrite files that work.
- Never call a paid AI API to test. Use sample frame data.
- Never store, log or commit API keys.
- Keep Stop and Continue working.
- Prefer maintained packages over copied code. Examples: roughjs, @tweenjs/tween.js, mediabunny (MPL-2.0).
- Record added packages in THIRD_PARTY_NOTICES.md (name, version, license, purpose).

## Notes
- Avoid repo-wide globs from the root: they hit node_modules and time out. Search inside `frontend/src` or `backend/` instead.
