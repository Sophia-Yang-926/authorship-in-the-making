"use client";
import {type Reflection} from "../lib/reading-journal";
import {cellNames,cellEnglish} from "./reading-evidence";

type Props={value:Reflection;zh:boolean;after:boolean;cell:number;change:(v:Reflection)=>void;look:(cell:number)=>void};
export function Journal({zh,value,after,cell,change,look}:Props){
  const t=(a:string,b:string)=>zh?a:b, names=zh?cellNames:cellEnglish;
  function patch(next:Partial<Reflection>){
    change({...value,...next,beforeReply:value.beforeReply&&(!after||"later" in next)});
  }
  return <details className="rr-journal">
    <summary>{t("先记下自己的发现（可跳过）","My observations (optional)")}</summary>
    <p className="rr-meta">{t("只随本机记录导出。不会进入 Gemini 指令，也不会进入生成草稿。","Saved only in your local export. Never sent to Gemini or applied to a draft.")}</p>
    {(["first","second"] as const).map((k,i)=>{
      const site=i?"secondSite":"firstSite",current=value[site];
      return <div key={k}>
        <label>{i?t("哪里也这样？哪里不一样？","Where else does it happen or break down?"):t("在看到建议前，你最想保留哪种关系？","Before suggestions, which relationship matters to you?")}
          <textarea maxLength={700} rows={2} value={value[k]} onChange={e=>patch({[k]:e.target.value})}/></label>
        <div className="rr-controls">
          <button type="button" onClick={()=>patch({[site]:cell})}>{t("标在","Mark at")} A · {names[cell]}</button>
          <button className="rr-link" type="button" onClick={()=>look(current)}>{t("回看","Go to")} A · {names[current]}</button>
        </div>
      </div>;
    })}
    {!!value.firstSite&&value.firstSite===value.secondSite&&<p className="rr-meta">{t("两处标在同一区。可以再看看更远的位置。","Both marks are in the same region. You may want to check further away.")}</p>}
    {!value.beforeReply&&<p className="rr-meta">{t("早期观察在看过提案后有修改。","Early observations were edited after viewing a proposal.")}</p>}
    <label>{t("比较后，什么让你改变或坚持了原先的判断？","After comparing, what changed or confirmed your judgment?")}
      <textarea maxLength={700} rows={2} value={value.later} onChange={e=>patch({later:e.target.value})}/></label>
  </details>;
}
