// Record the proposed geometry and the reason for checking it, separately
// from the artist's words. Loaded projects never supply markup or commands.
const types=['sparse','moderate','layered'];
const policies=['preserve','planes','outline-free','selective'];
const issues=['planes','linework','outline','repeated','connections','sparse','tooMany','concentration','landmarks','region','contrast','unlinked'];
const fields=['paths','fills','strokes','outline','black','pale','broad','scales','coverage','similar','distinct'];
function bounded(source,keys,limit=64){
 if(!source||!keys.every(key=>Number.isInteger(source[key])&&source[key]>=0&&source[key]<=limit))return null;
 return Object.fromEntries(keys.map(k=>[k,source[k]]));
}
const hues=values=>Array.isArray(values)?values.filter(n=>typeof n==='string'&&/^[a-z]{3,14}$/.test(n)).slice(0,16):[];
export function colorSummary(record){
 if(!record?.colorMap)return '';
 const groups=hues(record.colorGroups),unconfirmed=hues(record.verifyColors);
 const msg=groups.length?'Colors sampled from the reference image mark the proposed positions of these groups — '+groups.join(', ')+'.':'The guide shows placement in gray. Check the requested colors against the reference image.';
 return msg+(unconfirmed.length?' The workbench could not verify '+unconfirmed.join(', ')+'.':'');
}
export function checkedRecord(q){
 if(!q||q.version!==1||!['V','H'].includes(q.direction)||!types.includes(q.density)||!policies.includes(q.policy))return;
 const before=bounded(q.before,fields),after=bounded(q.after,fields),totals=bounded(q,['fromStudy','fromModel','anchors']);
 const facts=bounded(q.facts,['main','secondary','narrow','areaGroups'],4000);
 if(!before||!after||!totals||!facts||!Array.isArray(q.range)||q.range.length!==2||!q.range.every(v=>Number.isInteger(v)&&v>0&&v<=64))return;
 if(after.fills+after.strokes!==after.paths||after.paths!==totals.fromStudy+totals.fromModel||before.paths!==before.fills+before.strokes)return;
 if(![q.flags,q.outstanding].every(arr=>Array.isArray(arr)&&arr.length<=16&&arr.every(k=>issues.includes(k))))return;
 const text=(k,n)=>typeof q[k]==='string'?q[k].slice(0,n):'';
 return {version:1,direction:q.direction,density:q.density,policy:q.policy,before,after,range:q.range.slice(),facts,...totals,
  flags:q.flags.slice(),outstanding:q.outstanding.slice(),changed:q.changed===true,
  ...(!q.proposalOnly&&q.connection==='review'?{connection:'review'}:{}),
  ...(!q.proposalOnly&&['aligned','spanning'].includes(q.connection)&&Number.isInteger(q.connectionIndex)&&q.connectionIndex>=0&&q.connectionIndex<after.paths?{connection:q.connection,connectionIndex:q.connectionIndex}:{}),
  ...(q.proposalOnly?{proposalOnly:true}:{}),...(q.colorMap&&!q.proposalOnly?{colorMap:true,colorGroups:hues(q.colorGroups),verifyColors:hues(q.verifyColors)}:{}),request:text('request',360),accepted:text('accepted',45)};
}
export function counts(q){
 const terms=[q.fills+' filled '+(q.fills===1?'shape':'shapes'),q.strokes+' '+(q.strokes===1?'line':'lines')];
 return !q.fills?terms[1]:!q.strokes?terms[0]+(q.outline?'':' with no drawn outlines'):terms.join(' and ');
}
export function guideSummary(c){
 if(c.proposalOnly)return 'You selected the original Gemini guide with '+counts(c.after)+'.';
 if(c.connection==='aligned')return 'The workbench repositioned an existing stroke across the gap between two groups in the proposed guide. Check the line against your intended placement.';
 if(c.fromStudy){
  const how=c.anchors?'The workbench used the proposed placement to regroup forms from the reference image.':'The workbench recovered forms from the reference image.';
  return how+(c.policy==='planes'?' Color boundaries define the shapes without drawn outlines.':'');
 }
 if(c.flags.includes('linework')||c.flags.includes('outline'))return 'The workbench removed drawn edges in response to your instructions.';
 if(c.colorMap)return colorSummary(c);
 if(c.policy==='selective')return 'The guide retains the proposed placement. Check the marks in the area you described.';
 if(c.changed)return 'The workbench simplified the proposed drawing to reflect the larger shapes in the reference image.';
 return 'The workbench used the proposed guide without changing its geometry.';
}
export function flagText(flags=[],stage='preview'){
 const lead=stage==='render'?'Check the guide before rendering. ':'';
 if(flags.includes('linework'))return lead+'Your instructions call for color boundaries only. This drawing still contains lines.';
 if(flags.includes('unlinked'))return lead+'The workbench could not verify a line across the central gap. Check its endpoints in Compose.';
 if(flags.includes('outline'))return lead+'The proposal still includes outlines around filled shapes.';
 if(flags.includes('sparse'))return 'The guide specifies only the main edges. You can use it as drawn. The renderer will infer other forms and may simplify smaller details.';
 if(flags.includes('planes'))return lead+'The guide may simplify smaller shapes. You can render it as drawn and let the model supply the remaining detail.';
 if(flags.includes('connections'))return lead+'Several narrow marks in the reference image have no corresponding strokes in the guide.';
 if(flags.includes('concentration'))return lead+'The proposed forms occupy a smaller part of the image than the forms in the reference image.';
 if(flags.includes('landmarks'))return lead+'Check whether the gap between panels is visible in the guide.';
 if(flags.includes('repeated'))return lead+'The guide repeats similar shapes. Check whether their rhythm suits this proposal.';
 if(flags.includes('tooMany'))return lead+'The guide adds detail to a simple arrangement. Check whether the extra marks are intentional.';
 return '';
}
export function checkHistory(q){
 const c=checkedRecord(q);if(!c)return '';
 const base='Gemini proposed '+counts(c.before)+'. ';
 const picked=c.proposalOnly?'Artist selected the original proposal. ':c.fromStudy?'The workbench used '+c.fromStudy+' paths from the reference image and '+c.fromModel+' from the proposed layout. ':'';
 const end='Approved guide contained '+counts(c.after)+'.';
 const bridge=c.connection==='aligned'?' The workbench repositioned path '+(c.connectionIndex+1)+' across the gap between groups.':c.connection==='review'?' The requested connection could not be verified.':'';
 return base+picked+end+bridge+(c.colorMap?' '+colorSummary(c):'');
}

