"""Serves the ride locally, like `python3 -m http.server`, plus a small pass-through for the few open-data
services a web page can't read directly (hessenschau.de's news feed, BBC News, a busy Overpass server).

    python3 serve.py            then open http://localhost:8791/
    python3 serve.py 9000       on another port
    python3 serve.py 8791 0.0.0.0   for the whole local network too (on the Pi beside ergoFACE, for an iPad)

Only the hosts listed in ALLOWED can be reached through /proxy?url=..., and only over https.
"""
import os, subprocess, sys, urllib.parse
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
HOST = sys.argv[2] if len(sys.argv) > 2 else 'localhost'     # only this machine, unless asked
ALLOWED = {'www.hessenschau.de', 'www.tagesschau.de', 'feeds.bbci.co.uk', 'overpass-api.de', 'overpass.private.coffee', 'ovp.dresel.systems', 'maps.vk.com', 'maps.mail.ru',
           'api.hoehendaten.de', 'nominatim.openstreetmap.org', 'routing.openstreetmap.de'}


def allowed(url):
    """https to one of the ALLOWED hosts, written plainly: no user name, no other port."""
    try: u = urllib.parse.urlsplit(url)
    except ValueError: return False
    return u.scheme == 'https' and u.netloc.lower() in ALLOWED


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw): super().__init__(*a, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')        # always the latest files while working on the ride
        super().end_headers()

    def _proxy(self, body=None):
        q = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
        if 'ping' in q: return self._send(200, b'ok', 'text/plain')
        url = (q.get('url') or [''])[0]
        # curl rather than urllib: the Python that ships with macOS can't talk TLS to some of these servers
        # -g: brackets in an address are just characters, not a list of addresses. Redirects are followed here, one at a
        # time, so that each new address is checked against ALLOWED as well.
        cmd = ['curl', '-q', '-sS', '-g', '--proto', '=https', '--compressed', '-m', '180', '-A', 'golden-hour-ride (local)', '-w', '\n%{http_code} %{redirect_url} %{content_type}']
        if body is not None: cmd += ['--data-binary', '@-', '-H', 'Content-Type: ' + self.headers.get('Content-Type', 'application/octet-stream')]
        for _ in range(6):
            if not allowed(url): return self._send(403, b'not allowed', 'text/plain')
            r = subprocess.run(cmd + ['--', url], input=body, capture_output=True)
            if r.returncode: return self._send(502, r.stderr or b'fetch failed', 'text/plain')
            data, _, tail = r.stdout.rpartition(b'\n')
            code, onward, ctype = tail.decode().split(' ', 2)
            if not onward or body is not None: break
            url = onward
        else: return self._send(502, b'too many redirects', 'text/plain')
        self._send(int(code or 502), data, ctype or 'application/octet-stream')

    def _send(self, code, data, ctype):
        self.send_response(code); self.send_header('Content-Type', ctype); self.send_header('Content-Length', str(len(data)))
        self.end_headers(); self.wfile.write(data)

    def do_GET(self):
        if self.path.startswith('/proxy'): return self._proxy()
        super().do_GET()

    def do_POST(self):
        if not self.path.startswith('/proxy'): return self._send(405, b'', 'text/plain')
        self._proxy(self.rfile.read(int(self.headers.get('Content-Length') or 0)))


if __name__ == '__main__':
    print(f'Golden Hour Ride on http://{"localhost" if HOST == "localhost" else HOST}:{PORT}/  (Ctrl+C to stop)')
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()
