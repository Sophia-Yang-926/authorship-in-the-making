// A review does not mutate the study. Passing a finished instruction back
// to the caller is the only operation in this dialog that can start an edit.
export function reviewStudy(panel,review,summary,submit){
 const {reading,plan,note}=review,needsChoice=!!plan.question;
 const el=panel('Review the proposed edit',
  '<div class="revision-reading">'+
  '<section><h3>Your request</h3><p data-user></p></section>'+
  '<section><h3>Gemini’s interpretation</h3><p data-reading></p></section>'+
  '</div><p class="revision-reason" data-why></p>'+
  (needsChoice?'<div class="revision-question"><h3>One decision before generating</h3><p data-question></p>'+
   (plan.choice?'<button type="button" data-values>Separate shapes by lightness</button>':'')+'</div>':'')+
  '<div class="instruction-heading"><label for="study-instruction">Instruction for Gemini</label><span id="study-count"></span></div>'+
  '<textarea rows="4" maxlength="360" id="study-instruction" spellcheck="true" aria-describedby="study-count study-consent"></textarea>'+
  '<p id="study-replace-help">Choosing a version below replaces the entire instruction, including your edits. This does not generate an image.</p>'+
  '<div class="review-choices"><button type="button" data-own aria-describedby="study-replace-help">Use my original request</button>'+
  '<button type="button" data-restore aria-describedby="study-replace-help">Use the suggested instruction</button></div>'+
  '<p class="hint" id="study-consent"></p>',
  'Generate revised study',async dialog=>{
    const prompt=field.value.trim();
    if(!prompt||prompt.length>360||blocked())return false;
    dialog.close();
    const route=prompt===note?'original':plan.choice&&prompt===plan.choice?'lightness':plan.text===prompt?'suggestion':'edited';
    await submit(prompt,route);
    return false;
  });
 el.classList.add('study-review');
 const find=selector=>el.querySelector(selector);
 const field=find('#study-instruction'),ok=find('[data-confirm]'),own=find('[data-own]'),restore=find('[data-restore]');
 find('[data-user]').textContent=note;
 find('[data-reading]').textContent=[reading.change,reading.protect].filter(Boolean).join(' ');
 find('[data-why]').textContent=plan.why;find('[data-why]').hidden=!plan.why;
 if(needsChoice)find('[data-question]').textContent=plan.question;
 find('#study-consent').textContent=summary;
 const clean=t=>t.trim().replace(/[.,;:!?\s]+/g,' ').trim().toLowerCase();
 const blocked=()=>needsChoice&&clean(field.value)===clean(note);
 function sync(){
  review.draft=field.value;
  find('#study-count').textContent=field.value.length+' of 360';
  own.disabled=note===field.value;
  restore.disabled=plan.text===field.value;
  ok.disabled=!field.value.trim()||field.value.length>360||blocked();
 }
 function fill(value){field.value=value;sync()}
 own.onclick=()=>fill(note);
 restore.hidden=plan.text===note;restore.onclick=()=>fill(plan.text);
 if(needsChoice){
  if(plan.choice)find('[data-values]').onclick=()=>fill(plan.choice);
 }
 field.oninput=sync;
 fill(review.draft??plan.text);
 // Do not focus an editable field on open: a touch keyboard would cover
 // the comparison and the artist would miss the basis for the suggestion.
 const h=el.querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});
 el.scrollTop=0;
 return el;
}

export function revisionRecord(review,prompt,route,model){
 const {note,reading,plan,evidence,brief,prior}=review;
 const out={prior,original:note,submitted:prompt,route,created:new Date().toISOString()};
 if(reading){
  Object.assign(out,{reviewModel:model,analysisRequest:brief,change:reading.change,protected:reading.protect,
    basis:plan.why,method:plan.rule,check:reading.check,proposed:plan.text,question:plan.question,alternative:plan.choice,
    evidence});
 }
 return out;
}
// Project files can be shared. Reconstruct only bounded strings and counts,
// and bind records to an existing version and its own recorded parent.
export function importedRevisions(input,versions){
 const out={};
 for(const v of versions){
  const r=input?.[v.id];
  if(!r||!v.prior||r.prior!==v.prior||!versions.some(p=>p.id===v.prior))continue;
  const entry={prior:r.prior};
  for(const [key,limit] of Object.entries({original:360,submitted:360,route:30,created:32,reviewModel:90,analysisRequest:240,
    change:320,protected:320,basis:400,method:32,check:320,proposed:360,question:320,alternative:360,comparison:240})){
   if(typeof r[key]==='string'&&r[key].length<=limit)entry[key]=r[key];
  }
  if(!entry.original||!entry.submitted)continue;
  const e=r.evidence;
  if(e&&['color','value','line','uncertain'].includes(e.support)){
   entry.evidence={support:e.support};
   for(const key of ['marks','separated','similar','color','value'])
    if(Number.isInteger(e[key])&&e[key]>=0&&e[key]<=320000)entry.evidence[key]=e[key];
  }
  out[v.id]=entry;
 }
 return out;
}
export function revisionMarkup(r,escape){
 const entries=[
  ['Your request',r.original],
  r.change&&['Gemini’s interpretation',[r.change,r.protected].filter(Boolean).join(' ')],
  r.basis&&['Basis for the suggestion',r.basis],
  r.question&&['Decision to clarify',r.question],
  r.proposed&&r.proposed!==r.submitted&&r.proposed!==r.original&&['Suggested instruction',r.proposed],
  ['Instruction sent to Gemini',r.submitted===r.original?'Your wording was sent unchanged.':r.submitted],
  r.comparison&&['Workbench comparison',r.comparison]
 ];
 return '<dl class="study-trace">'+entries.filter(Boolean).map(([label,content])=>
  '<div><dt>'+label+'</dt><dd>'+escape(content)+'</dd></div>').join('')+'</dl>';
}
