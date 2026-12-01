#!/usr/bin/env python3
"""Deploy an immutable frontend image using OIDC and temporary Lightsail SSH keys."""
import argparse
import base64
import hashlib
import ipaddress
import json
import os
from pathlib import Path
import re
import shlex
import subprocess
import tempfile
import urllib.request


def validate_image(image, component="frontend"):
    repository = {"frontend": "front", "backend": "back"}[component]
    if not re.fullmatch(r"ghcr\.io/togather25/" + repository + r"@sha256:[0-9a-f]{64}", image):
        raise ValueError("Expected the selected ToGather component image pinned to sha256")
    return image


def aws(region, operation, *args):
    result = subprocess.run(
        ["aws", "lightsail", operation, *args, "--region", region, "--output", "json", "--no-cli-pager"],
        check=True, text=True, capture_output=True,
    )
    return json.loads(result.stdout)


def host_key_lines(address, keys):
    lines = []
    for key in keys:
        algorithm = key.get("algorithm", "")
        if algorithm not in {"ssh-rsa", "ssh-ed25519", "ecdsa-sha2-nistp256", "ecdsa-sha2-nistp384", "ecdsa-sha2-nistp521"}:
            continue
        public = key.get("publicKey", "").strip().split()
        if len(public) >= 2 and public[0] == algorithm:
            encoded = public[1]
        elif len(public) == 1:
            encoded = public[0]
        else:
            continue
        blob = base64.b64decode(encoded, validate=True)
        fingerprint = "SHA256:" + base64.b64encode(hashlib.sha256(blob).digest()).decode().rstrip("=")
        if key.get("fingerprintSHA256") and key["fingerprintSHA256"] != fingerprint:
            raise ValueError("AWS host key fingerprint mismatch")
        lines.append(f"{address} {algorithm} {encoded}\n")
    if not lines:
        raise ValueError("AWS returned no usable SSH host keys; refusing an unverified connection")
    return "".join(lines)


def ssh_rule(rules):
    for rule in rules:
        if rule.get("state") != "open":
            continue
        if rule.get("protocol") == "all":
            raise ValueError("Instance has an unrestricted protocol rule; restrict the firewall first")
        if rule.get("protocol") == "tcp" and rule.get("fromPort", 0) <= 22 <= rule.get("toPort", 0):
            if rule.get("fromPort") != 22 or rule.get("toPort") != 22:
                raise ValueError("SSH must have a dedicated port-22 firewall rule")
            if any(ipaddress.ip_network(value).prefixlen == 0 for value in rule.get("cidrs", []) + rule.get("ipv6Cidrs", [])):
                raise ValueError("SSH is open to the whole internet; restrict it before enabling CD")
            return {key: rule.get(key, []) for key in ["cidrs", "ipv6Cidrs", "cidrListAliases"]}
    return {"cidrs": [], "ipv6Cidrs": [], "cidrListAliases": []}


def cleanup_state(path):
    state_file = Path(path)
    if not state_file.exists():
        return
    state = json.loads(state_file.read_text())
    if not re.fullmatch(r"[A-Za-z0-9_-]+", state["instance"]):
        raise ValueError("Invalid instance in cleanup state")
    network = ipaddress.ip_network(state["cidr"])
    if network.version != 4 or network.prefixlen != 32 or not network.network_address.is_global:
        raise ValueError("Cleanup may only close one public runner IPv4")
    aws(state["region"], "close-instance-public-ports", "--instance-name", state["instance"],
        "--port-info", json.dumps({"fromPort": 22, "toPort": 22, "protocol": "tcp", "cidrs": [str(network)], "ipv6Cidrs": [], "cidrListAliases": []}))
    state_file.unlink()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cleanup-state")
    parser.add_argument("--state-file")
    parser.add_argument("--instance")
    parser.add_argument("--region", default="ap-northeast-2")
    parser.add_argument("--image")
    parser.add_argument("--component", choices=["frontend", "backend"], default="frontend")
    parser.add_argument("--pull-only", action="store_true", help="Stage an image during initial bootstrap; do not start or update services")
    parser.add_argument("--registry-user")
    args = parser.parse_args()
    if args.cleanup_state:
        cleanup_state(args.cleanup_state)
        return
    if not all([args.instance, args.image, args.registry_user, args.state_file]):
        parser.error("deploy requires --instance, --image, --registry-user and --state-file")
    if not re.fullmatch(r"[A-Za-z0-9_-]+", args.instance):
        raise ValueError("Invalid instance name")
    validate_image(args.image, args.component)
    token = os.environ.get("GHCR_TOKEN", "")
    if not token or "\n" in token:
        raise ValueError("GHCR_TOKEN must contain the current job token")
    instance = aws(args.region, "get-instance", "--instance-name", args.instance)["instance"]
    tags = {t["key"]: t.get("value") for t in instance.get("tags", [])}
    if tags.get("Project") != "ToGather" or tags.get("Environment") != "production" or tags.get("Name") != args.instance:
        raise ValueError("Instance must have the expected Project, Environment and Name tags")
    if instance.get("state", {}).get("name") != "running":
        raise ValueError("Target instance is not running")
    address = str(ipaddress.IPv4Address(instance["publicIpAddress"]))
    if not ipaddress.ip_address(address).is_global:
        raise ValueError("Expected a public instance IPv4")
    with urllib.request.urlopen("https://checkip.amazonaws.com", timeout=10) as response:
        runner = ipaddress.IPv4Address(response.read().decode().strip())
    if not runner.is_global:
        raise ValueError("Unable to determine the runner public IPv4")
    runner_cidr = f"{runner}/32"
    original = ssh_rule(aws(args.region, "get-instance-port-states", "--instance-name", args.instance)["portStates"])
    temporary_rule = not any(runner in ipaddress.ip_network(cidr) for cidr in original["cidrs"])
    state_file = Path(args.state_file)
    if state_file.exists():
        raise ValueError("A firewall cleanup state already exists; clean it before deploying")
    with tempfile.TemporaryDirectory(prefix="togather-deploy-") as directory:
        access = aws(args.region, "get-instance-access-details", "--instance-name", args.instance, "--protocol", "ssh")["accessDetails"]
        if access["ipAddress"] != address or access.get("instanceName") != args.instance:
            raise ValueError("SSH identity does not match the selected instance")
        username = access["username"]
        if not re.fullmatch(r"[a-z_][a-z0-9_-]*", username):
            raise ValueError("Invalid SSH user")
        private = Path(directory) / "identity"
        certificate = Path(directory) / "identity-cert.pub"
        known_hosts = Path(directory) / "known_hosts"
        private.write_text(access["privateKey"] + "\n")
        private.chmod(0o600)
        certificate.write_text(access["certKey"] + "\n")
        known_hosts.write_text(host_key_lines(address, access.get("hostKeys", [])))
        port = {"fromPort": 22, "toPort": 22, "protocol": "tcp"}
        try:
            if temporary_rule:
                opening = dict(port, **original)
                opening["cidrs"] = sorted(set(original["cidrs"] + [runner_cidr]))
                # Mark before the request: even a timeout after acceptance must trigger cleanup.
                state_file.write_text(json.dumps({"instance": args.instance, "region": args.region, "cidr": runner_cidr}))
                state_file.chmod(0o600)
                aws(args.region, "open-instance-public-ports", "--instance-name", args.instance, "--port-info", json.dumps(opening))
            remote = ["sudo", "-n", "python3", "/opt/togather/scripts/deploy/server_deploy.py", args.component, args.image, "--registry-user", args.registry_user]
            if args.pull_only:
                remote.append("--pull-only")
            command = shlex.join(remote)
            subprocess.run([
                "ssh", "-i", str(private), "-o", f"CertificateFile={certificate}",
                "-o", f"UserKnownHostsFile={known_hosts}", "-o", "StrictHostKeyChecking=yes",
                "-o", "BatchMode=yes", "-o", "IdentitiesOnly=yes", "-o", "ConnectTimeout=20",
                "-o", "ServerAliveInterval=20", "-o", "ServerAliveCountMax=3",
                f"{username}@{address}", command,
            ], input=token + "\n", text=True, check=True, timeout=600)
        finally:
            cleanup_state(state_file)


if __name__ == "__main__":
    main()
