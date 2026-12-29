// Find a translation for an existing group of lines. Test the visible
// surface beneath each line in painting order, so a hidden field cannot
// satisfy a request to cross two visible planes.
import {cleanStyles} from './path-editor.mjs?v=research3';

function region(points,id){
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 return {points,id,l:Math.min(...xs),r:Math.max(...xs),t:Math.min(...ys),b:Math.max(...ys)};
}
function covers(q,x,y){
 if(x<q.l||x>q.r||y<q.t||y>q.b)return false;
 const p=q.points;let inside=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
   const [a,b]=p[i],[u,v]=p[j];
   if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)inside=!inside;
 }
 return inside;
}
function probeLine(path,w,h){
 const lengths=[0];
 for(let j=1;j<path.length;j++){
   const [x,y]=path[j-1],[u,v]=path[j];
   lengths.push(lengths[j-1]+Math.hypot(w*(u-x),h*(v-y)));
 }
 if(lengths.at(-1)<Math.min(w,h)*.045)return;
 let j=1;
 return Array.from({length:25},(_,i)=>{
   const target=lengths.at(-1)*(i+.5)/25;
   while(j<path.length-1&&lengths[j]<target)j++;
   const a=(target-lengths[j-1])/(lengths[j]-lengths[j-1]||1);
   return path[j].map((v,k)=>path[j-1][k]*(1-a)+v*a);
 });
}
const recordIds=(s,re)=>[...(s.replace(/,\s*and\s+(?=#?\d)/gi,', ').match(re)?.[1]||'').matchAll(/\d+/g)].map(m=>Number(m[0]));
export const crossingRequest=s=>/(?:穿过|跨过|横跨|穿越|跨越|贯穿|\b(?:across|cross|span|through|intersect)\b)/i.test(s)&&
 /(?:色面|平面|色块|面层|区域|\b(?:planes?|fields?|shapes?|areas?|patches?|blocks?)\b)/i.test(s)&&
 /(?:挪|移动|移到|平移|调整位置|\b(?:shift|move|translate|slide|reposition)\b)/i.test(s);

const nearest=s=>/(?:两|二|2)(?:[片块个层处组张种段])?(?:相邻|邻近|临近|靠近|附近|不同)?(?:的)?(?:色面|色块|平面|区域)|\b(?:two|both|2) (?:adjacent |nearby |neighbou?ring |nearest |visible |different |overlapping )?(?:colou?r )?(?:planes|fields|shapes|areas|patches|blocks)\b/i.test(s);
export const twoFields=s=>crossingRequest(s)&&(nearest(s)||/(?:\b(?:planes|fields|areas|patches|blocks|shapes)|色面|色块|平面|区域)\s*#?\s*\d{1,2}\s*(?:and|与|和|、|,|，|&)\s*#?\d/i.test(s));

export function moveAcross({plan,note,drawing,width,height},pair){
 if(!plan?.paths?.length||plan.paths.length>64||!crossingRequest(note)||!Number.isFinite(width+height)||Math.min(width,height)<16)return;
 // A precise request, protected path, or simultaneous operation must
 // never be converted into a different displacement.
 if(/[%％]|\bpixels?\b|像素|\b(?:do not|don['’]t|never|without|avoid|not)\s+(?:shift|move|cross|slide|reposition|change|alter|touch|edit)|不(?:要|许|准|用|可|能)(?:移动|平移|改|跨|碰)|别动|不要把|别把|保留.{0,10}(?:线条|路径).{0,5}位置/i.test(note))return;
 const targets=pair||recordIds(note,/(?:\b(?:planes|fields|areas|patches|blocks|shapes)|色面|色块|平面|区域)\s*#?\s*(\d{1,2}(?:\s*(?:and|与|和|、|,|，|&)\s*#?\d{1,2})+)/i);
 const named=recordIds(note,/(?:\b(?:paths?|strokes?|lines?)\s*#?|(?:路径|线段|排线)|第)\s*(\d{1,2}(?:\s*(?:and|与|和|、|,|，|&)\s*#?\d{1,2})*)/i);
 if(targets.length>0&&(targets.length!==2||new Set(targets).size!==2))return;
 const delta=drawing?.moves;
 const ids=named.length?named:delta?.length===1&&delta[0].op==='move'?delta[0].ids:[];
 const styles=cleanStyles(plan.styles,plan.paths),paths=plan.paths;
 if(!ids?.length||ids.length>12||new Set(ids).size!==ids.length||
    ids.some(i=>drawing?.fixed?.includes(i)||!styles[i-1]||styles[i-1].closed)||
    targets.some(i=>!styles[i-1]?.fill||i>=Math.min(...ids)))return;
 const fields=styles.flatMap((s,i)=>s.fill?[region(paths[i],i+1)]:[]).reverse();
 if(fields.reduce((n,q)=>n+q.points.length,0)>1250)return;
 if(!targets.length){
   // The artist may identify the hatching but not number the planes. Find
   // the visible field under those lines first. Consider only neighbors of
   // this field, and reject ambiguous or unsupported color-specific targets.
   if(!nearest(note)||/\b(?:red|orange|yellow|green|blue|purple|pink|dark|light|black|white)\b|[红橙黄绿青蓝紫黑白]色/i.test(note))return;
   const eligible=fields.filter(f=>f.id<Math.min(...ids));
   const lines=ids.map(id=>probeLine(paths[id-1],width,height));
   if(lines.some(line=>!line))return;
   const counts=new Map();
   for(const line of lines){
     const seen=new Map();
     for(const [x,y]of line){
       const n=fields.find(q=>covers(q,x,y))?.id;
       if(n)seen.set(n,(seen.get(n)||0)+1);
     }
     for(const [id,n]of seen)if(n>=3)counts.set(id,(counts.get(id)||0)+1);
   }
   const under=eligible.filter(f=>counts.get(f.id)===lines.length);
   if(under.length!==1)return;
   const a=under[0],box=region(ids.flatMap(i=>paths[i-1]));
   const x=(box.l+box.r)/2,y=(box.t+box.b)/2;
   const dist=b=>Math.hypot(Math.max(0,b.l-x,x-b.r)*width,Math.max(0,b.t-y,y-b.b)*height);
   const near=eligible.filter(b=>a!==b&&Math.max(a.l,b.l)<=Math.min(a.r,b.r)+.04&&Math.max(a.t,b.t)<=Math.min(a.b,b.b)+.04)
     .sort((b,c)=>dist(b)-dist(c)).slice(0,4);
   let opt;
   for(const next of near){
     const v=moveAcross({plan,note,drawing,width,height},[a.id,next.id]);
     if(!v)continue;
     const d=Math.hypot(v.dx*width,v.dy*height)/100;
     if(d<.34*Math.min(width,height)&&(!opt||d<opt.distance))opt={...v,distance:d};
   }
   return opt;
 }
 const strokes=ids.map(id=>probeLine(paths[id-1],width,height));
 if(strokes.some(x=>!x))return;
 const rows=region(ids.flatMap(id=>paths[id-1]));
 const weight=Math.max(...ids.map(i=>styles[i-1].width))*.5;
 const valid=(dx,dy)=>rows.l+dx>=weight/width&&rows.r+dx<=1-weight/width&&rows.t+dy>=weight/height&&rows.b+dy<=1-weight/height;
 let probes=0;
 const coverage=(dx,dy)=>{
  if(!valid(dx,dy))return;
  let score=25;
  for(const samples of strokes){
   const counts=[0,0];
   for(const [x,y] of samples){
    if(++probes>92000)return;
    const id=fields.find(q=>covers(q,x+dx,y+dy))?.id;
    if(id===targets[0])counts[0]++;else if(id===targets[1])counts[1]++;
   }
   if(Math.min(...counts)<3)return;
   score=Math.min(score,...counts);
  }
  return score;
 };
 if(coverage(0,0))return;
 const [a,b]=targets.map(id=>fields.find(p=>p.id===id));
 const xmin=Math.max(a.l,b.l)-rows.r,xmax=Math.min(a.r,b.r)-rows.l;
 const ymin=Math.max(a.t,b.t)-rows.b,ymax=Math.min(a.b,b.b)-rows.t;
 let best;
 const scale=Math.min(width,height);
 function test(x,y){
  if(x>55||x< -55||y>55||y< -55)return;
  const distance=Math.hypot(width*x,height*y)/scale;
  if(best&&distance>best.cost+3)return;
  const rank=coverage(x/100,y/100);
  if(!rank)return;
  const cost=distance-.24*Math.min(rank,10);
  if(!best||cost<best.cost)best={x,y,cost};
 }
 for(let x=Math.max(-55,Math.ceil(xmin*100));x<=Math.min(55,xmax*100);x++)
 for(let y=Math.max(-55,Math.ceil(ymin*100));y<=Math.min(55,ymax*100);y++)test(x,y);
 if(!best||probes>92000)return;
 const {x,y}=best;
 for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++)test(+(x+.2*i).toFixed(1),+(y+.2*j).toFixed(1));
 // Validate the final pixel-space candidate after rounding. A translated
 // guide is usable only if the two fields remain visible for each stroke.
 probes=0;
 if(!coverage(best.x/100,best.y/100))return;
 return {ids,targets,dx:best.x,dy:best.y};
}
