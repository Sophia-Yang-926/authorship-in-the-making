// Estimate recurring directions and bends from contrasting, connected marks.
// The shapes are measured in the selected study. A guide never receives raw
// pixels, only the axis and offsets of plausible narrow strokes.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
const quant=(a,p)=>a[Math.floor((a.length-1)*p)];
function connected(mask,w,h){
 const N=w*h,tmp=new Int32Array(N),all=[];
 for(let q=0;q<N;q++)if(mask[q]){
   let z=0,n=1,l=w,r=0,t=h,b=0;
   tmp[0]=q;mask[q]=0;
   while(z<n){
    const p=tmp[z++],y=Math.floor(p/w),x=p-y*w;
    if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;
    for(let a=-1;a<=1;a++)for(let d=-1;d<=1;d++){
      if(y+a<0||y+a>=h||x+d<0||x+d>=w)continue;
      const i=p+a*w+d;
      if(mask[i]){tmp[n++]=i;mask[i]=0}
    }
   }
   if(n<Math.max(7,.00055*N)||n>N*.085)continue;
   const dx=r-l+1,dy=b-t+1,m=Math.min(w,h);
   if(Math.max(dx,dy)<m*.105||Math.max(dx,dy)<1.24*Math.min(dx,dy))continue;
   const axis=dx>dy?'x':'y',size=axis==='x'?dx:dy;
   const rows=Array.from({length:size},()=>[]);
   for(let i=0;i<n;i++){
    const p=tmp[i],x=p%w,y=Math.floor(p/w);
    rows[axis==='x'?x-l:y-t].push(axis==='x'?y:x);
   }
   const width=med(rows.map(xs=>xs.length)),value=rows.map(med);
   if(width>m*.092||width>size*.235||width<1.2)continue;
   const radius=Math.max(1,Math.round(size*.053));
   const trace=value.map((v,i)=>med(value.slice(Math.max(0,i-radius),i+radius+1)));
   const raw=trace.map((v,i)=>v-trace[0]-(trace.at(-1)-trace[0])*i/(trace.length-1));
   const amp=Math.max(...raw)-Math.min(...raw),dev=med(raw);
   const profile=raw.map(v=>clamp((v-dev)/Math.max(1,amp*.5),-1,1));
   let sign=0,turns=0,prev=0;
   for(const v of profile){
    if(Math.abs(v-prev)<.45)continue;
    const s=Math.sign(v-prev);
    if(sign&&sign!==s)turns++;
    sign=s;prev=v;
   }
   all.push({x:(l+r+1)/(2*w),y:(t+b+1)/(2*h),span:size/(axis==='x'?w:h),across:Math.min(dx,dy)/m,axis,width:width/m,amp:amp/m,turns,profile});
 }
 return all;
}
export function strokeSamples(ref){
 if(!ref||ref.width<24||ref.height<24||ref.width*ref.height>180000||ref.data?.length!==ref.width*ref.height*4)return [];
 const {data,width:w,height:h}=ref,N=w*h;
 const v=new Uint8Array(N);
 for(let p=0;p<N;p++)v[p]=Math.round(.213*data[4*p]+.715*data[4*p+1]+.072*data[4*p+2]);
 const ordered=v.slice().sort(),mid=quant(ordered,.5),lo=Math.min(mid-26,quant(ordered,.092)),hi=Math.max(mid+30,quant(ordered,.938));
 const light=connected(v.map(q=>q>=hi),w,h).map(s=>({...s,tone:1}));
 const dark=connected(v.map(q=>q<=lo),w,h).map(s=>({...s,tone:-1}));
 return [...light,...dark].sort((a,b)=>b.span-a.span);
}
export function nearbySample(list,center,axis,sign,wave){
 return list.filter(a=>(!axis||a.axis===axis)&&(!wave||a.turns>=2&&a.amp>=.018))
  .map(q=>({q,cost:Math.hypot(q.x-center.x,q.y-center.y)+(q.tone===sign?0:.18)-Math.min(.25,q.span)*.48}))
  .filter(a=>a.cost<.46).sort((a,b)=>a.cost-b.cost)[0]?.q;
}
export function sampleAxis(list){
 let x=0,y=0;
 for(const q of list){
  const n=q.span*Math.min(.05,q.width)*(q.turns>1?2:1);
  if(q.axis==='x')x+=n;else y+=n;
 }
 return x>y*1.4?'x':y>x*1.4?'y':'';
}
