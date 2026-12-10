"""Recette isolée Next.js → FastAPI, avec YouTube simulé."""

import argparse
from contextlib import contextmanager
import json
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.request import ProxyHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
OPENER = build_opener(ProxyHandler({}))


@contextmanager
def process(command, *, cwd, env, log, pass_fds=()):
    with log.open("w") as output:
        child = subprocess.Popen(
            command, cwd=cwd, env=env, stdout=output, stderr=subprocess.STDOUT, pass_fds=pass_fds,
        )
        try:
            yield child
        finally:
            if child.poll() is None:
                child.terminate()
                try:
                    child.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    child.kill()
                    child.wait()


def request(base, path, *, payload=None, origin=None):
    headers = {"Content-Type": "application/json"} if payload is not None else {}
    if origin is not None:
        headers["Origin"] = origin
    data = json.dumps(payload).encode() if payload is not None else None
    try:
        response = OPENER.open(Request(base + path, data=data, headers=headers), timeout=5)
    except HTTPError as error:
        response = error
    with response:
        return response.status, response.headers.get("Cache-Control"), json.load(response)


def wait_until_ready(child, log, url=None):
    deadline = time.monotonic() + 30
    while child.poll() is None and time.monotonic() < deadline:
        if url is None:
            match = re.search(r"Local:\s+http://(?:localhost|127\.0\.0\.1):(\d+)", log.read_text())
            if match:
                url = f"http://127.0.0.1:{match[1]}"
        if url:
            try:
                if request(url, "/api/health")[::2] == (200, {"status": "ok"}):
                    return url
            except (URLError, TimeoutError, ValueError):
                pass
        time.sleep(0.1)
    raise RuntimeError(f"Serveur de recette indisponible ({log.name})")


def copy_frontend(target, node_modules):
    source = ROOT / "frontend"
    target.mkdir()
    for name in ("package.json", "package-lock.json", "next.config.ts", "tsconfig.json", "postcss.config.mjs"):
        shutil.copy2(source / name, target / name)
    for name in ("src", "public"):
        shutil.copytree(source / name, target / name)
    shutil.copytree(node_modules, target / "node_modules", symlinks=True, ignore=shutil.ignore_patterns(".cache"))


def check_proxy(url, quota):
    assert request(url, "/api/health")[::2] == (200, {"status": "ok"})
    path = "/api/videos/search"
    assert request(url, path)[:2] == (405, "no-store")
    for origin in (None, "https://external.test"):
        status, cache, body = request(url, path, payload={"q": "baseline"}, origin=origin)
        assert (status, cache, body["error"]["code"]) == (403, "no-store", "search_origin_forbidden")
    status, cache, body = request(url, path, payload={}, origin=url)
    assert (status, cache, body["error"]["code"]) == (422, "no-store", "invalid_parameters")
    assert not quota.exists()

    status, cache, body = request(url, path, payload={"q": "baseline"}, origin=url)
    assert (status, cache, body["page_number"], body["searches_remaining"]) == (200, "no-store", 1, 19)
    assert [video["id"] for video in body["items"]] == ["baseline-a"]
    assert body["next_page_token"] and body["next_page_signature"]
    assert json.loads(quota.read_text())["count"] == 1
    print("Proxy : santé 200, POST simulé 200, refus 403/405/422, no-store et 1 réservation.")


def run(work, node_modules, browser):
    frontend = work / "frontend"
    quota = work / "quota.json"
    copy_frontend(frontend, node_modules)
    backend_env = {**os.environ, "PYTHONPATH": os.pathsep.join(map(str, (ROOT / "backend", ROOT / "scripts/tests"))),
                   "PYTHONDONTWRITEBYTECODE": "1", "BASELINE_QUOTA_PATH": str(quota), "BASELINE_ORIGIN_PATH": str(work / "origin")}
    with socket.socket() as listener:
        listener.bind(("127.0.0.1", 0))
        backend_url = f"http://127.0.0.1:{listener.getsockname()[1]}"
        backend_log = work / "backend.log"
        with process(
            [sys.executable, "-m", "uvicorn", "baseline_upstream:app", "--fd", str(listener.fileno())],
            cwd=work, env=backend_env, log=backend_log, pass_fds=(listener.fileno(),),
        ) as backend:
            listener.close()
            wait_until_ready(backend, backend_log, backend_url)
            env = {**os.environ, "BACKEND_INTERNAL_URL": backend_url, "NEXT_TELEMETRY_DISABLED": "1"}
            build_log = work / "build.log"
            with build_log.open("w") as output:
                subprocess.run(["npm", "run", "build"], cwd=frontend, env=env,
                               stdout=output, stderr=subprocess.STDOUT, check=True, timeout=180)
            print("Build isolé : Next.js/Turbopack réussi.")
            next_log = work / "next.log"
            with process(
                ["node", "node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "0"],
                cwd=frontend, env=env, log=next_log,
            ) as next_server:
                url = wait_until_ready(next_server, next_log)
                (work / "origin").write_text(url)
                check_proxy(url, quota)
                if browser:
                    subprocess.run(["node", str(ROOT / "scripts/tests/baseline_browser.cjs"), url],
                                   check=True, timeout=60)
                    assert json.loads(quota.read_text())["count"] == 3
                    print("Proxy + navigateur : 3 réservations au total, dont 2 dans le navigateur.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--node-modules", type=Path, default=ROOT / "frontend/node_modules")
    parser.add_argument("--browser", action="store_true", help="Exécuter aussi le parcours Chromium via Playwright Core.")
    args = parser.parse_args()
    if not __debug__:
        parser.error("Lancer sans optimisation Python pour conserver les assertions.")
    if not args.node_modules.is_dir():
        parser.error("Installer les dépendances verrouillées frontend avant la recette.")
    with tempfile.TemporaryDirectory(prefix="youfinder-baseline-") as directory:
        work = Path(directory)
        try:
            run(work, args.node_modules, args.browser)
        except Exception:
            for log in sorted(work.glob("*.log")):
                print(f"--- {log.name} ---\n{log.read_text()[-5000:]}", file=sys.stderr)
            raise


if __name__ == "__main__":
    main()
