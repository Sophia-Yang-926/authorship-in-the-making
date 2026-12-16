import test from "node:test";
import assert from "node:assert/strict";
import {readPixels,detailSummary} from "../lib/visual-reading.ts";
import {atCut,cutoffs,sensitivity,uncertaintyText,layout,localChanges,locations,compareLayout} from "../lib/visual-evidence.ts";
import {pairs,excluded} from "../lib/archive-index.mjs";
import {originCheck,ineligible} from "../lib/study-origin.mjs";
// Numeric array fixtures only; no artwork or encoded image is created.
const rgb=v=>[v,v,v,255],fill=(n,fn)=>Uint8ClampedArray.from(Array.from({length:n*n},(_,i)=>fn(i%n,Math.floor(i/n))).flat());
const read=(fn,n=21)=>readPixels(fill(n,fn),n,n);
test("dark dips have two oppositely placed lighter samples; a step alone never counts",()=>{
 const neutral=read(()=>rgb(134)),single=read(x=>rgb(x<10?18:242)),dip=read(x=>rgb(x===10?18:242));
 assert.equal(neutral.regions[0].ridgePct,0);assert.equal(single.regions[0].ridgePct,0);
 assert.ok(single.regions[0].edgePct>0);assert.equal(dip.regions[0].ridgePct,5.26);
 const gap=read(x=>x===9?[200,200,200,0]:rgb(x===10?18:242));
 assert.equal(gap.regions[0].ridgePct,0);
 const tiny=read(()=>rgb(50),1);assert.equal(tiny.regions[0].ridgePct,null);
 assert.match(detailSummary(dip),/cannot identify a line group/);
});
test("weak value, strong chromatic edge is separated from a grayscale step, invalid pixels do not bridge",()=>{
 const chromatic=read(x=>x<10?[255,0,0,255]:[0,148,0,255]);
 const gray=read(x=>rgb(x<10?240:40));
 const gap=read(x=>x===10?[4,250,4,0]:x<10?[255,0,0,255]:[0,148,0,255]);
 assert.ok(chromatic.regions[0].colorEdgePct>0);assert.equal(gray.regions[0].colorEdgePct,0);
 assert.equal(gap.regions[0].colorEdgePct,0);
});
test("cutoff sensitivity does not alter primary readings; flat tiles and ties have no unique conclusion",()=>{
 const base=read(()=>rgb(126)),r=read((x,y)=>rgb(x<7&&y<7?188:x>13&&y>13&&x!==20?246:126));
 const copy=structuredClone(r);
 assert.deepEqual(cutoffs("dark"),[30,35,40]);assert.equal(cutoffs("chroma"),null);
 assert.equal(atCut(r.regions[1],"light",0),100);assert.equal(atCut(r.regions[1],"light",2),0);
 assert.equal(localChanges(base,r,"light",0).main.cell,1);assert.equal(localChanges(base,r,"light",2).main.cell,9);
 assert.equal(sensitivity(base,r,"light").robust,false);
 assert.deepEqual(sensitivity(base,base,"light").peaks.map(p=>p.cell),[null,null,null]);
 assert.equal(locations(base,"dark"),null);
 assert.match(uncertaintyText(base,r),/depends on cutoff/);
 assert.throws(()=>atCut(r.regions[1],"dark",-1));assert.deepEqual(copy,r);
});
test("cutoffs monotone and dark plus light does not exceed weighted coverage-normalized 100 percent",()=>{
 const m=read((x,y)=>[x*11,y*10,210,(x*y*57)%255]);
 for(const r of m.regions){
  const [d30,d40,l70,l80]=r.toneLimits;
  assert.ok(d30<=r.dark&&r.dark<=d40&&l70>=r.light&&r.light>=l80&&d40+l70<=100.01);
 }
});
test("opposing local findings exclude low support, weak exceptions stay neutral, ties are deterministic",()=>{
 const a=read(()=>rgb(128)),b=structuredClone(a);
 a.regions[2].dark=29;b.regions[2].dark=8;
 b.regions[8].dark=10;b.regions[7].dark=99;b.regions[7].coverage=49;
 let r=localChanges(a,b,"dark");assert.equal(r.main.cell,2);assert.equal(r.contrast.cell,8);assert.equal(r.cells.length,8);
 b.regions[8].dark=.01;assert.equal(localChanges(a,b,"dark").contrast.delta,0);
 b.regions[8].dark=21;assert.equal(localChanges(a,b,"dark").main.cell,2);
 assert.equal(sensitivity(a,b,"dark").peaks[1].cell,null);
 assert.equal(locations(b,"dark").hi.cell,8);
 assert.equal(localChanges(a,read(()=>[0,0,0,0]),"dark").main,undefined);
});
test("flat regions, sparse pixels, wrong aspect and offsets do not silently pass",()=>{
 const flat=layout(fill(20,()=>rgb(155)),20,20);
 assert.equal(compareLayout(flat,flat,1,1).kind,"unknown");
 const noise=layout(fill(20,(x,y)=>rgb((x*57+y*29+x*y*7)%256)),20,20);
 const moved=noise.map((_,i)=>i%20===0?null:noise[i-1]);
 assert.equal(compareLayout(noise,noise,1,1).kind,"similar");
 const shift=compareLayout(noise,moved,1,1);
 assert.equal(shift.kind,"check");assert.equal(shift.dx,5);
 assert.equal(compareLayout(noise,noise,1,1.06).kind,"check");
 assert.equal(compareLayout(noise,noise.map((c,i)=>i%2?null:c),1,1).kind,"unknown");
 assert.throws(()=>compareLayout(flat,[],1,1));
 assert.throws(()=>layout(new Uint8ClampedArray(7),2,1));
});
test("archival provenance uses exact bytes; visually similar siblings cannot replace reviewed files",()=>{
 assert.equal(pairs.length,10);assert.equal(excluded.length,1);
 for(const pair of pairs)for(const a of pair.a){
   for(const item of pairs)assert.equal(originCheck(a,item.b),pair===item?"verified":"mismatch");
   assert.ok(ineligible(pair.b,a));assert.ok(ineligible(a,excluded[0]));assert.equal(ineligible(a,pair.b),false);
 }
 assert.equal(originCheck("x","y"),"unknown");assert.equal(ineligible("x","y"),false);
 assert.equal(originCheck(pairs[0].a[0],"y"),"variant");assert.equal(ineligible(pairs[0].a[0],"y"),false);
});
