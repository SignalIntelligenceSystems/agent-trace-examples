"""Verify this supplement using its SHA-256 inventory and an LF checkout."""
from hashlib import sha256
from pathlib import Path

root = Path(__file__).resolve().parent
for row in (root / "SHA256SUMS").read_text(encoding="ascii").splitlines():
    digest, name = row.split("  ")
    if Path(name).name != name or sha256((root / name).read_bytes()).hexdigest() != digest:
        raise SystemExit("Digest mismatch for " + name)
    print("OK", name)
