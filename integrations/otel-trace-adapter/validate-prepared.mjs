// Copyright 2027 Signal Intelligence Systems Ltd.
// Narrow validator for the adapter's own structural payload; not the public
// Free validator or a generic JSONL client. The receiver still validates it.
export function validatePrepared(raw) {
  const bytes=new TextEncoder().encode(raw).length;
  if(bytes>65536)throw Error("Prepared trace exceeds Free input limit");
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length<1||rows.length>512)throw Error("Prepared trace event count out of range");
  const allowed=new Set(["id","actor","kind","trace","parents","operation","at"]);
  const isID=x=>typeof x==="string"&&x.trim()===x&&x.length>0&&[...x].length<=128;
  for(const e of rows){
    if(!e||Array.isArray(e)||typeof e!=="object"||Object.keys(e).some(k=>!allowed.has(k)))throw Error("Unsupported prepared trace shape");
    if(e.kind!=="otel_span"||!isID(e.id)||!isID(e.actor)||!isID(e.trace)||e.trace!==rows[0].trace||!Array.isArray(e.parents)||e.parents.length>16||!e.parents.every(isID))throw Error("Unsupported structural record");
    if(Object.hasOwn(e,"operation")&&!isID(e.operation))throw Error("Invalid operation label");
    if(Object.hasOwn(e,"at")&&(!Number.isSafeInteger(e.at)||Math.abs(e.at)>=2**52))throw Error("Invalid timestamp");
  }
  return {format:"json",bytes,count:rows.length,unknown:rows.length};
}
