// Copyright 2026 Signal Intelligence Systems Ltd.
// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import {connectSignalIntelligence} from "./index.mjs";
const ids=["custom-agent-trace-generator","multi-agent-process-simulator","trace-quality-analyzer","trace-mutation-engine"];
const api=await connectSignalIntelligence();
let checks=0;
try{
 for(const id of ids){
  const c=await api.contract(id);
  assert.equal(c.id,id);checks++;
  const eventCounts=Object.fromEntries(c.pricing.events.map(e=>[e.unit,1]));
  const budget=Math.max(c.minimumDocumentedBudgetMicros,c.pricing.minimumRunBudgetMicros??0,c.pricing.events.reduce((sum,e)=>sum+e.amountMicros,0));
  const args={productId:id,input:c.example,eventCounts,maxBudgetMicros:budget};
  const p=await api.prepare(args);
  assert.equal(p.status,"conditional-caller-plan-verified");checks++;
  assert.equal(p.execution,"not-executed");checks++;
  assert.equal(p.providerQuery.restartOnError,false);checks++;
  assert.equal((await api.prepare({...args,maxBudgetMicros:1})).status,"blocked-budget");checks++;
 }
 const found=await api.discover("diagnose failed agent workflows");
 assert.equal(found.matches[0].product.id,"trace-quality-analyzer");checks++;
 console.log(JSON.stringify({checks,products:ids.length,providerExecutions:0,payments:0}));
}finally{await api.close();}
