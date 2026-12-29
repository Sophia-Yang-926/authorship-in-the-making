// Drawing proposals, in the artist's coordinate system. No artwork identifiers,
// seed values or saved guides are inputs. A change is returned as a candidate
// for inspection. Nothing is written into a session from this module.
import {namedScope} from './guide-scope.mjs?v=research8-wb23';
import {placePlanes} from './plane-guidance.mjs?v=research5';
import {strokeSamples,nearbySample,sampleAxis} from './brush-samples.mjs?v=research5';
import {cleanStyles} from './path-editor.mjs?v=research3';

const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
const round=n=>Math.round(n*100000)/100000;
const point=(x,y)=>[round(clamp(x)),round(clamp(y))];
const tone=s=>Math.round(.2126*parseInt(s.slice(1,3),16)+.7152*parseInt(s.slice(3,5),16)+.0722*parseInt(s.slice(5,7),16));
const gray=n=>'#'+Math.round(clamp(n,0,255)).toString(16).padStart(2,'0').repeat(3);
const style=(stroke,width)=>({closed:false,stroke,fill:null,width:clamp(Math.round(width*10)/10,1,32),smooth:false});
const extent=(a,i)=>[Math.min(...a.map(p=>p[i])),Math.max(...a.map(p=>p[i]))];
function box(points){
 const [l,r]=extent(points,0),[t,b]=extent(points,1);
 return {l,r,t,b,x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t};
}
const fit=(p,q)=>Math.hypot((p.x-q.x)/Math.max(q.w,.055),(p.y-q.y)/Math.max(q.h,.055));
function items(p){
 const styles=cleanStyles(p.styles,p.paths);
 return p.paths.map((path,i)=>{
   const s=styles[i];
   return {i,...box(path),path,s,value:tone(s.fill||s.stroke),ink:!s.fill&&!s.closed};
 });
}
const spots=[
 ['upper left',/左上|(?:upper|top)[\s‐‑–-]*left\b/i,-1,-1],
 ['upper right',/右上|(?:upper|top)[\s‐‑–-]*right\b/i,1,-1],
 ['lower left',/左下|(?:lower|bottom)[\s‐‑–-]*left\b/i,-1,1],
 ['lower right',/右下|(?:lower|bottom)[\s‐‑–-]*right\b/i,1,1],
 ['upper center',/正上方|上方正中|上部中央|(?:top|upper)[\s‐‑–-]*(?:middle|cent(?:er|re))\b/i,0,-1],
 ['lower center',/正下方|下方正中|下部中央|(?:bottom|lower)[\s‐‑–-]*(?:middle|cent(?:er|re))\b/i,0,1],
 ['middle left',/左侧中部|左中|(?:middle|cent(?:er|re))[\s‐‑–-]*left\b/i,-1,0],
 ['middle right',/右侧中部|右中|(?:middle|cent(?:er|re))[\s‐‑–-]*right\b/i,1,0]
];
const negative=/\b(?:no|not|never|remove|avoid|without|except|exclude|stop|omit|don['’]?t)\b|不(?:该|要|希望|想|用|必|再|是)|(?<![分特区辨])别|去掉|取消|移除|禁止|避免|删/i;
const clauses=t=>t.split(/[;。！？!?；.\n]|\bbut\b|但是|而是/i).map(x=>x.trim()).filter(Boolean);
const positive=t=>clauses(t).map(x=>x.split(/，|,/).filter(c=>!negative.test(c)).join(', ')).join('. ');
const primaryAxis=t=>{
 const s=t.replace(/\b(?:horizontal|vertical)\s+(?:abstract |still life |figurative )?(?:painting|picture|canvas|drawing)\b/gi,'').replace(/\b(?:horizontal|vertical)\s+(?:exploration|proposals?|direction of exploration|painting|canvas|format|frame|composition|study|research)\b|[横纵]向(?:探索|研究|构图|画幅|提案)/gi,'');
 const related=clauses(s).filter(v=>/\b(?:pair\w*|wavy|waves?|long|wide|broad|ris(?:e|ing)|thick|twin|ribbons?|impasto|curv\w*|parallel)\b|粗|厚|宽|波浪|起伏|成对|并行|并排|弯|两条/i.test(v));
 for(const row of related){
   const m=row.match(/\b(?:vertical(?:ly)?|horizontal(?:ly)?|upright|top to bottom|left to right|ris(?:e|ing))\b|[竖纵横][向着直]|垂直|自上而下|沿水平方向|水平|上下延伸/i);
   if(m)return /horizontal|left to right|横|水平/i.test(m[0])?'x':'y';
 }
 return '';
};
export function pairedNote(note,prompt=''){return pairedRequest(String(note),String(prompt))}
function pairedRequest(note,prompt){
 // An explicit objection outweighs an older rendering prompt. Do not translate
 // a label for an exploration direction into a physical stroke direction.
 const mark=/\b(?:brush\s*strokes?|marks?|ribbons?|traces?|lines?|bands?|streaks?|impasto|curves?|strokes?)\b|笔触|色带|粗线|曲线|线条|两条|笔画|线对/i;
 const pair=/\b(?:pairs?|paired|parallel|twin|side by side|alongside|run together)\b|并排|并行|平行|成对|一对|双线|两条/i;
 const wave=/\b(?:wavy|wav(?:e|ing|es)|sinuous|meander\w*|undulat\w*|serpentine|winds?|bends?|zigzag\w*|s[- ]?curves?)\b|起伏|波[浪动]|蜿蜒|曲折|弯曲|蛇形|交错弯/i;
 const broad=/\b(?:bold|broad|wide|thick|heavy|widen|impasto|ribbons?)\b|加粗|粗|厚|宽/i;
 const crossing=/\b(?:cross\w*|intersect\w*|through|cut across|traverse)\b|穿过|穿越|交叉|贯穿|横穿|相交|交汇/i;
 const protect=/\b(?:unchanged|intact|as (?:they|it) (?:is|are)|leave .{0,20} alone|preserve the (?:existing|current) (?:pair|strokes?|marks?))\b|保持原样|别动|不动|不改|原封不动|仅调色|只改颜色/i;
 const safe=t=>clauses(t).some(x=>(negative.test(x)&&pair.test(x)&&!/(?:not a|不[是要])(?:blob|块|团)/i.test(x))||protect.test(x)&&mark.test(x));
 // References to unchanged marks are not requests to redraw them.
 const scope=namedScope(note);
 const regions=spots.filter(([,re])=>re.test(scope.active));
 const targets=clauses(note).filter(c=>{
   const here=spots.filter(([,re])=>re.test(c));
   return !regions.length||!here.length||here.some(r=>regions.includes(r));
 }).join(". ");
 if(clauses(targets).some(c=>/(?:leave|keep|preserve|retain|protect) (?:the |my |those |these |both )?(?:two |current |existing )?(?:.{0,24})(?:pair|parallel|wavy strokes)|(?:保留|保持|维持|保护).{0,16}(?:成对|一对|这个笔触|这组笔触|并行|两条|平行|双线|双笔触)/i.test(c)&&!/(?:reshape|lengthen|replace|extend|redraw|重新|改成|拉长|延长)/i.test(c)))return;
 const vetoExtras=clauses(note).some(c=>negative.test(c)&&/(?:add|introduce|hatch|new (?:forms?|strokes?)|变动色块|添加|加[入上]?(?:其他|别的|色[块面]|线)|增加|排线)/i.test(c))||
  /(?:only|just) (?:change |adjust |edit )?(?:the |these )?(?:two|pair|strokes?|marks?|lines?)\b|只改.{0,14}(?:线条|笔触)/i.test(note);
 const a=positive(note),b=positive(prompt);
 if(/(?:只|仅)(?:想|需|要)?(?:改变|调节|调整|控制|修改|改)(?:其|画面|整体|全图|这幅画的)?(?:明度|颜色|色调|色相|纯度|色彩)|(?:only|just) (?:adjust|edit|change) (?:the )?(?:colou?r|hue|lightness|luminance|value|saturation|chroma)\b/i.test(note))return;
 if(safe(targets)||!pair.test(a)||!mark.test(a)||!(wave.test(a)||broad.test(a)))return;
 let axis=primaryAxis(a)||primaryAxis(b);
 // Keep locations in preservation clauses out of the requested region.
 const restricted=spots.some(([,re])=>re.test(note)&&!re.test(scope.active))||
   /(?:其[他余]|别的|剩下).{0,11}(?:不动|保留|不改|保持|别动)|\b(?:other|remaining|rest of|everything else)\b.{0,28}\b(?:fixed|untouched|as (?:is|they are)|unchanged|intact|alone)\b/i.test(note);
 if(!regions.length&&restricted&&!/(?:on|in|at) (?:the )?(?:top|bottom|right|left)\b|上方|下方|上边|下边|左侧|右侧/i.test(scope.active))return;
 const broadRegions=[
   [/\b(?:at|on|along|in|across|near) (?:the )?(?:top|upper)(?: side| half)?\b|上方|上半|上边/i,'y',-1],
   [/\b(?:at|on|along|in|across|near) (?:the )?(?:bottom|lower)(?: side| half)?\b|下方|下半|下边/i,'y',1],
   [/\b(?:at|on|along|in|across|near) (?:the )?left(?: side| half)?\b|左边|左侧/i,'x',-1],
   [/\b(?:at|on|along|in|across|near) (?:the )?right(?: side| half)?\b|右边|右侧/i,'x',1]
 ];
 const sides=regions.length?[]:broadRegions.filter(([re])=>re.test(scope.active));
 const limited=restricted||sides.length>0||/\b(?:only|just)\s+(?:at|on|along|in|the|this|these|those)\b|仅(?:在|把|改)|只(?:把|调整|改动)/i.test(scope.active);
 const spans=clauses(note+' . '+prompt).filter(x=>crossing.test(x)&&/thin|fine|narrow|少|细|短/i.test(x));
 if(!axis&&spans.length){
   const x=spans.some(x=>/横|水平|\bhorizontal\w*/i.test(x)),y=spans.some(x=>/竖|纵|垂直|\bvertical\w*/i.test(x));
   if(x!==y)axis=x?'y':'x';
 }
 const perpendicular=spans.some(x=>axis==='y'?/横|水平|\bhorizontal\w*/i.test(x):/竖|纵|垂直|\bvertical\w*/i.test(x));
 const twoTone=/白|亮|浅色|\b(?:light|white|pale|cream|ivory|bright|silver|yellow)\b/i.test(a+' '+b)&&/褐|黑|暗|棕|深色|\b(?:brown|dark|black|navy|umber|charcoal|indigo)\b/i.test(a+' '+b);
 const number=/(?:([一两二三四五六七八]|\d+)\s*(?:组|对)|\b(one|two|three|four|five|six|seven|eight|\d+)\s+(?:pairs?|groups?)\b)/i;
 const target=scope.active.match(number);
 const count=target||b.match(number);
 const n=count?.[1]||count?.[2]?.toLowerCase();
 const names={'一':1,one:1,'两':2,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8};
 // The latest note overrides older prompt descriptions of unoccupied space.
 const painterOpen=/中(?:心|间|部|央).{0,12}(?:留|空|疏|开)|(?:空|留).{0,10}(?:中心|中间|中部)|(?:open|clear|empty|unoccupied) (?:the |a |an )?(?:cent(?:re|er|ral)|middle)|(?:center|centre|middle|central).{0,18}(?:open|clear|empty|unoccupied)/i.test(a);
 const paintOnly=/只在.{0,12}(穿过|横穿|相交|相接|交叠)|仅在.{0,12}(穿过|横穿|相交)|only (?:over|across|when|within|where|on|inside)|(?:cross|intersect).{0,18}only/i.test(note);
 const open=/中(?:心|间|部|央).{0,12}(?:留|空|疏|开)|(?:空|留).{0,10}(?:中心|中间|中部)|cent(?:re|er|ral)|middle/i.test(a+' '+b)&&/空|开|疏|留|open|clear|empty|gap/i.test(a+' '+b);
 const groupCount=n?Number(n)||names[n]:undefined;
 const stated=target&&groupCount;
 // "A pair" can apply to each of several specified places. It never
 // means all pairs when the artist did not identify a place.
 const singular=/\b(?:a|this|that|the) (?:adjacent |single |one )?pair\b|这对|这组|一对|那一组|(?:一深一浅|深浅).{0,6}两条/i.test(scope.active);
 const expected=stated||(singular&&regions.length<2?1:undefined);
 return {axis,regions,sides,expected,open,painterOpen,paintOnly,vetoExtras:vetoExtras||limited,count:groupCount,wavy:wave.test(a+' '+b),wide:broad.test(a+' '+b),twoTone,
  crossing:perpendicular&&spans.length>0,layers:/(?:贴着|层叠|叠加|交叠|层次|色面|色块|穿过|色域|\b(?:layers?|overlap\w*|planes?|fields?|patches|over|across|against)\b)/i.test(a),
  long:/拉长|延长|长[笔线条]|延伸|\blong(?:er)?\b|\bextend/i.test(a+' '+b),
  uneven:/不同|疏密|不齐|不规则|错落|有停顿|节奏|uneven|irregular|unequal|var(?:y|ied|ying)|stagger/i.test(note+' '+prompt)};
}
function inSpot(q,region){
 const within=(v,s)=>s<0?v<.47:s>0?v>.53:v>=.34&&v<=.66;
 return within(q.x,region[2])&&within(q.y,region[3]);
}
function markGroups(rows,req,w,h){
 // Discover pairs spatially. The two strokes need not be adjacent in layer order.
 const scale=Math.min(w,h);
 const stripes=rows.filter(r=>r.ink&&r.s.width>=(req.wide?Math.max(3,scale*.006):1)&&Math.max(r.w*w,r.h*h)>=scale*.04);
 const patches=rows.filter(p=>p.s.fill&&p.w*p.h>.002&&p.w*p.h<.29&&Math.min(p.w*w,p.h*h)>.038*scale);
 const choices=[];
 for(const a of stripes)for(const b of stripes){
  if(b.i<=a.i||req.twoTone&&Math.abs(a.value-b.value)<65)continue;
  const u=box([...a.path,...b.path]);
  const sep=Math.hypot((a.x-b.x)*w,(a.y-b.y)*h);
  const longest=Math.max(a.w*w,a.h*h,b.w*w,b.h*h);
  if(sep>Math.max(.115*scale,.7*longest)||Math.hypot(a.w*w,a.h*h)>3.8*Math.hypot(b.w*w,b.h*h)||Math.hypot(b.w*w,b.h*h)>3.8*Math.hypot(a.w*w,a.h*h))continue;
  const patch=patches.filter(p=>fit(u,p)<.93).sort((p,q)=>fit(u,p)-fit(u,q))[0];
  const rect=patch||u;
  if(req.sides?.some(([,k,s])=>(rect[k]-.5)*s<.03))continue;
  const score=(patch?1-.45*fit(u,patch):0)+Math.min(1,Math.abs(a.value-b.value)/150)+1-sep/scale;
  choices.push({a,b,patch,rect,score});
 }
 choices.sort((a,b)=>b.score-a.score);
 const groups=[],used=new Set();
 const take=q=>{groups.push(q);used.add(q.a.i);used.add(q.b.i);if(q.patch)used.add(q.patch.i)};
 const valid=q=>!used.has(q.a.i)&&!used.has(q.b.i)&&!used.has(q.patch?.i);
 if(req.regions.length){
  for(const spot of req.regions){const q=choices.find(t=>valid(t)&&inSpot(t.rect,spot));if(q)take(q)}
 }else{
  for(const q of choices)if(valid(q)&&groups.length<6)take(q);
 }
 return groups;
}
// Expose only candidate group evidence, never an edit or a quality score.
// Evaluate the full drawing, independent of positions named in the prompt.
// This also detects crossing strokes with a shared bounding box.
export function inspectPairCount(plan,prompt,size){
 if(!plan?.styles||!plan.paths?.length||plan.paths.length>64||!size?.every(v=>v>0))return;
 const req=pairedNote(prompt||'');
 if(!req?.expected||req.expected>6||!req.axis||req.expected!==req.count||!req.twoTone||
    !/\b(?:pairs?|paired)\b/i.test(prompt)||/\b(?:about|approximate(?:ly)?|at most|at least|up to|no more than|one or|two or|variable|several|roughly)\b/i.test(prompt))return;
 const [w,h]=size;
 const groups=markGroups(items(plan),{...req,regions:[],sides:[]},w,h);
 const axis=req.axis==='x'?0:1;
 const candidates=groups.filter(q=>{
   const spans=[q.a,q.b].map(r=>axis?[r.h*h,r.w*w]:[r.w*w,r.h*h]);
   if(spans.some(([len,breadth])=>len<.06*Math.min(w,h)||len<=breadth*1.3))return false;
   const major=p=>p.path.map(v=>v[axis]);
   const a=major(q.a),b=major(q.b);
   const extent=v=>Math.max(...v)-Math.min(...v);
   const overlap=Math.min(Math.max(...a),Math.max(...b))-Math.max(Math.min(...a),Math.min(...b));
   return overlap/Math.min(extent(a),extent(b))>.55;
 }).map(q=>[q.a.i+1,q.b.i+1]);
 return {count:candidates.length,expected:req.count,axis:req.axis,groups:candidates};
}
function axisFor(q,req,w,h){
 if(req.axis)return req.axis;
 const {a,b}=q;
 if(Math.max(a.w*w,b.w*w)>2*Math.max(a.h*h,b.h*h))return 'x';
 if(Math.max(a.h*h,b.h*h)>2*Math.max(a.w*w,b.w*w))return 'y';
 return '';
}
const along=(axis,x,y)=>axis==='y'?[y,x]:[x,y];
function resizePair(group,req,axis,w,h,version,samples){
 const {a,b,rect:r}=group;
 const [main,side]=along(axis,w,h);
 const scale=Math.min(main,side);
 const [cx,cy]=along(axis,r.x,r.y);
 const [span,breadth]=along(axis,r.w,r.h);
 const [l,rgt]=[a,b].sort((u,v)=>u.value-v.value);
 const sampled=nearbySample(samples,r,axis,1,req.wavy);
 const variation=req.uneven?.94+.12*((r.x+3*r.y)%1):1;
 const base=Math.min(Math.max(.88*span*main,.112*scale),.132*main);
 const rhythm=Math.max(.14*scale,6.5*Math.max(a.s.width,b.s.width));
 const minimum=req.wide&&req.wavy?Math.min(.17*main,Math.max(rhythm,(sampled?.span||0)*.51*main)):0;
 const half=Math.min(main*(Math.min(cx,1-cx)-.033), Math.max(minimum,base*(req.long?1.30:1.06))*(req.uneven?.986+.028*r.x:1));
 // If the layout reduced a gestural mark to a narrow line, estimate
 // the width of its bends from marks in the painter's reference.
 const lateralCue=req.wide&&req.wavy&&sampled?clamp(2*sampled.amp+1.5*sampled.width,.13,.215):.085;
 const band=Math.min(side*(Math.min(cy,1-cy)-.016)*2,Math.max(lateralCue*scale,Math.min(.31*side,breadth*side)));
 if(half<.035*main||band<.04*scale)return;
 const heavy=req.wide?Math.min(.027*scale,.18*band):Math.min(l.s.width,rgt.s.width);
 const gap=Math.min(band*.26,Math.max(.157*band,heavy*1.26,1.3*Math.max(a.s.width,b.s.width)));
 const sweeps=Math.max(3,Math.min(7,Math.round(3+1.08*half/band+.23*(sampled?.turns||2))));
 const newPaths=[];
 const ground=group.patch?.value;
 const hidden=ground!==undefined&&[a,b].some(r=>Math.abs(ground-r.value)<45);
 const adjust=req.twoTone&&(hidden||rgt.value-l.value<142||rgt.value>=224&&l.value>50);
 for(const [j,row] of [l,rgt].entries()){
  const sign=j?1:-1,path=[],n=12*sweeps;
  const phaseX=r.x*w,phaseY=r.y*h;

  const previousSide=along(axis,rgt.x,rgt.y)[1]-along(axis,l.x,l.y)[1];
  const keepSide=Math.abs(previousSide)*side<.105*band?1:Math.sign(previousSide);
  const traveling=sign*keepSide;
  const f=version==='parallel'||version==='coupled'?1:traveling;
  const offsets=sampled?.profile;
  for(let k=0;k<=n;k++){
    const u=k/n;
    const t=version==='coupled'&&req.uneven?u+.042*Math.sin(2*Math.PI*u)+.017*Math.sin(4*Math.PI*u):u;
    const z=t*sweeps*Math.PI;
    const lean=(.5-t)*.025*band+Math.cos(z+.5*cy)*.028*band;
    const alongPx=(2*t-1)*half+sign*Math.min(half*.05,band*.053);
    const observed=offsets?offsets[Math.round(t*(offsets.length-1))]:0;
    // Vary the bend of each stroke, while keeping the endpoints
    // legible as one pair. Each turn uses the same entering tangent.
    const cue=version==='coupled'?u:t;
    const phase=Math.min(sweeps-1,Math.floor(cue*sweeps)),v=cue*sweeps-phase;
    const signOfBend=phase%2?-1:1;
    const knot=i=>band*(i?((i%2?-.031:.031)*f+.07*Math.cos(i-1+phaseX)):0);
    const amp=(.28+.04*Math.cos(phase+phaseX))*(j?1.15:1.24);
    const handle=band*(.052*traveling+signOfBend*amp*f+.085*Math.sin(2*phase+phaseY));
    const lateral=traveling*gap+(req.wavy?(1-v)**2*knot(phase)+2*v*(1-v)*handle+v*v*knot(phase+1):lean)+.035*band*observed;
    path.push(point(...along(axis,cx+alongPx/main,cy+lateral/side)));
  }
  const thickness=req.wide?Math.max(row.s.width,heavy*(j?.94:.57)):row.s.width;
  // A dark mark and its supporting plane can share nearly identical
  // luminance in the generated drawing, hiding that mark from edge guidance.
  // Only change the drawing values. No pigment is added to the color study.
  const ink=adjust?gray(j?Math.max(237,Math.min(row.value,244)):Math.min(row.value,clamp((ground??166)*.22,18,58))):row.s.stroke;
  newPaths.push({index:row.i,path,style:style(ink,thickness),tonal:ink.toLowerCase()!==row.s.stroke.toLowerCase()});
 }
 return newPaths;
}
function changedEnough(q,req,axis,replacements,w,h){
 const length=row=>axis==='x'?row.w*w:row.h*h;
 const cross=row=>axis==='x'?row.h*h:row.w*w;
 const aspect=row=>length(row)/Math.max(1,cross(row));
 const any=[q.a,q.b].some((row,i)=>{
  const next=box(replacements.find(x=>x.index===row.i).path);
  if(replacements.some(p=>p.tonal))return true;
  if(aspect(row)<1.35||length(row)<length(next)*.70)return true;
  if(req.wavy){
   let turns=0,sg=0,prev=row.path[0][axis==='x'?1:0];
   for(const pt of row.path){const v=pt[axis==='x'?1:0];if(Math.abs(v-prev)<.006)continue;let dir=Math.sign(v-prev);if(sg&&sg!==dir)turns++;sg=dir;prev=v}
   if(turns<2)return true;
  }
  return false;
 });
 return any;
}
export function suggestRelations({plan,note='',prompt=plan?.prompt||'',width=768,height=768,version='echo',reference,fields=true,crossings=true,strict=true,fixed=[],shadeLines=true,underTone=true,detailing=true,reviewPrompt=false}={}){
 if(!plan?.paths?.length||plan.paths.length>64||!Number.isFinite(width)||!Number.isFinite(height)||Math.min(width,height)<80)return;
 const req=pairedRequest(String(note).slice(0,600),String(prompt).slice(0,560));
 if(!req)return;
 // The proposal is optional. In a prompt review, cross strokes and the
 // forms beneath them can be checked together or separately.
 if(reviewPrompt&&req.crossing&&req.twoTone)req.layers=true;
 const samples=strokeSamples(reference);
 if(!req.axis)req.axis=sampleAxis(samples);
 const rows=items(plan),groups=markGroups(rows,req,width,height),edits=[];
 if(req.expected&&groups.length!==req.expected&&!(req.expected===1&&groups.length===req.regions.length&&groups.length>1))return;
 for(const group of groups){
  const axis=axisFor(group,req,width,height);if(!axis)continue;
  const strokes=resizePair(group,req,axis,width,height,version,samples);
  if(!strokes||!changedEnough(group,req,axis,strokes,width,height))continue;
  edits.push({group,axis,strokes});
 }
 if(!edits.length||edits.some(e=>e.strokes.some(row=>fixed.includes(row.index+1))))return;
 const paths=plan.paths.slice(),styles=cleanStyles(plan.styles,paths);
 for(const {strokes}of edits)for(const {index,path,style}of strokes){paths[index]=path;styles[index]=style}
 const remove=new Set(),under=[],lines=[],toned=[];
 let hatches=0;
 const axis=edits[0].axis;
 const anchors=edits.map(({group})=>group.rect);
 const occupied=new Set(groups.flatMap(q=>[q.a.i,q.b.i,q.patch?.i]));
 if(strict&&!req.vetoExtras&&req.count&&req.count===req.regions.length&&groups.length===req.count){
  for(const q of markGroups(rows,{...req,regions:[]},width,height)){
   if([q.a.i,q.b.i,q.patch?.i].some(id=>occupied.has(id)))continue;
   if(req.regions.some(region=>inSpot(q.rect,region)))continue;
   if(fixed.includes(q.a.i+1)||fixed.includes(q.b.i+1))continue;
   remove.add(q.a.i);remove.add(q.b.i);
   if(q.patch&&!fixed.includes(q.patch.i+1)&&q.patch.w*q.patch.h<.018&&fit(q.rect,q.patch)<.65)remove.add(q.patch.i);
  }
 }
 // A request for an open interval takes precedence over an earlier
 // prompt that placed isolated connectors in empty space. Never remove
 // general linework on the strength of a broad request for simplification.
 if(strict&&!req.vetoExtras&&req.paintOnly&&req.painterOpen&&req.crossing){
  const marked=rows.filter(p=>p.s.fill&&p.w*p.h>.002&&p.w*p.h<.50&&!remove.has(p.i));
  for(const r of rows){
   if(occupied.has(r.i)||fixed.includes(r.i+1)||!r.ink||r.value>88||r.s.width>.010*Math.min(width,height))continue;
   if(Math.abs(r.x-.5)>.17||Math.abs(r.y-.5)>.14)continue;
   const across=axis==='y'?r.w:r.h,along=axis==='y'?r.h:r.w;
   if(across<along*1.9||across<.06||across>.5)continue;
   if(marked.length&&marked.every(p=>r.l>p.r||r.r<p.l||r.t>p.b||r.b<p.t))remove.add(r.i);
  }
 }
 // A very pale patch behind a white mark can make the line invisible to
 // edge guidance. Adjust only the value of the *drawing*, and only in the
 // optional proof. The source colors and all existing shape boundaries stay fixed.
 if(reference&&fields&&req.layers&&req.twoTone&&!req.vetoExtras&&
    !/(?:keep|leave|preserve|protect|unchanged).{0,32}(?:leaves|shapes?|planes?|patches|value)|(?:保留|不[改动]|保护).{0,10}(?:叶|色[块面]|明度)|(?:叶|色[块面]|明度).{0,10}(?:不动|不改|不变)/i.test(note)){
  for(const {group:{patch},strokes} of edits){
   if(!patch||fixed.includes(patch.i+1)||patch.w*patch.h>.1||toned.includes(patch.i))continue;
   const [lo,hi]=strokes.map(t=>tone(t.style.stroke)).sort((x,y)=>x-y);
   const margin=Math.min(72,Math.floor(.36*(hi-lo)));
   const val=clamp(patch.value,lo+margin,hi-margin);
   if(Math.abs(val-patch.value)<4||Math.abs(val-patch.value)>54)continue;
   const color=gray(val);
   styles[patch.i]={...styles[patch.i],fill:color,...(!styles[patch.i].width?{stroke:color}:{})};
   toned.push(patch.i);
  }
 }
 // Check for collisions against the revised strokes.
 const controls=items({paths,styles}).filter(row=>!remove.has(row.i));
 if(reference&&edits.length&&req.layers&&!req.vetoExtras&&plan.ground){
   const quiet=controls.filter(r=>r.s.fill).reduce((n,r)=>n+r.w*r.h,0)<.38;
   const extras=placePlanes({reference,axis,ground:plan.ground,width,height,groups:edits,anchors,extras:controls,open:req.open,uneven:req.uneven,fields:fields&&quiet,lines:crossings&&req.crossing,capacity:64+remove.size-paths.length,shadeLines,underTone,detailing});
   hatches=extras.strokes||0;under.push(...extras.under);lines.push(...extras.bars);
 }
 for(const index of [...remove].sort((a,b)=>b-a)){paths.splice(index,1);styles.splice(index,1)}
 // Inserting one item at a time reverses the stack and can hide a small
 // shape behind its own background. Respect the proposed paint order.
 paths.unshift(...under.map(row=>row.path));
 styles.unshift(...under.map(row=>row.s));
 for(const row of lines){paths.push(row.path);styles.push(row.s)}
 const changed=edits.map(q=>({from:[q.group.a.i,q.group.b.i],at:q.group.patch?.i,axis:q.axis}));
 const unlocated=req.regions.filter(t=>!groups.some(q=>inSpot(q.rect,t))).map(t=>t[0]);
 return {paths,styles,tonal:edits.some(e=>e.strokes.some(p=>p.tonal)),...(plan.ground?{ground:plan.ground}:{}),changed,unlocated,toned,removed:[...remove],underpaint:under.length,crossings:lines.length-hatches,hatches,req};
}
