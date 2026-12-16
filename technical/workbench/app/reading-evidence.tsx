"use client";
/* eslint-disable @next/next/no-img-element -- Read the original blob; never upload an inspection crop. */
import {useState, type ReactNode} from "react";
import {readPixels, readingSummary, detailSummary, type VisualReading} from "../lib/visual-reading";
import {atCut,cutoffs,sensitivity,layout, locations, localChanges, localMetrics, round, type Alignment, type Layout, type Metric} from "../lib/visual-evidence";

export type Study={id:string; rasterId:string; url:string; file:Blob; data:VisualReading; coarse:VisualReading|null; shape:Layout; width:number; height:number};
export const cellNames=["全画","左上","上中","右上","左中","中央","右中","左下","下中","右下"];
export const cellEnglish=["Whole","Top left","Top center","Top right","Middle left","Center","Middle right","Bottom left","Bottom center","Bottom right"];
const labels:Record<Metric,string[]>={
  light:["亮部","Lights"],dark:["暗部","Darks"],chroma:["彩度 C*","Chroma C*"],meanL:["明度 L*","Lightness L*"],
  ridgePct:["细暗部","Narrow darks"],colorEdgePct:["近等明度色界","Color edges"]
};
const order:Metric[]=["light","dark","ridgePct","colorEdgePct","meanL","chroma"];
const unit=(key:Metric)=>["chroma","meanL"].includes(key)?"":"%";
const value=(n:number|null,key:Metric)=>n===null?"—":n.toFixed(2)+unit(key);
const signed=(n:number)=>n>0?"+"+n.toFixed(2):n.toFixed(2);
export const summary=(s:Study)=>readingSummary(s.data)+"\n"+detailSummary(s.data);
export const digest=async(bytes:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");
export async function measure(file:Blob):Promise<Study>{
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)||!file.size||file.size>32*1024*1024)throw Error("JPG / PNG / WebP · ≤32 MB");
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    const width=img.naturalWidth,height=img.naturalHeight;
    if(!width||!height||width*height>60_000_000)throw Error("Image size / 请选择 6000 万像素以内的图");
    const k=Math.min(1,1024/Math.max(width,height));
    const c=document.createElement("canvas");c.width=Math.max(1,Math.round(k*width));c.height=Math.max(1,Math.round(k*height));
    const ctx=c.getContext("2d",{willReadFrequently:true});
    if(!ctx||!crypto.subtle)throw Error("Open locally or via HTTPS / 请在本机或 HTTPS 打开");
    ctx.drawImage(img,0,0,c.width,c.height);
    const pixels=ctx.getImageData(0,0,c.width,c.height).data;
    const data=readPixels(pixels,c.width,c.height);
    if(data.regions[0].edge==="Empty")throw Error("No visible pixels / 没有可见内容");
    const [id,rasterId]=await Promise.all([file.arrayBuffer().then(digest),digest(pixels.buffer as ArrayBuffer)]);
    const shape=layout(pixels,c.width,c.height);
    let coarse:VisualReading|null=null;
    if(Math.max(c.width,c.height)>512){
      const ratio=512/Math.max(width,height);
      c.width=Math.max(1,Math.round(width*ratio));c.height=Math.max(1,Math.round(height*ratio));
      ctx.drawImage(img,0,0,c.width,c.height);
      coarse=readPixels(ctx.getImageData(0,0,c.width,c.height).data,c.width,c.height);
    }
    return {id,rasterId,url,file,data,coarse,shape,width,height};
  }catch(e){URL.revokeObjectURL(url);throw e;}
}

type Props={
  zh:boolean; studies:(Study|null)[]; cells:number[]; setCells:(c:number[])=>void;
  alignment:Alignment|null; controls:ReactNode[];
};
export function Evidence({zh,studies,cells,setCells,alignment,controls}:Props){
  const [a,b]=studies, t=(cn:string,en:string)=>zh?cn:en, names=zh?cellNames:cellEnglish;
  const [metric,setMetric]=useState<Metric>("light");
  const [cut,setCut]=useState(1);
  const [linked,setLinked]=useState(alignment?.kind==="similar");
  const [zoom,setZoom]=useState(false);
  const pair=!!(a&&b&&alignment);
  const label=(m:Metric)=>labels[m][zh?0:1];
  const bands=cutoffs(metric);
  const tile=a&&b&&alignment?localChanges(a.data,b.data,metric,cut):null;
  const spots=a&&locations(a.data,metric,cut);
  const limits=tile&&bands?sensitivity(a!.data,b!.data,metric):null;
  const coarse=tile&&a?.coarse&&b?.coarse?localChanges(a.coarse,b.coarse,metric,cut).main:null;
  const varies=coarse&&tile?.main&&(coarse.cell!==tile.main.cell||Math.sign(coarse.delta)!==Math.sign(tile.main.delta));
  const tied=tile?.main&&tile.cells[1]&&Math.abs(tile.main.delta)===Math.abs(tile.cells[1].delta);
  function inspect(i:number,cell:number){
    if(pair&&linked&&studies[1-i]?.data.regions[cell]?.edge!=="Empty")setCells([cell,cell]);
    else setCells(i===0?[cell,cells[1]]:[cells[0],cell]);
    if(!cell)setZoom(false);
  }
  function pickTile(id:number){
    if(pair)setLinked(true);
    setCells([id,pair?id:0]);setZoom(true);
  }
  function detail(h:number,which:Study){
    const x=(h-1)%3,y=Math.floor((h-1)/3);
    return <div className="rr-detail" style={{aspectRatio:which.width+"/"+which.height,maxWidth:Math.max(1,Math.round(480*which.width/which.height))+"px",marginInline:"auto"}}>
      <img alt={t("原图细节","Detail")+" · "+names[h]} src={which.url}
        style={{left:(-100*x)+"%",top:(-100*y)+"%"}}/>
    </div>;
  }
  const guide=metric==="ridgePct"?t("看暗痕的两侧。是单独的笔画、交叠的缝，还是材质本身？","Inspect both flanks. Is it a single mark, an overlap, or texture?"):
    metric==="colorEdgePct"?t("明暗几乎没变时，形的边缘由哪两种颜色构成？","Which colors define a boundary with little change in lightness?"):
    metric==="light"?t("亮的地方是留白、覆盖的浅色，还是取景差异？","Is the light area a gap, a pale layer or a change in framing?"):
    metric==="dark"?t("暗部来自整片深色，还是几组细线或色块的交叠？","Does a dark area come from a large mass, marks, or overlapping forms?"):
    metric==="chroma"?t("哪一小块颜色改变了附近颜色的强弱关系？","Which accent changes the intensity of nearby colors?"):
    t("亮暗差的位置和面积怎样改变了主次关系？","How do the location and extent of light and dark affect emphasis?");
  return <>
    <div className="rr-pair">{studies.map((s,i)=>{
      const cell=cells[i],r=s?.data.regions[cell],id=i?"B":"A",title=i?t("平面稿","Flat study"):t("原作","Original");
      return <article key={i} className="rr-art">
        <div className="rr-artbar"><strong>{id}　{title}</strong>{controls[i]}</div>
        {s&&r?<><div className="rr-preview"><div>
          <img src={s.url} alt={id+" · "+title}/>
          <div className="rr-grid">{s.data.regions.slice(1).map((v,j)=>
            <button type="button" key={j} aria-label={id+" · "+names[j+1]} title={names[j+1]}
              disabled={v.edge==="Empty"} aria-pressed={cell===j+1}
              onClick={()=>inspect(i,cell===j+1?0:j+1)}/>
          )}</div>
        </div></div>
          <div className="rr-measure"><b><i style={{background:r.swatch}}/>{names[cell]}</b>
            <span>{label(metric)}　<strong>{value(atCut(r,metric,cut),metric)}</strong></span></div>
          <div className="rr-statline">{["meanL","chroma","dark","light"].filter(k=>k!==metric).map(k=>
            <span key={k}>{label(k as Metric)} {value(r[k as Metric],k as Metric)}</span>)}</div>
          <details className="rr-fine"><summary>{t("色样与边缘","Color and edge readings")}</summary>
            <div className="rr-statline"><span>{r.swatch} · {r.swatchPct}%</span>
            <span>{t("强反差","Strong contrast")} {r.contrastPct??"—"}{r.contrastPct!==null?"%":""}</span>
            <span>{t("边缘","Edges")} {r.edgePct??"—"}{r.edgePct!==null?"%":""}</span>
            <span>{t("主轴","Axis")} {zh&&r.edge==="Mixed"?"混合":zh&&r.edge==="Unclear"?"不明确":r.edge}</span></div>
            <p>{label("ridgePct")} {value(r.ridgePct,"ridgePct")}　{label("colorEdgePct")} {value(r.colorEdgePct,"colorEdgePct")}</p>
            {s.data.accents.length>0&&<div className="rr-accents"><span>{t("小面积色相集中在","Small hue groups peak at")}</span>
              {s.data.accents.map((c,j)=>{const n=s.data.regions.findIndex(q=>q.region===c.location);
                return <button type="button" key={j} onClick={()=>inspect(i,n)}><i style={{background:c.color}}/>{names[n]} · {c.area}%</button>})}
            </div>}
            <small>{s.width} × {s.height}　·　SHA-256 {s.id.slice(0,12)}…</small>
          </details>
        </>:<p className="rr-empty">{i?t("可选。放入这张原作的转译稿，再检查哪些关系发生了变化。","Optional. Add a flat study of the same work to compare relationships."):t("选一张自己的图，先看看全画和局部。","Choose an original to inspect the whole work and its details.")}</p>}
      </article>;
    })}</div>
    {a&&<section className="rr-inspector">
      <div className="rr-controls" aria-label={t("比较维度","Metric")}>{order.map(k=>
        <button key={k} type="button" aria-pressed={metric===k} onClick={()=>{setMetric(k);setCut(1)}}>{label(k)}</button>)}</div>
      {bands&&<div className="rr-controls rr-limits">
        <span>{t("试换分界","Try a cutoff")}</span>{bands.map((lim,i)=>
          <button key={lim} type="button" aria-pressed={cut===i} onClick={()=>setCut(i)}>
            L* {metric==="dark"?"＜":"＞"} {lim}</button>)}
      </div>}
      {pair&&alignment&&<>
        {alignment.kind!=="similar"&&<p role="alert" className="rr-alert">{alignment.kind==="unknown"?
          t("有效区域或明暗变化太少，无法判断位置是否对应。","Not enough variation or coverage to compare placement."):
          t("两张图的取景或色块分布可能不同。请先核对文件，必要时分别点选 A 和 B 的对应位置。","The framing or placement may differ. Check your files, then select matching areas separately.")}</p>}
        <div className="rr-comparebar"><label className="rr-check"><input type="checkbox" checked={linked}
          onChange={e=>{setLinked(e.target.checked);if(e.target.checked){setCells([0,0]);setZoom(false)}}}/>
          {t("联动相同位置","Link matching positions")}</label>
          <button type="button" className="rr-link" onClick={()=>{setCells([0,0]);setZoom(false)}}>{t("查看全画","Whole view")}</button></div>
      </>}
      {a&&b&&pair?<div className="rr-reading">
        <div><strong>{t("B 相对 A 的变化","Change from A to B")}</strong>
          <p>{localMetrics.map(k=>{
            const idx=k===metric?cut:1,va=atCut(a.data.regions[cells[0]],k,idx),vb=atCut(b.data.regions[cells[1]],k,idx);if(va===null||vb===null)return null;
            return <span key={k} className={metric===k?"rr-focus":""}>{label(k)} {signed(round(vb-va))}{unit(k)?t(" 个百分点"," pp"):""}</span>
          })}</p>
        </div>
        {linked&&tile?.main&&Math.abs(tile.main.delta)>0&&<div className="rr-probe">
          <div><span>{tied?t("并列最大变化之一","Joint largest change"):t("本次读数变化最大的区域","Largest change in this reading")}</span>
          <button type="button" onClick={()=>pickTile(tile.main.cell)}>
            {names[tile.main.cell]}　{value(tile.main.first,metric)} → {value(tile.main.second,metric)}</button></div>
          {tile.contrast&&<div><span>{tile.main.delta*tile.contrast.delta<0&&Math.abs(tile.contrast.delta)>=.5?t("相反方向的变化","Opposite shift"):t("另一处对照","Another region")}</span>
          <button type="button" onClick={()=>tile.contrast&&pickTile(tile.contrast.cell)}>
            {names[tile.contrast.cell]}　{value(tile.contrast.first,metric)} → {value(tile.contrast.second,metric)}</button></div>}
        </div>}
        {linked&&limits&&<div className="rr-depend">
          <p><strong>{limits.robust?t("三档分界下，变化最大的位置和方向一致。","The same location and direction recur across all three cutoffs."):
            t("换分界，结论可能改变。请回到画面核对。","Changing the cutoff may change the conclusion. Check the work.")}</strong></p>
          <div>{limits.peaks.map((p,i)=>p.cell?<button type="button" key={i} className="rr-link" onClick={()=>{setCut(i);pickTile(p.cell!)}}>
            {p.value} · {names[p.cell]} {signed(p.delta!)}{t(" 个百分点"," pp")}</button>:<span key={i}>{p.value} · {t("无唯一变化区","No unique peak")}</span>)}</div>
        </div>}
        {linked&&varies&&<p className="rr-scale">{t("按长边 512 像素复查时，变化最大的位置或方向不同。另一档为","At 512 pixels the location or direction differs. Other reading")}　{names[coarse.cell]} {signed(coarse.delta)}{unit(metric)?t(" 个百分点"," pp"):""}</p>}
      </div>:spots&&<div className="rr-probe">{[spots.hi,spots.lo].map((s,i)=>
        <div key={i}><span>{i?t("较低","Lower"):t("较高","Higher")}</span>
          <button type="button" onClick={()=>pickTile(s.cell)}>{names[s.cell]}　{value(s.v,metric)}</button></div>)}</div>}
      <p className="rr-question">{guide}</p>
      {cells.some(Boolean)&&<button type="button" className="rr-link" onClick={()=>setZoom(!zoom)}>{zoom?t("收起细节","Hide details"):t("放大选区","Inspect details")}</button>}
      {zoom&&cells.some(Boolean)&&<div className="rr-pair rr-close">{studies.map((s,i)=>s&&cells[i]>0?<figure key={i}>
        {detail(cells[i],s)}<figcaption>{i?"B":"A"}　{names[cells[i]]} · {label(metric)} {value(atCut(s.data.regions[cells[i]],metric,cut),metric)}</figcaption>
      </figure>:<div key={i}/>)}</div>}
    </section>}
    {a&&<details><summary>{t("读数的依据与局限","What the readings mean")}</summary>
      <p>{t("最长边按最多 1024 像素取样，按可见度加权。暗部默认 L*＜35，亮部默认 L*＞75。试换分界仅改变当前对照。研究指令会注明三档的结果。彩度 C* 是 Lab 色彩空间中到中性轴的距离。强反差表示相邻明度差至少 30。色样来自最大色组，小面积色相按 30° 分组。","Samples use up to 1,024 pixels on the long edge, alpha-weighted D65 Lab. Defaults are L* < 35 and L* > 75. Changing the cutoff only changes this view. All three tests are included in the brief. Chroma is distance from neutral. Strong contrast means adjacent lightness difference ≥ 30. Swatches use the largest RGB bin. Minor hues are grouped by 30°.")}</p>
      <p>{t("细暗部标出左右或上下两侧都亮至少 12 个 L* 的像素，取样间距约为长边的 1/320。近等明度色界指色度梯度至少 12、明度梯度小于 6 的位置。笔触、点、反光和材质都会影响读数。请回到原图确认线组、叠色与留白。","Narrow darks are pixels flanked on either axis by values ≥ 12 L* lighter at about 1/320 of the long edge. Color edges have ab gradient ≥ 12 and L* gradient < 6. Dots, glare and texture can all register. Inspect the artwork to identify strokes, layers or gaps.")}</p>
      <p>{t("比较按相对位置分为九区。20 × 20 的明暗与颜色分布只用于提醒可能的错配。画幅、位移或拍摄变化都可能影响比较，数值不能推断作者意图。","Nine equal regions describe relative position. Coarse 20 × 20 value and color maps flag possible mismatches. Framing and lighting can alter results. Measurements cannot establish intent.")}</p>
    </details>}
  </>;
}
