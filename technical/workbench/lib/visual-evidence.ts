// Numeric spatial checks on decoded pixels only. No retrieval, image synthesis or alignment warp.
import type {VisualReading} from "./visual-reading";

const SIDE=20;
export type Layout = (number[]|null)[];
export type Alignment = {
  kind:"similar"|"check"|"unknown"; dx:number; dy:number;
  correlation:number|null; peak:number|null; aspectGap:number; common:number;
};
export const round=(n:number)=>Math.round(n*100)/100;
export const localMetrics=["meanL","chroma","dark","light","ridgePct","colorEdgePct"] as const;
export type Metric=typeof localMetrics[number];

// Average luma and two color differences in each coarse cell. Require visible support.
// This describes where values occur, not which objects or strokes they belong to.
export function layout(data:Uint8ClampedArray,width:number,height:number):Layout {
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||
     width*height>4_194_304||data.length!==4*width*height)throw Error("Invalid sample.");
  const rows=Array.from({length:SIDE*SIDE},()=>[0,0,0,0,0]);
  for(let y=0,p=0;y<height;y++){
    const row=Math.floor((y+.5)*SIDE/height)*SIDE;
    for(let x=0;x<width;x++,p+=4){
      const k=row+Math.floor((x+.5)*SIDE/width);
      const t=rows[k],w=data[p+3]/255;
      t[4]++;
      if(!w)continue;
      const r=data[p],g=data[p+1],b=data[p+2];
      t[0]+=w*(.2126*r+.7152*g+.0722*b);
      t[1]+=w*(r-g)*.5;
      t[2]+=w*(b-(r+g)*.5)*.5;
      t[3]+=w;
    }
  }
  return rows.map(([l,a,b,w,n])=>w&&w>=.5*n?[l/w,a/w,b/w]:null);
}

function overlap(a:Layout,b:Layout,dx:number,dy:number){
  const sumA=[0,0,0],sumB=[0,0,0]; let aa=0,bb=0,ab=0,n=0;
  for(let y=0;y<SIDE;y++)for(let x=0;x<SIDE;x++){
    if(x+dx<0||x+dx>=SIDE||y+dy<0||y+dy>=SIDE)continue;
    const u=a[y*SIDE+x],v=b[(y+dy)*SIDE+x+dx];
    if(!u||!v)continue;
    n++;
    for(let k=0;k<3;k++){
      sumA[k]+=u[k];sumB[k]+=v[k];
      aa+=u[k]**2;bb+=v[k]**2;ab+=u[k]*v[k];
    }
  }
  if(n<SIDE*SIDE*.6)return {r:null,n};
  for(let k=0;k<3;k++){aa-=sumA[k]**2/n;bb-=sumB[k]**2/n;ab-=sumA[k]*sumB[k]/n;}
  if(Math.min(aa,bb)<n*16)return {r:null,n}; // little spatial variation
  return {r:Math.min(1,Math.max(-1,ab/Math.sqrt(aa*bb))),n};
}

export function compareLayout(a:Layout,b:Layout,ratioA:number,ratioB:number):Alignment {
  if(a.length!==SIDE*SIDE||b.length!==a.length||!(ratioA>0&&ratioB>0&&isFinite(ratioA+ratioB)))throw Error("Invalid layout.");
  const base=overlap(a,b,0,0),aspectGap=round((Math.max(ratioA,ratioB)/Math.min(ratioA,ratioB)-1)*100);
  const common=round(base.n*100/(SIDE*SIDE));
  const unknown:Alignment={kind:"unknown",dx:0,dy:0,correlation:null,peak:null,aspectGap,common};
  if(base.r===null)return unknown;
  let best=base.r,dx=0,dy=0;
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const c=overlap(a,b,i,j);
    if(c.r!==null&&c.r>best){best=c.r;dx=i;dy=j;}
  }
  const shifted=best-base.r>=.09&&best>=.5;
  // Caution only, never proof of identity or a score for style. A creator can always override.
  return {kind:aspectGap>5||base.r<.55||shifted?"check":"similar",dx:shifted?dx*5:0,dy:shifted?dy*5:0,
    correlation:round(base.r),peak:round(best),aspectGap,common};
}

export function cutoffs(key:Metric){return key==="light"?[70,75,80]:key==="dark"?[30,35,40]:null;}
export function atCut(r:VisualReading["regions"][number],key:Metric,cut=1){
  if(cut===1||!cutoffs(key))return r[key];
  if(cut!==0&&cut!==2)throw Error("Invalid threshold index.");
  return r.toneLimits[(key==="light"?2:0)+cut/2];
}
type Finding={cell:number,first:number,second:number,delta:number};
export function localChanges(a:VisualReading,b:VisualReading,key:Metric,cut=1){
  const cells:Finding[]=[];
  for(let i=1;i<10;i++){
    const x=a.regions[i],y=b.regions[i],first=atCut(x,key,cut),second=atCut(y,key,cut);
    if(first===null||second===null||Math.min(x.coverage,y.coverage)<50)continue;
    cells.push({cell:i,first,second,delta:round(second-first)});
  }
  cells.sort((x,y)=>Math.abs(y.delta)-Math.abs(x.delta)||x.cell-y.cell);
  const main=cells[0];
  const contrast=main&&(cells.find(c=>c.delta*main.delta<0 && Math.abs(c.delta)>=.5) || (cells.length>1?cells[cells.length-1]:undefined));
  return {main,contrast,cells};
}

export function locations(a:VisualReading,key:Metric,cut=1){
  const cells=a.regions.map((r,cell)=>({cell,v:atCut(r,key,cut),coverage:r.coverage}))
    .filter(c=>c.cell>0&&c.coverage>=50&&c.v!==null)
    .sort((x,y)=>y.v!-x.v!||x.cell-y.cell);
  if(cells.length<2||cells[0].v===cells[cells.length-1].v)return null;
  return {hi:cells[0],lo:cells[cells.length-1]};
}

export function sensitivity(a:VisualReading,b:VisualReading,key:Metric){
  const limits=cutoffs(key);
  const peaks=(limits||[0]).map((value,i)=>{
    const {main,cells}=localChanges(a,b,key,limits?i:1);
    // Do not crown the first region in a tie or a picture with no measurable change.
    const clear=!!main&&main.delta!==0&&(!cells[1]||Math.abs(cells[1].delta)!==Math.abs(main.delta));
    return {value,cell:clear?main.cell:null,delta:clear?main.delta:null};
  });
  return {peaks,robust:peaks.every(s=>s.cell!==null)&&new Set(peaks.map(s=>s.cell+"/"+Math.sign(s.delta!))).size===1};
}
export function uncertaintyText(a:VisualReading,b:VisualReading){
 return ["Threshold sensitivity of B minus A, approximate, no judgment of importance. Vary light and dark cutoffs. Verify visually before trusting any peak.",
 ...(["light","dark"] as Metric[]).map(key=>{
   const test=sensitivity(a,b,key);
   return key+" largest area changes by L* cutoff: "+test.peaks.map(p=>p.value+" "+(p.cell?a.regions[p.cell].region+" "+p.delta+"pp":"no unique peak")).join(", ")+(test.robust?".":" (depends on cutoff or ambiguous).");
 })].join("\n");
}
