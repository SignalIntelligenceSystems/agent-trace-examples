// Copyright 2026 Signal Intelligence Systems Ltd.
// SPDX-License-Identifier: Apache-2.0
// Original, local-only OTLP/JSON structural projection. Not a collector or a detector.
// https://opentelemetry.io/docs/specs/otlp/#json-protobuf-encoding
// https://opentelemetry.io/docs/specs/otel/trace/data-model/
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const array=(value,label)=>{if(!Array.isArray(value))throw Error("Expected array: "+label);return value;};
const hex=(value,length,label)=>{
 if(typeof value!=="string"||!new RegExp("^[0-9a-fA-F]{"+length+"}$").test(value)||/^0+$/.test(value))throw Error("Invalid "+label);
 return value.toLowerCase();
};
const nanos=(value,label)=>{
 if(value===undefined||value===null||value==="0"||value===0)return null;
 if(typeof value==="number"&&(!Number.isSafeInteger(value)||value<0))throw Error("Unsafe numeric "+label+"; use decimal strings");
 if(typeof value!=="number"&&typeof value!=="string")throw Error("Invalid "+label);
 if(!/^[0-9]{1,20}$/.test(String(value)))throw Error("Invalid "+label);
 const n=BigInt(value);if(n>18446744073709551615n)throw Error("Timestamp outside uint64");
 return n===0n?null:n;
};
const codes=new Set(["invoke_agent","execute_tool","chat","generate_content","text_completion","embeddings","create_agent","retrieval"]);
const operation=span=>{
 const list=span.attributes??[];
 if(!Array.isArray(list))throw Error("Invalid span attributes");
 const attrs=list.filter(a=>a?.key==="gen_ai.operation.name");
 const name=attrs.length===1?attrs[0]?.value?.stringValue:null;
 return codes.has(name)?name:null;
};
const ms=ns=>Number(ns)/1e6;
export function projectOtlp(input){
 if(!object(input))throw Error("Expected OTLP ExportTraceServiceRequest JSON object");
 const traces=new Map(),notes=[],resources=array(input.resourceSpans,"resourceSpans");
 let total=0,omittedSpanEvents=0,links=0;
 if(resources.length>512)throw Error("Too many resource groups");
 for(const [ri,r] of resources.entries()){
  if(!object(r))throw Error("Invalid resource group");
  for(const [si,s] of array(r.scopeSpans,"scopeSpans").entries()){
   if(!object(s))throw Error("Invalid scope group");
   for(const span of array(s.spans,"spans")){
    if(++total>512)throw Error("Limit: 512 spans");
    if(!object(span))throw Error("Invalid span");
    const tid=hex(span.traceId,32,"traceId"),sid=hex(span.spanId,16,"spanId");
    const parent=span.parentSpanId===undefined||span.parentSpanId===""?null:hex(span.parentSpanId,16,"parentSpanId");
    const start=nanos(span.startTimeUnixNano,"startTimeUnixNano"),end=nanos(span.endTimeUnixNano,"endTimeUnixNano");
    const rawLinks=array(span.links??[],"links"),rawEvents=array(span.events??[],"events");
    if((links+=rawLinks.length)>4096)throw Error("Limit: 4096 span links");
    omittedSpanEvents+=rawEvents.length;
    const refs=rawLinks.map(l=>({traceId:hex(l?.traceId,32,"link traceId"),spanId:hex(l?.spanId,16,"link spanId")}));
    const op=operation(span);
    const status=span.status?.code??0;
    if(![0,1,2].includes(status))throw Error("Invalid numeric OTLP status code");
    if(!traces.has(tid))traces.set(tid,[]);
    traces.get(tid).push({sid,parent,start,end,refs,op,status,actor:"resource-"+(ri+1)+"/scope-"+(si+1),ordinal:total});
   }
  }
 }
 if(!total||traces.size>16)throw Error("Expected 1–16 nonempty traces");
 const observations=[],spanEvidence=[];
 for(const [tid,spans] of traces){
  let base=null;for(const s of spans)if(s.start!==null&&(base===null||s.start<base))base=s.start;
  const counts=new Map();
  for(const s of spans)counts.set(s.sid,(counts.get(s.sid)||0)+1);
  const events=[];
  for(const s of spans){
   const issue=code=>notes.push({traceId:tid,spanId:s.sid,ordinal:s.ordinal,code});
   if(counts.get(s.sid)>1)issue("duplicate-span-id");
   if(s.parent!==null&&!counts.has(s.parent))issue("parent-not-observed");
   if(s.parent!==null&&counts.get(s.parent)>1)issue("parent-ambiguous");
   if(s.parent===s.sid)issue("self-parent");
   if(s.start===null)issue("start-time-unavailable");
   if(s.end===null)issue("end-time-unavailable");
   if(s.start!==null&&s.end!==null&&s.end<s.start)issue("end-before-start");
   const event={id:s.sid,actor:s.actor,kind:"otel_span",trace:tid,parents:s.parent?[s.parent]:[]};
   if(s.start!==null)event.at=ms(s.start-base);
   if(s.start!==null&&s.end!==null&&s.end>=s.start)event.duration=ms(s.end-s.start);
   if(s.op!==null)event.operation=s.op;
   events.push(event);
   spanEvidence.push({traceId:tid,spanId:s.sid,ordinal:s.ordinal,parentSpanId:s.parent,startTimeUnixNano:s.start?.toString()??null,endTimeUnixNano:s.end?.toString()??null,operation:s.op,statusCode:s.status,links:s.refs});
  }
  observations.push({context:{traceId:tid},events});
 }
 return {schemaVersion:1,source:"otlp-json",projection:"span-structural-v0.1",
  analyzerInput:{schemaVersion:"1.0",format:"native",observations,clock:"unknown",complete:false,profile:"structural"},
  evidence:{timeUnit:"relative-ms",exactTimestampUnit:"unix-ns",parentMeaning:"span nesting only, not verified task or effect dependency",actorMeaning:"export resource/scope alias, not a proven agent identity",spanEvidence,notes,spanCount:total,traceCount:traces.size,spanLinks:links,omittedSpanEvents,
  limitations:["No completeness or shared-clock assertion","Span status and tool operation do not establish durable effects or task success","Span links are retained separately, never asserted as parent dependencies","No raw span names, message content, attributes, events or resource values copied","Original trace and span identifiers remain; use local processing and review before sharing"]}};
}
