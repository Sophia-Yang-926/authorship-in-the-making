import {METHOD,metricInfo,rectOK} from './lens.mjs'
export const FORMAT='author-comparison/1'
export const choices={a:'甲',b:'乙',both:'两张都想留',neither:'都不留',split:'分别说局部，不排整张',unsure:'还说不清'}
export const areaOptions={skip:'暂不评价局部',a:'更喜欢甲的这部分',b:'更喜欢乙的这部分',both:'两处都喜欢',neither:'两处都不留',unsure:'很难判断'}
export const responses={open:'还不能确定',yes:'和我的感受有关',part:'只解释了一部分',no:'不是我在意的'}
export const classification={V:'纵向',H:'横向',mixed:'两者都有',neither:'两者都不像',unsure:'说不清',skip:'未判断'}
export const checksum=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',typeof data==='string'?new TextEncoder().encode(data):data)),v=>v.toString(16).padStart(2,'0')).join('')
const ok=b=>{if(!b)throw Error('无法验证这条记录。请保留原始导出文件。')}
const string=(s,n=1200)=>typeof s==='string'&&s.length<=n&&!s.includes('\0')
const hex=h=>typeof h==='string'&&/^[\da-f]{64}$/u.test(h)
const stamped=x=>string(x,40)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const list=(x,n)=>Array.isArray(x)&&x.length===n
const key=(d,v)=>typeof v==='string'&&Object.hasOwn(d,v)
const validPin=x=>x==null||obj(x)&&[0,1].includes(x.side)&&Number.isFinite(x.u)&&x.u>=0&&x.u<=1&&Number.isFinite(x.v)&&x.v>=0&&x.v<=1
const note=x=>string(x)&&x.trim()===x
export function firstOK(f){
 ok(obj(f)&&f.v===FORMAT&&stamped(f.start)&&typeof f.nonce==='string'&&/^[0-9a-f-]{36}$/u.test(f.nonce))
 ok(string(f.author,28)&&f.author.trim()&&string(f.title,100)&&string(f.study,145)&&hex(f.work))
 ok(list(f.pics,2)&&f.pics.every(hex)&&f.pics[0]!==f.pics[1]&&key(choices,f.choice)&&note(f.why)&&validPin(f.pin))
 if(f.parts!==undefined)ok(list(f.parts,2)&&f.parts.every(p=>obj(p)&&['keep','change'].every(k=>note(p[k])&&p[k].length<=400)))
 ok(list(f.direct,2)&&f.direct.every(s=>key(classification,s)))
 ok(f.compareTo===null||hex(f.compareTo))
 if(f.localTest!=null){
  const s=f.localTest
  ok(hex(f.compareTo)&&obj(s)&&key(areaOptions,s.choice)&&Array.isArray(s.rects)&&s.rects.length>0&&s.rects.length<=4&&s.rects.every(rectOK))
  ok(key(metricInfo,s.axis)&&!['picked','changed','center'].includes(s.axis))
  ok(list(s.n,2)&&s.n.every(v=>Number.isInteger(v)&&v>0&&v<=1800000))
  ok(list(s.values,2)&&s.values.every(v=>v===null||Number.isFinite(v)&&v>=0&&v<=(s.axis==='spread'?250:100)))
 }
 ok(typeof f.seen==='boolean'&&['blind','local','manual'].includes(f.kind))
 return true
}
export const pairKey=f=>[...f.pics].sort().join('/')
export const samePicture=(a,b)=>a.pics.some(s=>b.pics.includes(s))
const rule=(x,m)=>{
 ok(obj(x)&&x.method===METHOD&&Number.isInteger(x.n)&&x.n>0&&Number.isInteger(x.w)&&Number.isInteger(x.h)&&x.w*x.h>=x.n&&x.w>0&&x.h>0&&x.w*x.h<=1800000)
 for(const metric of Object.keys(metricInfo))ok(x[metric]===null||Number.isFinite(x[metric])&&x[metric]>=0&&x[metric]<=(metric==='spread'?250:100))
 ok(list(x.rows,3)&&x.rows.every(a=>obj(a)&&Number.isInteger(a.n)&&a.n>=0)&&x.rows.reduce((s,a)=>s+a.n,0)===x.n)
 ok(Array.isArray(x.boxes)&&x.boxes.length<=4&&x.boxes.every(r=>list(r,4)&&r.every(Number.isInteger)))
 // Optional on earlier entries. These values describe the full image only.
 if(Object.hasOwn(x,'reach')){
  const {reach:q,w,h,n}=x
  ok(n===w*h&&Math.min(w,h)>=100&&obj(q)&&q.method==='adjacent-L12/square/1'&&q.edges===x.edges&&Number.isInteger(q.endpoints)&&q.endpoints>=0&&q.endpoints<=Math.min(2*x.edges,n))
  ok(list(q.series,3)&&q.series.every((s,i)=>obj(s)&&s.percent===[1,2,4][i]&&s.r===Math.round(Math.min(w,h)*s.percent/100)&&Number.isInteger(s.count)&&s.count>=(i?q.series[i-1].count:q.endpoints)&&s.count<=n&&s.covered===Math.round((100*s.count/n)*10000)/10000))
 }
 if(m)ok(x[m]!==null)
}
export function readingOK(r){
 ok(obj(r)&&stamped(r.at)&&Array.isArray(r.rects)&&r.rects.length<=4&&r.rects.every(rectOK))
 if(r.prompted!=null){
  const t=r.prompted
  ok(obj(t)&&key(metricInfo,t.key)&&string(t.title,40)&&['reverse','same','contrast'].includes(t.type))
  ok(list(t.rects,1)&&t.rects.every(rectOK)&&list(t.whole,2)&&list(t.local,2)&&t.local.concat(t.whole).every(Number.isFinite))
  ok(list(t.area,2)&&t.area.every(n=>Number.isInteger(n)&&n>0))
 }
 ok(r.axis===null||key(metricInfo,r.axis))
 if(r.areaChoice!=null)ok(r.rects.length>0&&key(areaOptions,r.areaChoice))
 ok(r.sample===null||obj(r.sample)&&[0,1,2].includes(r.sample.side)&&/^#[0-9A-F]{6}$/u.test(r.sample.color)&&[r.sample.u,r.sample.v].every(z=>Number.isFinite(z)&&z>=0&&z<=1))
 ok(list(r.global,2)&&list(r.local,2))
 if(!r.rects.length)ok(JSON.stringify(r.local)===JSON.stringify(r.global))
 r.global.forEach(x=>rule(x,null));r.local.forEach(x=>rule(x,r.axis))
 ok(note(r.reflection)&&key(responses,r.verdict)&&key(choices,r.later))
 ok(r.axis!==null||r.verdict==='open')
 ok(r.base===null||hex(r.base))
 ok(r.axis!=='picked'||r.sample!==null)
 ok(r.axis!=='changed'||hex(r.base))
 ok(r.axis!=='center'||!r.rects.length)
 for(let i=0;i<2;i++){
  const a=r.global[i],b=r.local[i]
  ok(a.w===b.w&&a.h===b.h&&a.n===a.w*a.h&&b.n<=a.n)
  ok(a.boxes.length===1&&a.boxes[0].join()===['0','0',a.w,a.h].join())
  ok((a.changed!==null)===(r.base!==null)&&(b.changed!==null)===(r.base!==null))
  ok((a.picked!==null)===(r.sample!==null)&&(b.picked!==null)===(r.sample!==null))
 }
 return true
}
export async function initial(f){
 firstOK(f)
 const raw=JSON.stringify(f)
 return {id:await checksum(raw),first:JSON.parse(raw),readings:[]}
}
export async function revision(entry,r){
 await validEntry(entry)
 readingOK(r)
 const prev=entry.readings.at(-1)?.sum||entry.id
 const value=JSON.parse(JSON.stringify(r))
 return {...entry,readings:entry.readings.concat([{value,sum:await checksum(prev+JSON.stringify(value))}])}
}
export async function validEntry(entry){
 ok(obj(entry)&&firstOK(entry.first)&&hex(entry.id)&&entry.id===await checksum(JSON.stringify(entry.first)))
 ok(Array.isArray(entry.readings)&&entry.readings.length<=200)
 let prev=entry.id
 for(const reading of entry.readings){
  ok(obj(reading)&&readingOK(reading.value)&&reading.sum===await checksum(prev+JSON.stringify(reading.value)))
  prev=reading.sum
 }
 return true
}
export async function merge(records,other){
 ok(Array.isArray(other)&&other.length<=500)
 const map=new Map(records.map(x=>[x.id,x]))
 for(const it of other){
  await validEntry(it)
  const was=map.get(it.id)
  if(was){
   const n=Math.min(was.readings.length,it.readings.length)
   if(n&&was.readings[n-1].sum!==it.readings[n-1].sum)throw Error('同一条笔记存在两份不同的修订。请分别导出，未合并。')
   if(was.readings.length>=it.readings.length)continue
  }
  map.set(it.id,it)
 }
 const all=Array.from(map.values()).sort((x,y)=>y.first.start.localeCompare(x.first.start))
 ok(all.length<=500)
 return all
}
export const latest=e=>e.readings.at(-1)?.value
export const chosen=(f,c=f.choice)=>c==='a'?f.pics[0]:c==='b'?f.pics[1]:null
// A hypothesis must have been explicitly acknowledged and selected. Never infer a universal rule.
export function tendency(e){
 const r=latest(e),f=e.first
 if(!r||r.verdict!=='yes'||!r.axis||['changed','picked'].includes(r.axis))return null
 const local=r.rects.length>0,c=local?r.areaChoice:f.choice
 if(!['a','b'].includes(c)||(!local&&r.later!==f.choice))return null
 const key=r.axis,i=c==='a'?0:1
 const v=(local?r.local:r.global).map(q=>q[key])
 if(!v.every(Number.isFinite)||Math.abs(v[i]-v[1-i])<.01)return null
 return {key,sign:Math.sign(v[i]-v[1-i]),hash:e.readings.at(-1).sum,...(local?{rects:r.rects.map(z=>z.slice())}:{})}
}
// Compare only the initial choice in a fresh, explicitly linked reading. Keep repeats and ties visible.
export function evidence(seed,entries,filesOnly=false){
 const h=tendency(seed)
 if(!h)return null
 const used=new Set(seed.first.pics),counts={same:0,opposite:0,ties:0,repeat:0,pending:0,works:new Set(),outcomes:[]}
 for(const e of [...entries].sort((a,b)=>a.first.start.localeCompare(b.first.start))){
  const f=e.first
  if(f.author!==seed.first.author||f.compareTo!==h.hash||filesOnly!==(f.kind==='local'))continue
  const alreadySeen=entries.some(previous=>previous.first.author===f.author&&previous.first.start<f.start&&samePicture(f,previous.first))
  const seen=f.seen||alreadySeen||f.start<seed.readings.at(-1).value.at||(!filesOnly&&f.kind!=='blind')||f.pics.some(v=>used.has(v))
  for(const v of f.pics)used.add(v)
  const r=latest(e)
  let k
  const scope=h.rects?f.localTest:null
  const choice=h.rects?scope?.choice:f.choice
  if(seen)k='repeat'
  else if(h.rects?(!scope||scope.axis!==h.key||JSON.stringify(scope.rects)!==JSON.stringify(h.rects)):(!r||f.localTest))k='pending'
  else if(!['a','b'].includes(choice))k='ties'
  else{
   const i=choice==='a'?0:1,v=scope?scope.values:r.global.map(q=>q[h.key])
   if(!v.every(Number.isFinite)||Math.abs(v[0]-v[1])<.01)k='ties'
   else{
    k=Math.sign(v[i]-v[1-i])===h.sign?'same':'opposite'
    counts.works.add(f.work)
   }
  }
  counts[k]++
  counts.outcomes.push({id:e.id,title:f.title,k})
 }
 return {...counts,works:counts.works.size}
}
export function partWords(f,sha){
 const idx=f.pics.indexOf(sha)
 if(idx===-1||!f.parts?.[idx])return ''
 const p=f.parts[idx]
 return [p.keep?'想留　'+p.keep:'',p.change?'想改　'+p.change:''].filter(Boolean).join('\n')
}
export function nextWords(e,sha){
 const r=latest(e),f=e.first
 if(!r||!hex(sha)||chosen(f,r.later)!==sha||!r.reflection.trim())return ''
 return r.reflection
}
