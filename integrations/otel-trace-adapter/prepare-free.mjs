#!/usr/bin/env node
// Local helper. Emits one selected structural trace, never posts it.
import {readFileSync,statSync} from "node:fs";
import {prepareFree,strictParse} from "./otlp-review.mjs";
try{
 const [path,index]=process.argv.slice(2);
 if(process.argv.length!==4||!path||!/^[1-9][0-9]*$/.test(index)||!statSync(path).isFile()||statSync(path).size>8*1024*1024)throw Error("Usage: sis-otel-prepare-free projection.json 1");
 const doc=strictParse(new TextDecoder("utf-8",{fatal:true}).decode(readFileSync(path)));
 if(doc.analyzerInput.complete!==false||doc.analyzerInput.clock!=="unknown"||doc.analyzerInput.profile!=="structural")throw Error("Unapproved projection scope");
 const p=prepareFree(doc)[Number(index)-1];if(!p)throw Error("Trace position not available");
 process.stdout.write(p.payload);
}catch(e){console.error("Local Free preparation failed: "+e.message);process.exitCode=1;}
