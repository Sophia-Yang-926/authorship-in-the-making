import {checkHistory} from './guide-notes.mjs?v=adaptive10';
import {recordDetails} from './regional-record.mjs?v=record19';
import {proposalAt} from './lotus-replay.mjs';
import {renderPaths} from './path-editor.mjs?v=research3';
import {readingArchive} from './first-reading.mjs';
import {reviewSummary,ruleText} from './decisions.mjs?v=wb23';
import {studies,active,studyName,trail,journal,researchNotes} from './process.mjs?v=wb23';
import {places,bands,strongest,percent,method} from './contrast.mjs?v=23';
import {monochrome,lineD} from './geometry.mjs';
export const esc=v=>String(v??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const op=(a,b)=>a===b?' selected':'';
const button=(action,caption,style='')=>'<button type="button" class="'+style+'" data-do="'+action+'">'+caption+'</button>';
export const idFor=i=>'Draft '+String(i+1).padStart(2,'0');
export const direction=v=>v==='V'?'Vertical':v==='H'?'Horizontal':'Undetermined';
export const origin=(s,d)=>d.params.refId||(d.params.usePrevious&&s.drafts.some(q=>q.id===d.parent)?d.parent:(d.studyId||'flat'));
export const nameFor=(s,id)=>id==='source'?'Original painting':id?.startsWith('flat')?studyName(id):id==='guide'?'Line drawing':idFor(s.drafts.findIndex(d=>d.id===id));
// Keep the original session values so older saved studies can be reopened.
export const decision=v=>({'Keep':'Accepted','Revise':'Revision requested','Set aside':'Rejected'})[v]||'Pending review';
export function figures(s){
 return [{id:'source',src:s.st.source,map:s.st.originalMap,label:'Original painting',note:''},
   ...studies(s).map(x=>({id:x.id,src:x.flat,map:x.flatMap,label:studyName(x.id),note:x.id===active(s)?'Current study':''})),
   ...s.drafts.map((d,i)=>({id:d.id,src:d.image,map:d.map,label:idFor(i),note:decision(d.choice)+(d.reading==='?'?'':' ('+direction(d.reading).toLowerCase()+')')}))];
}
export function change(a,b,i){
 if(strongest(a)<0||strongest(b)<0)return '—';
 const diff=Number(a[i].toFixed(2))-Number(b[i].toFixed(2));
 return (diff>0?'+':'')+diff.toFixed(2)+' pp';
}
function fittedChoice(id,list,v){
 const current=list.find(([key])=>String(key)===String(v))||list[0];
 return `<span class="fit-choice"><span aria-hidden="true">${esc(current[1])}</span><select id="${id}">${list.map(([k,t])=>`<option value="${esc(k)}"${op(k,v)}>${esc(t)}</option>`).join('')}</select></span>`;
}
function plate(item,opt,base){
 const {label,map,src,note,id}=item,{cell:i,band:k}=opt;
 const scores=map.rows[k],w=map.width,h=map.height;
 const tiles=places.map((place,j)=>`<button type="button" data-cell="${j}" aria-label="${esc(label)}, ${place}, ${percent(scores,j)}" title="${place} ${percent(scores,j)}" aria-pressed="${i===j}"></button>`).join('');
 const delta=id===base.id?'Baseline':change(scores,base.map.rows[k],i).replace(/^-/,'−');
 return `<figure class="quant">
    <div class="mat"><div class="mapBox" style="--ar:${w/h}">
       <img src="${src}" alt="${esc(label)}">
       <div class="tiles">${tiles}</div>
    </div></div>
    <figcaption>
      <span>${esc(label)}</span><span class="delta">${delta}</span>
      <strong>${percent(scores,i)}</strong>
    </figcaption>
    ${note?`<p class="hint">${esc(note)}</p>`:''}
 </figure>`;
}
export function evidence(s,d){
 const link=d.comparison;
 const other=link&&figures(s).find(o=>o.id===link.base);
 if(!other||other.id===d.id)return '';
 const row=d.map.rows[link.band],ref=other.map.rows[link.band],cell=link.cell;
 return `<div class="entryStats"><b>${places[cell]}, ${bands[link.band].toLowerCase()}</b>
   <span>${nameFor(s,d.id)} ${percent(row,cell)}</span><span>${esc(other.label)} ${percent(ref,cell)}</span>
   <span>Difference ${change(row,ref,cell)}</span></div>`;
}
export function compareView(s,opt,back,fromReview){
 const list=figures(s),base=list.find(o=>o.id===opt.base)||list[0];
 const d=s.drafts[s.current];
 const fields=`<div>
  <div class="scale-select"><div class="scale-title"><label for="band">Analysis scale</label>
   <button type="button" class="method-info" id="scale-info" aria-expanded="false" aria-controls="scale-guide" aria-label="About analysis scales" title="About analysis scales">i</button></div>
   ${fittedChoice('band',bands.map((name,i)=>[i,name]),opt.band)}
  </div>
  <dl class="scale-guide" id="scale-guide" hidden>
   <dt>All three scales</dt><dd>Average the selected region’s share of contrast across the scales that register a difference.</dd>
   <dt>Fine detail</dt><dd>Inspect small marks, thin lines and sharp edges.</dd>
   <dt>Intermediate forms</dt><dd>Compare groups of marks and medium-sized shapes.</dd>
   <dt>Broad shapes</dt><dd>Compare large color fields and areas of light and dark.</dd>
  </dl></div>`+
  '<div><label>Compare with'+fittedChoice('baseline',list.map(a=>[a.id,a.label]),base.id)+'</label><p class="fine">Differences are measured against this image in percentage points (pp).</p></div>';
 const {cell,band}=opt, ref=base.map.rows[band];
 const current=list.find(item=>item.id===(fromReview&&d?d.id:active(s)));
 const other=current&&current!==base?current:list.find(item=>item!==base);
 const metric=(item)=>percent(item.map.rows[band],cell);
 const delta=(item)=>change(item.map.rows[band],ref,cell);
 const diff=other?parseFloat(delta(other)):NaN;
 const conclusion=!Number.isFinite(diff)?'A comparison requires measurable contrast in both images.':
  diff===0?'The selected area has the same share of contrast in both images to two decimal places.':
  `This area accounts for a ${diff>0?'larger':'smaller'} share of contrast in ${esc(other.label)} than in ${esc(base.label)}.`;
 const selection=`<section class="region-result" aria-live="polite" aria-label="Selected region">
    <h3>${places[cell]}</h3>
    <div class="region-versions"><table aria-label="${places[cell]} contrast">
    <thead><tr><th scope="col">Image</th><th scope="col">Share</th><th scope="col">Change</th></tr></thead>
    <tbody>${list.map(item=>`<tr><th scope="row">${esc(item.label)}</th><td>${metric(item)}</td><td>${item===base?'Baseline':delta(item).replace(/^-/,'−')}</td></tr>`).join('')}</tbody>
    </table></div>
    <p class="fine">${conclusion}</p>
   </section>`;
 return `<section class="spread analysis">
   <div class="sheet">
     <div class="artTitle"><h1 class="painting">${esc(s.name)}</h1>${back?button('back',back):''}</div>
     <div class="panels">${list.map(f=>plate(f,opt,base)).join('')}</div>
   </div>
   <div class="contrast-controls"><aside>
     <h2>Regional contrast</h2>
     <p class="lead">Select a square in any image to compare its share of lightness and color contrast across versions.</p>
     <div class="fields">${fields}</div>
     ${selection}
     <button type="button" id="show-method" aria-controls="measurements" aria-expanded="false">How contrast is measured</button>
     <p class="fine grid-export-note">Export all nine regions as a CSV file from Process record.</p>
   </aside></div>
   <div class="method" id="measurements" hidden>
     <div class="calculation">
        <p><strong>Compare positions.</strong> The highlighted square marks the same relative position in each image, even when their sizes differ.</p>
        <p><strong>Read the percentage.</strong> Each share divides the selected area’s contrast by the total for that image. A dash means no contrast was detected.</p>
        <p><strong>Compare scales.</strong> Differences between lighter and stronger blurs reveal fine marks, groups of forms or broad shapes.</p>
     </div>
   </div>
 </section>`;
}
export function csvData(s){
 const rows=[['Image','Decision','Artist classification','Scale','Area','Share (%)','Width (px)','Height (px)','Method']];
 figures(s).forEach(({map,label},k)=>map.rows.forEach((scores,r)=>places.forEach((p,i)=>{
  const d=s.drafts[k-1-studies(s).length];
  rows.push([label,d?decision(d.choice):'',d?direction(d.reading):'',bands[r],p,strongest(scores)<0?'N/A':scores[i].toFixed(4),map.width,map.height,method]);
 })));
 return rows.map(row=>row.map(v=>'"'+String(v).replace(/^[\s=+\-@]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
}
function thumbnail(src,title,alt=title){
 return '<figure><button class="printArt" data-zoom title="Enlarge image"><img src="'+src+'" alt="'+esc(alt)+'"></button><figcaption>'+esc(title)+'</figcaption></figure>';
}
export function fieldsFor(d){
 const p=d.params;
 if(d.mode==='color')return [['Method',d.localEdit?.kind==='tone'?'CIELAB adjustment':d.localEdit?.kind==='restore'?'Restored region':'Regional color edit']];
 const setting=(key,zero='0')=>{
    const request=p[key],actual=d.record?.[key],label=v=>v===0?zero:v;
    if(!Number.isFinite(actual))return label(request);
    return Number.isFinite(request)&&Math.abs(actual-request)>1e-7
      ?label(actual)+' (requested '+label(request)+')':label(actual);
 };
 const control=d.record?.controlNetActive===false?(p.structure>0?'Off (requested '+p.structure+')':'Off'):setting('structure','Off');
 return d.record||['guided','studio'].includes(d.mode)?[
   ['Seed',setting('seed')],['IP-Adapter',setting('reference','Off')],['ControlNet',control],
   ...(d.record?.edgeSource&&d.record.edgeSource!=='none'?[['Edge source',d.record.edgeSource==='reference'?'Rendering reference':'Drawing']]:[]),
   ['LoRA',setting('lora','Off')??'Off'],['Checkpoint updates',setting('adapterStep')||120],
   ...(d.record?.steps?[['Sampling steps',d.record.steps]]:[]),...(d.record?.cfg?[['CFG',d.record.cfg]]:[])
 ]:[['Reference',p.reference],['Line guidance',p.structure],['Variation',p.variation],['Emphasis',({balance:'As drawn',space:'Open space',line:'Stronger line',lighter:'Lighter values',darker:'Darker values',mono:'Grayscale'})[p.focus]||p.focus]];
}
export function metadata(d){
 return '<div class="record">'+fieldsFor(d).map(([k,v])=>'<span><b>'+k+'</b> '+esc(v)+'</span>').join('')+'</div>';
}
import {revisionMarkup} from './study-review.mjs?v=intent2';
const studyNotes=s=>studies(s).filter(x=>x.description).map(x=>{
 const trace=s.studyRevisions?.[x.id];
 return trace?'<div class="note"><b>'+esc(studyName(x.id))+'</b>'+revisionMarkup(trace,esc)+'</div>':note(studyName(x.id),x.description);
}).join('');
const note=(label,v)=>v?'<div class="note"><b>'+label+'</b><p>'+esc(v)+'</p></div>':'';
function outline(plan,w,h) {
 if(!plan.styles)return monochrome(plan.paths,w,h);
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'">'+renderPaths(plan,w,h)+'</svg>';
}
function guideSignature(plan){
 const attributes=(plan.styles||[]).map(v=>[v.closed,v.fill,v.stroke,v.width,v.smooth]);
 return JSON.stringify([plan.paths,attributes,plan.ground]);
}
// A draft may continue the same series as several earlier alternatives.
// Identify the drawing that was actually revised, independently of the
// series parent. Do not attribute a new image to that comparison.
function matchingGuide(s,d,i){
 const before=d.plan.guideRevision?.before;
 if(!before)return '';
 const shape=guideSignature(before);
 const same=s.drafts.slice(0,i).filter(q=>q.plan&&guideSignature(q.plan)===shape);
 if(!same.length)return '';
 const names=new Intl.ListFormat('en').format(same.map(q=>nameFor(s,q.id)));
 const line='The drawing before this revision matches '+names+'.';
 if(same.length!==1)return line;
 const prev=same[0];
 const locked=origin(s,d)===origin(s,prev)&&prev.plan.prompt===d.plan.prompt&&
   ['seed','structure','reference','variation','focus','lora','feedback','edgeSource','adapterStep'].every(k=>d.params[k]===prev.params[k]);
 return line+(locked?' The prompt, reference, seed and guidance settings are unchanged.':'');
}
function sheet(s,d,i){
 const ref=origin(s,d),parent=s.drafts.find(x=>x.id===d.parent),base=d.basePlan;
 const refPic=figures(s).find(q=>q.id===ref)?.src||s.st.flat;
 const date=Date.parse(d.created);
 const proposed=base?`<figure><div class="printArt">${outline(base,s.st.width,s.st.height)}</div><figcaption>Proposed guide</figcaption></figure>`:'';
 // A regional color edit or a comparison can reuse a previously
 // approved guide. Record that link, without attributing a new approval.
 const reused=parent&&d.plan.guideRevision?.approved&&
   d.plan.guideRevision.approved===parent.plan?.guideRevision?.approved&&d.guide===parent.guide;
 const revision=reused?null:d.plan.guideRevision;
 const guideLabel=reused?'Drawing reused from '+nameFor(s,parent.id):base?guideSignature(base)===guideSignature(d.plan)?'Unchanged guide':'Edited guide':'Guide used';
 const controls=parent?fieldsFor(d).flatMap(([label,v])=>{const last=fieldsFor(parent).find(([k])=>k===label);return last&&v!==last[1]?[label+' changed from '+last[1]+' to '+v]:[]}).join('. '):'';
 const outcome=d.choice==='Revise'?'Revision requested':d.choice?decision(d.choice)+' by the artist':'Pending review';
 return `<article class="entry">
   <div class="platesRecord">${thumbnail(d.guide,'Line drawing',guideLabel)}${thumbnail(d.image,idFor(i))}</div>
   <div class="finding">
    <div class="assessment">
     <h2>${outcome}</h2>
     <p class="hint">Proposal for ${direction(base?.direction||d.plan.direction).toLowerCase()} exploration</p>
     ${d.reason?`<p class="reason">${esc(d.reason)}</p>`:''}
     ${d.reading!=='?'&&d.reading!==(base?.direction||d.plan.direction)?note('Artist’s classification',direction(d.reading)):''}
     ${note('Independent Gemini comparison',d.visualReading)}${note('Elements to retain',d.retain)}${note('Revision instructions',d.next)}
     ${d.feedbackSource&&d.feedbackSource!==d.parent?note('Revision inputs',nameFor(s,d.feedbackSource)+' informed the revision. The selection and exterior pixels came from '+nameFor(s,d.parent)+'.'):''}
     ${d.revisionContext?note('Revision requested on '+nameFor(s,d.revisionContext.sourceId),d.revisionContext.instruction):''}
     ${evidence(s,d)}${researchNotes(d)}${recordDetails(d)}
    </div>
     <details class="technical">
       <summary>${d.mode==='color'?'Source draft and editing method':'Rendering settings'}</summary>
       <h3>${esc(d.plan.title)}</h3>
       <p class="hint">${idFor(i)}${parent?' ('+(revision?'series continued from ':'revision of ')+nameFor(s,parent.id)+')':''} ${Number.isFinite(date)?new Date(date).toISOString().slice(0,16).replace('T',' ')+' UTC':''}</p>
       <div class="platesRecord">${thumbnail(refPic,ref==='flat'?'Flat color reference':nameFor(s,ref)+(d.mode==='color'?' before revision':' reference'))}${proposed}</div>
       ${note('Initial classification',d.history?.filter(x=>x.field==='reading').length>1?direction(d.history.find(x=>x.field==='reading').value):'')}
       ${(d.advice||[]).map(a=>note('Gemini color suggestion',a.change+' '+a.risk)).join('')}
       ${d.adviceUsed?note('Suggestion before regional editing',d.adviceUsed.change):''}
       ${note('Reason recorded on the source draft',d.revisionContext?.reason)}${note('Elements to retain from the source draft',d.revisionContext?.preserve)}
       ${note('Instruction linked to this draft',d.rule&&ruleText(d.rule))}
       ${note('Earlier instruction used in this proposal',d.plan.rule&&ruleText(d.plan.rule))}
       ${note('Draft fingerprint (SHA-256)',d.sha)}
       ${note('Line drawing',guideLabel)}${note('Drawing before revision',revision&&matchingGuide(s,d,i))}${note('Drawing instruction',revision?.note)}${note('Approved drawing changes',revision?.changes?.join(' '))}${note('Detailed guide',d.plan.detailSource)}${note('Guide at approval',checkHistory(d.plan.adaptation))}${note('Instruction to the drawing model',d.plan.adaptation?.request)}${note('Instruction for detailed guide',d.plan.detailPrompt)}${note('Target condition',d.params.targetMode==='text'?'Text only':d.params.targetMode==='anchored'?'Text and swatches':'')}${d.reading==='?'||d.reading===(base?.direction||d.plan.direction)?note('Artist’s classification',direction(d.reading)):''}
       ${note('Priorities at proposal stage',d.intent)}${note('Proposal source',d.proposalSource)}${note('Proposal',base?.note||d.plan.note)}
       ${base&&base.prompt!==d.plan.prompt?note('Initial prompt',base.prompt):''}
       ${note(['color','browser','hybrid'].includes(d.mode)?'Composition brief (documentation only)':'Prompt used for rendering',d.plan.prompt)}
       ${note(['browser','hybrid'].includes(d.mode)?'Revision instructions recorded':'Revision instructions submitted',d.params.feedback)}${note(d.mode==='color'?'Local operation':'Renderer',d.model)}
       ${metadata(d)}${note('Changes to shared settings',d.mode==='color'?'':controls)}
       <button data-version="${i}">Review ${idFor(i)}</button>
     </details>
   </div>
 </article>`;
}
function proposalIndex(s){
 if(!s.ps?.plans?.length)return '';
 const ink=['#2e3d38','#624044','#4c4036','#3d3741'];
 const cards=s.ps.plans.map((_,k)=>{
  const plan=proposalAt(s.ps,k);
  const used=s.drafts.flatMap((d,i)=>d.basePlan?.title===plan.title&&JSON.stringify(d.basePlan.paths)===JSON.stringify(plan.paths)?[idFor(i)]:[]);
  const mark=used.length?'<b>'+used.join(', ')+'</b>':'';
  const ratio=s.st.width/s.st.height;
  const guide=plan.styles?outline(plan,s.st.width,s.st.height):'<svg role="img" aria-label="Guide for '+esc(plan.title)+'" viewBox="0 0 '+ratio*90+' 90" fill="none" stroke-linecap="round" stroke-linejoin="round">'+plan.paths.map((path,i)=>'<path d="'+lineD(path,ratio*90,90)+'" stroke="'+ink[i%4]+'"/>').join('')+'</svg>';
  return '<figure class="'+(used.length?'applied':'')+'"><div>'+guide+'</div><figcaption><small>'+direction(plan.direction)+'</small>'+esc(plan.title)+mark+'</figcaption></figure>';
 }).join('');
 return '<div class="proposalIndex"><p class="hint">'+esc(s.ps.mode==='saved'?'Adapted from an earlier Gemini session.':'Prepared using '+s.ps.model+'.')+'</p>'+note('Reading',s.ps.reading)+note('Priorities',s.ps.intent)+'<div>'+cards+'</div></div>';
}
export function processRecord(s,describe,form,confirmation=''){
 const canExport=!s.st.pending&&!!s.st.flat;
 const count=s.drafts.length;
 const accepted=s.drafts.map(d=>d.choice).lastIndexOf('Keep');
 const idx=accepted>=0?accepted:count-1;
 const hero=s.drafts[idx];
 const heading=hero?(accepted>=0?'Accepted draft':'Latest draft')+' '+String(idx+1).padStart(2,'0'):canExport?studyName(active(s)):'Original painting';
 const studyList=canExport?studies(s):[];
 const stage=(n,title)=>'<span class="log-number">Step '+String(n).padStart(2,'0')+'</span><h2>'+esc(title)+'</h2>';
 const colorSteps=studyList.map((x,k)=>{
  const trace=s.studyRevisions?.[x.id];
  return `<article class="log-entry log-study">
    <div class="log-pictures">${stage(k+1,studyName(x.id))}
     <div class="log-pair">${thumbnail(k?(studyList.find(q=>q.id===x.prior)||studyList[k-1]).flat:s.st.source,k?studyName(x.prior||studyList[k-1].id):'Original painting')}${thumbnail(x.flat,studyName(x.id))}</div>
    </div>
    <div class="log-results">
      <h3>${k?'Color study revision':'From the painting to flat color'}</h3>
      ${note('Method',/^gemini-/i.test(x.model)?'Gemini':x.model)}
      ${trace?revisionMarkup(trace,esc):note('Study instructions and adjustments',x.description)}
    </div></article>`;
 }).join('');
 const entries=s.drafts.map((d,i)=>{
  const local=d.mode==='color',id=idFor(i),ref=origin(s,d);
  const art=local?thumbnail(s.drafts.find(x=>x.id===d.parent)?.image||s.st.flat,nameFor(s,d.parent||ref)):thumbnail(d.guide,'Composition guide');
  const earlier=d.revisionContext||{};
  const trace=local&&d.localEdit?{...d,action:'',stats:null}:d;
  const label=d.choice?decision(d.choice):'Pending review';
  const decisionText=[label,d.reading!=='?'?direction(d.reading)+' exploration':'Unclassified'].join(', ');
  const edit=d.plan?.guideRevision;
  const link=d.history?.length?d.history.map(e=>e.field==='reading'?direction(e.value):decision(e.value)).join(', '):'';
  return `<article class="log-entry" id="log-draft-${i}" tabindex="-1">
    <div class="log-pictures">${stage(studyList.length+i+1,id)}
     <div class="log-pair">${art}${thumbnail(d.image,id)}</div>

    </div>
    <div class="log-results">

     <h3>Your decision</h3><p class="log-choice">${esc(decisionText)}</p>
     ${d.reviewDraft?'<p class="log-pending fine">Review has unsaved changes. Only confirmed decisions are shown here.</p>':''}
     ${note('Reason for your decision',d.reason)}${note('Elements to preserve',d.retain)}${note('Requested change',d.next)}
     ${link&&d.history.length>2?note('Decision history',link):''}
     ${note('Instruction from the starting draft',earlier.instruction)}${note('Reason recorded on the starting draft',earlier.reason)}
     ${note('Elements to preserve from the starting draft',earlier.preserve)}
     ${note('Independent Gemini comparison',d.visualReading)}
     ${d.adviceUsed?note('Gemini color suggestion',d.adviceUsed.change):''}
     ${(d.advice||[]).map(a=>note('Color suggestion',a.change+' '+a.risk)).join('')}
     ${!local?note('Composition change',d.plan.change||d.plan.note):''}
     ${!local?note('Composition instructions',d.intent):''}
     ${!local?note('Sketch instructions',edit?.note):''}${!local?note('Changes to the sketch',edit?.changes?.join(' ')):''}
     ${note('Instruction used for this proposal',d.plan.rule&&ruleText(d.plan.rule))}
     <h3>${local?'How this draft was edited':'Rendering settings'}</h3>
     ${describe(d,ref,id,i)}
     ${evidence(s,d)}${researchNotes({...trace,measurements:[]})}
     ${d.measurements?.length?'<h3>Measurements</h3>'+d.measurements.map(text=>'<p>'+esc(text)+'</p>').join(''):''}
     ${recordDetails(d,true)}
     ${i===s.current?form(d,i):''}
     <div class="${i===s.current?'log-print-copy':'saved-instruction-text'}">${note('Instruction saved for later',d.rule&&ruleText(d.rule))}</div>
    </div>
   </article>`;
 }).join('');
 return `<section class="archive process-record">
  <div class="artTitle"><div><p class="fine">Process record</p><h1 class="painting">${esc(s.name)}</h1>
   <p class="log-total">${count} ${count===1?'draft':'drafts'}</p></div><div class="log-actions">${canExport?button('exports','Export','primary'):''}</div></div>
  ${confirmation?'<p class="log-confirmation" tabindex="-1" role="status">'+esc(confirmation)+'</p>':''}
  <div class="log-hero">${thumbnail(hero?.image||(canExport?s.st.flat:s.st.source),heading,s.name+' — '+heading)}
   ${hero?.reason?'<p class="log-reason">'+esc(hero.reason)+'</p>':''}</div>
  ${colorSteps}
  ${!s.drafts.length&&s.plan?'<section class="log-sketch"><h2>Selected sketch</h2><div class="log-pair"><div>'+outline(s.plan,s.st.width,s.st.height)+'</div><div>'+note('Composition',s.plan.title)+note('Proposed direction',direction(s.plan.direction))+note('Instructions',s.plan.prompt)+'</div></div></section>':''}
  ${entries}
  ${readingArchive(s)}
  ${s.entries?.length?'<section id="log-session" tabindex="-1"><h2>Session notes</h2>'+journal(s)+'</section>':''}

 </section>`;
}
export function archive(s){
 const completed=s.drafts.filter(d=>d.choice).length, count=s.drafts.length;
 const total=completed===count?(count===1?'One draft':count===2?'Two drafts':count+' drafts'):completed+' of '+count+' '+(count===1?'draft':'drafts');
 return `<section class="archive">
   <div class="artTitle"><h1>Process record</h1></div>
   ${trail(s)}${reviewSummary(s)}${readingArchive(s)}
   <div class="register">
     <div class="foundations">
       <h2 class="painting">${esc(s.name)}</h2>
       <p>${total} reviewed</p>
       <div class="platesRecord">${thumbnail(s.st.source,'Original painting',s.name)}${studies(s).map(x=>thumbnail(x.flat,studyName(x.id),x.model)).join('')}</div>
       ${studyNotes(s)}
     </div>
     <div class="entries">${s.drafts.map((d,i)=>sheet(s,d,i)).join('')}</div>
     <div class="branch" aria-hidden="true">
       <svg fill="none" viewBox="0 0 212 239"><path d="M44 0V85Q59 85 70 92 M148 157Q167 159 185 170C174 183 151 193 129 196Q142 202 145 205H212"/></svg>
       <img src="../assets/botanicals/branch-painted.webp" alt="">
     </div>
   </div>
   ${s.entries?.length||studies(s).some(x=>x.description)?`<details class="studyLog"><summary>Color studies and session observations</summary>${studyNotes(s)}${journal(s)}</details>`:''}
 </section>`;
}
