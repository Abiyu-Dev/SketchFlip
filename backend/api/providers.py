import os, re
from urllib.parse import urlparse
import requests

HOSTS = {"api.openai.com", "openrouter.ai", "api.groq.com", "api.deepseek.com",
         "api.mistral.ai", "api.x.ai"} | set(filter(None, os.getenv("EXTRA_API_HOSTS", "").split(",")))

class ProviderError(Exception):
    def __init__(self, message, status=502):
        super().__init__(message)
        self.status = status

OLLAMA_URL = "http://127.0.0.1:11434"
LOCAL = ("localhost", "127.0.0.1", "::1")

def ollama_base(base_url):
    """Return a safe Ollama base URL. Only this machine, or hosts you add to EXTRA_API_HOSTS."""
    u = urlparse(base_url or OLLAMA_URL)
    if u.scheme not in ("http", "https") or not u.hostname or (u.hostname not in LOCAL and u.hostname not in HOSTS):
        raise ProviderError("Ollama host not allowed. Use localhost, or add the host to EXTRA_API_HOSTS.", 400)
    return f"{u.scheme}://{u.netloc}"

def ollama_models(base_url):
    base = ollama_base(base_url)
    try:
        r = requests.get(base + "/api/tags", timeout=5, allow_redirects=False)
        r.raise_for_status()
        return sorted(m["name"] for m in r.json().get("models", []))
    except (requests.RequestException, KeyError, TypeError, ValueError):
        raise ProviderError("Could not reach Ollama. Is it running? Try: ollama serve")

def post(url, headers, body, timeout=180):
    try:
        r = requests.post(url, headers=headers, json=body, timeout=timeout, allow_redirects=False)
    except requests.RequestException:
        raise ProviderError("Could not reach the provider. Check your connection.")
    if r.status_code != 200:
        raise ProviderError(f"Provider returned {r.status_code}: {r.text[:300]}",
                            r.status_code if 400 <= r.status_code < 600 else 502)
    return r.json()

def ask(provider, key, model, base_url, system, prompt):
    if not re.fullmatch(r"[\w.\-:/]+", model) or ".." in model:
        raise ProviderError("That model name is not valid.", 400)
    user = [{"role": "user", "content": prompt}]
    try:
        if provider == "ollama":
            d = post(ollama_base(base_url) + "/api/chat", {},
                     {"model": model, "stream": False, "format": "json",
                      "messages": [{"role": "system", "content": system}] + user,
                      "options": {"num_ctx": int(os.getenv("OLLAMA_NUM_CTX", "8192")), "temperature": 0.7}}, timeout=600)
            return d["message"]["content"]
        if provider == "gemini":
            model = model.removeprefix("models/")
            d = post(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                     {"x-goog-api-key": key},
                     {"systemInstruction": {"parts": [{"text": system}]},
                      "contents": [{"role": "user", "parts": [{"text": prompt}]}],
                      "generationConfig": {"responseMimeType": "application/json"}})
            return "".join(p.get("text", "") for p in d["candidates"][0]["content"]["parts"])
        if provider == "anthropic":
            d = post("https://api.anthropic.com/v1/messages",
                     {"x-api-key": key, "anthropic-version": "2023-06-01"},
                     {"model": model, "max_tokens": 8000, "system": system, "messages": user})
            return "".join(b.get("text", "") for b in d["content"])
        u = urlparse(base_url)
        local = u.hostname in ("localhost", "127.0.0.1") and u.hostname in HOSTS
        if u.hostname not in HOSTS or (u.scheme != "https" and not local):
            raise ProviderError("Host not allowed. Add it to EXTRA_API_HOSTS.", 400)
        d = post(base_url.rstrip("/") + "/chat/completions", {"Authorization": f"Bearer {key}"},
                 {"model": model, "messages": [{"role": "system", "content": system}] + user})
        return d["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError, ValueError):
        raise ProviderError("The provider sent an empty or unexpected reply. Try again.")
