// A guide can locate an edge but cannot guarantee the renderer's color.
// Reuse the existing guide selection, color sample and L* slider. Never
// change the accepted guide or rendered pixels as part of this check.
import {lineConnection} from './guide-priorities.mjs?v=adaptive10';
import {guideMask} from './regional-plan.mjs?v=research13-wb23';
import {colorPlate,sampleRegion} from './regional-color.mjs?v=research9-wb23';
import {readArea} from './local-balance.mjs?v=adaptive10';

export function strokeGoal(d){
 const plan=d?.plan,receipt=plan?.adaptation,i=receipt?.connectionIndex;
 if(d?.mask||d?.appliedMask||d?.localEdit||!Number.isInteger(i)||!d?.record?.controlNetActive||
    d.record.edgeSource!=='guide'||!['aligned','spanning'].includes(receipt.connection))return;
 const style=plan?.styles?.[i],points=plan?.paths?.[i];
 if(!style||style.fill||style.closed||!style.width||!points?.length)return;
 const words=plan.detailIntent||d.intent||'',rule=lineConnection(words);
 if(!rule?.center||!rule.tone||rule.uncertain)return;
 return {tone:rule.tone,words,index:i};
}

// Sample at intervals of arc length. A match has to account for both a
// substantial part of the guide and a distinct connected area in the render.
function locations(path,w,h){
 const pts=path.map(([x,y])=>[x*w,y*h]);
 const lengths=[0];
 for(let i=1;i<pts.length;i++)lengths.push(lengths.at(-1)+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
 const points=[];
 for(const t of [.50,.35,.65,.23,.77]){
  const at=lengths.at(-1)*t;
  let i=1;while(i<pts.length-1&&lengths[i]<at)i++;
  const f=(at-lengths[i-1])/(lengths[i]-lengths[i-1]||1);
  points.push(pts[i].map((v,j)=>Math.min((j?h:w)-1,Math.max(0,Math.floor(pts[i-1][j]+(v-pts[i-1][j])*f)))));
 }
 return points;
}
export function measureStroke(image,plan,goal){
 const {width:w,height:h}=image,ids=[goal.index+1],path=plan.paths[goal.index];
 if(w*h>3000000||path.length<2)return;
 const band=guideMask({ids,padding:0},plan,null,w,h),plate=colorPlate(image);
 const n=band.reduce((t,v)=>t+Number(v>=128),0);
 if(n<20||n>w*h*.06)return;
 let best;
 for(const point of locations(path,w,h)){
  const tolerance=13,match=sampleRegion(plate,point,tolerance,true);
  let size=0,inside=0;
  for(let i=0;i<match.length;i++)if(match[i]){
   size++;
   if(band[i]>=128)inside++;
   match[i]=band[i];
  }
  if(inside<20||inside<n*.5||inside<size*.5)continue;
  const score=2*inside/(size+n);
  if(best&&score<=best.score)continue;
  best={score,point,tolerance,bits:match};
 }
 if(!best)return;
 const area=readArea(image,plate,best.bits);
 if(area.error)return;
 const sign=goal.tone==='light'?1:-1,delta=area.outside.l-area.inside.l;
 const lightness=delta*sign>=2?sign*Math.min(40,Math.round(2*Math.abs(delta))):0;
 const explanation='The matched part of the stroke averages '+area.inside.l.toFixed(1)+' L* against '+area.outside.l.toFixed(1)+' L* nearby.'+
  (lightness?' The starting preview '+(lightness>0?'raises':'lowers')+' lightness by '+Math.abs(lightness)+' L*.':' Compare the stroke with its surroundings before adjusting it.');
 const proposal={kind:'guide',stage:'rendered stroke',ids,precise:true,explanation,
  sample:{tool:'sample',points:[best.point],connected:true,tolerance:best.tolerance,intersect:true}};
 return {proposal,controlPreview:lightness?{lightness}:{},l0:area.inside.l,near:area.outside.l,selected:area.total};
}

