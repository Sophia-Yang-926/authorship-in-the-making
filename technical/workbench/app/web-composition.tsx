"use client";
import {useState} from "react";
import {checkObservation,observationRequest,secondRequest} from "../lib/web-composition";
type Props={zh:boolean; chinese:boolean;first:string;second:string;revision:string;correction:string;
 onText:(first:string,second:string)=>void; onFix:(s:string)=>void; copy:(value:string)=>Promise<void>; onRead:()=>void; disabled:boolean};
export function WebComposition({zh,chinese,first,second,revision,correction,onText,onFix,copy,onRead,disabled}:Props){
 const t=(cn:string,en:string)=>zh?cn:en;
 const [matched,check]=useState(false);
 let err="";try{checkObservation(first)}catch(e){err=e instanceof Error?e.message:""}
 const ready=!!first.trim()&&!err;
 const step1=observationRequest(chinese),step2=secondRequest(chinese,revision,correction);
 return <div className="rr-web">
   <p className="rr-meta">{t("系统只提供观察方法，题材和布局由 Gemini 提出。只复制你愿意发出的内容。两步要用同一个 Gemini 网页对话。","Gemini proposes the subjects and arrangements. Review each message before sharing it. Use one Gemini chat for both steps.")}</p>
   <section className="rr-step">
    <h3>{t("01　先让 Gemini 读图","01　Read the two images")}</h3>
    <p>{t("新开对话，依次附上原作 A 和平面稿 B，粘贴第一段。暂时不提供作品名、创作意图和构图设想。","In a new chat attach A then B. Paste the first message. Hold back the title, intention and any layout suggestions.")}</p>
    <p className="rr-brief">{step1}</p>
    <div className="rr-tools"><button type="button" disabled={disabled} onClick={()=>copy(step1)}>{t("复制第一段","Copy step 1")}</button>
    <a target="_blank" rel="noopener noreferrer" href="https://gemini.google.com/app">{t("打开 Gemini","Open Gemini")}</a></div>
    <label>{t("第一次回复 · 对照读图","Step 1 reply · visual reading")}<textarea rows={4} disabled={disabled||!!second} value={first} maxLength={12000}
     placeholder={t("粘贴读图原文，不用整理格式。","Paste the reading as returned.")}
     onChange={e=>{check(false);onText(e.target.value,second)}}/></label>
    {first.trim()&&err&&<p className="rr-alert" role="status">{err}</p>}
   </section>
   <section className="rr-step">
    <h3>{t("02　核对题材，让 Gemini 自己构图","02　Check the subject and ask for layouts")}</h3>
    {!ready?<p className="rr-meta">{t("粘贴第一段回复后再准备第二段。若题材被误读，可以只更正对象。","Paste the reading first. You may correct a mistaken subject without proposing a layout.")}</p>:<>
    <label>{t("题材更正（可空，将写入第二段）","Subject correction (optional, included in step 2)")}<input className="rr-correction" type="text" value={correction} disabled={disabled||!!second} maxLength={120}
      placeholder={t("只写对象，或留空以保留模型的独立理解","Name only the subject, or leave blank for an independent interpretation")}
      onChange={e=>{check(false);onFix(e.target.value.replace(/[\u0000-\u001f\u007f]/g," "))}}/></label>
    <p className="rr-meta">{t("在刚才的对话里粘贴下文，不用重新附图。第二段不会自动带入你的原作笔记。","Continue the same chat without attaching images again. Private journal entries stay here.")}</p>
    <p className="rr-brief">{step2}</p>
    <div className="rr-tools"><button type="button" disabled={disabled} onClick={()=>copy(step2)}>{t("复制第二段","Copy step 2")}</button>
    <small>{t("请留在原对话","Stay in the same chat")}</small></div>
    <label>{t("第二次回复 · 四条构图提案","Step 2 reply · four proposals")}<textarea value={second} rows={6} maxLength={26000} disabled={disabled}
      placeholder={t("粘贴含 V1、V2、H1、H2 的完整回复。","Paste the complete V1, V2, H1 and H2 response.")}
      onChange={e=>{check(false);onText(first,e.target.value)}}/></label>
    {second&&<p className="rr-meta">{t("如要更改读图或更正内容，请先导出记录，再清空第二段回复。","Export the record and clear the second reply before changing the observation or correction.")}</p>}
    <label className="rr-check"><input type="checkbox" disabled={disabled||!second.trim()} checked={matched} onChange={e=>check(e.target.checked)}/>
      {t("两次回复来自同一组图片和同一对话。","Both replies refer to these images in the same conversation.")}</label>
    <p className="rr-meta">{t("网页回复没有可自动核验的作品编号。导入后工作台会在本机绑定两张图的文件指纹和本轮记录。","The replies carry no verifiable ID. On import this session is linked locally to both file hashes.")}</p>
    <button type="button" disabled={!matched||!second.trim()||disabled} onClick={onRead}>{t("拆成四条可编辑提案","Review four proposals")}</button>
    </>}
   </section>
 </div>;
}
