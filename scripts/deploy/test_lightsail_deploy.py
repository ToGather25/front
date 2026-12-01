import base64
import hashlib
import unittest

from lightsail_deploy import host_key_lines, ssh_rule, validate_image


class DeploymentIdentityTests(unittest.TestCase):
    def test_image_requires_expected_repository_and_immutable_digest(self):
        valid = "ghcr.io/togather25/front@sha256:" + "a" * 64
        self.assertEqual(validate_image(valid), valid)
        for invalid in ["ghcr.io/togather25/front:latest", "ghcr.io/another/front@sha256:" + "a" * 64, valid + "; id"]:
            with self.assertRaises(ValueError):
                validate_image(invalid)

    def test_backend_images_cannot_be_confused_with_frontend_releases(self):
        backend = "ghcr.io/togather25/back@sha256:" + "b" * 64
        self.assertEqual(validate_image(backend, "backend"), backend)
        with self.assertRaises(ValueError):
            validate_image(backend, "frontend")
        with self.assertRaises(ValueError):
            validate_image("ghcr.io/togather25/front@sha256:" + "a" * 64, "backend")

    def test_host_key_is_pinned_to_the_authenticated_aws_response(self):
        blob = b"test public key bytes"
        encoded = base64.b64encode(blob).decode()
        fingerprint = "SHA256:" + base64.b64encode(hashlib.sha256(blob).digest()).decode().rstrip("=")
        key = {"algorithm": "ssh-ed25519", "publicKey": "ssh-ed25519 " + encoded, "fingerprintSHA256": fingerprint}
        self.assertEqual(host_key_lines("203.0.113.5", [key]), "203.0.113.5 ssh-ed25519 " + encoded + "\n")
        with self.assertRaises(ValueError):
            host_key_lines("203.0.113.5", [dict(key, fingerprintSHA256="SHA256:wrong")])
        with self.assertRaises(ValueError):
            host_key_lines("203.0.113.5", [])

    def test_firewall_refuses_world_access_and_preserves_operator_ranges(self):
        rule = {"state": "open", "protocol": "tcp", "fromPort": 22, "toPort": 22, "cidrs": ["203.0.113.7/32"], "ipv6Cidrs": [], "cidrListAliases": ["lightsail-connect"]}
        self.assertEqual(ssh_rule([rule])["cidrs"], ["203.0.113.7/32"])
        self.assertEqual(ssh_rule([rule])["cidrListAliases"], ["lightsail-connect"])
        for bad in [dict(rule, cidrs=["0.0.0.0/0"]), dict(rule, fromPort=0, toPort=65535), dict(rule, protocol="all")]:
            with self.assertRaises(ValueError):
                ssh_rule([bad])


if __name__ == "__main__":
    unittest.main()
