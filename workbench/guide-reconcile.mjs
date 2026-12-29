// Check the actual editable shapes, not the number the model was asked for.
// No title, sample identifier, previous render or saved reference enters this step.
import {colorPlacements} from './guide-color-placement.mjs?v=adaptive10';
import {checkConnection} from './guide-connection.mjs?v=adaptive10';
import {bounds,contourFor,signedArea} from './guide-shapes.mjs?v=adaptive10';
import {checkDetail} from './detailed-guide.mjs?v=research3';
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const round=x=>Math.round(x*10000)/10000;
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const grey=x=>'#'+Math.round(clamp(x,10,245)).toString(16).padStart(2,'0').repeat(3);
function tone(c){
 if(!c)return 0;
 return .2126*parseInt(c.slice(1,3),16)+.7152*parseInt(c.slice(3,5),16)+.0722*parseInt(c.slice(5,7),16);
}
function parts(g){
 return g.paths.map((p,i)=>{
  const s=g.styles?.[i]||{stroke:'#111111',fill:null,width:3,closed:false,smooth:true};
  const b=bounds(p),a=s.fill?Math.abs(signedArea(p)):0;
  const len=p.slice(1).reduce((sum,q,i)=>sum+dist(q,p[i]),0);
  return {p,s,i,...b,a,len,ink:tone(s.fill||s.stroke)};
 });
}
function signature(part){
 const {l,t,span,p,s}=part;
 // Resample along arclength to compare repeated symbols at different sizes.
 const points=s.closed?[...p,p[0]]:p;
 const ar=[0];for(let i=1;i<points.length;i++)ar.push(ar[i-1]+dist(points[i-1],points[i]));
 const result=[];
 for(let k=0,j=1;k<=10;k++){
  const length=ar.at(-1)*k/10;
  while(ar[j]<length&&j<points.length-1)j++;
  const f=clamp((length-ar[j-1])/(ar[j]-ar[j-1]||1));
  const pt=points[j-1].map((v,i)=>v*(1-f)+f*points[j][i]);
  result.push([(pt[0]-l)/(span||1),(pt[1]-t)/(span||1)]);
 }
 return result;
}
function quality(rows) {
 const occupied=new Set(),shapes=[],lines=[],kinds=[],areas=new Set();
 let similar=0,black=0,pale=0,outline=0,large=0;
 for(const item of rows){
  const {p,s,c,span,len,a,ink}=item;
  const fp=signature(item);
  const seen=kinds.find(x=>x.field===Boolean(s.fill)&&x.fp.reduce((v,a,i)=>v+dist(a,fp[i]),0)/fp.length<.082);
  if(seen){seen.count++;item.occurrence=seen.count;similar++}
  else {kinds.push({field:!!s.fill,fp,count:1});item.occurrence=1}
  if(s.fill&&s.width>0)outline++;
  if(s.fill){shapes.push(item);if(a>.012)large++;areas.add(a>.022?'broad':a>.004?'mid':'small')}
  else{lines.push(item);if(ink<80)black++;else if(ink>184)pale++}
  if(len<.036||span<.024)continue;
  for(const [x,y]of [c,...p])occupied.add(Math.min(3,Math.floor(4*x))+4*Math.min(3,Math.floor(4*y)));
 }
 return {paths:rows.length,fills:shapes.length,strokes:lines.length,outline,black,pale,
  broad:large,scales:areas.size,coverage:occupied.size,similar,distinct:kinds.length};
}
export const measureGuide=g=>quality(parts(g));
const areaAt=(r)=>[r.box[0]+r.box[2]/2,r.box[1]+r.box[3]/2];
function candidates(scan,opts){
 const {regions,w,h}=scan.regions;
 const rows=[];
 const paper=regions.some(r=>r.carrier)&&regions.some(r=>r.L>91&&(r.y1===h-1||r.y0===0)&&r.span>.19);
 for(const r of regions){
  // Exclude background remnants that would draw a frame around the composition.
  const [l,t,u,v]=r.box,edgeCount=+(r.x0===0)+(r.x1===w-1)+(r.y0===0)+(r.y1===h-1);
  if(!r.carrier&&((edgeCount>=3&&r.area>.115)||r.area>.44||(r.span>.94&&r.compact<.45&&r.area>.08)))continue;
  const slim=r.fine&&(r.compact<.33||r.depth<1.07)&&r.span>.056;
  if((opts.planes||opts.policy==='outline-free')&&slim)continue;
  if(opts.planes&&(r.depth<1.02||Math.min(u*w,v*h)<3))continue;
  const line=slim&&opts.structural;
  if(r.area<.0011&&r.span<.043)continue;
  const c=areaAt(r);
  const gap=paper&&edgeCount>=1&&r.L>91&&Math.hypot(r.a,r.b)<21&&r.area>.026&&r.span>.2;
  if(paper&&edgeCount>=2&&r.L>91&&r.span>.78)continue;
  const rank=r.salience*(.87+Math.min(.5,r.span))*(line?1.16:1)*(edgeCount>1?.8:1)*(r.area<.009?1+r.anchor*.09:1)*(r.carrier?1.6:1);
  rows.push({...r,c,rank,line,gap});
 }
 return rows.sort((a,b)=>b.rank-a.rank);
}
function distribute(rows,n){
 const out=[],pool=rows.slice();
 // Give an unrepresented colour group a chance before adding more to a
 // cluster. The distances are relative to these two images, never fixed slots.
 while(out.length<n&&pool.length){
  let at=0,high=-1;
  for(let j=0;j<pool.length;j++){
   const p=pool[j];
   let nearest=.35;
   for(const r of out)nearest=Math.min(nearest,dist(p.c,r.c));
   const score=p.rank*(.67+nearest*1.4);
   if(score>high){high=score;at=j}
  }
  out.push(pool.splice(at,1)[0]);
 }
 return out;
}
function footprint(options,scan){
 const rs=candidates(scan,options);
 const main=rs.filter(r=>!r.line&&r.area>.005);
 const groups=new Set(rs.slice(0,options.target).map(r=>Math.floor(4*r.c[0])+4*Math.floor(4*r.c[1])));
 return {rs,main,groups:groups.size,gutters:scan.gutters||[]};
}
function issues(q,opts,features){
 const results=[];
 const {main,rs,groups}=features;
 if(opts.planes&&(q.strokes||q.outline))results.push('linework');
 if(opts.policy==='outline-free'&&q.outline)results.push('outline');
 if(opts.minimal||opts.density==='sparse'){
  if(q.paths>opts.max+3&&(opts.minimal||rs.length<opts.max))results.push('tooMany');
  return results;
 }
 if(features.gutters.length&&q.broad<=features.gutters.length+2)results.push('landmarks');
 if(q.paths<opts.min&&rs.length>q.paths+2)results.push('sparse');
 if(q.fills<Math.min(Math.ceil(main.length*.68),Math.ceil(opts.target*.39))||q.scales<2&&main.length>=4)results.push('planes');
 if(q.similar>=Math.max(4,q.paths*.36)&&rs.length>6)results.push('repeated');
 if(q.coverage<=groups*.65&&groups>6)results.push('concentration');
 if(opts.structural&&rs.filter(r=>r.line).length>=5&&q.strokes<2)results.push('connections');
 return results;
}

// Map nearby forms together. Match proposed masses and intervals to groups
// in the study, then interpolate displacement, keeping canvas edges anchored.
function placement(rows,features,opts,plan,note){
 const dir=plan.direction,hs=dir==='H',q=note.toLowerCase();
 const gutters=hs||/merge|unite|cross the gap|close the gap|combine (?:the )?(?:panels|halves)/.test(q)?[]:features.gutters;
 const lock=/\b(same (?:exact )?(?:positions?|layout|locations?|composition|places?)|where they are|in place|don.t move|do not move|unchanged (?:positions?|layout))\b/.test(q);
 if(lock)return {point:p=>p,anchors:0,locked:true,gutters};
 const spread=/\b(room|air|space out|breathe|open (?:up|the)|further apart|farther apart|less (?:crowded|busy|cluttered|dense)|wider gaps)\b|留白|疏开|松一点|太挤/.test(q);
 const tight=!spread&&/\b(tighter|cluster together|closer together|compress|cluster more|more compact)\b|聚拢|紧凑/.test(q);
 const main=features.main.length>=2?features.main:features.rs.filter(r=>!r.line);
 const sources=distribute(main,Math.min(13,main.length));
 const targets=rows.filter(r=>r.a>.0028&&r.a<.54&&r.span>.07&&r.span<.95).sort((a,b)=>b.a-a.a);
 const pairs=[],taken=new Set();
 const max=hs?.29:gutters.length?.06:.15;
 for(const t of targets){
  if(pairs.length>=12)break;
  let score=Infinity,best;
  for(const a of sources){
   if(taken.has(a.id)||gutters.some(({axis,left,right})=>(a.c[axis]-left)*(t.c[axis]-right)<0||(a.c[axis]-right)*(t.c[axis]-left)<0))continue;
   const delta=dist(a.c,t.c);
   const fit=delta+.039*Math.abs(Math.log(a.area/t.a))+.1*Math.abs(a.L/100-t.ink/255);
   if(fit<score){score=fit;best=a}
  }
  if(!best||dist(best.c,t.c)>max*2.25)continue;
  taken.add(best.id);
  const f=Math.min(1,max/(dist(best.c,t.c)||1))*(hs?.94:.72);
  pairs.push({p:best.c,shift:[(t.c[0]-best.c[0])*f,(t.c[1]-best.c[1])*f]});
 }
 let dense=[.5,.5],weight=0;
 const groups=features.rs.slice(0,opts.target*2);
 for(const p of groups){
  const w=groups.reduce((v,q)=>v+Math.sqrt(q.rank)*Math.exp(-(dist(p.c,q.c)**2)/.045),0);
  if(w>weight){dense=p.c;weight=w}
 }
 // A local spacing instruction acts on the densest group. Use the model's
 // destinations elsewhere. Do not regularize the whole study onto a grid.
 const a=/\b(?:center|centre|central|middle)\b/.test(q)?[.5,.5]:[...dense];
 if(/\bleft\b/.test(q))a[0]=.23;else if(/\bright\b/.test(q))a[0]=.77;
 if(/\b(top|upper)\b/.test(q))a[1]=.23;else if(/\b(bottom|lower)\b/.test(q))a[1]=.77;
 function point(p){
  let x=0,y=0,s=.044;
  for(const pair of pairs){
   const w=Math.exp(-(dist(pair.p,p)**2)/(hs?.019:.026));
   x+=pair.shift[0]*w;y+=pair.shift[1]*w;s+=w;
  }
  const k=(spread?.46:tight?-.28:0)*(gutters.length?.57:1)*Math.exp(-(dist(a,p)**2)/.059);
  return [x,y].map((v,i)=>{
   let f=Math.min(1,p[i]*7,(1-p[i])*7);
   for(const {axis,left,right} of gutters)if(i===axis)f=Math.min(f,Math.max(0,left-p[i],p[i]-right)*5);
   return clamp(p[i]+(v/s+k*(p[i]-a[i]))*f);
  });
 }
 return {point,anchors:pairs.length,locked:false,gutters};
}
function keepDrawing(row,opts,retainTone=false){
 const fill=row.s.fill?(retainTone?row.s.fill:grey(row.ink)):null;
 const stroke=retainTone?row.s.stroke:grey(tone(row.s.stroke));
 return {path:row.p,style:{...row.s,stroke,fill,width:fill&&(opts.planes||opts.policy==='outline-free')?0:row.s.width},source:'layout'};
}
function makeContour(r,segments,motion,opts,ground,canvas,hs){
 const stroke=r.line&&!opts.planes&&!(r.depth>.81&&r.compact>.29&&r.span<.14);
 let p=contourFor(segments,r,stroke,hs?1.29:1.08);
 if(!p)return null;
 const hit=motion.colors?.steps.get(r.id);
 const m=motion.point(r.c);
 // Small accents travel with their group. For larger planes interpolate the
 // whole deformation so edges shared by two regions stay together.
 p=p.map(pt=>{
   if(hit)return hit.point(pt).map(v=>round(clamp(v)));
   const moved=r.carrier||r.gap?pt:motion.point(pt);
   return moved.map((v,i)=>round(clamp(r.span>.2||motion.locked?v:.33*v+.67*(pt[i]+m[i]-r.c[i]))));
 });
 if(bounds(p).span<.012||(!stroke&&Math.abs(signedArea(p))<.00021))return null;
 const b=tone(ground);
 let l=clamp(r.L*2.42,18,237);
 const threshold=r.area<.009?77:60;
 if(Math.abs(l-b)<threshold)l=b+(b>170?-1:b<82?1:r.L>=b/2.48?1:-1)*(threshold+Math.min(26,r.contrast*.57));
 if(stroke&&Math.abs(l-b)<78)l=b+(l<b?-1:1)*89;
 // Keep a narrow mark at its observed end of the tonal range. Inverting
 // one of these to separate nearby fills can erase a light-on-dark rhythm.
 const extreme=motion.mixedLines&&stroke&&(r.L<30||r.L>81)&&r.contrast>=20;
 if(extreme)l=r.L<30?17:239;
 const col=hit?hit.color:r.gap?ground:grey(l);
 const factor=Math.min(canvas[0]/segments.w,canvas[1]/segments.h);
 const width=stroke?clamp(Math.round(2.05*r.depth*factor),1,24):0;
 return {path:p,style:{closed:!stroke,fill:stroke?null:col,stroke:col,width,smooth:stroke},source:'study',area:r.area,gap:r.gap,tag:hit?.hue,extreme};
}
function repeatedMarks(scan,opts,motion,canvas){
 if(!opts.structural||opts.policy!=='preserve'||!scan.runs?.length||opts.minimal)return [];
 const {w,h}=scan.regions;
 const width=clamp(Math.round(1.35*Math.min(canvas[0]/w,canvas[1]/h)),2,12);
 return scan.runs.map(points=>({
  path:points.map(p=>motion.point(p).map(round)),style:{fill:null,closed:false,stroke:'#151515',smooth:true,width},
  source:'study',hatch:true
 }));
}

function tracing(scan,features,motion,opts,g,canvas,n,hs){
 const {rs}=features,used=new Set(),all=[];
 const stems=repeatedMarks(scan,opts,motion,canvas).slice(0,Math.floor(n*.16));
 const centre=stems.length?[scan.hatches.x,scan.hatches.y]:null;
 const clear=rs.filter(r=>!centre||!((r.line||r.area<.004)&&dist(centre,r.c)<.072));
 const area=clear.filter(e=>!e.line),lines=clear.filter(e=>e.line);
 n-=stems.length;
 const fraction=opts.structural?clamp(rs.slice(0,n).filter(r=>r.line).length/Math.max(1,n),.12,.42):0;
 const desired=Math.min(Math.round(n*fraction),lines.length);
 function add(choices,count,detailed=false){
  for(const r of choices){
   if(count<1||all.length>=n)break;
   if(used.has(r.id))continue;
   const entry=makeContour(r,scan.regions,motion,opts,g,canvas,hs);
   if(!entry)continue;
   entry.detail=detailed;
   all.push(entry);used.add(r.id);count--;
  }
 }
 // Allocate some of the path budget to compact groups of small shapes.
 // Cue strength is measured on both images so canvas texture cannot win by itself.
 const budget=opts.minimal||n<10?0:Math.floor(n*(hs?.23:motion.gutters.length?.49:.34));
 const priorities=clear.filter(r=>r.area<=.0085&&r.anchor>.85&&r.span<.22&&r.box[0]>.02&&r.box[0]+r.box[2]<.98);
 const clusters=priorities.map(r=>{
  const nearby=priorities.filter(q=>q.id!==r.id&&dist(q.c,r.c)<.086);
  const group=nearby.reduce((z,q)=>z+Math.max(0,q.anchor-.85),0);
  const rank=(r.anchor*.62+r.local*1.9)*(.58+.42*Math.min(1,r.area/.0025))*
   (1+Math.min(1.8,group*.14))*(r.c[1]<.1||r.c[1]>.9||r.c[0]<.09||r.c[0]>.91?.63:1);
  return {...r,rank};
 });
 const selected=[];
 for(const r of clusters.sort((a,b)=>b.rank-a.rank)){
  if(selected.length>=Math.ceil(budget*.45))break;
  if(selected.every(m=>dist(m.c,r.c)>.119))selected.push(r);
 }
 const details=[...selected];
 for(const r of selected){
  const neighbours=clusters.filter(s=>dist(s.c,r.c)<.09&&!details.some(t=>t.id===s.id));
  const pick=neighbours.sort((x,y)=>y.rank-x.rank)[0];
  if(pick)details.push(pick);
 }
 for(const r of selected){
  if(details.length>=budget)break;
  const item=clusters.find(s=>dist(s.c,r.c)<.095&&!details.some(t=>t.id===s.id));
  if(item)details.push(item);
 }
 if(motion.colors?.steps.size){
  add(rs.filter(r=>motion.colors.steps.has(r.id)),Math.floor(n*.5),true);
 }
 // Preserve long marks of both polarities when there is evidence
 // of several crossings. Sparse paintings do not receive extra lines.
 if(!hs&&!opts.colorMap&&opts.policy==='preserve'&&desired>=4&&n>=15){
  const support=lines.filter(r=>r.span>.077&&r.contrast>=20);
  const light=support.filter(r=>r.L>81);
  const dark=support.filter(r=>r.L<30);
  if(light.length>=2&&dark.length>=2){
   motion.mixedLines=true;
   const quota=Math.min(4,Math.floor(desired*.38));
   for(const group of [light,dark]){
    const long=group.slice().sort((x,y)=>y.span*y.rank-x.span*x.rank);
    add(long,quota);
   }
  }
 }
 add(details,Math.min(budget,Math.max(0,n-all.length-4)),true);
 add(distribute(lines,desired+10),desired-all.filter(r=>r.style.width).length);
 add(distribute(area,n+10),n-all.length);
 if(all.length<n)add(clear,n-all.length);
 return all.sort((a,b)=>Number(!!a.tag)-Number(!!b.tag)||Number(a.gap)-Number(b.gap)||Number(!!a.style.width)-Number(!!b.style.width)||b.area-a.area).concat(stems);
}
function dividersFor(motion,g){
 const c=grey(tone(g)>140?42:229);
 return motion.gutters.map(({left:l,right:r,axis})=>({
  path:(axis?[[0,l],[1,l],[1,r],[0,r]]:[[l,0],[r,0],[r,1],[l,1]]).map(pt=>pt.map(round)),
  style:{closed:true,fill:c,stroke:c,width:0,smooth:false},source:'study'
 }));
}
// Resolve equal-valued neighbours when turning colours into a grayscale
// drawing for edge guidance. The color reference is never altered.
function separateValues(entries,ground){
 const done=[],bg=tone(ground);
 const tones=[18,39,73,102,132,160,193,219,241];
 for(const entry of entries){
  const box=bounds(entry.path),target=tone(entry.style.fill||entry.style.stroke);
  const adjacent=[];
  for(const prev of done){
   const x=Math.min(prev.box.r,box.r)-Math.max(prev.box.l,box.l),y=Math.min(prev.box.b,box.b)-Math.max(prev.box.t,box.t);
   if(x>=-.008&&y>=-.008)adjacent.push(prev);
  }
  let ink=target;
  if(entry.source==='study'&&!entry.gap&&!entry.hatch&&!entry.tag&&!entry.extreme){
   const region=entry.area||1;
   const margin=entry.style.width?87:region<.009?70:54;
   const candidates=[target,...tones];
   let best=-Infinity;
   for(const v of candidates){
    let score=-.35*Math.abs(v-target)-Math.max(0,margin-Math.abs(bg-v))*1.48;
    // Prefer visible differences to extremely slight steps in grey.
    // Recent neighbours are most likely to share an exposed edge.
    for(const [i,other] of adjacent.slice(-4).reverse().entries()){
      score-=Math.max(0,margin-Math.abs(other.ink-v))*(1.58-i*.32);
    }
    if(score>best){best=score;ink=v}
   }
   if(entry.style.fill)entry.style.fill=grey(ink);
   entry.style.stroke=grey(ink);
  }
  done.push({box,ink});
 }
 return entries;
}

function replacePaths(list,ground,canvas){
 const paths=list.map(e=>e.path),styles=list.map(e=>e.style);
 const fresh=checkDetail({ground,paths,styles});
 return {...fresh,guideCanvas:[...canvas]};
}
function removeOutlines(raw){
 const result=structuredClone(raw);
 for(const s of result.styles)if(s.fill)s.width=0;
 return result;
}

export function reconcileDrawing(raw,scan,opts,plan,context={},canvas=raw.guideCanvas||[768,768]){
 const rows=parts(raw);
 const features=footprint(opts,scan);
 const before=quality(rows),flags=issues(before,opts,features);
 const hs=plan.direction==='H',note=[context.adjustment,context.intent].filter(Boolean).join(' ');
 const specific=opts.colorMap?colorPlacements(context.adjustment||context.intent,features):null;
 const moveByColor=specific?.steps.size>0&&opts.policy!=='selective';
 const motion=placement(rows,features,opts,plan,moveByColor?'':note);
 motion.colors=specific;
 const matched=new Set();
 let result=raw,fromStudy=0,fromModel=before.paths,anchors=0,changed=false;
 const neutral=raw.ground||'#a2a2a2';
 // A horizontal proposal can give a single shape a new role. Preserve that
 // structure and use fewer study fragments than in a vertical reorganization.
 const shapeGap=flags.some(t=>!['outline','linework','tooMany'].includes(t));
 // Moving a named color or removing selected marks is an explicit
 // placement request. Retracing the study could put the color back, or
 // restore the very strokes the artist chose to omit.
 const preserveLayout=opts.policy==='selective'||opts.colorMap&&!moveByColor;
 if(preserveLayout){
  if(opts.planes&&before.strokes){
   const kept=rows.filter(r=>r.s.fill);
   if(kept.length>=4){
    result=removeOutlines({...raw,paths:kept.map(r=>r.p),styles:kept.map(r=>r.s)});
    fromModel=kept.length;changed=true;
   }
  }else if((opts.planes||opts.policy==='outline-free')&&before.outline){
   result=removeOutlines(raw);changed=true;
  }
 }else if(flags.length||moveByColor){
  const main=rows.filter(r=>r.s.fill&&r.a>.001&&r.span>.05);
  const marks=rows.filter(r=>!r.s.fill&&!opts.planes&&r.len>.04);
  const useShapes=moveByColor||shapeGap&&features.main.length||opts.planes&&main.length<4;
  const lines=marks.filter(r=>r.len>.19&&(hs||r.occurrence<3)).sort((a,b)=>b.len-a.len);
  const planes=main.filter(r=>r.occurrence<3&&r.a>.003).sort((a,b)=>b.a-a.a);
  let base=hs?planes.slice(0,Math.ceil(opts.target*.24)):planes.filter(p=>p.occurrence===1&&p.a>.017&&p.a<.24&&p.p.length>5).slice(0,Math.floor(opts.target*.1));
  let hints=hs?lines.filter(r=>r.occurrence<=3).slice(0,Math.ceil(opts.target*.32)):
   lines.filter(r=>r.occurrence===1&&r.len>.28&&r.span<.66&&r.p.length>=3).slice(0,Math.floor(opts.target*.12));
  if(motion.gutters.length||motion.locked)base=hints=[];
  if(hs)base=base.filter(r=>r.occurrence===1);
  if(opts.planes&&motion.locked)base=[];
  if(opts.minimal||opts.density==='sparse'){
   base=planes.slice(0,Math.max(3,opts.target-1));
   hints=lines.slice(0,Math.max(1,opts.target-base.length));
  }
  const splitters=useShapes&&!opts.minimal?dividersFor(motion,neutral):[];
  const count=Math.max(0,opts.target-base.length-hints.length-splitters.length);
  const addition=useShapes?tracing(scan,features,motion,opts,neutral,canvas,count,hs):[];
  let rebuilt=[...base.map(p=>keepDrawing(p,opts)),...addition,...hints.map(p=>keepDrawing(p,opts)),...splitters];
  if(!useShapes||rebuilt.length<4){
   rebuilt=rows.filter(p=>(!opts.planes||p.s.fill)).map(r=>keepDrawing(r,opts));
   if(flags.includes('tooMany'))rebuilt=rebuilt.filter((_,i)=>i<Math.max(4,opts.max));
  }
  if(rebuilt.length>=4&&rebuilt.length<=64){
   result=replacePaths(separateValues(rebuilt,neutral),neutral,canvas);
   for(const row of rebuilt)if(row.tag)matched.add(row.tag);
   fromStudy=rebuilt.filter(e=>e.source==='study').length;
   fromModel=rebuilt.length-fromStudy;
   anchors=fromStudy?motion.anchors:0;
   changed=true;
  }else if(opts.policy==='outline-free'){result=removeOutlines(raw);changed=true}
 }
 // Evaluate the actual geometry only after resolving all color and
 // silhouette constraints. A line may span a gap without moving a field.
 const link=checkConnection(result,opts.connection,features.gutters,!motion.locked&&!moveByColor,canvas);
 if(link?.path){
  result=structuredClone(result);
  result.paths[link.index]=link.path;
  checkDetail(result);
  changed=true;
 }
 if(link&&checkConnection(raw,opts.connection,features.gutters)?.state==='review')flags.push('unlinked');
 const after=measureGuide(result);
 const outstanding=issues(after,opts,features);
 if(link?.state==='review')outstanding.push('unlinked');
 const check={version:1,direction:plan.direction,policy:opts.policy,density:opts.density,
  ...(link?{connection:link.state,connectionIndex:link.index}:{}),
  ...(opts.colorMap?{colorMap:true,colorGroups:[...matched],
    verifyColors:[...new Set([...specific.unresolved,...specific.found.filter(h=>!matched.has(h))])]}:{}),
  range:[opts.min,opts.max],before,after,flags,outstanding,changed,fromStudy,fromModel,anchors,
  facts:{main:features.main.length,secondary:scan.summary.secondary,narrow:scan.summary.thin,areaGroups:features.groups}};
 // Never present the old line drawing as an outline-free result.
 if(opts.planes&&(after.strokes||after.outline))throw Error('The proposed guide still contains drawn lines. No changes were applied. Request a guide with filled shapes or edit the sketch directly.');
 return {result,check};
}
export function inspectGuide(g,scan,opts){
 const q=measureGuide(g),features=footprint(opts,scan);
 const flags=issues(q,opts,features);
 if(checkConnection(g,opts.connection,features.gutters)?.state==='review')flags.push('unlinked');
 return {measure:q,flags};
}

