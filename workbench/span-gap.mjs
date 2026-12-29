// Distinguish a request to extend the ends of two strokes across a gap
// from a request to move an entire group. Work in actual canvas pixels.
import {rejectSpan} from './intent-limits.mjs';
import {cleanStyles} from './path-editor.mjs?v=research3';
// Closer does not mean connected. Require evidence that the request is
// about facing tips, not whole groups or the spacing within a single line.
export const closerTips=t=>/\b(?:arcs|curves|lines|ribbons|bands|strokes|marks|paths|stripes)\b/i.test(t)&&
 /\b(?:inner|facing|inside|nearest) (?:tips|ends|endpoints)\b/i.test(t)&&
 /\b(?:closer|nearer|towards? (?:each other|one another)|narrow (?:the )?gap|less space)\b/i.test(t)&&
 !/\b(?:not closer|don't|do not|must not|shouldn't|don't want|no changes?|leave the inner|keep the (?:facing|inner)|overlap|touch|meet|join|fuse|as is|unchanged between)\b/i.test(t.replace(/\b(?:do not|don't) (?:move|change) (?:the )?(?:outside|outer) (?:ends|tips|endpoints)\b/ig,''));
export const spansGap=t=>closerTips(t)||/\b(?:arcs|curves|lines|ribbons|bands|strokes|marks|paths|stripes)\b/i.test(t)&&
  /\b(?:extend|reach|stretch|continue|carry|go|run|flow|pass|travel|draw|come|sweep)(?:ing|s)? (?:them |both |each |the (?:two )?(?:arcs|curves|lines|ribbons|bands|strokes|marks|paths|stripes) )?(?:right |all the way )?(?:across|over|past|through) (?:the |that |this |a |central |narrow |middle )*(?:gap|divide|space between|split|break|seam|opening|separation)\b/i.test(t);
export function gapProof(plan,note,size,drawing){
 const closer=closerTips(note);
 if(!spansGap(note)||rejectSpan(note)||/\b(?:not to|do not|don't|never|avoid|stop short|keep clear|leave (?:the )?(?:gap|space)|only one|the one|except|rather than (?:extend|reach)|stop at|join|fuse|meet|cut|trim|remove|not sure|maybe|only (?:the )?(?:left|right)|left (?:one|line|arc|stroke)|right (?:one|line|arc|stroke))\b|[%#\d]/i.test(note))return;
 if(/\boutside\b/i.test(note)&&!closer)return;
 const high=/\b(?:top|upper)\b/i.test(note),low=/\b(?:bottom|lower)\b/i.test(note);
 if(high&&low||/\b(?:left|right) (?:side|half|pair|corner)\b/i.test(note))return;
 const style=cleanStyles(plan.styles,plan.paths);
 const long=plan.paths.flatMap((p,i)=>{
   if(style[i].closed||style[i].fill||!style[i].width||p.length>110)return [];
   const a=p[0],b=p.at(-1);
   const dx=Math.abs(a[0]-b[0])*size[0],dy=Math.abs(a[1]-b[1])*size[1];
   if(Math.max(dx,dy)<Math.min(...size)*.12||Math.max(dx,dy)<Math.min(dx,dy)*1.6)return [];
   const axis=dx>dy?0:1;
   const midpoint=(a[1]+b[1])/2;
   if(high&&midpoint>=.40||low&&midpoint<=.60)return [];
   const forward=b[axis]>a[axis];
   return [{id:i+1,p,axis,forward,lo:forward?a:b,hi:forward?b:a,len:Math.max(dx,dy),width:style[i].width}];
 });
 // Do not use a model selection to settle two equally plausible matches.
 const eligible=[];
 for(const [i,l] of long.entries())for(const r of long.slice(i+1)){
   if(r.axis!==l.axis)continue;
   const j=l.axis,k=1-j,[a,b]=l.lo[j]<r.lo[j]?[l,r]:[r,l],gap=b.lo[j]-a.hi[j];
   if(gap<.015||gap>.30||gap*size[j]>Math.min(a.len,b.len)*.8)continue;
   if(Math.abs(a.hi[k]-b.lo[k])*size[k]>Math.min(a.len,b.len)*.35)continue;
   if(Math.min(a.width,b.width)/Math.max(a.width,b.width)<.5)continue;
   if([...a.p,...b.p].some((p,i)=>i<a.p.length?p[j]>a.hi[j]+.002:p[j]<b.lo[j]-.002))continue;
   eligible.push({a,b,j,k,gap});
 }
 if(eligible.length!==1)return;
 const {a,b,j,k}=eligible[0],selection=[a.id,b.id];
 const gap=eligible[0].gap*(closer?1/6:1);
 if(drawing?.fixed?.some(v=>selection.includes(v)))return;
 const proposed=drawing?.moves?.flatMap(m=>m.ids)||[];
 if(proposed.length&&proposed.some(v=>!selection.includes(v)))return;
 const paths=structuredClone(plan.paths);
 for(const [line,sign] of [[a,1],[b,-1]]){
   const current=paths[line.id-1],forward=line.forward===(sign===1);
   const from=forward?current.at(-1):current[0],prev=forward?current.at(-2):current[1];
   if((from[j]-prev[j])*sign<=.00002)return;
   const slope=(from[k]-prev[k])/Math.abs(from[j]-prev[j]);
   if(Math.abs(slope)*size[k]/size[j]>1.4)return;
   // Follow the tangent at the existing endpoint, easing the extension
   // towards the far side. Keep every point in the original path.
   const steps=Math.max(3,Math.min(10,Math.ceil(gap*size[j]/9)));
   for(let i=1;i<=steps;i++){
     const p=from.slice(),t=i/steps;
     p[j]+=sign*gap*t;
     p[k]+=slope*gap*t*(1-.5*t);
     if(p.some(v=>v<.003||v>.997))return;
     if(forward)current.push(p);else current.unshift(p);
   }
 }
 return {bridge:true,selection,guide:{paths,styles:style,ground:plan.ground,guideCanvas:plan.guideCanvas},
   changes:[closer?'Preview a one-third reduction in the gap between the inner ends of paths '+a.id+' and '+b.id+'. The strokes stay separate.':'Extend the facing ends of paths '+a.id+' and '+b.id+' across the gap in the drawing.',
    'Keep the original points, outer ends, line weights and other paths in place.']};
}
