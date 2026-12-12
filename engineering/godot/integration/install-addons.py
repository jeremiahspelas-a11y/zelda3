#!/usr/bin/env python3
"""Install hash-verified release addon files in a NEW scratch copy, never in the source."""
import argparse, hashlib, json, pathlib, shutil, stat, tempfile, urllib.request, zipfile

HERE = pathlib.Path(__file__).resolve().parent
LOCK = json.loads((HERE / "addon-releases.json").read_text())
def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()
def entries(z):
    for info in z.infolist():
        if info.is_dir():
            continue
        p = pathlib.PurePosixPath(info.filename)
        if p.is_absolute() or ".." in p.parts or "\\" in info.filename or stat.S_ISLNK(info.external_attr >> 16):
            raise ValueError("Unsafe ZIP member: " + info.filename)
        if "addons" in p.parts:
            rel = pathlib.Path(*p.parts[p.parts.index("addons"):])
            yield info, rel
def install(entry, cache, target):
    archive = cache / entry["asset"]
    if not archive.exists():
        url = f"https://github.com/{entry['repo']}/releases/download/{entry['tag']}/{entry['asset']}"
        with tempfile.NamedTemporaryFile(dir=cache, delete=False) as f:
            tmp = pathlib.Path(f.name)
        try:
            with urllib.request.urlopen(url, timeout=90) as response, tmp.open("wb") as out:
                shutil.copyfileobj(response, out)
            if digest(tmp) != entry["sha256"]:
                raise ValueError("Downloaded archive hash mismatch")
            tmp.rename(archive)
        finally:
            tmp.unlink(missing_ok=True)
    if digest(archive) != entry["sha256"]:
        raise ValueError("Cached archive hash mismatch")
    with zipfile.ZipFile(archive) as z:
        files = list(entries(z))
        if not files or not any(p.suffix == ".gdextension" for _,p in files):
            raise ValueError("No extension descriptor in addon archive")
        for info, rel in files:
            out = target / rel
            out.parent.mkdir(parents=True, exist_ok=True)
            with z.open(info) as src, out.open("xb") as dst:
                shutil.copyfileobj(src, dst)
    return {"id":entry["id"],"release":entry["tag"],"sha256":entry["sha256"],"files":len(files)}
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--project",type=pathlib.Path,required=True)
    p.add_argument("--output",type=pathlib.Path,required=True)
    p.add_argument("--cache",type=pathlib.Path,required=True)
    p.add_argument("--only",action="append",choices=[e["id"] for e in LOCK])
    a=p.parse_args()
    src,out,cache=(v.resolve() for v in (a.project,a.output,a.cache))
    repo=HERE.parents[2]
    if not (src/"project.godot").is_file() or out.exists() or src in out.parents or repo in out.parents or repo in cache.parents or cache==repo or cache==out or out in cache.parents:
        p.error("Require an existing Godot project and NEW external output/cache directories")
    out.parent.mkdir(parents=True,exist_ok=True)
    cache.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as d:
        staged=pathlib.Path(d)/"project"
        shutil.copytree(src,staged,ignore=shutil.ignore_patterns(".git",".godot"),symlinks=False)
        report=[install(e,cache,staged) for e in LOCK if not a.only or e["id"] in a.only]
        (staged/"cp032-addons.json").write_text(json.dumps(report,indent=2))
        shutil.copyfile(HERE/"extension-probe.gd",staged/"cp032-extension-probe.gd")
        staged.rename(out)
    print(json.dumps(report,indent=2))
if __name__=="__main__":
    main()
