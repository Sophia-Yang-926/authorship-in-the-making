// Use region measurements to check spatial requests about named colors.
// A guide returned by Gemini is structural. Never identify its nth path
// with a named color or infer an object's identity from its gray value.
import {componentHex} from './color-lab.mjs?v=adaptive10';

const names=/\b(red|crimson|maroon|brown|black|gr[ae]y|olive|ivory|cream|orange|ochre|gold|yellow|lime|green|jade|teal|turquoise|blue|violet|purple|pink|magenta|white)s?\b/g;
const hueName=k=>({crimson:'red',maroon:'red',ivory:'white',cream:'white',gold:'yellow',lime:'green',jade:'green',gray:'grey',turquoise:'teal',purple:'violet'})[k]||k;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const center=r=>[r.box[0]+r.box[2]/2,r.box[1]+r.box[3]/2];

function family(r){
 const c=Math.hypot(r.a,r.b);
 if(r.L>83&&c<18)return 'white';
 if(r.L<18&&c<15)return 'black';
 if(c<11)return 'grey';
 const h=(Math.atan2(r.b,r.a)*180/Math.PI+360)%360;
 if(h<16||h>=352)return r.L>60?'pink':'red';
 if(h<48)return r.L>73?'pink':r.L<42&&h>31?'brown':'red';
 if(h<77)return r.L<52?'brown':'orange';
 if(h<112)return r.L<65?'ochre':'yellow';
 if(h<124)return 'olive';
 if(h<164)return 'green';
 if(h<211)return 'teal';
 if(h<296)return 'blue';
 if(h<329)return 'violet';
 return 'magenta';
}

function findGroups(regions,s,kind){
 const items=regions.filter(r=>!r.carrier&&!r.gap&&r.area<.24&&r.span<.92&&r.area>.00055&&family(r)===kind)
  .sort((a,b)=>b.area-a.area);
 if(!items.length)return [];
 const wide=/\b(gap|apart|separate|closer|together|between)\b/.test(s);
 const top=wide||/\b(two|both)\b/.test(s)?2:/\b(largest|biggest|single|one|smallest|shape|mark|patch|field|dot)\b/.test(s)?1:5;
 if(/\bsmallest\b/.test(s))items.reverse();
 if(wide&&items.length>1){
  const next=items.slice(1).find(r=>dist(center(r),center(items[0]))>.16);
  if(!next)return [];
  return [items[0],next];
 }
 return items.slice(0,top);
}
function transform(r,s,group){
 const [x,y]=center(r);
 const [, ,w,h]=r.box;
 const move=/\b(move|shift|put|place|bring|relocate|push|pull|position|towards?|should be|belong)\b/.test(s);
 const wide=/\b(gap|apart|separate|spacing|space between)\b/.test(s);
 const close=/\b(closer|together|narrow the gap|close the gap)\b/.test(s);
 const fixed=/\b(keep|leave|stay|remain|preserve)\b.{0,68}\b(unchanged|in place|where|fixed|still)\b/.test(s);
 const grow=/\b(enlarge|grow|increase the size|make .{0,42}(bigger|larger))\b/.test(s);
 const shrink=/\b(shrink|reduce the size|make .{0,42}(smaller|tiny))\b/.test(s);
 const small=/\b(keep|leave|remain)\b.{0,64}\b(small|tiny)\b/.test(s);
 if(!fixed&&!move&&!wide&&!close&&!grow&&!shrink&&!small)return;
 let scale=shrink?.74:grow?1.22:small?Math.min(1,.113/Math.max(w,h)):1;
 let dx=0,dy=0;
 if(!fixed&&group.length===2&&(wide||close)){
  const c=center(group.find(q=>r.id!==q.id));
  const d=dist([x,y],c);
  if(d>.01){
   const gap=close?-Math.min(d*.18,.09):Math.min(.088,Math.max(.037,(.8-d)*.18));
   dx=(x-c[0])*gap/d;dy=(y-c[1])*gap/d;
  }
 }else if(!fixed&&move){
  // A direction is a relative shift. A named zone is a destination.
  const to=s.split(/\b(?:towards?|to|into|in|at|should be)\b/).at(-1);
  const zone=to!==s||/\b(?:upper|lower|top|bottom)[ -](?:left|right|center|centre)\b/.test(s);
  const a=/\bleft\b/.test(to)?-.5:/\bright\b/.test(to)?.5:/\b(center|centre|middle)\b/.test(to)?0:null;
  const b=/\b(top|up|upper|higher)\b/.test(to)?-.5:/\b(bottom|down|lower)\b/.test(to)?.5:/\b(center|centre|middle)\b/.test(to)?0:null;
  if(a===null&&b===null)return;
  dx=a===null?0:zone?.5+a*.58-(x*.78+.5*.22):a*.22;
  dy=b===null?0:zone?.5+b*.58-(y*.78+.5*.22):b*.22;
 }
 scale=Math.min(scale,.98/w,.98/h);
 const destX=clamp(x+dx,.008+w*scale/2,.992-w*scale/2);
 const destY=clamp(y+dy,.008+h*scale/2,.992-h*scale/2);
 return {id:r.id,point:([a,b])=>[destX+(a-x)*scale,destY+(b-y)*scale],to:[destX,destY],scale,from:[x,y]};
}
export function colorPlacements(note,features){
 const found=[],unresolved=[],used=new Set(),steps=new Map();
 const input=String(note||'').toLowerCase().replace(/[’]/g,"'");
 for(const clause of input.split(/[,.;!?\n]|\b(?:but|while|then|and (?=move|keep|leave|push|bring|shift|put|place|shrink|make|enlarge))\b/)){
  const keys=[...new Set([...clause.matchAll(names)].map(m=>hueName(m[1])))];
  if(!keys.length)continue;
  // Measurements cannot resolve a semantic object or a relative arrangement
  // between two differently colored objects. Keep the AI proposal in that case.
  if(keys.length!==1||/\b(never|not|except|avoid|don't|without|no|swap|switch|replace|change|recolor|turn)\b/.test(clause)){
    unresolved.push(...keys);continue;
  }
  const key=keys[0];
  const selected=findGroups(features.rs,clause,key);
  const chosen=selected.map(r=>[r,transform(r,clause,selected)]).filter(([,t])=>t);
  if(!chosen.length||chosen.some(([r])=>used.has(r.id))){unresolved.push(key);continue}
  for(const [r,t] of chosen){
   used.add(r.id);steps.set(r.id,{...t,hue:key,color:componentHex(r)});
  }
  found.push(key);
 }
 return {steps,found:[...new Set(found)],unresolved:[...new Set(unresolved)]};
}

