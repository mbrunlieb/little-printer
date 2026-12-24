#!/usr/bin/env python3
"""Nina's Magic Printer: home print server for a Raspberry Pi.

Serves the app on your home Wi-Fi and passes print jobs to the thermal
printer over USB. Uses only Python's standard library.

  GET  /              the app (www/index.html)
  GET  /api/status    is the printer plugged in?
  POST /api/print     raw ESC/POS bytes from the app -> printer
  POST /api/update    upload a new index.html (for app updates)
"""
import json, os, threading, glob
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

HERE = os.path.dirname(os.path.abspath(__file__))
WWW = os.path.join(HERE, 'www')
PORT = int(os.environ.get('PORT', '80'))
MAX_JOB = 20 * 1024 * 1024          # 20 MB is far more than any print needs
lock = threading.Lock()             # one print job at a time


def find_printer():
    """The printer shows up as /dev/usb/lp0 when plugged in by USB."""
    forced = os.environ.get('PRINTER_DEVICE')
    if forced:
        return forced
    found = sorted(glob.glob('/dev/usb/lp*'))
    return found[0] if found else None


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=WWW, **k)

    def reply(self, code, data):
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        if self.path in ('/', '/index.html'):
            self.send_header('Cache-Control', 'no-cache')  # always show the newest app
        super().end_headers()

    def read_body(self):
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > MAX_JOB:
            return None
        return self.rfile.read(n)

    def do_GET(self):
        if self.path.startswith('/api/status'):
            dev = find_printer()
            ok = bool(dev and os.path.exists(dev))
            return self.reply(200, {'server': True, 'printer': ok, 'device': dev if ok else None})
        return super().do_GET()

    def do_POST(self):
        if self.path.startswith('/api/print'):
            data = self.read_body()
            if not data:
                return self.reply(400, {'ok': False, 'error': 'empty or too large'})
            dev = find_printer()
            if not dev or not os.path.exists(dev):
                return self.reply(503, {'ok': False, 'error': 'printer not plugged in (no /dev/usb/lp0)'})
            try:
                with lock, open(dev, 'wb', buffering=0) as f:
                    for i in range(0, len(data), 4096):   # the USB driver paces this for us
                        f.write(data[i:i + 4096])
                return self.reply(200, {'ok': True, 'bytes': len(data)})
            except OSError as e:
                return self.reply(500, {'ok': False, 'error': str(e)})
        if self.path.startswith('/api/update'):
            data = self.read_body()
            if not data or not data.lstrip().lower().startswith(b'<!doctype html'):
                return self.reply(400, {'ok': False, 'error': 'that is not an index.html file'})
            tmp = os.path.join(WWW, 'index.html.new')
            with open(tmp, 'wb') as f:
                f.write(data)
            os.replace(tmp, os.path.join(WWW, 'index.html'))
            return self.reply(200, {'ok': True, 'bytes': len(data)})
        return self.reply(404, {'ok': False, 'error': 'not found'})

    def log_message(self, fmt, *args):
        if '/api/' in (args[0] if args else ''):
            super().log_message(fmt, *args)


if __name__ == '__main__':
    os.makedirs(WWW, exist_ok=True)
    print(f"Nina's Magic Printer server on port {PORT}, printer: {find_printer() or 'not found yet'}")
    ThreadingHTTPServer(('', PORT), Handler).serve_forever()
