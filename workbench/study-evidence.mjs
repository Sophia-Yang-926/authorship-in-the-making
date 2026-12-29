import {lab} from './color-lab.mjs?v=research13-wb23';

// Estimates of possible edge supports, never labels for an object or an
// artist's intent. Use a fixed sampling resolution so scans are comparable.
export function measureStudy({data,width:w,height:h}) {
 const none={support:'uncertain',marks:0,separated:0,similar:0,color:0,value:0};
 if(!data||w<16||h<16||data.length!==4*w*h)return none;
 const c=new Float32Array(w*h*3);
 for(let j=0,i=0;i<data.length;i+=4,j+=3){
  const a=data[i+3]/255;
  lab(Math.round(255+(data[i]-255)*a),Math.round(255+(data[i+1]-255)*a),Math.round(255+(data[i+2]-255)*a),c,j);
 }
 const d2=(i,j)=>(c[i]-c[j])**2+(c[i+1]-c[j+1])**2+(c[i+2]-c[j+2])**2;
 let marks=0,separated=0,similar=0,color=0,value=0;
 // Find thin dark, bright or chromatic marks along both axes. Check that
 // *both* exterior samples extend into stable fills before counting a pair.
 const unit=Math.max(w,h)/400,steps=[...new Set([2,4,7,10].map(r=>Math.max(2,Math.round(r*unit))))];
 for(const horizontal of [true,false]){
  const length=horizontal?w:h,count=horizontal?h:w,step=horizontal?3:w*3;
  for(let line=0;line<count;line+=2){
   const offset=horizontal?line*w*3:line*3;
   for(let x=3;x<length-3;x++){
    const i=offset+x*step;
    if(d2(i-step,i)<16&&d2(i+step,i)<16)continue;
    for(const radius of steps){
     const pad=Math.max(1,Math.round(radius/2));
     if(x<radius+pad||x+radius+pad>=length)break;
     const left=i-radius*step,right=i+radius*step;
     if(d2(i,left)<225||d2(i,right)<225)continue;
     if(d2(left,left-pad*step)>49||d2(right,right+pad*step)>49)continue;
     // A soft transition between two fields is not an outline.
     let dot=0;
     for(let k=0;k<3;k++)dot+=(c[left+k]-c[i+k])*(c[right+k]-c[i+k]);
     if(dot<=0)continue;
     marks++;
     const dist=d2(left,right),l=(c[left]-c[right])**2;
     if(dist>=144){
      separated++;
      if(dist-l>=100)color++;
      if(l>=100)value++;
     }else if(dist<=49)similar++;
     x+=Math.max(1,Math.floor(radius/2));
     break;
    }
   }
  }
 }
 // These are conservative preview heuristics, not psychophysical thresholds.
 // A monochrome line on paper must not be treated as two painted shapes.
 const enough=separated>=Math.max(5,.14*marks);
 let support='uncertain';
 if(enough&&color>=.42*separated)support='color';
 else if(enough&&value>=.55*separated)support='value';
 else if(marks>=8&&similar>=.76*marks)support='line';
 return {support,marks,separated,similar,color,value};
}
async function sampleFlat(flat){
 const image=new Image();
 image.src=flat;
 await image.decode();
 const canvas=document.createElement('canvas'),k=Math.min(1,400/Math.max(image.naturalWidth,image.naturalHeight));
 const w=canvas.width=Math.max(1,Math.round(image.naturalWidth*k)),h=canvas.height=Math.max(1,Math.round(image.naturalHeight*k));
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,0,0,w,h);
 return ctx.getImageData(0,0,w,h);
}
export async function studyEvidence(flat){return measureStudy(await sampleFlat(flat))}

// Compare flat interiors only. Edges are expected to change. This is a
// review cue, never approval, rejection or a reason to spend another call.
export async function checkFills(previous,revised){
 const [a,b]=await Promise.all([sampleFlat(previous),sampleFlat(revised)]);
 if(a.width!==b.width||a.height!==b.height)return null;
 const {width:w,height:h}=a;
 const bins=Array.from({length:9},()=>({total:0,flat:0,changed:0})),v=new Float32Array(6);
 let changed=0,flat=0;
 const same=(i,j)=>Math.abs(a.data[i]-a.data[j])+Math.abs(a.data[i+1]-a.data[j+1])+Math.abs(a.data[i+2]-a.data[j+2])<20;
 for(let y=4;y<h-4;y+=2)for(let x=4;x<w-4;x+=2){
  const i=4*(y*w+x),q=bins[Math.floor(3*y/h)*3+Math.floor(3*x/w)];
  q.total++;
  if(a.data[i+3]<250||b.data[i+3]<250||!same(i,i-16)||!same(i,i+16)||!same(i,i-16*w)||!same(i,i+16*w))continue;
  flat++;q.flat++;
  lab(a.data[i],a.data[i+1],a.data[i+2],v,0);lab(b.data[i],b.data[i+1],b.data[i+2],v,3);
  if((v[0]-v[3])**2+(v[1]-v[4])**2+(v[2]-v[5])**2>=15**2){q.changed++;changed++}
 }
 const high=bins.map((q,i)=>({...q,i})).filter(q=>q.changed>=Math.max(20,.2*q.flat,.06*q.total)).sort((x,y)=>y.changed-x.changed);
 if(!high.length||!flat)return null;
 const areas=['upper left','upper center','upper right','middle left','center','middle right','lower left','lower center','lower right'];
 const area=high.length>=5?'several regions':areas[high[0].i];
 return {area,flat,changed,grid:bins};
}
export function fillCheckLabel(area){
 return area==='several regions'?'The color of previously uniform areas changed in several regions. Compare the two study versions before continuing.':
 'Compare the '+area+' with the preceding study. Some previously uniform areas changed color.';
}

