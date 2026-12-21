# Copyright 2026 Signal Intelligence Systems Ltd.
# SPDX-License-Identifier: Apache-2.0
"""Recover marginal and joint counts without any source conversations."""
import json
from pathlib import Path


def require(condition):
    if not condition:
        raise ValueError("Inconsistent joint counts")


def main():
    data = json.loads(Path(__file__).with_name("counts.json").read_bytes())
    size = data["stories"] * data["sharedWorkflows"]
    require(data["stories"] == 16 and data["sharedWorkflows"] == 3)
    require(data["structuralMatches"] == size)
    expected = {"mistral-raw": (20, 32, 13, 20), "mistral-plus": (18, 32, 12, 18),
                "gemma-raw": (22, 32, 15, 22), "gemma-plus": (25, 37, 21, 25)}
    require(set(data["cells"]) == set(expected))
    results = {}
    for name, row in data["cells"].items():
        require(all(type(n) is int and n >= 0 for n in row.values()))
        joint, semantic_only, workflow_only, neither = (
            row[k] for k in ("both", "semanticOnly", "workflowOnly", "neither"))
        require(joint + semantic_only + workflow_only + neither == size)
        semantic = joint + semantic_only
        workflow = joint + workflow_only
        # A universally correct replacement keeps every joint hit and
        # repairs exactly the cases where semantics alone was right.
        after = semantic
        require((semantic, workflow, joint, after) == expected[name])
        require(row["recoveredCorrections"] == after - joint <= data["stories"])
        results[name] = dict(total=size, semantic=semantic, workflow=workflow,
                             joint=joint, after=after, gains=after-joint,
                             regressions=0, recoveryGains=row["recoveredCorrections"])
    print(json.dumps(results, indent=2))


if __name__ == "__main__":
    main()
