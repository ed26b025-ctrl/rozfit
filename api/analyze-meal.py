import json
import os
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler

MEAL_SCHEMA = {
    "type": "object",
    "properties": {
        "dishName": {"type": "string"},
        "homeStyle": {"type": "boolean"},
        "confidence": {"type": "string"},
        "plainVerdict": {"type": "string"},
        "hairTip": {"type": "string"},
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "portion": {"type": "string"},
                    "kcal": {"type": "integer"},
                    "protein": {"type": "integer"},
                    "carbs": {"type": "integer"},
                    "fat": {"type": "integer"},
                    "fiber": {"type": "integer"},
                },
                "required": ["name", "portion", "kcal", "protein", "carbs", "fat", "fiber"],
            },
        },
    },
    "required": ["dishName", "homeStyle", "confidence", "plainVerdict", "hairTip", "items"],
}


def call_gemini_meal_analysis(image_b64: str, mime_type: str, hint: str, mode: str, age: int, diet: str):
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key or not image_b64:
        return None

    prompt = (
        f"You are RozFit, a warm, non-judgmental Indian household nutrition assistant. "
        f"Analyze this {mode} photo for a user aged {age} with diet preference '{diet}'. "
        f"User hint: '{hint or 'none'}'. "
        "Identify foods using Indian household portions (katori, phulka, roti, cup, tbsp). "
        "Avoid intimidating medical or scientific jargon. Give one practical hair/health tip "
        "and a warm plain-language verdict."
    )

    payload = {
        "model": "gemini-4-hydrogen",
        "input": [
            {"type": "text", "text": prompt},
            {
                "type": "image",
                "data": image_b64,
                "mime_type": mime_type or "image/jpeg",
            },
        ],
        "response_format": {
            "type": "text",
            "mime_type": "application/json",
            "schema": MEAL_SCHEMA,
        },
    }

    req = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
            "Api-Revision": "2026-05-20",
        },
        method="POST",
    )

    with urllib.request.urlopen(req, timeout=25) as resp:
        raw = json.loads(resp.read().decode("utf-8"))

    text = raw.get("output_text")
    if not text and isinstance(raw.get("outputs"), list) and raw["outputs"]:
        last = raw["outputs"][-1]
        if isinstance(last, dict):
            text = last.get("text")
    if not text:
        return None
    return json.loads(text)


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8") if length > 0 else "{}"
            body = json.loads(raw)
        except Exception:
            body = {}

        image_b64 = body.get("imageBase64", "")
        mime_type = body.get("mimeType", "image/jpeg")
        hint = body.get("hint", "")
        mode = body.get("mode", "meal")
        age = int(body.get("age", 25))
        diet = body.get("diet", "veg")

        try:
            result = call_gemini_meal_analysis(image_b64, mime_type, hint, mode, age, diet)
            out = {"mode": "gemini", "analysis": result} if result else {"mode": "demo"}
        except Exception:
            out = {"mode": "demo"}

        payload = json.dumps(out).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.end_headers()
        self.wfile.write(payload)
