// Copyright 2026 Signal Intelligence Systems Ltd.
// SPDX-License-Identifier: Apache-2.0
import {createHash} from "node:crypto";
import {Client,StreamableHTTPClientTransport} from "@modelcontextprotocol/client";
const check=(x,m)=>{if(!x)throw Error(m);};
const id=x=>typeof x==="string"&&/^[a-z0-9][a-z0-9-]{0,95}$/.test(x);
const version=x=>typeof x==="string"&&/^\d+\.\d+\.\d+$/.test(x);
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&[Object.prototype,null].includes(Object.getPrototypeOf(x));
const canonical=x=>Array.isArray(x)?x.map(canonical):plain(x)?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const fingerprint=x=>createHash("sha256").update(JSON.stringify(canonical(x))).digest("hex");
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const tools=new Set(["discover_products","get_product_schema","estimate_cost","check_compatibility","plan_workflow","get_execution_contract","validate_input","prepare_execution"]);
export const endpoint="https://signalintelligencesystems.com/mcp";
function jsonCopy(value){
 let count=0;const visit=(v,depth)=>{
  check(++count<=20000&&depth<=32,"JSON complexity limit");
  if(v===null||typeof v==="boolean"||typeof v==="string"||typeof v==="number"&&Number.isFinite(v))return;
  check(Array.isArray(v)||plain(v),"JSON values only");
  if(Array.isArray(v)){check(Object.keys(v).length===v.length,"Sparse or extended array");for(const item of v)visit(item,depth+1);}
  else for(const [k,item] of Object.entries(v)){check(!["__proto__","constructor","prototype"].includes(k),"Unsafe property");visit(item,depth+1);}
 };
 visit(value,0);const raw=JSON.stringify(value);check(Buffer.byteLength(raw)<=30000,"Input exceeds SDK envelope allowance");return JSON.parse(raw);
}
// Adapter is caller-supplied for offline or loopback tests. It receives only
// the allowlisted read-only Signal Intelligence tools, not provider requests.
export function createAgentIntegration({call}){
 check(typeof call==="function","Read-only MCP call adapter required");
 const invoke=async(name,args)=>{
  check(tools.has(name),"Unsupported tool");
  const payload=jsonCopy(args);check(Buffer.byteLength(JSON.stringify(payload))<=30000,"MCP envelope allowance");
  const result=await call(name,payload);check(plain(result),"Invalid MCP result");return result;
 };
 const getContract=async productId=>{
  check(id(productId),"Invalid product id");const c=await invoke("get_execution_contract",{productId});
  check(c.status==="release-source-contract"&&c.id===productId&&version(c.build)&&typeof c.release==="string"&&/^\d+\.\d+(?:\.\d+)?$/.test(c.release)&&/^trace-intelligence\/[a-z0-9-]+$/.test(c.handle)&&plain(c.schema)&&fingerprint(c.schema)===c.schemaFingerprint,"Missing or inconsistent release contract");
  check(c.pricing?.currency==="USD"&&c.pricing.model==="pay-per-event"&&Array.isArray(c.pricing.events)&&c.pricing.events.length>0&&c.pricing.events.every(e=>typeof e.unit==="string"&&e.unit.length>0&&Number.isSafeInteger(e.amountMicros)&&e.amountMicros>0)&&new Set(c.pricing.events.map(e=>e.unit)).size===c.pricing.events.length,"Invalid tariff");
  check(Number.isSafeInteger(c.minimumDocumentedBudgetMicros)&&c.minimumDocumentedBudgetMicros>=0&&Number.isSafeInteger(c.pricing.minimumRunBudgetMicros??0)&&(c.pricing.minimumRunBudgetMicros??0)>=0&&Number.isSafeInteger(c.runOptions?.memory)&&c.runOptions.memory>0&&Number.isSafeInteger(c.runOptions?.timeout)&&c.runOptions.timeout>0&&c.runOptions.restartOnError===false,"Invalid contract limits");
  return c;
 };
 return {
  discover:query=>invoke("discover_products",{query:query??""}),
  contract:getContract,
  compatibility:(from,to)=>invoke("check_compatibility",{from,to}),
  workflow:steps=>invoke("plan_workflow",{steps}),
  async prepare({productId,input,eventCounts,maxBudgetMicros}){
   const original=jsonCopy(input),counts=jsonCopy(eventCounts);
   check(plain(counts)&&Number.isSafeInteger(maxBudgetMicros)&&maxBudgetMicros>0&&maxBudgetMicros<=1000000000,"Explicit counts and integer micro-USD budget required");
   const c=await getContract(productId),units=c.pricing.events.map(e=>e.unit);
   check(Object.keys(counts).length===units.length&&units.every(k=>Object.hasOwn(counts,k)&&Number.isSafeInteger(counts[k])&&counts[k]>=1&&counts[k]<=1000000),"Supply positive counts for every documented unit");
   const estimate=c.pricing.events.reduce((s,e)=>s+counts[e.unit]*e.amountMicros,0),min=Math.max(c.minimumDocumentedBudgetMicros,c.pricing.minimumRunBudgetMicros??0);
   check(Number.isSafeInteger(estimate)&&estimate>0,"Invalid estimate");
   if(maxBudgetMicros<Math.max(estimate,min))return {status:"blocked-budget",estimatedEventChargeMicros:estimate,minimumBudgetMicros:Math.max(estimate,min),execution:"not-executed"};
   const v=await invoke("validate_input",{productId,input:original});
   if(v.status!=="schema-valid")return {status:"blocked-input",validation:v,execution:"not-executed"};
   check(v.productId===productId&&v.build===c.build&&v.schemaFingerprint===c.schemaFingerprint&&v.execution==="not-executed","Validation contract drift");
   const p=await invoke("prepare_execution",{productId,input:original,eventCounts:counts,maxBudgetMicros});
   check(p.status==="conditional-caller-execution-plan"&&p.execution==="not-executed"&&p.productId===productId&&p.build===c.build&&p.release===c.release&&p.schemaFingerprint===c.schemaFingerprint&&p.inputFingerprint===fingerprint(original)&&p.estimatedEventChargeMicros===estimate&&p.maxBudgetMicros===maxBudgetMicros&&p.minimumBudgetMicros===min,"Prepared plan mismatch or contract drift");
   const expectedUrl="https://api.apify.com/v2/actors/"+c.handle.replace("/","~")+"/runs";
   const expectedQuery={build:c.build,memory:c.runOptions.memory,timeout:c.runOptions.timeout,restartOnError:false,maxTotalChargeUsd:maxBudgetMicros/1000000};
   check(p.provider?.name==="apify"&&p.provider.actor===c.handle&&p.provider.method==="POST"&&p.provider.url===expectedUrl&&same(p.provider.query,expectedQuery),"Provider target or options mismatch");
   // No executable request is emitted: retain only verified planning fields.
   return {status:"conditional-caller-plan-verified",execution:"not-executed",productId,release:c.release,build:c.build,inputFingerprint:p.inputFingerprint,schemaFingerprint:c.schemaFingerprint,estimatedEventChargeMicros:estimate,maxBudgetMicros,minimumBudgetMicros:min,providerTarget:expectedUrl,providerQuery:expectedQuery,requirements:["Verify live tariff, build and Actor-specific semantic constraints.","Caller must separately authorize any provider request.","Retain original input locally; no execution or payment by SDK.","Reconcile uncertain start before any retry."]};
  }
 };
}
export async function connectSignalIntelligence(){
 const client=new Client({name:"signal-integration-sdk",version:"0.1.0"},{versionNegotiation:{mode:"auto"}});
 const transport=new StreamableHTTPClientTransport(new URL(endpoint),{fetch:(url,init)=>fetch(url,{...init,redirect:"error",signal:AbortSignal.timeout(20000)})});
 try{
  await client.connect(transport);
  const info=client.getServerVersion(),listed=await client.listTools();
  check(info?.name==="com.signalintelligencesystems/trace-intelligence"&&info.version==="0.2.0"&&!listed.nextCursor&&listed.tools.length===tools.size&&listed.tools.every(t=>tools.has(t.name)&&t.annotations?.readOnlyHint===true),"Unexpected server identity or tools; review compatibility");
  const api=createAgentIntegration({call:async(name,args)=>{
   const r=await client.callTool({name,arguments:args},undefined,{timeout:20000});
   check(!r.isError,"MCP tool rejected request");
   return r.structuredContent??JSON.parse(r.content.find(c=>c.type==="text").text);
  }});
  return {...api,close:()=>client.close()};
 }catch(e){try{await client.close();}catch{}throw e;}
}
