"use client";
import {digest} from "./reading-evidence";
const origins={unrecorded:"Origin not yet recorded",artist:"My own drawing",approved:"Approved existing composition",extracted:"Non-generative extraction with a recorded source"};
export type GuideInfo={kind:keyof typeof origins;originalSha256:string;note:string};
export async function guideInfo(file:File):Promise<GuideInfo>{
 return {kind:"unrecorded",originalSha256:await digest(await file.arrayBuffer()),note:""};
}
export function GuideSource({value,change,disabled}:{value:GuideInfo;change:(v:GuideInfo)=>void;disabled:boolean}){
 return <div className="p3-note-check">
   <label>Who supplied the layout?
     <select disabled={disabled} value={value.kind} onChange={e=>change({...value,kind:e.target.value as GuideInfo["kind"]})}>
       {Object.entries(origins).map(([key,label])=><option key={key} value={key}>{label}</option>)}
     </select>
   </label>
   <label>Source, permission or extraction method (optional)
     <textarea disabled={disabled} maxLength={500} rows={2} value={value.note} onChange={e=>change({...value,note:e.target.value})}/>
   </label>
   <p className="small-note">Original guide file · {value.originalSha256.slice(0,12)}. Source notes stay in the record and do not change the prompt.</p>
 </div>;
}
export function GuideRecord({info,active}:{info?:GuideInfo;active:boolean}){
 return <div className="lineage-note"><p>{active?"Layout guide · "+(origins[info?.kind??"unrecorded"]||origins.unrecorded):
  "Text and reference only. No composition guide was active."}</p>
  {active&&info&&<p className="small-note">{info.originalSha256.slice(0,12)} · Before fitting to the canvas. Artist-provided attribution. {info.note}</p>}
 </div>;
}
