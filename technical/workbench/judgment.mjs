// A comparison can inspire a new question even when both drafts were rejected.
// The review ledger remains unchanged. Only the artist's new wording enters the brief.
import {checksum, latest, partWords, validEntry} from './ledger.mjs'

export const carryKey='p3-review:one-use/1'
const carryHex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const nowValid=(t,now)=>Number.isSafeInteger(t)&&t<=now&&now-t<30*60*1000
const checkCarry=(v,s='无法核对本次判断，请从原记录重新选择。')=>{if(!v)throw Error(s)}
export function reasonsOf(e){
 const f=e.first
 return [
  ['first','第一眼',f.why],['review','复看',latest(e)?.reflection],
  ['a','甲的局部',partWords(f,f.pics[0])],['b','乙的局部',partWords(f,f.pics[1])]
 ].filter(([, ,s])=>s?.trim())
}
export function carryText({when,keep,unless}){
 const clean=[when,keep,unless].map(v=>typeof v==='string'?v.trim():'')
 checkCarry(clean.every(t=>t.length>0&&t.length<=240&&!/[\x00-\x1f]/u.test(t)),'请分别写明适用情境、画面关系和例外。每项限 240 字。')
 return '适用情境「'+clean[0]+'」。想保留的关系「'+clean[1]+'」。例外「'+clean[2]+'」。'
}
export function carryDirection(words){
 return '本轮试用一条来自另一件作品的判断，当前试稿 C 尚未得到作者评价。'+words+
  '先根据本次原作核对情境和例外。若适用，请在提案中落实这条关系，并在 change 中指出可见的变化。若依据不足或遇到例外，请在 risk 里说明，独立提案。'
}
export function canTry(entry,target){
 const f=entry.first
 return typeof target?.key==='string'&&/^[\da-z-]{1,90}$/u.test(target.key)&&
  carryHex(target.sha)&&Array.isArray(target.pair)&&target.pair.length===2&&target.pair.every(carryHex)&&
  ![...target.pair,target.sha].some(hash=>hash===f.work||f.pics.includes(hash))
}
// Reject unknown fields rather than forwarding private data from a source note.
export function verifyCarry(proof,target,wordHash){
 const fields=['id','decision','source','basis','destination','flat','image','wordHash','ticket']
 checkCarry(proof&&Object.keys(proof).length===fields.length&&fields.every(k=>Object.hasOwn(proof,k)))
 checkCarry(fields.filter(k=>k!=='basis').every(k=>carryHex(proof[k]))&&['first','review','a','b'].includes(proof.basis))
 checkCarry(proof.image===target.sha&&proof.destination===target.pair[0]&&proof.flat===target.pair[1]&&
  ![proof.destination,proof.flat,proof.image].includes(proof.source)&&proof.wordHash===wordHash)
 return proof
}
export async function prepareCarry({entry,author,basis,target,fields,approve},now=Date.now()){
 checkCarry(approve===true,'请先确认这条判断只在所选试稿上试一次。')
 await validEntry(entry)
 checkCarry(entry.first.author===author&&reasonsOf(entry).some(([id])=>id===basis))
 checkCarry(canTry(entry,target),'请选择另一件作品的试稿。')
 const words=carryText(fields)
 const proof={id:entry.id,decision:entry.readings.at(-1)?.sum||entry.id,source:entry.first.work,
  basis,destination:target.pair[0],flat:target.pair[1],image:target.sha,wordHash:await checksum(words),
  ticket:await checksum(crypto.randomUUID())}
 const data={parent:target.key,proof,words,time:now}
 return {data,token:await checksum(JSON.stringify(data))}
}
export async function recheckCarry(data,target,token,ledger,now=Date.now()){
 checkCarry(data&&nowValid(data.time,now)&&token===await checksum(JSON.stringify(data))&&data.parent===target.key)
 const {proof,words}=data
 checkCarry(typeof words==='string'&&words!==''&&words.length<=1200&&words.trim()===words)
 verifyCarry(proof,target,await checksum(words))
 const e=ledger.find(x=>x.id===proof.id)
 checkCarry(e,'原记录已移除。请重新核对。')
 await validEntry(e)
 checkCarry(canTry(e,target)&&e.first.work===proof.source&&reasonsOf(e).some(([id])=>id===proof.basis)&&
   (e.readings.at(-1)?.sum||e.id)===proof.decision,'原记录有变化，请重新确认后再用。')
 return {image:proof.image,words,transfer:proof,data,token}
}
export async function consumeCarry(storage,token,target,ledger,now=Date.now()){
 const raw=storage.getItem(carryKey)
 storage.removeItem(carryKey)
 checkCarry(raw,'这次试用已结束。可以重新选择，或不带意见继续。')
 return recheckCarry(JSON.parse(raw),target,token,ledger,now)
}
