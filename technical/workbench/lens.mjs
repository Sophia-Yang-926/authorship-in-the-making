// Measurement functions shared by the offline viewer, the local studio and the reference tests.
// Input is opaque sRGB, packed RGBA, non-premultiplied. No artwork is written here.
export const METHOD='p3-measure/1'
const linear=Float64Array.from({length:256},(_,k)=>k<=10?k/3294.6:((k/255+.055)/1.055)**2.4)
const labf=t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const decimal=x=>Math.round(x*10000)/10000
const perc=(n,d)=>d?decimal(100*n/d):null
export function cie(r,g,b){
 const R=linear[r],G=linear[g],B=linear[b]
 const x=labf((.4124564*R+.3575761*G+.1804375*B)/.95047)
 const y=labf(.2126729*R+.7151522*G+.072175*B)
 const z=labf((.0193339*R+.119192*G+.9503041*B)/1.08883)
 return [116*y-16,500*(x-y),200*(y-z)]
}
export const rectOK=b=>Array.isArray(b)&&b.length===4&&b.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&b[0]<b[2]&&b[1]<b[3]
export function boxes(items,w,h){
 if(!Array.isArray(items)||items.length>4||!items.every(rectOK))throw Error('选区坐标无效')
 return (items.length?items:[[0,0,1,1]]).map(([x,y,X,Y])=>{
  const a=clamp(Math.round(w*x),0,w-1),b=clamp(Math.round(h*y),0,h-1)
  return [a,b,clamp(Math.round(w*X),a+1,w),clamp(Math.round(h*Y),b+1,h)]
 })
}
const isRaster=(d,w,h)=>w>0&&h>0&&Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w*h<=1800000&&d.length===w*h*4
export function pixels(data,w,h){
 if(!isRaster(data,w,h))throw Error('请核对画幅和像素')
 const labs=new Float32Array(w*h*3)
 for(let i=0;i<w*h;i++){
  const j=i*4
  if(data[j+3]!==255)throw Error('请先确认透明背景的底色')
  const [L,a,b]=cie(data[j],data[j+1],data[j+2])
  labs[i*3]=L;labs[i*3+1]=a;labs[i*3+2]=b
 }
 return {w,h,labs,data}
}
// File checksums can differ even when two candidates contain the same pixels.
// This detects equality at the exact resolution used in the notebook, never "similarity".
export function sameView(a,b){
 if(a.w!==b.w||a.h!==b.h||a.data.length!==b.data.length)return false
 for(let i=0;i<a.data.length;i++)if(a.data[i]!==b.data[i])return false
 return true
}
const median=arr=>{const a=arr.sort((p,q)=>p-q),n=a.length;return Math.round((a[n>>1]+a[(n-1)>>1])/2)}
export function sampleAt(img,u,v){
 if(![u,v].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('取色点超出画幅')
 const {data,w,h}=img,x=Math.min(w-1,Math.floor(w*u)),y=Math.min(h-1,Math.floor(h*v))
 const rgb=[[],[],[]]
 for(let iy=Math.max(y-1,0);iy<=Math.min(h-1,y+1);iy++)for(let ix=Math.max(x-1,0);ix<=Math.min(w-1,x+1);ix++){
  const p=(iy*w+ix)*4
  for(let c=0;c<3;c++)rgb[c].push(data[p+c])
 }
 return {u,v,x,y,w,h,n:rgb[0].length,color:'#'+rgb.map(c=>median(c).toString(16).padStart(2,'0')).join('').toUpperCase()}
}
const reachCache=new WeakMap()
function reachOf(img){
 if(!reachCache.has(img))reachCache.set(img,transitionReach(img))
 return reachCache.get(img)
}
export function measure(img,rects=[],target=null,parent=null){
 const {w,h,labs,data}=img,rs=boxes(rects,w,h)
 if(parent&&(w!==parent.w||h!==parent.h))throw Error('只有严格对齐的父图能计算改动')
 if(target!==null&&!/^#[a-fA-F0-9]{6}$/.test(target))throw Error('色样格式无效')
 const picked=target?cie(...target.slice(1).match(/../g).map(z=>parseInt(z,16))):null
 const mask=new Uint8Array(w*h)
 for(const [a,b,c,d] of rs)for(let y=b;y<d;y++)mask.fill(1,y*w+a,y*w+c)
 let n=0,dark=0,warm=0,near=0,chrom=0,l=0,sa=0,sb=0,ss=0,pairs=0,edges=0,touch=0,diff=0
 const rows=[0,1,2].map(()=>({n:0,near:0,chrom:0,dark:0,diff:0})),grid=new Float64Array(9)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x
  if(!mask[i])continue
  const row=Math.min(2,Math.floor(y*3/h)),g=row*3+Math.floor(x*3/w),band=rows[row]
  const k=i*3,L=labs[k],a=labs[k+1],b=labs[k+2],cs=a*a+b*b
  n++;band.n++;sa+=a;sb+=b;ss+=cs;l+=L
  if(L<35){dark++;band.dark++}
  if(cs>=45*45){chrom++;band.chrom++}
  if(a>12&&cs>=18*18&&L>=42&&b>=a*Math.tan(-Math.PI/18)&&b<a*Math.tan(7*Math.PI/18))warm++
  if(picked&&(L-picked[0])**2+(a-picked[1])**2+(b-picked[2])**2<=144){near++;band.near++}
  if(parent){
   const p=i*4,other=parent.data
   if(data[p]!==other[p]||data[p+1]!==other[p+1]||data[p+2]!==other[p+2]){diff++;band.diff++}
  }
  for(let dir=0;dir<2;dir++){
   if(dir===0?x===0:y===0)continue
   const j=(dir===0?i-1:i-w)
   if(!mask[j])continue
   const at=j*3,d=Math.abs(L-labs[at])
   pairs++
   if(d>=12){
    edges++
    if(Math.max(cs,labs[at+1]**2+labs[at+2]**2)>=30**2)touch++
   }
   grid[g]+=d
  }
 }
 if(!n)throw Error('请重新框选')
 const sum=grid.reduce((a,b)=>a+b,0)
 return {method:METHOD,w,h,boxes:rs,n,pairs,edges,touch,...(!rects.length&&Math.min(w,h)>=100?{reach:reachOf(img)}:{}),
  mean:decimal(l/n),shade:perc(dark,n),warm:perc(warm,n),chroma:perc(chrom,n),
  spread:decimal(Math.sqrt(Math.max(0,ss/n-(sa/n)**2-(sb/n)**2))),
  border:perc(edges,pairs),contact:perc(touch,pairs),picked:target?perc(near,n):null,
  grid:rects.length?null:Array.from(grid,x=>perc(x,sum)),center:rects.length?null:perc(grid[4],sum),
  changed:parent?perc(diff,n):null,pixelsChanged:parent?diff:null,
  rows:rows.map(r=>({n:r.n,shade:perc(r.dark,r.n),chroma:perc(r.chrom,r.n),
    picked:target?perc(r.near,r.n):null,changed:parent?perc(r.diff,r.n):null,pixelsChanged:parent?r.diff:null}))}
}
export const metricInfo={
 spread:['色彩变化','色彩分布更分散','以 Lab 的 a*、b* 到本区均值的均方根距离表示。只看颜色分散程度，不能数出有几种颜料。',''],
 shade:['暗部面积','深色占比更大','明度 L* 低于 35 的面积占比。'],
 border:['明暗交接','明暗交接更密','左右或上下相邻像素中，明度 L* 相差至少 12 的占比。受画幅和纹理影响。'],
 contact:['色与边界相接','色块附近的强明暗边界更密','强明暗交接中至少一端的彩度 C* 达 30，以全部相邻像素对为分母。它也会数到色块本身的边，无法辨认手绘线条。'],
 chroma:['高彩度面积','高彩度部分更多','Lab 彩度 C* 至少 45 的面积占比。'],
 picked:['近似色面积','与取样色相近的面积更大','取样点附近 3 × 3 像素各通道中位数。在 Lab 中距该色 ΔE76 不超过 12。'],
 center:['中心明暗对比','中心聚集了更多明暗对比','全图相邻明度差总量中，属于九宫格中央的份额。各对按右边或下面的像素归格。无法测量实际视线。'],
 changed:['与基准图不同的面积','实际改动面积更大','只比较与同一张基准图完全对齐的局部修改。RGB 有任意通道不同就计入。'],
 warm:['粉橙近似范围','粉橙区域更多','Lab 色相角 ≥ 350° 或 < 70°，a* > 12，C* ≥ 18，L* ≥ 42。沿用先前的取样标准。'],
 mean:['平均明度','整体更亮','所选区域的平均 CIE L*，从 0 到 100。','']
}
export const fmt=(value,key,precision=2)=>!Number.isFinite(value)?'—':Number(value.toFixed(precision)).toLocaleString('zh-CN',{maximumFractionDigits:precision})+(metricInfo[key]?.[3]??'%')
export function observation(pair,key){
 const [a,b]=pair.map(p=>p[key]),name=metricInfo[key]
 if(!name||!Number.isFinite(a)||!Number.isFinite(b))return {sign:0,line:'当前范围没有足够的可比数据。'}
 const same=Math.round(a*100)===Math.round(b*100)
 const sign=same?0:a>b?1:-1
 const row=pair.map(p=>p.rows?.map(r=>r[key]))
 if((key==='changed'||key==='picked'||key==='chroma'||key==='shade')&&row.every(a=>a?.every(Number.isFinite))){
  const description=(side,values)=>side+'在上、中、下三段分别占 '+values.map(x=>fmt(x,key)).join('、')
  const compare=same?'两张总量接近，位置也像吗？':'总量和出现的位置，哪一个更影响你的判断？'
  return {sign,line:description('甲',row[0])+'。'+description('乙',row[1])+'。'+compare}
 }
 if(same)return {sign,line:'两张的'+name[0]+'在当前精度相同。如果感受不同，可能还有别的线索。'}
 return {sign,line:'「'+name[0]+'」甲为 '+fmt(a,key)+'，乙为 '+fmt(b,key)+'。这个差别和你刚才在意的地方有关吗？'}
}


// One fixed, disclosed search order for a possible difference between whole and part.
// This is a question to inspect. It never enters the notebook as an endorsed claim.
export const localQuestions=['spread','shade','border','contact']
export function regionNear(point){
 if(!point||![point.u,point.v].every(n=>Number.isFinite(n)&&n>=0&&n<=1))throw Error('需要画幅内的位置')
 const x=clamp(point.u-.10,0,.8),y=clamp(point.v-.10,0,.8)
 return [[x,y,x+.20,y+.20]]
}
// Outer strips do not classify objects or sky. The inner window and strips partition the frame.
export function frameBoxes(where,w=.15){
 if(![.10,.15,.20].includes(w))throw Error('可用宽度为 10%、15% 或 20%')
 const end=1-w
 if(where==='inside')return [[w,w,end,end]]
 if(where==='outside')return [[0,0,1,w],[0,end,1,1],[0,w,w,end],[end,w,1,end]]
 throw Error('需要选择外围或中部')
}
export function bandBoxes(i,h){
 if(![0,1,2].includes(i)||!Number.isInteger(h)||h<3)throw Error('无法按高度分段')
 return [[0,Math.ceil(h*i/3)/h,1,Math.ceil(h*(i+1)/3)/h]]
}
export function lookAgain(whole,parts){
 const direct=(s,k)=>{
  if(!s.every(x=>Number.isFinite(x[k])))return 0
  return Math.sign(Math.round(s[0][k]*100)-Math.round(s[1][k]*100))
 }
 const rows=[]
 for(const part of parts){
  for(const k of localQuestions){
   const a=direct(whole,k),b=direct(part.stats,k)
   if(!b)continue
   rows.push({key:k,title:part.title,rects:part.rects,whole:whole.map(r=>r[k]),local:part.stats.map(r=>r[k]),area:part.stats.map(x=>x.n),type:a===-b?'reverse':!a?'same':'contrast'})
  }
 }
 const pin=rows.filter(row=>row.title==='刚才标出的附近')
 const list=pin.length?pin:rows
 return list.find(q=>q.type==='reverse')||list.find(q=>q.type==='same')||list[0]||null
}
export function describeQuestion(item){
 if(!item)return '几项读数都很接近。你能指出数据没有记下的区别吗？'
 const k=item.key
 const pair=values=>'甲 '+fmt(values[0],k)+'、乙 '+fmt(values[1],k)
 const hint=item.type==='reverse'?'换个范围，较高的那张也换了。':item.type==='same'?'看全画很像，放到局部就不同了。':''
 return '「'+metricInfo[k][0]+'」全画是'+pair(item.whole)+'。只看'+item.title+'，是'+pair(item.local)+'。'+hint+'你的感受更接近哪一处？'
}


// Sensitivity to the choice of border. Always show all three widths; never search for a
// threshold that increases the effect. The labels describe position, not object identity.
export function compareFrames(pictures,field,target=null,parent=null){
 if(!Object.hasOwn(metricInfo,field)||field==='center'||pictures.length!==2||pictures.some(p=>Math.min(p.w,p.h)<8))return null
 const order=v=>v.every(Number.isFinite)?Math.sign(Math.round(v[0]*100)-Math.round(v[1]*100)):0
 const rows=[.10,.15,.20].map(margin=>{
  const read=k=>pictures.map(p=>measure(p,frameBoxes(k,margin),target,parent))
  const outer=read('outside'),inner=read('inside')
  if(!outer.every((v,i)=>v.n+inner[i].n===pictures[i].w*pictures[i].h))throw Error('内外区需合计为全画')
  const a=outer.map(f=>f[field]),b=inner.map(f=>f[field])
  return {margin,outer:a,inner:b,outerOrder:order(a),innerOrder:order(b),n:outer.map(r=>r.n)}
 })
 if(rows.some(r=>[...r.outer,...r.inner].some(v=>!Number.isFinite(v))))return null
 const flip=rows.filter(r=>r.outerOrder*r.innerOrder===-1).length
 const same=rows.every(r=>r.outerOrder===rows[0].outerOrder&&r.innerOrder===rows[0].innerOrder)
 return {field,rows,flip,same}
}

// Global spatial reach of the very same adjacent L* transitions counted by measure().
// Mark BOTH endpoints once, then use a summed-area table. A square r pixels in
// each direction is clipped at the image boundary. This is neither focus nor blur.
export function transitionReach(img){
 const {w,h,labs}=img
 if(Math.min(w,h)<100)return null
 const d=w+1,map=new Uint32Array(d*(h+1))
 let edges=0
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,k=(y+1)*d+x+1
  const L=labs[i*3]
  if(x&&Math.abs(L-labs[(i-1)*3])>=12){map[k]=map[k-1]=1;edges++}
  if(y&&Math.abs(L-labs[(i-w)*3])>=12){map[k]=map[k-d]=1;edges++}
 }
 for(let y=1;y<=h;y++){
  let row=0
  for(let x=1;x<=w;x++){
   const i=y*d+x
   row+=map[i];map[i]=row+map[i-d]
  }
 }
 const n=w*h
 const series=[1,2,4].map(percent=>{
  const r=Math.round(Math.min(w,h)*percent/100)
  let count=0
  for(let y=0;y<h;y++){
   const top=d*Math.max(0,y-r),bottom=d*Math.min(h,y+r+1)
   for(let x=0;x<w;x++){
    const l=Math.max(0,x-r),right=Math.min(w,x+r+1)
    if(map[bottom+right]+map[top+l]>map[bottom+l]+map[top+right])count++
   }
  }
  return {percent,r,count,covered:perc(count,n)}
 })
 return {method:'adjacent-L12/square/1',edges,endpoints:map.at(-1),series}
}
