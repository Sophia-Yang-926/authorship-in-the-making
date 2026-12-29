import {panel} from './process.mjs?v=intent2';
import {renderPaths} from './path-editor.mjs?v=research3';
import {drawingSize} from './guide-review.mjs?v=research9-wb23';
import {checkedRecord,counts,flagText,guideSummary,colorSummary} from './guide-notes.mjs?v=review1';
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function picture(g,st,caption){
 const [w,h]=drawingSize(g,st);
 return '<svg role="img" aria-label="'+esc(caption)+'" viewBox="0 0 '+w+' '+h+'">'+renderPaths(g,w,h)+'</svg><figcaption>'+esc(caption)+'</figcaption>';
}
// The reference and suggested guide stay visible together. A comparison
// control only changes the preview. Accept is the sole project write.
export function openGuidePreview({st,name,note,ref,raw,result,check,request,disabled,compose,accept,finish}){
 const canSwitch=check.changed;
 const originalCaption='Initial Gemini sketch';
 const finalCaption=canSwitch?'Workbench revision':'Gemini sketch';
 const referenceMarkup='<img alt="'+esc(ref.label)+'" src="'+esc(ref.src)+'"><figcaption>'+esc(ref.label)+'</figcaption>';
 const text='<div class="guide-scroll" role="region" aria-label="Guide comparison" tabindex="0">'+
   '<div class="guide-preview-head"><div><b>Composition guide</b><button class="method-info" type="button" id="preparation-info" aria-label="How the guide was prepared" title="How the guide was prepared" aria-controls="preparation-help" aria-expanded="false">i</button></div>'+
   (canSwitch?'<button type="button" data-compare aria-pressed="false">Compare both sketches</button>':'')+'</div>'+
   '<section class="guide-inspection" id="preparation-help" hidden><h3>How the guide was prepared</h3>'+
   '<p>Gemini used your reference and the selected proposal to suggest '+esc(counts(check.before))+'.</p>'+
   '<p>The workbench checked the placement of forms, gaps and marks against the reference. '+esc(guideSummary(check))+'</p>'+
   '<p data-counts></p><p class="submitted-prompt"><strong>Instructions sent to Gemini</strong><em>'+esc(request.message)+'</em></p></section>'+
   '<div class="layout-pair"><figure data-left></figure><figure data-preview></figure></div>'+
   (canSwitch?'<div class="guide-versions" role="group" aria-label="Select the sketch to use"><button type="button" data-version-pick="initial">Initial Gemini sketch</button><button type="button" data-version-pick="revision">Workbench revision</button></div>':'')+
   '<section class="guide-comparison"><div aria-live="polite"><p data-summary></p><p class="fine" data-caution></p></div></section>'+
   (note?'<p class="layout-note"><b>Additional instructions</b> '+esc(note)+'</p>':'')+'</div>';
 let original=false,selected=false,compare=false;
 const label=compose?'Replace the current guide':'Use this guide in Compose';
 const el=panel(name,text,label,()=>{
  const candidate=original?raw:result;
  const receipt=checkedRecord({...check,...(original?{proposalOnly:true,after:check.before,fromModel:check.before.paths,fromStudy:0,anchors:0,changed:false,outstanding:check.flags}:{}),
   request:request.message,accepted:new Date().toISOString()});
  if(!receipt)throw Error('The guide record could not be verified. Your previous guide is unchanged.');
  accept(candidate,receipt);selected=true;
 });
 el.classList.add('layout-review','reviewed-guide');
 const btn=el.querySelector('[data-compare]');
 const info=el.querySelector('#preparation-info'),explanation=el.querySelector('#preparation-help');
 info.onclick=()=>{explanation.hidden=!explanation.hidden;info.setAttribute('aria-expanded',String(!explanation.hidden))};
 const choices=Array.from(el.querySelectorAll('[data-version-pick]'));
 const left=el.querySelector('[data-left]'),right=el.querySelector('[data-preview]');
 const render=()=>{
  const state=original?raw:result,details=original?check.before:check.after;
  left.innerHTML=compare?picture(raw,st,originalCaption):referenceMarkup;
  right.innerHTML=compare?picture(result,st,finalCaption):picture(state,st,original?originalCaption:finalCaption);
  left.classList.toggle('chosen',compare&&original);
  right.classList.toggle('chosen',compare&&!original);
  for(const choice of choices)choice.setAttribute('aria-pressed',String((choice.dataset.versionPick==='initial')===original));
  const status=el.querySelector('[data-summary]');
  const help=!original&&check.connection==='aligned'?'The workbench moved one stroke across the gap. Check whether it connects the intended groups. You can move either end in Compose.':
    !original&&check.colorMap?colorSummary(check):
    check.policy==='selective'?'Check the specific marks you want to change. You can edit them in Compose.':
    state.ground?'The edges guide placement. The reference and prompt guide color. You can still edit the guide in Compose.':'You can move or reshape these forms in Compose.';
  const difference=canSwitch?(original?'This is Gemini’s first sketch for this request. The revision uses the same proposal. ':guideSummary(check)+' '):'';
  status.textContent=difference+(disabled||(!original&&check.connection==='aligned'?'Check that the stroke connects the groups you intended.':!original&&check.colorMap&&canSwitch?'Check the placement of the suggested colors.':help));
  const how=el.querySelector('.guide-inspection');
  let detail=how.querySelector('[data-counts]');
  if(!detail){detail=document.createElement('p');detail.setAttribute('data-counts','');how.appendChild(detail)}
  detail.textContent='The selected guide contains '+counts(details)+'.';
  const warning=el.querySelector('[data-caution]');
  warning.textContent=disabled?'':flagText(original?check.flags:check.outstanding);
  warning.hidden=!warning.textContent;
  if(btn){
    btn.textContent=compare?'Show reference':'Compare both sketches';
    btn.setAttribute('aria-pressed',String(compare));
  }
  el.querySelector('[data-confirm]').textContent=canSwitch?(original?'Use initial sketch':'Use workbench revision'):label;
 };
 if(btn)btn.addEventListener('click',()=>{compare=!compare;render()});
 for(const choice of choices)choice.onclick=()=>{original=choice.dataset.versionPick==='initial';render()};
 el.querySelector('[data-dismiss]').textContent=compose?'Keep current sketch':'Return to proposals';
 el.addEventListener('close',()=>finish(selected,original),{once:true});
 render();return el;
}

