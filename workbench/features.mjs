function fail(s){throw Error(s)}
const level=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
function colorName(rgb){
 const [r,g,b]=rgb,m=Math.max(...rgb),n=Math.min(...rgb),s=m-n,v=level(rgb,0);
 if(s<20)return v<52?'charcoal':v>215?'ivory':v>155?'pearl grey':'slate grey';
 const h=(60*(m===r?(g-b)/s:m===g?2+(b-r)/s:4+(r-g)/s)+360)%360;
 const name=h<14||h>344?(v<100?'burgundy':v>160?'rose':'red'):h<41?(v<120?'umber':'orange'):h<65?'ochre':h<89?'olive':h<157?'green':h<190?'teal':h<249?'blue':h<292?'violet':'magenta';
 return (v<75?'deep ':v>195?'pale ':s<56?'muted ':'')+name;
}
function nearest(a,i,c){let best=1e9,k=0;for(let j=0;j<c.length;j++){
 const q=c[j],d=(q[0]-a[i])**2+1.4*(q[1]-a[i+1])**2+(q[2]-a[i+2])**2;
 if(d<best){k=j;best=d}
}return k}
function clusters(a){
 const n=Math.floor(a.length/3);
 let c=Array.from({length:14},(_,i)=>Array.from(a.subarray(3*Math.floor(n*(i+.5)/14),3*Math.floor(n*(i+.5)/14)+3)));
 for(let t=0;t<10;t++){
 let sums=c.map(()=>[0,0,0,0]);
 for(let i=0;i<a.length;i+=3){let s=sums[nearest(a,i,c)];s[0]+=a[i];s[1]+=a[i+1];s[2]+=a[i+2];s[3]++}
 c=sums.map((s,j)=>s[3]?s.slice(0,3).map(v=>Math.round(v/s[3])):c[j]);
 }return c
}
function measurePixels(data,w,h){
 const cs=clusters(data);
 let count=cs.map(()=>0),weights=Array(9).fill(0),all=0,xs=0,ys=0;
 let rows=[],cols=[],min=255,max=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let i=(y*w+x)*3,j=nearest(data,i,cs);count[j]++;
 const l=level(data,i);min=Math.min(min,l);max=Math.max(max,l);
 const dx=x?Math.abs(l-level(data,i-3)):0,dy=y?Math.abs(l-level(data,i-w*3)):0;
 const wt=Math.hypot(dx,dy);
 weights[3*Math.floor(y/h*3)+Math.floor(x/w*3)]+=wt;all+=wt;xs+=x/w*wt;ys+=y/h*wt;
 if(!rows[y]||wt>rows[y].wt)rows[y]={x,y,wt};
 if(!cols[x]||wt>cols[x].wt)cols[x]={x,y,wt};
 }
 const palette=cs.map((rgb,i)=>({hex:'#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''),rgb,name:colorName(rgb),share:+(count[i]*100/w/h).toFixed(1)})).sort((a,b)=>b.share-a.share).filter(q=>q.share>0);
 let region=['top left','upper center','top right','middle left','center','middle right','bottom left','lower center','bottom right'][weights.indexOf(Math.max(...weights))];
 if(!all) region='uniform field';
 const trace=(arr,vert)=>Array.from({length:7},(_,i)=>{const sl=arr.slice(Math.floor(arr.length*i/7),Math.floor(arr.length*(i+1)/7));
 const s=sl.reduce((a,p)=>a+p.wt,0)||1;
 const v=sl.reduce((a,p)=>a+p.wt*(vert?p.x/w:p.y/h),0)/s;
 return clamp(v,.08,.92)});
 return {palette:palette.filter((p,i)=>i===0||palette.slice(0,i).every(q=>Math.hypot(...p.rgb.map((v,k)=>v-q.rgb[k]))>34)).slice(0,6),contrastCenter:[xs/(all||1),ys/(all||1)],range:[Math.round(min),Math.round(max)],region,horizontal:trace(cols,false),vertical:trace(rows,true),grid:weights.map(x=>+(100*x/(all||1)).toFixed(1))};
}
function localPlans(m,note){
 const colors=[...new Set(m.palette.map(p=>p.name))].slice(0,4).join(', ');
 const tone='matte painting in '+colors+', broad overlapping translucent color planes with continuous ink marks';
 const base=note.trim().slice(0,130).replace(/[.,!?:;\s]+$/,'');
 const horizontal=(shift,scale=1)=>m.horizontal.map((y,i)=>[.02+i*.16,clamp(.5+(y-.5)*scale+shift,.04,.96)]);
 const vertical=(shift,scale=1)=>m.vertical.map((x,i)=>[clamp(.5+(x-.5)*scale+shift,.04,.96),.02+i*.16]);
 const px=m.contrastCenter[0]-.5,py=m.contrastCenter[1]-.5;
 let plans=[
 ['V','Widen the intervals','Keep the main shapes and separate their edges around the '+m.region+'.', (base||'Organic shapes')+', loose connected edges with open gaps, '+tone,[vertical(-.16,1.1),vertical(.18,.8),horizontal(.08,.85)]],
 ['V','Shift the cluster','Bring the strongest edges closer together and leave a broader margin opposite them.',(base||'Abstract study')+', a tight group of connected forms offset to one side, ample negative space, '+tone,[vertical(px-.11,.75),vertical(px,.55),horizontal(py-.08,1.2)]],
 ['H','Fold into hills','Use the strongest boundaries as receding ridgelines. Carry the colors into a landscape.','Abstract landscape, rolling hills cut from overlapping washes, distant ridge with an open sky, '+tone,[horizontal(-.2,1.2),horizontal(.01,.74),horizontal(.24,1)]],
 ['H','Build an arcade','Use the intervals between marks to space an arcade. Turn the gaps into openings.','A rhythm of tall arched windows, curving architecture, asymmetrical openings in a wall, '+tone,[-.26,0,.26].map((d,i)=>{const x=.5+d+px*.28;const y=.19+Math.abs(m.vertical[2*i]-.5);return [[x-.11,.91],[x-.12,y+.1],[x-.08,y],[x,y-.05],[x+.1,y],[x+.115,.9]]})]
 ];
 return {reading:'The strongest concentration of light–dark edges falls in the '+m.region+'. The guide follows how those edges shift across the study.',plans:plans.map(([direction,title,note,prompt,paths])=>({direction,title,note,prompt,paths}))};
}

function tidy(s,n=450){if(typeof s!=='string'||!s.trim())fail('Gemini returned an incomplete plan. No draft has been submitted.');return s.trim().slice(0,n)}
export function checkPlans(result){
 if(!Array.isArray(result?.plans)||result.plans.length!==4||result.plans.some(p=>!p)||result.plans.filter(p=>p.direction==='V').length!==2||result.plans.filter(p=>p.direction==='H').length!==2)fail('The response does not contain two proposals per direction.');
 const plans=result.plans.map(p=>{
 if(!Array.isArray(p.paths)||p.paths.length<1||p.paths.length>8)fail('Invalid drawing from Gemini.');
 const roles=Object.fromEntries(['retained','change','previousRole','newRole'].map(k=>[k,typeof p[k]==='string'?p[k].trim().slice(0,160):'']));
 return {...roles,title:tidy(p.title,74),note:tidy(p.note,320),prompt:tidy(p.prompt,480),direction:p.direction,paths:p.paths.map(line=>{
 if(!Array.isArray(line)||line.length<2||line.length>24)fail('Invalid line in drawing.');
 return line.map(q=>{if(!Array.isArray(q)||q.length!==2||!q.every(v=>Number.isFinite(v)&&v>=0&&v<=1))fail('Gemini returned coordinates outside the canvas.'); return q});
 })};
 }).sort((a,b)=>a.direction===b.direction?0:a.direction==='V'?-1:1);
 return {reading:tidy(result.reading,470),plans}
}

export {nearest,level,clamp,clusters,measurePixels,localPlans};
