"use client";
import type {ReadingReply} from "../lib/reading-brief";
import {repeatStats,type Review} from "../lib/reading-session";

export function Repeat({base,next,zh,review,change}:{base:ReadingReply;next:ReadingReply;zh:boolean;review:Review;change:(r:Review)=>void}){
 const t=(cn:string,en:string)=>zh?cn:en;
 const report=repeatStats(base,next);
 return <details className="rr-repeat">
  <summary>{t("与首轮并排复核","Compare with the first independent reading")}</summary>
  <p className="rr-meta">{t("两轮使用同一对文件和研究指令，只有本地轮次编号不同。请另行确认是否开了新对话、使用了同一个模型。","The source files and brief match apart from the request ID. Verify that separate sessions and the same model were used.")}</p>
  <p className="rr-meta">{t("完全相同的英文提示词有 ","Identical English prompts detected in both sets · ")}{report.samePrompts}/4{!base.format&&<>　{t("两轮分别引用的观察数为 ","Distinct observations used per set · ")}{report.used.join(" / ")}</>}</p>
  <div className="rr-pair">{[base,next].map((r,index)=>
   <article key={r.ticket}>
    <strong>{index?t("本轮","Repeat"):t("首轮","First")}</strong>
    {r.relations.map((item,i)=><p key={i}>{i+1}　{item.where}<br/>{item.seen}<br/>{item.comparison}</p>)}
    {(["vertical","horizontal"] as const).map(kind=><div key={kind}><b>{kind==="vertical"?t("纵向","Vertical"):t("横向","Horizontal")}</b>
      {r.proposals.map((p,i)=>p.direction===kind?<p key={i}>{p.title} · {t("观察","Evidence")} {p.evidence}<br/>{p.preserve}<br/>{p.change}</p>:null)}
    </div>)}
   </article>)}</div>
  <p>{t("同一句话不一定指向同一处关系。先核对观察在原作里是否看得见，再比较两条纵向的空间变化和两条横向的不同载体。","Check visible evidence first, then compare spatial changes and how each relationship transfers. Repeated wording alone cannot establish consistency.")}</p>
  <label>{t("复核笔记（本机留存）","Comparison notes (local only)")}
    <textarea rows={3} maxLength={1000} value={review.check||""} onChange={e=>change({...review,check:e.target.value})}/></label>
 </details>;
}
