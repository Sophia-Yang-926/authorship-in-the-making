// Locate short groups of parallel dark marks in the chosen colour reference.
// Compare each line with two flanks across it. A single sharp edge, a darker
// plane or a regular grid of points is insufficient evidence for hatching.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export function parallelMarks(reference){
 const {width:w,height:h,data}=reference||{};
 if(!(w*h<=180000)||Math.min(w,h)<36||data?.length!==w*h*4)return;
 const values=new Float32Array(w*h);
 for(let i=0;i<values.length;i++)values[i]=(.213*data[4*i]+.715*data[4*i+1]+.072*data[4*i+2]);
 const at=(x,y)=>values[clamp(Math.round(y),0,h-1)*w+clamp(Math.round(x),0,w-1)];
 const pitch=Math.min(w,h),unit=pitch/150;
 const reach=Math.max(4,Math.round(.034*pitch)),minimum=Math.ceil(reach*1.4);
 const lines=[];
 const count=Math.max(1,Math.round(unit*1.5));
 // Sample the centre of the mark, the paper on either side, and then its
 // neighbours on the same normal. A consistent direction matters more than
 // the exact number of strokes drawn in a raster image.
 for(let theta=0;theta<12;theta++){
   const angle=theta*Math.PI/12,c=Math.cos(angle),s=Math.sin(angle);
   const response=new Float32Array(w*h);
   for(let y=4;y<h-4;y++)for(let x=4;x<w-4;x++){
      const v=values[y*w+x];
      if(v>142)continue;
      let score=0;
      for(const r of [2.1,3.3]){
        const left=at(x+s*r*unit,y-c*r*unit),right=at(x-s*r*unit,y+c*r*unit);
        score=Math.max(score,Math.min(left-v,right-v)+Math.min(32,(left+right)*.5-v-Math.min(left-v,right-v))*.5);
      }
      if(score>=28)response[y*w+x]=score;
   }
   const sample=(x,y)=>response[clamp(Math.round(y),0,h-1)*w+clamp(Math.round(x),0,w-1)];
   const quality=(x,y)=>{
     let sum=0,n=0;
     for(let j=-reach;j<=reach;j++){
       const strength=sample(x+c*j,y+s*j);
       if(strength>0){sum+=Math.min(strength,160);n++}
     }
     return n>=minimum?sum/(2*reach+1):0;
   };
   for(let y=reach;y<h-reach;y+=count)for(let x=reach;x<w-reach;x+=count){
     if(!response[y*w+x])continue;
     const primary=quality(x,y);
     if(primary<42)continue;
     const neighbours=[];
     for(const sign of [-1,1]){
       let best;
       for(let k=4;k<=8;k++){
         const u=x+sign*s*k*unit,v=y-sign*c*k*unit;
         const q=quality(u,v);
         if(q>=36&&(!best||q>best.q))best={q,k};
       }
       if(best)neighbours.push(best);
     }
     if(neighbours.length!==2||Math.abs(neighbours[0].k-neighbours[1].k)>2)continue;
     const score=primary+neighbours[0].q+neighbours[1].q;
     if(score>=156)lines.push({x:x/w,y:y/h,c,s,score,span:2*reach/pitch,interval:(neighbours[0].k+neighbours[1].k)/300});
   }
 }
 return lines.sort((a,b)=>b.score-a.score)[0];
}
