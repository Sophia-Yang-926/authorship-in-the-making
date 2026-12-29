// Numeric drawing inventory and non-executable edits. Identifiers are
// one-based and meaningful only for the particular drawing being reviewed.
export const operations=['move','scale','rotate','width','length','spacing','erase','front','back','hatch','pair'];
export function validIndex(rows){
 return Array.isArray(rows)&&rows.length>0&&rows.length<=64&&rows.every(p=>
  Array.isArray(p)&&p.length===11&&p.every(v=>Number.isInteger(v)&&v>=0&&v<=1000)&&
  p[0]<=2&&p[1]<=255&&p[2]<=320&&p[3]<=p[5]&&p[4]<=p[6]&&(p[3]<p[5]||p[4]<p[6]));
}
const unique=(ids,n,max)=>Array.isArray(ids)&&ids.length<=max&&
 new Set(ids).size===ids.length&&ids.every(id=>Number.isInteger(id)&&id>0&&id<=n);
const finite=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
export function validEdits(raw,n){
 if(!raw||!Number.isInteger(n)||n<1||n>64||!Array.isArray(raw.moves)||!raw.moves.length||
    raw.moves.length>8||!unique(raw.fixed,n,64))return;
 const moves=[],blocked=new Set(raw.fixed);
 for(const move of raw.moves){
  if(!move||!operations.includes(move.op)||!unique(move.ids,n,24)||!move.ids.length||
     move.ids.some(id=>blocked.has(id)))return;
  const {op,ids,x=0,y=0,amount=1}=move;
  if(!finite(x,-55,55)||!finite(y,-55,55)||!Number.isFinite(amount))return;
  if(op==='move'&&(Math.abs(x)+Math.abs(y)<.05))return;
  if(['scale','width','spacing','length'].includes(op)&&(!finite(amount,.25,3)||Math.abs(amount-1)<.01))return;
  if(op==='rotate'&&(!finite(amount,-180,180)||Math.abs(amount)<.1))return;
  if(op==='spacing'&&ids.length<2||op==='pair'&&ids.length!==2||op==='hatch'&&ids.length!==1)return;
  if(op==='hatch'&&(!Number.isInteger(amount)||!finite(amount,2,8)))return;
  if(op==='erase')ids.forEach(i=>blocked.add(i));
  moves.push({op,ids:ids.slice(),...(op==='move'?{x,y}:{}),...(['scale','rotate','width','length','spacing','hatch'].includes(op)?{amount}:{})});
 }
 return {fixed:raw.fixed.slice(),moves};
}
