#!/usr/bin/env node
// Copyright 2027 Signal Intelligence Systems Ltd.
// Local review only. No network, no effect or retry authorization.
import {readFileSync,statSync} from "node:fs";
import {reviewConversion,strictParse} from "./otlp-review.mjs";
const load=(p,n)=>{const s=statSync(p);if(!s.isFile()||s.size>n)throw Error("invalid file");return readFileSync(p);};
try{
 const [mode,...paths]=process.argv.slice(2);
 let out;
 if(mode==="otlp"&&paths.length>=2){out=reviewConversion(load(paths[0],4*1024*1024),load(paths[1],8*1024*1024),paths.length>2?paths.slice(2).map(p=>load(p,65536)):null);}
 else if(mode==="projection-only"&&paths.length===1){
   const projection=strictParse(new TextDecoder("utf-8",{fatal:true}).decode(load(paths[0],8*1024*1024)));
   if(projection?.analyzerInput?.profile!=="structural"||projection?.analyzerInput?.complete!==false||projection?.analyzerInput?.clock!=="unknown")throw Error("unsupported scope");
   out={schema:"sis-conversion-integrity/v1",source_state:"unknown_original_not_supplied",reviewRequired:true,source_authenticated:false,effect:"not_assessed",task_success:"not_assessed",retry_authorized:false};
 }
 else throw Error("Usage: sis-otel-review otlp source.json projection.json [actual-free-trace.json ...] | sis-otel-review projection-only projection.json");
 console.log(JSON.stringify(out,null,2));
}catch(e){console.error("Local relation review failed: "+e.message);process.exitCode=1;}
