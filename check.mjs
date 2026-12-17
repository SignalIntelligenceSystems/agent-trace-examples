// Copyright 2026 Signal Intelligence Systems Ltd.
// SPDX-License-Identifier: Apache-2.0
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),"utf8"));
const data=read("./examples/observations.json"), key=read("./examples/teaching-answers.json");
let checks=0;
const ok=(x,m)=>{assert.ok(x,m);checks++;};
ok(data.synthetic===true&&data.schemaVersion==="1.0"&&data.origin==="original-synthetic-teaching-examples","Synthetic scope");
ok(key.kind==="authored-teaching-answers"&&key.schemaVersion===data.schemaVersion,"Answer scope");
ok(data.cases.length===6&&key.answers.length===6,"Expected case count");
const ids=new Set();
for(const c of data.cases){
 ok(!ids.has(c.id)&&typeof c.question==="string"&&c.question.length>0,"Unique case and question");
 ids.add(c.id);
 ok(c.events.length>=3&&c.events.every((e,i)=>e.sequence===i+1&&e.id==="e"+(i+1)&&e.operationId==="op-1"&&typeof e.kind==="string"&&e.detail&&typeof e.detail==="object"),"Event identity and order");
 ok(!Object.hasOwn(c,"answer")&&!Object.hasOwn(c,"verdict"),"Separate answer key");
}
ok(new Set(key.answers.map(a=>a.id)).size===ids.size&&key.answers.every(a=>ids.has(a.id)&&["supported","contradicted","unknown"].includes(a.verdict)&&a.reason.length>0),"One answer per case");
const prefix=JSON.stringify(data.cases[0].events);
ok(data.cases.slice(1,3).every(c=>JSON.stringify(c.events.slice(0,3))===prefix),"Matched observation prefix");
console.log(JSON.stringify({checks,cases:ids.size,externalCalls:0,scope:"structural-only"}));
