// Copyright 2026 Signal Intelligence Systems Ltd.
// SPDX-License-Identifier: Apache-2.0
import {readFileSync,statSync} from "node:fs";
import {projectOtlp} from "./project-otlp.mjs";
try{
 if(process.argv.length!==3)throw Error("Usage: node convert.mjs input.json");
 const path=process.argv[2];if(!statSync(path).isFile()||statSync(path).size>4*1024*1024)throw Error("Expected regular JSON file up to 4 MiB");
 const doc=JSON.parse(readFileSync(path,"utf8"));
 console.log(JSON.stringify(projectOtlp(doc),null,2));
}catch(e){console.error("Projection failed: "+e.message);process.exitCode=1;}
