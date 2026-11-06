"""Serve the local model and rebuild its preview when Python source changes."""

import argparse
import json
import os
import subprocess
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import TypedDict
from urllib.parse import urlsplit

SOURCE = Path(__file__).resolve().parent
ROOT = SOURCE.parent
OUTPUT = ROOT / "build"


class ViewerState(TypedDict):
    building: bool
    revision: int
    error: str | None


STATE: ViewerState = {"building": True, "revision": 0, "error": None}
LOCK = threading.Lock()


def watch():
    previous = None
    while True:
        try:
            stamp = tuple(
                (path.name, path.stat().st_mtime_ns)
                for path in sorted(SOURCE.glob("*.py"))
            )
        except FileNotFoundError:
            continue  # An editor may replace a file during the scan.
        if stamp != previous:
            previous = stamp
            with LOCK:
                STATE.update(building=True, error=None)
            OUTPUT.mkdir(exist_ok=True)
            result = subprocess.run(
                [sys.executable, str(SOURCE / "build.py"), "--preview-only"],
                cwd=ROOT.parent,
                capture_output=True,
                text=True,
                check=False,
            )
            (OUTPUT / "viewer-build.log").write_text(result.stdout + result.stderr)
            with LOCK:
                STATE["building"] = False
                if result.returncode:
                    STATE["error"] = (result.stderr or result.stdout)[-6000:]
                else:
                    STATE["revision"] = (
                        OUTPUT / "preview.glb"
                    ).stat().st_mtime_ns // 1_000_000
                    STATE["error"] = None
        time.sleep(0.75)


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        route = urlsplit(self.path).path
        if route == "/api/status":
            with LOCK:
                data = json.dumps(STATE).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        files = {
            "/": SOURCE / "viewer.html",
            "/viewer.js": SOURCE / "viewer.js",
            "/model.glb": OUTPUT / "preview.glb",
        }
        if route.startswith("/vendor/"):
            base = ROOT / "node_modules" / "three"
            target = (base / route.removeprefix("/vendor/")).resolve()
            if not target.is_relative_to(base.resolve()):
                self.send_error(404)
                return
        else:
            target = files.get(route)
        if target is None or not target.is_file():
            self.send_error(404)
            return
        with target.open("rb") as source:
            self.send_response(200)
            self.send_header(
                "Content-Type",
                "model/gltf-binary"
                if target.suffix == ".glb"
                else self.guess_type(str(target)),
            )
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(os.fstat(source.fileno()).st_size))
            self.end_headers()
            self.copyfile(source, self.wfile)

    def log_message(self, format, *args):
        if args and str(args[1] if len(args) > 1 else "") not in {"200", "304"}:
            super().log_message(format, *args)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    threading.Thread(target=watch, daemon=True).start()
    print(f"Local CAD viewer: http://127.0.0.1:{args.port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
