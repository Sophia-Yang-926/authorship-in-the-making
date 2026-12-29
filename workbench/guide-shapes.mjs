// Geometry is inferred from the current flat study. Keep positions normalized
// and estimate widths in the guide's pixel space so every result stays editable.
const clip=(v,lo=0,hi=1)=>Math.max(lo,Math.min(v,hi));
const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mid=(a,b,u=.5)=>[a[0]*(1-u)+b[0]*u,a[1]*(1-u)+b[1]*u];
export const signedArea=points=>points.reduce((a,[x,y],i)=>{
 const [u,v]=points[(i+1)%points.length];return a+x*v-u*y;
},0)/2;
export function bounds(p){
 const x=p.map(a=>a[0]),y=p.map(a=>a[1]),l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y);
 return {l,r,t,b,c:[(l+r)/2,(t+b)/2],width:r-l,height:b-t,span:Math.max(r-l,b-t)};
}
function simplify(points,tolerance) {
 if(points.length<3)return points;
 const selected=new Uint8Array(points.length),stack=[[0,points.length-1]];
 selected[0]=selected[points.length-1]=1;
 while(stack.length){
  const [i,j]=stack.pop(),[x,y]=points[i],dx=points[j][0]-x,dy=points[j][1]-y,len=dx*dx+dy*dy;
  let at=-1,largest=tolerance*tolerance;
  for(let k=i+1;k<j;k++){
   const a=points[k][0]-x,b=points[k][1]-y,u=len?clip((a*dx+b*dy)/len):0;
   const delta=(a-dx*u)**2+(b-dy*u)**2;
   if(delta>largest){largest=delta;at=k}
  }
  if(at!==-1){selected[at]=1;stack.push([i,at],[at,j])}
 }
 return points.filter((_,i)=>selected[i]);
}
function shortenLoop(p,eps){
 // Rotate the loop so its seam is near a corner. Simplify two open arcs.
 const far=(a)=>p.reduce((idx,q,i)=>d(q,a)>d(p[idx],a)?i:idx,0);
 const a=far(p[0]),b=far(p[a]),i=Math.min(a,b),j=Math.max(a,b);
 const left=p.slice(i,j+1),right=p.slice(j).concat(p.slice(0,i+1));
 let result;
 for(let round=0;round<8;round++){
  result=[...simplify(left,eps).slice(0,-1),...simplify(right,eps).slice(0,-1)];
  if(result.length<4&&eps>.55){eps*=.57;continue}
  if(result.length>43){eps*=1.24;continue}
  break;
 }
 return result;
}
function regionLoop({labels,w,h},r){
 const stride=w+1,edges=new Map();
 function edge(from,to){
  const prev=edges.get(from);
  if(prev)prev.push(to);else edges.set(from,[to]);
 }
 for(let y=r.y0;y<=r.y1;y++)for(let x=r.x0;x<=r.x1;x++){
  const i=y*w+x,s=y*stride+x;
  if(labels[i]!==r.id)continue;
  if(!y||labels[i-w]!==r.id)edge(s,s+1);
  if(x+1===w||labels[i+1]!==r.id)edge(s+1,s+1+stride);
  if(y+1===h||labels[i+w]!==r.id)edge(s+1+stride,s+stride);
  if(!x||labels[i-1]!==r.id)edge(s+stride,s);
 }
 let biggest=[],area=0;
 while(edges.size){
  const start=edges.keys().next().value;
  let here=start,prev=null,chain=[];
  do{
   chain.push([here%stride,Math.floor(here/stride)]);
   const next=edges.get(here);if(!next?.length)break;
   let p=next.length-1;
   if(p>0&&prev!==null){
    const dir=here-prev,right=dir===1?stride:dir===stride?-1:dir===-1?-stride:1;
    const k=next.indexOf(here+right);if(k>=0)p=k;
   }
   const end=next.splice(p,1)[0];if(!next.length)edges.delete(here);
   prev=here;here=end;
  }while(here!==start);
  const a=signedArea(chain);
  if(a>area){area=a;biggest=chain}
 }
 return biggest;
}

// Trace a narrow mark along its centre. A closed fill would otherwise give
// a dark band two separate outlines. Preserve branches as separate paths.
function midline({labels,w},r){
 const W=r.x1-r.x0+3,H=r.y1-r.y0+3,n=W*H,mask=new Uint8Array(n);
 const off=[-W,-W+1,1,W+1,W,W-1,-1,-W-1];
 for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++)mask[y*W+x]=Number(labels[(y-1+r.y0)*w+x-1+r.x0]===r.id);
 for(let t=0;t<16;t++){
  let moved=false;
  for(const phase of [0,1]){
   const cut=[];
   for(let i=W+1;i<n-W-1;i++){
    if(!mask[i])continue;
    let sum=0,changes=0,last=mask[i+off[7]];
    for(const k of off){const v=mask[i+k];if(!last&&v)changes++;sum+=v;last=v}
    if(sum<2||sum>6||changes!==1)continue;
    const a=mask[i-W],b=mask[i+1],c=mask[i+W],e=mask[i-1];
    if(phase?(a*b*e||a*c*e):(a*b*c||b*c*e))continue;
    cut.push(i);
   }
   if(cut.length)moved=true;
   for(const i of cut)mask[i]=0;
  }
  if(!moved)break;
 }
 const first=mask.indexOf(1);
 if(first===-1)return [];
 function farthest(start){
  const before=new Int32Array(n).fill(-1),q=[start];
  before[start]=start;
  for(let i=0;i<q.length;i++)for(const k of off){
   const j=q[i]+k;
   if(mask[j]&&before[j]===-1){before[j]=q[i];q.push(j)}
  }
  const seq=[q.at(-1)];
  while(seq.at(-1)!==start)seq.push(before[seq.at(-1)]);
  return seq;
 }
 const chain=farthest(farthest(first)[0]);
 if(chain.length<4)return [];
 return chain.map(i=>[i%W+r.x0-.5,Math.floor(i/W)+r.y0-.5]);
}
function roundCorners(p,weight){
 if(!weight||p.length>48)return p;
 const q=[];
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length];
  q.push(mid(a,b,weight),mid(b,a,weight));
 }
 return q;
}
export function contourFor(segments,r,stroke=false,detail=1){
 const {w,h}=segments;
 const scale=Math.max(w,h)/240;
 let p;
 if(stroke){
  p=midline(segments,r);if(!p.length)return null;
  p=simplify(p,Math.max(1,(r.span>.12?1.65:1.1)*scale)*detail);
  if(p.length>96||bounds(p).span<Math.max(3,r.span*Math.min(w,h)*.33))return null;
 }else{
  const ring=regionLoop(segments,r);if(ring.length<4)return null;
  const eps=clip(.7+r.depth*.43,.78,3.3)*Math.max(.55,scale)*detail;
  p=shortenLoop(ring,eps);
  if(p.length<3||p.length>110||Math.abs(signedArea(p))<2.5)return null;
  if(r.compact<.79)p=roundCorners(p,r.compact<.4?.19:.14);
 }
 return p.map(([x,y])=>[x/w,y/h]);
}

