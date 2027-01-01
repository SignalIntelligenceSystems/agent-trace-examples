// Private additive OTLP conversion integrity reviewer; original projector unchanged.
import {readFileSync} from "node:fs";
import {projectOtlp} from "./project-otlp.mjs";
import {compare,sha,canonical} from "./integrity-core.mjs";
import {validatePrepared} from "./validate-prepared.mjs";
const adapter=new URL("./project-otlp.mjs",import.meta.url);
export const pins={
 adapter:"4188ebdab4edd2c7ce795bab71fd6e9a05d9ff000bfa40408ab70e9ea9a02bd1",
 validator:"1a61c257b79367685393d93241afa0092614bebcae6fafb6d203d45b79d3b252",
 registry:"14385a76406a68f61b8f60e53d5ac62e150fc742b7483c87820029d4cceec6ff"};
function require(ok,msg){if(!ok)throw Error(msg);}
function pin(){require(sha(readFileSync(adapter))===pins.adapter,"wrong pinned adapter");}
const has=(x,k)=>Object.hasOwn(x,k);
const arr=(x)=>Array.isArray(x)?x:[];
const key=(...x)=>canonical(x);
const ids=(x)=>typeof x==="string"?x.toLowerCase():x;
const diag=(list,relation,state,extra={})=>list.push({relation,state,...extra});
const codes=new Set(["invoke_agent","execute_tool","chat","generate_content","text_completion","embeddings","create_agent","retrieval"]);
// Explicit selected application event profile. Names and keys are supplied by producer;
// this does not promote arbitrary events into canonical tool calls or standard OTLP event IDs.
const idKeys=["event.id","call.id","gen_ai.tool.call.id","operation.id"];
export function strictParse(text){
 const value=JSON.parse(text),stack=[],tokens=/"(?:\\.|[^"\\])*"|[{}\[\]]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
 for(const m of text.matchAll(tokens)){
  const s=m[0];if(s==="{"||s==="["){require(stack.length<64,"depth limit");stack.push(new Set());}
  else if(s==="}"||s==="]")stack.pop();
  else if(s.startsWith('"')&&/^\s*:/.test(text.slice(m.index+s.length))){const k=JSON.parse(s);require(!stack.at(-1).has(k),"duplicate JSON key");stack.at(-1).add(k);}
 }
 return value;
}
const utf8=b=>new TextDecoder("utf-8",{fatal:true}).decode(b);
function sourceRelations(doc){
 let ordinal=0,eventCount=0;const fields=[],side=[],extra=[],diagnostics=[],sourceIds=new Map(),eventRows=[],parents=[],eventIds=new Map();
 for(const r of doc.resourceSpans)for(const sc of r.scopeSpans)for(const sp of sc.spans){
  const tid=ids(sp.traceId),sid=ids(sp.spanId),id=key(tid,sid);const pos=++ordinal;
  sourceIds.set(id,(sourceIds.get(id)||0)+1);
  const scope=[tid,sid],par=sp.parentSpanId?ids(sp.parentSpanId):null;
  if(par)parents.push({tid,sid,par,pos});
  const attrs=arr(sp.attributes).filter(a=>a?.key==="gen_ai.operation.name");
  const op=attrs.length===1&&codes.has(attrs[0]?.value?.stringValue)?attrs[0].value.stringValue:null;
  if(attrs.length>1)diag(diagnostics,"gen_ai_operation_name","ambiguous_declared_attribute",{span_position:pos});
  else if(attrs.length===1&&op===null)diag(diagnostics,"gen_ai_operation_name","unsupported_operation_value",{span_position:pos});
  fields.push([["span_roster",...scope],true],[["span_parent",...scope],par?[par]:[]]);
  side.push([["span_roster",...scope],true],[["span_parent",...scope],par],[["span_ordinal",...scope],pos]);
  if(op!==null){fields.push([["gen_ai_operation_name",...scope],op]);side.push([["gen_ai_operation_name",...scope],op]);}
  for(const k of ["call.id","gen_ai.tool.call.id","operation.id"]){
   const a=arr(sp.attributes).filter(x=>x?.key===k);if(!a.length)continue;
   if(a.length!==1){diag(diagnostics,"span_operation_identity","ambiguous_attribute",{span_position:pos});continue;}
   const v=a[0]?.value?.stringValue;
   if(typeof v!=="string"||!v.trim()||v.trim()!==v||v.length>128){diag(diagnostics,"span_operation_identity","unsupported_identity",{span_position:pos});continue;}
   extra.push([["span_operation_identity",...scope,k],v]);
  }
  for(const [i,l] of arr(sp.links).entries())extra.push([["span_link",...scope,i], [ids(l.traceId),ids(l.spanId)]]);
  if(Number.isInteger(sp.droppedLinksCount)&&sp.droppedLinksCount>0)diag(diagnostics,"span_link","producer_declared_loss",{span_position:pos,count:sp.droppedLinksCount});
  if(Number.isInteger(sp.droppedEventsCount)&&sp.droppedEventsCount>0)diag(diagnostics,"span_event_identity","producer_declared_loss",{span_position:pos,count:sp.droppedEventsCount});
  for(const [i,ev] of arr(sp.events).entries()){
   require(++eventCount<=4096,"selected event limit");
   const values=Object.create(null),ep=[...scope,i];
   if(!ev||typeof ev!=="object"||Array.isArray(ev)){diag(diagnostics,"span_event_identity","malformed_event",{span_position:pos,event_position:i+1});continue;}
   const name=ev.name==="tool_call"||ev.name==="tool_result"?ev.name:null;
   if(ev.attributes!==undefined&&!Array.isArray(ev.attributes))diag(diagnostics,"span_event_identity","malformed_attributes",{span_position:pos,event_position:i+1});
   for(const k of idKeys){
    const attrs=arr(ev.attributes).filter(a=>a?.key===k);
    if(attrs.length===0)continue;
    if(attrs.length!==1){diag(diagnostics,"span_event_identity","ambiguous_attribute",{span_position:pos,event_position:i+1});continue;}
    const v=attrs[0]?.value?.stringValue;
    if(typeof v!=="string"||!v.trim()||v.trim()!==v||v.length>128){diag(diagnostics,"span_event_identity","unsupported_identity",{span_position:pos,event_position:i+1});continue;}
    if(k==="event.id"){const id=key(tid,v);eventIds.set(id,(eventIds.get(id)||0)+1);}
    values[k]=v;extra.push([["span_event_identity",...ep,k],v]);
   }
   if(name)eventRows.push({tid,sid,pos,i,name,values});
   if(!Object.keys(values).length)diag(diagnostics,"span_event_identity","no_selected_identity",{span_position:pos,event_position:i+1});
   // Entire raw event payload is intentionally absent; do not hash arbitrary PII.
  }
 }
 for(const n of eventIds.values())if(n>1)diag(diagnostics,"span_event_identity","ambiguous_declared_event_id",{count:n});
 for(const {tid,sid,par,pos} of parents){const n=sourceIds.get(key(tid,par))||0;diag(diagnostics,"span_parent_target",sid===par?"self_parent":n===1?"resolved_in_supplied_source":n===0?"parent_unresolved":"ambiguous_target",{span_position:pos});}
 for(const [k,v] of extra.filter(([k])=>k[0]==="span_link")){
  const n=sourceIds.get(key(...v))||0;diag(diagnostics,"span_link_target",n===1?"resolved_in_supplied_source":n===0?"external_unresolved":"ambiguous_target");
 }
 // Scope identities to trace and exact producer-selected attribute namespace.
 for(const row of eventRows.filter(x=>x.name==="tool_result")){
  const {tid,pos,i,values}=row;
  const selected=["call.id","gen_ai.tool.call.id"].filter(k=>has(values,k));
  if(!selected.length){diag(diagnostics,"source_call_result_binding","no_selected_request_identity",{span_position:pos,event_position:i+1});continue;}
  const resolved=new Set();
  for(const k of selected){
   const candidates=eventRows.filter(x=>x.name==="tool_call"&&x.tid===tid&&x.values[k]===values[k]);
   let state=candidates.length===1?"declared_reference_resolved":candidates.length===0?"declared_request_unresolved":"ambiguous_declared_request";
   if(candidates.length===1){
    const req=candidates[0];resolved.add(key(req.sid,req.i));if(has(values,"operation.id")&&has(req.values,"operation.id")&&values["operation.id"]!==req.values["operation.id"])state="conflicting_declared_operation";
    if(state==="declared_reference_resolved")extra.push([["source_call_result_binding",tid,row.sid,i,k],[req.sid,req.i,values[k],req.values["operation.id"]??null,values["operation.id"]??null]]);
   }
   diag(diagnostics,"source_call_result_binding",state,{span_position:pos,event_position:i+1});
  }
  if(resolved.size>1)diag(diagnostics,"source_call_result_binding","conflicting_declared_request_namespaces",{span_position:pos,event_position:i+1});
 }
 return {fields,side,extra,diagnostics,ordinal,eventCount};
}
function analyzerRelations(projection){
 const rows=[];for(const g of projection.analyzerInput.observations)for(const ev of g.events){
  const scope=[ev.trace,ev.id];rows.push([["span_roster",...scope],true],[["span_parent",...scope],ev.parents]);
  if(has(ev,"operation"))rows.push([["gen_ai_operation_name",...scope],ev.operation]);
 }
 return rows;
}
function sideRelations(projection){
 const rows=[];for(const sp of projection.evidence.spanEvidence){
  const scope=[sp.traceId,sp.spanId];rows.push([["span_roster",...scope],true],[["span_parent",...scope],sp.parentSpanId],[["span_ordinal",...scope],sp.ordinal]);
  if(sp.operation!==null)rows.push([["gen_ai_operation_name",...scope],sp.operation]);
  for(const [i,l] of sp.links.entries())rows.push([["span_link",...scope,i],[l.traceId,l.spanId]]);
 }
 return rows;
}
const OMIT=["span_event_identity","source_call_result_binding","span_operation_identity"];
export function prepareFree(projection){
 pin();
 // One payload per trace; never invent canonical tool_call/tool_result from OTLP spans.
 // Unknown kinds are valid input and visibly counted; source fractional offsets are not rounded.
 const limits={timestampExclusiveLimit:2**52};
 return projection.analyzerInput.observations.map((g,index)=>{
  let fractional=0,omittedDuration=0;
  const events=g.events.map(e=>{
   require(e.kind==="otel_span"&&e.trace===g.context.traceId,"unsupported structural projection record");
   const out={id:e.id,actor:e.actor,kind:e.kind,trace:e.trace,parents:e.parents};
   if(has(e,"operation"))out.operation=e.operation;
   if(has(e,"at")){if(Number.isSafeInteger(e.at)&&Math.abs(e.at)<limits.timestampExclusiveLimit)out.at=e.at;else fractional++;}
   if(has(e,"duration"))omittedDuration++;
   return out;
  });
  const payload=JSON.stringify(events)+"\n";
  const validation=validatePrepared(payload);
  return {index:index+1,payload,events,validation,omittedFractionalOrOutOfRangeAt:fractional,omittedDuration};
 });
}
export function reviewConversion(sourceBytes,projectionBytes,freePayloadBytes=null){
 pin();require(sourceBytes.length<=4*1024*1024,"source limit");
 const doc=strictParse(utf8(sourceBytes)),projection=strictParse(utf8(projectionBytes));
 // Re-run exact projector at review boundary to bind canonical input to output,
 // but independently enumerate typed relationship rows rather than comparing just digests.
 const fresh=projectOtlp(doc),src=sourceRelations(doc);
 require(projection.analyzerInput.clock==="unknown"&&projection.analyzerInput.complete===false&&projection.analyzerInput.profile==="structural","invalid original scope");
 const derivedFree=prepareFree(projection);
 const free=freePayloadBytes===null?derivedFree:freePayloadBytes.map((b,i)=>{
  const payload=utf8(b);
  return {index:i+1,payload,events:strictParse(payload),validation:validatePrepared(payload)};
 });
 const freeRows=analyzerRelations({analyzerInput:{observations:free.map(x=>({events:x.events}))}});
 const relationRows=[...src.fields,...src.extra];
 const lanes={
  analyzer_projection:compare(relationRows,analyzerRelations(projection),["span_link",...OMIT]),
  local_evidence:compare([...src.side,...src.extra],sideRelations(projection),OMIT),
  free_structural_input:compare(relationRows,freeRows,["span_link",...OMIT])};
 const sourceDiagnostics=src.diagnostics;
 for(const f of free)if(f.validation.unknown)diag(sourceDiagnostics,"free_semantic_kind","unknown_kind_in_free_contract",{trace_position:f.index,count:f.validation.unknown});
 for(const f of derivedFree)if(f.omittedFractionalOrOutOfRangeAt)diag(sourceDiagnostics,"free_time_offset","unsupported_fractional_or_out_of_range_at",{trace_position:f.index,count:f.omittedFractionalOrOutOfRangeAt});
 const projectionMatchesExactPinnedReprojection=JSON.stringify(fresh)===JSON.stringify(projection);
 const freeMatchesExactPreparedPayloads=free.length===derivedFree.length&&free.every((f,i)=>f.payload===derivedFree[i].payload);
 const sourceBindingDiscrepancy=sourceDiagnostics.some(d=>!["declared_reference_resolved","resolved_in_supplied_source"].includes(d.state));
 const reviewRequired=sourceBindingDiscrepancy||!projectionMatchesExactPinnedReprojection||!freeMatchesExactPreparedPayloads||Object.values(lanes).some(l=>l.state!=="aligned_scoped");
 return {schema:"sis-conversion-integrity/v1",control_ids:["EVD-01","EVD-02","EVD-03","EVD-04"],source_sha256:sha(sourceBytes),adapter_sha256:pins.adapter,output_sha256:{projection:sha(projectionBytes),free:free.map(f=>sha(f.payload))},
  scope:{projection:"span-structural-v0.1",coverage:"unknown",clock:"unknown",source_span_count:src.ordinal,source_event_count:src.eventCount,
  explicit_event_profile:"tool_call/tool_result with exact call.id or gen_ai.tool.call.id under the same trace; optional operation.id; event.id recorded only",source_target_scope:"one supplied OTLP export; no external endpoint resolution",review_material:"private local hashes/positional ledger; not a public redaction"},
  source_diagnostics:sourceDiagnostics,lanes,projectionMatchesExactPinnedReprojection,freeMatchesExactPreparedPayloads,reviewRequired,free_validation:free.map((f,i)=>({trace_position:i+1,...f.validation,submitted:false,unknown_kind_count:f.validation.unknown})),
  source_authenticated:false,effect:"not_assessed",task_success:"not_assessed",retry_authorized:false};
}
