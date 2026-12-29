// Propose understated planes in the intervals between groups. Locations are
// derived from the current drawing, with local shape cues from the chosen study.
// The artist reviews the proposal before any paths are replaced.
import {parallelMarks} from './study-hatching.mjs?v=research5';
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x));
const round=n=>Math.round(clamp(n,0,1)*1e5)/1e5;
const grey=n=>'#'+Math.round(clamp(n,0,255)).toString(16).padStart(2,'0').repeat(3);
const ink=(tone,width)=>({stroke:grey(tone),width:Math.min(32,Math.max(1,Math.round(width))),fill:null,closed:false,smooth:false});
const fill=n=>({stroke:grey(n),fill:grey(n),width:0,closed:true,smooth:true});
const point=(a,b)=>[round(a),round(b)];
function support(ref){
 const {width:w,height:h,data}=ref;
 if(!Number.isInteger(w)||!Number.isInteger(h)||data?.length!==w*h*4||Math.min(w,h)<24||w*h>180000)return;
 const at=(x,y)=>{const p=(clamp(y,0,h-1)*w+clamp(x,0,w-1))*4;return (54*data[p]+183*data[p+1]+19*data[p+2])/256};
 const local=(u,v)=>{
  let sx=0,sy=0,xx=0,xy=0,yy=0,weight=0,value=0,count=0;
  const radius=Math.round(.105*Math.min(w,h)),x=Math.round(u*w),y=Math.round(v*h);
  for(let i=-radius;i<=radius;i+=2)for(let j=-radius;j<=radius;j+=2){
   const m=1-(i*i+j*j)/(radius**2);
   if(m<=0)continue;
   const n=at(x+i,y+j),k=m*(1+Math.min(55,Math.abs(n-at(x+i+2,y+j-2))));
   weight+=k;sx+=i*k;sy+=j*k;xx+=i*i*k;xy+=i*j*k;yy+=j*j*k;
   value+=n*m;count+=m;
  }
  const a=xx/weight-(sx/weight)**2,b=xy/weight-sx*sy/weight**2,c=yy/weight-(sy/weight)**2;
  return {a:Math.atan2(2*b,a-c)/2,n:value/count,dx:sx/weight/w,dy:sy/weight/h};
 };
 return local;
}
export function placePlanes({reference,axis,ground,width:w,height:h,groups,anchors,extras=[],open,uneven,fields,lines,capacity,shadeLines=false,underTone=true,detailing=true}){
 const local=support(reference);
 const under=[],bars=[];
 if(!local||!groups.length||!capacity)return {under,bars};
 const vertical=axis==='y',seq=(u,v)=>vertical?[v,u]:[u,v],pt=(u,v)=>point(...seq(u,v));
 const [main,side]=seq(w,h),scale=Math.min(w,h);
 const planeValue=parseInt((ground||'#808080').slice(1,3),16);
 // Work along a stroke (u) and across it (v). Three disjoint groups in one
 // painting and a pair in a landscape thus make different silhouettes.
 const zone=anchors.map((r,i)=>{
  const [u,v]=seq(r.x,r.y),[a,b]=seq(r.w,r.h);
  const core=groups[i].strokes.flatMap(t=>t.path.map(q=>seq(...q)[0]));
  return {u,v,a,b,end:u<.5?Math.max(...core):Math.min(...core),dir:u<.5?1:-1};
 });
 const gap=(u,v,a,b)=>open&&Math.abs(u-.5)<a*.32+.066&&Math.abs(v-.5)<b*.32+.073;
 const traces=zone.slice();
 // The reference supplies candidate directions. Do not add short hatches
 // to every supporting shape or fill the opening with high-contrast planes.
 const hatching=detailing&&fields&&lines&&groups.length>=2?parallelMarks(reference):null;
 const validHatch=hatching&&hatching.score>=240;
 let strokes=0;
 const maxFields=open?zone.length+Math.ceil(zone.length*.67):zone.length*3;
 function plane(u,v,a,b,angle,strength,tail=0){
  if(under.length>=maxFields||under.length+bars.length>=capacity||u<.02||v<.02||u>.98||v>.98||gap(u,v,a,b))return;
  if(traces.some(o=>Math.hypot((u-o.u)/(o.a+a),(v-o.v)/(o.b+b))<.398))return;
  const evidence=local(...seq(u,v));
  const theta=angle+clamp(evidence.a*.22,-.24,.24);
  const out=[],n=21,c=Math.cos(theta),s=Math.sin(theta);
  for(let k=0;k<n;k++){
   const t=2*k*Math.PI/n,dx=Math.cos(t),dy=Math.sin(t);
   const taper=!tail&&a>.13&&b>.23?.24*Math.cos(t+.76):0;
   const skew=1+taper+.073*Math.sin(3*t+evidence.n*.1)+.06*Math.cos(2*t+evidence.a);
   let x=dx*a*.5*skew,y=dy*b*.5*skew;
   if(tail){
    // Rotate toward the available side of the group. Allow an asymmetry
    // proportional to the space beside the stroke, tapering near the end.
    const f=(dy*tail+1)*.5;
    x*=.97-.65*f*f;
    y=b*.5*(dy*skew+tail*.54*f**8);
   }
   out.push(pt(u+evidence[vertical?'dy':'dx']+x*c-y*s*side/main,v+evidence[vertical?'dx':'dy']+y*c+x*s*main/side));
  }
  const fade=open&&Math.abs(u-.5)<.15&&Math.abs(v-.5)<.24?.62:1;
  const quiet=open&&Math.abs(u-.5)<.20&&!tail&&strength<48;
  const val=clamp(planeValue+(strength*(quiet?.58:1)+clamp((evidence.n-120)*.2,-14,14))*fade,28,218);
  under.push({path:out,s:fill(val)});
  traces.push({u,v,a,b,exposed:true,val});
 }
 // For a sparse drawing, use the exits of long marks to suggest where the
 // supporting shapes end. Leave dense studies and isolated strokes alone.
 if(fields&&zone.length>1){
  const spacing=q=>Math.min(1,...zone.filter(p=>p!==q&&Math.abs(p.u-q.u)*main<.28*scale).map(p=>Math.abs(p.v-q.v)));
  const zones=zone.map(q=>{
    const a=clamp(q.a*.88,.138*scale/main,.212*scale/main);
    const b=clamp(q.b*1.54,.217*scale/side,.362*scale/side);
    const room=spacing(q);
    const toward=q.v<.5?1:-1;
    return {...q,am:a,bm:b,room,toward};
  });
  // A gap between groups may be more informative than a new shape. In
  // particular, do not spend the entire shape allowance on the first group.
  for(const q of zones){
   const {am:a,bm:b,room,toward:d}=q;
   if(room===1&&zone.length>2){
    const reach=clamp(b*1.24,.25*scale/side,.425*scale/side);
    const z=q.v+d*.535*(q.b+reach*.65);
    const space=(q.dir>0?q.u:1-q.u)*main/side;
    const spread=Math.min(reach,space*1.88);
    const offset=Math.min(a*.32,Math.max(0,space*side/main-spread*.52*side/main-.03));
    plane(q.u-q.dir*offset,z,a*1.31,spread,d*q.dir*.42,64,d);
    plane(q.end-q.dir*a*.24,q.v+d*b*.68,a*1.13,b*.68,-d*.65,91);
    continue;
   }
   const inner=zone.some(p=>p!==q&&Math.abs(p.v-q.v)<b*.7&&Math.sign(p.u-.5)!==Math.sign(q.u-.5));
   const across=q.v+(inner?-d*.20*b:0);
   const extra=inner?.92:.49;
   plane(q.end+q.dir*a*extra,across,a*(inner?1:1.08),b,q.dir*(inner?.5-q.v:(q.v-.5)*.48),inner?54:48);
  }
  for(const q of zones){
   const {am:a,bm:b,room,toward:d}=q;
   if(room===1&&zone.length>2)continue;
   // Alternate which side receives a smaller supporting plane by
   // looking for the nearest unoccupied interval.
   const v=q.v+d*(q.b*.46+b*.42);
   if(zone.some(o=>o!==q&&Math.abs(o.u-q.u)*main<.29*scale&&Math.abs(o.v-v)<(b+o.b)*.36))continue;
   const c=q.end+q.dir*a*.07;
   plane(c+q.dir*a*.17,v,a*.84,b*.78,.31,40);
  }
 }
 // The side with repeated anchors can support a low-contrast plane.
 // Its edge follows the most widely separated pair on that side. It is
 // omitted on a busy ground or when no two groups occupy that margin.
 if(underTone&&fields&&zone.length>1){
  for(const dir of [-1,1]){
   const sideGroup=zone.filter(q=>(q.v-.5)*dir>.092);
   if(sideGroup.length<2||!sideGroup.some(q=>q.dir>0)||!sideGroup.some(q=>q.dir<0))continue;
   for(const q of sideGroup){
    if(under.length+bars.length+1>capacity)break;
    const edge=dir<0?0:1,outer=q.dir>0?0:1;
    const end=clamp(q.end+q.dir*q.a*(q.dir>0?1.08:.26),.035,.965);
    const extent=clamp(q.v-dir*q.b*(q.dir>0?1.85:1),.285,.715);
    const path=[pt(outer,edge),pt(outer,extent),pt((outer+end)*.5,q.v-dir*.65*q.b),pt(end-(end-outer)*.16,q.v-dir*.26*q.b),pt(end,edge)];
    // Keep values within a narrow interval around the ground.
    const contrast=local(...seq(q.u,edge)).n-local(...seq(q.u,q.v)).n;
    const tone=clamp(planeValue+clamp(contrast*.23-q.dir*9,-16,16),20,225);
    under.unshift({path,s:{...fill(tone),smooth:false}});
   }
  }
 }
 function bar(u,left,right,bright,tilt,thick=1){
  if(under.length+bars.length>=capacity||u<.025||u>.975)return;
  const l=Math.max(.01,left),r=Math.min(.99,right);
  if(r-l<.068)return;
  if(gap(u,(l+r)/2,0,r-l)){
    if(open&&u>.39&&u<.61&&(l<.45&&r>.55||l>.32&&r<.68))return;
  }
  if(bars.some(x=>Math.abs(x.u-u)<.043&&x.l<r&&x.r>l))return;
  if(extras.some(p=>{
   const [a,b]=seq(p.x,p.y),[du,dv]=seq(p.w,p.h);
   return p.ink&&dv*side>4*du*main&&Math.abs(a-u)<.021&&dv>.8*(r-l)&&b+dv*.5>l&&b-dv*.5<r;
  }))return;
  bars.push({path:[pt(u-tilt*.5,l),pt(u+tilt*.5,r)],u,l,r,s:ink(bright?210:25,scale*(bright?.019:.007)*thick)});
 }
 if(lines){
  // Place the intersections at different distances from the patch boundaries.
  // Limit the lengths to avoid a repeated grid spanning the composition.
  for(const q of zone){
   const t=local(...seq(q.u,q.v)),off=uneven?clamp(t.a*.022,-.015,.015):0;
   const near=q.u-q.dir*(q.a*.16+off),end=q.dir===1?q.end-q.dir*(.2*q.a+off):q.u-q.dir*(q.a*.51+off);
   const l=zone.find(o=>o.v<q.v-.09&&Math.abs(o.u-q.u)<.105);
   if(l)bar(near,l.v,q.v,false,off*.35);
   else if(zone.every(o=>o===q||Math.abs(o.u-q.u)>.105))bar(q.u+q.dir*q.a*.39,q.v-.76*q.b,q.v+.32*q.b,false,-off);
   if(shadeLines&&!l)bar(end,q.v-.83*q.b,q.v+.68*q.b,true,-off*.21,1.1);
  }
  for(const q of traces.filter(o=>o.exposed).sort((a,b)=>Math.abs(b.v-.5)-Math.abs(a.v-.5)).slice(0,zone.length+2)){
   const sample=local(...seq(q.u,q.v));
   const dir=q.v<.5?-1:1;
   if(q.b>.35&&q.a>.13||q.a*q.b<.018)continue;
   const bright=q.val-planeValue>56&&shadeLines;
   const v=q.v+dir*q.b*(bright?.93:.10);
   const u=q.u+q.a*(q.v<.5&&!bright?.65:bright?.45:.29);
   bar(u,v-q.b*.65,v+q.b*.59,bright,sample.a*.013);
  }
  // Reuse a local rhythm only if a comparable plane is nearby and the
  // artist can inspect the extra strokes independently of the main drawing.
  if(validHatch&&bars.length+under.length+3<=capacity){
   const {x,y,c,s,interval,span}=hatching;
   const [u,v]=seq(x,y);
   const matches=traces.filter(p=>p.exposed&&p.val>planeValue+24&&
      Math.min(p.a*main,p.b*side)>.122*scale&&Math.hypot((u-p.u)*main,(v-p.v)*side)<.245*scale);
   const score=p=>Math.hypot((p.u-u)*main,(p.v-v)*side)/scale-.001*(p.val-planeValue);
   const q=matches.sort((a,b)=>score(a)-score(b))[0];
   if(q){
     const [x0,y0]=seq(q.u,q.v),diameter=Math.min(q.a*main,q.b*side);
     const step=clamp(interval*scale,diameter*.105,diameter*.16);
     const reach=clamp(span*scale/2,diameter*.135,diameter*.202);
     for(const i of [-1,0,1]){
       const cx=x0-i*s*step/w,cy=y0+i*c*step/h;
       const p=t=>point(cx+t*c*reach/w,cy+t*s*reach/h);
       bars.push({path:[p(-1),p(1-.14*(i+1))],s:ink(46,.014*scale)});
       strokes++;
     }
   }
  }
 }
 return {under,bars,strokes};
}
