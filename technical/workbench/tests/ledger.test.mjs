import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {FORMAT,initial,validEntry,revision,chosen,partWords,nextWords,merge,tendency,evidence,readingOK,firstOK,pairKey} from '../ledger.mjs'
import {measure,pixels,regionNear} from '../lens.mjs'
const hash=x=>createHash('sha256').update(String(x)).digest('hex')
const when=n=>new Date(1700000000000+1000*n).toISOString()
const rating=(n=1,extra={})=>({v:FORMAT,nonce:randomUUID(),start:when(n),author:'独立试验',title:'本机核对',study:'p'+n,
 work:hash('w'+n),pics:[hash('l'+n),hash('r'+n)],kind:'blind',choice:'a',why:'先看整体',pin:null,
 direct:['skip','skip'],compareTo:null,seen:false,...extra})
const pics=[0,255].map(c=>pixels(Uint8Array.from(Array(36).fill(0).map((_,i)=>i%4===3?255:c)),3,3))
const read=(n=1,extra={})=>{
 const {rects=[],sample=null,base=null}=extra,t=sample?.color||null,b=base?pics[1]:null
 return {at:when(n+.5),axis:'shade',verdict:'yes',later:'a',rects,sample,base,reflection:'我想再看看',global:pics.map(p=>measure(p,[],t,b)),local:pics.map(p=>measure(p,rects,t,b)),...extra}
}
const record=async(n=1,f={},r={})=>revision(await initial(rating(n,f)),read(n,r))
test('first response, each re-reading, and both displayed file hashes survive roundtrip',async()=>{
 const f=rating(),e=await initial(f)
 f.why='overwrite'
 const two=await revision(await revision(e,read()),read(2,{later:'b',reflection:'改主意了'}))
 assert.equal(two.first.why,'先看整体')
 assert.equal(e.readings.length,0)
 assert.equal(two.readings[0].value.later,'a')
 assert.equal(nextWords(two,two.first.pics[1]),'改主意了')
 assert.equal(nextWords(two,two.first.pics[0]),'')
 assert.equal(tendency(two),null)
 assert.ok(await validEntry(JSON.parse(JSON.stringify(two))))
 for(const fn of [q=>q.first.pics.reverse(),q=>q.first.why='改写',q=>q.readings[0].value.later='b',q=>q.readings.reverse()]){
  const clone=structuredClone(two);fn(clone);await assert.rejects(validEntry(clone))
 }
})
test('unranked parts only travel with the one selected image',async()=>{
 const parts=[{keep:'甲一',change:'甲二'},{keep:'乙一',change:''}]
 const e=await record(1,{choice:'split',parts},{later:'split'})
 const [a,b]=e.first.pics
 assert.equal(partWords(e.first,a),'想留　甲一\n想改　甲二')
 assert.equal(partWords(e.first,b),'想留　乙一')
 assert.equal(partWords(e.first,hash(0)),'')
 assert.equal(chosen(e.first),null);assert.equal(tendency(e),null)
 assert.equal(nextWords(e,null),'');assert.equal(nextWords(e,b),'')
 assert.equal(partWords(rating(),a),'')
 assert.throws(()=>firstOK({...e.first,parts:[parts[1]]}))
 assert.throws(()=>firstOK({...e.first,parts:[...parts.slice(0,1),{keep:'x'.repeat(401),change:''}]}))
})
test('ties, rejection, uncertainty, changed choice and an area marked by hand never imply a global rule',async()=>{
 for(const choice of ['both','neither','split','unsure'])assert.equal(tendency(await record(1,{choice},{later:choice})),null)
 for(const data of [{verdict:'part'},{verdict:'open'},{verdict:'no'},{later:'b'},{axis:'mean',rects:regionNear({u:.5,v:.5})},
  {axis:'border'},{axis:'picked',sample:{side:0,u:0,v:0,color:'#000000'}},{axis:'changed',base:hash('img')}]){
  const e=await record(1,{},data);assert.equal(tendency(e),null);assert.equal(evidence(e,[]),null)
 }
 const t=await record()
 assert.equal(tendency(t).key,'shade');assert.equal(tendency(t).sign,1)
 assert.equal(tendency(await record(1,{choice:'b'},{later:'b'})).sign,-1)
})
test('check a selected relationship against new blind choices, preserving counterexamples and repeats',async()=>{
 const seed=await record(),compareTo=tendency(seed).hash
 const fresh=(n,f={},r={})=>record(n,{compareTo,...f},r)
 const proof=await fresh(3),opposite=await fresh(4,{choice:'b'}),tie=await fresh(5,{choice:'both'})
 const share=await fresh(6,{pics:[hash('new'),proof.first.pics[1]]})
 const seen=await fresh(7,{seen:true}),manual=await fresh(8,{kind:'manual'}),other=await fresh(9,{author:'另一个人'})
 const prior=await fresh(0),laterWithoutReading=await initial(rating(11,{compareTo}))
 const out=evidence(seed,[other,await record(2),seen,prior,opposite,share,tie,laterWithoutReading,manual,proof,seed])
 assert.deepEqual([out.same,out.opposite,out.works,out.pending,out.repeat,out.ties],[1,1,2,1,4,1])
 assert.deepEqual(out.outcomes.filter(x=>x.k==='opposite').map(x=>x.id),[opposite.id])
 assert.equal(pairKey(proof.first),pairKey({...proof.first,pics:proof.first.pics.slice().reverse()}))
})
test('divergent versions cannot overwrite one another, a longer matching version wins',async()=>{
 const e=await initial(rating()),left=await revision(e,read()),right=await revision(e,read(1,{verdict:'no'}))
 assert.deepEqual(await merge([e],[left,e,left]),[left]);await assert.rejects(merge([left],[right]),/修订/)
 await assert.rejects(merge([],Array(501).fill(e)));await assert.rejects(merge([],[{id:'1'}]))
})
test('reject mismatched samples, empty measurements, tampered values and invalid enum keys',()=>{
 for(const data of [{choice:'__proto__'},{pics:[hash(3),hash(3)]},{pin:{u:1.1,v:0,side:1}},{direct:['','H']},{compareTo:'x'},{author:'   '}])
  assert.throws(()=>firstOK(rating(1,data)))
 for(const data of [{axis:'center',rects:[[0,0,.4,1]]},{axis:'changed'},{axis:'picked'},{axis:null},{axis:'toString'},
  {global:[]},{prompted:{key:'x'}},{local:read().local.reverse()}])assert.throws(()=>readingOK(read(1,data)))
 const t=read()
 t.global[0].shade=120;assert.throws(()=>readingOK(t))
})

test('an explicitly chosen area can be tested without ranking the whole work or assuming the same subject',async()=>{
 const rects=[[0,0,1,.15],[0,.85,1,1],[0,.15,.15,.85],[.85,.15,1,.85]]
 const split=await record(1,{choice:'split'},{later:'split',areaChoice:'a',rects,axis:'shade'})
 const test=tendency(split)
 assert.equal(test.sign,1)
 assert.deepEqual(test.rects,rects)
 assert.equal(tendency(await record(1,{choice:'split'},{later:'split',areaChoice:'both',rects})),null)
 assert.equal(tendency(await record(1,{choice:'a'},{later:'a',rects})),null)
 assert.equal(tendency(await record(1,{choice:'a'},{later:'a',areaChoice:'b',rects})).sign,-1)
 assert.equal(tendency(await record(1,{choice:'a'},{later:'a',areaChoice:'b',rects,verdict:'part'})),null)
 assert.throws(()=>readingOK(read(2,{areaChoice:'a'})))
 const follow=(n,prop={})=>initial(rating(n,{choice:'split',compareTo:test.hash,localTest:{choice:'b',axis:'shade',rects,values:[5,20],n:[12,18],...prop}}))
 const match=await follow(2),counter=await follow(3,{choice:'a'}),skipped=await follow(4,{choice:'skip'})
 const changed=await revision(match,read(5,{rects:[],axis:null,verdict:'open'}))
 const wrong=await follow(6,{rects:[[0,0,.1,.1]]}),different=await follow(7,{axis:'mean'})
 const stats=evidence(split,[changed,skipped,counter,wrong,different,split])
 assert.deepEqual([stats.same,stats.opposite,stats.ties,stats.works,stats.pending],[1,1,1,2,2])
 await assert.rejects(follow(8,{axis:'changed'}))
 await assert.rejects(follow(9,{choice:'not_valid'}))
 await assert.rejects(follow(10,{values:[-5,20]}))
 await assert.rejects(follow(11,{rects:[[.5,1,.5,1]]}))
 assert.equal(chosen(split.first),null);assert.equal(nextWords(split,split.first.pics[0]),'')
})

test('readings accept earlier files but verify the new optional neighbourhood series',async()=>{
 const stats=measure(pixels(new Uint8Array(40000).fill(255),100,100))
 const next=read(1,{global:[stats,stats],local:[stats,stats]})
 const full=await revision(await initial(rating()),next)
 await validEntry(full)
 const bad=structuredClone(next);bad.global[0].reach.series[1].count=1
 assert.throws(()=>readingOK(bad))
 const old=structuredClone(next)
 delete old.global[0].reach
 await validEntry(await revision(await initial(rating()),old))
})
test('self-selected files can revisit a clue but never count as independent studio trials',async()=>{
 const seed=await record(1,{kind:'local'}),compareTo=tendency(seed).hash
 const next=await record(2,{kind:'local',choice:'b',compareTo})
 const already=await record(3,{kind:'local',seen:true,compareTo})
 const blind=await record(4,{compareTo})
 const other=await record(5,{kind:'local',compareTo,author:'另一位'})
 const list=[next,already,blind,other,seed]
 const own=evidence(seed,list,true),fresh=evidence(seed,list)
 assert.deepEqual([own.same,own.opposite,own.repeat,own.outcomes.length],[0,1,1,2])
 assert.deepEqual([fresh.same,fresh.opposite,fresh.repeat,fresh.outcomes.length],[1,0,0,1])
})
