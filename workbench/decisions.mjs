import {panel,draftName} from './process.mjs?v=wb23';

// The identifier binds notes to actual output bytes. The renderer's digest
// refers to its own output, which may precede the final masked composite.
export async function fingerprint(uri){
 const binary=atob(uri.slice(uri.indexOf(',')+1));
 const bytes=new Uint8Array(binary.length);
 for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
}
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fields=[['condition','Condition','Describe when the instruction applies.'],['preserve','Relationship to preserve','Describe what you want to keep.'],['exception','Exception','State when this instruction should not apply.']];
export function readRule(raw){
 if(!raw)return;
 if(!/^[0-9a-f]{64}$/.test(raw.sha)||typeof raw.sha!=='string'||fields.some(([k])=>typeof raw[k]!=='string'||!raw[k].trim()||raw[k].length>140))throw Error('This instruction is incomplete. Check the draft and the three fields.');
 return {sha:raw.sha,...Object.fromEntries(fields.map(([k])=>[k,raw[k].trim()]))}
}
export function ruleText(rule){
 return fields.map(([k,label])=>label+': '+rule[k]).join('\n');
}
export function noteEditor(s,d,done){
 const text=fields.map(([k,label,placeholder])=>`<label class="field">${label}<textarea data-part="${k}" rows="2" maxlength="140" placeholder="${escape(placeholder)}">${escape(d.rule?.[k]||(k==='preserve'?d.retain:''))}</textarea></label>`).join('');
 panel(d.rule?'Edit saved instruction':'Save an instruction for later',`<p>Save a direction from ${draftName(s,d.id)} for use in a future prompt. This will not edit the image.</p>${d.reason?'<p class="fine">Your decision note — '+escape(d.reason)+'</p>':''}${text}<p class="fine">To use it later, open Compose and select Add a saved instruction below the prompt. Review the text before you apply it.</p>`,'Save instruction',el=>{
    d.rule=readRule({sha:d.sha,...Object.fromEntries(fields.map(([k])=>[k,el.querySelector('[data-part="'+k+'"]').value]))});
    done();
 });
}
export function chooseRule(s,done){
 const rules=s.drafts.filter(d=>d.rule&&d.rule.sha===d.sha);
 const options=rules.map((d,i)=>`<option value="${i}">${draftName(s,d.id)} — ${escape(d.rule.preserve)}</option>`).join('');
 const original=s.plan.prompt;
 const first=rules.length?`<label for="sourceRule">Instruction from a reviewed draft</label>
   <select id="sourceRule"><option value="">Select a draft</option>${options}</select>`:
   '<p class="empty-note">No instructions saved in this project yet. Open <b>Process record</b> and add an instruction to your current draft.</p>';
 const upload='<label for="rule-file">Import an instruction file</label><p id="rule-file-note" class="fine">Choose a file created with Export instruction. A saved project contains different data.</p><input id="rule-file" aria-describedby="rule-file-note" type="file" accept=".json,application/json">';
 let choice,loading=0;
 const dlg=panel('Add a saved instruction',`<p>Reuse an instruction from a previous draft. Review the combined text before updating this composition.</p>
  <section class="rule-source">${first}
   ${rules.length?'<details><summary>Import from another project</summary>'+upload+'</details>':upload}
  </section>
  <section class="rule-result" hidden>
    <h3>Selected instruction</h3>
    <dl id="previewRule"></dl>
    <details><summary>Current prompt</summary><p class="current-rule-prompt">${escape(original)}</p></details>
    <label for="revisedPrompt">Updated prompt</label>
    <p id="rule-hint" class="fine">Edit the combined text below. Updating the prompt will not start a render.</p>
    <textarea rows="6" maxlength="540" id="revisedPrompt" aria-describedby="rule-hint rule-length"></textarea>
    <p class="fine" id="rule-length"></p>
  </section>`, 'Update this prompt',()=>{
   const updated=prompt.value.trim();
   if(!choice||!updated||updated===original.trim())throw Error('Add the instruction to the prompt before continuing.');
   s.plan.rule=choice;s.plan.prompt=updated;done();
 });
 dlg.classList.add('saved-instruction');
 const pick=dlg.querySelector('#sourceRule'),file=dlg.querySelector('#rule-file');
 const preview=dlg.querySelector('#previewRule'),prompt=dlg.querySelector('#revisedPrompt'),result=dlg.querySelector('.rule-result');
 const error=dlg.querySelector('[role=alert]'),apply=dlg.querySelector('[data-confirm]');
 const validate=()=>{
   dlg.querySelector('#rule-length').textContent=prompt.value.length+' of 540 characters';
   apply.disabled=!choice||!prompt.value.trim()||prompt.value.trim()===original.trim()||prompt.value.length>540;
 };
 function show(rule){
  choice=rule;error.textContent='';result.hidden=!choice;apply.hidden=!choice;
  preview.innerHTML=rule?fields.map(([k,label])=>'<dt>'+label+'</dt><dd>'+escape(rule[k])+'</dd>').join(''):'';
  const proposal=rule?[original,ruleText(rule)].filter(Boolean).join('\n'):original;
  prompt.value=proposal.length>540?original:proposal;
  dlg.querySelector('#rule-hint').textContent=proposal.length>540?'The combined text exceeds 540 characters. Work the relevant part of the instruction into the current prompt below.':'Edit the combined text below. Updating the prompt will not start a render.';
  validate();
 }
 show();
 prompt.oninput=validate;
 if(pick)pick.onchange=()=>{loading++;file.value='';show(rules[pick.value]?.rule)};
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return;
  const id=++loading;
  if(pick)pick.value='';
  show();
  try{
   if(f.size>12000)throw Error();
   const raw=JSON.parse(await f.text());
   if(id!==loading||!dlg.open)return;
   if(raw.format!=='authorship-instruction-1'||!raw.rule)throw Error();
   show(readRule(raw.rule));
  }catch{
    if(id===loading){file.value='';error.textContent='Choose a file created with Export instruction. The current prompt is unchanged.'}
  }
 };
}
export function recordChange(d,field,value){
 if(value===d[field])return;
 const history=d.history??=[];
 if(history.length<300)history.push({created:new Date().toISOString(),field,value,previous:d[field],reason:d.reason});
 d[field]=value;
}
export function reviewSummary(s){
 const reviewed=s.drafts.filter(d=>d.choice);
 if(reviewed.length<2)return '';
 const reclassified=reviewed.filter(d=>d.reading!=='?'&&d.reading!==(d.basePlan||d.plan).direction);
 const lines=['Keep','Revise','Set aside'].map((choice,i)=>{
  const items=reviewed.filter(d=>d.choice===choice);
  if(!items.length)return '';
  const marks=items.map(d=>draftName(s,d.id)+(d.reading==='?'?'':' ('+d.reading+')')).join(', ');
  return '<p><b>'+['Accepted','Revision requested','Rejected'][i]+'</b> '+marks+'</p>'
 }).join('');
 const groups=new Map();
 for(const d of reviewed)if(d.retain.trim()){
  const k=d.retain.trim().toLowerCase().replace(/[.。]$/,'');
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(d)
 }
 const recurring=Array.from(groups.values()).filter(g=>g.length>1).map(g=>'<p>Repeated note in '+g.map(d=>draftName(s,d.id)).join(', ')+'. '+escape(g[0].retain)+'</p>').join('');
 return `<details class="choiceSummary"><summary>Review decisions across drafts</summary>${lines}${recurring}${reclassified.length?'<p>Classification differed from the initial proposal in '+reclassified.map(d=>draftName(s,d.id)).join(', ')+'.</p>':''}</details>`
}
