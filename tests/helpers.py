"""Shared test helpers for running JavaScript snippets with Node."""

import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"


def node_available() -> bool:
    return shutil.which("node") is not None


def run_node(js: str, timeout: int = 20) -> str:
    """Run a JS snippet from the repo root with Node and return stdout."""
    proc = subprocess.run(
        ["node", "-e", js],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        timeout=timeout,
    )
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr.strip() or proc.stdout.strip())
    return proc.stdout.strip()


def read_doc(rel: str) -> str:
    return (DOCS / rel).read_text(encoding="utf-8")
