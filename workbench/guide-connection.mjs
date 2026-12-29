// Verify an explicit request to join two groups with a stroke. Use only
// the shapes in this proposal. A projecting stroke is never added to a
// canvas with no candidate line, a panel boundary, or an ambiguous gap.
const N=96;
function silhouette(g){
 const cells=new Uint8Array(N*N),areas=g.styles||[];
 for(let k=0;k<g.paths.length;k++){
  if(!areas[k]?.fill)continue;
  const p=g.paths[k];
  for(let j=0;j<N;j++){
   const y=(j+.5)/N,xx=[];
   for(let n=0,m=p.length-1;n<p.length;m=n++){
    const a=p[n],b=p[m];
    if((a[1]>y)!==(b[1]>y))xx.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));
   }
   xx.sort((a,b)=>a-b);
   for(let n=1;n<xx.length;n+=2)cells.fill(1,j*N+Math.max(0,Math.ceil(xx[n-1]*N-.5)),j*N+Math.min(N,Math.ceil(xx[n]*N-.5)));
  }
 }
 return cells;
}
const sample=(cells,a,i,j)=>cells[a?i*N+j:j*N+i];
// Look for a low-occupancy interval near the middle. Both sides must
// contain substantial areas. Prefer broad separations over fine texture.
function separation(cells){
 let best;
 for(const axis of [0,1]){
  const profile=new Array(N).fill(0);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++)profile[i]+=sample(cells,axis,i,j);
  const total=profile.reduce((a,b)=>a+b,0);
  if(total<N*N*.035)continue;
  const threshold=Math.max(1,total/N*.24);
  for(let from=0;from<N;){
   if(profile[from]>threshold){from++;continue}
   let to=from+1;while(to<N&&profile[to]<=threshold)to++;
   const mid=(from+to)/2,left=profile.slice(0,from).reduce((a,b)=>a+b,0),right=profile.slice(to).reduce((a,b)=>a+b,0);
   const fraction=Math.min(left,right)/total;
   if(fraction>=.14&&to-from>=3&&Math.abs(mid/N-.5)<.18){
    const score=(to-from)*Math.sqrt(fraction)/(1+Math.abs(mid/N-.5)*4);
    if(!best||score>best.score)best={axis,from,to,mid,score};
   }
   from=to;
  }
 }
 return best;
}
function endpoint(cells,split,direction){
 const {axis,from,to}=split;
 const edge=direction<0?from:to;
 let best;
 for(let i=2;i<N-2;i++){
  const depth=(i+.5-edge)*direction/N;
  if(depth<.021||depth>.30)continue;
  for(let j=16;j<N-16;j++){
   if(!sample(cells,axis,i,j))continue;
   let count=0;
   for(let y=j-2;y<=j+2;y++)for(let x=i-2;x<=i+2;x++)count+=sample(cells,axis,x,y);
   if(count<16)continue;
   const cost=Math.abs(depth-.085)+Math.abs((j+.5)/N-.5)*.64+(25-count)*.004;
   if(!best||cost<best.cost)best={cost,pt:(axis?[j,i]:[i,j]).map(n=>(n+.5)/N)};
  }
 }
 return best?.pt;
}
function touchesBoth(path,split,cells){
 const {axis:a,from,to}=split;
 let first=false,last=false,crosses=false;
 for(let k=1;k<path.length;k++){
  const p=path[k-1],q=path[k];
  const steps=Math.max(1,Math.ceil(N*2*Math.hypot(q[0]-p[0],q[1]-p[1])));
  for(let n=0;n<=steps;n++){
   const point=p.map((v,i)=>v+(q[i]-v)*n/steps);
   const i=Math.min(N-1,Math.floor(point[a]*N)),j=Math.min(N-1,Math.floor(point[1-a]*N));
   if(i>=from&&i<to&&j>=N*.26&&j<N*.74)crosses=true;
   if(!sample(cells,a,i,j))continue;
   if(i<from)first=true;
   if(i>=to)last=true;
  }
 }
 return first&&last&&crosses;
}
function align(points,x,y,canvas){
 const [w,h]=canvas,physical=q=>[q[0]*w,q[1]*h];
 const p=points.map(physical),a=physical(x),b=physical(y);
 const [dx,dy]=p.at(-1).map((v,i)=>v-p[0][i]),length2=dx*dx+dy*dy;
 if(length2<(.06*Math.min(w,h))**2)return;
 const [u,v]=b.map((n,i)=>n-a[i]);
 const distance=Math.hypot(u,v);
 if(distance>Math.sqrt(length2)*4)return;
 // Retain the candidate's bends, limiting their excursion after stretching.
 const path=p.map(([tx,ty])=>{
  tx-=p[0][0];ty-=p[0][1];
  const t=(tx*dx+ty*dy)/length2;
  const offset=(ty*dx-tx*dy)/length2*Math.min(1,Math.sqrt(length2)/distance);
  return [(a[0]+t*u-offset*v)/w,(a[1]+t*v+offset*u)/h].map(n=>Math.round(n*10000)/10000);
 });
 if(path.some(q=>q.some(n=>n<0||n>1)))return;
 return path;
}
export function checkConnection(g,rule,gutters=[],allowMove=false,canvas=g.guideCanvas||[768,768]){
 if(!rule?.center)return null;
 const unsure={state:'review',tone:rule.tone};
 if(gutters.length||rule.uncertain)return unsure;
 const cells=silhouette(g),split=separation(cells);
 if(!split)return unsure;
 const candidates=[];
 for(let i=0;i<g.paths.length;i++){
  const style=g.styles?.[i],p=g.paths[i];
  if(!style||style.closed||style.fill||!style.width)continue;
  const rgb=style.stroke.slice(1).match(/../g).map(x=>parseInt(x,16));
  const light=rgb[0]*.213+rgb[1]*.715+rgb[2]*.072;
  if(rule.tone==='light'&&light<171||rule.tone==='dark'&&light>99)continue;
  if(touchesBoth(p,split,cells))return {...unsure,state:'spanning',index:i};
  const len=Math.hypot(...p[0].map((v,j)=>(v-p.at(-1)[j])*canvas[j]));
  candidates.push({i,len,p});
 }
 if(!allowMove)return unsure;
 const a=endpoint(cells,split,-1),b=endpoint(cells,split,1);
 if(!a||!b)return unsure;
 for(const {p,i} of candidates.sort((a,b)=>b.len-a.len)){
  const path=align(p,a,b,canvas);
  if(!path||!touchesBoth(path,split,cells))continue;
  return {state:'aligned',tone:rule.tone,index:i,path};
 }
 return unsure;
}

