# Copyright 2026 Signal Intelligence Systems Ltd.
# SPDX-License-Identifier: Apache-2.0
"""Correlate two invocations, then verify exactly one row independently."""
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import NotRequired, TypedDict

from langgraph.checkpoint.memory import InMemorySaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import Command, interrupt
from opentelemetry.context import Context
from opentelemetry.trace import StatusCode

from capture import Capture, otlp_json


class State(TypedDict):
    operation: str
    acknowledged: NotRequired[bool]


def execute(path, operation, copies):
    with closing(sqlite3.connect(path)) as db:
        db.execute("CREATE TABLE ledger (operation TEXT NOT NULL)")

    def gate(state):
        if interrupt("Continue?") is not True:
            raise RuntimeError("Resume declined")
        return state

    def write(state):
        with closing(sqlite3.connect(path)) as db, db:
            db.executemany("INSERT INTO ledger VALUES (?)", [(state["operation"],)] * copies)
        return {"acknowledged": True}

    builder = StateGraph(State)
    builder.add_node("gate", gate)
    builder.add_node("write", write)
    builder.add_edge(START, "gate")
    builder.add_edge("gate", "write")
    builder.add_edge("write", END)
    graph = builder.compile(checkpointer=InMemorySaver())
    config = {"configurable": {"thread_id": "workflow-1"}}
    capture = Capture()
    try:
        for name, argument in (("start", {"operation": operation}),
                               ("resume", Command(resume=True))):
            with capture.tracer.start_as_current_span(name, context=Context()) as span:
                result = graph.invoke(argument, config)
                if bool(result.get("__interrupt__")) != (name == "start"):
                    raise RuntimeError("Expected one interrupt followed by completion")
                span.set_attribute("example.operation", result["operation"])
                if result.get("acknowledged"):
                    span.set_attribute("example.ack", True)
                span.set_status(StatusCode.OK)
        return otlp_json(capture.exporter.get_finished_spans())
    finally:
        capture.provider.shutdown()


def correlate(export, operation):
    traces, acknowledgements = set(), 0
    for resource in export["resourceSpans"]:
        for scope in resource["scopeSpans"]:
            for span in scope["spans"]:
                attrs = {item["key"]: item["value"] for item in span["attributes"]}
                if attrs.get("example.operation") == {"stringValue": operation}:
                    traces.add(span["traceId"])
                    acknowledgements += attrs.get("example.ack") == {"boolValue": True}
    return len(traces), acknowledgements


def readback(path, operation):
    with closing(sqlite3.connect(path)) as reader:
        return reader.execute("SELECT COUNT(*) FROM ledger WHERE operation = ?",
                              (operation,)).fetchone()[0]


def verdict(count=None):
    if count is None:
        return "unknown"
    if count == 0:
        return "absent"
    return "verified" if count == 1 else "duplicate"


if __name__ == "__main__":
    print("traces ack before rows after")
    for copies, expected in enumerate(("absent", "verified", "duplicate")):
        with TemporaryDirectory() as folder:
            path = Path(folder) / "ledger.db"
            operation = "op-1"
            export = execute(path, operation, copies)
            traces, ack = correlate(export, operation)
            before = verdict()
            rows = readback(path, operation)
            result = traces, ack, before, rows, verdict(rows)
            if result != (2, 1, "unknown", copies, expected):
                raise RuntimeError(f"Unexpected result: {result}")
            print(*result)
