// Private mechanical JS adaptation of shared integrity_core.py, selected comparator semantics.
// Inputs bounded local JSON; compatible canonical digest for selected ASCII strings/booleans/integers.
// No operation authority, authentication, execution, or effect inference.
import {createHash} from "node:crypto";
export const sha=data=>createHash("sha256").update(data).digest("hex");
function encode(v){
 if(v===null||typeof v==="boolean")return JSON.stringify(v);
 if(typeof v==="number"){if(!Number.isSafeInteger(v))throw Error("unsupported canonical number");return JSON.stringify(v);}
 if(typeof v==="string")return JSON.stringify(v).replace(/[\u007f-\uffff]/g,c=>"\\u"+c.charCodeAt(0).toString(16).padStart(4,"0"));
 if(Array.isArray(v))return "["+v.map(encode).join(",")+"]";
 if(v&&typeof v==="object")return "{"+Object.keys(v).sort().map(k=>encode(k)+":"+encode(v[k])).join(",")+"}";
 throw Error("unsupported canonical value");
}
export const canonical=encode;
const cmp=(a,b)=>a<b?-1:a>b?1:0;
export function compare(expected,observed,unsupported=[]){
 const e=new Map(),o=new Map(),us=new Set(unsupported),relations=[];
 for(const [key,value] of expected){let k=encode(key);if(!e.has(k))e.set(k,[]);e.get(k).push(value);}
 for(const [key,value] of observed){let k=encode(key);if(!o.has(k))o.set(k,[]);o.get(k).push(value);}
 const keys=[...new Set([...e.keys(),...o.keys()])].sort(cmp);
 for(const k of keys){
  const key=JSON.parse(k),a=e.get(k)||[],b=o.get(k)||[];let state;
  if(a.length>1||b.length>1)state="ambiguous";
  else if(!a.length)state="outside_expected";
  else if(us.has(key[0]))state=b.length?"conflicting_contract":"unsupported";
  else if(!b.length)state="missing";
  else state=encode(a[0])===encode(b[0])?"preserved":"conflicting";
  relations.push({position:relations.length+1,relation:key[0],state});
 }
 const counts={};for(const r of relations)counts[r.state]=(counts[r.state]||0)+1;
 const state=!e.size?"unknown_no_expected_relations":Object.keys(counts).some(c=>["ambiguous","outside_expected","conflicting","conflicting_contract","missing"].includes(c))?"discrepancy":counts.unsupported?"partial_unsupported":"aligned_scoped";
 const roster=m=>[...m].flatMap(([k,vs])=>vs.map(v=>[JSON.parse(k),v])).sort((a,b)=>cmp(encode(a),encode(b)));
 return {state,counts:Object.fromEntries(Object.entries(counts).sort()),relations,private_expected_roster_sha256:sha(encode(roster(e))),private_observed_roster_sha256:sha(encode(roster(o))),expected_count:expected.length,observed_count:observed.length};
}
