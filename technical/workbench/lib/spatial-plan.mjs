// Same neutral data contract for any work and either direction. Never add coordinates here.
// Geometry, number of paths, drawing order, grey values and stroke widths all come from the reply.
export const spatialVersion='spatial/1'
const validId=v=>/^(?:V|H)[12]$/.test(v)
export function layoutSpec(p,{id,sourceA,sourceB,promptSha,w,h}){
 if(!validId(id)||![sourceA,sourceB,promptSha].every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v))||
   ![w,h].every(n=>Number.isSafeInteger(n)&&n>=128&&n<=2048)||!p?.prompt)throw Error('请先核对两张图和提案')
 const tag=[id,sourceA.slice(0,5),sourceB.slice(0,5),promptSha.slice(0,8),w+'x'+h].join('-')
 const brief=[
  '只返回一份纯文字 JSON。不要生成、编辑或展示图片，不要调用绘图工具，不要写程序。',
  '附件 A 是原作预览，B 是平面稿。以下是你之前对这对图提出的一条构图。只把你自己的原方案转成工作台可读的位置数据，不另提方案，不改英文。请独立决定全部形态、位置、大小、数量、走向、重叠顺序和留空，体现原方案的空间关系和原作的形态特点。',
  '',
  id+' '+p.title,'依据：'+p.preserve,'构图：'+p.change,'风险：'+p.test,'EN '+p.prompt,'',
  '通用数据格式',
  '仅含 tag、bg、paths 三个字段的 JSON 对象。tag 必须原样填写 "'+tag+'"。bg 为背景灰度，paths 是按从后到前排列的路径数组。',
  '每一条路径为 [灰度,线宽,"路径指令"]。所有灰度为 0 到 255 的整数，灰度只供边缘检测，须有足够反差。线宽用像素，0 表示实心封闭形状，正数表示不填充的线。实际色彩由原方案与平面稿提供。',
  '画布宽 '+w+' 高 '+h+' 像素，左上为原点，x 向右，y 向下。路径只用以下大写绝对坐标指令和数字，参数用空格隔开。M x y 起点，L x y 直线，Q cx cy x y 二次曲线，C cx cy dx dy x y 三次曲线，Z 闭合。每条路径从 M 开始，实心形状以 Z 结尾。不要 SVG 标签，不要注释或解释。请给出完整数据。'
 ].join('\n')
 return {tag,brief,id,w,h,sourceA,sourceB,promptSha,version:spatialVersion}
}
const fields={M:2,L:2,C:6,Q:4,T:2,A:7,Z:0}
function verifyPath(d,spec,fill,n){
 const fail=()=>{throw Error('第 '+n+' 条路径不是完整的绝对坐标，请保留原文并让 Gemini 自行核对')}
 if(typeof d!=='string'||d.length>12000||!/^[MLQCZTA0-9,.\s+-]+$/u.test(d)||/[\r\n\t]/.test(d))fail()
 if(/[TA]/u.test(d)&&spec.exactCurves!=='absolute/2')fail()
 // Accept only a small, finite SVG path language. No markup, links, scripts or calculations.
 const ts=d.match(/[MLQCZTA]|[+-]?(?:\d+(?:\.\d+)?|\.\d+)/gu)
 if(!ts||ts.join('')!==d.replace(/[\s,]/gu,'')||ts[0]!=='M'||(fill&&ts.at(-1)!=='Z'))fail()
 let op='',i=0,segments=0,started=false
 while(i<ts.length){
   const t=ts[i]
   if(Object.hasOwn(fields,t)){op=t;i++}
   if(!op||!started&&op!=='M')fail()
   if(op==='Z'){if(!segments)fail();started=false;op='';continue}
   if(op==='M'){if(fill&&started)fail();started=true}
   else segments++
   // A and T are replayed literally, without fitting or extending the path.
   for(let j=0;j<fields[op];j++){
    const raw=ts[i++],v=Number(raw)
    if(!Number.isFinite(v))fail()
    if(op==='A'&&j<5){
     if(j<2&&(v<=0||v>2*Math.max(spec.w,spec.h)))fail()
     if(j===2&&Math.abs(v)>360)fail()
     if(j>=3&&!/^[01]$/u.test(raw))fail()
    }else{
     const coord=op==='A'?j-5:j,lim=coord%2===0?spec.w:spec.h
     if(v< -lim||v>2*lim)fail()
    }
   }
   if(op==='M')op='L'
 }
 if(!segments)fail()
}
// A streaming response can restart with the same header mid-path. Accept only a single
// complete, independently valid object. Never join two paths, infer a character or use
// a second complete response in preference to another. Preserve the unmodified reply.
export function readPlanText(raw,spec){
 if(typeof raw!=='string'||raw.length>64000||!raw.trim())throw Error('请粘贴完整的位置数据')
 const txt=raw.trim(),fence=/^\x60\x60\x60(?:json)?\s*([\s\S]*?)\s*\x60\x60\x60$/iu.exec(txt)
 let text=fence?fence[1]:txt
 let p,interrupted=false
 const invalid=()=>{throw Error('JSON 不完整。请复制整段，不要手改位置')}
 try{p=JSON.parse(text)}catch{
   const i=text.indexOf('{',1),a=text.slice(0,i),b=text.slice(i),header=/^\{\s*"tag"\s*:\s*"([^"]+)"\s*,\s*"bg"\s*:\s*\d+\s*,\s*"paths"\s*:\s*\[/
   if(i<=0||header.exec(a)?.[1]!==spec.tag||header.exec(b)?.[1]!==spec.tag||
      a.includes('}')||b.indexOf('{',1)>=0||!/^[\s\d,.\[\]"+MLQCZ-]+$/.test(a.replace(header,'')))invalid()
   try{p=JSON.parse(b)}catch{invalid()}
   text=b;interrupted=true
 }
 if((text.match(/"(?:tag|bg|paths)"\s*:/g)||[]).length!==3)invalid()
 return {p,text,interrupted,offset:raw.indexOf(text)}
}
export function parsePlan(raw,spec){
 const {p}=readPlanText(raw,spec)
 if(p?.tag!==spec.tag)throw Error('位置数据的编号和当前提案、文件或画幅不一致')
 const gray=v=>Number.isInteger(v)&&v>=0&&v<=255
 if(Object.keys(p).sort().join(',')!=='bg,paths,tag'||!gray(p.bg)||!Array.isArray(p.paths)||!p.paths.length||p.paths.length>512)throw Error('需要一个背景灰度和完整的 paths 列表')
 p.paths.forEach((row,i)=>{
  if(!Array.isArray(row)||row.length!==3||!gray(row[0])||!Number.isFinite(row[1])||row[1]<0||row[1]>Math.max(spec.w,spec.h))throw Error('第 '+(i+1)+' 条路径数据不完整')
  verifyPath(row[2],spec,row[1]===0,i+1)
 })
 return p
}
