// Check contact on the editable drawing. Diffusion can move the visible paint,
// so an absence of contact here is only grounds for a preview.
import {lineD} from './geometry.mjs';
import {cleanStyles} from './path-editor.mjs?v=research3';

const thin=/(?:细|窄|\b(?:fine|thin|narrow)\b)/i;
const dark=/(?:黑|深色|\b(?:black|dark)\b)/i;
const line=/(?:线|笔触|\b(?:lines?|marks?|strokes?)\b)/i;
const across=/(?:穿过|穿越|经过|跨过|相交|重叠|交叠|交叉|碰到|接触|\b(?:cross(?:es|ing)?|overlap(?:s|ping)?|meet|touch(?:ing|es)?|intersect(?:s|ing)?|through)\b)/i;
const field=/(?:色块|色面|色域|块面|\b(?:fields?|patch(?:es)?|shapes?|planes?|blocks?)\b)/i;
const trim=/^(?:(?:请|只|仅|帮我|麻烦|把|将|先|please |just |only |can you |could you )\s*){0,6}(?:去掉|删除|删掉|删去|移除|擦掉|拿掉|剔除|(?:erase|omit|delete|remove|drop)\b)/i;
const retain=/^(?:(?:请|帮我|麻烦|先|please |can you |could you )\s*){0,5}(?:只(?:想|要|需)?(?:保留|留下|留着|留|在)|仅(?:保留|留下|在)|(?:(?:keep|retain|leave|preserve)\s+only|only\s+(?:keep|retain|leave|draw))\b)/i;
const misses=/(?:(?:没有|没|未|不)(?:(?:与|和|跟)?(?:任何)?(?:色[块面域])?)?(?:穿|跨|经|相交|交|碰|接|重)|\b(?:do(?:es)? not|don['’]t|doesn['’]t|never|not|without)\s+(?:cross|overlap|meet|touch|intersect))/i;
const category=/^(?:(?:这些|那些|所有|的)?[锐利细深色黑水平垂直横纵竖向线笔触条]{1,16}|(?:the )?(?:(?:thin|fine|narrow|dark|black|horizontal|vertical) ){1,4}(?:lines?|strokes?|marks?))$/i;
const preserved=/(?:别动|不动|不变|不改|不要动|保持原样|照旧|unchanged|untouched|as they are|as is)[.。]?$/i;
const location=/[左右上下角]|[第\d%％#?？]|[两二三四五六七八九十](?:条|组|根|处|个|块|片|种|色)|除了|除外|[红橙黄绿青蓝紫褐白灰](?:色|的)?(?:色块|块|色面|面|区域)|\b(?:top|bottom|upper|lower|left|right|center|centre|corner|first|last|one|both|two|three|four|five|six|multiple|each|except|unless|red|blue|green|purple|white|yellow|teal|orange|pink|gray|grey|brown)\b/i;

// Interpret a single filtering instruction. A positive condition embedded
// in a multi-part request can only be offered as a separate opt-in.
export function contactRule(note,combined=false){
 const s=String(note||'').slice(0,640).trim();
 const clauses=s.split(/[。！？；，,.;]/).map(c=>c.trim()).filter(Boolean);
 const unchanged=c=>preserved.test(c)&&!misses.test(c)&&across.test(c)&&field.test(c)&&
   /^(?:已经|已|本来|原来|已有|原先|the |leave |keep )/i.test(c)&&!trim.test(c);
 const relevant=clauses.filter(c=>across.test(c)&&field.test(c)&&!unchanged(c));
 if(relevant.length!==1)return;
 const condition=relevant[0];
 const rest=clauses.filter(c=>c!==condition);
 const context=rest.filter(c=>category.test(c)||combined&&/横线|竖线|水平线|垂直线|\b(?:horizontal|vertical) lines?\b/i.test(c));
 const t=[condition,...context].join(' ');
 if(!line.test(t)||!thin.test(t)||!dark.test(t)||location.test(combined?condition:s))return;
 const x=/横线|横向|水平|横的|横笔|\bhorizontal(?:ly)?\b/i.test(t);
 const y=/竖线|竖向|纵向|垂直|竖的|竖笔|\bvertical(?:ly)?\b/i.test(t);
 if(x===y)return;
 const c=condition.replace(/^(.{1,20})(?=只保留|仅保留|只留)/u,(v)=>category.test(v)?'':v);
 const cleanup=trim.test(c)&&misses.test(c);
 const only=(retain.test(c)||/^(?:please )?(?:leave|keep|draw|show|retain|preserve) .{1,58} only (?:where|inside|within|over)\b/i.test(c))&&!misses.test(c);
 if(!cleanup&&!only||/别删|不要|不想|并非|不必|不再|不许|不该|不保留|不留|不能|例外|排除|除非|但|^是否|除去|避免|然后|再把|改成|移到|移向|改为|换成|加粗|变细|调色|挪|反而|[?？]|\b(?:never remove|instead|except|but|unless|move|reduce|adjust|add|shift|make|thicken|replace|resize|lengthen|change|then|also)\b/i.test(c))return;
 if(combined&&(!only||/[?？%％#]|别删|不删|不要删|不能删|不想删|不改线|保留所有|任何.*不动|keep (?:every|all)|never (?:delete|remove)|do not (?:delete|remove)/i.test(s)))return;
 if(!combined&&(/[?？]/.test(s)||rest.some(r=>!category.test(r)&&!unchanged(r)&&
     !(preserved.test(r)&&/(?:其[他它余]|剩下|别的|其他|rest|everything else|other|remaining)/i.test(r)&&!/(?:细黑|[横竖]线|thin|black|horizontal|vertical|删掉|改变|移动|除外|保护第|穿过|交叉|touch|cross|change|delete|remove)/i.test(r)))))return;
 return x?'horizontal':'vertical';
}

const rgb=c=>c.slice(1).match(/../g).map(t=>parseInt(t,16));
const box=points=>{
 const xs=points.map(q=>q[0]),ys=points.map(q=>q[1]);
 const l=Math.min(...xs),t=Math.min(...ys),r=Math.max(...xs),b=Math.max(...ys);
 return {l,r,t,b,dx:r-l,dy:b-t};
};
function context(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 return c.getContext('2d',{willReadFrequently:true});
}
function draw(path,style,w,h){
 const points=path.map(([x,y])=>[x*w,y*h]);
 return new Path2D((style.smooth?lineD(path,w,h):'M '+points.map(q=>q.join(' ')).join(' L '))+(style.closed?' Z':''));
}

// Use the same smoothed contours as the renderer. Count even a tangential
// contact as a reason to keep the stroke. A field that spans the drawing
// and is close to the ground in tone cannot locate a smaller color patch.
// Retaining a line that touches a shape and retaining just the part inside
// a shape are separate operations. Require a spatial restriction for the latter.
export function segmentsOnly(note){
 const s=String(note).slice(0,640).replace(/\bonly on (?:the )?(?=(?:shapes?|fields?|blocks?|forms?|patches|planes?)\b)/ig,'only inside the ');
 if(/保持完整|整条|不剪|不截|不断开|不要截|不要剪|不要断|只删|(?:keep|leave|retain|preserve).{0,26}(?:whole|full length|unbroken|intact)|(?:do not|don't|never) (?:trim|break|cut|shorten|split)/i.test(s))return false;
 const localized=/(?:只|仅)(?:在|限于|留.{0,7}(?:段|部分))|(?:只|仅)保留.{0,27}(?:线段|部分|片段)|\bonly (?:(?:want |keep |leave |show |see )?(?:short )?(?:fragments?|parts?|sections?|bits?|segments?|strokes?|pieces?|portions?) (?:where|inside|within|over)|where|inside|within|over|the (?:parts?|sections?|segments?|portions?) of)\b|\b(?:parts?|sections?|segments?|portions?)\b.{0,36}\bonly\b/i;
 return s.split(/[。！？；，,.;]/).some(t=>field.test(t)&&(across.test(t)||/\bonly (?:inside|within)\b/i.test(t))&&localized.test(t)&&!misses.test(t));
}

// A straight stroke may cross two disjoint fields. Walk its centerline in
// display pixels, keep the original order, and split at actual gaps. Short
// grazing contacts and curved lines stay unchanged for manual inspection.
function insideRuns(p,s,w,h,painted){
 if(p.length!==2)return;
 const [[x,y],[a,b]]=p,dist=Math.hypot((a-x)*w,(b-y)*h);
 const steps=Math.ceil(dist*2);
 const at=k=>[x+(a-x)*k/steps,y+(b-y)*k/steps].map(v=>Math.min(1,Math.max(0,Math.round(v*1e6)/1e6)));
 let start=-1;
 const runs=[];
 for(let k=0;k<=steps+1;k++){
   const i=Math.min(w-1,Math.max(0,Math.floor((x+(a-x)*k/steps)*w)));
   const j=Math.min(h-1,Math.max(0,Math.floor((y+(b-y)*k/steps)*h)));
   const filled=k<=steps&&painted[4*(j*w+i)+3]>=128;
   if(filled&&start<0)start=k;
   if(!filled&&start>=0){runs.push([start,k-1]);start=-1}
 }
 if(!runs.length||runs.length>8)return;
 const gap=Math.max(3,s.width)*steps/dist;
 const spans=[];
 for(const r of runs){
   const last=spans.at(-1);
   if(last&&r[0]-last[1]<=gap)last[1]=r[1];
   else spans.push(r.slice());
 }
 if(spans.length===1&&spans[0][0]<gap&&steps-spans[0][1]<gap)return;
 // Shorten only the new ends to account for the round cap. Never discard
 // an actual run of paint to make the path count fit.
 const pad=Math.ceil(s.width*steps/(2*dist));
 const parts=[];
 for(const [l,r] of spans){
   const left=l===0?0:l+pad,right=r===steps?steps:r-pad;
   if(right-left<gap)return;
   parts.push([at(left),at(right)]);
 }
 return parts;
}

export function trimCrossings(plan,axis,size,fixed=[]){
 const layers=inspectLines(plan,axis,size,fixed,true);
 if(!layers||!layers.trims.size)return;
 const paths=[],styles=[];
 for(const [i,p] of plan.paths.entries()){
   const slices=layers.trims.get(i+1);
   for(const q of slices||[p]){
     paths.push(q);styles.push({...layers.styles[i]});
   }
 }
 if(paths.length>64||layers.trims.size>24)return;
 return {ids:[...layers.trims.keys()],guide:{...plan,paths,styles}};
}

// Only used in the drawing preview. A request about segments permits
// shortening intersecting paths. A request to remove isolated marks does not.
export function linePreview(plan,axis,size,note,fixed=[]){
 const isolated=separateLines(plan,axis,size,fixed);
 const cut=segmentsOnly(note)&&trimCrossings(plan,axis,size,fixed);
 if(!cut)return isolated;
 const drop=isolated?.drop||[];
 // Trimming may split a path and shift every later index. Apply exclusions
 // in the original coordinate system, then identify segments on that copy.
 const protectedIds=fixed.map(id=>id-drop.filter(n=>n<id).length);
 const result=isolated?trimCrossings(isolated.guide,axis,size,protectedIds):cut;
 if(!result)return isolated;
 return {drop,trim:cut.ids,guide:result.guide};
}

export function separateLines(plan,axis,size,fixed=[]){
 const rows=inspectLines(plan,axis,size,fixed,false);
 if(!rows)return;
 const {drop,contacts,styles}=rows,paths=plan.paths;
 if(!contacts||!drop.length||drop.length>24||paths.length<=drop.length)return;
 const keep=(_,i)=>!drop.includes(i+1);
 return {drop,contacts,guide:{...plan,paths:paths.filter(keep),styles:styles.filter(keep)}};
}

function inspectLines(plan,axis,size,fixed,findSegments){
 if(!axis||typeof document==='undefined'||typeof Path2D==='undefined'||!plan?.paths?.length||plan.paths.length>64)return;
 const [w,h]=size;
 if(![w,h].every(x=>Number.isInteger(x)&&x>=80&&x<=1024))return;
 const paths=plan.paths,styles=cleanStyles(plan.styles,paths);
 const fieldMask=context(w,h),mark=context(w,h);
 if(!fieldMask||!mark)return;
 const ground=rgb(/^#[0-9a-f]{6}$/i.test(plan.ground)?plan.ground:'#ffffff');
 let n=0;
 for(const [i,p] of paths.entries()){
  const s=styles[i];if(!s.fill)continue;
  const q=box(p),edge=Number(q.l<.01)+Number(q.r>.99)+Number(q.t<.01)+Number(q.b>.99);
  if(q.dx*q.dy>.91||edge>=2&&q.dx*q.dy>.2&&rgb(s.fill).every((c,k)=>Math.abs(ground[k]-c)<18))continue;
  fieldMask.fill(draw(p,s,w,h));n++;
 }
 if(!n)return;
 const painted=fieldMask.getImageData(0,0,w,h).data;
 const trims=new Map(),drop=[],along=axis==='horizontal',short=Math.min(w,h);
 let contacts=0;
 mark.lineCap=mark.lineJoin='round';
 for(const [i,p] of paths.entries()){
  const s=styles[i];if(s.fill||s.closed||!s.width||s.width>.0101*short)continue;
  const color=rgb(s.stroke);
  if(Math.max(...color)>86||Math.max(...color)-Math.min(...color)>28)continue;
  const q=box(p),[a,b]=along?[w*q.dx,h*q.dy]:[h*q.dy,w*q.dx];
  if(a<Math.max(.05*short,5*b))continue;
  const margin=Math.ceil(s.width/2)+3;
  const x=Math.max(0,Math.floor(w*q.l)-margin),y=Math.max(0,Math.floor(h*q.t)-margin);
  const width=Math.min(w-x,Math.ceil(w*q.dx)+2*margin+1),height=Math.min(h-y,Math.ceil(h*q.dy)+2*margin+1);
  mark.clearRect(x,y,width,height);
  mark.lineWidth=s.width+2;
  mark.stroke(draw(p,s,w,h));
  const test=mark.getImageData(x,y,width,height).data;
  let contact=false;
  for(let j=0;j<height&&!contact;j++)for(let k=0;k<width;k++){
   if(test[(j*width+k)*4+3]&&painted[((j+y)*w+x+k)*4+3]){contact=true;break}
  }
  if(contact){
    contacts++;
    if(findSegments&&!fixed.includes(i+1)){
     const cut=insideRuns(p,s,w,h,painted);
     if(cut)trims.set(i+1,cut);
    }
  }
  else if(!fixed.includes(i+1))drop.push(i+1);
 }
 return {drop,contacts,styles,trims};
}
