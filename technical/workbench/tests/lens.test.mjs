import test from 'node:test'
import assert from 'node:assert/strict'
import {transitionReach,sameView,compareFrames,measure,pixels,cie,sampleAt,boxes,bandBoxes,regionNear,lookAgain,describeQuestion,observation,fmt} from '../lens.mjs'
const ink=[0,0,0],snow=[255,255,255],plum=[69,24,103]
const image=(w,h,f)=>pixels(Uint8Array.from(Array.from({length:w*h},(_,i)=>[...f(i%w,Math.floor(i/w)),255]).flat()),w,h)
test('duplicate previews require the same dimensions and every channel, even with different file fingerprints',()=>{
 const a=image(2,3,()=>snow)
 assert.ok(sameView(a,image(2,3,()=>snow)))
 assert.ok(!sameView(a,image(3,2,()=>snow)))
 assert.ok(!sameView(a,image(2,3,(x,y)=>x===1&&y===2?[255,255,254]:snow)))
})
const near=(a,b,d=.001)=>assert.ok(Math.abs(a-b)<d,JSON.stringify([a,b]))
test('CIE Lab black, white and red use D65, no gamma applied to Lab',()=>{
 for(const [rgb,lab] of [[ink,[0,0,0]],[snow,[100,0,0]],[[255,0,0],[53.2408,80.0925,67.2032]]])
  cie(...rgb).forEach((v,i)=>near(v,lab[i]))
})
test('a flat image has no spatial centre of contrast, a one-pixel sample has no pairs',()=>{
 const s=measure(image(4,3,()=>snow))
 assert.deepEqual([s.n,s.edges,s.pairs,s.center,s.chroma,s.shade,s.mean,s.border,s.warm],[12,0,17,null,0,0,100,0,0])
 const t=measure(image(1,1,()=>ink))
 assert.equal(t.border,null);assert.equal(t.contact,null);assert.equal(t.shade,100)
 assert.equal(fmt(t.border,'border'),'—')
 assert.equal(observation([s,t],'border').sign,0)
})
test('only horizontal and vertical neighbours count in a measurement',()=>{
 const im=image(3,3,(x,y)=>(x+y)%2?snow:ink),s=measure(im)
 assert.deepEqual([s.n,s.pairs,s.edges,s.border,s.touch,s.center],[9,12,12,100,0,16.6667])
 near(s.grid.reduce((t,k)=>t+k),100,.01)
 const r=measure(im,[[0,0,.333,1],[.667,0,1,1]])
 assert.deepEqual([r.n,r.edges,r.pairs,r.center],[6,4,4,null])
})
test('overlapping rectangles are unioned and changes count exact RGB, not apparent differences',()=>{
 const p=image(6,3,()=>ink),q=image(6,3,(x,y)=>x===3&&y===1?[0,1,0]:ink)
 const s=measure(q,[[0,0,.67,1],[.5,0,1,1]],'#000000',p)
 assert.deepEqual([s.pixelsChanged,s.n,s.changed,s.picked,s.rows.map(r=>r.pixelsChanged)],[1,18,5.5556,100,[0,1,0]])
 assert.equal(s.grid,null);assert.equal(measure(q).changed,null)
 assert.throws(()=>measure(q,[],null,image(2,2,()=>ink)),/对齐/)
})
test('point sample uses independent RGB medians and clips to actual canvas',()=>{
 const pic=image(3,3,(x,y)=>x===1&&y===1?ink:plum)
 assert.equal(sampleAt(pic,.5,.5).color,'#451867')
 assert.equal(sampleAt(pic,1,1).n,4)
 assert.equal(measure(pic,[],'#451867').picked,88.8889)
 assert.throws(()=>sampleAt(pic,-.1,1));assert.throws(()=>measure(pic,[],'red'))
})
test('transparent, malformed and unbounded input cannot create a reading',()=>{
 assert.throws(()=>pixels([0,0,0,128],1,1),/透明/)
 assert.throws(()=>pixels([],5000,5000));assert.throws(()=>pixels([],1.1,3))
 for(const r of [[[0,0,0,.5]],[[0,0,1,2]],[[0,0,1,NaN]],Array(5).fill([0,0,1,1])])assert.throws(()=>boxes(r,10,10))
})
test('marked and third-of-height comparisons never wrap or skip a row',()=>{
 for(const h of [3,4,5,512,896]){
  const boxes3=[0,1,2].map(i=>boxes(bandBoxes(i,h),512,h)[0])
  assert.equal(boxes3[0][1],0);assert.equal(boxes3[2][3],h)
  assert.equal(boxes3[0][3],boxes3[1][1]);assert.equal(boxes3[1][3],boxes3[2][1])
 }
 assert.deepEqual(boxes(regionNear({u:0,v:1}),100,100),[[0,80,20,100]])
 assert.throws(()=>bandBoxes(0,2));assert.throws(()=>regionNear({u:2,v:1}))
})
test('local reversal is a question, not a vote, and a marked area has priority',()=>{
 const mk=(a,b)=>[{spread:a,n:10},{spread:b,n:10}],all=mk(30,20)
 const low={title:'下段',stats:mk(12,19),rects:bandBoxes(2,30)}
 const t=lookAgain(all,[low])
 assert.equal(t.type,'reverse');assert.equal(t.key,'spread');assert.match(describeQuestion(t),/？$/u)
 assert.equal(lookAgain(mk(1,1),[low]).type,'same')
 assert.equal(lookAgain(all,[{...low,stats:mk(2.001,2.003)}]),null)
 assert.equal(lookAgain(all,[low,{...low,title:'刚才标出的附近',stats:mk(22,19)}]).title,'刚才标出的附近')
})

test('the peripheral frame plus central field partition square and tall paintings exactly',async()=>{
 const {frameBoxes}=await import('../lens.mjs')
 for(const [w,h] of [[13,17],[29,31],[512,512],[512,896]]){
  const counts=new Uint8Array(w*h)
  for(const key of ['inside','outside'])for(const [x,y,r,b] of boxes(frameBoxes(key),w,h)){
   for(let i=y;i<b;i++)for(let j=x;j<r;j++)counts[w*i+j]++
  }
  assert.ok(counts.every(c=>c===1))
 }
 assert.throws(()=>frameBoxes('background'))
})

test('a range comparison always includes the three widths, never a cherry-picked width',()=>{
 const repeated=()=>image(121,183,(x,y)=>((x+y)%2)?ink:plum)
 const flat=image(121,183,()=>ink)
 const series=compareFrames([repeated(),flat],'spread')
 assert.deepEqual(series.rows.map(r=>r.margin),[.1,.15,.2])
 assert.equal(series.same,true)
 assert.equal(series.flip,0)
 for(const r of series.rows){assert.equal(r.outerOrder,1);assert.equal(r.innerOrder,1)}
 assert.equal(compareFrames([flat,flat],'center'),null)
 assert.equal(compareFrames([flat,flat],'changed'),null)
 assert.equal(compareFrames([flat,flat],'picked'),null)
})

test('transition neighbourhoods always mark both endpoints and merge overlaps',()=>{
 assert.equal(transitionReach(image(99,100,()=>ink)),null)
 const a=image(100,120,x=>x<50?snow:ink)
 const b=image(120,100,(_,y)=>y<50?snow:ink)
 const q=transitionReach(a)
 assert.deepEqual(q,transitionReach(b))
 assert.equal(q.edges,120)
 assert.equal(q.endpoints,240)
 assert.deepEqual(q.series.map(k=>k.covered),[4,6,10])
 assert.deepEqual(q,measure(a).reach)
 assert.equal(measure(a,[[0,0,.5,1]]).reach,undefined)
 const c=image(100,120,x=>x===0?snow:ink)
 assert.deepEqual(transitionReach(c).series.map(k=>k.covered),[3,4,6])
 assert.ok(transitionReach(image(130,100,()=>plum)).series.every(k=>k.count===0))
 assert.ok(transitionReach(image(130,100,(x,y)=>(x+y)%2?ink:snow)).series.every(k=>k.covered===100))
})
test('summed-area result matches a direct window search on an asymmetric field',()=>{
 const a=image(134,105,(x,y)=>(x*5+y*23+13)%199<=2||x===87?ink:snow)
 const res=transitionReach(a),all=[]
 for(let i=0;i<a.w*a.h;i++){
  for(const j of [i%a.w?i-1:-1,i-a.w])if(j>=0&&Math.abs(a.labs[i*3]-a.labs[j*3])>=12)all.push([i,j])
 }
 assert.equal(res.edges,all.length)
 const endpoints=new Set(all.flat())
 assert.equal(res.endpoints,endpoints.size)
 for(const {r,count} of res.series){
  const marked=new Set()
  for(const i of endpoints)for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++){
   const x=i%a.w+u,y=Math.floor(i/a.w)+v
   if(x>=0&&x<a.w&&y>=0&&y<a.h)marked.add(y*a.w+x)
  }
  assert.equal(count,marked.size)
 }
})
