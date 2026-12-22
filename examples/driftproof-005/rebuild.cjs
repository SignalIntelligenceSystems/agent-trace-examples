#!/usr/bin/env node
// SIS • Driftproof 005 • offline artifact and statistical audit. Node >=22.
// Run with the path to a clean v0.32.0 checkout with locked runtime dependencies.
// No provider or network required. Writes only to a new temporary directory.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createHash}=require('node:crypto'),assert=require('node:assert/strict');
const cp=require('node:child_process'), root=path.resolve(process.argv[2]||'.');
const src=(...p)=>path.join(root,...p),sha=b=>createHash('sha256').update(b).digest('hex');
const pin='3514a49ac711eaee3dd2e7961622c0b700b9186e';
const git=(...args)=>cp.execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
assert.equal(git('rev-parse','HEAD'),pin);
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'sis-005-'));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const folder='receipts/report-005',page='docs/reports/005/index.html';
const names=fs.readdirSync(src(folder)).filter(f=>f.endsWith('.json')).sort();
assert.equal(names.length,30);
const rr=names.map(n=>read(src(folder,n)));
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':
  x!==null&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
const {validateReceipt,verifyReceiptHash}=require(src('lib/receipt.js'));
const {receiptVerdict}=require(src('lib/verdict.js'));
const badges={};
for(const x of rr){
  assert.equal(x.schema_version,'0.4');
  const {receipt_hash,...payload}=x;
  assert.equal(sha(canonical(payload)),receipt_hash);
  assert(validateReceipt(x).valid && verifyReceiptHash(x));
  const v=receiptVerdict(x),route=v.verdict+'/'+JSON.stringify(v.notMeasured);
  badges[route]=(badges[route]||0)+1;
}
const block=path.join(tmp,'block.cjs');
fs.writeFileSync(block,`const deny=()=>{throw Error('offline guard')};
global.fetch=deny; require('net').Socket.prototype.connect=deny;
const cp=require('child_process'),old=cp.execFileSync;
cp.execFileSync=(cmd,args,...rest)=>{if(cmd!=='git'||!['cat-file','show','rev-parse','ls-files'].includes(args[0]))throw Error('offline child '+cmd+' '+args[0]);return old(cmd,args,...rest)};
for(const k of ['exec','execSync','spawn','spawnSync','execFile','fork'])cp[k]=deny;`);
const edited=structuredClone(rr[0]);
edited.results.cases[0].usage.input_tokens++;
assert(validateReceipt(edited).valid && !verifyReceiptHash(edited));
const tracked=sha(fs.readFileSync(src(page)));
if(process.argv[3])assert.equal(sha(fs.readFileSync(process.argv[3])),tracked);
assert.equal(sha(cp.execFileSync('git',['-C',root,'show','HEAD:'+page],{maxBuffer:4000000})),tracked);
const rebuild={tracked,changedFile:names[0],change:'results.cases[0].usage.input_tokens + 1, original seal retained'};
for(const test of ['clean','changed','missing']){
  const out=path.join(tmp,test);fs.mkdirSync(out);
  if(test!=='clean'){
    const dir=path.join(out,folder);fs.cpSync(src(folder),dir,{recursive:true});
    const p=path.join(dir,names[0]);
    if(test==='changed')fs.writeFileSync(p,JSON.stringify(edited));else fs.unlinkSync(p);
  }
  const env={PATH:process.env.PATH,TEMP:tmp,TMP:tmp,HOME:tmp,USERPROFILE:tmp,SystemRoot:process.env.SystemRoot||'',LANG:'C',GIT_TERMINAL_PROMPT:'0'};
  const r=cp.spawnSync(process.execPath,['-r',block,'scripts/rebuild-report-005.js','--render-only','--published','--receipts-label','receipts/report-005/','--run-concurrency','2','--max-usd','40','--out-root',out],{cwd:root,env,encoding:'utf8',timeout:120000,maxBuffer:16000000});
  if(test==='clean'){
    if(r.status!==0)throw Error(String(r.error||'')+r.stderr.slice(-1100));
    rebuild.rebuilt=sha(fs.readFileSync(path.join(out,page)));assert.equal(rebuild.rebuilt,tracked);
  }else{
    const msg=r.stdout+r.stderr;
    assert(r.status!==null && r.status!==0 && /no valid receipt/.test(msg) && !fs.existsSync(path.join(out,page)),msg.slice(-850));
    rebuild[test]=r.status;
  }
}
assert.equal(git('status','--porcelain','--untracked-files=no'),'');
console.log(JSON.stringify({pin,rebuild,verified:names.length,badges,liveCopyCompared:!!process.argv[3]},null,2));
