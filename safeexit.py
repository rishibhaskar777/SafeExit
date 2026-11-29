"""SafeExit launcher.

Starts the Python AI server and opens the 3D simulator in your browser.
Standard library only: nothing to install.

    python safeexit.py            # opens http://localhost:8765
    python safeexit.py --port 9000
    python safeexit.py --no-browser
"""
import sys

if sys.version_info < (3, 9):
    sys.exit("SafeExit needs Python 3.9 or newer. Get it from https://www.python.org/downloads/")

import argparse  # noqa: E402
import http.server  # noqa: E402
import socket  # noqa: E402
import threading  # noqa: E402
import webbrowser  # noqa: E402

from safeexit_ai.server import Handler, WEB_DIR  # noqa: E402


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
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", port), Handler)
    url = f"http://localhost:{port}/"
    print("=" * 56)
    print("  SafeExit - AI fire-evacuation simulator")
    print("  AI engine: Python (A*, BFS, agents, fire model)")
    print(f"  Running at {url}")
    print("  Press Ctrl+C to stop.")
    print("=" * 56)
    if not args.no_browser:
        threading.Timer(0.8, lambda: webbrowser.open(url)).start()
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
