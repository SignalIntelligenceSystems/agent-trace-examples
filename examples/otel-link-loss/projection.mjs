// Local synthetic test. Load the published SIS adapter from a trusted checkout.
import {pathToFileURL} from 'node:url';
import {readFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const {projectOtlp}=await import(pathToFileURL(process.argv[2]).href);
const rows=JSON.parse(readFileSync(0,'utf8')).map(projectOtlp);
for(const row of rows) {
 const links=row.evidence.spanEvidence[0].links;
 assert.deepEqual(links.map(x=>x.spanId.slice(-1)),['a','b']);
 assert(links.every(l=>Object.keys(l).length===2));
}
console.log(JSON.stringify({inputs:rows.length,distinctProjections:new Set(rows.map(r=>JSON.stringify(r))).size,retainedTargets:rows[0].evidence.spanEvidence[0].links.length}));
