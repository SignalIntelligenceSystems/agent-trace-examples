# Copyright 2026 Signal Intelligence Systems Ltd.
# SPDX-License-Identifier: Apache-2.0
"""Run two controlled interventions and verify the effect via a fresh connection."""
import json
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Barrier
from typing import TypedDict

from langgraph.graph import END, START, StateGraph
from langgraph.types import RetryPolicy

from capture import Capture


class State(TypedDict, total=False):
    ready: bool
    checked: bool
    acknowledged: bool


def execute(path, persist):
    with closing(sqlite3.connect(path)) as db:
        db.execute("CREATE TABLE ledger (operation TEXT PRIMARY KEY)")
    capture = Capture()
    barrier = Barrier(2)
    attempts = 0

    def prepare(state):
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            barrier.wait(timeout=10)
            raise TimeoutError("synthetic transient error")
        return {"ready": True}

    def check(state):
        barrier.wait(timeout=10)
        return {"checked": True}

    def write(state):
        if not (state["ready"] and state["checked"]):
            raise RuntimeError("missing prerequisite")
        if persist:
            with closing(sqlite3.connect(path)) as db, db:
                db.execute("INSERT INTO ledger VALUES ('op-1')")
        return {"acknowledged": True}

    graph = StateGraph(State)
    graph.add_node("prepare", capture.wrap("prepare", prepare),
                   retry_policy=RetryPolicy(max_attempts=2, initial_interval=0.01,
                                            jitter=False, retry_on=TimeoutError))
    graph.add_node("check", capture.wrap("check", check))
    dependencies = ["prepare", "check"]
    graph.add_node("write", capture.wrap("write", write, dependencies))
    for node in dependencies:
        graph.add_edge(START, node)
    graph.add_edge(dependencies, "write")
    graph.add_edge("write", END)
    result, otlp, nodes = capture.invoke(graph.compile(), {})
    with closing(sqlite3.connect(path)) as db:
        count = db.execute("SELECT COUNT(*) FROM ledger WHERE operation='op-1'").fetchone()[0]
    return dict(otlp=otlp, nodes=nodes, acknowledged=result["acknowledged"],
                readback=count)


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        print(json.dumps({case: execute(Path(folder) / case, enabled)
                          for case, enabled in [("committed", True), ("omitted", False)]}))
