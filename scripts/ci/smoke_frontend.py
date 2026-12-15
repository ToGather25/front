#!/usr/bin/env python3
"""Exercise the built Nginx image over HTTP and local trusted HTTPS."""
import argparse
import json
from pathlib import Path
import re
import secrets
import socket
import ssl
import subprocess
import tempfile
import time
import urllib.error
import urllib.request


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, message, headers, new_url):
        return None


def run(*args, **kwargs):
    return subprocess.run(list(args), check=True, text=True, **kwargs)


def request(url, context=None, method="GET", host="localhost"):
    handlers = [NoRedirect()]
    if context:
        handlers.append(urllib.request.HTTPSHandler(context=context))
    opener = urllib.request.build_opener(*handlers)
    req = urllib.request.Request(url, headers={"Host": host}, method=method)
    try:
        with opener.open(req, timeout=10) as response:
            return response.status, response.headers, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.headers, error.read()


def published_port(container, port):
    output = run("docker", "port", container, f"{port}/tcp", capture_output=True).stdout
    return int(output.strip().rsplit(":", 1)[1])


def wait_ready(url, context=None):
    for _ in range(60):
        try:
            if request(url, context)[0] == 200:
                return
        except (OSError, urllib.error.URLError):
            pass
        time.sleep(0.5)
    raise RuntimeError("Nginx did not become ready")


def verify(base, protocol, context=None):
    status, headers, html = request(base + "/", context)
    assert status == 200 and b'id="root"' in html, "React index missing"
    assert request(base + "/some/deep/react/route", context)[2] == html, "SPA fallback broken"
    for path in ["/assets/does-not-exist.js", "/missing.js", "/.env", "/actuator/health", "/actuator/env", "/actuator/prometheus", "/actuator/info/other"]:
        assert request(base + path, context)[0] == 404, path
    code, info_headers, body = request(base + "/actuator/info", context)
    info = json.loads(body)
    assert code == 200 and info["path"] == "/actuator/info", "Build info route not proxied"
    assert info["host"] == "localhost" and info["proto"] == protocol
    assert info_headers.get("Cache-Control") == "no-store", "Build info must not be cached"
    assert request(base + "/actuator/info", context, "HEAD")[0] == 200
    assert request(base + "/actuator/info", context, "POST")[0] == 403
    for path in ["/index.html", "/sw.js"]:
        code, response_headers, _ = request(base + path, context)
        assert code == 200 and "no-cache" in response_headers.get("Cache-Control", ""), path
    assets = re.findall(rb'(?:src|href)="(/assets/[^\"]+)"', html)
    assert assets, "No built assets"
    code, asset_headers, _ = request(base + assets[0].decode(), context)
    assert code == 200 and "immutable" in asset_headers.get("Cache-Control", "")
    status, _, body = request(base + "/api/smoke?sample=1", context)
    data = json.loads(body)
    assert status == 200 and data["path"] == "/api/smoke?sample=1", "API URI was stripped"
    assert data["host"] == "localhost" and data["proto"] == protocol, "Forwarded origin incorrect"
    print(f"PASS: {protocol} SPA, assets/cache, private paths, API URI/origin", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image")
    image = parser.parse_args().image
    network = "frontend-smoke-" + secrets.token_hex(5)
    containers = []
    run("docker", "network", "create", network, stdout=subprocess.DEVNULL)
    try:
        with tempfile.TemporaryDirectory(prefix="frontend-smoke-") as directory:
            root = Path(directory)
            webroot = root / "webroot"
            challenge = webroot / ".well-known/acme-challenge/probe"
            challenge.parent.mkdir(parents=True)
            challenge.write_text("acme-probe")
            mock = root / "upstream.conf"
            mock.write_text('events {}\nhttp { server { listen 8080; location / { default_type application/json; return 200 \'{"path":"$request_uri","host":"$http_host","proto":"$http_x_forwarded_proto"}\'; } } }\n')
            backend = network + "-app"
            containers.append(backend)
            run("docker", "run", "-d", "--name", backend, "--network", network, "--network-alias", "app", "--entrypoint", "nginx", "-v", f"{mock}:/tmp/upstream.conf:ro", image, "-c", "/tmp/upstream.conf", "-g", "daemon off;", stdout=subprocess.DEVNULL)
            frontend = network + "-http"
            containers.append(frontend)
            run("docker", "run", "-d", "--name", frontend, "--network", network, "-e", "SITE_DOMAIN=localhost", "-e", "TLS_ENABLED=false", "-p", "127.0.0.1::80", image, stdout=subprocess.DEVNULL)
            base = "http://127.0.0.1:" + str(published_port(frontend, 80))
            wait_ready(base + "/healthz")
            verify(base, "http")

            cert = root / "certificates/live/localhost"
            cert.mkdir(parents=True)
            config = root / "openssl.cnf"
            config.write_text('[req]\ndistinguished_name=dn\nx509_extensions=san\nprompt=no\n[dn]\nCN=localhost\n[san]\nsubjectAltName=DNS:localhost,DNS:www.localhost,IP:127.0.0.1\nbasicConstraints=critical,CA:TRUE\n')
            run("openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1", "-config", str(config), "-keyout", str(cert / "privkey.pem"), "-out", str(cert / "fullchain.pem"), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            secure = network + "-https"
            containers.append(secure)
            run("docker", "run", "-d", "--name", secure, "--network", network, "-e", "SITE_DOMAIN=localhost", "-e", "TLS_ENABLED=true", "-v", f"{root / 'certificates'}:/etc/letsencrypt:ro", "-v", f"{webroot}:/var/www/certbot:ro", "-p", "127.0.0.1::80", "-p", "127.0.0.1::443", image, stdout=subprocess.DEVNULL)
            context = ssl.create_default_context(cafile=str(cert / "fullchain.pem"))
            secure_base = "https://127.0.0.1:" + str(published_port(secure, 443))
            wait_ready(secure_base + "/healthz", context)
            verify(secure_base, "https", context)
            status, headers, _ = request("http://127.0.0.1:" + str(published_port(secure, 80)) + "/some/route")
            assert status == 308 and headers["Location"] == "https://localhost/some/route"

            http_base = "http://127.0.0.1:" + str(published_port(secure, 80))
            route = "/%EC%A3%BC%EB%B3%B4?issue=1&next=%2Faccount"
            for base_url, tls_context in [(http_base, None), (secure_base, context)]:
                status, headers, _ = request(base_url + route, tls_context, host="www.localhost")
                assert status == 308 and headers["Location"] == "https://localhost" + route, "www redirect lost path or query"
            for host in ["localhost", "www.localhost"]:
                status, _, body = request(http_base + "/.well-known/acme-challenge/probe", host=host)
                assert status == 200 and body == b"acme-probe", "ACME challenge unavailable on " + host
            with socket.create_connection(("127.0.0.1", published_port(secure, 443)), timeout=10) as connection:
                with context.wrap_socket(connection, server_hostname="www.localhost"):
                    pass
            print("PASS: www trusted TLS and canonical redirect preserve encoded path/query; both ACME hosts work", flush=True)

            for env in [["SITE_DOMAIN=localhost", "TLS_ENABLED=true"], ["SITE_DOMAIN=bad;hostname", "TLS_ENABLED=false"]]:
                args = ["docker", "run", "--rm", "--network", "none"]
                for value in env:
                    args.extend(["-e", value])
                result = subprocess.run(args + [image], text=True, capture_output=True, timeout=15)
                assert result.returncode != 0, "Invalid configuration was accepted"
            print("PASS: redirect, trusted local TLS, missing certificate and unsafe hostname refusal", flush=True)
    finally:
        for container in reversed(containers):
            subprocess.run(["docker", "rm", "-f", container], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(["docker", "network", "rm", network], check=True, stdout=subprocess.DEVNULL)


if __name__ == "__main__":
    main()
