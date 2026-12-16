"use client";
import {appendObservation,resultDirection,reviewForOutput,type ArtistReview} from "../lib/output-review";
import type {Review} from "../lib/reading-session";
import "./output-review.css";

export function OutputLabel({review,sha}:{review?:ArtistReview;sha?:string}){
 const r=reviewForOutput(review,sha);
 if(!r)return null;
 return <div className="or-label"><strong>第 {r.number} 张 · {resultDirection(r.direction)} · {r.label}</strong>
  <p>{r.observation}</p></div>;
}

export function ArtistNotes({review,current,change,locked}:{review:ArtistReview;current?:Review;change?:(next:Review)=>void;locked:boolean}){
 const file="作者复核-"+review.work+"-"+review.date+".json";
 return <details className="or-notes">
  <summary>作者对《{review.title}》{review.reviews.length} 张成图的判断</summary>
  <p>提案编号记录 Gemini 起初想怎么画。方向和取舍记录作者看完成图后的判断。每条意见只对应这一个文件。</p>
  <div className="or-group">{review.reviews.map(r=>{
   const next=current&&appendObservation(current,r);
   const has=current?.note.includes(r.point);
   return <div key={r.sha256} className="or-item">
    <span>第 {r.number} 张　{r.proposal} {r.control?"加布局":"原试稿"}</span>
    <strong>{resultDirection(r.direction)} · {r.label}</strong>
    <p>{r.observation}</p>
    {current&&change&&next&&<>
     <p className="or-carry">可沿用的观察　{r.point}</p>
     <button type="button" className="rr-link" disabled={locked||next===current} onClick={()=>change(next)}>
      {has?"已在判断栏":current.scope!=="private"?"先切回仅存档":next===current?"判断栏字数不足":"将第 "+r.number+" 条加入判断栏"}
     </button></>}
   </div>;
  })}</div>
  <p>{current?"加入后先仅存档，可以编辑或撤销。单独选择沿用范围并准备下一轮后，才会写入下一轮的构图问题。当前英文和布局保持原样。":"打开实测提案后，可以选择要沿用的观察。"}没有自动外发或公开采用。</p>
  <div className="rr-tools"><a href="/compare" target="_blank" rel="noreferrer">对照四张成图 ↗</a>
    <a download={file} href={"data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(review,null,2))}>下载作者复核记录</a></div>
 </details>;
}
