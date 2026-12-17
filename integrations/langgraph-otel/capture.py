# Copyright 2026 Signal Intelligence Systems Ltd.
# SPDX-License-Identifier: Apache-2.0
"""Capture one synchronous LangGraph DAG invocation using explicit dependencies."""
from base64 import b64decode
from threading import Lock

from google.protobuf.json_format import MessageToDict
from opentelemetry.exporter.otlp.proto.common.trace_encoder import encode_spans
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.sampling import ALWAYS_ON
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from opentelemetry.trace import Link, StatusCode, set_span_in_context
from opentelemetry.context import Context


def otlp_json(spans):
    request = MessageToDict(encode_spans(spans), use_integers_for_enums=True)
    # OTLP JSON encodes trace and span identifiers as hex instead of protobuf base64.
    for resource in request["resourceSpans"]:
        for scope in resource["scopeSpans"]:
            for span in scope["spans"]:
                for item in [span, *span.get("links", [])]:
                    for key in ("traceId", "spanId", "parentSpanId"):
                        if key in item:
                            item[key] = b64decode(item[key]).hex()
    return request


class Capture:
    def __init__(self):
        self.provider = TracerProvider(sampler=ALWAYS_ON, resource=Resource({"service.name": "local-dag"}))
        self.exporter = InMemorySpanExporter()
        self.provider.add_span_processor(SimpleSpanProcessor(self.exporter))
        self.tracer = self.provider.get_tracer("langgraph-example")
        self.lock = Lock()
        self.attempts = {}
        self.completed = {}
        self.nodes = {}
        self.root = None

    def wrap(self, name, fn, requires=()):
        """Use a unique static name per node. Re-entry after failure is a retry."""
        def run(state):
            with self.lock:
                if name in self.completed:
                    raise ValueError("Repeated successful node outside DAG scope")
                prior = tuple(self.attempts.get(name, ()))
                sources = [self.completed[n] for n in requires]
                links = [Link(ctx, {"relation": "requires"}) for ctx in sources]
                if prior:
                    links.append(Link(prior[-1], {"relation": "retry"}))
                span = self.tracer.start_span(name, context=self.root, links=links)
                ctx = span.get_span_context()
                self.attempts.setdefault(name, []).append(ctx)
                self.nodes[format(ctx.span_id, "016x")] = {
                    "node": name, "attempt": len(self.attempts[name]),
                    "requires": [format(x.span_id, "016x") for x in sources],
                    "retryOf": format(prior[-1].span_id, "016x") if prior else None,
                }
            try:
                result = fn(state)
            except BaseException:
                span.set_status(StatusCode.ERROR)
                raise
            else:
                span.set_status(StatusCode.OK)
                with self.lock:
                    self.completed[name] = ctx
                return result
            finally:
                span.end()
        return run

    def invoke(self, graph, initial):
        if self.root is not None:
            raise ValueError("Create a fresh Capture per run")
        try:
            with self.tracer.start_as_current_span(
                "graph", context=Context(), record_exception=False
            ) as root:
                self.root = set_span_in_context(root)
                result = graph.invoke(initial)
                root.set_status(StatusCode.OK)
            return result, otlp_json(self.exporter.get_finished_spans()), self.nodes
        finally:
            self.provider.shutdown()
