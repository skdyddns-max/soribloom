# -*- coding: utf-8 -*-
"""소리블룸 선생님 — 바탕화면 앱.

이 맥 안(127.0.0.1)에서만 열리는 작은 서버로 소리블룸 폴더를 띄우고, 네이티브 창으로 dashboard.html 을 연다.
선생님 열쇠는 비공개 폴더(private/teacher-key.txt)에서 바로 읽으므로 따로 입력하지 않는다.
"""
import functools
import http.server
import pathlib
import socket
import threading
import time
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
HOST, PORT = "127.0.0.1", 8091
URL = f"http://{HOST}:{PORT}/dashboard.html"


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")      # 늘 최신 파일·최신 기록
        super().end_headers()

    def log_message(self, *a):
        pass


def _port_in_use():
    with socket.socket() as s:
        s.settimeout(0.3)
        return s.connect_ex((HOST, PORT)) == 0


def _serve():
    srv = http.server.ThreadingHTTPServer((HOST, PORT), functools.partial(Handler, directory=str(ROOT)))
    srv.serve_forever()


def _wait(timeout=10):
    end = time.time() + timeout
    while time.time() < end:
        try:
            urllib.request.urlopen(URL, timeout=0.5)
            return
        except Exception:
            time.sleep(0.2)


def main():
    if not _port_in_use():
        threading.Thread(target=_serve, daemon=True).start()
        _wait()
    import webview
    webview.create_window("소리블룸 선생님", URL, width=1280, height=860, min_size=(900, 620))
    webview.start()


if __name__ == "__main__":
    main()
