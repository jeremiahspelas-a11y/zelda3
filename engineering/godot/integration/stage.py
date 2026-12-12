#!/usr/bin/env python3
"""Stage pinned sources outside the project, without editing existing checkouts."""
import argparse
import json
import pathlib
import re
import subprocess
import tempfile

HERE = pathlib.Path(__file__).resolve().parent
LOCK = json.loads((HERE / "libraries.json").read_text())
def git(*args, cwd=None):
    return subprocess.check_output(["git", *args], cwd=cwd, text=True).strip()

def validate():
    entries = LOCK["repositories"]
    assert len(entries) == 10 and len({e["id"] for e in entries}) == 10
    for e in entries:
        assert re.fullmatch(r"[a-z0-9-]+", e["id"])
        assert re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", e["repo"])
        assert re.fullmatch(r"[a-f0-9]{40}", e["commit"])
    return entries

def stage(entry, cache):
    dest = cache / entry["id"]
    url = "https://github.com/" + entry["repo"] + ".git"
    if not dest.exists():
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            git("init", "--quiet", cwd=tmp)
            git("remote", "add", "origin", url, cwd=tmp)
            git("fetch", "--depth=1", "origin", entry["commit"], cwd=tmp)
            git("checkout", "--quiet", "--detach", "FETCH_HEAD", cwd=tmp)
            if git("rev-parse", "HEAD", cwd=tmp) != entry["commit"]:
                raise RuntimeError("Unexpected source commit")
            pathlib.Path(tmp).rename(dest)
    if git("remote", "get-url", "origin", cwd=dest) != url:
        raise RuntimeError(f"{dest}: unexpected upstream")
    if git("rev-parse", "HEAD", cwd=dest) != entry["commit"]:
        raise RuntimeError(f"{dest}: wrong revision; use a fresh cache")
    if git("status", "--porcelain", cwd=dest):
        raise RuntimeError(f"{dest}: dirty checkout; refusing to overwrite")
    return {"id": entry["id"], "commit": entry["commit"], "path": str(dest), "status": "source_verified"}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--cache", type=pathlib.Path)
    ap.add_argument("--validate-only", action="store_true")
    ap.add_argument("--only", action="append")
    args = ap.parse_args()
    entries = validate()
    if args.only and set(args.only) - {e["id"] for e in entries}:
        ap.error("unknown dependency")
    if args.validate_only:
        print("LOCK_VALID: 10 unique pinned upstream sources")
        return
    if args.cache is None:
        ap.error("--cache is required")
    cache = args.cache.resolve()
    project = HERE.parents[2]
    if cache == project or project in cache.parents:
        ap.error("cache must be outside source repository")
    cache.mkdir(parents=True, exist_ok=True)
    results = []
    for e in entries:
        if not args.only or e["id"] in args.only:
            results.append(stage(e, cache))
    print(json.dumps(results, indent=2))
if __name__ == "__main__":
    main()
