#!/usr/bin/env python3
"""Allow the specifically approved original frontend source; never hide quality failures."""
import json
import os
import subprocess

EXPECTED = {'src': '5f4521f21a2ad33e9c91faa6c9a9b31baef575d7', 'index.html': '942a01f2d0d838409943797aabde7688c6d6887e', 'package.json': 'fec319cffa3825075422755a9e83fa5d3448c7bf', 'pnpm-lock.yaml': 'ff5d027cc782bb318ed1281605ec78b0394b62a8', 'pnpm-workspace.yaml': '10b3829b37a1d7d41254916bed18994612f8aea7', 'vite.config.js': 'c9828e325d1400fcee1d4d5978c98b0102beddc2'}

def main():
    actual = {path: subprocess.check_output(["git", "rev-parse", "HEAD:togather-front/" + path], text=True).strip() for path in EXPECTED}
    unchanged = actual == EXPECTED
    print("Original frontend source and tests unchanged:", unchanged)
    output = os.environ.get("GITHUB_OUTPUT")
    if output:
        with open(output, "a") as stream:
            stream.write("unchanged=" + str(unchanged).lower() + "\n")
    if not unchanged:
        print("Strict quality checks apply because frontend source differs from the approved baseline.")

if __name__ == "__main__":
    main()
