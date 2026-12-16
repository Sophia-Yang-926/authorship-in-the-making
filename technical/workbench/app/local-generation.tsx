"use client";
/* eslint-disable @next/next/no-img-element -- Show unmodified PNGs from the local renderer. */
import {useEffect,useState,useRef,useMemo} from "react";
import type {Study} from "./reading-evidence";
import type {StudyRecord} from "../lib/reading-session";
import {profile,sizes,weights,RECIPE,strengths} from "../lib/render-profile.mjs";
import "./local-generation.css";
import type {ArtistReview} from "../lib/output-review";
import {OutputLabel} from "./output-review";

type Props={a:Study;b:Study;artistReview?:ArtistReview;sample:boolean;exact:string;id:string;originalPrompt:string;session:StudyRecord&{confirmed:boolean};disabled:boolean};
type Preview={previous?:{image:string;code:string;png:string};proof:string;hasArchive:boolean;tag?:string;brief?:string;raw?:string;guideImage?:string;
  trace:{proposal:string;currentPromptSha:string;origin:string;wasEdited:boolean;
    layout?:{origin:string;rawSha:string;guideSha:string;paths:number;interrupted:boolean;offset:number}};
  shown:{prompt:string;seed:number;negativePrompt:string;settings:{width:number;height:number;ipAdapterWeight:number;
    ipAdapterMode:string;steps:number;controlStrength:number;controlEnd:number;ipAdapterEnd:number;cfg:number}}};
type State={proof?:string;event:string;token:string;cached?:boolean;png?:string;job?:string;reason?:string};
type Structure="none"|"archive"|"paste";
// Only reconnect to a request that was explicitly started in this tab. Never queue a draw from preview.
const started=new Map<string,string>();
const captions={square:"方幅",portrait:"竖幅",landscape:"横幅"};
const source=(s:Study,known:boolean)=>known?Promise.resolve(s.id):new Promise<string>((resolve,reject)=>{
 if(s.file.size>24*1024*1024){reject(Error("本地出图每张文件上限为 24 MB，请换用较小版本。"));return;}
 const reader=new FileReader();
 reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error("请重新打开本地图片"));
 reader.readAsDataURL(s.file);
});
async function local<T>(url:string,body?:object):Promise<T>{
 const r=await fetch("/local/"+url,body?{method:"POST",headers:{"Content-Type":"application/json","X-Studio":"p3-35"},body:JSON.stringify(body)}:{cache:"no-store"});
 const d=await r.json() as T & {error?:string};if(!r.ok)throw Error(d.error||"请检查本地工作台");return d;
}
const message=(e:unknown)=>e instanceof Error?e.message:"本机请求失败";
const label:Record<string,string>={waiting:"等待本机核对",request:"已收到，正在检查缓存和队列",pending:"ComfyUI 正在绘制，切换页面不会重复提交"};
export default function LocalGeneration({a,b,artistReview,sample,exact,id,originalPrompt,session,disabled}:Props){
 const init=profile(originalPrompt,a.id,b.id);
 const [seed,setSeed]=useState(String(init.seed)),[canvas,setCanvas]=useState<keyof typeof sizes>(init.canvas);
 const [mode,setMode]=useState<string>(init.referenceMode),[weight,setWeight]=useState<number>(init.weight);
 const [steps,setSteps]=useState<number>(init.steps),[negative,setNegative]=useState<string>(init.negativePrompt);
 const [strength,setStrength]=useState<number>(RECIPE.controlStrength),[structure,setStructure]=useState<Structure>("none");
 const [draft,setDraft]=useState(""),[paste,setPaste]=useState(""),[proof,setProof]=useState<Preview|null>(null);
 const [issue,say]=useState(""),[progress,setProgress]=useState<State|null>(null),[pending,setPending]=useState(false);
 const [notice,setNotice]=useState("");
 const sending=useRef(false);
 // History is checked against the two source files. A private observation never enters a generation request.
 const clean=JSON.stringify({...session,rounds:session.rounds.map((r,i)=>({...r,review:{...r.review,check:undefined,
  note:r.review.scope==="private"||i===session.rounds.length-1?"":r.review.note}}))});
 const [previousText,rememberText]=useState(exact);
 if(previousText!==exact){
  rememberText(exact);setStructure("none");setPaste("");setDraft("");setProof(null);
 }
 const config=JSON.stringify({session:JSON.parse(clean),structure,reply:structure==="paste"?paste:"",
  options:{seed:seed.trim()===""?null:Number(seed),canvas,weight,referenceMode:mode,steps,negativePrompt:negative,
   ...(structure==="none"?{}:{controlStrength:strength})}});
 const inputs=useMemo(()=>Promise.all([source(a,sample),source(b,sample)]).then(([original,flat])=>({original,flat})).catch(e=>({error:message(e)})),[a,b,sample]);
 const [forConfig,match]=useState("");
 const [priorConfig,rememberConfig]=useState(config);
 if(priorConfig!==config){
  rememberConfig(config);setProgress(null);say("");setNotice("");match("");
 }
 useEffect(()=>{
  let active=true;
  async function check(){
   try{
    const data=await inputs;if("error" in data)throw Error(data.error);
    const p:Preview=await local("preview",{...JSON.parse(config),...data});
    if(!active)return;
    if(p.shown.prompt!==exact||p.trace.proposal!==id||p.shown.seed!==JSON.parse(config).options.seed)throw Error("回读内容与画面不同，请重新核对。");
    setProof(p);match(config);
    const token=started.get(p.proof);
    if(token)setProgress({token,event:"waiting",proof:p.proof});
   }catch(e){if(active)say(message(e))}
  }
  const timer=setTimeout(check,180);
  return ()=>{active=false;clearTimeout(timer)};
 },[config,exact,id,inputs]);
 const shown=forConfig===config?proof:null;
 const info=shown||(structure==="paste"&&proof?.shown.prompt===exact&&proof.shown.settings.width===sizes[canvas][0]&&proof.shown.settings.height===sizes[canvas][1]?proof:null);
 const ready=!!shown&&(!progress||progress.proof===shown.proof);
 const activeProof=shown?.proof;
 const polling=ready&&progress&&progress.event!=="succeeded"&&progress.event!=="error"?progress.token:"";
 useEffect(()=>{
  if(!polling)return;
  let active=true;let timer:ReturnType<typeof setTimeout>|undefined;
  const read=async()=>{
    try{
     const state:State=await local("ticket/"+polling);
     if(!active)return;
     if(activeProof&&state.event==="error"&&started.get(activeProof)===polling)started.delete(activeProof);
     setProgress({...state,proof:activeProof});
     if(state.event!=="succeeded"&&state.event!=="error")timer=setTimeout(read,3200);
    }catch(e){
      if(!active)return;
      if(activeProof&&started.get(activeProof)===polling)started.delete(activeProof);
      setProgress({event:"error",proof:activeProof,token:polling,reason:message(e)});
    }
  };
  void read();return ()=>{active=false;if(timer)clearTimeout(timer)};
 },[polling,activeProof]);
 async function draw(){
  if(!shown||disabled||pending||polling||sending.current)return;
  sending.current=true;setPending(true);say("");setProgress(null);
  try{
   const data=await inputs;if("error" in data)throw Error(data.error);
   const {token}=await local<{token:string}>("render",{...JSON.parse(config),...data,proof:shown.proof});
   started.set(shown.proof,token);
   setProgress({token,event:"waiting",proof:shown.proof});
  }catch(e){say(message(e))}finally{setPending(false);sending.current=false;}
 }
 function restore(){
  setCanvas(init.canvas);setSeed(String(init.seed));setMode(init.referenceMode);setWeight(init.weight);
  setSteps(init.steps);setNegative(init.negativePrompt);setStrength(RECIPE.controlStrength);
  setStructure("none");setPaste("");setDraft("");say("");
 }
 const setting=shown?.shown.settings,plan=shown?.trace.layout,locked=pending||!!polling||disabled;
 const uri=ready&&progress?.event==="succeeded"?"/local/ticket/"+progress.token+"/":"";
 const [continueAt,setContinueAt]=useState<{token:string;href:string}|null>(null);
 async function revise(){
  if(!progress||progress.event!=="succeeded"||!uri||sending.current)return;
  sending.current=true; setPending(true);say("");
  try{
   const data=await inputs;if("error" in data)throw Error(data.error);
   const r=await fetch("/rev/attach",{method:"POST",headers:{"Content-Type":"application/json","X-Studio":"p3-feedback"},
     body:JSON.stringify({original:data.original,token:progress.token})});
   const result=await r.json() as {parent?:string|number;error?:string};
   if(!r.ok||!result.parent)throw Error(result.error||"还未找到这份试稿");
   // This standalone study has no Next.js router. Keep the current draft open.
   const href="/revise?parent="+encodeURIComponent(result.parent);
   setContinueAt({token:progress.token,href});
  }catch(e){say(message(e))}finally{sending.current=false;setPending(false)}
 }
 return <section className="lg" aria-label="本机出图">
   <div className="lg-title"><h3>试画 {id}</h3><span>ComfyUI　/　SD 1.5</span></div>
   <p>平面稿 B 提供颜色和笔触参考。上面的英文决定画什么。另加位置引导，可以检验物体落在哪里。</p>
   <fieldset className="lg-form" disabled={locked}>
    <legend>这次怎么画</legend>
    <div className="lg-strip">
     <span>{sizes[canvas].join(" × ")} px</span><span>种子 {seed||"未填"}</span><span>{mode==="style transfer"?"风格迁移":"常规参考"} {weight.toFixed(2)}</span>
     <span>{steps} 步</span><span>结构 {structure!=="none"?strength.toFixed(2):"关闭"}</span>
    </div>
    <div className="rr-tools">
     <button type="button" aria-pressed={structure==="none"} onClick={()=>setStructure("none")}>仅用英文和平面稿</button>
     {(shown?.hasArchive||structure==="archive")&&<button type="button" aria-pressed={structure==="archive"}
       onClick={()=>setStructure("archive")}>加入 Gemini 原布局</button>}
    </div>
    {shown?.trace.wasEdited&&<p className="rr-question">你修改了原英文。为避免混用，已关闭原案的位置数据。</p>}
    {shown?.guideImage&&plan&&<div className="lg-plan">
       <a href={shown.guideImage} download={id+"-guide.png"}><img src={shown.guideImage} alt={id+" 结构引导，点击保存原文件"}/></a>
       <div><strong>{plan.origin==="gemini-web-archive"?"Gemini 网页原文":"手动粘贴，来源由使用者核对"} · {plan.paths} 条路径</strong>
       <p>这里只读形状与边缘。灰度不会替代平面稿的颜色。</p>
       {plan.interrupted&&<p>网页中途重发。保留全部原文，仅解析后面唯一完整、编号相同的一份。</p>}
       <label>结构强度<select value={strength} onChange={e=>setStrength(Number(e.target.value))}>{strengths.map(v=><option key={v} value={v}>{v.toFixed(2)}</option>)}</select></label>
       <details><summary>查看位置回复原文</summary><textarea readOnly aria-label="位置原文" rows={6} value={shown.raw}/></details>
       </div>
    </div>}
    {info?.brief&&<details className="lg-request"><summary>{info.hasArchive?"检查位置指令，或粘贴另一份回复":"请 Gemini 把这一案写成位置数据"}</summary>
      <p>如需新布局，在已登录的 Gemini 网页附 A 和 B，复制这段通用要求与原案。只要文字数据。工作台不会替你向外发送。</p>
      <textarea rows={6} readOnly aria-label="位置数据指令" value={info.brief}/>
      <div className="rr-tools"><button type="button" className="rr-alt" onClick={async()=>{try{await navigator.clipboard.writeText(info.brief||"");setNotice("已复制位置指令")}catch{setNotice("请选中上方指令复制")}}}>复制位置指令</button>
       <a href="https://gemini.google.com/app" target="_blank" rel="noreferrer">打开 Gemini</a><span role="status">{notice}</span></div>
      <label>粘贴该案的位置回复<textarea rows={4} value={draft} maxLength={64000} onChange={e=>setDraft(e.target.value)}/></label>
      <button type="button" disabled={!draft.trim()} onClick={()=>{setPaste(draft);setStructure("paste")}}>核对位置并预览</button>
    </details>}
    <details><summary>调整画幅、参考强度与种子</summary>
     <div className="lg-parameters">
      <label>画幅<select value={canvas} onChange={e=>{setCanvas(e.target.value as keyof typeof sizes);setStructure("none");setDraft("");setPaste("")}}>
       {Object.entries(sizes).map(([k,size])=><option key={k} value={k}>{captions[k as keyof typeof sizes]} · {size.join(" × ")}</option>)}</select></label>
      <label>种子<input type="number" min={0} max={2147483647} step={1} value={seed} onChange={e=>setSeed(e.target.value)}/></label>
      <label>参考方式<select value={mode} onChange={e=>setMode(e.target.value)}><option value="style transfer">风格迁移</option><option value="linear">常规参考</option></select></label>
      <label>参考强度<select value={weight} onChange={e=>setWeight(Number(e.target.value))}>{weights.map(v=><option key={v} value={v}>{v.toFixed(2)}</option>)}</select></label>
      <label>步数<select value={steps} onChange={e=>setSteps(Number(e.target.value))}><option>16</option><option>24</option></select></label>
     </div>
     <p>纵向、横向表示探索方向。画幅来自英文中的明确描述，未注明时用方幅。更换画幅会解除原有的位置引导。</p>
     <label>负面词<textarea rows={2} lang="en" value={negative} maxLength={4000} onChange={e=>setNegative(e.target.value)}/></label>
     <button type="button" className="rr-link" onClick={restore}>恢复这条提案的出图设置</button>
    </details>
   </fieldset>
   {shown&&setting&&<details><summary>核对实际送进模型的内容</summary>
    <p>{shown.trace.wasEdited?"修改稿":shown.trace.origin==="archive"?"已核对 Gemini 网页原案":"手动导入的原案"} · {id} · {shown.trace.currentPromptSha.slice(0,12)}</p>
    <p lang="en" className="rr-log">{shown.shown.prompt}</p>
    <p>反向提示 · {shown.shown.negativePrompt||"无"}</p>
    <p>CFG {setting.cfg} · Euler · IP-Adapter {setting.ipAdapterMode} {setting.ipAdapterWeight.toFixed(2)} · {plan?"ControlNet Canny "+setting.controlStrength.toFixed(2)+" 至 "+setting.controlEnd:"ControlNet 关闭"} · Personal LoRA 关闭</p>
   </details>}
   {shown?.previous&&!uri&&<details className="lg-old"><summary>查看相同条件的旧稿{plan?"（未加结构）":""} · {shown.previous.code}</summary>
     <p>这是上次实测保存的原文件。已核对英文、平面稿、种子和出图设置。打开不耗费出图时间。</p>
     <a href={shown.previous.image} download={shown.previous.code+".png"}><img src={shown.previous.image} alt={id+" 原试稿"}/></a>
     <OutputLabel review={artistReview} sha={shown.previous.png}/>
   </details>}
   {issue&&<p role="alert" className="rr-alert">{issue} <button type="button" className="rr-link" onClick={restore}>恢复设置</button></p>}
   <div className="rr-tools">
    <button type="button" className="lg-run" disabled={!shown||locked} onClick={()=>void draw()}>{locked?"处理中…":"在本机试画 "+id}</button>
    <small>{!shown&&!issue?"正在核对文件和条件…":"条件相同会读取原结果。试画不等于认可或发布。"}</small>
   </div>
   {ready&&progress&&<div role="status" className="lg-output">
    {uri?<><p>{progress.cached?"已核对并读取相同条件的本机试稿":"已完成本机试画"} · {id} · {progress.png?.slice(0,12)}</p>
    <div className={"lg-comparison"+(shown?.previous?" lg-two":"")}>
      {shown?.previous&&<figure><img src={shown.previous.image} alt={id+" 原试稿"}/><figcaption>上次试稿 · {shown.previous.code}</figcaption><OutputLabel review={artistReview} sha={shown.previous.png}/></figure>}
      <figure><img src={uri+"image.png"} alt={id+" 本机试稿"}/><figcaption>{plan?"加入位置引导 · "+setting?.controlStrength.toFixed(2):"本机复测"} · {id}</figcaption><OutputLabel review={artistReview} sha={progress.png}/></figure>
    </div>
    <div className="rr-tools"><a href={uri+"image.png"} download={id+"-output.png"}>保存原图</a>
      <a href={uri+"record.json"} download={id+"-record.json"}>下载运行记录</a>
      <a href={uri+"workflow.json"} download={id+"-workflow.json"}>下载 ComfyUI 工作流</a></div>
    <div className="rr-tools">{continueAt?.token===progress.token?<><a href={continueAt.href} target="_blank" rel="noreferrer">打开这张稿的修改页 ↗</a><a href={continueAt.href.replace("/revise?", "/preferences?")} target="_blank" rel="noreferrer">偏好观察 ↗</a></>:<button type="button" disabled={locked} onClick={()=>void revise()}>从这张继续修改</button>}
     <small>在本机留存对应原稿与平面稿。原页保持打开，不会自动发给 Gemini。</small></div></>:
    <p>{progress.reason||label[progress.event]||"正在等待本机结果"}</p>}
   </div>}
 </section>;
}
