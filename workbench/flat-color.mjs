// Structural study for the browser. Reduce pigment variation within a shape,
// then use a common set of opaque fills across the whole painting.
function smooth(data,w,h) {
 const out=Float32Array.from(data);
 const radius=Math.max(1,Math.min(w,h)/68);
 // Average locally in both directions. A sharp color change stops the average.
 for(const size of [radius,.55*radius,.28*radius]){
  const weights=Float32Array.from({length:766},(_,d)=>Math.exp(-1/size-(d/88)**2));
  function pass(start,stride,count,lines,step){
   for(let l=0;l<lines;l++){
    let prev=start+l*step;
    for(let n=1;n<count;n++){
     const j=prev+stride;
     const delta=Math.abs(data[j]-data[prev])+Math.abs(data[j+1]-data[prev+1])+Math.abs(data[j+2]-data[prev+2]);
     const a=weights[delta];
     for(let k=0;k<3;k++)out[j+k]+=a*(out[prev+k]-out[j+k]);
     prev=j;
    }
   }
  }
  pass(0,3,w,h,w*3);pass((w-1)*3,-3,w,h,w*3);
  pass(0,w*3,h,w,3);pass((h-1)*w*3,-w*3,h,w,3);
 }
 return out;
}

// Give differences in hue a little more weight than shifts in neutral values.
// This preserves small, saturated marks that occupy little of the canvas.
function distance(r,g,b,p){
 const x=r-p[0],y=g-p[1],z=b-p[2];
 return x*x+y*y+z*z+0.95*((x-y)**2+(z-y)**2);
}
function closest(a,i,colors) {
 let best=Infinity,k=0;
 for(let v=0;v<colors.length;v++){
  const d=distance(a[i],a[i+1],a[i+2],colors[v]);
  if(d<best){best=d;k=v}
 }
 return k;
}
function palette(data) {
 const bins=new Map();
 for(let i=0;i<data.length;i+=3){
  const r=data[i],g=data[i+1],b=data[i+2],id=(r>>3)*1024+(g>>3)*32+(b>>3);
  let bin=bins.get(id);
  if(!bin){bin=[0,0,0,0];bins.set(id,bin)}
  bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++;
 }
 const samples=Array.from(bins.values(),([r,g,b,n])=>[r/n,g/n,b/n,n]);
 samples.sort((a,b)=>b[3]-a[3]);
 const colors=[samples[0].slice(0,3)];
 while(colors.length<14){
  let top=0,pick=null;
  for(const s of samples){
   const d=distance(s[0],s[1],s[2],colors[closest(s,0,colors)]);
   const score=d*Math.pow(s[3],.28);
   if(d>975&&score>top){top=score;pick=s}
  }
  if(!pick)break;
  colors.push(pick.slice(0,3));
 }
 for(let t=0;t<9;t++){
  const sums=colors.map(()=>[0,0,0,0]);
  for(const s of samples){
   const row=sums[closest(s,0,colors)];
   for(let k=0;k<3;k++)row[k]+=s[k]*s[3];
   row[3]+=s[3];
  }
  sums.forEach((sum,i)=>{if(sum[3])colors[i]=sum.slice(0,3).map(x=>x/sum[3])});
 }
 return colors.map(c=>c.map(Math.round));
}

// Label connected shapes, then fill tiny islands from the nearest surviving
// region. Keep long continuous lines and distinctive small color accents.
function consolidate(ids,colors,w,h) {
 const n=w*h,seen=new Uint8Array(n),queue=new Int32Array(n);
 const minimum=Math.max(6,Math.round(n*.00044));
 const long=Math.max(8,Math.min(w,h)*.075);
 const accent=colors.map(c=>Math.max(...c)-Math.min(...c)>55);
 let survivorCount=0,maxSize=0,largest=0;
 for(let k=0;k<n;k++){
  if(seen[k])continue;
  const v=ids[k];let end=1,lo=w,hi=0,top=h,bottom=0;
  queue[0]=k;seen[k]=1;
  for(let head=0;head<end;head++){
   const i=queue[head],x=i%w,y=(i/w)|0;
   lo=Math.min(x,lo);hi=Math.max(x,hi);top=Math.min(top,y);bottom=Math.max(bottom,y);
   if(x>0&&!seen[i-1]&&ids[i-1]===v){seen[i-1]=1;queue[end++]=i-1}
   if(x<w-1&&!seen[i+1]&&ids[i+1]===v){seen[i+1]=1;queue[end++]=i+1}
   if(i>=w&&!seen[i-w]&&ids[i-w]===v){seen[i-w]=1;queue[end++]=i-w}
   if(i<n-w&&!seen[i+w]&&ids[i+w]===v){seen[i+w]=1;queue[end++]=i+w}
  }
  if(end>maxSize){maxSize=end;largest=v}
  const keep=end>=minimum||(end>=minimum*.18&&(accent[v]||Math.max(hi-lo,bottom-top)>=long));
  if(keep)survivorCount+=end;
  else for(let j=0;j<end;j++)ids[queue[j]]=255;
 }
 if(!survivorCount){ids.fill(largest);return}
 let tail=0;
 for(let i=0;i<n;i++)if(ids[i]!==255)queue[tail++]=i;
 for(let k=0;k<tail;k++){
  const i=queue[k],x=i%w;
  if(x>0&&ids[i-1]===255){ids[i-1]=ids[i];queue[tail++]=i-1}
  if(x<w-1&&ids[i+1]===255){ids[i+1]=ids[i];queue[tail++]=i+1}
  if(i>=w&&ids[i-w]===255){ids[i-w]=ids[i];queue[tail++]=i-w}
  if(i<n-w&&ids[i+w]===255){ids[i+w]=ids[i];queue[tail++]=i+w}
 }
}

// A local vote regularizes the contour without blending the two adjacent fills.
function tidy(ids,w,h,r,count){
 const out=ids.slice(),votes=new Uint16Array(count);
 for(let y=r;y<h-r;y++)for(let x=r;x<w-r;x++){
  const p=y*w+x,v=ids[p];
  if(ids[p-r]===v&&ids[p+r]===v&&ids[p-w*r]===v&&ids[p+w*r]===v)continue;
  votes.fill(0);
  for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++)votes[ids[p+j*w+k]]++;
  let best=v;
  for(let k=0;k<count;k++)if(votes[k]>votes[best])best=k;
  // A narrow stroke spanning the window is still a structural feature.
  if(votes[v]<2*r+1||votes[best]>votes[v]*2)out[p]=best;
 }
 return out;
}
export function flatColors(rgb,w,h,lines=true) {
 const averaged=smooth(rgb,w,h),colors=palette(averaged);
 let ids=new Uint8Array(w*h);
 for(let i=0;i<ids.length;i++)ids[i]=closest(averaged,3*i,colors);
 consolidate(ids,colors,w,h);
 const radius=Math.max(1,Math.round(Math.min(w,h)/185));
 for(const r of [radius,radius,1])ids=tidy(ids,w,h,r,colors.length);
 consolidate(ids,colors,w,h);
 if(lines)retainLines(rgb,ids,colors,w,h);
 const rgba=new Uint8ClampedArray(w*h*4);
 for(let i=0;i<ids.length;i++){
  const c=colors[ids[i]];
  rgba[i*4]=c[0];rgba[i*4+1]=c[1];rgba[i*4+2]=c[2];rgba[i*4+3]=255;
 }
 return rgba;
}


// A dark mark is a candidate only if both sides are lighter. This avoids
// outlining every color boundary. Long connected ridges get a single flat ink
// from the study palette, never a copy of the textured source pixels.
function retainLines(rgb,ids,colors,w,h){
 const n=w*h,light=new Float32Array(n),ridge=new Uint8Array(n);
 const value=(r,g,b)=>.213*r+.715*g+.072*b;
 const levels=colors.map(c=>value(...c)),ink=levels.indexOf(Math.min(...levels));
 const raw=new Float32Array(n);
 for(let i=0;i<n;i++)raw[i]=value(rgb[3*i],rgb[3*i+1],rgb[3*i+2]);
 for(let i=w;i<n-w;i++)light[i]=(raw[i]*4+raw[i-1]+raw[i+1]+raw[i-w]+raw[i+w])/8;
 const short=Math.min(w,h),r=Math.max(2,Math.round(short/118)),d=Math.max(1,Math.round(r*.707));
 const offsets=[r,r*w,d*w+d,d*w-d];
 for(let y=r+1;y<h-r-1;y++)for(let x=r+1;x<w-r-1;x++){
  const i=y*w+x;
  if(light[i]>levels[ink]+64)continue;
  let strength=0;
  for(const k of offsets)strength=Math.max(strength,Math.min(light[i+k],light[i-k])-light[i]);
  if(strength>21)ridge[i]=strength>=39?2:1;
 }
 const adjacent=[-w-1,-w,-w+1,-1,1,w-1,w,w+1],path=new Int32Array(n);
 for(let p=0;p<n;p++){
  if(!ridge[p])continue;
  let end=1,strong=ridge[p]===2?1:0,x0=w,x1=0,y0=h,y1=0;
  path[0]=p;ridge[p]=0;
  for(let j=0;j<end;j++){
   const i=path[j],x=i%w,y=Math.floor(i/w);
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   for(const k of adjacent){
    const a=i+k;
    if(!ridge[a])continue;
    if(ridge[a]===2)strong++;
    ridge[a]=0;path[end++]=a;
   }
  }
  const length=Math.max(x1-x0,y1-y0);
  if(length<Math.max(7,short*.052)||strong<.19*end||end>length*r*2.5)continue;
  for(let j=0;j<end;j++)ids[path[j]]=ink;
 }
}
