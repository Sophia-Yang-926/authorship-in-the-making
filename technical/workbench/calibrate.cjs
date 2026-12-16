// Reference-only transform: palette curves plus a region-constant lightness offset for the warm ground of 06. No geometric change.
// node calibrate.cjs A/input B/input originals [optional path to sharp]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const [A,B,orig,lib]=process.argv.slice(2)
const sharp=require(lib?path.resolve(lib):'sharp'), hash=x=>crypto.createHash('sha256').update(x).digest('hex')
const clamp=x=>Math.max(0,Math.min(x,1))
function ramp(x,a,b){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function curve(x,points){for(let i=1;i<points.length;i++){let [hi,v]=points[i];if(x<=hi){let [lo,u]=points[i-1];return u+(v-u)*(x-lo)/(hi-lo)}}return 100}
const Y04=[[0,0],[10,11],[17,22],[19.2,27.5],[26.9,35.2],[34.1,49.0],[46,55],[64,65],[82.7,76.7],[85,82],[92,91],[100,98]]
const Y06=[[0,3],[10,15],[24,29],[43,39],[53,47],[65,55.5],[74,60],[84,66.5],[87.3,70.7],[92,76],[100,84]]
function fit(num,L,a,b){
 const c=Math.hypot(a,b)
 if(num==='04'){
  let y=curve(L,Y04),ink=ramp(c,7,15),sea=ramp(-a,8,22)*ramp(L,22,40)*(1-ramp(L,58,76))
  y+=(L-y)*(.68*ink*(1-ramp(L,20,35))+.90*sea)
  const neutral=(1-ramp(c,6,16))*ramp(y,18,39)*(1-ramp(y,58,79))
  // Lower only the celadon portion of the light range; keep cream and near-white highlights.
  y-=4.25*ramp(-a,6,10)*ramp(L,65,78)*(1-ramp(L,83,89))*(1-ramp(b,14,23))
  return [y,a*(.88-.10*neutral)-.60*neutral,b*(.92-.35*neutral)+1.7*neutral]
 }
 const y=curve(L,Y06)
 const base=ramp(L,69,85)*(1-ramp(c,14,25))*ramp(b,0,7)
 const emerald=ramp(-a,4,23)*ramp(b,0,14),teal=ramp(-a,8,22)*(1-ramp(b,-6,7))
 const warm=ramp(a,10,19)*(1-ramp(b,10,23)),mustard=ramp(b,27,55)
 return [y+3.4*warm-4.0*teal+1.4*base, a*(.89-.33*emerald)+3.05*base+4.0*mustard,
         b*(.92-.08*emerald-.30*mustard-.34*teal)+12.4*base+5.0*warm]
}
const lin=Array.from({length:256},(_,i)=>i/255<=.04045?i/3294.6:((i/255+.055)/1.055)**2.4)
const f=t=>t>216/24389?Math.cbrt(t):(24389/27*t+16)/116
const inv=t=>t>6/29?t*t*t:(116*t-16)*27/24389
const sr=x=>Math.round(255*clamp(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055))
// Reuse only the median L* of large, connected parts of the cream paper. Every pixel of each part gets one common offset.
async function tone(data,width,height){
 let ref=await sharp(path.join(orig,'06.png')).toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true})
 let w=width+2, n=width*height,mask=new Uint8Array(w*(height+2)),queue=new Int32Array(n),shift=new Int8Array(n),areas=[]
 for(let j=0;j<n;j++){
  let i=3*j
  if((data[i]-233)**2+(data[i+1]-216)**2+(data[i+2]-200)**2<576)mask[j+w+1+2*Math.floor(j/width)]=1
 }
 for(let k=w;k<mask.length-w;k++){
  if(!mask[k])continue
  let end=1;queue[0]=k;mask[k]=0
  for(let r=0;r<end;r++){
   let i=queue[r]
   for(let a of [i-1,i+1,i-w,i+w])if(mask[a]){mask[a]=0;queue[end++]=a}
  }
  if(end<1000)continue
  let hist=new Int32Array(1001)
  for(let j=0;j<end;j++){
   let q=queue[j],x=(q%w)-1,y=Math.floor(q/w)-1
   let p=(Math.floor((y+.5)*ref.info.height/height)*ref.info.width+Math.floor((x+.5)*ref.info.width/width))*3
   let lum=.2126729*lin[ref.data[p]]+.7151522*lin[ref.data[p+1]]+.0721750*lin[ref.data[p+2]]
   hist[Math.round((116*f(lum)-16)*10)]++
  }
  let count=0,idx=0
  for(;idx<1000;idx++){count+=hist[idx];if(count*2>=end)break}
  let s=Math.round(Math.min(9,Math.max(-14,idx/10-72))*4)
  for(let j=0;j<end;j++){let q=queue[j];shift[(Math.floor(q/w)-1)*width+(q%w)-1]=s}
  areas.push([end,idx/10,s/4])
 }
 return {shift,areas}
}
function map(num,r,g,b,shift){
 const X=f((r*.4124564+g*.3575761+b*.1804375)/.95047),Y=f(r*.2126729+g*.7151522+b*.0721750),Z=f((r*.0193339+g*.1191920+b*.9503041)/1.08883)
 const [l,u,v]=fit(num,116*Y-16,500*(X-Y),200*(Y-Z))
 const m=(l+shift/4+16)/116,x=.95047*inv(m+u/500),y=inv(m),z=1.08883*inv(m-v/200)
 return (sr(3.2404542*x-1.5371385*y-.4985314*z)<<16)|(sr(-.969266*x+1.8760108*y+.041556*z)<<8)|sr(.0556434*x-.2040259*y+1.0572252*z)
}
async function run(num){
 const buf=fs.readFileSync(path.join(A,'01B-'+num+'.jpg'))
 const {data,info}=await sharp(buf).toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true})
 const {width,height,channels}=info
 if(channels!==3)throw Error('expected RGB')
 const {shift,areas}=num==='06'?await tone(data,width,height):{shift:new Int8Array(width*height),areas:[]}
 const seen=new Map()
 const before=hash(data)
 for(let i=0;i<data.length;i+=3){
  const p=data[i],q=data[i+1],r=data[i+2],key=((p<<16)|(q<<8)|r)+16777216*shift[i/3]
  let rgb=seen.get(key);if(rgb===undefined){rgb=map(num,lin[p],lin[q],lin[r],shift[i/3]);seen.set(key,rgb)}
  data[i]=rgb>>16;data[i+1]=(rgb>>8)&255;data[i+2]=rgb&255
 }
 const out=await sharp(data,{raw:{width,height,channels}}).png({compressionLevel:6}).toBuffer()
 const file=path.join(B,'CAL-'+num+'.png')
 fs.mkdirSync(B,{recursive:true})
 if(fs.existsSync(file)){if(hash(fs.readFileSync(file))!==hash(out))throw Error('conflicting output')}else fs.writeFileSync(file,out,{flag:'wx'})
 return {num,width,height,input:hash(buf),output:hash(out),rgb_in:before,rgb_out:hash(data),region_offsets:areas,keys:seen.size,sharp:sharp.versions.sharp}
}
;(async()=>{let a={};for(const n of ['04','06'])a[n]=await run(n);console.log(JSON.stringify(a,null,2))})().catch(e=>{console.error(e);process.exitCode=1})
