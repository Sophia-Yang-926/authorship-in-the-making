import test from 'node:test';
import assert from 'node:assert/strict';
import {makeBrief,readReply,method} from '../lib/reading-brief.ts';
import {initialReview,roundTicket,promptFor,editReview,decision,feedbackFor,restoreSession,labelsToCheck} from '../lib/reading-session.ts';
const a="a".repeat(64),b="b".repeat(64),session="1".repeat(16);
const make=(ticket,revision)=>makeBrief(ticket,"A","B",revision,true);
const ticket=roundTicket(a,b,session,0);
function result(t=ticket){
  return {ticket:t,uncertain:"U",translation:"T",relations:[1,2].map(i=>({where:"W"+i,seen:"S"+i,comparison:"C"+i,inference:"I"+i})),
    proposals:["vertical","horizontal","vertical","horizontal"].map((direction,i)=>({direction,evidence:1+i%2,title:"T"+i,
      preserve:"P"+i,change:"C"+i,reason:"R"+i,test:"X"+i,prompt:"QA "+i}))};
}
const entry=(t,prior="",action="open",review=initialReview())=>({ticket:t,brief:make(t,prior),raw:JSON.stringify(result(t)),
  source:"untrusted input",verified:true,review,action,prior});
const record=rounds=>({session,method,hashes:[a,b],rounds});
const restore=x=>restoreSession(x,a,b,method,readReply,make);
test("editing or vetoing a proposal keeps the other edits and the provider original",()=>{
 const response=result();let r=initialReview();
 assert.equal(decision(r,response),"undecided");
 r=editReview({...r,choice:0},0,"  QA new  ");
 const alternative=editReview({...r,choice:1},1,"QA alternate");
 assert.equal(promptFor({...alternative,choice:0},response),"  QA new  ");
 assert.equal(decision({...r,choice:-2},response),"declined all");
 assert.equal(promptFor({...r,choice:-2},response),"");
 assert.equal(decision(r,response),"edited");
 assert.equal(decision(editReview(r,0,""),response),"incomplete edit");
 assert.equal(decision(editReview(r,0,null),response),"selected");
 assert.deepEqual(result(),response);
 for(const i of [-1,4,1.5])assert.throws(()=>editReview(r,i,"X"));
});
test("private notes and marks do not pass to the next brief or change the exact prompt",()=>{
 const v={...initialReview(),choice:0,note:"PRIVATE-TEST",composition:2,language:1};
 const next=feedbackFor(result(),v,"expand","");
 assert.ok(!next.revision.includes("PRIVATE-TEST"));
 assert.ok(!next.revision.includes("Retain visual relation from:"));
 assert.equal(next.permanent,"");
 assert.equal(promptFor(v,result()),"QA 0");
});
test("an explicit single-use preference expires, a work note persists, and it can be removed",()=>{
 const work=feedbackFor(result(),{...initialReview(),scope:"work",note:"SAVED",language:3},"expand","");
 assert.match(work.permanent,/SAVED/);assert.match(work.permanent,/T3/);
 const one=feedbackFor(result(),{...initialReview(),scope:"next",note:"ONE",composition:1},"replace",work.permanent);
 assert.match(one.revision,/declined/);assert.match(one.revision,/ONE/);assert.match(one.revision,/T1/);
 const after=feedbackFor(result(),initialReview(),"expand",one.permanent);
 assert.ok(!after.revision.includes("ONE"));assert.ok(after.revision.includes("SAVED"));
 const stop=feedbackFor(result(),{...initialReview(),retire:true},"expand",after.permanent);
 assert.equal(stop.permanent,"");assert.ok(!stop.revision.includes("SAVED"));
});
test("branches with the same ordinal number have distinct tickets; stale responses stay out",()=>{
 const t1=roundTicket(a,b,"2".repeat(16),1),t2=roundTicket(a,b,"3".repeat(16),1);
 assert.notEqual(t1,t2);assert.throws(()=>readReply(JSON.stringify(result(t1)),t2),/request/);
 assert.throws(()=>readReply(JSON.stringify(result(t1)),ticket),/request/);
});
test("restoration recomputes briefs, rechecks A/B, does not trust parsed data, and preserves round edits",()=>{
 const r=editReview({...initialReview(),choice:2,note:"N",scope:"next"},2,"E");
 const prior=feedbackFor(result(),r,"expand","").revision;
 const data=record([entry(ticket,"","expand",r),entry(roundTicket(a,b,"5".repeat(16),1),prior)]);
 data.parsed={arbitrary:true};data.rounds[0].source="Gemini API · claimed";
 const restored=restore(data);
 assert.ok(!("parsed" in restored));assert.match(restored.rounds[0].source,/unverified/);
 assert.equal(restored.rounds[0].review.edits[2],"E");assert.equal(restored.rounds[1].prior,prior);
 for(const mutate of [v=>v.hashes.reverse(),v=>v.hashes[1]="b".repeat(63)+"c",v=>v.method+="X",
   v=>v.rounds[1].brief+="X",v=>v.rounds[0].review.scope="private",v=>v.rounds[0].raw="{}",
   v=>v.rounds[1].prior+="X",v=>v.rounds[0].review.choice=4,v=>v.rounds[1].verified=false,
   v=>v.rounds[1].review.edits[0]=128,v=>v.rounds[1].ticket=ticket,v=>v.rounds[0].action="open"]){
   const copy=structuredClone(data);mutate(copy);
   if(!copy.rounds[1].verified)copy.rounds[1].review.choice=1;
   assert.throws(()=>restore(copy));
 }
});
test("provider cannot mark a duplicate change or a non-text instruction as four proposals",()=>{
 for(const patch of [v=>v.proposals[1].change="c0.",v=>v.proposals[1].prompt="QA    0!",v=>v.relations[0].comparison="S1",
  v=>v.proposals[2].prompt="QA https://example.com",v=>v.proposals[1].prompt="中文",v=>v.proposals[1].prompt="<svg>"]){
   const data=result();patch(data);assert.throws(()=>readReply(JSON.stringify(data),ticket));
 }
 assert.throws(()=>readReply(JSON.stringify({...result(),relations:[],proposals:[]}),ticket),/Check artwork/);
});
test("overlapping proposals get a review hint and are never automatically selected",()=>{
 const data=result();for(const p of data.proposals)p.evidence=1;
 data.proposals[0].prompt="AA BB CC DD EE FF GG";data.proposals[1].prompt="FF EE AA BB CC DD GG HH";
 const checked=readReply(JSON.stringify(data),ticket);
 assert.deepEqual(labelsToCheck(checked),{oneRelation:true,similar:[[1,2]]});
 assert.equal(promptFor(initialReview(),checked),"");
});
test("a hundred successive edits and shared notes round-trip without reusing a previous ticket",()=>{
 let prior="",work="",items=[];
 for(let i=0;i<100;i++){
   const t=roundTicket(a,b,i?i.toString(16).padStart(16,"0"):session,i);
   const r=editReview({...initialReview(),choice:i%4,note:"N"+i,scope:["work","private","next"][i%3]},i%4,"EDIT"+i);
   items.push(entry(t,prior,i===99?"open":"expand",r));
   const k=feedbackFor(result(t),r,"expand",work);prior=k.revision;work=k.permanent;
 }
 const saved=restore(record(items));
 assert.equal(saved.rounds.length,100);
 assert.equal(new Set(saved.rounds.map(x=>x.ticket)).size,100);
 assert.ok(saved.rounds.every((v,i)=>v.review.edits[i%4]==="EDIT"+i));
 assert.throws(()=>restore(record([...items,items[99]])));
});


import {sameBrief,repeatStats} from '../lib/reading-session.ts';
import {blankReflection,hasReflection,loadReflection} from '../lib/reading-journal.ts';
test("independent trial uses the first brief and excludes all previous alternatives, judgments and edits",()=>{
 const draft=editReview({...initialReview(),choice:0,note:"SECRET",scope:"work",composition:0,language:3},0,"EDIT");
 const reset=feedbackFor(result(),draft,"independent","ACTIVE");
 assert.deepEqual(reset,{permanent:"",revision:""});
 const next=roundTicket(a,b,"5".repeat(16),1);
 const r=record([entry(ticket,"","independent",draft),entry(next,"","open",{...initialReview(),check:"LOCAL-COMPARISON"})]);
 const checked=restore(r);
 assert.equal(checked.rounds[1].review.check,"LOCAL-COMPARISON");
 assert.ok(sameBrief(checked.rounds[0].brief,checked.rounds[1].brief,ticket,next));
 for(const term of ["EDIT","SECRET","ACTIVE","LOCAL-COMPARISON","previousOptions","declined"])assert.ok(!checked.rounds[1].brief.includes(term));
 assert.ok(!sameBrief(make(ticket,""),make(next,"A"),ticket,next));
 assert.ok(!sameBrief(make(ticket,""),make(ticket,""),ticket,ticket));
 const mismatch=structuredClone(r);mismatch.rounds[0].action="expand";assert.throws(()=>restore(mismatch));
 const d=result(next);d.proposals[0].prompt="TEST DIFFERENT 1";
 assert.deepEqual(repeatStats(result(),d),{samePrompts:3,used:[2,2]});
 const sent=feedbackFor(d,checked.rounds[1].review,"expand","");
 assert.ok(!sent.revision.includes("LOCAL-COMPARISON"));
});
test("issuing a next request carries the specified relation and the independent layout, not just their titles",()=>{
 const f=feedbackFor(result(),{...initialReview(),scope:"next",language:0,composition:3},"expand","");
 const sent=JSON.parse(f.revision).thisRequest;
 assert.ok(sent.includes("T0 — P0"));assert.ok(sent.includes("T3 — C3"));
 assert.ok(!sent.includes("P3"));assert.ok(!sent.includes("C0"));
});
test("restoring another interface language keeps the original brief language; invalid locale and marks fail closed",()=>{
 const x={...record([entry(ticket)]),briefLocale:"zh"};
 const restoreAcross=x=>restoreSession(x,a,b,method,readReply,(t,p,lang)=>makeBrief(t,"A","B",p,lang==="zh"));
 assert.equal(restoreAcross(x).briefLocale,"zh");assert.throws(()=>restoreAcross({...x,briefLocale:"en"}));
 assert.throws(()=>restoreAcross({...x,briefLocale:"not-a-locale"}));
 for(const patch of [{retire:"true"},{check:"CHECK-WITHOUT-BASELINE"}]){
  const y=structuredClone(x);Object.assign(y.rounds[0].review,patch);assert.throws(()=>restoreAcross(y));
 }
});
test("a journal belongs to A alone and cannot import external IDs or change a prompt",()=>{
 const r={...blankReflection(),first:"QA-NOTE",firstSite:1,secondSite:7,second:"QA-COUNTER",later:"QA-AFTER"};
 const record={hashes:[a,null],reflection:{...r,externalInfo:"X"}};
 assert.equal(hasReflection(blankReflection()),false);assert.ok(hasReflection(r));
 assert.deepEqual(loadReflection(record,a),r);assert.throws(()=>loadReflection(record,b));
 for(const patch of [{firstSite:12},{firstSite:-1},{secondSite:3.5},{later:"X".repeat(701)},{first:null},{beforeReply:1}]){
  assert.throws(()=>loadReflection({...record,reflection:{...r,...patch}},a));
 }
 assert.equal(make(ticket,"").includes(r.first),false);
});
