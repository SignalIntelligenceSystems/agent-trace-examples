"""An original local consumer test inspired by bayrameker's paired cases in OTel GenAI #309.
No instrumentation export. No prompts. No request or response data.
"""
import json, sys, subprocess
from pathlib import Path
from opentelemetry.trace import SpanContext, TraceFlags, Link
from opentelemetry.sdk.trace import TracerProvider, SpanLimits
from opentelemetry.sdk.trace.sampling import ALWAYS_ON
from opentelemetry.sdk.resources import Resource
from opentelemetry.exporter.otlp.proto.common.trace_encoder import encode_spans
from opentelemetry.proto.collector.trace.v1.trace_service_pb2 import ExportTraceServiceRequest
from google.protobuf.json_format import MessageToDict
from base64 import b64decode

HERE=Path(__file__).resolve().parent
MARK="gen_ai.attribution.link_type" # proposed in PR 370
CAUSE="CAUSED_BY_GENERATION"
def export(limit,mask):
    provider=TracerProvider(resource=Resource({"service.name":"synthetic"}),sampler=ALWAYS_ON,
        span_limits=SpanLimits(max_links=2,max_link_attributes=limit),shutdown_on_exit=False)
    tracer=provider.get_tracer("link-demo")
    def link(n,attrs):
        return Link(SpanContext(1,n,False,TraceFlags(1)),attrs)
    a={"example.first":"x"}
    a.update({MARK:CAUSE} if "A" in mask else {"example.context":"y"})
    b={MARK:CAUSE} if "B" in mask else {"example.context":"y"}
    span=tracer.start_span("execute_tool",links=[link(10,a),link(11,b)],
      attributes={"gen_ai.operation.name":"execute_tool","gen_ai.tool.call.id":"call-1"},start_time=1000000)
    span.end(end_time=2000000)
    req=ExportTraceServiceRequest.FromString(encode_spans([span]).SerializeToString())
    provider.shutdown()
    doc=MessageToDict(req,use_integers_for_enums=True)
    s=doc["resourceSpans"][0]["scopeSpans"][0]["spans"][0]
    # Normalize random SDK identity and convert link targets to OTLP JSON hex.
    s.update(traceId="1".zfill(32),spanId="c".zfill(16))
    for l in s["links"]:
        for key in ("traceId","spanId"):l[key]=b64decode(l[key]).hex()
    return doc,s

def verdict(s):
    targets=set()
    gap=bool(s.get("droppedLinksCount",0))
    for l in s["links"]:
        marked=any(a["key"]==MARK and a["value"].get("stringValue")==CAUSE for a in l.get("attributes",[]))
        if marked:targets.add(l["spanId"][-1].upper())
        elif l.get("droppedAttributesCount",0):gap=True
    if not targets:return "unknown"
    if len(targets)>1:return "multiple-recorded"
    return "one-visible-possible-loss" if gap else "one-recorded"

def main(adapter):
    docs=[]; rows=[]
    for limit in (1,2):
        for mask in ("B","AB","A","none"):
            d,s=export(limit,mask)
            docs.append(d)
            assert len(s["links"])==2 and not s.get("droppedLinksCount",0)
            rows.append((limit,mask,[l.get("droppedAttributesCount",0) for l in s["links"]],verdict(s)))
    assert [r[-1] for r in rows]==["one-visible-possible-loss"]*2+["unknown"]*2+["one-recorded","multiple-recorded","one-recorded","unknown"]
    assert docs[0]==docs[1] and docs[2]==docs[3] and docs[4]!=docs[5] and docs[4]!=docs[6]
    proc=subprocess.run(["node",str(HERE/"projection.mjs"),str(Path(adapter).resolve())],
         input=json.dumps(docs),text=True,capture_output=True,check=True)
    report=json.loads(proc.stdout)
    assert report=={"inputs":8,"distinctProjections":1,"retainedTargets":2},report
    for row in rows:print(*row)
    print(report)
if __name__=="__main__":
    if len(sys.argv)!=2 or not __debug__:raise SystemExit("Pass the trusted local project-otlp.mjs path, with assertions enabled")
    main(sys.argv[1])
