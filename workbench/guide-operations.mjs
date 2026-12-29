import {validEdits,validIndex} from './guide-contract.mjs?v=research5';
import {cleanStyles} from './path-editor.mjs?v=research3';
import {moveAcross,twoFields} from './guide-intersections.mjs?v=research5';
import {suggestRelations} from './guide-relations.mjs?v=research8-wb23';
import {marksByBand,qualifiedMarks,amounts,fitsMarkRequest,inferredSelection,locatedMarks} from './guide-features.mjs?v=research9';
import {namedScope} from './guide-scope.mjs?v=research8-wb23';
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const shade=hex=>Math.round(.2126*parseInt(hex.slice(1,3),16)+.7152*parseInt(hex.slice(3,5),16)+.0722*parseInt(hex.slice(5,7),16));
function bounds(p){
 const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
 return {l,t,r,b,x:(l+r)/2,y:(t+b)/2}
}
// Send a small numeric index, never unsent notes, embedded files or private
// decision records. The ID is also the number shown in the path editor.
export function indexGuide(plan){
 if(!Array.isArray(plan?.paths)||!plan.paths.length||plan.paths.length>64)return;
 const styles=cleanStyles(plan.styles,plan.paths);
 const rows=plan.paths.map((p,i)=>{
   const s=styles[i],{l,r,t,b}=bounds(p);
   return [s.fill?1:s.closed?2:0,shade(s.fill||s.stroke),Math.round(10*s.width),
    ...[l,t,r,b,...p[0],...p.at(-1)].map(x=>Math.round(1000*x))];
 });
 return validIndex(rows)?rows:undefined;
}
function lengthAxis(path,w,h){
 const a=path[0],b=path.at(-1),dx=(b[0]-a[0])*w,dy=(b[1]-a[1])*h,len=Math.hypot(dx,dy);
 return len>.1?[dx/len,dy/len]:null;
}
const descriptions={
 move:({x,y})=>'Shift by '+[x?Math.abs(x)+'% '+(x<0?'left':'right'):'',y?Math.abs(y)+'% '+(y<0?'up':'down'):''].filter(Boolean).join(' and '),
 scale:({amount})=>'Scale as one group to '+Math.round(amount*100)+'%',
 length:({amount})=>'Scale stroke length to '+Math.round(amount*100)+'%',
 width:({amount})=>'Scale stroke width to '+Math.round(amount*100)+'%',
 spacing:({amount})=>'Set the spacing to '+Math.round(amount*100)+'%',
 rotate:({amount})=>'Rotate '+Math.abs(amount)+'° '+(amount<0?'counterclockwise':'clockwise'),
 erase:()=>'Remove',front:()=>'Bring to front',back:()=>'Send to back',
 hatch:({amount})=>'Develop '+amount+' parallel strokes from',
 pair:()=>'Align the two strokes in'
};
function shift(path,fn){
 const out=path.map(fn);
 if(!out.every(([x,y])=>Number.isFinite(x)&&Number.isFinite(y)&&x>=-1e-8&&y>=-1e-8&&x<=1+1e-8&&y<=1+1e-8))return;
 return out.map(p=>p.map(a=>clamp(a,0,1)));
}
export function drawingCandidate({plan,drawing,index,note='',width:w,height:h}){
 const check=indexGuide(plan);
 if(!check||!Number.isFinite(w)||!Number.isFinite(h)||Math.min(w,h)<16||!index||JSON.stringify(check)!==JSON.stringify(index))return;
 const normalized=validEdits(drawing,check.length);
 if(!normalized)return;
 const styles=cleanStyles(plan.styles,plan.paths),changes=[];
 let rows=plan.paths.map((path,i)=>({id:i+1,path,s:styles[i]})),serial=rows.length;
 for(const m of normalized.moves){
  const group=rows.filter(r=>m.ids.includes(r.id));
  if(group.length!==m.ids.length)return;
  const {x:cx,y:cy}=bounds(group.flatMap(r=>r.path));
  const n=m.amount;
  // For a row of upright strokes, change the spacing across the row only.
  // Translating in both dimensions also changes the baseline of the strokes.
  let spacingAxis='';
  if(m.op==='spacing'){
    const boxes=group.map(r=>bounds(r.path));
    const horizontal=boxes.every(q=>(q.r-q.l)*w>Math.max(1,3*(q.b-q.t)*h));
    const vertical=boxes.every(q=>(q.b-q.t)*h>Math.max(1,3*(q.r-q.l)*w));
    const spread=key=>Math.max(...boxes.map(b=>b[key]))-Math.min(...boxes.map(b=>b[key]));
    if(vertical&&spread('x')*w>=spread('y')*h)spacingAxis='x';
    if(horizontal&&spread('y')*h>=spread('x')*w)spacingAxis='y';
  }
  if(m.op==='erase'){
   if(!/(?:remove|omit|eliminate|delete|unwanted|erase|take out|don['’]?t want|do not want|去掉|去除|移除|删除|删掉|擦掉|不需要|不想要|多余)/i.test(note))return;
   rows=rows.filter(r=>!m.ids.includes(r.id));
   if(!rows.length)return;
  }else if(m.op==='front'||m.op==='back'){
   const rest=rows.filter(r=>!m.ids.includes(r.id));
   rows=m.op==='front'?[...rest,...group]:[...group,...rest];
  }else if(m.op==='pair'){
   const proposal=suggestRelations({plan:{...plan,paths:rows.map(r=>r.path),styles:rows.map(r=>r.s)},note,width:w,height:h,strict:false});
   if(!proposal)return;
   const found=proposal.changed.find(c=>c.from.every(i=>m.ids.includes(rows[i].id)));
   if(!found)return;
   for(const i of found.from){rows[i].path=proposal.paths[i];rows[i].s=proposal.styles[i]}
  }else if(m.op==='hatch'){
   const {s,path}=group[0],axis=lengthAxis(path,w,h);
   if(s.closed||!axis||rows.length+n-1>64)return;
   const dz=clamp(s.width*2.5,.008*Math.min(w,h),.025*Math.min(w,h));
   const generated=[];
   for(let i=0;i<n;i++){
    const d=dz*(i-(n-1)*.5);
    const moved=shift(path,([x,y])=>[x-d*axis[1]/w,y+d*axis[0]/h]);
    if(!moved)return;
    generated.push({id:i?++serial:group[0].id,path:moved,s:{...s}});
   }
   rows.splice(rows.indexOf(group[0]),1,...generated);
  }else{
   for(const row of group){
    const {x:u,y:v}=bounds(row.path);
    if(m.op==='width'){
     const width=row.s.width*n;
     if(!row.s.width||width<1||width>32)return;
     row.s={...row.s,width};continue;
    }
    const axis=lengthAxis(row.path,w,h);
    if(m.op==='length'&&(row.s.closed||!axis))return;
    const next=shift(row.path,([x,y])=>{
     if(m.op==='move')return [x+m.x/100,y+m.y/100];
     if(m.op==='scale')return [cx+(x-cx)*n,cy+(y-cy)*n];
     if(m.op==='spacing')return [x+(spacingAxis==='y'?0:(u-cx)*(n-1)),y+(spacingAxis==='x'?0:(v-cy)*(n-1))];
     if(m.op==='length'){
      const d=((x-u)*axis[0]*w+(y-v)*axis[1]*h)*(n-1);
      return [x+d*axis[0]/w,y+d*axis[1]/h];
     }
     const a=n*Math.PI/180,b=Math.cos(a),c=Math.sin(a);
     return [cx+b*(x-cx)-c*(y-cy)*h/w,cy+b*(y-cy)+c*(x-cx)*w/h];
    });
    if(!next)return;
    row.path=next;
   }
  }
  changes.push(descriptions[m.op](m)+(['move','scale','width','spacing','rotate','length'].includes(m.op)?' for ':' ')+(m.ids.length===1?'path ':'paths ')+m.ids.join(', ')+'.');
 }
 if(rows.length===plan.paths.length&&rows.every(({path,s},i)=>JSON.stringify([path,s])===JSON.stringify([plan.paths[i],styles[i]])))return;
 return {paths:rows.map(r=>r.path),styles:rows.map(r=>r.s),...(plan.ground?{ground:plan.ground}:{}),changes,operations:normalized};
}

// Cross-check the targets and units before showing the proposal. A named
// path takes precedence over the model's interpretation of a region.
const hasPair=note=>/\b(?:pair|two (?:long |short )?(?:dark|pale|light|thick|wavy|contrasting)|(?:dark|light) and (?:light|dark))\b|[两二]条|一深一浅|深浅色|一对/i.test(note);
function quadrant(note,margin=40){
 const found=[
  [/左上|(?:upper|top)[\s‐‑–-]*left\b/i,-1,-1],[/右上|(?:upper|top)[\s‐‑–-]*right\b/i,1,-1],
  [/左下|(?:lower|bottom)[\s‐‑–-]*left\b/i,-1,1],[/右下|(?:lower|bottom)[\s‐‑–-]*right\b/i,1,1]
 ].filter(([re])=>re.test(note));
 if(found.length!==1)return;
 const [,x,y]=found[0];
 return r=>(r[3]+r[5]-1000)*x>margin&&(r[4]+r[6]-1000)*y>margin;
}
function contrastPair(index,match){
 const q=index.map((p,i)=>({p,id:i+1})).filter(({p})=>p[0]===0&&match(p)),out=[];
 for(const {p:a,id:i} of q)for(const {p:b,id:j} of q){
  if(j<=i||Math.abs(a[1]-b[1])<75||Math.min(a[2],b[2])<.55*Math.max(a[2],b[2]))continue;
  const d=Math.hypot(a[3]+a[5]-b[3]-b[5],a[4]+a[6]-b[4]-b[6]);
  if(d>=280||Math.max(Math.abs(a[5]-a[3]-b[5]+b[3]),Math.abs(a[6]-a[4]-b[6]+b[4]))>120)continue;
  out.push([i,j]);
 }
 return out.length===1?out[0]:[];
}
// Tone adjustments and drawing edits use the same geometric evidence.
// Never manufacture a displacement just to invoke a drawing operation.
export function identifyStrokes(text,inventory,width,height){
 const match=quadrant(text,/\blong\b|长(?:横线|竖线|曲线|笔触)/i.test(text)?12:40);
 const pair=match&&hasPair(text)&&/(?:一深一浅|一浅一深|深浅色|起伏|波浪|\b(?:light and dark|dark and light|dark and pale|pale and dark|contrasting|wavy|undulating)\b)/i.test(text);
 const ids=pair?contrastPair(inventory,match):marksByBand(text,inventory,width,height);
 if(ids?.length&&fitsMarkRequest(text,ids.map(id=>inventory[id-1]),width,height))return ids;
 if(ids||pair)return;
 return locatedMarks(text,inventory,width,height);
}
// Match an explicitly named polygon only if it exists uniquely as a
// straight, closed guide. A painted object with no corresponding path
// is left for the artist to identify in the editor.
function polygonIds(plan,inventory,text,match,w,h){
 const names=[[/\btriang(?:le|ular)\b|三角形/i,3],[/\b(?:rectangle|rectangular|square)\b|长方形|矩形|正方形/i,4],[/\bpentagon\b|五边形/i,5],[/\bhexagon\b|六边形/i,6]];
 const shapes=names.filter(([re])=>re.test(text));
 if(shapes.length!==1||/\b(?:beside|near|above|below|under|next to|around the)\b|旁边|附近|之[上下]|周围|两侧/.test(text))return [];
 const count=shapes[0][1];
 const ids=inventory.flatMap((row,i)=>{
   const pts=plan.paths[i];
   if(!row[0]||pts.length!==count||plan.styles?.[i]?.smooth!==false||(match&&!match(row)))return [];
   if(count===4){
     let sizes=[];
     for(let j=0;j<4;j++){
       const a=pts[j],b=pts[(j+1)%4],c=pts[(j+2)%4];
       const x=(a[0]-b[0])*w,y=(a[1]-b[1])*h,u=(c[0]-b[0])*w,v=(c[1]-b[1])*h;
       const length=Math.hypot(x,y);
       if(!length||Math.abs(x*u+y*v)>length*Math.hypot(u,v)*.09)return [];
       sizes.push(length);
     }
     if(/\bsquare\b|正方形/i.test(text)&&Math.min(...sizes)<.92*Math.max(...sizes))return [];
   }
   return [i+1];
 });
 const number=/\b(?:two|both|pair of)\s+(?:rectangular|square|triangular|quadrilateral|pentagonal|hexagonal|rectangles?|triangles?)|两[个块片](?:矩形|三角|长方形|正方形)/i.test(text)?2:1;
 return ids.length===number?ids:[];
}
// Only join a contour to its filled shape when the note explicitly calls
// for both and the paths trace the same boundary. Overlap alone is ambiguous.
function includeOutline(text,plan,index,edit,blocked){
 if(!/\b(?:and|with|including|together with) (?:its |the |their |an )?(?:outer |dark |fine )?(?:outlines?|contours?)\b|(?:和|连同|包括|与|及|带上)(?:它的|其|外|它们的|的){0,3}(?:轮廓|描边|边线)/i.test(text))return edit;
 if(edit.moves.length!==1||edit.moves[0].ids.length!==1||!['move','scale','rotate'].includes(edit.moves[0].op))return edit;
 const [id]=edit.moves[0].ids,row=index[id-1];
 const simplify=path=>path.length>2&&path[0][0]===path.at(-1)[0]&&path[0][1]===path.at(-1)[1]?path.slice(0,-1):path;
 const first=simplify(plan.paths[id-1]);
 if(first.length<3)return;
 const coincide=index.flatMap((q,i)=>{
    if(!!q[0]===!!row[0]||q.slice(3,7).some((v,n)=>Math.abs(v-row[n+3])>1))return [];
    const p=simplify(plan.paths[i]);
    if(p.length!==first.length||!first.every(([x,y],j)=>Math.hypot(x-p[j][0],y-p[j][1])<.001))return [];
    return [i+1];
 });
 if(!coincide.length)return edit;
 if(coincide.length!==1||blocked.includes(coincide[0]))return;
 const both=[id,coincide[0]].sort((a,b)=>a-b);
 return {fixed:edit.fixed.filter(i=>!both.includes(i)),moves:[{...edit.moves[0],ids:both}]};
}
function fixedDelta(text){
 const spec=text.match(/(\d+(?:\.\d+)?)\s*(?:[%％]|percent\b)/i);
 if(!spec||!/(?:往|向|平移|移动|移到|挪动?|\b(?:raise|lift|shift|move|lower|translate)\b)/i.test(text))return;
 const n=Number(spec[1]);
 // “Left of the band” locates a subject. In “move it down by 2%”
 // only the latter clause specifies a displacement.
 const clean=text.replace(/\b(?:at |on |in )?(?:the )?far (?:right|left)\b/gi,'').replace(/\b(?:left|right) of (?:the |this )?(?:vertical )?(?:band|stripe)\b/gi,'').replace(/\b(?:at|in|on) (?:the )?(?:far )?(?:left|right)\b|\b(?:right|left) (?:branch|side|half|hand|edge|group)\b/gi,'').replace(/(?:top|upper|bottom|lower)[\s‐‑–-]*(?:left|right)\b|[左右][上下]/gi,'');
 const directions=[
  [/\b(?:left|leftward|leftwards)\b|[往向]左/i,-1,0],[/\b(?:right|rightward|rightwards)\b|[往向]右/i,1,0],
  [/\b(?:raise|lift|up|upward|upwards)\b|[往向]上/i,0,-1],[/\b(?:lower|down|downward|downwards)\b|[往向]下/i,0,1]
 ].filter(([re])=>re.test(clean));
 if(directions.length===1)return {x:n*directions[0][1],y:n*directions[0][2]};
}
function specified(note){
 const text=amounts(note).split(/(?:\b(?:and|but|then)\s+(?=change|raise|move|enlarge|shorten|reduce|increase|shift)|[;。；，\n]|\.(?=\s|$)|,\s*(?!\s*\d))+/i)
  .map(s=>s.split(/\b(?:do not|don['’]t|without |preserve |protect |keep |leave )|保留|别动|不要|其余|不改变|保护/i)[0].trim()).filter(Boolean).join(' ');
 if(!text)return;
 if(/\b(?:erase|delete|remove)\b|删除?|去掉|移除/.test(text.toLowerCase())&&
    /\b(?:short|small|thin|fine|paths?|strokes?|lines?|pair|marks?|dots?)\b|线|点|笔触|路径/.test(text.toLowerCase())&&!/变细|缩短|减少|\b(?:spacing|part|section|portion)\b/i.test(text))return {op:'erase'};
 const delta=fixedDelta(text);
 if(delta)return {op:'move',...delta};
 const spin=text.match(/([0-9]+(?:\.[0-9]+)?)\s*(?:°|度|degrees?\b)/i);
 if(spin){
    const ccw=/counter[ -]?clockwise|anti[ -]?clockwise|逆时针/i.test(text);
    const cw=/\bclockwise\b|顺时针/i.test(text.replace(/(?:counter|anti)[ -]?clockwise/ig,''));
    if(ccw===cw)return;
    return {op:'rotate',amount:+spin[1]*(ccw?-1:1)};
 }
 const op=/\b(?:length|longer|lengthen|shorten)\b|长度|伸长|加长|拉长|缩短/.test(text.toLowerCase())?'length':
  /\b(?:thickness|width|thicker|thinner|thin(?= (?:the|this|those|these|both)))\b|粗细|粗度|(?:线|笔触|笔画)(?:的)?宽度|线宽|加粗|加厚|变细|倍宽/i.test(text)?'width':
  /\bspacing|gap between|distance between\b|间距|距离/i.test(text)?'spacing':
  /\b(?:size|scale|enlarge|rescale|shrink|smaller|bigger|larger)\b|大小|放大|缩小|尺寸/i.test(text)?'scale':'';
 if(!op)return;
 const value=text.match(/(\d+(?:\.\d+)?)\s*(?:[%％]|percent\b)/i);
 if(value){
  const a=+value[1]/100;
  if(/\b(?:to|at)\s+\d|(?:到|至|为)(?:原来|现在)?的?\s*\d/i.test(text))return {op,amount:a};
  if(/reduce|shrink|shorten|less|smaller|decrease|narrow|thin the|thinner|shorter|减小|缩短|减少|缩小|降低|变细/i.test(text))return {op,amount:1-a};
  if(/increase|enlarge|more|bigger|larger|lengthen|widen|thicker|longer|增加|拉开|拉长|加长|加宽|加粗|扩大|增大|放大/i.test(text))return {op,amount:1+a};
 }else if(/\b(?:twice|double)\b|两倍|2\s*倍|翻倍|(?:加粗|拉长|加长|扩大|增大)一倍/i.test(text))return {op,amount:2};
 else if(/\b(?:half|halve)\b|一半|减半/i.test(text))return {op,amount:.5};
}
// A plate with its hatching moves as a unit only on an explicit request.
// Do not attach marks merely because they overlap the bounding rectangle.
function enclosedMarks(plan,inventory,text,match,shapes){
 if(!/(?:连同|包括|带上|和|及|与).{0,12}(?:里面|内部|内侧|里面的|之内).{0,8}(?:线|笔触)|\b(?:with|and|including)\b.{0,36}\b(?:interior|inside|inner)\b.{0,10}\b(?:strokes?|lines?|marks?|hatching)\b/i.test(text))return;
 const eligible=inventory.flatMap(([kind],i)=>kind===1&&(!match||match(inventory[i]))?[i+1]:[]);
 if(shapes.length===1&&!eligible.includes(shapes[0]))return [];
 const field=shapes.length===1?shapes[0]:eligible.length===1?eligible[0]:0;
 if(!field)return [];
 const polygon=plan.paths[field-1];
 function inside([x,y]){
   let on=false;
   for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
     const [u,v]=polygon[i],[a,b]=polygon[j];
     if((v>y)!==(b>y)&&x<u+(y-v)*(a-u)/(b-v))on=!on;
   }
   return on;
 }
 const ids=[field];
 for(let i=0;i<inventory.length;i++){
   if(inventory[i][0]!==0)continue;
   const p=plan.paths[i],count=p.filter(inside).length;
   if(!count)continue;
   if(count/p.length<.95)return [];
   ids.push(i+1);
 }
 const size=text.match(/\b(one|two|three|four|five|six|seven|eight|\d+)\s+(?:of its |of the |of their )?(?:interior|inner)\b|([一二两三四五六七八\d])(?:条|根|道|笔)/i);
 const n=size?.[1]||size?.[2],wanted=Number(n)||({one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,一:1,二:2,两:2,三:3,四:4,五:5,六:6,七:7,八:8})[n];
 if(ids.length<2||n&&wanted!==ids.length-1)return [];
 return ids;
}
export function resolveEdits({plan,drawing,index,note='',width,height}){
 const inventory=indexGuide(plan);
 if(!inventory||index&&JSON.stringify(inventory)!==JSON.stringify(index))return;
 const text=String(note).slice(0,360),{active,ids,blocked,unclear,specified:parts}=namedScope(text);
 if(!active||ids.some(id=>blocked.includes(id)))return;
 if(unclear){
   // Handle several explicit translations without applying one distance to
   // another clause. Partial, contradictory or mixed instructions stay manual.
   if(parts.length<2||parts.length>8||
      parts.map(p=>p.text).join(' ')!==active)return;
   if(new Set(parts.flatMap(p=>p.ids)).size!==parts.flatMap(p=>p.ids).length)return;
   const fixed=[...new Set([...blocked,...(drawing?.fixed||[])])];
   const moves=parts.map(p=>({...specified(p.text),ids:p.ids}));
   if(moves.some(m=>m.op!=='move'||m.ids.some(id=>fixed.includes(id))))return;
   return drawingCandidate({plan,index:inventory,drawing:{fixed,moves},note:active,width,height});
 }
 if(twoFields(active)){
   if(/\b(?:left|right|up|down|clockwise|rotate|scale|resize)\b|[往向][左右上下]|旋转|放大|缩小|不移动|不改动|不要动|不许动|别动|保持.{0,9}不变/i.test(active))return;
   const found=moveAcross({plan,drawing,note:text,width,height});
   if(!found||found.ids.some(n=>blocked.includes(n)))return;
   const lock=new Set([...blocked,...(drawing?.fixed||[])]);
   const move={op:'move',ids:found.ids,x:found.dx,y:found.dy};
   const candidate=drawingCandidate({plan,drawing:{fixed:[...lock],moves:[move]},index:inventory,note:text,width,height});
   if(candidate)candidate.changes.push('Each moved stroke crosses the two visible fields at paths '+found.targets.join(' and ')+'. The original spacing and angles are preserved.');
   return candidate;
 }
 const implicitGroup=/gap between them|它们.{0,4}(?:间距|距离)/i.test(active)&&/\bkeep (?:the )?(?:two|three|four) .{1,32}\b(?:arcs|strokes|lines|marks)\b|保留.{0,8}[两三四]条/i.test(text);
 const match=quadrant(active),explicit=specified(active);
 // Broad strokes can cross the middle. Classify only on a definite
 // majority of the stroke, then require the stated count.
 const broad=/\blong\b|长(?:横线|竖线|曲线|笔触)/i.test(active);
 const zone=broad?quadrant(active,12):match;
 // A precise displacement in the artist's note is stronger evidence
 // than a model-inferred change to both thickness and position. Restrict
 // the preview to a single, unique pair and ask for confirmation.
 if(!ids.length&&explicit?.op==='move'){
   const pair=zone&&/(?:一深一浅|一浅一深|深浅色|\b(?:light and dark|dark and light|dark and pale|pale and dark)\b)/i.test(active);
   const named=pair?contrastPair(inventory,zone):marksByBand(active,inventory,width,height);
   if(named){
     if(!named.length||!fitsMarkRequest(active,named.map(id=>inventory[id-1]),width,height))return;
     const fixed=[...new Set([...blocked,...(drawing?.fixed||[])])];
     if(named.some(id=>fixed.includes(id)))return;
     if(drawing?.moves?.some(m=>m.ids.some(id=>!named.includes(id))))return;
     const candidate=drawingCandidate({plan,index:inventory,drawing:{fixed,moves:[{...explicit,ids:named}]},note:active,width,height});
     if(candidate)candidate.inferred=named;
     return candidate;
   }
 }
 if(!ids.length&&explicit&&['width','length','move','spacing','scale'].includes(explicit.op)){
   const matchIds=locatedMarks(active,inventory,width,height);
   if(matchIds?.length){
     const fixed=[...new Set([...blocked,...(drawing?.fixed||[])])];
     if(matchIds.some(id=>fixed.includes(id)))return;
     if(drawing?.moves?.some(m=>m.ids.some(id=>!matchIds.includes(id))))return;
     const candidate=drawingCandidate({plan,index:inventory,drawing:{fixed,moves:[{...explicit,ids:matchIds}]},note:active,width,height});
     if(candidate)candidate.inferred=matchIds;
     return candidate;
   }
 }
 const group=!ids.length&&explicit&&qualifiedMarks({text:implicitGroup?text:active,inventory,match:zone,width,height,plan});
 // An empty match differs from an unrecognized description. A tied or
 // incomplete selection must not be silently replaced by a model estimate.
 if(Array.isArray(group)&&!group.length)return;
 if(group?.length){
    const protectedIds=new Set([...blocked,...(drawing?.fixed||[])]);
    if(group.some(id=>protectedIds.has(id)))return;
    const moves=[{...explicit,ids:group}];
    return drawingCandidate({plan,index:inventory,drawing:{fixed:[...protectedIds],moves},note:active,width,height});
 }
 // If the review did not identify any paths, an unambiguous count
 // and location can still support a separately confirmed preview.
 if(!drawing&&!ids.length&&explicit&&['length','move','spacing','scale'].includes(explicit.op)){
   const visual=inferredSelection(active,inventory);
   if(visual){
     if(!visual.length||visual.some(id=>blocked.includes(id)))return;
     const edits=includeOutline(active,plan,inventory,{fixed:blocked,moves:[{...explicit,ids:visual}]},blocked);
     if(!edits)return;
     const v=drawingCandidate({plan,index:inventory,drawing:edits,note:active,width,height});
     if(v)v.inferred=edits.moves[0].ids;
     return v;
   }
 }
 const shapes=polygonIds(plan,inventory,active,match,width,height);
 let expected=ids.length?ids:match&&hasPair(active)?contrastPair(inventory,match):shapes;
 if(!ids.length&&explicit&&['scale','rotate','move'].includes(explicit.op)){
   const attached=enclosedMarks(plan,inventory,active,match,shapes);
   if(attached){
     if(!attached.length)return;
     expected=attached;
   }
 }
 if(!expected.length&&!ids.length&&explicit?.op==='spacing'&&
   /\b(?:both|two) (?:cluster|group|patch|mass|shape)s?\b.{0,20}\babove\b|上方.{0,6}两(?:个|组|块)/i.test(active)){
   // Resolve a pair above a larger mass only when those three shapes are
   // unique and have a clear vertical separation. Strokes remain fixed.
   const fills=inventory.map(([kind,,,l,t,r,b],i)=>({id:i+1,kind,l,t,r,b,area:(r-l)*(b-t)}))
    .filter(q=>q.kind===1&&q.area>=1600).sort((a,b)=>b.area-a.area);
   if(fills.length===3){
     const [lower,a,b]=fills;
     if(a.area<lower.area*.65&&b.area>.5*a.area&&Math.max(a.b,b.b)<lower.t&&
        (a.l+a.r-lower.l-lower.r)*(b.l+b.r-lower.l-lower.r)<0)expected.push(a.id,b.id);
   }
 }
 if([...expected,...blocked].some(n=>n<1||n>inventory.length)||expected.some(n=>blocked.includes(n)))return;
 const raw=validEdits(drawing,inventory.length);
 const valid=raw&&!ids.length?includeOutline(active,plan,inventory,raw,blocked):raw;
 if(drawing&&!valid||valid?.moves.some(m=>m.ids.some(id=>blocked.includes(id))))return;
 const sideOnly=/(?:on|at|of|within|in) the (?:far |upper |lower )?(left|right)\b|(?:左|右)(?:边|侧)/i.exec(active);
 if(sideOnly&&valid&&!ids.length&&!match&&valid.moves.length===1&&
    !/\b(?:to|toward|towards|from)\s+(?:the\s+)?(?:left|right)\b|[往向][左右]/i.test(text)){
   const left=/left|左/i.test(sideOnly[0]),m=valid.moves[0];
   const wrong=m.ids.some(i=>(inventory[i-1][3]+inventory[i-1][5]-1000)*(left?-1:1)<-100);
   if(wrong)return;
 }
 const apply=edits=>{
   if(!ids.length&&edits.moves.every(m=>!['pair','hatch'].includes(m.op))&&
      !/(?:\b(?:with|including)\b|连同|包括|里面|内部|内侧|之内)/i.test(active)){
     const selected=[...new Set(edits.moves.flatMap(m=>m.ids))].map(i=>inventory[i-1]);
     if(!fitsMarkRequest(active,selected,width,height))return;
   }
   return drawingCandidate({plan,index:inventory,drawing:edits,note:active,width,height});
 };
 if(expected.length&&explicit){
  if(valid?.fixed.some(id=>expected.includes(id))||valid?.moves.length>1)return;
  if(!ids.length&&valid?.moves.some(m=>m.ids.some(n=>!expected.includes(n))))return;
  return apply({fixed:[...new Set([...blocked,...(valid?.fixed||[])])],moves:[{...explicit,ids:expected}]});
 }
 if(!valid)return;
 for(const m of valid.moves){
  if(ids.length&&m.ids.some(id=>!ids.includes(id)))return;
  if(match&&!ids.length&&m.ids.some(id=>!match(inventory[id-1])))return;
  if(expected.length&&valid.moves.length===1&&!ids.length&&m.ids.some(id=>!expected.includes(id)))return;
  if(explicit&&valid.moves.length===1&&m.op!==explicit.op)return;
  if(explicit?.op==='move'&&(m.x!==explicit.x||m.y!==explicit.y)){
   if(valid.moves.length!==1||!Number.isFinite(explicit.x)||!Number.isFinite(explicit.y))return;
   Object.assign(m,explicit);
  }
  if(explicit?.amount&&m.amount!==explicit.amount)return;
  if(m.op==='move'&&!/[0-9]+[.%％]|\d+\s*(?:pixels?|px|像素|%|％)/i.test(text)){
   // An imprecise shift can be reduced to fit. Do not clip individual points
   // or silently change a numerical displacement requested by the artist.
   const b=bounds(m.ids.flatMap(id=>plan.paths[id-1]));
   const x=clamp(m.x,Math.min(0,1-b.l*100),Math.max(0,99-b.r*100));
   const y=clamp(m.y,Math.min(0,1-b.t*100),Math.max(0,99-b.b*100));
   if((m.x&&x===0)||(m.y&&y===0))return;
   m.x=Math.trunc(x*10)/10;m.y=Math.trunc(y*10)/10;
  }
 }
 return apply(valid);
}
