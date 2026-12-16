"use client";

import {useEffect,useEffectEvent,useMemo,useRef,useState} from "react";
import {makeBrief,readReply,adopt,method,type ReadingReply,type Handoff} from "../lib/reading-brief";
import {initialReview,sameBrief,manualSource,decision,promptFor,feedbackFor,restoreSession,roundTicket,type Round,type Review} from "../lib/reading-session";
import {originCheck,ineligible} from "../lib/study-origin.mjs";
import {uncertaintyText,compareLayout} from "../lib/visual-evidence";
import {requestText} from "../lib/proposal-client";
import {Evidence,measure,summary,digest,type Study} from "./reading-evidence";
import {blankReflection,hasReflection,loadReflection} from "../lib/reading-journal";
import {Journal} from "./reading-journal";
import {Repeat} from "./reading-repeat";
import {WebComposition} from "./web-composition";
import {signatures} from "../lib/web-signatures.mjs";
import {proposalIds,classifyWebRecord,webReplay,webSource,webSpec,webRecord,unpackWeb,readWebRecord} from "../lib/web-composition";
import LocalGeneration from "./local-generation";
import {reviewForPair,type ArtistReview} from "../lib/output-review";
import {ArtistNotes} from "./output-review";
import {Decisions} from "./reading-decisions";
import "./reading-room.css";

export type PairSample={artistReview?:ArtistReview;example?:{first:string;second:string;id:string};key:string;title:string;role:string;images:[string,string];hashes:[string,string]};
type Props={localStudio?:boolean;sourceUrl?:string;onApply?:(p:Handoff)=>void;onDiscard?:()=>void;samples?:PairSample[];disabled?:boolean;zh?:boolean;provider?:string};
const stamp=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),i=>i.toString(16).padStart(2,"0")).join("");
const textHash=(s:string)=>digest(new TextEncoder().encode(s).buffer as ArrayBuffer);
const errorMessage=(e:unknown)=>e instanceof Error?e.message:String(e);
function download(data:object,ticket:string){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  a.download="reading-"+ticket+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
export default function ReadingRoom({localStudio=false,sourceUrl,onApply,onDiscard,samples,disabled,zh=false,provider}:Props){
  const t=(cn:string,en:string)=>zh?cn:en;
  const [studies,update]=useState<(Study|null)[]>([null,null]),[sample,setSample]=useState<PairSample|null>(null);
  const [a,b]=studies;
  const [ok,confirm]=useState(false),[busy,setBusy]=useState(false),[sending,setSending]=useState(false);
  const defaultLocale=zh?"zh":"en";
  const [web,setWeb]=useState(true),[correction,fix]=useState("");
  const [briefLocale,setBriefLocale]=useState<"zh"|"en">(defaultLocale);
  const [loadedSource,setLoadedSource]=useState<string|undefined>(undefined);
  const [branch,setBranch]=useState("");
  const [session,setSession]=useState(""),[msg,say]=useState(""),[raw,paste]=useState(""),[reply,save]=useState<ReadingReply|null>(null);
  const [source,setSource]=useState(manualSource),[review,setReview]=useState<Review>(initialReview),[undo,setUndo]=useState<Review[]>([]);
  const [history,setHistory]=useState<Round[]>([]),[prior,setPrior]=useState("");
  const [reflection,setReflection]=useState(blankReflection);
  const [cells,setCells]=useState([0,0]),[hideBrief,setHideBrief]=useState(false);
  const [pending,setPending]=useState<null|{sample?:PairSample;slot?:number;file?:File;clear?:boolean}>(null);
  const refs=useRef<{urls:string[];seq:number;request?:AbortController}>({urls:[],seq:0});
  useEffect(()=>{const m=refs.current;return ()=>{m.seq++;m.request?.abort();m.urls.forEach(u=>URL.revokeObjectURL(u));};},[]);
  const pair=!!(a&&b&&a.id!==b.id&&(a.rasterId!==b.rasterId||a.data.width!==b.data.width||a.data.height!==b.data.height));
  const origin=a&&b&&pair?originCheck(a.id,b.id):"unknown";
  const blocked=!!(a&&b&&pair&&ineligible(a.id,b.id));
  const stale=!!(b&&onApply&&(!sourceUrl||sourceUrl!==loadedSource));
  const alignment=useMemo(()=>a&&b&&pair?compareLayout(a.shape,b.shape,a.width/a.height,b.width/b.height):null,[a,b,pair]);
  const ticket=a&&b?roundTicket(a.id,b.id,branch||session,history.length):"";
  const observations=useMemo(()=>a&&b?[summary(a),summary(b)+"\n"+uncertaintyText(a.data,b.data)]:["",""],[a,b]);
  const briefFor=(id:string,revision:string,lang:"zh"|"en"=briefLocale)=>a&&b?makeBrief(id,observations[0],observations[1],revision,lang==="zh"):"";
  const buildWeb=(id:string,revision:string,lang:"zh"|"en"=briefLocale,subject="")=>webSpec(id,revision,lang==="zh",subject);
  const brief=ok&&pair&&!blocked?(web?buildWeb(ticket,prior,briefLocale,correction):briefFor(ticket,prior)):"";
  const texts=web&&raw?unpackWeb(raw,ticket):{first:"",second:""};
  const parseCurrent=web?readWebRecord:readReply;
  const actual=promptFor(review,reply);
  const independent=history[history.length-1]?.action==="independent";
  const authorNotes=reviewForPair(localStudio?sample?.artistReview:undefined,a?.id,b?.id,
    history.some(r=>r.action==="independent")||!web);
  const compareTo=useMemo(()=>independent&&history.length&&reply&&sameBrief(history[0].brief,brief,history[0].ticket,ticket)
     ?parseCurrent(history[0].raw,history[0].ticket):null,[independent,history,reply,brief,ticket,parseCurrent]);
  const activeWork=prior?String(JSON.parse(prior).thisArtwork||""):"";
  const locked=!!disabled||busy||sending;
  const dirty=!!raw.trim()||!!history.length||!!correction;
  const cleanExample=!!sample?.example&&!!reply&&source==="Archived web pair"&&!history.length&&JSON.stringify(review)===JSON.stringify(initialReview());
  function clearDecision(){
    fix("");paste("");save(null);setReview(initialReview());setUndo([]);say("");setSource(manualSource);setHideBrief(false);
  }
  function reset(){
    setWeb(true);setBriefLocale(defaultLocale);setBranch("");setSession(stamp());setHistory([]);setPrior("");confirm(false);setCells([0,0]);clearDecision();onDiscard?.();
  }
  async function load(job:NonNullable<typeof pending>,force=false){
    if(locked)return;
    if(((dirty&&!cleanExample)||(hasReflection(reflection)&&job.slot!==1))&&!force){setPending(job);return;}
    setPending(null);const m=refs.current,seq=++m.seq;
    setBusy(true);say("");
    const toRelease:Study[]=[];
    try{
      let next:(Study|null)[]=[null,null];
      if(job.sample){
        for(const [i,url] of job.sample.images.entries()){
          if(!url.startsWith("data:image/")&&!(localStudio&&/^\/sample\/[a-f0-9]{64}$/.test(url)))throw Error("Local samples only");
          const s=await measure(await (await fetch(url)).blob());toRelease.push(s);
          if(s.id!==job.sample.hashes[i])throw Error(t("示例文件校验失败","Sample checksum mismatch"));
          next[i]=s;
        }
      }else if(!job.clear&&job.slot!==undefined){
        const blob=job.file??(sourceUrl&&job.slot===1?await fetch(sourceUrl,{cache:"no-store"}).then(r=>{
          if(!r.ok)throw Error(t("读取平面稿失败","Source unavailable"));return r.blob();
        }):null);
        if(!blob)throw Error(t("请选择文件","Choose a file"));
        const result=await measure(blob);toRelease.push(result);
        next=!onApply&&job.slot===0&&a&&a.id!==result.id?[null,null]:[...studies];next[job.slot]=result;
      }
      if(seq!==m.seq)return;
      const urls=next.flatMap(s=>s?[s.url]:[]);
      m.urls.forEach(u=>{if(!urls.includes(u))URL.revokeObjectURL(u)});
      m.urls=urls;toRelease.length=0;
      if(job.slot!==1||next[0]?.id!==a?.id)setReflection(blankReflection());
      if(job.slot===1&&onApply)setLoadedSource(sourceUrl);
      else if(!next[1])setLoadedSource(undefined);
      update(next);setSample(job.sample??null);reset();
    }catch(e){if(seq===m.seq)say(errorMessage(e));}
    finally{toRelease.forEach(s=>URL.revokeObjectURL(s.url));if(seq===m.seq)setBusy(false);}
  }
  // The local edition opens on a documented example, without confirming the pair or sending it.
  const openSample=useEffectEvent((first:PairSample)=>{void load({sample:first});});
  const firstSample=samples?.[0];
  useEffect(()=>{
    if(!firstSample)return;
    // Strict mode may immediately unmount. Only the surviving instance should request the image files.
    let active=true;
    queueMicrotask(()=>{if(active)openSample(firstSample);});
    return ()=>{active=false;};
  },[firstSample]);
  async function copy(value:string){
    try{await navigator.clipboard.writeText(value);say(t("已复制。","Copied."));}
    catch{say(t("请展开文本，选中后手动复制。","Expand and copy the text manually."));}
  }
  function invalidates(r:Review){
    return r.choice!==review.choice||actual!==promptFor(r,reply);
  }
  function change(r:Review){
    if(locked)return;
    if(invalidates(r))onDiscard?.();
    setUndo(u=>[...u.slice(-39),review]);setReview(r);say("");
  }
  function stepBack(){
    if(!undo.length||locked)return;
    if(invalidates(undo[undo.length-1]))onDiscard?.();setReview(undo[undo.length-1]);setUndo(u=>u.slice(0,-1));say("");
  }
  function record(action:Round["action"]="open"):Round{
    return {ticket,brief,raw,source,review,action,prior,verified:!!reply,...(web&&correction?{correction}:{})};
  }
  function another(action:"replace"|"expand"|"independent"){
    if(!reply||locked)return;
    if(history.length>=99){say(t("请先导出本作的 100 轮记录。","Export these 100 rounds first."));return;}
    onDiscard?.();setBranch(stamp());setHistory([...history,record(action)]);
    setPrior(feedbackFor(reply,review,action,activeWork).revision);clearDecision();
  }
  function backToLast(){
    if(!history.length||locked||raw)return;
    const r=history[history.length-1];
    onDiscard?.();setBranch(r.ticket.split("-")[2]);setUndo([]);setReview(r.review);setSource(r.source);setPrior(r.prior);
    fix(r.correction||"");paste(r.raw);save(parseCurrent(r.raw,r.ticket));setHistory(history.slice(0,-1));say("");
  }
  function showExample(){
    if(!sample?.example||!a||!b||origin!=="verified"||sample.hashes[0]!==a.id||sample.hashes[1]!==b.id||!ticket||dirty||locked)return;
    const x=sample.example, text=webRecord(ticket,x.first,x.second);
    try{
      const checked=readWebRecord(text,ticket);
      setWeb(true);setBriefLocale("zh");confirm(true);clearDecision();setSource("Archived web pair");
      paste(text);save(checked);say("");
    }catch(e){say(errorMessage(e))}
  }
  function putTexts(first:string,second:string){
    const encoded=first||second?webRecord(ticket,first,second):"";
    if(encoded.length>50000||first.length>12000||second.length>26000){
      say(t("这段记录过长，仍保留上一次输入。","This record is too long. Your previous input is unchanged."));return;
    }
    paste(encoded);
    if(!first.trim())fix("");
    setSource(webSource);say("");
  }
  async function readPair(){
    if(!web||!a||!b||locked||stale||blocked||!ok)return;
    const seq=++refs.current.seq;
    setBusy(true);
    try{
      const known=await classifyWebRecord(raw,ticket,a.id,b.id,signatures,textHash,history,!!correction.trim(),!!prior);
      if(seq!==refs.current.seq)return;
      read(raw,known);
    }catch(e){if(seq===refs.current.seq)say(errorMessage(e));}
    finally{if(seq===refs.current.seq)setBusy(false);}
  }
  function read(text:string,origin=manualSource){
    setSource(origin);paste(text);
    try{save(parseCurrent(text,ticket));say("");}catch(e){save(null);say(errorMessage(e));}
  }
  async function send(){
    const m=refs.current;
    if(web||stale||blocked||!provider||!a||!b||!brief||locked||m.request||raw.trim()||reply)return;
    const control=new AbortController();m.request=control;
    const seq=m.seq;setSending(true);say("");
    try{
      const result=await requestText(a,b,ticket,brief,control.signal);
      if(seq===m.seq&&!control.signal.aborted)read(result.raw,result.source);
    }catch(e){if(seq===m.seq)say(control.signal.aborted?t("已停止等待，没有自动重发。","Stopped waiting. No retry."):errorMessage(e));}
    finally{if(m.request===control)m.request=undefined;if(seq===m.seq)setSending(false);}
  }
  async function apply(){
    if(stale||blocked||!a||!b||!reply||!actual.trim()||locked||!onApply)return;
    const m=refs.current,seq=m.seq;setBusy(true);
    try{
      const receipt={a:a.id,b:b.id,source,round:history.length+1,briefSha256:await textHash(brief),rawSha256:await textHash(raw),
        reviewedCells:cells,feedbackScope:review.scope};
      if(m.seq!==seq)return;
      onApply(adopt(reply,review.choice,actual,"",receipt));
      say(t("提案已填入下方的可编辑草稿。","Proposal copied into the editable draft below."));
    }catch(e){if(m.seq===seq)say(errorMessage(e))}finally{if(m.seq===seq)setBusy(false)}
  }
  function exportStudy(){
    if(!a||locked)return;
    const snapshot={method,route:web?"web":"json",briefLocale,origin,reflection,hashes:studies.map(s=>s?.id||null),session,rounds:brief?[...history,record()]:[],
      files:studies.map(s=>s&&{sha256:s.id,width:s.width,height:s.height,reading:s.data,coarse:s.coarse}),
      sample:sample?.key||null,...(authorNotes?{outputReviews:authorNotes}:{}),alignment,cells,confirmed:ok,decision:decision(review,reply),exact:actual||null,
      parsed:reply,exportedAt:new Date().toISOString()};
    download(snapshot,ticket||a.id.slice(0,12));
  }
  async function restore(file:File){
    if(!a||locked||dirty||hasReflection(reflection))return;
    const m=refs.current,seq=m.seq;setBusy(true);
    try{
      if(file.size>12_000_000)throw Error(t("记录过大","Record too large"));
      const input=JSON.parse(await file.text());
      const journal=loadReflection(input,a.id);
      if(seq!==m.seq)return;
      if(input.method===method&&Array.isArray(input.rounds)&&input.rounds.length===0&&hasReflection(journal)){
        setReflection(journal);say(t("已恢复原作观察。未导入任何提案。","Original observations restored. No proposals were imported."));return;
      }
      if(!b||!pair||!ok||blocked)throw Error(t("请先核对存档中的 A 和 B。","Check both archived files first."));
      const manual=input.route==="web";
      const validate=manual?readWebRecord:readReply;
      const data=restoreSession(input,a.id,b.id,method,validate,manual?buildWeb:briefFor);
      const r=data.rounds[data.rounds.length-1];
      if(seq!==m.seq)return;
      if(manual){
        for(const [index,one] of data.rounds.entries()){
          const provenance=await classifyWebRecord(one.raw,one.ticket,a.id,b.id,signatures,textHash,data.rounds.slice(0,index),!!one.correction?.trim(),!!one.prior);
          if(provenance===webReplay)one.source=webReplay;
        }
        if(seq!==m.seq)return;
      }
      const stored=r.verified?validate(r.raw,r.ticket):null;
      onDiscard?.();clearDecision();setWeb(manual);fix(r.correction||"");setReflection(journal);setBriefLocale(data.briefLocale??defaultLocale);
      if(Array.isArray(input.cells)&&input.cells.length===2&&input.cells.every((c:number,i:number)=>Number.isInteger(c)&&c>=0&&c<=9&&studies[i]?.data.regions[c].edge!=="Empty"))setCells(input.cells);
      setHistory(data.rounds.slice(0,-1));setSession(data.session);setBranch(r.ticket.split("-")[2]);
      setPrior(r.prior);setReview(r.review);setSource(r.source);paste(r.raw);save(stored);
      say(t("已核对文件、轮次与原指令。恢复的记录不会自动发送或生成。","File, round and brief match. Restoring does not send or generate anything."));
    }catch(e){if(m.seq===seq)say(errorMessage(e));}finally{if(m.seq===seq)setBusy(false);}
  }
  return <section className="rr" aria-label={t("视觉语言研究","Visual reading")} aria-busy={busy||sending}>
    <header><span>{t("读原作","READ THE WORK")}</span>
      <h2>{t("什么让这张画成立？","What holds this work together?")}</h2>
      {localStudio?<p>选一件作品，打开实测提案，选一条作草稿。可以先试画，再说明你想保留什么。</p>:<p>{t("点一处画面，去别处找支持或反驳它的证据。只放原作也能开始。","Look in a second place for a repetition or an exception. Start with the original alone.")}</p>}
    </header>
    {samples&&<div className="rr-samples">
      <div className="rr-tools">{samples.slice(0,3).map(s=><button key={s.key} type="button" disabled={locked}
        aria-pressed={sample?.key===s.key} onClick={()=>void load({sample:s})}>{s.title}</button>)}
      {samples.length>3&&<label className="rr-select"><select aria-label={t("其余作品","More works")} disabled={locked}
        value={sample&&samples.indexOf(sample)>2?sample.key:""} onChange={e=>{const s=samples.find(q=>q.key===e.target.value);if(s)void load({sample:s})}}>
        <option value="" disabled>{t("其余作品","More works")}</option>
        {samples.slice(3).map(s=><option key={s.key} value={s.key}>{s.title}</option>)}</select></label>}
      {localStudio&&sample?.example&&origin==="verified"&&!dirty&&!reply&&<button type="button" disabled={locked} onClick={()=>{showExample();requestAnimationFrame(()=>document.getElementById("draft-area")?.scrollIntoView({block:"start"}))}}>打开《{sample.title}》实测提案</button>}
      {(a||b)&&<button type="button" disabled={locked} className="rr-link" onClick={()=>void load({clear:true})}>{t("换自己的图","Choose my own")}</button>}</div>
      <p className="rr-meta">{sample?sample.role:t("试读存档或选择自己的文件。所有读数都在本机计算。","Use an archive sample or local files. Measurements stay on this device.")}</p></div>}
    {authorNotes&&!reply&&!history.length&&<ArtistNotes review={authorNotes} locked={locked}/>}
    {!samples&&!onApply&&(a||b)&&<div className="rr-tools"><button type="button" className="rr-alt" disabled={locked}
      onClick={()=>void load({clear:true})}>{t("换新作品","Start a new work")}</button></div>}
    {pending&&<div role="alert" className="rr-alert"><p>{t("切换会清空本轮判断。可以先导出，再更换。","Switching will clear these decisions. You may export them first.")}</p>
      <div className="rr-tools"><button type="button" onClick={exportStudy}>{t("导出","Export")}</button>
      <button type="button" onClick={()=>void load(pending,true)}>{t("确认更换","Switch files")}</button>
      <button type="button" className="rr-alt" onClick={()=>setPending(null)}>{t("继续当前作品","Stay here")}</button></div></div>}
    {busy&&<p role="status">{t("正在本地读取…","Reading locally…")}</p>}
    <Evidence key={session} zh={zh} studies={studies} cells={cells} setCells={setCells} alignment={alignment}
      controls={studies.map((s,i)=><div className="rr-filebar" key={i}>
        {s&&samples&&<a download={(i?"B":"A")+"-"+s.id.slice(0,8)+"."+s.file.type.split("/")[1]} href={s.url}>{t("保存","Save")}</a>}
        {onApply&&i===1?<button type="button" disabled={locked||!sourceUrl} onClick={()=>void load({slot:i})}>Read source as B</button>:
        <label className="rr-file">{s?t("更换","Change"):t("选择图片","Choose image")}<input aria-label={i?t("平面稿","Flat study"):t("原作","Original")} type="file" disabled={locked}
          accept="image/png,image/jpeg,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void load({slot:i,file})}}/></label>}
      </div>)}/>
    {a&&<Journal value={reflection} zh={zh} after={!!reply||!!history.length||!!texts.first} cell={cells[0]} change={setReflection}
      look={n=>setCells([n,b&&alignment?.kind==="similar"?n:0])}/>}
    {a&&b&&!pair&&<p role="alert" className="rr-alert">{t("两张图相同，或取样后没有区别。请换一张平面稿。","Files or sampled pixels are identical. Check your flat study.")}</p>}
    {blocked&&<p role="alert" className="rr-alert">{origin==="excluded"?
      t("这份文件来自已排除的另一版校色稿。仍可对照读数，请更换为存档采用的文件后再准备提案。","A file matches an excluded calibration. Measurements are available. Use the reviewed archive file to request proposals."):
      origin==="role"?t("存档显示这两张图的原作与平面稿角色有误，请核对 A 和 B。","Check A and B. At least one archived file is in the wrong role."):
      t("两个文件分别属于不同的存档作品，请重新配对。","The files identify different archived works. Check the pair.")}</p>}
    {origin==="variant"&&<p className="rr-alert">{t("仅一张图与存档完全一致。若你在使用另一版本，请先确认来源。","Only one file matches the archive. Check the version you are using.")}</p>}
    {origin==="verified"&&<p className="rr-meta">{t("已核对两份文件的数字指纹，均与本次存档相符。","Both files match their archived checksums.")}</p>}
    {stale&&<p className="rr-alert" role="alert">Studio source changed. Export any decisions, then read the current source as B before applying a draft.</p>}
    {pair&&!blocked&&!stale&&!reply&&<label className="rr-check"><input type="checkbox" checked={ok} disabled={locked||dirty}
      onChange={e=>{confirm(e.target.checked);say("");if(!e.target.checked){setBranch("");setSession(stamp())}}}/>
      {t("我已核对两张图，B 是 A 的平面转译稿。","I checked that B is the flat study of A.")}</label>}
    <header><span>GEMINI　·　{t("第 "+(history.length+1)+" 轮","ROUND "+(history.length+1))}</span>
      <h2>{t("同一关系，还有哪些可能？","Where else could this relation lead?")}</h2>
      <p>{t("提案时，纵向从原来的题材或基本形出发，横向尝试新的题材、功能或空间。成图后可以另行归类，也可以保留判断。","Vertical keeps the subject and reworks a relationship. Horizontal opens a different subject, role or spatial system. Two proposals each, no ranking.")}</p>
    </header>
    {sample?.example&&origin==="verified"&&!dirty&&!reply&&<div className="rr-tools">
      <button type="button" disabled={locked} onClick={showExample}>{t("查看这件作品的四条实测提案","Read the four archived proposals")}</button>
      <small>{t("载入本地记录，不会提交图片。","Loads local records only.")}</small></div>}
    {brief&&!reply&&!history.length&&<div role="group" className="rr-tools rr-route" aria-label={t("提案方式","Proposal route")}>
      <button type="button" disabled={locked||dirty} aria-pressed={web} onClick={()=>{setWeb(true);say("")}}>{t("Gemini 网页 · 两步","Gemini web · two steps")}</button>
      <button type="button" disabled={locked||dirty} aria-pressed={!web} onClick={()=>{setWeb(false);say("")}}>{t("原版 JSON · 高级","Legacy JSON · advanced")}</button></div>}
    {!brief?<p>{t("核对原作与平面稿后，可以准备 Gemini 文字提案。页面不会自行上传。","Check both images to prepare a text request. Nothing is uploaded automatically.")}</p>:<>
      {!reply&&<>
        {history.length>0&&<div className="rr-source">
          {independent?<p>{t("同图独立复测。请新开对话，使用相同模型和 A、B 文件。本轮不带入旧提案、选项或意见。","Independent repeat. Use a new chat with the same model and the same A/B files. Previous proposals, selections and notes are excluded.")}</p>:<>
            <p>{t("已保留上一轮记录。本轮带入的意见","Previous round saved. Feedback included this time")}</p>
            <p className="rr-log">{[activeWork,prior&&JSON.parse(prior).thisRequest].filter(Boolean).join("\n")||t("无，仅列出上一组方案以免重复。","None. Only previous alternatives are listed to avoid repetition.")}</p>
          </>}
          <button type="button" className="rr-link" disabled={locked||!!raw} onClick={backToLast}>{t("返回上一轮修改","Return to last round")}</button>
        </div>}
        {web?<WebComposition key={ticket} zh={zh} chinese={briefLocale==="zh"} first={texts.first} second={texts.second} revision={prior} correction={correction}
          onText={putTexts} onFix={fix} copy={copy} onRead={readPair} disabled={locked}/>:<>
        <p className="rr-meta">{t("保留给旧记录和可选本机接口。此长指令在两次网页试验中没有取得提案。","For existing records and the optional local adapter. This long request produced no proposals in two previous web trials.")}</p>
        <div className="rr-tools">
          <button type="button" disabled={locked} onClick={()=>void copy(brief)}>{t("复制研究指令","Copy brief")}</button>
          <a target="_blank" rel="noopener noreferrer" href="https://gemini.google.com/app">{t("打开 Gemini","Open Gemini")}</a>

        </div>
        <p>{t("在新的 Gemini 对话中按顺序附 A 和 B，粘贴研究指令，只取文字。把完整 JSON 放到下面。","Attach A then B in a fresh Gemini chat, paste the brief and return the complete JSON text.")}</p>
        <details open={hideBrief} onToggle={e=>setHideBrief(e.currentTarget.open)}>
          <summary>{t("核对全部指令","Inspect the full brief")} · {ticket.slice(-10)}</summary>
          <textarea readOnly rows={8} value={brief} aria-label="Brief"/></details>
        {provider&&<div className="rr-source">
          <p>{t("可选。点击后将两张原文件、上方指令及允许沿用的意见发送至 Gemini API。可能使用账户额度。只请求文字。","Optional. Send both original files, the displayed brief and permitted feedback to the Gemini API. Usage may be billed. Text only.")}　{provider}</p>
          {sending?<button type="button" onClick={()=>refs.current.request?.abort()}>{t("停止等待","Stop waiting")}</button>:
          <button type="button" disabled={stale||blocked||locked||!!raw.trim()} onClick={()=>void send()}>{t("发送这两张图并接收提案","Send both images and receive proposals")}</button>}
        </div>}
        <label>{t("Gemini 的文字回复","Gemini reply")}<textarea rows={4} placeholder="JSON" disabled={locked} maxLength={50000}
          value={raw} onChange={e=>{paste(e.target.value);setSource(manualSource);say("")}}/></label>
        <button type="button" disabled={locked||!raw.trim()} onClick={()=>read(raw,source)}>{t("查看证据与提案","Review evidence and proposals")}</button></>}
      </>}
      {reply&&<>
        {web&&<details><summary>{t("查看两段指令与原始回复","Inspect both messages and replies")}</summary>
          <h3>{t("第一段 · 读图","Step 1 · Visual reading")}</h3>
          <p className="rr-brief">{JSON.parse(brief).first}</p><p className="rr-log">{texts.first}</p>
          <h3>{t("第二段 · 构图","Step 2 · Proposals")}</h3>
          <p className="rr-brief">{JSON.parse(brief).second}</p><p className="rr-log">{texts.second}</p></details>}
        <p className="rr-meta">{source===webReplay?t("构图回复与已有存档一致。这是原文回放，不计作新的独立复测。","These proposals match an existing record. This replay does not count as an independent trial."):source==="Archived web pair"?t("本地实测存档 · 两段网页回复按这组图片配对。未替作者选案。","Recorded web test for this pair. No automatic choice."):source===webSource?t("网页回复由使用者配对，来源未经自动核验。","Manually matched web replies. Origin not independently verified."):source===manualSource?t("手动导入，来源未经自动核验。","Manual import, origin unverified."):source}</p>
        {web&&correction&&<p className="rr-meta">{t("本轮明确更正的题材","Subject correction this round")}　{correction}</p>}
        {compareTo&&source!==webReplay&&<Repeat base={compareTo} next={reply} zh={zh} review={review} change={change}/>}
        {localStudio&&<div id="draft-area" style={{scrollMarginTop:16}}/>}
        <Decisions localStudio={localStudio} key={ticket} blind={independent} zh={zh} reply={reply} value={review} change={change} onUndo={stepBack}
          canUndo={!!undo.length} onAnother={another} activeWork={activeWork}
          outputNotes={authorNotes?<ArtistNotes review={authorNotes} locked={locked} current={review} change={change}/>:null}>
          {onApply?<><p>Loads this proposal with the shared study settings and no old guide. You can review the text, adjust settings or add a guide before generating.</p>
            <button type="button" disabled={stale||blocked||locked||!actual.trim()} onClick={()=>void apply()}>Apply to Studio draft</button></>:
          <div className="rr-tools"><button type="button" disabled={locked||!actual.trim()} onClick={()=>void copy(actual.trim())}>{t("复制所选提示词","Copy selected prompt")}</button></div>}
          {localStudio&&!onApply&&a&&b&&web&&actual.trim()&&ok&&!blocked&&review.choice>=0&&<LocalGeneration key={JSON.stringify([ticket,review.choice])} originalPrompt={reply.proposals[review.choice].prompt}
            a={a} b={b} artistReview={authorNotes} sample={!!sample} id={proposalIds[review.choice]} exact={actual} disabled={locked}
            session={{method,route:"web",briefLocale,hashes:[a.id,b.id],session,rounds:[...history,record()],confirmed:ok}}/>}
        </Decisions>
        <details><summary>{t("同图独立复测","Run an independent repeat")}</summary>
          <p className="rr-meta">{t("保留旧记录，以原来的两张图和通用指令重新开始。旧提案、题材更正和意见都不会带入新一轮。","Keep all records. Begin again with the same pair and generic instructions, excluding prior proposals, subject corrections and feedback.")}</p>
          <button type="button" className="rr-alt" disabled={locked} onClick={()=>another("independent")}>{t("准备独立复测指令","Prepare independent request")}</button>
        </details>
      </>}
    </>}
    {msg&&<p className="rr-msg" role="status">{msg}</p>}
    {a&&<div className="rr-tools">
      {!dirty&&!hasReflection(reflection)&&<label className="rr-file">{t("恢复本作记录","Restore saved session")}<input type="file" accept=".json,application/json"
        disabled={locked} onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void restore(file)}}/></label>}
      <button type="button" className="rr-alt" disabled={locked} onClick={exportStudy}>{t("导出观察和决定","Export observations and decisions")}</button>
      <small>{t("记录含私人笔记，不含图片。先核对原来的两个文件，再恢复提案。","Includes private notes, excludes images. Verify both files before restoring proposals.")}</small></div>}
  </section>;
}
