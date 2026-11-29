"""SafeExit launcher.

Starts a small local web server (Python standard library only, no installs)
and opens the SafeExit evacuation simulator in your browser.

    python safeexit.py            # opens http://localhost:8765
    python safeexit.py --port 9000
    python safeexit.py --no-browser
"""
import argparse
import functools
import http.server
import socket
import socketserver
import sys
import threading
import webbrowser
from pathlib import Path

WEB_DIR = Path(__file__).resolve().parent / "web"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    """Serves the web/ folder with correct types and without console noise."""

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript",
        ".woff2": "font/woff2",
        ".html": "text/html; charset=utf-8",
    }

    def log_message(self, fmt, *args):  # keep the terminal clean during the demo
        pass


def free_port(start: int) -> int:
    """Return the first free port at or after `start`."""
    for port in range(start, start + 50):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", port)) != 0:
                return port
    raise RuntimeError("No free port found")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the SafeExit simulator locally.")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()

    if not (WEB_DIR / "index.html").exists():
        sys.exit("web/index.html not found. Run this from the SafeExit folder.")

    port = free_port(args.port)
    handler = functools.partial(QuietHandler, directory=str(WEB_DIR))
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("127.0.0.1", port), handler) as httpd:
        url = f"http://localhost:{port}/"
        print("=" * 52)
        print("  SafeExit  ·  AI fire-evacuation simulator")
        print(f"  Running at {url}")
        print("  Press Ctrl+C to stop.")
        print("=" * 52)
        if not args.no_browser:
            threading.Timer(0.8, lambda: webbrowser.open(url)).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


if __name__ == "__main__":
    main()
