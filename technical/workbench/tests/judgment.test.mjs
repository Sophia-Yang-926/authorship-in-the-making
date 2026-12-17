import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,createHash} from 'node:crypto'
import {initial,revision,FORMAT,nextWords} from '../ledger.mjs'
import {pixels,measure} from '../lens.mjs'
import {canTry,carryDirection,carryText,carryKey,consumeCarry,prepareCarry,recheckCarry,reasonsOf,verifyCarry} from '../judgment.mjs'

const hash=s=>createHash('sha256').update(s).digest('hex')
const example=async()=>{
 const f={v:FORMAT,nonce:randomUUID(),start:new Date().toISOString(),author:'test-author',title:'test-title',study:'test-record',
  work:hash('work'),pics:[hash('left'),hash('right')],kind:'blind',choice:'neither',why:'private observation',pin:null,
  parts:[{keep:'private detail',change:''},{keep:'',change:''}],direct:['skip','skip'],compareTo:null,seen:false}
 const target={key:'revision-01',pair:[hash('other work'),hash('other study')],sha:hash('other draft')}
 const fields={when:'forms overlap',keep:'preserve a clear boundary for depth',unless:'the passage is deliberately misty'}
 return {entry:await initial(f),author:f.author,basis:'a',target,fields,approve:true}
}
const store=data=>{
 const vault=new Map([[carryKey,JSON.stringify(data)]])
 return {getItem:k=>vault.get(k),removeItem:k=>vault.delete(k)}
}
test('a declined draft can inspire a new instruction without becoming an approved image',async()=>{
 const s=await example(),initialCopy=structuredClone(s.entry)
 assert.deepEqual(reasonsOf(s.entry).map(r=>r[0]),['first','a'])
 assert.equal(nextWords(s.entry,s.entry.first.pics[0]),'')
 const {data,token}=await prepareCarry(s)
 const received=await consumeCarry(store(data),token,s.target,[s.entry])
 assert.equal(received.transfer.decision,s.entry.id)
 assert.equal(received.transfer.basis,'a')
 const words=carryDirection(received.words)
 for(const field of Object.values(s.fields))assert.ok(words.includes(field))
 for(const hidden of [s.author,s.entry.first.title,s.entry.first.why,s.entry.first.parts[0].keep,...s.entry.first.pics]){
  assert.ok(!JSON.stringify(data).includes(hidden))
 }
 assert.ok(!words.includes(s.entry.id))
 assert.deepEqual(s.entry,initialCopy)
})
test('approval, a reason, an exception and a distinct work are required',async()=>{
 const s=await example()
 for(const patch of [{approve:false},{author:'different author'},{basis:'b'},{basis:'review'}])await assert.rejects(prepareCarry({...s,...patch}))
 for(const key of Object.keys(s.fields))for(const value of [' ','x'.repeat(241),'two\nlines']){
  assert.throws(()=>carryText({...s.fields,[key]:value}))
 }
 for(const target of [{...s.target,pair:[s.entry.first.work,s.target.pair[1]]},{...s.target,sha:s.entry.first.pics[1]}]){
  assert.equal(canTry(s.entry,target),false)
  await assert.rejects(prepareCarry({...s,target}))
 }
})
test('a changed file, subject, wording, version or removed note cancels approval',async()=>{
 const s=await example(),{data,token}=await prepareCarry(s)
 for(const patch of [{key:'another'},{pair:[hash('else'),s.target.pair[1]]},{sha:hash('edit')}]){
  await assert.rejects(recheckCarry(data,{...s.target,...patch},token,[s.entry]))
 }
 await assert.rejects(recheckCarry(data,s.target,token,[]))
 await assert.rejects(recheckCarry({...data,words:'new text'},s.target,token,[s.entry]))
 const changed=structuredClone(s.entry);changed.first.why='other'
 await assert.rejects(recheckCarry(data,s.target,token,[changed]))
 const p=pixels(new Uint8Array([25,40,14,255]),1,1),stats=[measure(p),measure(p)]
 const next=await revision(s.entry,{at:new Date().toISOString(),axis:'shade',verdict:'part',later:'neither',rects:[],sample:null,
  base:null,reflection:'new reading',global:stats,local:stats})
 await assert.rejects(recheckCarry(data,s.target,token,[next]))
 const updated=await prepareCarry({...s,entry:next,basis:'review'})
 assert.equal(updated.data.proof.decision,next.readings[0].sum)
 assert.throws(()=>verifyCarry({...data.proof,extra:'not public'},s.target,hash(data.words)))
 assert.throws(()=>verifyCarry(data.proof,s.target,hash('edited')))
})
test('handoffs expire and are consumed once, even after a mismatched opening',async()=>{
 const s=await example(),{data,token}=await prepareCarry(s)
 for(const now of [data.time-1,data.time+1800000])await assert.rejects(recheckCarry(data,s.target,token,[s.entry],now))
 const tab=store(data)
 await consumeCarry(tab,token,s.target,[s.entry])
 await assert.rejects(consumeCarry(tab,token,s.target,[s.entry]))
 const other=store(data)
 await assert.rejects(consumeCarry(other,'wrong',s.target,[s.entry]))
 assert.equal(other.getItem(carryKey),undefined)
})
