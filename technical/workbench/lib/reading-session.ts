import type {ReadingReply} from "./reading-brief";

export type Scope="private"|"next"|"work";
export type Review={
  choice:number; retire?:boolean; check?:string; edits:(string|null)[]; note:string; scope:Scope;
  language:number; composition:number; // optional, independent judgments; never an automatic selection
};
export type Round={
  correction?:string; ticket:string; brief:string; raw:string; source:string; review:Review;
  action:"open"|"replace"|"expand"|"independent"; prior:string; verified:boolean;
};
export type StudyRecord={
  route?:"web"|"json"; method:string; hashes:string[]; session:string; rounds:Round[]; briefLocale?:"zh"|"en";
};
export const manualSource="Gemini web · manual import, unverified";
export const initialReview=():Review=>({choice:-1,edits:[null,null,null,null],note:"",scope:"private",language:-1,composition:-1});
export const roundTicket=(a:string,b:string,session:string,index:number)=>[a.slice(0,12),b.slice(0,12),session,index+1].join("-");
export function promptFor(review:Review,reply?:ReadingReply|null){
  const i=review.choice;return i<0||!reply?.proposals[i]?"":review.edits[i]??reply.proposals[i].prompt;
}
export function decision(review:Review,reply?:ReadingReply|null){
  if(review.choice===-2)return "declined all";
  if(review.choice<0||!reply)return "undecided";
  const actual=promptFor(review,reply).trim();
  if(!actual)return "incomplete edit";
  return actual===reply.proposals[review.choice].prompt?"selected":"edited";
}
export function editReview(review:Review,index:number,value:string|null):Review{
  if(!Number.isInteger(index)||index<0||index>=4||value!==null&&(typeof value!=="string"||value.length>4000))throw Error("Invalid edit");
  const edits=review.edits.slice();edits[index]=value;return {...review,edits};
}

export function feedbackFor(reply:ReadingReply,review:Review,action:"replace"|"expand"|"independent",workNote:string){
  if(action==="independent")return {permanent:"",revision:""};
  // Only explicitly shared feedback enters the next brief. Editing a note never edits the current prompt.
  const comparison=(i:number,field:"preserve"|"change")=>{
    const p=i>=0&&reply.proposals[i];return p?p.title+" — "+p[field]:"";
  };
  const words=[review.note.trim(),comparison(review.language,"preserve")?"Retain visual relation from: "+comparison(review.language,"preserve"):"",
    comparison(review.composition,"change")?"Explore composition from: "+comparison(review.composition,"change"):""].filter(Boolean).join("\n");
  const permanent=review.scope==="work"&&words?words:review.retire?"":workNote;
  const next=review.scope==="next"?words:"";
  const feedback={
    ...(action==="replace"?{declined:reply.proposals.map(p=>[p.title,p.change])}:{previousOptions:reply.proposals.map(p=>[p.title,p.change])}),
    ...(permanent?{thisArtwork:permanent}:{}),
    ...(next?{thisRequest:next}:{}),

  };
  return {permanent,revision:JSON.stringify(feedback)};
}

// Never trust an imported label, URL or saved parse tree. Recompute the prompt and validate every raw reply.
export function restoreSession(value:unknown,a:string,b:string,method:string,validate:(raw:string,ticket:string)=>ReadingReply,
  briefFor:(ticket:string,prior:string,locale?:"zh"|"en",correction?:string)=>string):StudyRecord{
  const v=value as StudyRecord;
  const fail=()=>{throw Error("Record does not match these files or this version / 请核对文件、顺序与版本");};
  if(!a||!b||a===b||v?.method!==method||(v.route!==undefined&&v.route!=="json"&&v.route!=="web")||(v.briefLocale!==undefined&&!["en","zh"].includes(v.briefLocale))||!Array.isArray(v.hashes)||v.hashes.length!==2||
    v.hashes[0]!==a||v.hashes[1]!==b||!/^[0-9a-f]{16}$/.test(v.session)||!Array.isArray(v.rounds)||!v.rounds.length||v.rounds.length>100) return fail();
  let prior="",workNote="";
  const out:Round[]=[];
  for(const [index,r] of v.rounds.entries()){
    const nonce=index&&typeof r?.ticket==="string"?r.ticket.split("-")[2]:v.session;
    if(typeof nonce!=="string"||!/^[0-9a-f]{16}$/.test(nonce))return fail();
    const ticket=roundTicket(a,b,nonce,index), review=r?.review;
    if(r?.ticket!==ticket||typeof r.raw!=="string"||r.raw.length>50000||typeof r.verified!=="boolean"||
       !["open","replace","expand","independent"].includes(r.action)||(index===v.rounds.length-1)!==(r.action==="open")||
       !review||(review.check!==undefined&&(typeof review.check!=="string"||review.check.length>1000||
         !index||v.rounds[index-1].action!=="independent"))||(review.retire!==undefined&&typeof review.retire!=="boolean")||typeof review.note!=="string"||review.note.length>500||!["private","next","work"].includes(review.scope)||
       !Array.isArray(review.edits)||review.edits.length!==4||review.edits.some(s=>s!==null&&(typeof s!=="string"||s.length>4000))||
       ![review.choice,review.composition,review.language].every((k,i)=>Number.isInteger(k)&&k>=(i===0?-2:-1)&&k<4)||
       r.prior!==prior||typeof r.brief!=="string"||r.brief.length>30000)return fail();
    if(r.correction!==undefined&&(typeof r.correction!=="string"||r.correction.length>120||/[\u0000-\u001F\u007F]/u.test(r.correction)||v.route!=="web"))return fail();
    const current=briefFor(ticket,prior,v.briefLocale,r.correction||"");
    // Cross-browser re-sampling may slightly change numeric evidence. Do not silently attach an old answer to a new brief.
    if(current!==r.brief)throw Error("Measurements or brief changed / 读数或研究指令已改变，请用原浏览器恢复或开始新一轮");
    const reply=r.verified?validate(r.raw,ticket):null;
    if(!reply&&(r.action!=="open"||review.choice!==-1||review.note||review.check||review.scope!=="private"||review.edits.some(e=>e!==null)||review.composition!==-1||review.language!==-1||review.retire))return fail();
    const safeReview:Review={choice:review.choice,...(review.check?{check:review.check}:{}),...(review.retire?{retire:true}:{}),scope:review.scope,note:review.note,language:review.language,
      composition:review.composition,edits:[...review.edits]};
    out.push({ticket,...(r.correction?{correction:r.correction}:{}),brief:current,raw:r.raw,source:"Restored local file · origin unverified",review:safeReview,action:r.action,prior,verified:!!reply});
    if(r.action!=="open"&&reply){
      const next=feedbackFor(reply,safeReview,r.action,workNote);
      workNote=next.permanent;prior=next.revision;
    }
  }
  return {method,...(v.route?{route:v.route}:{}),hashes:[a,b],session:v.session,rounds:out,briefLocale:v.briefLocale};
}

export function labelsToCheck(r:ReadingReply){
  const all=r.proposals.map(p=>new Set(p.prompt.toLowerCase().match(/[a-z0-9]+/g)||[]));
  const similar:number[][]=[];
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
    const sum=new Set([...all[i],...all[j]]).size;
    if(sum>=5 && (all[i].size+all[j].size-sum)/sum>=.72)similar.push([i+1,j+1]);
  }
  return {oneRelation:new Set(r.proposals.map(p=>p.evidence)).size===1,similar};
}


export function repeatStats(base:ReadingReply,next:ReadingReply){
 const first=new Set(base.proposals.map(p=>p.prompt));
 return {samePrompts:next.proposals.filter(p=>first.has(p.prompt)).length,
   used:[base,next].map(r=>new Set(r.proposals.map(p=>p.evidence)).size)};
}
export function sameBrief(a:string,b:string,ticketA:string,ticketB:string){
 return !!a&&!!b&&!!ticketA&&!!ticketB&&ticketA!==ticketB&&
   a.includes('"ticket":"'+ticketA+'"')&&b.includes('"ticket":"'+ticketB+'"')&&
   a.replace('"ticket":"'+ticketA+'"','"ticket":""')===b.replace('"ticket":"'+ticketB+'"','"ticket":""');
}
