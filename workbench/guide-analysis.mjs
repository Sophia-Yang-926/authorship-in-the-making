// The structure estimate compares a painting with its selected study. It works
// in image coordinates, never from titles, paths on disk or stored examples.
import {cueForReading} from './guide-tones.mjs?v=adaptive10';
import {lineConnection,connectionBrief} from './guide-priorities.mjs?v=adaptive10';
import {colorPlate} from './color-lab.mjs?v=adaptive10';
import {measureStudy} from './study-evidence.mjs';
import {parallelMarks} from './study-hatching.mjs';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const round=v=>Math.round(v*1000)/1000;
const distance=(x,y)=>Math.hypot(x[0]-y[0],x[1]-y[1]);
export function samplePlate(im,extent=240) {
 const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
 const c=document.createElement('canvas'),scale=Math.min(1,extent/Math.max(w,h));
 const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
 // Area averaging gives narrow paint marks consistent weight across browser
 // implementations of imageSmoothingQuality. Read in bounded strips.
 const cap=Math.min(h,Math.max(1,Math.floor(524288/w)));
 c.width=w;c.height=cap;
 const g=c.getContext('2d',{willReadFrequently:true});
 const pixels=new Uint8ClampedArray(width*height*4),a=new Float64Array(width*height*4);
 const xs=Int32Array.from({length:w},(_,x)=>Math.floor((x+.5)*width/w));
 for(let start=0;start<h;start+=cap){
  const rows=Math.min(h-start,cap);
  g.fillStyle='#fff';g.fillRect(0,0,w,rows);
  g.drawImage(im,0,-start);
  const rgb=g.getImageData(0,0,w,rows).data;
  for(let y=0,i=0;y<rows;y++){
   const offset=width*Math.floor((y+start+.5)*height/h);
   for(let x=0;x<w;x++,i+=4){
    const p=(offset+xs[x])*4;
    a[p]+=rgb[i];a[p+1]+=rgb[i+1];a[p+2]+=rgb[i+2];a[p+3]++;
   }
  }
 }
 for(let i=0;i<a.length;i+=4){
   const n=a[i+3]||1;
   for(let k=0;k<3;k++)pixels[i+k]=Math.round(a[i+k]/n);
   pixels[i+3]=255;
 }
 return {width,height,data:pixels};
}

// Fraction of horizontal and vertical neighbours with a sustained difference
// across a narrow strip. A soft field and a relief texture should not require
// the same number of paths as a chain of crossing marks.
function contrasts({width:w,height:h,values:v}) {
 let fine=0,coarse=0,changes=0,texture=0,ridges=0;
 const sectors=new Set(),directions=[0,0];
 for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++){
  const i=(y*w+x)*3;
  for(const step of [3,3*w]){
    const j=i+step;
    const delta=(v[i]-v[j])**2+.48*((v[i+1]-v[j+1])**2+(v[i+2]-v[j+2])**2);
    let cross=0,stable=0,reverse=0;
    for(let k=0;k<3;k++){
     const t=i+k,b=v[t-2*step],a=v[t+2*step],factor=k===0?1:.48;
     const left=(b+v[t-3*step]+v[t-4*step])/3,right=(a+v[t+3*step]+v[t+4*step])/3;
     cross+=factor*(left-right)**2;
     stable+=factor*((v[t-4*step]-b)**2+(v[t+4*step]-a)**2);
     reverse+=factor*(v[t]-left)*(v[t]-right);
    }
    if(delta>=100){
     fine++;if(stable>450)texture++;
     if(cross>160&&stable<250){changes++;directions[step===3?0:1]++;sectors.add(Math.floor(x*5/w)+5*Math.floor(y*5/h))}
    }
    if(cross>=256&&stable<230)coarse++;
    if(reverse>290&&stable<180)ridges++;
  }
 }
 const n=Math.max(1,2*(w-8)*(h-8));
 return {fine:fine/n,coarse:coarse/n,changes:changes/n,texture:texture/n,ridges:ridges/n,spread:sectors.size/25,
  axis:directions[0]>(directions[1]*1.65)?'vertical':directions[1]>(directions[0]*1.65)?'horizontal':'mixed'};
}

// Merge close neighbouring colors in order of local contrast. The two-pass
// rule keeps a thin high-contrast mark distinct from a neighbouring plane.
function connected({width:w,height:h,values:v}) {
 const n=w*h,parent=Int32Array.from({length:n},(_,i)=>i),size=new Int32Array(n).fill(1),sum=new Float64Array(v);
 const root=a=>{while(parent[a]!==a){parent[a]=parent[parent[a]];a=parent[a]}return a};
 const bins=Array.from({length:30},()=>[]);
 for(let i=0;i<n;i++)for(const k of [1,w]){
  if(i+k>=n||(k===1&&i%w===w-1))continue;
  let d=0;
  for(let j=0;j<3;j++)d+=(v[i*3+j]-v[(i+k)*3+j])**2;
  if(d<900)bins[Math.floor(Math.sqrt(d))].push(2*i+(k===1?0:1));
 }
 for(const [threshold,small] of [[11,0],[24,Math.max(4,n*.00021)]]){
  for(let bin=0;bin<bins.length;bin++){
   if(bin>threshold)break;
   for(const code of bins[bin]){
    let i=root(code>>1),j=root((code>>1)+(code%2?w:1));
    if(i===j)continue;
    if(size[i]<size[j])[i,j]=[j,i];
    if(small&&size[j]>small)continue;
    let d=0;for(let k=0;k<3;k++)d+=(sum[i*3+k]/size[i]-sum[j*3+k]/size[j])**2;
    if(d>threshold*threshold)continue;
    parent[j]=i;size[i]+=size[j];for(let k=0;k<3;k++)sum[i*3+k]+=sum[j*3+k];
   }
  }
 }
 const labels=Int32Array.from(parent,root),components=new Map();
 for(let i=0;i<n;i++){
  const id=labels[i],area=size[id]/n;if(size[id]<Math.max(8,n*.00038))continue;
  const x=i%w,y=Math.floor(i/w);
  if(!components.has(id))components.set(id,{id,x0:w,y0:h,x1:0,y1:0,area,L:sum[id*3]/size[id],a:sum[id*3+1]/size[id],b:sum[id*3+2]/size[id],ink:0,perimeter:0,contacts:0,first:i});
  const r=components.get(id);
  r.x0=Math.min(x,r.x0);r.y0=Math.min(y,r.y0);r.x1=Math.max(x,r.x1);r.y1=Math.max(y,r.y1);
  for(const j of [x?i-1:-1,x<w-1?i+1:-1,i-w,i+w]){
   if(j<0||j>=n){r.perimeter++;continue}
   if(labels[j]===id)continue;
   r.perimeter++;r.contacts++;
   let d=0;for(let k=0;k<3;k++)d+=(sum[id*3+k]/size[id]-v[j*3+k])**2;
   r.ink+=Math.min(Math.sqrt(d),65);
  }
 }
 const regions=[];
 for(const r of components.values()){
  const {x0,y0,x1,y1}=r,dx=x1+1-x0,dy=y1+1-y0;
  r.box=[x0/w,y0/h,dx/w,dy/h];r.span=Math.max(dx/w,dy/h);
  r.compact=size[r.id]/(dx*dy);r.depth=size[r.id]/Math.max(1,r.perimeter);
  r.fine=r.depth<1.45&&r.span>.045&&r.compact<.66;
  r.contrast=r.ink/Math.max(r.contacts,1);
  r.salience=Math.sqrt(r.area)*Math.min(40,r.contrast)*(1+.3*(1-r.compact));
  r.carrier=r.area>.2&&r.area<.48&&r.span>.72&&x0>1&&x1<w-2&&y0>=1;
  if(!r.carrier&&(r.area>.64||dx/w>.94&&dy/h>.94||r.contrast<10||r.contacts<6))continue;
  if(r.area<.0014&&r.span<.045&&r.contrast<19)continue;
  regions.push(r);
 }
 regions.sort((r,t)=>t.salience-r.salience);
 return {regions,w,h,labels};
}
// Follow only runs that are darker than BOTH sides in the selected
// study. Never insert a default number of hatches at a standard location.
function traceHatches(p,feature){
 if(!feature||feature.score<240)return [];
 const {width:w,height:h,values:v}=p,{x,y,c,s}=feature;
 const edge=Math.min(w,h),period=feature.interval*edge,reach=Math.max(4,edge*feature.span*.5);
 const at=(j,k)=>{
  const a=clamp(Math.round(x*w+c*j+s*k),0,w-1),b=clamp(Math.round(y*h+s*j-c*k),0,h-1);
  return v[3*(b*w+a)];
 };
 const candidates=[];
 for(let k=-period*4;k<=period*4;k+=.5){
  let best,seq=[],strength=0,miss=0;
  const finish=()=>{
   while(seq.at(-1)?.value===0)seq.pop();
   if(seq.length>reach*1.1&&(!best||strength>best.strength))best={strength,seq,k};
   seq=[];strength=0;miss=0;
  };
  for(let j=-Math.ceil(reach*1.65);j<=reach*1.65;j++){
   let value=0,offset=k;
   for(const d of [0,-.5,.5]){
    const m=k+d,a=at(j,m);
    const power=Math.max(0,Math.min(at(j,m-.5*period),at(j,m+.5*period))-a);
    if(power>value&&power>17&&a<55){value=power;offset=m}
   }
   if(value){strength+=value;miss=0}
   else if(seq.length===0)continue;
   else if(++miss>1){finish();continue}
   seq.push({j,offset,value});
  }
  finish();
  if(best)candidates.push(best);
 }
 const accepted=[];
 for(const q of candidates.sort((a,b)=>b.strength-a.strength)){
  if(accepted.some(r=>Math.abs(r.k-q.k)<.68*period)||Math.abs(q.seq[0].j+q.seq.at(-1).j)>2.2*reach)continue;
  if(q.strength/q.seq.length<23)continue;
  accepted.push(q);
 }
 if(accepted.length<3)return [];
 return accepted.map(({seq,k})=>{
  const len=seq.length;
  return [0,Math.floor(len/2),len-1].map(i=>{
   const {j,offset}=seq[i],u=(offset+k)*.5;
   return [clamp(x+(c*j+s*u)/w,0,1),clamp(y+(s*j-c*u)/h,0,1)];
  });
 });
}
// Find small but well-supported landmarks in either figurative or abstract
// paintings. Score repeated *contour evidence* in both images, not object names.
function landmarks(seg,source,flat){
 const signals=plate=>{
  const {width:w,height:h,values:v}=plate,a=new Float32Array(w*h),b=new Float32Array(w*h),strength=new Float32Array(w*h);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x;
   for(const [step,out] of [[1,a],[w,b]]){
    const j=3*(i-step),k=3*(i+step);
    out[i]=Math.hypot(v[j]-v[k],.69*(v[j+1]-v[k+1]),.69*(v[j+2]-v[k+2]));
   }
   strength[i]=Math.min(1,Math.hypot(a[i],b[i])/33);
  }
  const integral=new Float64Array((w+1)*(h+1));
  for(let y=0;y<h;y++){
   let t=0;
   for(let x=0;x<w;x++){
    t+=strength[y*w+x];
    integral[(y+1)*(w+1)+x+1]=t+integral[y*(w+1)+x+1];
   }
  }
  return ([x,y],span)=>{
   const radius=Math.max(2,Math.round(Math.min(w,h)*span));
   const i=Math.round(w*x),j=Math.round(h*y);
   const l=Math.max(0,i-radius),r=Math.min(w,i+radius),u=Math.max(0,j-radius),b=Math.min(h,j+radius);
   const sum=(x,y)=>integral[y*(w+1)+x];
   return (sum(r,b)-sum(l,b)-sum(r,u)+sum(l,u))/((r-l)*(b-u));
  };
 };
 const a=signals(source),b=signals(flat);
 for(const r of seg.regions){
  const p=[r.box[0]+.5*r.box[2],r.box[1]+.5*r.box[3]];
  // Neighbourhoods allow a small shift introduced by the flat translation.
  const tight=Math.min(b(p,.051),a(p,.064)*1.22);
  const field=.5*(b(p,.156)+a(p,.156));
  const focus=clamp(tight/(field+.032)-.7,0,2)*Math.sqrt(tight);
  const colors=Math.hypot(r.a,r.b);
  r.local=round(tight);
  r.focus=round(focus);
  r.accent=round(Math.max(0,Math.min(1,(colors-21)/32))*.55+Math.min(1,Math.abs(r.L-50)/39)*.45);
  r.anchor=round((.15+tight*2.7+focus*1.95+.48*r.accent)*Math.min(1,r.contrast/26)*Math.min(1,r.area/.0016)*Math.min(1,.008/r.area));
 }
}
// An interval of unpainted paper across the complete composition is different
// from a gap inside a cluster. Protect it only when it occurs in both images.
function dividers(art,study){
 function gaps(image,cross){
  const w=cross?image.height:image.width,h=cross?image.width:image.height;
  const bars=[];
  for(let i=1;i<w-1;i++){
   let n=0;
   for(let j=0;j<h;j++){
    const k=4*(cross?i*h+j:j*w+i),p=image.data;
    if(Math.min(p[k],p[k+1],p[k+2])>195&&Math.max(p[k],p[k+1],p[k+2])-Math.min(p[k],p[k+1],p[k+2])<38)n++;
   }
   if(n/h<.945)continue;
   if(bars.at(-1)?.[1]===i)bars.at(-1)[1]=i+1;else bars.push([i,i+1]);
  }
  return bars.filter(([u,v])=>u>w*.075&&v<w*.925&&v-u>1&&(v-u)/w<.061).map(([u,v])=>[u/w,v/w]);
 }
 const found=[];
 for(const axis of [0,1]){
  const original=gaps(art,axis);
  for(const [left,right] of gaps(study,axis)){
   if(original.some(([l,r])=>l<right+.008&&r>left-.008&&Math.abs(l+r-left-right)<.063))found.push({axis,left,right});
  }
 }
 return found.slice(0,4);
}


export function inspectStructure(original,study) {
 const art=colorPlate(original),color=colorPlate(study),source=contrasts(art),flat=contrasts(color);
 const regions=connected(color),main=regions.regions.filter(r=>r.area>=.012).length;
 const secondary=regions.regions.filter(r=>r.area>=.0017&&r.area<.012).length;
 const thin=regions.regions.filter(r=>r.fine).length;
 landmarks(regions,art,color);
 const gutters=dividers(original,study);
 const evidence=measureStudy(study),hatches=parallelMarks(study);
 const runs=traceHatches(color,hatches);
 const summary={linkedMarks:runs.length,panels:gutters.length,main,secondary,thin,areas:regions.regions.length,hatching:!!hatches,marks:evidence.marks,support:evidence.support,
   ...Object.fromEntries(Object.entries(flat).map(([k,v])=>[k,typeof v==='string'?v:round(v)])),
   sourceRidges:round(source.ridges),sourceChanges:round(source.changes),sourceCoarse:round(source.coarse)};
 return {summary,regions,source,flat,hatches,gutters,runs};
}

// New instructions override prior study notes. Look at the verb governing
// each mark, so 'keep the shapes but remove the lines' is unambiguous.
export function linePolicy(...instructions) {
 for(const input of instructions){
  if(!input)continue;
  const s=String(input).toLowerCase().replace(/[’]/g,"'").replace(/\bline[- ]?works?\b/g,'linework')
    .replace(/\b(?:without (?:having to )?(?:losing|removing|erasing|deleting|omitting|dropping|sacrificing|changing)|(?:don't|do not|never) (?:want to |want you to |try to )?(?:lose|sacrifice|erase|remove|delete|drop|change|omit|take out|strip))\b/g,'keep')
    .replace(/\b(?:do not|don't|never) (?:want (?:to (?:see|have|keep) )?|need )(?=(?:(?:the|any|more|these|drawn|visible|added|of|black|white|extra) ){0,4}(?:lines?|linework|outlines?|contours?|strokes?)\b)/g,'remove ')
    .replace(/\b(?:(?:an?|the|all|these|those|my|any) )*(lines?|linework|outlines?|strokes?) (?:can|should|could|must) (?:go|disappear|be (?:removed|erased|deleted|omitted))\b/g,'remove $1')
    .replace(/\b(?:instead of|rather than) (?:outlining|tracing around) (?:them|it|the shapes?)\b/g,'no outlines')
    .replace(/\b(?:instead of|rather than) (?:using |drawing )?(?:the |any |drawn )?(lines?|linework|outlines?)\b/g,'without $1')
    .replace(/\b(?:turn|convert|replace) (?:the |all |my )?(lines?|strokes?|linework) (?:into|with) (?:flat |filled |solid )?(?:colou?r )?(?:fields?|shapes?|blocks?|areas?|planes?)\b/g,'remove $1')
    .replace(/\b(?:only|just) (?:want |need |show |keep |use )?(?:the |my )?(?:flat |solid )?colou?r (?:shapes|fields|planes|blocks) (?!to )/g,'no lines ')
    .replace(/\b(?:only|just) (?:want |need |show |keep |use )?(?:the |my )?(?:flat |solid )?colou?r (?:shapes|fields|planes|blocks)(?=[.,!]|$)/g,'no lines')
    .replace(/\blet (?:all (?:of )?)?(?:the |my )?(lines?|strokes?|outlines?|linework) go\b/g,'remove $1')
    .replace(/\bat all\b/g,'')
    .replace(/\b(?:do not|don't|never)\s+(?:remove|erase|delete|lose|drop|omit|take out|strip)\b/g,'keep')
    .replace(/\b(?:do not|don't|never)\s+(?:include|retain|add|draw|keep|restore|put back)\b/g,'remove')
    .replace(/\b(?:keep|retain|preserve) (?:everything|all) (?:else )?(?:but|except) (?:the )?(lines?|linework|outlines?)\b/g,'remove $1')
    .replace(/\b(?:do not|don't|never) (?:bring|put) (?:the )?(linework|lines?|outlines?) back\b/g,'remove $1')
    .replace(/\b(?:get rid of|leave out|paint over|clear away|dispense with|do away with)\b/g,'remove')
    .replace(/\b(?:all (?:of )?(?:the )?(?:drawn )?(?:lines?|linework|strokes?))\b[,. ]+(?:including|such as)[^.;]*/g,'all lines')
    .replace(/\b(?:take|leave)\s+(?:the |all )?(linework|lines?|outlines?) (?:away|out|off)\b/g,'remove $1')
    .replace(/\b(?:line|outline)[ -]free\b/g,(_,i,original)=>original.slice(i).startsWith('out')?'no outlines':'no lines')
    .replace(/\b(?:only|just) (?:the )?(?:flat )?(?:blocks|fields|shapes) of colou?r\b/g,'no lines');
  const scoped=/\b(?:except|apart from|only (?:on|in|from|at)|just the (?!shapes|fields|flat|colou?rs|lines|linework)|(?:upper|lower|top|bottom)[ -](?:left|right)|inside the|along the|on the (?!whole|entire|image|painting)|from the (?!painting|image|work|study|picture)|some (?:of )?(?:the )?lines?|(?:red|white|black|blue|green|yellow|orange|pink|navy|brown|grey|gray|short|fine|thin|thick|dark|light|extra|stray) (?:lines?|strokes?|linework|outlines?))\b|仅在|只在|局部|除了|保留.{0,5}(?:白|黑|红|绿|深|浅|粗|细)色?线/.test(s);
  // An exception or a local edit must not delete every stroke. Forward
  // the region or style with the full request and let the artist inspect it.
  const marks='(?:lines?|linework|outlines?|contours?|marks?|strokes?|hatching)';
  const restrict=new RegExp('\\b'+marks+'\\s+(?:around|near|beside|inside|behind|above|below|within|at|across|over|under|surrounding|along|between|through|in (?!the (?:whole |entire )?(?:picture|image|work|painting|study)\\b))\\b|\\b(?:reduce|simplify|thin|soften|shorten|weaken|lighten|fade|fewer|less|more|additional|extra|new|some|stray|unwanted|outside|\\d+|one|two|three|four|five)\\s+(?:(?:all|of|the|my|these|visible|dark|black|thin|drawn)\\s+){0,4}'+marks+'\\b');
  if((restrict.test(s)&&!/\bno new lines?\b[^?]{0,36}\bkeep\b/.test(s))||/\b(?:all |the )?(?:lines?|linework|strokes?|outlines?)\b[^.!?]{0,22}\b(?:except|apart from|other than)\b/.test(s))return 'selective';
  if(/(?:去掉|去除|删除|移除|消除|不要)[^。]{0,12}(?:中间|左|右|上方|下方|局部|部分|几条|细线|粗线|白线|黑线)/.test(s)&&/(?:线|笔触|排线|描边)/.test(s))return 'selective';
  const decisions=[];
  for(const part of s.split(/[,，、。;；.!?\n]|\b(?:but|while|instead|yet|then)\b/)){
   const words=part.matchAll(/\b(keep|retain|restore|bring back|preserve|add|allow|show|remove|lose|erase|omit|delete|no|without|free of|eliminate|drop|take out|avoid|strip|discard|clear)\b|(?:删除|去掉|移除|不要|去除|消除|保留|留下|加回)/g);
   const verbs=Array.from(words);
   for(const [i,v] of verbs.entries()){
    const what=part.slice(v.index+v[0].length,Math.min(verbs[i+1]?.index??Infinity,v.index+54));
    const line=/\b(?:linework|lines?|strokes?|drawn marks?)\b|线条|线稿|所有线|笔触/.test(what);
    const outline=/\b(?:outlines?|contours?|borders?)\b|轮廓|描边/.test(what);
    const hatch=/\b(?:hatch(?:es|ing)?|cross[- ]?hatching)\b|排线/.test(what);
    if(!(line||outline||hatch))continue;
    const preserve=/^(?:keep|retain|restore|bring back|preserve|add|allow|show|保留|留下|加回)$/.test(v[0]);
    decisions.push({kind:line?'line':outline?'outline':'hatch',keep:preserve});
   }
  }
  if(!decisions.length)continue;
  if(decisions.every(d=>d.keep)&&!/\b(?:except|apart from|other than)\b/.test(s))return 'preserve';
  if(scoped&&!/\b(?:remove|delete|omit|discard|erase) all (?:the )?(?:drawn )?(?:lines?|linework)\b(?! (?:on|from|in|inside|except|apart))/.test(s))return 'selective';
  const last=decisions.at(-1),other=decisions.filter(x=>x.kind!==last.kind);
  if(other.some(x=>x.keep!==last.keep))return 'selective';
  if(last.keep)return 'preserve';
  if(last.kind==='line'||other.some(x=>x.kind==='line'))return 'planes';
  return last.kind==='outline'?'outline-free':'selective';
 }
 return 'preserve';
}
export function depthFor(summary,notes=[]) {
 const {main,secondary,areas,thin,ridges,coarse,sourceRidges,changes,sourceChanges,hatching,spread}=summary;
 const policy=linePolicy(...notes),planes=policy==='planes',direct=String(notes.find(Boolean)||'').toLowerCase();
 const minimal=/\b(?:very simple|few large|simplify (?:it|everything|the whole|the composition)|minimalist|remove (?:all |the )?(?:small |fine )?details|only (?:two|three|four|five|[1-5]) (?:large )?(?:blocks|shapes|forms))\b|只保留大|极简|简化整个/.test(direct);
 const fewer=/\b(?:less busy|less clutter|more room|simpler|fewer marks)\b|不要太挤|少一点/.test(direct);
 const broad=main+.4*Math.sqrt(secondary)+Math.sqrt(areas)*.37;
 const accents=1.37*Math.sqrt(secondary)+.82*Math.sqrt(thin)+Math.min(4,changes*44);
 const cross=planes?0:Math.min(7,Math.min(ridges,sourceRidges+.012)*103+(hatching?2:0)+Math.min(coarse,.18)*11);
 const raw=1.3+.8*broad+accents+cross+Math.min(2.5,Math.sqrt(sourceChanges)*10)*spread;
 const colorMap=needsColorMap([notes.find(Boolean)||'']);
 const target=clamp(Math.round(minimal?Math.min(raw,9):raw*(fewer?.85:1)),4,53);
 const density=target<=13?'sparse':target<=24?'moderate':'layered';
 const min=clamp(Math.round(target*.68),3,36);
 const max=clamp(Math.round(target*1.24),6,58);
 const structural=!planes&&ridges>=.007&&sourceRidges>=.004;
 const connection=policy==='preserve'&&lineConnection(direct);
 return {target,min,max,policy,density,structural,minimal,planes,colorMap,...(connection?.center?{connection}:{})};
}
function fitText(primary,candidates,limit) {
 let s=primary.trim();
 if(s.length>limit)throw Error('Shorten the instructions before continuing.');
 for(const piece of candidates.filter(Boolean))if(s.length+piece.length+Number(!!s)<=limit)s+=(s?' ':'')+piece;
 return s;
}
// A color-specific move has to remain visible in the proposed guide.
// Palette names alone do not require a placement sketch.
export function needsColorMap(notes) {
 const q=notes.filter(Boolean).join(' ').toLowerCase();
 return /\b(red|maroon|brown|black|grey|gray|olive|ivory|cream|orange|ochre|gold|yellow|lime|green|jade|teal|turquoise|blue|violet|purple|pink|magenta|white)s?\b/.test(q)&&
 /\b(put|swit(?:ch|ching)|rearrange|mov(?:e|ing)|shift|plac(?:e|ing)|distribut(?:e|ing)|center|left|right|above|below|top|bottom|near|toward|towards|further|farther|gap|separat(?:e|ing)|closer|apart|between|beside|cluster|small(?:er)?|larg(?:e|er)|size|reduce|increase|rotate|invert|enlarge|shrink|widen|stretch|scatter|spread|align|upper|lower)\b/.test(q);
}
export function readingRequest(userText,scan,opts){
 const {summary:f}=scan;
 const policy=opts.planes?'Define shapes by adjoining color fields only. No lines or outlines.':
   opts.policy==='outline-free'?'Avoid outlines. Use color changes to define forms. Keep independent marks where appropriate.':'';
 const relation=opts.density==='sparse'?'Preserve large gaps and distinctive silhouettes.':
   'Specify where forms overlap or leave gaps, including smaller shapes.';
 const evidence=cueForReading(scan,opts,userText);
 const strokes=opts.structural&&opts.policy==='preserve'&&!evidence?'Name the colors, widths and roles of strokes crossing fields.':'';
 const cue=f.hatching&&opts.structural&&opts.policy==='preserve'?'Check for parallel marks.':'';
 const connection=opts.policy==='preserve'&&lineConnection(userText);
 return fitText(userText,[policy,connectionBrief(connection),evidence,connection?'Describe the change in the line separately from the gap between shapes.':relation,strokes,cue,'Name the visible change in each title.','Retain the range of light and dark values.'],360);
}
export function proposalLayoutPrompt(prompt){
 // Keep the rendering prompt intact. These instructions apply only to the
 // selected layout and make a color-specific adjustment possible to inspect.
 const rules=[
   'Use closed color fields with distinct silhouettes and the relative sizes in the study. Show each requested hue and its placement. Keep small accents visible.',
   'Use distinct silhouettes. Show each requested color in its intended position.',
   'Keep the requested colors distinct and visible.',''
 ];
 return rules.map(rule=>[prompt,rule].filter(Boolean).join(' ')).find(v=>v.length<=540);
}
export function drawingRequest(brief,notes,scan,opts,plan) {
 const {summary:f}=scan,struct=opts.structural,planes=opts.planes;
 const marks=planes?'No drawn lines. Use only filled planes. Let irregular shared edges, changes in lightness and overlaps describe the shapes.':
   opts.policy==='outline-free'?'Keep the color fields free of perimeter outlines.':
   struct&&opts.policy==='preserve'?'Vary the widths of broken light and dark marks crossing the large fields. Preserve the gaps between them.':'';
 const relationship=plan.direction==='H'?plan.newRole:plan.retained;
 const frame=opts.density==='sparse'?'Keep the composition spare. Preserve its large open areas.':'Preserve irregular turns and overlaps at several scales.';
 const map=opts.colorMap?'Use closed forms for each color group. Show relative sizes, positions and spaces between groups.':'';
 const amount='Aim for about '+opts.target+' paths, following the visible hierarchy.';
 const connection=opts.policy==='preserve'&&lineConnection(notes);
 const link=connectionBrief(connection);
 const prompt=fitText(brief,[link,connection?'':marks,map,relationship&&(plan.direction==='H'?'Show this new role. ':'Preserve this relationship. ')+relationship,frame,amount],540);
 const message=fitText(notes,[link,planes&&marks,map,amount,frame,struct&&!planes&&!connection&&marks,
    f.hatching&&opts.policy==='preserve'&&'Repeat short parallel marks where the study shows them.',
    'Distribute secondary forms across groups. Avoid isolated symbols.'],360);
 return {prompt,message};
}

