import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {inflateSync} from "node:zlib";
import {readPair,relative,series,phase,start,count,presets,signedOffset,depthPixel, cursor,address,sensitivity} from "./retry-core.mjs";
import {values} from "./handling-core.mjs";
const file=readFileSync(new URL("media/industry/usb-pair.bin",import.meta.url));
const buf=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
const data=readPair(buf);
test("the source frames and both camera payloads stay aligned",()=>{
 assert.equal(createHash("sha256").update(file).digest("hex"),"2ae824bb5f7cdaaace80614f52fd4349a09f3ec8b21f17f9ecaf31712d8cc631");
 assert.equal(data.frames.length,110);
 for(let i=0;i<count;i++){
   const [a,b]=series(data,i);
   assert.equal(a.delta,b.delta);assert.equal(a.f+113,b.f);
   for(const r of [a,b]){
     for(const chunk of r.chunks.slice(0,2))assert.equal(new TextDecoder().decode(chunk.slice(8,12)),"WEBP");
     assert.equal(!!r.edges,r.delta>=-24&&r.delta<=6);
   }
 }
 assert.deepEqual(series(data,start).map(r=>r.f),[154,267]);
 assert.deepEqual(presets.map(phase),[1,2,3]);
 assert.deepEqual(presets.map(relative),["0.00","+0.40","+1.60"]);
 assert.throws(()=>series(data,-1));assert.throws(()=>series(data,count));
});
test("both signal crossings are distinct from a calibrated distance or force",()=>{
 const centers=series(data,start);
 assert.ok(series(data,start-1).every(r=>r.joint>10)&&centers.every(r=>r.joint<=10));
 assert.deepEqual(centers.map(r=>signedOffset(r.edges)),[-159.5,10.5]);
 assert.deepEqual(centers.map(r=>sensitivity(r)),[[158.5,165],[10,10.5]]);
 assert.equal(signedOffset(null),null);
 for(const r of data.frames)if(r.edges){
   const d=signedOffset(r.edges);
   assert.ok(r.f<230?d< -130:Math.abs(d)<20);
 }
});
test("a depth return is either present or a gap, with no inferred samples",async()=>{
 for(const row of data.frames){
   const z=row.chunks[2];
   const unpacked=await values(z,213*160);
   assert.ok(Buffer.from(unpacked.buffer).equals(inflateSync(z)));
   assert.ok(unpacked.every(n=>n===0||n>=460&&n<=3600));
   assert.equal(unpacked.filter(n=>n>0).length,row.valid);
 }
 assert.deepEqual(depthPixel(0),[1,1]);assert.deepEqual(depthPixel(213*160-1),[637,478]);
 assert.equal(depthPixel(-1),null);
});
test("reopening a shared view restores both original source frames",()=>{
 const root="https://example.org/retry.html?lang=ja";
 for(let i=0;i<count;i++)for(const view of ["wrist","depth","bench"]){
   const u=address(root,i,view);
   assert.deepEqual(cursor(u),{i,view});assert.equal(new URL(u).searchParams.get("lang"),"ja");
 }
 assert.deepEqual(cursor(root+"&df=NaN&view=other"),{i:start,view:"wrist"});
 assert.equal(cursor(root+"&df=-65535").i,0);assert.equal(cursor(root+"&df=65535").i,count-1);
});
test("a truncated, shifted, or mixed recording is refused",()=>{
 assert.throws(()=>readPair(buf.slice(0,-1)));
 const mismatch=buf.slice();
 const head=new Uint8Array(mismatch);
 const at=file.indexOf('"reference":[154,267]');
 assert.ok(at>0);head[at+15]=53;
 assert.throws(()=>readPair(mismatch));
});
