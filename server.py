#!/usr/bin/env python3
"""
RozFit local server & optional Gemini Vision proxy.
Serves the mobile-first RozFit PWA and exposes POST /api/analyze-meal.
Uses Gemini 4 Hydrogen Interactions API when GEMINI_API_KEY is configured,
otherwise returns {"mode": "demo"} cleanly so the app works out-of-the-box.
"""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import ssl
import urllib.error
import urllib.request

APP_DIR = Path(__file__).resolve().parent


def load_env_key() -> str:
    env_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if env_key:
        return env_key
    for candidate in (APP_DIR / ".env", APP_DIR / ".env.local"):
        if candidate.is_file():
            for line in candidate.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line.startswith("GEMINI_API_KEY="):
                    return line.split("=", 1)[1].strip().strip('"').strip("'")
    return ""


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
                    "fiber": {"type": "integer"}
                },
                "required": ["name", "portion", "kcal", "protein", "carbs", "fat", "fiber"]
            }
        }
    },
    "required": ["dishName", "homeStyle", "confidence", "plainVerdict", "hairTip", "items"]
}


def call_gemini_meal_analysis(image_b64: str, mime_type: str, hint: str, mode: str, age: int, diet: str):
    api_key = load_env_key()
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
                "mime_type": mime_type or "image/jpeg"
            }
        ],
        "response_format": {
            "type": "text",
            "mime_type": "application/json",
            "schema": MEAL_SCHEMA
        }
    }

    req = urllib.request.Request(
        "https://generativelanguage.googleapis.com/v1beta/interactions",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
            "Api-Revision": "2026-05-20"
        },
        method="POST"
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


class RozFitHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def do_POST(self):
        if self.path != "/api/analyze-meal":
            self.send_error(404, "Not Found")
            return

        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 16 * 1024 * 1024:
            self._send_json(400, {"error": "Invalid payload size"})
            return

        try:
            body = json.loads(self.rfile.read(length).decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Invalid JSON"})
            return

        try:
            result = call_gemini_meal_analysis(
                image_b64=body.get("imageBase64", ""),
                mime_type=body.get("mimeType", "image/jpeg"),
                hint=body.get("hint", ""),
                mode=body.get("mode", "meal"),
                age=int(body.get("age", 25)),
                diet=body.get("diet", "veg")
            )
            if result:
                self._send_json(200, {"mode": "gemini", "result": result})
            else:
                self._send_json(200, {"mode": "demo"})
        except (urllib.error.URLError, TimeoutError, ValueError, KeyError):
            self._send_json(200, {"mode": "demo"})

    def _send_json(self, status: int, data: dict):
        encoded = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def log_message(self, format, *args):
        # Quiet clean request logging
        print(f"[RozFit] {self.address_string()} - {format % args}")


def main():
    host = os.environ.get("HOST", "0.0.0.0")
    port = int(os.environ.get("PORT", "8787"))
    handler = partial(RozFitHandler, directory=str(APP_DIR))
    server = ThreadingHTTPServer((host, port), handler)
    cert_file = os.environ.get("SSL_CERT", "").strip()
    key_file = os.environ.get("SSL_KEY", "").strip()
    if cert_file and key_file and Path(cert_file).is_file() and Path(key_file).is_file():
        ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        ctx.load_cert_chain(certfile=cert_file, keyfile=key_file)
        server.socket = ctx.wrap_socket(server.socket, server_side=True)
        print(f"RozFit running at https://{host}:{port}/")
    else:
        print(f"RozFit running at http://{host}:{port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()


if __name__ == "__main__":
    main()
