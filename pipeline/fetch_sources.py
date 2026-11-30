import argparse
import hashlib
import json
import sys
import time
from pathlib import Path
import requests

from config import RAW_DIR, SOURCES


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def download_file(url: str, dest: Path, expected_sha256: str | None = None) -> dict:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        actual = sha256_file(dest)
        if expected_sha256 is None or actual == expected_sha256:
            return {"status": "cached", "bytes": dest.stat().st_size, "sha256": actual}
        print(f"[WARN] Checksum mismatch for cached {dest.name}; re-downloading...")

    started = time.time()
    with requests.get(url, stream=True, timeout=60, headers={"User-Agent": "kotonoha-pipeline/1.0"}) as r:
        r.raise_for_status()
        tmp = dest.with_suffix(dest.suffix + ".part")
        with tmp.open("wb") as f:
            for chunk in r.iter_content(chunk_size=1024 * 256):
                if chunk:
                    f.write(chunk)
        tmp.replace(dest)

    actual = sha256_file(dest)
    if expected_sha256 and actual != expected_sha256:
        raise ValueError(
            f"SHA256 mismatch for {dest.name}: expected {expected_sha256}, got {actual}"
        )
    elapsed = round(time.time() - started, 2)
    return {"status": "downloaded", "bytes": dest.stat().st_size, "sha256": actual, "seconds": elapsed}


def fetch_all(only_keys: list[str] | None = None) -> dict:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    results = {}
    for key, spec in SOURCES.items():
        if only_keys and key not in only_keys:
            continue
        dest = RAW_DIR / spec["filename"]
        print(f"[FETCH] {key} <- {spec['url']}")
        try:
            info = download_file(spec["url"], dest, spec.get("sha256"))
            results[key] = {"ok": True, **info, "path": str(dest)}
            print(f"  -> {info['status']} ({info['bytes']:,} bytes)")
        except Exception as exc:
            results[key] = {"ok": False, "error": str(exc)}
            print(f"  -> ERROR: {exc}", file=sys.stderr)
            raise

    manifest_out = RAW_DIR / "download_manifest.json"
    manifest_out.write_text(json.dumps(results, indent=2), encoding="utf-8")
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Fetch verified Japanese language source datasets")
    parser.add_argument("--only", nargs="*", help="Optional subset of source keys")
    args = parser.parse_args()
    fetch_all(args.only)
