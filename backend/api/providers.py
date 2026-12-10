import os, re
from urllib.parse import urlparse
import requests

HOSTS = {"api.openai.com", "openrouter.ai", "api.groq.com", "api.deepseek.com",
         "api.mistral.ai", "api.x.ai"} | set(filter(None, os.getenv("EXTRA_API_HOSTS", "").split(",")))

class ProviderError(Exception):
    def __init__(self, message, status=502):
        super().__init__(message)
        self.status = status

def post(url, headers, body):
    try:
        r = requests.post(url, headers=headers, json=body, timeout=180, allow_redirects=False)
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
