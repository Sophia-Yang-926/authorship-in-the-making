import {reshape} from './regional-color.mjs?v=research9-wb23';
import {cleanStyles} from './path-editor.mjs?v=research3';
import {lineD} from './geometry.mjs';
import {identifyStrokes} from './guide-operations.mjs?v=research9-wb23';
import {namedScope} from './guide-scope.mjs?v=research8-wb23';

const unique=values=>[...new Set(values)];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const keys=plan=>{
 const styles=cleanStyles(plan.styles,plan.paths);
 return plan.paths.map((p,i)=>JSON.stringify([p,styles[i]]));
};
function diff(left,right){
 const pool=right.slice(),ids=[];
 for(const [i,key] of left.entries()){
  const k=pool.indexOf(key);
  if(k===-1)ids.push(i+1);else pool[k]=null;
 }
 return ids;
}
function shapes(plan,ids,w,h){
 const styles=cleanStyles(plan.styles,plan.paths);
 return ids.map(id=>{
  const p=plan.paths[id-1],s=styles[id-1];
  const xs=p.map(a=>a[0]*w),ys=p.map(a=>a[1]*h);
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
  const dx=r-l,dy=b-t,x=(l+r)/2,y=(t+b)/2;
  return {id,p,s,l,r,t,b,x,y,dx,dy,span:Math.max(dx,dy),axis:dx>=dy?'x':'y'};
 });
}
// Find distinct pairs using their overlap along the long axis, scale,
// orientation and distance. Neither canvas orientation nor layer order is fixed.
export function pairedMarks(plan,ids,w,h){
 const small=Math.min(w,h);
 const lines=shapes(plan,ids,w,h).filter(q=>!q.s.fill&&!q.s.closed&&q.s.width>=2&&q.span>small*.09&&q.span>1.55*Math.min(q.dx,q.dy));
 const pairs=[];
 for(const [i,a] of lines.entries())for(const b of lines.slice(i+1)){
  if(a.axis!==b.axis)continue;
  const v=a.axis==='y',span=Math.min(a.span,b.span);
  const overlap=v?Math.min(a.b,b.b)-Math.max(a.t,b.t):Math.min(a.r,b.r)-Math.max(a.l,b.l);
  const gap=Math.abs(v?a.x-b.x:a.y-b.y);
  if(overlap<span*.62||span<.6*Math.max(a.span,b.span)||gap>span*.42||gap<.2*Math.min(a.s.width,b.s.width))continue;
  const weight=(a.s.width+b.s.width)/2;
  const depth=Math.abs(parseInt(a.s.stroke.slice(1,3),16)-parseInt(b.s.stroke.slice(1,3),16));
  const score=weight*Math.sqrt(span)*(1+depth/255)*overlap/span/(1+gap/span);
  pairs.push({a:a.id,b:b.id,score});
 }
 const used=new Set(),groups=[];
 pairs.sort((a,b)=>b.score-a.score);
 for(const {a,b,score} of pairs){
  if(score<pairs[0].score*.45||used.has(a)||used.has(b))continue;
  groups.push([a,b]);used.add(a);used.add(b);
 }
 return groups;
}
// An unchanged path can occlude another after a layer move. Track inversions
// between matching paths, excluding renumbering caused by insertions.
function reordered(current,previous){
 const pool=previous.slice(),indices=current.map(k=>{
   const i=pool.indexOf(k);if(i!==-1)pool[i]=null;return i;
 });
 const ids=new Set();
 for(let i=0;i<indices.length;i++)for(let j=i+1;j<indices.length;j++){
  if(indices[j]>=0&&indices[i]>indices[j]){ids.add(i+1);ids.add(j+1)}
 }
 return [...ids].sort((a,b)=>a-b);
}
export function scopeFor(plan,source,w,h){
 if(!plan?.paths?.length||!source?.paths?.length||!w||!h)return;
 const current=keys(plan),previous=keys(source);
 const changed=diff(current,previous),prior=diff(previous,current);
 const layers=reordered(current,previous),ground=source.ground!==plan.ground;
 const orderOnly=layers.length&&!changed.length&&!prior.length&&!ground;
 if(!changed.length&&!prior.length&&!layers.length&&!ground)return;
 if(orderOnly){
  // Measure the visible change, not the union of the two full layers.
  const pixels=layerDifference(plan,source,w,h).reduce((a,b)=>a+Number(b>0),0);
  if(!pixels)return;
  const major=pixels>w*h*.6;
  return {recommendation:major?'composition':'region',changed,prior,focus:[],groups:[],blocked:[],
    layers,spread:pixels/(w*h),explanation:major?
      'Changing the layer order affects most of the drawing. Review the full composition.':
      'Only the layer order changed. Review the visible overlaps before redrawing them.'};
 }
 if(!changed.length&&!prior.length)return {recommendation:'composition',changed,prior,focus:[],groups:[],blocked:[],spread:1,
  explanation:'The drawing background changed. Review the full composition.'};
 // Preserve old portions of a stroke if all new points were added at
 // its ends. The full paths can span the picture while the change is local.
 const isExtension=!ground&&!layers.length&&changed.length>0&&changed.length<=8&&
  plan.paths.length===source.paths.length&&changed.join()===prior.join()&&
  changed.every(id=>{
    const i=id-1,before=source.paths[i],after=plan.paths[i],style=plan.styles?.[i];
    if(!style||style.closed||style.fill||JSON.stringify(style)!==JSON.stringify(source.styles?.[i])||after.length<=before.length)return false;
    return [0,after.length-before.length].some(start=>before.every(([x,y],p)=>x===after[start+p][0]&&y===after[start+p][1]));
  });
 const all=[...shapes(plan,changed,w,h),...shapes(source,prior,w,h)];
 const area=(Math.max(...all.map(q=>q.r))-Math.min(...all.map(q=>q.l)))*
  (Math.max(...all.map(q=>q.b))-Math.min(...all.map(q=>q.t)))/(w*h);
 const across=area>.36&&all.length>=4||area>.6||changed.length+prior.length>16||source.ground!==plan.ground;
 const groups=pairedMarks(plan,changed,w,h);
 const focus=groups.length?groups.flat():changed.filter(id=>{
   const [q]=shapes(plan,[id],w,h);
   return q.dx*q.dy<w*h*.18;
 });
 const recommendation=across?'composition':'region';
 // Only carry protected numbers to this drawing when the two versions
 // still contain the same path. Deleting an earlier path can renumber it.
 const named=plan.guideRevision&&namedScope(plan.guideRevision.note||'');
 const blocked=(named?.blocked||[]).flatMap(id=>{
   const key=previous[id-1];
   if(!key||current.indexOf(key)!==current.lastIndexOf(key))return [];
   const j=current.indexOf(key);
   return j>=0?[j+1]:[];
 });
 if(isExtension&&!across){
   const padding=Math.round(Math.min(10,Math.max(2,...all.map(q=>q.s.width*.36))));
   return {recommendation:'region',changed,prior,focus,groups,blocked,extension:padding,spread:Math.round(area*1000)/1000,
     explanation:'Only the ends of existing lines changed. Preview a selection around the new segments to protect the rest of this draft.'};
 }
 return {recommendation,changed,prior,focus,groups,blocked,...(layers.length&&!ground?{layers}:{}),spread:Math.round(area*1000)/1000,
    explanation:across?'Changes span several parts of the drawing. Render the full composition to check their spacing.'+
     (focus.length?' You can then refine the revised marks in a separate selection.':''):
     layers.length?'Review the edited paths and any changes in their overlap before rendering.':
     'The drawing change is localized. A selection covering the original and revised positions can protect the surrounding pixels.'};
}
export function scopeAfter(d){
 if(!d?.plan||d.appliedMask||d.mode==='color'||d.record?.edgeSource==='reference'||d.record?.controlNetActive===false)return;
 const r=d.scope||scopeFor(d.plan,d.plan.guideRevision?.before,d.map.width,d.map.height);
 if(!r?.focus?.length)return;
 return {kind:'guide',ids:r.focus,prior:[],blocked:r.blocked,groups:r.groups,stage:'after',
  explanation:(r.groups.length?'Selected '+r.groups.length+' groups of paired strokes':'Selected revised paths')+
    ' from the current drawing. Compare the overlay with the rendered marks before adjusting it.'};
}
export function scopeBefore(r){
 if(!r)return;
 if(r.extension)return {kind:'guide',ids:r.changed,prior:r.prior,stage:'before',groups:[],blocked:r.blocked,extension:r.extension,
   explanation:'The selection follows the new segments with a '+r.extension+' px margin. Check the junctions with the existing strokes.'};
 if(r.layers?.length){
   const precise=!r.changed.length&&!r.prior.length;
   return {kind:'guide',ids:r.changed,prior:r.prior,blocked:r.blocked,stage:'before',groups:[],layers:r.layers,precise,
    explanation:precise?'Only the visible changes in layer order are selected. Expand the selection if the painted edges extend beyond it.':
      'The selection includes the edited paths and the areas where the visible layer order changed.'};
 }
 return {kind:'guide',ids:r.changed,prior:r.prior,blocked:r.blocked,stage:'before',groups:[],
   explanation:'The selection includes both the old and new positions of the edited paths. Check the boundary before rendering.'};
}
function drawPaths(ctx,plan,ids,w,h,padding,ink){
 if(!ids?.length||!plan)return;
 ctx.lineJoin=ctx.lineCap='round';
 for(const {p,s} of shapes(plan,ids,w,h)){
  const path=new Path2D(s.smooth?lineD(p,w,h):'M '+p.map(([x,y])=>[x*w,y*h].join(' ')).join(' L '));
  if(s.closed)path.closePath();
  if(s.fill){ctx.fillStyle=ink||s.fill;ctx.fill(path)}
  if(s.width+padding*2>0){ctx.strokeStyle=ink||s.stroke;ctx.lineWidth=s.width+padding*2;ctx.stroke(path)}
 }
}
// Draw both guides at exactly the mask resolution. An occluded crossing or
// a move past disjoint paths contributes no selected pixels.
function layerDifference(plan,previous,w,h){
 function frame(p){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=/^#([a-f\d]{2})\1\1$/i.test(p.ground)?p.ground:'#ffffff';
  ctx.fillRect(0,0,w,h);drawPaths(ctx,p,p.paths.map((_,i)=>i+1),w,h,0,null);
  return new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer);
 }
 const before=frame(previous),after=frame(plan),bits=new Uint8Array(w*h);
 for(let i=0;i<bits.length;i++)if(before[i]!==after[i])bits[i]=255;
 return bits;
}
// Keep individual groups separate. A box around all marks would include
// the very negative space that a local redraw is intended to protect.
export function guideMask(spec,plan,previous,w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle='black';ctx.fillRect(0,0,w,h);
 if(spec.geometry==='extension'&&previous){
   const delta=reshape(layerDifference(plan,previous,w,h),w,h,spec.padding,true);
   if(spec.blocked?.length){
     const lock=guideMask({ids:spec.blocked,padding:1},plan,null,w,h);
     for(let i=0;i<delta.length;i++)if(lock[i])delta[i]=0;
   }
   return delta;
 }
 if(spec.geometry==='layers'&&previous){
   const delta=layerDifference(plan,previous,w,h),image=ctx.getImageData(0,0,w,h);
   for(let i=0;i<delta.length;i++)if(delta[i])image.data[4*i]=image.data[4*i+1]=image.data[4*i+2]=255;
   ctx.putImageData(image,0,0);
 }
 if(spec.geometry==='envelope'&&spec.groups?.length){
  for(const group of spec.groups){
   const rows=shapes(plan,group,w,h);
   const boundary=field=>rows.map(r=>r[field]);
   const x=Math.floor(Math.min(...boundary('l'))-spec.padding),y=Math.floor(Math.min(...boundary('t'))-spec.padding);
   ctx.fillStyle='white';
   ctx.fillRect(x,y,Math.ceil(Math.max(...boundary('r'))+spec.padding)-x,Math.ceil(Math.max(...boundary('b'))+spec.padding)-y);
  }
 }else{
  drawPaths(ctx,previous,spec.prior,w,h,spec.padding,'white');
  drawPaths(ctx,plan,spec.ids,w,h,spec.padding,'white');
 }
 drawPaths(ctx,plan,spec.blocked,w,h,1,'black');
 const frame=ctx.getImageData(0,0,w,h),bits=new Uint8Array(w*h);
 for(let i=0;i<bits.length;i++)bits[i]=frame.data[4*i];
 return bits;
}
export function pathRadius(spec,plan,w,h){
 const lines=shapes(plan,spec.ids,w,h).filter(q=>!q.s.fill);
 const wide=lines.length?Math.max(...lines.map(l=>l.s.width)):0;
 if(spec.precise)return 0;
 return clamp(Math.round(Math.max(Math.min(w,h)*.012,wide*1.25)),2,Math.round(Math.min(w,h)*.05));
}
export function activePathIds(text,plan){
 const scope=namedScope(text);
 if(scope.unclear||!scope.ids.length||[...scope.ids,...scope.blocked].some(n=>n<1||n>plan.paths.length)||scope.ids.some(n=>scope.blocked.includes(n)))return;
 return {kind:'guide',ids:scope.ids,prior:[],blocked:scope.blocked,stage:'named',groups:[],
  explanation:'The selection follows the numbered paths in your note. Review the overlay against the rendered image.'};
}
// A selection suggested from color is evidence about pixels. It does not
// establish what object those pixels represent.
const colors=[
 ['teal',/\b(?:teal|turquoise|blue[- ]green|cyan)\b|青绿|蓝绿|青色|湖蓝/i,155,230],
 ['green',/\b(?:greens?|olive|sage)\b|绿|綠/i,121,155],
 ['blue',/\b(?:blues?|navy)\b|蓝|藍/i,230,305],
 ['violet',/\b(?:purple|violet|lavender)\b|紫/i,305,335],
 ['pink',/\b(?:pink|magenta|rose)\b|粉|洋红/i,335,20],
 ['red',/\breds?\b|红|紅/i,20,52],
 ['orange',/\b(?:orange|ochre|rust|brown)\b|橙|褐|棕|赭/i,52,83],
 ['yellow',/\b(?:yellow|gold|golden)\b|黄|黃/i,83,121],
 ['white',/\b(?:white|ivory|off-white)\b|乳白|白色|白[线花]|白的/i],
 ['black',/\bblack\b|黑/i],
 ['gray',/\bgr[ae]y\b|灰/i]
];
export function hueNames(s){
 const found=[];
 for(const [name,re] of colors)if(re.test(s)){
   found.push(name);
   if(name==='teal')s=s.replace(/青绿|蓝绿|blue[- ]green/ig,'');
 }
 return unique(found);
}
// One slider preview can only operate on one selection. Distinct targets
// in independent clauses must be reviewed separately.
export function differentTargets(text){
 const clauses=String(text||'').split(/[，,。;；!！\n·]|\band\b|以及|同时/i)
   .filter(t=>/(?:亮度|明度|提高|增加|减小|降低|提亮|压暗|调暗|调亮|变亮|变暗|色相|彩度|饱和|纯度|\b(?:lightness|brightness|decrease|reduce|increase|raise|lighten|brighten|darken|darker|lighter|hue|chroma|saturation|desaturate)\b)/i.test(t));
 if(clauses.length<2)return false;
 const signatures=clauses.map(t=>{
   const names=hueNames(t);
   const area=t.toLowerCase().replace(/\blower(?=\s+(?:the |its )?(?:saturation|lightness|brightness|chroma|hue)\b)/g,'reduce')
     .match(/\b(?:right|left|top|upper|bottom|lower|center|centre|middle)\b|[左右][上下]?|上方|下方|上半|下半|中[间央部]/g)||[];
   const ids=namedScope(t).ids;
   return names.length+area.length+ids.length?[...names,...area,...ids].join('-'):'';
 });
 return new Set(signatures.filter(Boolean)).size>1;
}
export function protectionIds(text,plan){
 if(!plan?.paths?.length)return [];
 return namedScope(text).blocked.filter(k=>k>0&&k<=plan.paths.length);
}
export function describedStrokes(text,plan,index,w,h){
 if(!index||!plan||!w||!h)return;
 const scope=namedScope(text);
 if(scope.unclear||scope.ids.length||!scope.active)return;
 const s=scope.active.replace(/\blower(?=\s+(?:the |its )?(?:lightness|brightness|chroma|saturation|hue)\b)/ig,'reduce')
     .replace(/[+-]?\d+\s*(?:l\*|°|%|degrees?|lightness units?)/gi,'');
 // A guide identifies shape and value only. Chromatic descriptions refer
 // to the rendered image and must not select a gray path on color alone.
 if(!/(?:线条|黑线|白线|横线|竖线|曲线|排线|直线|水平线|斜线|弧线|笔触|笔画|\b(?:strokes?|lines?|dashes|marks?|curves?|arcs?)\b)/i.test(s)||
    hueNames(s).some(k=>k!=='white'&&k!=='black'))return;
 const ids=identifyStrokes(s,index,w,h);
 if(!ids?.length||ids.some(k=>scope.blocked.includes(k)))return;
 return {kind:'guide',ids,prior:[],blocked:protectionIds(text,plan),stage:'description',groups:[],
  explanation:'The position and shape in your note match '+(ids.length===1?'path ':'paths ')+ids.join(', ')+
   ' in the drawing. Check the selection on the rendered draft. The marks may differ.'};
}
// A shape that cannot be located is not equivalent to every pixel of its
// color. Preserve the distinction between a local mark and a color range.
export function needsSpecificBoundary(text){
 return /(?:线条|笔触|笔画|排线|轮廓|路径|横线|竖线|黑线|白线|斜线|曲线|弧线|花瓣|花朵|叶片|叶子|花蕊|鱼身|鱼尾|窗框|边缘|[一二两三四五六七八九十这那\d]+[条根朵片个]|\b(?:paths?|strokes?|marks?|lines?|curves?|arcs?|hatch(?:ing)?|edges?|outlines?|dashes|petals?|flowers?|leaves|leaf|stems?|fins?|fish|faces?|window frames?|single|one|two|three|four|five|six|seven|eight|nine|ten)\b)/i.test(text);
}
export function colorInNote(text,protect=''){
 if(needsSpecificBoundary(text)||differentTargets(text))return;
 const phrase=text.replace(/\blower(?=\s+(?:(?:just|only|the|their|its)\s+)*(?:lightness|brightness|chroma|saturation|value|hue)\b)/gi,'reduce').replace(/\b(?:towards?|to|into|more like)\s+(?:a\s+)?(?:deeper |lighter |more )?\w+\s*$/i,'')
   .replace(/(?:改成|变成|调成|换成|更偏|偏向|转为).{1,8}$/,'');
 const names=hueNames(phrase);
 if(names.length!==1||hueNames(protect).includes(names[0])||
    /(?:add|introduce|paint in|place|draw a|bring back|restore|increase the amount of)\b|添加|点缀|加上|补上|画上|恢复/i.test(text))return;
 const left=/\bleft\b|左/i.test(phrase),right=/\bright\b|右/i.test(phrase);
 const top=/\b(?:upper|top)\b|上方|左上|右上|上半|上面|顶部|上边/i.test(phrase);
 const bottom=/\b(?:lower|bottom)\b|下方|左下|右下|下半|下面|底部|下边/i.test(phrase);
 const center=/\b(?:center|centre|middle|central)\b|中[央间部心]/i.test(phrase);
 if(left&&right||top&&bottom||center&&(left||right||top||bottom))return;
 const side=[top?'upper':bottom?'lower':'',left?'left':right?'right':center?'center':''].filter(Boolean).join(' ');
 const name=names[0];
 return {kind:'color',name,side,explanation:'Selected '+name+' pixels'+(side?' in the '+side+' area':'')+' by measured color. Check which marks are included.'};
}
export function colorMask({width:w,height:h,values:v},{name,side}){
 const [,,lo,hi]=colors.find(c=>c[0]===name);
 const bits=new Uint8Array(w*h);
 const left=side.includes('left'),right=side.includes('right'),top=side.includes('upper'),bottom=side.includes('lower'),center=side==='center';
 for(let i=0;i<bits.length;i++){
  const x=(i%w+.5)/w,y=(Math.floor(i/w)+.5)/h;
  if(left&&x>=.5||right&&x<.5||top&&y>=.5||bottom&&y<.5||center&&(Math.abs(x-.5)>1/6||Math.abs(y-.5)>1/6))continue;
  const l=v[3*i],a=v[3*i+1],b=v[3*i+2],c=Math.hypot(a,b);
  const hue=(Math.atan2(b,a)*180/Math.PI+360)%360;
  const match=name==='white'?l>=80&&c<22:name==='black'?l<22&&c<18:name==='gray'?c<12&&l>=22&&l<80:
   c>=12&&(lo>hi?hue>=lo||hue<hi:hue>=lo&&hue<hi);
  if(match)bits[i]=255;
 }
 return bits;
}

// Match explicit changes, never infer a numeric setting from a path number,
// a composition percentage or a qualitative description.
export function requestedAdjustments(input){
 const text=String(input||'').replace(/％/g,'%').replace(/[−–]/g,'-');
 const out={};
 if(differentTargets(text))return out;
 const rules=[
  ['lightness',/明度|亮度|压暗|提亮|调亮|调暗|lighten|darken|lightness|brightness|brighten|\bl\*/i,/([+-]?\s*\d{1,3})\s*(?:L\*|明度单位|亮度单位|lightness units?)/i,40],
  ['chroma',/饱和|彩度|纯度|\b(?:chroma|saturation|desaturate)\b/i,/([+-]?\s*\d{1,3})\s*%/,100],
  ['hue',/色相|\bhue\b/i,/([+-]?\s*\d{1,3})\s*(?:°|度|degrees?)/i,180]
 ];
 const ambiguous=new Set();
 for(const clause of text.split(/[，,。;；!！\n·]|\band\b|(?:以及|同时)/i)){
  if(/\d\.\d|\b(?:keep|avoid|not|never|without|don['’]t|from|between|unchanged)\b|保留|不变|别|不要|保持|不用|不改|(?:调|改|降|增|升|提|减|设|变)至|设为|调到|调为|变成|改成|\bto\s*[+-]?\d/i.test(clause))continue;
  for(const [key,pattern,units,max] of rules){
   if(!pattern.test(clause))continue;
   const hit=clause.match(units)||clause.match(key==='lightness'?/(?:L\*|明度|亮度)\s*([+-]\s*\d+)(?![\d%])/i:/$^/);
   if(!hit||!hit[1])continue;
   const intent=clause.replace(/\blower[-\s]+(?=left|right|half|corner|part|side|quarter|section|edge|area|quadrant|portion|third|end|region|band|center|centre|field|stroke|shape|patch|line)/ig,'');
   const minus=/降低|调低|下降|减|压暗|变暗|调暗|逆时针|减弱|\b(?:decrease|reduce|less|lower|darken|desaturate|counterclockwise)\b/i.test(intent);
   const plus=/提高|增加|提升|升高|提亮|变亮|调亮|调高|(?<!逆)顺时针|\b(?:increase|raise|more|lighten|brighten|clockwise)\b/i.test(intent);
   let amount=Number(hit[1].replace(/\s/g,''));
   if(!Number.isInteger(amount)||Math.abs(amount)>max||!amount||minus&&plus||!minus&&!plus&&!/[+-]/.test(hit[1])||
      minus&&/\+/.test(hit[1])||plus&&amount<0||out[key]!=null){ambiguous.add(key);continue}
   out[key]=minus?-Math.abs(amount):amount;
  }
 }
 for(const key of ambiguous)delete out[key];
 return out;
}
export function requestedBoundary(change){
 if(!/选区|蒙版|遮罩|掩膜|\b(?:mask|selection|selected area)\b/i.test(change))return;
 if(/不要|别|保持|不改|取消|\b(?:not|never|keep|don['’]t|cancel|unchanged)\b/i.test(change))return;
 const invert=/反选|反转|\binvert\b/i.test(change);
 const grow=/扩大|扩展|外扩|扩选|扩张|拓宽|\b(?:expand|grow|enlarge|increase)\b/i.test(change);
 const shrink=/缩小|缩窄|内缩|收缩|\b(?:shrink|reduce|contract)\b/i.test(change);
 if([invert,grow,shrink].filter(Boolean).length!==1)return;
 if(invert)return {tool:'invert'};
 const units=change.match(/(?<![\d.\-])(\d+)\s*(?:像素|px|pixels?)/i);
 if(!units||+units[1]<1||+units[1]>32||/\bto \d|到\s*\d|为\s*\d/.test(change))return;
 return {tool:grow?'grow':'shrink',radius:+units[1]};
}
function pathGeometry(plan,w,h){
 return shapes(plan,plan.paths.map((_,i)=>i+1),w,h).map(({id,p,s})=>{
  const d=new Path2D(s.smooth?lineD(p,w,h):'M '+p.map(([x,y])=>[x*w,y*h].join(' ')).join(' L '));
  if(s.closed)d.closePath();
  return {d,id,s};
 });
}
export function showGuide(ctx,plan,w,h,scale){
 ctx.save();ctx.lineCap=ctx.lineJoin='round';
 for(const {d,s} of pathGeometry(plan,w,h)){
  ctx.strokeStyle='rgba(255,255,255,.83)';ctx.lineWidth=3*scale;ctx.stroke(d);
  ctx.strokeStyle=s.fill?'#175956':'#702535';ctx.lineWidth=1.3*scale;ctx.stroke(d);
 }
 ctx.restore();
}
export function hitPath(ctx,plan,w,h,point,scale){
 ctx.save();ctx.lineCap=ctx.lineJoin='round';
 const shapes=pathGeometry(plan,w,h).reverse();
 let best=null;
 for(const {d,id,s} of shapes){
  ctx.lineWidth=Math.max(s.width,scale*6);
  if(ctx.isPointInStroke(d,...point)){best=id;break}
  if(!best&&s.fill&&ctx.isPointInPath(d,...point))best=id;
 }
 ctx.restore();return best;
}
