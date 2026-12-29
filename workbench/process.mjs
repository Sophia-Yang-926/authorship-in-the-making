// Session-local artifacts. A proposal's reference, its parent and the artist's
// eventual classification are separate facts, including after a branch is reopened.
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const draftName=(s,id)=>'Draft '+String(s.drafts.findIndex(d=>d.id===id)+1).padStart(2,'0');
export const studyName=id=>id==='flat'?'Flat color study':'Color study '+id.slice(4);
export const active=s=>s.studyId||'flat';
export function studies(s){
 const {flat,flatMap,model}=s.st;
 return [...(s.otherStudies||[]),{id:active(s),flat,flatMap,model,description:s.description||'',prior:s.prior}]
  .sort((x,y)=>(+x.id.slice(4)||1)-(+y.id.slice(4)||1));
}
export function stashRound(s){
 if(s.ps) (s.rounds??=[]).push({ps:s.ps,idx:s.idx,edits:Object.fromEntries(Object.entries(s.edits||{}).filter(([k])=>k.startsWith('p')))});
 for(const k of Object.keys(s.edits||{}))if(k.startsWith('p'))delete s.edits[k];
 s.ps=null;s.idx=0;s.plan=null;s.parent=null;
}
export function stepNames(s,d){
 const chain=[];
 while(d && chain.length<=s.drafts.length){
  chain.unshift(d);d=s.drafts.find(x=>x.id===d.parent);
 }
 return chain;
}
export function historyPicker(s){
 const opts=(s.rounds||[]).map(({ps},i)=>{
   const origin=ps.from?draftName(s,ps.from):studyName(ps.studyId||'flat');
   const text=ps.intent?.trim().replace(/\s+/g,' ')||ps.plans[0].title;
   const brief=text.length>70?text.slice(0,69)+'…':text;
   return `<option value="${i}">${i+1}. ${origin} — ${escape(brief)}</option>`;
 });
 return opts.length?`<details class="earlier-proposals">
   <summary>Earlier proposals (${opts.length})</summary>
   <p class="hint">Return to a previous group of proposals with its reference and your edits. This does not generate new images.</p>
   <label class="field historyPicker">Saved proposals<select id="previousRound"><option value="">Select a previous group</option>${opts.join('')}</select></label>
 </details>`:'';
}
function versionLabel(model){
 if(model==='Flat color with contours')return 'With linework';
 if(model==='Flat color regions')return 'Color areas only';
 return /^gemini-/i.test(model)?'Gemini':escape(model);
}
export function versionPicker(s){
 const all=studies(s);
 return (all.length>1?`<label class="field historyPicker">Choose a study version<select id="previousStudy">${all.map(q=>`<option value="${q.id}" ${active(s)===q.id?'selected':''}>${studyName(q.id)} — ${versionLabel(q.model)}</option>`).join('')}</select></label>`:'');
}
export function inputPanel(s,d){
 const notes=s.drafts.flatMap(v=>['retain','next','reason'].filter(k=>v[k]).map(k=>({v,k})));
 const labels={retain:'Retain',next:'Revise',reason:'Rationale'};
 return `<p>Choose which observations to use. Only the text in the field below enters the next request.</p>
   ${notes.map(({v,k},i)=>`<label class="observation"><input type="checkbox" data-copy="${i}" value="${escape(v[k])}"><span><b>${draftName(s,v.id)} · ${labels[k]}</b> ${escape(v[k])}</span></label>`).join('')}
   <label class="field">Composition instructions<textarea id="approvedText" maxlength="360" rows="4"></textarea></label>
   <p class="fine">${d?'The original painting and '+draftName(s,d.id):'The original painting and the active color study'} will inform four proposals. Your previous drafts remain available.</p>`;
}
export function panel(title,html,action,submit){
 const el=document.createElement('dialog');el.className='processDialog';
 el.setAttribute('aria-label',title);
 el.innerHTML=`<h2>${escape(title)}</h2>${html}<p role="alert"></p><div class="actions"><button class="primary" type="button" data-confirm>${escape(action)}</button><button type="button" data-dismiss>Cancel</button></div>`;
 document.body.append(el);
 el.onclose=()=>el.remove();
 const error=el.querySelector('[role="alert"]'),ok=el.querySelector('[data-confirm]');
 ok.onclick=async()=>{
  ok.disabled=true;error.textContent='';
  try{if(await submit(el)!==false)el.close()}catch(e){error.textContent=e.message}
  finally{ok.disabled=false}
 };
 const output=el.querySelector('#approvedText');
 let manual='';
 if(output){
  output.oninput=()=>{manual=output.value;el.querySelectorAll('[data-copy]').forEach(i=>i.checked=false)};
  el.onchange=e=>{
   if(!e.target.matches('[data-copy]'))return;
   const str=[manual,...Array.from(el.querySelectorAll('[data-copy]:checked'),i=>i.value)].filter(Boolean).join('\n');
   if(str.length>output.maxLength){e.target.checked=false;error.textContent='Shorten the instructions before adding another note.';return}
   output.value=str;error.textContent='';
  };
 }
 el.showModal();return el;
}
export const materialFields=[['transfer','Hand transfer'],['paint','Underglaze'],['fire','Glazed and fired']];
export function materialForm(d){
 const v=d.material||{};
 return `<p>Attach photographs of the physical work to this draft. These images remain in the saved session and are never sent for generation.</p>
 ${materialFields.map(([key,label])=>`<label class="field">${label}${v[key]?'<img class="attachment" alt="" src="'+v[key]+'">':''}<input type="file" data-photo="${key}" accept="image/png,image/jpeg,image/webp"></label>${v[key]?'<label><input type="checkbox" data-remove="'+key+'"> Remove photograph</label>':''}`).join('')}
 <label class="field">Intentional changes during transfer<textarea maxlength="600" rows="2" id="transferNotes">${escape(v.intent)}</textarea></label>
 <label class="field">Changes observed after firing and your assessment<textarea maxlength="600" rows="2" id="firingNotes">${escape(v.result)}</textarea></label>`;
}
export async function attachPhotos(el,d,bitmap){
 const v={...d.material,intent:el.querySelector('#transferNotes').value,result:el.querySelector('#firingNotes').value};
 for(const [key] of materialFields){
  if(el.querySelector('[data-remove="'+key+'"]')?.checked)delete v[key];
  const file=el.querySelector('[data-photo="'+key+'"]').files[0];
  if(!file)continue;
  if(file.size>16*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP under 16 MB.');
  const url=URL.createObjectURL(file);
  try{
   const img=await bitmap(url),c=document.createElement('canvas'),k=Math.min(1,1440/Math.max(img.width,img.height));
   c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
   const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);
   v[key]=c.toDataURL('image/jpeg',.94);
  }finally{URL.revokeObjectURL(url)}
 }
 d.material=v;
}
export function researchNotes(d){
 const v=d.material||{},a=d.appliedMask,stats=d.stats;
 return `<div class="researchNotes">
  ${d.targets?.length?'<p><b>Region targets</b> '+d.targets.map(x=>escape(x.color)).join(', ')+'</p>':''}
  ${d.targetResults?'<p>'+escape(d.targetResults)+'</p>':''}
  ${d.action?'<p><b>Revision</b> '+escape(d.action)+'</p>':''}
  ${a?'<button class="maskPreview" data-zoom><img alt="Editable region in white" src="'+a+'">View applied mask</button>':''}
  ${stats?`<p>${stats.changed.toLocaleString('en-US')} pixels changed. Outside the mask, ${stats.exteriorChanged} of ${stats.exterior.toLocaleString('en-US')} pixels changed.</p>`:''}
  ${d.measurements?.length?'<details class="sampleLog"><summary>Recorded measurements ('+d.measurements.length+')</summary>'+d.measurements.map(x=>'<p>'+escape(x)+'</p>').join('')+'</details>':''}
  ${materialFields.some(([k])=>v[k])?`<div class="materialPlates">${materialFields.filter(([k])=>v[k]).map(([k,label])=>`<figure><button data-zoom><img src="${v[k]}" alt="${label}"></button><figcaption>${label}</figcaption></figure>`).join('')}</div>`:''}
  ${v.intent?'<p><b>Transfer decisions</b> '+escape(v.intent)+'</p>':''}
  ${v.result?'<p><b>Material changes</b> '+escape(v.result)+'</p>':''}
 </div>`;
}
export function trail(s){
 const d=s.drafts[s.current];
 if(!d||!d.parent)return '';
 return `<div class="sequence"><h3>Sequence to ${draftName(s,d.id)}</h3><p class="fine">V and H indicate your classification of each draft. Unclassified drafts remain unmarked.</p><div><button data-stage="0"><img src="${s.st.source}" alt="Original painting">Original</button>${stepNames(s,d).map(v=>`<button data-version="${s.drafts.indexOf(v)}"><img alt="" src="${v.image}">${draftName(s,v.id)} ${v.reading==='?'?'':v.reading}</button>`).join('')}</div></div>`;
}
export function journal(s){
 return (s.entries||[]).map(v=>'<p class="fine"><b>'+escape(v.stage)+'</b> '+escape(v.text)+'</p>').join('');
}
export function logIssue(s,stage,e){
 if(!s)return;
 const msg=String(e.message||'');
 const reason=/content restriction|content policy|SAFETY|PROHIBITED_CONTENT|BLOCKLIST|IMAGE_SAFETY/i.test(msg)?'The service reported a content restriction.':/quota|allowance|limit/i.test(msg)?'The request limit was reached.':/time|network/i.test(msg)?'The service did not respond.':'The request did not produce a usable result.';
 (s.entries??=[]).push({stage,text:reason+' No artistic decision was recorded for this attempt.',created:new Date().toISOString()});
}
