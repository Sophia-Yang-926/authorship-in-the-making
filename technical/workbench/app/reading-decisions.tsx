"use client";
import {useState, type ReactNode} from "react";
import type {ReadingReply} from "../lib/reading-brief";
import {editReview,labelsToCheck,promptFor,type Review,type Scope} from "../lib/reading-session";

import {wordingChecks,proposalIds,mentionsFlatStudy,sourceReminder} from "../lib/web-composition";

function Wording({description,prompt,zh}:{description:string;prompt:string;zh:boolean}){
 const checks=wordingChecks(description,prompt);
 return !checks.length?null:<p className="rr-checknote">{zh?"词语复核　英文中未找到这些关系的常见说法，请对照原意":"Wording check · No usual English terms found for"}　{checks.map(x=>zh?x.zh:x.en).join(zh?"、":", ")}{zh?"。这只是用词提醒。":"."}</p>;
}
type Props={
  localStudio?:boolean; zh:boolean; blind?:boolean; reply:ReadingReply; value:Review; change:(r:Review)=>void;
  onAnother:(action:"replace"|"expand")=>void; onUndo:()=>void; canUndo:boolean;
  activeWork:string; outputNotes?:ReactNode; children:ReactNode;
};
export function Decisions({localStudio,zh,blind,reply,value,change,onAnother,onUndo,canUndo,activeWork,outputNotes,children}:Props){
  const t=(cn:string,en:string)=>zh?cn:en;
  const [reasoning,showReasoning]=useState(!blind);
  const actual=promptFor(value,reply),selected=reply.proposals[value.choice];
  const flags=labelsToCheck(reply),web=reply.format==="web-pair";
  const set=(patch:Partial<Review>)=>change({...value,...patch});
  const choose=(index:number)=>{if(value.choice!==index)set(index===-2?{choice:index,language:-1,composition:-1}:{choice:index});
    if(localStudio&&index>=0)requestAnimationFrame(()=>document.getElementById("selected-draft")?.scrollIntoView({block:"start"}));};
  function preference(kind:"language"|"composition",title:string,n:number){
    return <button type="button" aria-pressed={value[kind]===n}
      onClick={()=>set({[kind]:value[kind]===n?-1:n})}>{title}</button>;
  }
  return <>
    <div className="rr-comparebar"><strong>{t("观察与解释","Evidence and interpretations")}</strong>
      <label className="rr-check"><input type="checkbox" checked={!reasoning}
        onChange={e=>showReasoning(!e.target.checked)}/>{t("先隐藏系统解释","Hide interpretations")}</label></div>
    {web?<>{reasoning&&<div className="rr-source"><b>{t("第一步 · Gemini 读图","Step 1 · Gemini reading")}</b>
      <p className="rr-log">{reply.translation}</p></div>}<p className="rr-meta">{t("观察、题材和构图来自模型，可能误读参考图。先确认对象与位置，再决定是否保留。","Model readings can be wrong. Check subjects and locations against the paintings before adopting an idea.")}</p></>:<>
    {reply.relations.map((r,i)=><article className="rr-relation" key={i}>
      <strong>{i+1}　{r.where}</strong><p>{r.seen}</p>
      <p><b>{t("另一处证据或例外","Comparison")}</b>　{r.comparison}</p>
      {reasoning&&<p><b>{t("暂时的解释","Hypothesis")}</b>　{r.inference}</p>}</article>)}
    <div className="rr-source"><p><b>{t("平面稿复核","Translation check")}</b>　{reply.translation}</p>
    <p><b>{t("尚不确定","Uncertain")}</b>　{reply.uncertain}</p></div>
    </>}
    <header><span>{t("选择与修改","ARTIST DECISION")}</span>
      <h2>{t("哪些变化值得试？","Which change is worth trying?")}</h2>
      <p>{t("可以分别标出哪一案最保留原作的关系，哪一案的构图更想试。标记只作比较，不会替你拼接或选定方案。","Mark the relationship you want to keep and the composition you want to try separately. These marks do not select or merge prompts.")}</p></header>
    {flags.oneRelation&&<p className="rr-alert">{t("四案引用了同一处观察。可以检查是否忽略了别的关系。","All four options cite the same observation. Check whether another relationship is missing.")}</p>}
    {flags.similar.map(([i,j])=><p className="rr-alert" key={i+"-"+j}>{zh?"第 "+i+"、"+j+" 案的用词很接近。请核对构图是否真的不同。":"Options "+i+" and "+j+" share many words. Check whether the spatial decisions differ."}</p>)}
    <div className="rr-pair">{reply.proposals.map((p,i)=><article key={i} className={value.choice===i?"rr-picked":""}>
      <small>{web?proposalIds[i]:i+1}　{p.direction==="vertical"?t("纵向","Vertical"):t("横向","Horizontal")}{!web&&<>　·　{t("依据","Evidence")} {p.evidence}</>}</small>
      <h3>{p.title}</h3>
      {web?<>{reasoning&&<p><b>{t("依据","Evidence")}</b>　{p.preserve}</p>}
      {reasoning&&mentionsFlatStudy(p.preserve)&&<p className="rr-checknote">{zh?sourceReminder.zh:sourceReminder.en}</p>}
      <p><b>{t("构图","Composition")}</b>　{p.change}</p>
      {reasoning&&<p><b>{t("风险","Risk")}</b>　{p.test}</p>}
      <p className="rr-en" lang="en">{p.prompt}</p>
      {reasoning&&<Wording description={p.change} prompt={p.prompt} zh={zh}/>}
      </>:<>
      <p><b>{t("保留","Keep")}</b>　{p.preserve}</p>
      <p><b>{t("改变","Change")}</b>　{p.change}</p>
      {reasoning&&<p>{p.reason}</p>}
      <p><b>{t("如何复核","Test")}</b>　{p.test}</p>
      <details><summary>{t("原始英文提示词","Original English prompt")}</summary><p lang="en">{p.prompt}</p></details>
      </>}
      <div className="rr-controls">{preference("language",t("保留这份关系","Keep this relation"),i)}
        {preference("composition",t("喜欢这个构图","Explore this layout"),i)}</div>
      <button type="button" aria-pressed={value.choice===i} onClick={()=>choose(i)}>
        {value.choice===i?t("已选","Selected"):t("采用这条作草稿","Use as draft")}</button>
      {value.edits[i]!==null&&<small>　{t("有修改","Edited")}</small>}
    </article>)}</div>
    {value.language>=0&&value.composition>=0&&value.language!==value.composition&&
      <p className="rr-question">{t("你选的视觉关系和构图来自两条不同提案。可以把想保留的联系写在下面，再让 Gemini 提新方案。","Your preferred relationship and composition come from different proposals. You can describe their connection below and ask for alternatives.")}</p>}
    {outputNotes}
    <label>{t("你的判断（可空）","Your judgment (optional)")}
      <textarea rows={2} maxLength={500} value={value.note} placeholder={t("想保留、改变或质疑什么？","What do you want to keep, change, or question?")}
        onChange={e=>set({note:e.target.value})}/></label>
    <fieldset className="rr-scope"><legend>{t("这段判断和两项标记用在哪里？","Where can these notes and marks be used?")}</legend>
      {(["private","next","work"] as Scope[]).map((k,i)=><label key={k} className="rr-check">
        <input type="radio" checked={value.scope===k} name="rr-scope" onChange={()=>set({scope:k})}/>
        {[t("仅存档","Keep private"),t("仅下一轮","Next request only"),t("本作后续轮次","Later requests for this work")][i]}</label>)}
    </fieldset>
    {activeWork&&value.scope!=="work"&&<p>{t("本作沿用的意见","Active note for this work")}　{activeWork}　
      <button type="button" className="rr-link" onClick={()=>set({retire:!value.retire})}>{value.retire?t("恢复沿用","Keep for later"):t("下轮起撤销","Remove from next request")}</button></p>}
    <p>{t("只有选择重提后，允许沿用的意见才进入新指令。换图会清空这些意见。当前出图提示以编辑框里的英文为准。","Feedback enters a new brief only when you request alternatives. It resets with new files. The current exact English prompt stays separate.")}</p>
    {selected&&<div className="rr-editor" id={localStudio?"selected-draft":undefined} style={{scrollMarginTop:22}}>
      <label>{selected.title} · {t("实际正面提示词","Exact positive prompt")}
        <textarea value={actual} maxLength={4000} rows={4} lang="en" onChange={e=>change(editReview(value,value.choice,e.target.value))}/></label>
      {actual!==selected.prompt&&<><p>{t("原提案仍保留。只使用上方的修改稿。","The original is retained. Only the edited text above will be used.")}</p>
        <button type="button" className="rr-link" onClick={()=>change(editReview(value,value.choice,null))}>{t("恢复原提案","Restore original prompt")}</button></>}
      {/\p{Script=Han}/u.test(actual)&&<p className="rr-alert">{t("提示词含有中文，系统不会自动翻译。","The prompt contains Chinese text. There is no automatic translation.")}</p>}
      {web&&<Wording description={selected.change} prompt={actual} zh={zh}/>}
      {children}
    </div>}
    {value.choice===-2&&<p className="rr-question" role="status">{t("本轮全部否决。未选用任何提示词，可以保留此决定或撤销。","All declined. No prompt was selected. Export this decision or undo.")}</p>}
    <div className="rr-tools">
      <button type="button" className="rr-alt" disabled={value.choice===-2} onClick={()=>choose(-2)}>{t("都不采用","Decline all")}</button>
      <button type="button" disabled={!canUndo} className="rr-alt" onClick={onUndo}>{t("撤销上次编辑","Undo last edit")}</button>
      <button type="button" onClick={()=>onAnother(value.choice===-2?"replace":"expand")}>
        {value.choice===-2?t("排除这组，准备新指令","Exclude these and prepare brief"):t("保留记录，准备下一轮","Prepare another round")}</button>
    </div>
  </>;
}
