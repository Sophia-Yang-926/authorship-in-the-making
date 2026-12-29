import {proposalLayoutPrompt} from './guide-analysis.mjs?v=adaptive10';
import {adaptiveProposals,requestDrawing,reviewDrawing,checkDrawing} from './adaptive-guide.mjs?v=adaptive10';
import {openGuidePreview} from './guide-dialog.mjs?v=stages15';
import {conflictWithGoal} from './guide-priorities.mjs?v=adaptive10';
import {strokeGoal} from './stroke-check.mjs?v=adaptive10';
import {checkedRecord,flagText,checkHistory} from './guide-notes.mjs?v=review1';
import {studyEvidence,checkFills,fillCheckLabel} from './study-evidence.mjs?v=intent2';
import {interpretationBrief,proposeStudyInstruction} from './study-intent.mjs?v=scope2';
import {reviewStudy,revisionRecord,importedRevisions} from './study-review.mjs?v=dialogs5';
import {layoutInstruction,instructionLabel} from './sketch-instructions.mjs?v=study2';
import {setupGallery} from './sample-gallery.mjs?v=gallery2';
import {indexGuide} from './guide-operations.mjs?v=research9-wb23';
import {inspectPairCount} from './guide-relations.mjs?v=research8-wb23';
import {requestedDrawing} from './prompt-drawing.mjs';
import {showDrawingReview,canCompare,colorPreview,readGuideProof,drawingSize,unchanged,editedInputs} from './guide-review.mjs?v=research9-wb23';
import {proposalAt,archiveGuide} from './lotus-replay.mjs';
import {openFeedback,locationCheck,centerReview,tonalRequest,interpretFeedback,reviewImageLabels} from './feedback.mjs?v=review2';
import {adviceMask,validateAdvice} from './accent-advice.mjs';
import {fingerprint,readRule,ruleText,chooseRule,recordChange} from './decisions.mjs?v=prompt19';
import {openPathEditor,renderPaths,cleanStyles,edgeF1} from './path-editor.mjs?v=research3';
import {openRegion,composite,pixelChange,checkRegionRecord,verifyTargetBoundary} from './region.mjs?v=focus18';
import {scopeFor,scopeAfter,scopeBefore,activePathIds,protectionIds,describedStrokes,colorInNote,needsSpecificBoundary,requestedAdjustments,requestedBoundary} from './regional-plan.mjs?v=research13-wb23';
import {recordDetails,summary as maskSummary} from './regional-record.mjs?v=adaptive11';
import {prepareTargets} from './color-targets.mjs';
import {openColorLab,measureTargets} from './color-lab.mjs?v=palette20';
import {studyName,active,studies,stashRound,historyPicker,versionPicker,inputPanel,panel,researchNotes,logIssue,journal,materialFields} from './process.mjs?v=record19';
import {places,bands,method,strongest,percent} from './contrast.mjs?v=23';
import {processRecord,compareView,csvData,fieldsFor,origin,nameFor,figures,direction,decision} from './records.mjs?v=record20';
import {availability} from './cloud.mjs?v=real1';
import {openFirstReading,validateReadings} from './first-reading.mjs';
import {compareSettings,comparisonAvailable,comparisonNotice} from './controlled-render.mjs?v=adaptive11';
import {study,reviseStudy,readStudyIntent,readBeforeFeedback,interpretRevision,propose,accentAdvice,detailGuide,render,checkKey,bitmap,read,analyze,imageModel,textModel} from './api.mjs?v=intent2';
import {checkPlans,clamp} from './features.mjs?v=21';
import {lineD} from './geometry.mjs';
const $=id=>document.getElementById(id),all=selector=>[...document.querySelectorAll(selector)];
const esc=s=>String(s??'').replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[t]));
const $html=(id,str)=>{$(id).innerHTML=str};
let key='',mode='studio',busy=false,s=null,undo=[],pen=false,compare='source',ghost=true;
let access={};
const onGPU=()=>mode==='studio'||mode==='guided';
const cloudStudy=()=>mode==='studio'||mode==='gemini';
const needsConnection=group=>!!(onGPU()&&(access.disconnected||
  (group==='render'?!access.cloud:group==='study'?!access.study:!access.gemini)));
const methods={studio:'Gemini & ComfyUI',guided:'ComfyUI with browser studies',browser:'Browser only',hybrid:'Gemini proposals',gemini:'Gemini image generation'};
// A sample supplies the original image only. Process the same file bytes as an upload.
const examples=[
 {title:'Withered Lotus',src:'lotus.jpg',width:640,height:1200},
 {title:'Cliff Face',src:'samples/stone-o.jpg',width:1500,height:1409},
 {title:'Red and Orange Lilies',src:'samples/flower-o.jpg',width:814,height:1500},
 {title:'Swan Lake',src:'../assets/authorship/process/swan-paper.jpg',width:1200,height:1191},
 {title:'Mondrian’s Garden',src:'../assets/cases/p3-wall-original.webp',width:1600,height:1515}
];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const select=(a,b)=>a===b?' selected':'';
const btn=(id,name,cls='')=>'<button type="button" data-do="'+id+'" class="'+cls+'">'+name+'</button>';
const call=(id,name)=>btn(id,name,'primary');
const sub=(id,name)=>btn(id,name,'text');
const idFor=i=>'Draft '+String(i+1).padStart(2,'0');
const defaultSettings=()=>({seed:17422,lora:0,structure:.62,reference:.68,variation:.55,focus:'balance',feedback:'',usePrevious:false});
const selected=()=>s.drafts[s.current];
const safeImage=x=>typeof x==='string'&&/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(x);
const blank=(title,st)=>({name:title,st,stage:0,intent:'',ps:null,idx:0,plan:null,settings:defaultSettings(),drafts:[],current:-1,parent:null});
function toast(text=''){$('alert').textContent=text;$('alert').hidden=!text}
function hasSampleWork(work){
 if(work.st.pending)return false;
 return !!(work.intent||work.ps||work.plan||work.drafts.length||work.otherStudies?.length||
   work.rounds?.length||work.entries?.length||work.readings?.length||work.swatches?.length||
   work.st.model!=='Flat color with contours');
}
function replaceStudy(flat=false,which='project'){
 const prior=!flat&&desk!==which?paused[which]:null;
 if(!flat&&desk!==which&&!prior)return true;
 const current=prior?.s||s;
 if(!current||current.st?.pending)return true;
 if(!flat&&which==='example'&&!hasSampleWork(current))return true;
 if(flat&&!current.drafts.length&&!current.plan&&!current.ps&&!current.intent&&!current.otherStudies?.length&&!current.entries?.length&&current.st.model!==imageModel)return true;
 const dialog=$('replace');
 $('replaceTitle').textContent=flat?'Replace the flat study':'Replace the current project';
 dialog.querySelector('p').textContent=(flat?'A new flat study replaces the current guides, drafts and decisions.':'This will replace “'+current.name+'” in this tab.')+' Save a project file first to keep an editable copy.';
 $('restart').textContent=flat?'Continue':'Replace project';
 $('backup').onclick=prior?()=>exportProject(prior.s,prior.ready):saveSession;
 // Resolve on the explicit choice. A queued close event may belong to a previous painting.
 return new Promise(resolve=>{
  const cancel=dialog.querySelector('[data-dismiss]');
  const finish=accepted=>{
   cancel.onclick=dialog.oncancel=$('restart').onclick=$('backup').onclick=null;
   dialog.close();
   resolve(accepted);
  };
  $('restart').onclick=()=>finish(true);
  cancel.onclick=()=>finish(false);
  dialog.oncancel=()=>finish(false);
  dialog.showModal();
 });
}
// Guidance is local to this tab. The service remains authoritative and the
// settings dialog refreshes its figures. No automatic retry or extra render.
function noteProposalUse(){
 if(mode==='studio'&&Number.isInteger(access.remaining?.plans)){
   access.remaining.plans=Math.max(0,access.remaining.plans-1);
 }
}
function serviceMessage(group){
 const name={study:'Gemini color studies',plans:'Gemini proposals',render:'ComfyUI renders'}[group];
 if(access.disconnected)return 'Could not verify the cloud connection. Your processing method has not changed.';
 if(access.remaining?.[group]===0){
   const type=access.development?'development':'shared trial';
   if(group==='render')return (access.development?'All test renders have been used.':'No more renders are available for this trial right now.')+' You can still edit your sketch and save this project to render later.';
   return 'No '+type+' requests left for '+name+'. Your project is unchanged.';
 }
 return name+' are unavailable. Your processing method has not changed.';
}
function connectionNotice(){
 const before=$('trial-status');
 before?.remove();
 if(isEntry||layer||!onGPU()||!s)return;
 const group=!s.st||s.st.pending?'study':s.stage===2?'render':'plans';
 const exhausted=!access.disconnected&&access.remaining?.[group]===0;
 const show=access.disconnected||mode==='studio'&&group!=='render'&&(needsConnection(group)||exhausted)||
   group==='render'&&(!access.cloud||exhausted);
 const render=document.querySelector('.compose [data-do="render"]');
 if(render){
   render.disabled=show;
   if(show)render.setAttribute('aria-describedby','trial-status');
   else render.removeAttribute('aria-describedby');
 }
 if(!show)return;
 const action=render?.closest('.render-actions')||document.querySelector('#work [data-do="ai-study"],#work [data-do="directions"],#work .proposal-inputs,#work .revision-options');
 if(!action)return;
 const notice=document.createElement('div');notice.id='trial-status';notice.className='fine';notice.setAttribute('role','status');
 notice.innerHTML=esc(serviceMessage(group))+btn('retry-connection',group==='render'?'Check rendering availability':exhausted?'Check remaining requests':'Check connection');
 action.after(notice);
}
function flyout(title,copy,service='Gemini',group=service==='ComfyUI'?'render':'plans',options={}){
 const count=onGPU()?access.remaining?.[group]:undefined;
 const blocked=count===0||needsConnection(group);
 $('consent').disabled=blocked;
 $('consent').textContent=options.label||(service==='ComfyUI'?'Render on Modal':'Send to Gemini');
 if(blocked){
   title='Request unavailable';
   copy=serviceMessage(group);
   $('disclosure').textContent='No artwork was sent. Check availability in Settings before trying again.';
 }else if(onGPU()&&access.development){
   $('disclosure').textContent='Development session. This request uses the development allowance. Only send work you have permission to share.'+
     (group==='render'?' This sends one render to ComfyUI. Provider spending limits still apply.':'');
 }else if(onGPU()){
   $('disclosure').textContent='Only send work you have permission to share. The workbench uses its own cloud account.'+
     (Number.isInteger(count)?' Requests remaining for this step: '+count+'.':'');
 }else $('disclosure').textContent='Google may use free-tier submissions for training. Notes are shared only if you include them in the request.';
 $('action').textContent=title;$('explain').textContent=copy;$('share').showModal();
 return new Promise(resolve=>{
  let ok=false,alt;
  const finish=result=>{ok=result;$('share').close()};
  $('consent').onclick=()=>finish(true);
  if(options.alternate){
   alt=document.createElement('button');alt.type='button';alt.textContent=options.alternate;
   alt.className=group==='render'?'guide-alternative':'direct-study';alt.onclick=()=>finish('alternate');$('consent').after(alt);
  }
  $('share').addEventListener('close',()=>{alt?.remove();$('consent').onclick=null;resolve(ok)},{once:true});
 })
}
async function run(message,operation){
 if(busy)return;toast();busy=true;
 $('work').inert=true;$('trail').inert=true;
 const wrap=document.createElement('div');wrap.className='processing';wrap.setAttribute('role','status');
 wrap.innerHTML='<span>'+esc(message)+'</span><small>Working…</small>';
 const start=Date.now(),clock=setInterval(()=>wrap.querySelector('small').textContent=Math.floor((Date.now()-start)/1000)+' s',1000);
 document.body.append(wrap);
 try{await sleep(28);await operation()}catch(e){if(/Preparing a color suggestion|Creating four|Preparing a detailed|Rendering|Preparing the flat/.test(message))logIssue(s,message,e);if(onGPU()&&/rendering settings are unavailable|Cloud rendering for a selected area is unavailable/i.test(e.message||'')){
  // A capability check can time out during a cold start. Keep the approved
  // selection, prompt and settings. Never resubmit a chargeable operation.
  const fresh=await availability();
  if(fresh.cloud)access=fresh;
  updateScope();
  e=new Error('The renderer could not confirm these settings. The request stopped before generation. The drawing, selection and settings are unchanged. Check availability before submitting again.');
 }else if(onGPU()&&/limit|allowance|quota|unavailable|respond in time/i.test(e.message||'')){
   access=await availability();connectionNotice();
   if(s?.stage===2&&$('trial-status'))return;
 }
 const badDrawing=/drawing paths are incomplete|invalid paths|incomplete drawing/i.test(e.message||'');
 const recovery=s?.stage===1?'Continue with the current sketch or request another guide preview.':'Edit the existing guide or request a new preview.';
 toast(badDrawing?'Gemini returned an incomplete guide. The previous guide and instructions are unchanged. '+recovery+' No draft was rendered.':(e.message||'Try again with another image.'));$('alert').scrollIntoView({block:'nearest'})}
 finally{clearInterval(clock);wrap.remove();busy=false;$('work').inert=false;$('trail').inert=false;if(backRequested){backRequested=false;cover()}}
}
let layer='',isEntry=true,ready=false,drawer=false,filters={cell:4,band:0,base:'source'},returnLayer='';
// A sample and a personal project can be edited separately in this tab.
// Only project files cross a reload. No credentials are kept with a drawing.
const paused={project:null,example:null};
let desk='',lastDesk='',backRequested=false,studyAdvanced=false;
function park(){
 if(!desk)return;
 remember();
 lastDesk=desk;
 paused[desk]={s,undo,pen,compare,ghost,ready,drawer,filters,returnLayer,layer,studyAdvanced,method:mode};
}
function cover(){
 if(!isEntry)park();
 desk='';isEntry=true;
 s=blank('',null);
 clearView();showPage();
 document.querySelector('#welcome h1').focus({preventScroll:true});
}
function useProject(which='project'){
 if(desk&&desk!==which)park();
 desk=which;paused[which]=null;isEntry=false;
}
function resumeDesk(which){
 const saved=paused[which];if(!saved)return;
 desk=which;isEntry=false;paused[which]=null;
 ({s,undo,pen,compare,ghost,ready,drawer,filters,returnLayer,layer,studyAdvanced}=saved);
 if(saved.method!==mode&&!s.ps&&s.st.model!==imageModel)ready=!cloudStudy();
 if(s.st?.pending&&!cloudStudy()){showPage();browserStudyForOriginal();return}
 if(!onGPU()){s.settings.reference=clamp(s.settings.reference);s.settings.structure=clamp(s.settings.structure)}
 showPage();
}
// Back exits the example or project without dropping edits. Only the view
// name enters browser history, never the image, prompt or project file.
const visit=crypto.randomUUID();
function trackView(home){
 if(home||backRequested)return;
 const mark={visit,view:isEntry?'samples':desk};
 if(history.state?.visit!==visit)history.pushState(mark,'');
 else if(history.state.view!==mark.view)history.replaceState(mark,'');
}
function backToStart(){
 if(history.state?.visit===visit){history.back();return}
 cover();
}
window.addEventListener('popstate',e=>{
 if(!s)return;
 if(busy){
   backRequested=true;
   return;
 }
 const dialog=document.querySelector('dialog[open]');
 if(dialog){
   if(history.state?.visit!==visit)trackView(isEntry&&!layer);
   const cancel=dialog.querySelector('[data-dismiss]');
   if(cancel)cancel.click();else if(dialog.requestClose)dialog.requestClose();
   else if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();
   return;
 }
 if(e.state?.visit===visit){
   if(e.state.view==='samples')showSamples()
   else if(paused[e.state.view])resumeDesk(e.state.view);
 }else if(!isEntry||layer)cover();
});
const names=['Study','Explore','Compose','Review'];
const sourceLabel=ps=>ps?.mode==='saved'?(ps.model==='Guided study'?'Example based on four Gemini proposals':'Saved Gemini proposals'):ps?.model||'Unspecified';
const promptDriven=()=>onGPU()||mode==='gemini';
async function browserStudyForOriginal(){
 if(!s?.st?.pending||cloudStudy())return;
 const pending=s.st;
 await run('Preparing a browser study',async()=>{
   const local=await studyMaps(await study(pending.source,{mode:'browser'}));
   if(pending!==s.st)return;
   s.st=local;ready=true;stage(0);
 });
}
let sampleIndex=0;
function sampleGallery(){
 const choices=examples.map(({src,width,height},index)=>
   '<button type="button" data-sample="'+index+'" style="--ratio:'+(width/height)+'">'+
     '<img draggable="false" src="'+src+'" alt="" width="'+width+'" height="'+height+'">'+
   '</button>').join('');
 return '<section class="sample-gallery" aria-roledescription="carousel" aria-labelledby="sample-heading">'+
   '<h1 id="sample-heading" tabindex="-1">Sample paintings</h1>'+
   '<p id="sample-guide">Scroll or swipe to browse five paintings by Sophia Yang.</p>'+
   '<div class="sample-stage"><div class="sample-list" aria-describedby="sample-guide">'+choices+'</div></div>'+
   '<p class="sample-caption" aria-live="polite" aria-atomic="true"><span class="sample-position"></span><em id="sample-title"></em></p>'+
   call('start-sample','Start a color study')+
   (paused.example&&hasSampleWork(paused.example.s)?sub('resume-sample','Resume your study of <em>'+esc(paused.example.s.name)+'</em>'):'')+
 '</section>';
}
function showSamples(){
 if(!isEntry)return;
 layer='samples';showPage();
 $('sample-heading').focus({preventScroll:true});
}
function studyTool(id,title,detail,action,hidden=false){
 return `<button type="button" class="study-tool" data-do="${id}"${hidden?' hidden':''}
    aria-labelledby="tool-${id}-action tool-${id}-name" aria-describedby="tool-${id}-info">
   <span class="study-tool-name" id="tool-${id}-name">${esc(title)}</span>
   <span class="study-tool-info" id="tool-${id}-info">${esc(detail)}</span>
   <span class="study-tool-action" id="tool-${id}-action">${esc(action)}</span>
 </button>`;
}
const studyMaps=async st=>{st.originalMap=analyze(await bitmap(st.source));st.flatMap=analyze(await bitmap(st.flat));return st};
function clearView(){
 studyAdvanced=false;
 layer=returnLayer='';filters={cell:4,band:0,base:'source'};ghost=true;pen=false;drawer=false;undo=[];compare='source';s.edits||={};
}
function chooseSample(index){
 const painting=examples[index];
 if(painting)return loadArt(painting.title,painting.src,'example');
}
async function loadArt(title,input,which='project'){
 if(!await replaceStudy(false,which))return;
 await run(cloudStudy()?'Opening the original painting':'Preparing a browser study',async()=>{
   let file=input;
   if(which==='example'){
     try{
       const res=await fetch(input);
       if(!res.ok)throw Error();
       file=await res.blob();
       if(!file.type.startsWith('image/'))throw Error();
     }catch{throw Error('Could not load '+title+'. Try again or select another painting.')}
   }
   const source=URL.createObjectURL(file);
   let st;
   try{st=cloudStudy()?await study(source,{sourceOnly:true}):await studyMaps(await study(source))}
   finally{URL.revokeObjectURL(source)}
   // Do not displace an open project if the file fails to load or decode.
   if(which==='example')sampleIndex=examples.findIndex(p=>p.src===input);
   useProject(which);s=blank(title,st);
   ready=!cloudStudy();
   clearView();stage(0);
 })
}
function palette(m){
 return '<div class="palette" aria-label="Selected colors">'+m.palette.map(p=>'<span title="'+esc(p.name+' '+p.hex)+'" style="background:'+p.hex+'"></span>').join('')+'</div>';
}
function gridInfo(map){
 const row=map.rows[0],hi=strongest(row);
 return hi<0?'No measurable contrast.':places[hi]+' ('+percent(row,hi)+')';
}
function art(src,label,detail=''){
 return `<figure>
   <button class="plate" data-zoom title="Enlarge image"><img alt="${esc(label)}" src="${src}"></button>
   <figcaption>${detail||esc(label)}</figcaption>
 </figure>`
}
function spread(kind,action,plates,caption,controls,above=''){
 return `<div class="spread ${kind}">
  <section class="sheet">
    <div class="artTitle"><h1 class="painting">${esc(s.name)}</h1>${action}</div>
    ${above}<div class="plates">${plates}</div>
    ${caption}
  </section>
  <aside>${controls}</aside>
 </div>`
}
function sameSketches(){
 return !!s.ps&&!s.ps.from&&s.ps.intent===s.intent&&(s.ps.mode===mode||s.ps.mode==='saved');
}
function canReviseStudy(){
 return mode==='gemini'||mode==='studio'&&access.studyRevision;
}
function studyRevisionHint(){
 const note=s.intent.trim();
 if(!canReviseStudy())return 'Study revision is unavailable. Check the connection in Settings. Exploring compositions will not revise this image.';
 if(note.length>240)return 'For an interpretation, shorten this request to 240 characters. You can also submit the full text directly.';
 if(!canInterpretStudy(note))return 'Interpretation is unavailable. You can still review and send your exact wording.';
 return 'Review the instruction, then generate another color study. You can compare both versions.';
}
function sketchAction(){
 if(sameSketches())return {label:'Reopen composition proposals',message:'Return to your existing proposals without generating new ones.'};
 if(usesAI())return {
   label:'Explore new compositions',
   message:s.intent.trim()?'Gemini uses your instructions for both directions. This study stays unchanged.':'Gemini uses this study as a reference. Instructions are optional.'
 };
 const action=layoutInstruction(s.intent);
 if(action==='note'){
   const color=/\b(colou?rs?|saturation|contrast|lighter|lightness|brighten|brighter|darker|shadow|linework)\b/i.test(s.intent);
   return {label:'Save note and create sketches',note:true,message:color?
     'To change color or linework, open Advanced. This text will only be saved as a note.':
     'This wording can only be saved as a note in browser mode. Try “Move the shapes to the left.”'};
 }
 if(action)return {label:'Apply to new sketches',message:'The sketches will '+instructionLabel(action)+'.'};
 return {label:'Explore new compositions',message:''};
}
let pendingHint;
function reflectInstructions(delayed=false){
 clearTimeout(pendingHint);
 const input=$('intent');if(!input)return;
 const {label,message,note}=sketchAction();
 const button=document.querySelector('[data-do="directions"]');
 button.textContent=label;
 const revise=document.querySelector('[data-do="study-revision"]');
 if(revise){revise.disabled=!s.intent.trim()||!canReviseStudy();$('revise-help').textContent=studyRevisionHint()}
 const status=$('intent-status');
 // Avoid interrupting an unfinished sentence with a warning after each letter.
 if(delayed&&note){
   if(!status.classList.contains('note'))status.hidden=true;
   pendingHint=setTimeout(()=>{if(input===$('intent'))reflectInstructions()},600);
   return;
 }
 if(status.textContent!==message)status.textContent=message;
 status.hidden=!message;status.classList.toggle('note',!!note);
 const fresh=document.querySelector('[data-do="fresh"]');
 if(fresh)fresh.hidden=!sameSketches();
}
function originalPage(){
 const cloud=cloudStudy();
 const title=cloud?'Create a flat color study':'Create a browser study';
 const overview=cloud?'Gemini will use the original painting to simplify color areas and preserve lines that cross them.':'Your browser will group similar colors and retain long, dark strokes.';
 const instruction=cloud?'Compare the result with your painting. You can then revise the study or explore other compositions.':'The original will stay on this device during this step.';
 const button=cloud?call('ai-study','Create study with Gemini'):call('prepare-local','Create browser study');
 const content='<h2>'+title+'</h2><p class="lead">'+overview+'</p><div class="priorities"><p>'+instruction+'</p>'+button+
   (cloud?'<p class="hint">You can review the request before your painting is sent.</p>':'')+'</div>';
 return spread('study original-only','',art(s.st.source,'Original painting'),'',content);
}
function firstPage(){
 if(s.st.pending)return originalPage();
 const {st}=s,gem=st.model===imageModel;
 const preview=!ready&&!gem;
 const automatic=['Flat color with contours','Flat color regions'].includes(st.model);
 const toggle=automatic?`<label class="lineOption"><input id="retainLines" type="checkbox"${st.model==='Flat color with contours'?' checked':''}>Keep linework</label>
   <p class="hint">Preserve long, dark strokes from the original.${s.ps||s.drafts.length?' You can reopen earlier proposals.':''}</p>`:'';
 const left=art(st.source,'Original painting')+art(st.flat,preview?'Existing color study':gem&&active(s)==='flat'?'Gemini color study':studyName(active(s)));
 const lead=preview?'You can send the original painting to Gemini for a new study. Existing versions stay in your project.':automatic?'This study was prepared in the browser. Compare the shapes and linework with the original.':
    gem?'Gemini prepared this study. Compare the shapes and overlapping colors with the original.':
    'Compare the edited colors and linework with the original painting.';
 const selectedColors=s.swatches?.length?'<div class="studyTargets"><p class="fine">Colors saved for regional edits</p>'+palette({palette:s.swatches.map(hex=>({name:'Target',hex}))})+'</div>':'';
 const tools=`<details id="study-advanced"${studyAdvanced?' open':''}>
   <summary><span>Advanced</span></summary>
   <div class="study-options">
     ${toggle?'<div>'+toggle+'</div>':''}
     ${ready?studyTool('study-color','Color and lightness','Compare areas, save colors or adjust lightness across the study.','Adjust')+selectedColors:''}
     ${studyTool('analysis','Regional contrast',strongest(st.originalMap.rows[0])<0?'No measurable contrast in the original.':'Highest in the original: '+gridInfo(st.originalMap),'Compare')}
     ${ready&&!gem&&(mode==='gemini'||mode==='studio'&&access.study)?studyTool('select-method','Study method','Choose how to prepare the color study.','Change'):''}
     ${studyTool('download-study',preview?'Study preview':'Color study',st.width+' × '+st.height+' px','Download')}
     ${ready&&usesAI()&&s.ps&&!s.ps.from?studyTool('fresh','Four more proposals','Repeat the current request with Gemini.','Request',!sameSketches()):''}
     ${historyPicker(s)}
   </div>
 </details>`;
 const {label,message,note}=sketchAction();
 const revise=cloudStudy(),available=canReviseStudy();
 const instructions=`<div class="priorities study-actions">
   <label for="intent">${revise?'Your instructions':'Instructions for new compositions'}</label>
   <p class="hint" id="intent-help">${revise?'Describe what to keep or change. Then choose which image to work on.':usesAI()?'Describe what to preserve or change. This affects the proposals only.':'Describe the spacing, size or position of shapes in the new compositions.'}</p>
   <textarea id="intent" aria-describedby="intent-help" maxlength="360" rows="2" placeholder="${revise?'Example — Keep the shapes but remove the linework.':'Example — Leave more space in the center.'}">${esc(s.intent)}</textarea>
   ${revise?`<div class="study-action">
     <button type="button" class="primary" data-do="study-revision" aria-describedby="revise-help"${available&&s.intent.trim()?'':' disabled'}>Revise this color study</button>
     <p class="hint" id="revise-help">${studyRevisionHint()}</p>
   </div>`:''}
   <div class="study-action">
     <button type="button" class="primary" data-do="directions" aria-describedby="direction-guide intent-status">${esc(label)}</button>
     <p class="hint" id="direction-guide"><b>Vertical exploration</b> rearranges forms while preserving their roles. <b>Horizontal exploration</b> gives a familiar form a new role.</p>
     <p class="hint${note?' note':''}" role="status" id="intent-status"${message?'':' hidden'}>${esc(message)}</p>
   </div>
 </div>`;
 const method=`<div class="priorities method">
   <h3>Review the processing method</h3>
   <p class="hint">Choose which study to use for your compositions.</p>
   <div class="actions">
     ${call('ai-study','Create study with Gemini')}
     ${btn('browser-study','Continue with the existing study')}
   </div>
 </div>`;
 const controls=`<h2>Review the color study</h2>
   <p class="lead">${esc(s.studyRevisions?.[active(s)]?.comparison||lead)}</p>
   <h3>Color palette</h3>
   <div class="studyFrame">
     ${palette(st.measured)}
     ${versionPicker(s)}
     ${ready?instructions:method}
   </div>
   ${tools}`;
 // The input belongs to the next operation. The caption belongs to this
 // version, even when another study has since been edited or reloaded.
 const submitted=s.studyRevisions?.[active(s)]?.submitted;
 const caption=submitted?'<p class="submitted-prompt"><strong>Prompt</strong> <em>'+esc(submitted)+'</em></p>':'';
 return spread('study','',left,caption,controls);
}
function placementReview(prompt){
 if(s.ps?.mode!=='studio')return '';
 // The renderer receives both fields. A placement given in the artist's
 // adjustment does not need to be repeated in the original proposal text.
 const adjustment=s.settings?.feedback?.trim();
 if(!adjustment||!promptDriven())return locationCheck(guideInstruction(),prompt);
 return centerReview(adjustment,prompt);
}
// Store the four small proposal records as before. Only expand the built-in
// historical examples when viewing or editing them. Saved edits take precedence.
function previewPlan(i){return proposalAt(s.ps,i)}
// Keep the renderer prompt and the original proposal intact. A preview may
// already have edits, even after switching to a different proposal and back.
function previewDrawing(){
 return (s.plan&&!s.parent?s.plan:s.edits?.['p'+s.idx]?.plan)||previewPlan(s.idx);
}
function guideChanged(plan,base){
 return !!(base&&['paths','styles','ground','guideCanvas'].some(k=>JSON.stringify(plan[k])!==JSON.stringify(base[k])));
}
function proposalReference(){
 const options=s.plan&&!s.parent?s.settings:s.edits?.['p'+s.idx]?.settings;
 const expected=options?.refId||(s.ps.renderFromStudy?active(s):s.ps.from||active(s));
 const images=figures(s);
 return images.find(x=>x.id===expected)||images.find(x=>x.id===active(s));
}
function proposalName(text){
 const title=String(text||'');
 return title.replace(/^(?:[VH][12]?|(?:Vertical|Horizontal)(?: exploration)? [12])\s*[:.–—-]\s*/i,'')||title;
}
// Phrase short action notes as proposals, never as commands to the artist.
// Keep the saved observation, model prompt and guide unchanged.
const proposalVerbs='adjust align arrange balance bring carry change cluster combine concentrate condense convert create disperse distribute emphasize expand extend fold form give group increase introduce keep maintain merge move open place preserve pull push rearrange reassign redistribute reduce reframe regroup reinterpret reorganize repeat replace reposition retain rotate scale separate shift simplify spread stretch transform turn use vary widen'.split(' ');
function describeProposal(text){
 return proposalName(text).trim().replace(/(^|[.!?] +)([a-z]+)(?= )/gi,(all,boundary,word)=>{
   const first=word.toLowerCase();
   for(const verb of proposalVerbs){
     const third=verb==='vary'?'varies':/sh$|ch$/.test(verb)?verb+'es':verb+'s';
     const subject=boundary?'It ':'This proposal ';
     if(first===third)return boundary+subject+first;
     if(first===verb||first===verb.replace(/e$/,'')+'ing')return boundary+subject+'would '+verb;
   }
   return all;
 });
}
// The model returns composition-level descriptions and a separate set of paths.
// The path order is not a mapping to objects in the description.
const canRequestLayout=()=>usesAI()&&(mode!=='studio'||access.revisionPlans);
function newProposalEdit(){
 const plan=toPlan(previewPlan(s.idx));
 const {seed,reference,structure,archiveKey}=plan;
 const refId=s.ps.renderFromStudy?active(s):s.ps.from||active(s);
 const settings={...defaultSettings(),...currentInput()?.params,...(archiveKey?{seed,reference,structure}:{}),
  pixelId:undefined,targetMode:'none',feedback:'',refId,usePrevious:!!s.ps.from&&refId===s.ps.from};
 if(/\b(monochrom(?:e|atic)|gr[ae]yscale)\b/i.test(plan.prompt))settings.focus='mono';
 return {plan,settings};
}
function currentProposal(write=false){
 if(s.plan&&!s.parent)return {plan:s.plan,settings:s.settings};
 const id='p'+s.idx;
 const record=s.edits?.[id]||newProposalEdit();
 if(write)(s.edits??={})[id]=record;
 return record;
}
function guideInactive(){
 return onGPU()&&(s.settings.structure===0||s.settings.edgeSource==='reference');
}
function guideEffect(plan,f){
 if(onGPU()&&f.structure===0)return 'Line guidance is off. The next render will ignore this guide.';
 if(onGPU()&&f.edgeSource==='reference')return 'The next render will follow edges in the reference image and ignore this guide.';
 if(hasShapes(plan))return onGPU()?'ControlNet uses the shape boundaries to guide placement. The colors in this guide do not fix the final palette.':'The shapes indicate positions and boundaries for the next draft.';
 return onGPU()?'These marks guide the placement of edges and strokes. The renderer fills in the remaining forms.':'Moving a curve changes the layout of the next draft.';
}
function hasShapes(plan){return !!(plan.ground||plan.styles?.some(x=>x.fill))}
function helpControl(id,title) {
 return `<button type="button" id="${id}-info" class="method-info" aria-expanded="false" aria-controls="${id}-help" aria-label="${title}" title="${title}">i</button>`;
}
function sketchHelp(p,drawing,settings){
 const vertical=p.direction==='V';
 const role=!vertical&&p.previousRole?.trim()&&p.newRole?.trim();
 const aim=role?'The proposed change is from <b>'+esc(p.previousRole)+'</b> to <b>'+esc(p.newRole)+'</b>.':
    vertical?'Compare the spacing, size and position of forms that keep their roles.':
    'Look for a familiar shape taking on a new role, such as a gap becoming the subject.';
 const off=onGPU()&&(settings.structure===0||settings.edgeSource==='reference');
 const effect=off?guideEffect(drawing,settings)+' To use your edits, choose the edited drawing and set line guidance above zero.':
   onGPU()?'Moving a line in Compose guides an edge in the next render. Higher guidance makes the draft follow the sketch more closely. The reference and prompt also influence the result.':
    promptDriven()?'Moving a line in Compose suggests where an edge should appear in the next draft. The reference and prompt also influence the result.':
    'Moving a line in Compose changes the layout used to draw the next draft.';
 return `<div id="sketch-help" class="instruction-help" hidden>
   <p><b>${esc(proposalName(p.title))}</b> is a ${vertical?'vertical':'horizontal'} exploration. ${aim}</p>
   <p>This sketch suggests where forms belong. ${hasShapes(drawing)?'The colored areas indicate shapes. The final colors can differ.':'A line can mark a boundary without appearing as a painted stroke.'}</p>
   <p>${effect} The reference image stays unchanged.</p></div>`;
}
function sketchActions(previewLabel,keepLabel){
 const option=(id,title,about)=>`<div class="sketch-option">${btn(id,title,'sketch-action')}${helpControl(id,about)}</div>`;
 return `<section class="sketch-actions" aria-label="Choose how to continue with the selected composition">
   <div class="sketch-choices">
    ${option('choose',keepLabel,'About using this sketch')}
    ${previewLabel?option('preview-layout',previewLabel,'About redrawing with Gemini'):''}
   </div>
   <div id="choose-help" class="instruction-help" hidden><p>Open this sketch in Compose to edit its lines or continue as drawn. Your selected direction and notes carry over. This step uses no AI requests and does not render a draft.</p></div>
   ${previewLabel?'<div id="preview-layout-help" class="instruction-help" hidden><p>Keep the selected direction and ask Gemini for a new sketch based on the reference, proposal and your additional instructions.</p><p>Confirming uses one proposal request. Preview the result before replacing this sketch. You can still edit it in Compose before rendering.</p></div>':''}
 </section>`;
}
function instructionHelp(field,previewLabel='',keepLabel=''){
 const compose=field==='feedback',cloud=promptDriven();
 const body=compose
  ?(cloud?'<p>Use this field for a change to the next draft. To replace the proposal text, edit the rendering prompt above. To move a shape in the guide, edit the drawing.</p>':'<p>These notes stay in the project. To change the browser rendering, edit the drawing or its settings.</p>')
  :`<p>Describe a change for this proposal only. Typing here leaves the prompt and drawing unchanged.</p>
   ${previewLabel?'<p><b>'+previewLabel+'</b> uses your note to propose a new sketch. Review it before accepting any change.</p>':''}
   <p><b>${keepLabel}</b> keeps the drawing. ${cloud?'Your note goes to the renderer with the prompt. You can edit both separately in Compose.':'The browser renders from the drawing and settings. The note stays in your project.'}</p>`;
 const help=field+'-help';
 return `<div class="instruction-heading"><label for="${field}">Additional instructions</label>
  ${helpControl(field,'How additional instructions work')}
  <span class="muted" id="${field}-optional">Optional</span></div>
  <div id="${help}" class="instruction-help" hidden>${body}</div>`
}
function directionPanel(){
 const i=s.idx,p=previewPlan(i),guided=s.ps.mode==='saved'&&s.ps.model==='Guided study';
 const ai=['studio','hybrid','gemini'].includes(s.ps.mode)||/^gemini-/i.test(s.ps.model);
 const notes=['Bring the leaves closer to the central stem.','Widen the gaps while keeping the stems connected.','Turn the stems into frames and the gaps into panes.','Let the leaf edges form the banks of a river.'];
 const proposals=s.ps.plans.map((_,k)=>previewPlan(k));
 const fullNote=(item,k)=>describeProposal(guided&&!item.archiveKey?notes[k]:item.note);
 const label=text=>proposalName(text).trim().replace(/^[a-z]/,letter=>letter.toUpperCase());
 const cards=proposals.map((item,k)=>{
   const brief=label(item.change)||fullNote(item,k);
   return `<button type="button" class="plan" data-choice="${k}" aria-pressed="${k===i}" aria-controls="proposal-art selection-description proposal-inputs">
     <span>${esc(proposalName(item.title))}</span><small>${esc(brief)}</small>
   </button>`;
 });
 const role=p.direction==='H'&&p.previousRole&&p.newRole;
 const rows=role?[['Original function',p.previousRole],['Proposed function',p.newRole]]:[['Preserved features',p.retained],['Proposed changes',p.change]];
 const key=rows.every(([,v])=>v?.trim())
    ?`<dl class="proposal-goal">${rows.map(([key,v])=>`<div><dt>${key}</dt><dd>${esc(label(v))}</dd></div>`).join('')}</dl>`
    :`<p>${esc(fullNote(p,i))}</p>`;
 const caution=s.ps.mode==='studio'&&(centerReview(s.ps.intent,p.prompt)||conflictWithGoal(s.ps.intent,p));
 const recorded=s.ps.layoutAction;
 const description=recorded==='note'?'Recorded as a note only.':
   recorded?'Applied to all four sketches.':'';
 const summary=!guided&&!s.ps.independent&&s.ps.intent?.trim()
   ?`<div class="sketch-summary"><div class="pair"><b>Your instructions for all four proposals</b>${description?'<small>'+esc(description)+'</small>':''}</div><p class="hint">${esc(s.ps.intent)}</p>
      ${s.ps.from?'':sub('edit-instructions','Edit instructions for all four')}</div>`:'';
 const {plan:drawing,settings:f}=currentProposal(),reference=proposalReference();
 const more=canRequestLayout();
 const ask=more||promptDriven();
 const previewLabel=more?'Redraw with Gemini':'';
 const keepLabel='Use this sketch';
 const example=p.direction==='H'?'Let the background define the main shape. Keep the existing colors.':'Move the largest shape left. Keep the smaller shapes together.';
 const picture=`<div id="proposal-art">${art(reference.src,reference.label)}${editor(false,drawing)}</div>${sketchHelp(p,drawing,f)}`;
 const caption=`${sketchActions(previewLabel,keepLabel)}<div class="guide-key" id="selection-description" aria-live="polite">
   <p class="selected-proposal">${direction(p.direction)} exploration</p>
   <h3>${esc(proposalName(p.title))}</h3>
   ${key}
   ${caution?'<p id="centerReview" class="fine"><b>Prompt review</b> '+esc(caution)+'</p>':''}
   ${btn('show-options','View all four proposals','narrow-jump')}
 </div>${summary}<details class="annotation">
   <summary>${guided?'About the sample proposals':s.ps.model==='Edge-based guides'?'How the browser created these proposals':ai?'Gemini’s interpretation':'About these proposals'}</summary>
   <p>${esc(s.ps.reading)}</p>${p.change&&fullNote(p,i)?'<p>'+esc(fullNote(p,i))+'</p>':''}${ai?'<p class="fine">'+esc(sourceLabel(s.ps))+'</p>':''}
 </details>`;
 const content=`<div class="proposal-intro">
   <h2>Choose a composition</h2>
   <p class="lead">Select a proposal to see its sketch beside the reference. You can use that sketch${more?' or ask Gemini to redraw it':''}.</p>
 </div>
 ${s.ps.independent?'<p class="hint">These proposals were generated without your instructions.</p>'+sub('previous-priorities','Review my instructions'):''}
 ${s.ps.from?'<p class="hint">Based on '+nameFor(s,s.ps.from)+'.</p>':''}
 <div class="direction" role="group" aria-labelledby="vertical-heading" data-current="${i<2}">
   <h3 id="vertical-heading">Vertical exploration</h3>
   <p>The same forms keep their roles as their spacing, scale or position changes.</p>
   ${cards.slice(0,2).join('')}
 </div>
 <div class="direction" role="group" aria-labelledby="horizontal-heading" data-current="${i>=2}">
   <h3 id="horizontal-heading">Horizontal exploration</h3>
   <p>An existing form takes on a new role. A gap between shapes might become the subject.</p>
   ${cards.slice(2).join('')}
 </div>
 <section class="proposal-inputs" id="proposal-inputs">
   ${ask?`${instructionHelp('proposal-note',previewLabel,keepLabel)}
   <textarea id="proposal-note" rows="2" maxlength="240" aria-describedby="proposal-note-optional proposal-effect" placeholder="Example — ${esc(example)}">${esc(f.feedback)}</textarea>`:''}
   <p id="proposal-effect" class="fine">${ask?(promptDriven()?'These instructions apply only to this proposal and accompany the rendering prompt.':'Gemini uses these instructions to prepare the guide. The browser renders from the drawing.'):'You can use the current sketch without drawing any lines.'}</p>
 </section>${historyPicker(s)}`;
 return spread('explore','',picture,caption,content)
}
function editor(edit,p=s.plan){
 const [w,h]=drawingSize(p,s.st);
 return `<figure><div class="plate drawing">
  <div class="overlay" style="aspect-ratio:${w}/${h}">
   <img class="ghost" alt="" src="${edit?referenceChoice().src:proposalReference().src}" style="opacity:${ghost?(edit ? .17 : .21):0}">
   <svg id="drawing" viewBox="0 0 ${w} ${h}" role="img" aria-label="${edit?'Editable composition guide':'Current sketch'}"></svg>
  </div></div><figcaption id="guide-label">${edit?(guideInactive()?'Guide inactive':'Composition guide'):'Current sketch'+helpControl('sketch','How the sketch guides this composition')}</figcaption></figure>`
}
function fixSize(){
 const layer=document.querySelector('.overlay');if(!layer||!s)return;
 const area=layer.parentElement;
 const [w,h]=drawingSize(s.stage===2?s.plan:previewDrawing(),s.st);
 layer.style.width=Math.min(area.clientWidth,area.clientHeight*w/h)+'px';
}
// Resize handles in place so a pointer drag keeps its original target.
const plateSize=new ResizeObserver(()=>{
 fixSize();
 const drawing=$('drawing');
 if(!drawing)return;
 const r=drawing.viewBox.baseVal.width*5/Math.max(90,drawing.getBoundingClientRect().width);
 drawing.querySelectorAll('circle').forEach(point=>point.setAttribute('r',r));
});
function drawGuide(){
 const el=$('drawing');if(!el)return;
 const edit=s.stage===2;
 const p=edit?s.plan:previewDrawing(),[w,h]=drawingSize(p,s.st);
 const handles=edit&&!pen?p.paths.map((a,i)=>el.dataset.selected!==String(i)?'':'<polyline pointer-events="none" points="'+a.map(([x,y])=>x*w+','+y*h).join(' ')+'" fill="none" stroke="#80766f" stroke-width="0.9" stroke-dasharray="3 5" vector-effect="non-scaling-stroke" opacity=".6"/>').join(''):'';
 el.innerHTML=handles+(p.styles?renderPaths(p,w,h):p.paths.map((a,i)=>'<path data-contour="'+i+'" d="'+lineD(a,w,h)+'" fill="none" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.7" stroke="'+['#2e3d38','#624044','#4c4036','#3d3741'][i%4]+'"/>').join(''))+
 (edit&&!pen?p.paths.map((a,i)=>el.dataset.selected!==String(i)?'':a.map(([x,y],j)=>'<circle data-point="'+i+'-'+j+'" cx="'+(x*w)+'" cy="'+(y*h)+'" r="'+(w*5/Math.max(90,el.getBoundingClientRect().width))+'" vector-effect="non-scaling-stroke" fill="#fffefd" stroke="#312d2a" stroke-width="1.45"/>').join('')).join(''):'');
 const bg=el.querySelector('[data-ground]');
 el.parentElement.style.backgroundColor=bg?.getAttribute('fill')||'';
 bg?.remove();
 el.toggleAttribute('data-pen',edit&&pen);
 if(edit&&!pen){
   // A larger invisible hit area improves pen and touch editing. This SVG
   // layer is a display aid and is never included in the rendered guide.
   for(const path of el.querySelectorAll('[data-contour]')){
     if(path.getAttribute('fill')!=='none')continue;
     const hit=path.cloneNode(false);
     hit.classList.add('hit-path');hit.setAttribute('vector-effect','non-scaling-stroke');
     hit.setAttribute('stroke','transparent');hit.setAttribute('stroke-width','18');
     path.after(hit);
   }
 }
 if(edit){updatePathControls();refreshEdgeExample()}
}
function selectedPath(){
 const value=$('drawing')?.dataset.selected;
 if(!value||!/^\d+$/.test(value)||!s.plan?.paths[Number(value)])return -1;
 return Number(value);
}
function updatePathControls(){
 const remove=document.querySelector('.compose [data-do="remove-path"]');
 if(!remove)return;
 const i=selectedPath();
 remove.hidden=i<0||pen;
 if($('tool-remove-path'))$('tool-remove-path').hidden=remove.hidden;
 remove.disabled=s.plan.paths.length<2;
 remove.textContent=s.plan.styles?.[i]?.closed?'Remove selected shape':'Remove selected line';
 if($('path-name'))$('path-name').textContent=i<0||pen?'':s.plan.paths.length===1?'At least one path must remain.'+(onGPU()?' You can turn off line guidance.':''):'Path '+(i+1)+' of '+s.plan.paths.length+' selected.';
}
function rememberLines(snapshot=lineSnapshot()){
 undo.push(snapshot);
 if(undo.length>32)undo.shift();
}
function removePath(){
 const i=selectedPath();
 if(i<0||pen||s.plan.paths.length<2)return;
 rememberLines();
 s.plan.paths.splice(i,1);
 s.plan.styles?.splice(i,1);
 delete $('drawing').dataset.selected;
 drawGuide();updateScope();
}
function setupDrawing(){
 fixSize();drawGuide();
 const node=$('drawing');if(!node||s.stage!==2)return;
 updateGuideStatus();
 let action;
 const pt=e=>{const r=node.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)]};
 node.onpointerdown=e=>{
   if((onGPU()&&s.settings.structure===0)||e.isPrimary===false||e.button!==0||action)return;
   const {point,contour}=e.target.dataset;
   if(!pen&&!point&&contour===undefined){
     delete node.dataset.selected;drawGuide();return;
   }
   if(pen&&s.plan.paths.length>=64)return toast('The guide contains 64 paths. Remove a path before adding another.');
   e.preventDefault();
   const [i,j]=point?point.split('-').map(Number):[Number(contour)];
   const start=pt(e);
   action={pointer:e.pointerId,start,i,j,pen,before:lineSnapshot(),changed:false};
   node.setPointerCapture(e.pointerId);
   if(pen){
     s.plan.paths.push([start,start.slice()]);
     delete node.dataset.selected;
   }else{
     node.dataset.selected=String(i);
     drawGuide();
   }
 };
 node.onpointermove=e=>{
   if(!action||e.pointerId!==action.pointer)return;
   const q=pt(e),{i,j,start,before}=action;
   if(action.pen){
     const a=s.plan.paths.at(-1);
     if(a.length>=120||Math.hypot(q[0]-a.at(-1)[0],q[1]-a.at(-1)[1])<=.014)return;
     if(a.length===2&&!action.changed)a[1]=q;else a.push(q);
   }else if(j!==undefined){
     s.plan.paths[i][j]=q;
   }else{
     // One displacement for the entire path. Clamp the displacement rather
     // than each vertex so dragging to a canvas edge cannot flatten a form.
     const path=before.paths[i];
     const offset=start.map((v,k)=>{
       const values=path.map(p=>p[k]);
       return clamp(q[k]-v,-Math.min(...values),1-Math.max(...values));
     });
     s.plan.paths[i]=path.map(([x,y])=>[clamp(x+offset[0]),clamp(y+offset[1])]);
   }
   action.changed=true;
   drawGuide();
 };
 const finish=e=>{
   if(!action||e.pointerId!==action.pointer)return;
   const {changed,before,pen:drawing}=action;action=null;
   if(e.type==='pointercancel'||(drawing&&!changed)){
     s.plan.paths=before.paths;
     drawGuide();updateScope();
     if(drawing&&!changed)$('guideStatus').textContent='Drag across the guide to draw a line. A single click does not add one.';
     return;
   }
   if(changed&&JSON.stringify(before.paths)!==JSON.stringify(s.plan.paths)){
     if(drawing&&s.plan.styles)s.plan.styles=cleanStyles(s.plan.styles,s.plan.paths);
     rememberLines(before);
     updateScope();
   }
 };
 node.onpointerup=node.onpointercancel=node.onlostpointercapture=finish;
}
const settingValue=(key,value)=>onGPU()&&['reference','structure','lora'].includes(key)&&Number(value)===0?'Off':Number(value).toFixed(2);
function updateDependencies(){
 if(!onGPU()||s?.stage!==2)return;
 for(const [id,key] of [['edgeSource','structure'],['adapterStep','lora']]){
  const el=$(id);
  if(!el)continue;
  el.disabled=!(s.settings[key]>0);
  $(id+'-inactive').hidden=!el.disabled;
 }
}
function fieldTitle(id,label,about){
 return `<div class="instruction-heading"><label for="${id}">${label}</label>${helpControl(id,'About '+label)}</div>${helpText(id,about)}`;
}
function slider(name,label,help,max=1){
 const value=s.settings[name],id='tune-'+name;
 return `<div class="tune-row">
   <div class="instruction-heading"><label for="${id}">${label}</label>${helpControl(id,'About '+label)}
    <output for="${id}" id="${name}-v">${settingValue(name,value)}</output></div>
   ${helpText(id,help)}
   <input type="range" id="${id}" aria-label="${label}" min="0" max="${max}" step=".01" data-param="${name}" style="--amount:${100*value/max}%" value="${value}">
 </div>`;
}
function edgeSourceHelp(){
 return `<p>ControlNet uses an edge map to guide where forms appear in the next draft. Choose the image it reads for those edges.</p>
   <div class="edge-sources">
     <figure><svg id="edit-example" role="img" aria-label="Your current sketch"></svg><figcaption>Edited drawing</figcaption></figure>
     <figure><img alt="" src="${referenceChoice().src}"><figcaption>Rendering reference</figcaption></figure>
   </div>
   <p><b>Edited drawing</b> uses the lines and shape boundaries in your sketch. Choose this to test a line you moved or a new arrangement.</p>
   <p><b>Rendering reference</b> extracts edges from ${esc(referenceChoice().label)}. Choose this to follow that image’s existing contours. Your sketch stays saved but its edits will not guide this render.</p>
   <p>Neither source affects the layout through ControlNet until line guidance is above zero.</p>`;
}
function refreshEdgeExample(){
 const svg=$('edit-example');
 if(!svg||$('edgeSource-help').hidden||s.stage!==2)return;
 const [w,h]=drawingSize(s.plan,s.st);
 svg.setAttribute('viewBox','0 0 '+w+' '+h);
 svg.innerHTML=renderPaths(s.plan,w,h);
}
function checkpointHelp(){
 return `<p>A <b>checkpoint</b> saves the LoRA at a particular point in training. Each update adjusted its weights using examples from Sophia Yang’s paintings.</p>
   <ol class="training-stages">
    <li><b>120 training updates</b>After 120 adjustments, the early version was saved. Start here to see what the model learned early in training.</li>
    <li><b>1,300 training updates</b>After 1,300 adjustments in total, a later version was saved. Compare how it handles the same colors, shapes and edges.</li>
   </ol>
   <p>Set Personal LoRA above zero. Keep the seed, strength and other settings fixed and change only the checkpoint. More training does not guarantee a better fit.</p>
   <p>Switching versions loads saved weights for the next render. It does not train on your painting.</p>`;
}
function renderControls(f){
 if(!onGPU())return slider('reference','Reference color','Raise this value to favor colors from the reference image.')+
   slider('structure','Line guidance','Higher values give the sketch more influence on the layout of the next draft.')+
   slider('variation','Variation','Increase this to allow the next draft to depart further from the sketch.')+
   fieldTitle('focus','Emphasis','Choose the visual quality you want to emphasize in the next draft.')+
   '<select id="focus">'+[['balance','As drawn'],['space','Open space'],['line','Stronger line'],['lighter','Lighter values'],['darker','Darker values'],['mono','Grayscale']].map(([k,t])=>'<option value="'+k+'"'+select(k,f.focus)+'>'+t+'</option>').join('')+'</select>';
 const source=access.edgeSources?.includes('reference')?`<div class="historyPicker dependent-setting">${fieldTitle('edgeSource','ControlNet edge source',edgeSourceHelp())}<select id="edgeSource" aria-describedby="edgeSource-inactive"><option value="guide">Edited drawing</option><option value="reference" ${select(f.edgeSource,'reference')}>Rendering reference</option></select><p class="fine" id="edgeSource-inactive" hidden>Increase line guidance to select an edge source.</p></div>`:'';
 const checkpoint=access.adapterSteps?.includes(1300)?`<div class="historyPicker dependent-setting">${fieldTitle('adapterStep','LoRA checkpoint',checkpointHelp())}<select id="adapterStep" aria-describedby="adapterStep-inactive"><option value="120">120 training updates</option><option value="1300" ${select(f.adapterStep,1300)}>1,300 training updates</option></select><p class="fine" id="adapterStep-inactive" hidden>Increase Personal LoRA strength to choose a checkpoint.</p></div>`:'';
 return slider('reference','Reference influence','<b>IP-Adapter</b> uses the selected image to guide colors and shapes. Increase this if the draft loses the palette you want. Lower it to allow more variation. At zero, this source of guidance is off. Other settings may still use the image.',1.3)+
  slider('structure','Line guidance','<b>ControlNet</b> uses edges to position shapes in the next draft. Increase this if the layout drifts. Lower it if the shapes feel too rigid. Zero turns edge guidance off without erasing your sketch. Lines may still appear.',1.4)+source+
  slider('lora','Personal LoRA','<b>LoRA</b> is a small model adjustment trained on Sophia Yang’s paintings. Higher values give her learned marks and color relationships more influence. Leave it off to work without this adaptation. It does not train on your upload.'+(checkpoint?'':' This renderer uses the version saved after 120 training updates.'),1.85)+checkpoint+
  `<div class="seed-field">${fieldTitle('seed','Seed','The seed sets the starting pattern of random noise. Keep it fixed and change one setting to compare its effect. Change the seed to explore another variation with the same prompt. Enter a whole number from 0 to 2,147,483,647.')}
   <input id="seed" required type="number" inputmode="numeric" min="0" max="2147483647" step="1" aria-describedby="seed-hint" value="${f.seed}">
   <p id="seed-hint" class="fine">Keep this number to compare settings. Enter a different number to try another variation.</p></div>`;
}
function frameWarning(plan){
 const i=plan.paths.findIndex((line,i)=>{
  if(!plan.styles?.[i]?.closed||line.length!==4)return false;
  const xs=line.map(pt=>pt[0]),ys=line.map(pt=>pt[1]);
  return Math.max(...xs)-Math.min(...xs)>.8&&Math.max(...ys)-Math.min(...ys)>.8&&
    line.every(([x,y],k)=>{const [u,v]=line[(k+1)%4];return Math.abs(u-x)<.02||Math.abs(v-y)<.02});
 });
 return i<0?'':`<p class="fine" role="status"><b>Check path ${i+1}.</b> A rectangle follows the outer edge. It may render as a picture frame. Review it in Edit shapes and layers before rendering.</p>`
}
function guideScope(plan,d,linked){
 const prior=linked?d?.plan:plan.guideRevision?.before;
 return scopeFor(plan,prior,d?.map.width||s.st.width,d?.map.height||s.st.height);
}
function scopeAdvice(){
 const d=pixelBase();
 if(!d)return '';
 const choice=guideScope(s.plan,d,s.parent===d.id);
 const saved=d.mask&&s.settings.whole!==true;
 const activeTargets=d.targets?.length&&['text','anchored'].includes(s.settings.targetMode)&&onGPU()&&access.maskedRevision;
 const unavailable=onGPU()&&!access.maskedRevision&&(saved||d.targets?.length);
 const action=saved?'Edit selection':choice?.recommendation==='region'?'Preview suggested selection':choice?.recommendation==='composition'?'Select a smaller area instead':'Select a region';
 if(activeTargets)return '<p class="fine">The selected target regions define the mask for this test.</p>';
 return '<div class="scope-advice">'+
  (choice&&!saved&&d===parentDraft()?'<div class="scope-recommendation"><h3>Suggested scope</h3><p class="fine">'+esc(choice.explanation)+'</p></div>':'')+
  (d.mask?'<p class="fine">'+(saved?'The saved selection on '+nameFor(s,d.id)+' limits this revision. '+(unavailable?'Masked rendering is unavailable. Check availability to continue with the same settings.':onGPU()?'Only the selected area will be rendered.':'The new image will be applied inside the selection.'):'The whole composition will be rendered. Your saved selection is still available.')+'</p>':'')+
  '<div class="actions">'+btn('compose-mask',action)+(unavailable?btn('regional-check','Check rendering availability'):'')+(d.mask&&d===parentDraft()?btn('toggle-scope',saved?'Use full composition':'Use saved selection'):'')+'</div></div>';
}
function drawingReviewText(plan,prompt) {
 if(!plan?.detailPrompt||s.settings?.edgeSource==='reference'||onGPU()&&s.settings.structure===0)return '';
 const pair=inspectPairCount(plan,prompt,drawingSize(plan,s.st));
 if(!pair||pair.expected===pair.count)return '';
 const axis=pair.axis==='y'?'vertical':'horizontal';
 const label=pair.expected===1?'one '+axis+' pair':pair.expected+' '+axis+' pairs';
 const detail=pair.count?pair.count+' possible '+(pair.count===1?'pair':'pairs')+' in the drawing. Check paths '+
    new Intl.ListFormat('en').format(pair.groups.map(([a,b])=>Math.abs(a-b)===1?Math.min(a,b)+'–'+Math.max(a,b):a+' with '+b))+' in Edit shapes and layers.':
    'no clear match in that direction. Check the orientation of the strokes before rendering.';
 return 'The prompt specifies '+label+'. The workbench found '+detail;
}
function updateDrawingReview(){
 const review=$('drawingEvidence');
 if(!review)return;
 const msg=drawingReviewText(s.plan,s.plan.prompt);
 review.textContent=msg;
 review.hidden=!msg;
}
function guidanceHeader(){
 if(!onGPU())return '';
 const off=s.settings.structure===0;
 return `<section class="guide-master" aria-labelledby="guidance-title">
  <div class="instruction-heading">
    <h3 id="guidance-title">Line guidance</h3>
    ${helpControl('edges','How line guidance works')}
    <button type="button" class="guide-switch" role="switch" aria-label="Line guidance" aria-checked="${!off}" aria-controls="line-strip drawing-tools" data-do="toggle-guidance">${guidanceAction()}</button>
  </div>
  ${helpText('edges','<p>ControlNet uses edges from your sketch or reference to guide the next draft. Turn it off to let the model work without these edges. Your prompt and other active settings still apply.</p><p>Turning it off hides the sketch tools and keeps your drawing. Turn it on to restore your previous strength. Neither action sends an image.</p>')}
  <div id="line-strip"${off?' hidden':''}>
   <div class="strength-control">
    <label for="inline-strength">Strength</label>${helpControl('guide-strength','How to adjust guidance strength')}
    <input id="inline-strength" aria-label="Adjust line guidance strength" type="range" min="0" max="1.4" step="0.01" value="${s.settings.structure}">
    <output id="guidance-value" for="inline-strength">${settingValue('structure',s.settings.structure)}</output>
   </div>
   ${helpText('guide-strength','Drag right for a closer fit to the selected edges or left for more freedom. This changes the next render, not the thickness of your lines. The slider in Rendering settings controls the same value. Zero turns guidance off.')}
  </div>
  <p id="guide-off" class="fine" ${off?'':'hidden'}>Your sketch is still here. Turn on line guidance to edit it. The next render will ignore its edges while guidance is off.</p>
 </section>`;
}
function syncGuidance(){
 if(s?.stage!==2)return;
 const off=onGPU()&&s.settings.structure===0;
 const drawing=$('drawing'),tools=$('drawing-tools'),strip=$('line-strip');
 if(!drawing||!tools)return;
 const toggle=document.querySelector('[data-do="toggle-guidance"]');
 if(off&&(tools.contains(document.activeElement)||strip?.contains(document.activeElement)))toggle?.focus({preventScroll:true});
 tools.hidden=off;
 drawing.closest('.drawing').inert=off;
 drawing.closest('.drawing').classList.toggle('inactive',off);
 if(!toggle)return;
 toggle.textContent=guidanceAction();
 toggle.setAttribute('aria-checked',String(!off));
 $('guide-off').hidden=!off;
 strip.hidden=off;
 const range=$('inline-strength');
 range.value=s.settings.structure;
 range.style.setProperty('--amount',100*range.value/range.max+'%');
 $('guidance-value').value=settingValue('structure',s.settings.structure);
 if(off){
   tools.querySelectorAll('details[open]').forEach(el=>el.open=false);
   for(const info of [...tools.querySelectorAll('.method-info'),$('guide-strength-info')]){
     info.setAttribute('aria-expanded','false');
     $(info.getAttribute('aria-controls')).hidden=true;
   }
   if(pen)setDrawingTool(false);
 }
}
function drawingHint(draw=pen){
 return draw?'Drag on the sketch to add an edge. Select Move and reshape to adjust it.':hasShapes(s.plan)?'Drag a shape to move it. Drag a point to reshape it.':'Drag a line to move it. Drag a point to change the curve.';
}
function setDrawingTool(draw){
 pen=draw;
 const node=$('drawing');
 delete node.dataset.selected;
 for(const [id,active] of [['pen',pen],['points',!pen]]){
   document.querySelector('.guide-tools [data-do="'+id+'"]').setAttribute('aria-pressed',String(active));
 }
 $('guide-purpose').firstElementChild.textContent=drawingHint();
 drawGuide();
}
function guidanceAction(){return s.settings.structure===0?'Turn on':'Turn off'}
function toggleLineGuidance(){
 if(!onGPU()||s.stage!==2)return;
 const f=s.settings;
 if(f.structure>0){f.suspendedStructure=f.structure;f.structure=0}
 else{f.structure=f.suspendedStructure||defaultSettings().structure;delete f.suspendedStructure}
 const field=$('tune-structure');
 field.value=f.structure;
 field.dispatchEvent(new Event('input',{bubbles:true}));
 updateScope();
}
function guideStatus(){
 const f=s.settings;
 const base=s.parent?parentDraft()?.plan:s.ps?.plans?.[s.idx]?previewPlan(s.idx):null;
 const changed=guideChanged(s.plan,base);
 if(onGPU()&&f.structure===0)return 'Line guidance is off. Your drawing stays in this project and will not guide the next render.';
 if(onGPU()&&f.edgeSource==='reference')return 'ControlNet is following the reference image. Select Edited drawing in Rendering settings to use your lines.';
 const masked=pixelBase()?.mask&&!f.whole;
 const status=changed?'Guide updated. ':'';
 if(masked)return status+'Only the selected area will change when you render.';
 if(freshLayout(referenceChoice())&&!s.plan.adaptation&&!s.plan.detailSource&&s.plan.paths.length<=4)return status+'You can render this sketch as it is. The renderer fills in details between the edges.';
 if(s.plan.adaptation?.policy==='planes'&&s.plan.styles?.every(p=>p.fill&&!p.width))return 'This guide separates shapes with color boundaries. Strong guidance can still produce outlines in the render.';
 if(onGPU()&&/\b(?:no|without|omit|remove|delete|free of|avoid)\s+(?:(?:the|all|any|visible|drawn|dark|thin|extra|black)\s+){0,3}(?:outlines?|line\s*works?|contours?|lines?)\b/i.test(s.plan.prompt+' '+(f.feedback||''))){
   return status+'Strong edge guidance can produce outlines. Lower its strength or turn it off to reduce that effect.';
 }
 return status+(onGPU()?'You can render this guide without adding any lines.':'Render a draft to see how the guide affects the composition. The reference image stays unchanged.');
}
function updateGuideStatus(){
 updateDependencies();
 if($('guideStatus'))$('guideStatus').textContent=guideStatus();
 syncGuidance();
 if(s.stage===2&&$('guide-label')){
   $('guide-label').textContent=guideInactive()?'Guide inactive':'Composition guide';
 }
 const toggle=document.querySelector('[data-do="toggle-guidance"]');
 if(toggle)toggle.textContent=guidanceAction();
}
function updateScope(){
 updateGuideStatus();
 updateDrawingReview();
 const root=$('scopeAdvice');
 if(root)root.innerHTML=scopeAdvice();
}
function promptSource(){
 const plan=s.plan;
 const earlier=s.parent&&parentDraft();
 if(earlier&&plan.prompt===earlier.plan.prompt)return 'Copied from '+idFor(s.drafts.indexOf(earlier));
 if(plan.promptRevision)return 'Based on a Gemini revision';
 const base=earlier?.basePlan||(!earlier&&s.ps?.plans?.[s.idx]?previewPlan(s.idx):null);
 if(!base||base.prompt!==plan.prompt)return 'Edited text';
 if(s.ps?.mode==='saved'||plan.archiveKey)return 'From the saved proposal';
 return ['studio','hybrid','gemini'].includes(s.ps?.mode)?'From the Gemini proposal':'From the initial proposal';
}
function helpText(id,content){
 return `<div class="instruction-help" id="${id}-help" hidden>${content}</div>`;
}
const referenceVerb=visible=>visible?'Hide':'Show';
function actionWithHelp(id,name,info,state=''){
 // Give Show and Hide the same width so the rest of the label stays in place.
 const label=id==='ghost'?'<span class="reference-verb">'+referenceVerb(ghost)+'</span> '+name:name;
 return `<div class="tool-entry" id="tool-${id}"${id==='remove-path'?' hidden':''}>
   <div class="tool-row"><button type="button" data-do="${id}" ${state}>${label}</button>
    ${helpControl(id,'About '+(id==='toggle-guidance'?'line guidance':id==='remove-path'?'removing a line or shape':name))}</div>
   ${helpText(id,info)}
 </div>`;
}
function guideTools(p,ref){
  const explanation=onGPU()?'With line guidance on, moving an edge suggests where a shape should appear in the next draft. The prompt and reference also affect the result.':'Moving a line or shape changes the layout for the next draft.';
 return `<section class="guide-tools" aria-label="Composition guide">
   <div class="instruction-heading"><h3>Edit the guide</h3>${helpControl('guide-edit','How editing the guide affects the draft')}<span class="muted">Optional</span></div>
   ${helpText('guide-edit','<p>The composition guide is the sketch you chose in Explore. A line can suggest a color boundary or a visible stroke. '+explanation+'</p><p>Edits change this sketch immediately. Your reference, prompt and earlier drafts stay intact. Render a draft to see the result.</p>')}
   <p class="guide-purpose" id="guide-purpose" data-fit="${drawingHint(true)}"><span>${drawingHint()}</span></p>
   <p class="guide-status" id="guideStatus" role="status">${esc(guideStatus())}</p>
   ${frameWarning(p)}
   <div class="guide-grid" role="group" aria-label="Drawing tools">
     ${actionWithHelp('points','Move and reshape','Select a line or shape on the sketch. Drag it to reposition it, or drag a point to reshape just that part. Your reference stays unchanged.','aria-pressed="'+!pen+'"')}
     ${actionWithHelp('pen','Draw a line','Drag on the sketch to suggest an edge. For example, trace where two colors should meet. The finished image may show a boundary or a stroke.','aria-pressed="'+pen+'"')}
     ${actionWithHelp('undo','Undo last edit','Reverse the most recent drawing change, including a reset. This leaves the prompt and rendering settings unchanged.')}
     ${actionWithHelp('reset','Reset sketch','Restore the sketch from the selected proposal or the draft you are revising. Undo last edit brings your changes back.')}
     ${actionWithHelp('remove-path','Remove selected line','Delete only the selected line or shape. At least one must remain. Use Undo last edit to restore it.','hidden')}
   </div>
   <div id="path-name" class="fine" aria-live="polite"></div>
 </section>
 <details class="guideHelp"><summary>More sketch tools</summary>
   <p class="fine">Edit individual shapes and layers${canCompare(p,guideInstruction())?' or check the sketch against your instructions':''}.</p>
   <div class="guide-grid">
    ${actionWithHelp('editor','Edit shapes and layers','Open the drawing editor to select and change individual shapes or lines. Review the changes before applying them to this sketch. No image is generated.')}
    ${canCompare(p,guideInstruction())?actionWithHelp('check-guide','Check sketch against instructions','Compare your requested changes with the current drawing. Review any suggested changes before applying them. This does not render a draft.'):''}
   </div>
 </details>`;
}
function composePage(){
 const f=s.settings,p=s.plan,last=parentDraft(),base=pixelBase(),ref=referenceChoice();
 const shapeAdvice=drawingReviewText(p,p.prompt);
 const controls=renderControls(f);
 const label=onGPU()?(last?'Render revision with ComfyUI':'Render draft with ComfyUI'):mode==='gemini'?'Render with Gemini':last?'Render revision in browser':'Render draft in browser';
 const revision=referenceMenu()+baseMenu(last,base)+'<div id="scopeAdvice">'+scopeAdvice()+'</div>';
 const fields=`<h2>${esc(proposalName(p.title))}</h2>
   <p class="hint">${direction(p.direction)} exploration. ${esc(p.change?proposalName(p.change).trim().replace(/^[a-z]/,x=>x.toUpperCase()).replace(/[.]+$/,'')+'.':describeProposal(p.note))}</p>${revision}${targetControls(base)}
   <div class="field">
     ${fieldTitle('prompt',promptDriven()?'Rendering prompt':'Composition brief',promptDriven()?'Describe the image you want to render. This is the main text for the selected composition. To keep it intact and add a separate request, use the instructions field below.':'This text records your intention. The browser uses the drawing and settings to create the image.')}
     <p class="fine prompt-source" id="promptSource">${esc(promptSource())}</p>
     ${promptDriven()?'<p id="prompt-effect" class="fine">Edits here replace the proposal text for the next render.</p>':''}
     <textarea rows="4" maxlength="540" id="prompt" aria-describedby="promptSource${promptDriven()?' prompt-effect':''} placementReview drawingEvidence">${esc(p.prompt)}</textarea>
     <div class="saved-note-action">${actionWithHelp('apply-rule',promptDriven()?'Add a saved instruction to this prompt':'Add a saved instruction to this brief','Reuse a revision instruction from a reviewed draft or an exported instruction file. You can review and edit the combined text before applying it to this composition. Nothing is rendered.')}</div>
     <div class="fine" id="placementReview">${esc(placementReview(p.prompt))}</div>
     <p class="fine" id="drawingEvidence" aria-live="polite"${shapeAdvice?'':' hidden'}>${esc(shapeAdvice)}</p>
     ${promptDriven()?'':'<p class="fine">The brief records your intent. Your drawing and settings determine the browser rendering.</p>'}
   </div>
   
   ${promptDriven()||last||f.feedback||f.separateNote?`<div class="field proposal-feedback">
     ${s.parent&&last?'<label for="feedback">Revision instructions for '+idFor(s.drafts.indexOf(last))+' <span class="muted" id="feedback-optional">Optional</span></label>':instructionHelp('feedback')}
     <p class="fine" id="feedback-effect">${promptDriven()?'These instructions are sent with the prompt. They do not replace it or redraw the guide.':'The browser uses the drawing and settings. This text is saved with your project.'}</p>
     <textarea rows="2" maxlength="240" id="feedback" aria-describedby="feedback-optional feedback-effect">${esc(f.feedback)}</textarea>
     ${last?sub('copy-note','Select notes for this revision'):''}
   </div>`:''}
   <div class="actions render-actions">${call('render',label)}</div>
   <details id="advanced" class="render-help-group"${drawer?' open':''}><summary>Rendering settings</summary>
    <p class="fine">These settings affect the next draft. Change them before you render.</p>
    ${controls}
   </details>`;
 const backdrop=actionWithHelp('ghost','reference behind sketch','Show or hide a faint copy of the reference behind the sketch. This changes only the view. The render still uses the same reference and settings.');
 const redraw=canRequestLayout()?actionWithHelp('detail','Redraw with Gemini','Request another sketch for this composition using its reference, prompt and additional instructions. Confirming uses one Gemini proposal request. Review the result before replacing your current sketch. Use Undo to restore your previous drawing.'):'';
 const tools='<div id="drawing-tools"><div class="guide-grid guide-presets">'+redraw+backdrop+'</div>'+guideTools(p,ref)+'</div>';
 return spread('compose',sub('alternatives',s.ps?'Return to proposals':'Return to study'),art(ref.src,ref.label)+editor(true),tools,fields,guidanceHeader())
}
function draftRecord(d,ref,id,i){
 const prefix='draft-'+i+'-';
 const local=d.mode==='color',edit=d.localEdit;
 const rows=[];
 const add=(label,value,description)=>{
   if(value==null||value==='')return;
   const key=prefix+'fact-'+rows.length;
   rows.push(`<div class="draft-fact"><dt><span>${esc(label)}</span>${helpControl(key,'About '+label.toLowerCase())}</dt><dd>${esc(value)}</dd><dd class="draft-explanation">${helpText(key,description)}</dd></div>`);
 };
 const share=n=>n>0&&n<.1?'<0.1%':n.toFixed(1)+'%';
 if(local){
   add('Starting draft',nameFor(s,d.parent||ref),'This is the draft you edited. The starting version remains in this record. No new image was rendered.');
   const type={tone:'Adjusted lightness and color',color:'Applied a color accent',restore:'Restored part of an earlier draft'}[edit?.kind]||d.model;
   add('Local edit',type,edit?.kind==='tone'?'The selected pixels were adjusted in CIELAB, a color space that separates lightness from color. The original brush marks and layout stay in place.':edit?.kind==='restore'?'The selected pixels were copied from the preceding version. The rest of the starting draft stayed intact.':edit?.kind==='color'?'A single color was blended into the selected area. Opacity controls how much of the original color remains.':'This change was made directly to the selected pixels, without generating a new composition.');
   if(edit?.selected&&edit.width&&edit.height)add('Selected area',share(100*edit.selected/(edit.width*edit.height))+' of the draft','This is the area you marked. Some selected pixels may keep their original color. View applied mask shows the selection in white.');
   if(edit?.kind==='tone'){
    const signed=n=>(n>0?'+':'')+n;
    add('Lightness change',signed(edit.lightness)+' L*','L* measures lightness from 0 (black) to 100 (white). A negative setting darkens the selection. A positive setting lightens it. This is the slider setting, not the final average.');
    add('Color intensity change',signed(edit.chroma)+'%','Color intensity is also called chroma. Positive values make colors more vivid. Negative values bring them closer to gray.');
    add('Hue shift',signed(edit.hue)+'°','This rotates the selected colors around the color wheel. The sign gives the direction and the number gives the angle. Zero keeps the original hues.');
   }
   if(edit?.kind==='color'){
    add('Accent color',edit.color,'This color was blended into the selection. The six characters after the number sign identify the exact color.');
    add('Opacity',edit.opacity+'%','At 100% the accent replaces the underlying color. Lower values let more of the starting draft show through.');
   }
 }else{
   add('Reference image',nameFor(s,ref),'This image was selected when making this draft. The reference strength below determines how much it influenced the result. Switching the image on the left only changes the comparison.');
   if(d.parent&&d.parent!==ref)add('Starting draft',nameFor(s,d.parent),'This earlier draft was the starting point for the revision. The reference image can be different.');
   add('Rendering method',d.model?.replace(/\s+·\s+/g,', '),'This identifies the tool or model that produced this draft. These values describe the saved result. Edit the composition to change settings for a new draft.');
   const key={
    Seed:['Random seed','The number that sets the starting pattern of noise. Keep it fixed to compare changes to one setting. Change it to try another variation.'],
    'IP-Adapter':['Reference influence','IP-Adapter uses a reference image to guide appearance, including color and texture. Off means the model received no visual cues through this setting. The prompt and line guide can still affect the result.'],
    ControlNet:['Line guidance','ControlNet uses edges to guide shape and placement. A higher value follows the guide more closely. Off leaves the model free to place shapes without those edges.'],
    'Edge source':['Source of outlines','Drawing uses the edited sketch. Rendering reference uses the edges of the selected image instead. The source only affects the result when line guidance is on.'],
    LoRA:['Personal style influence','The personal LoRA is an optional model trained on examples of the artist’s work. Higher settings give its learned visual patterns more influence. Off leaves it out.'],
    'Checkpoint updates':['LoRA training version','A checkpoint stores the model after a number of training updates. Each update adjusts the model once. A later version may work differently and does not guarantee a closer match.'],
    'Sampling steps':['Rendering steps','How many steps the renderer used to turn noise into a draft. More steps usually take longer.'],
    CFG:['Prompt guidance','How strongly the model followed the text prompt. A higher value generally favors closer adherence to the wording.'],
    Reference:['Reference influence','How much the draft draws on the reference image. A lower setting allows more variation.'],
    'Line guidance':['Line guidance','How strongly the drawing guided the position and outline of shapes.'],
    Variation:['Variation','The amount of change allowed in this version.'],
    Emphasis:['Visual emphasis','The selected priority for the composition, such as open space or lighter values.']
   };
   const fields=fieldsFor(d);
   for(const [k,v] of fields){
    if(k==='Checkpoint updates'&&fields.some(([n,v])=>n==='LoRA'&&(v===0||/^Off/.test(v))))continue;
    const [title,info]=key[k]||[k,'The value used when making this draft.'];
    add(title,v,info);
   }
 }
 if(d.stats&&d.appliedMask){
  const stats=d.stats,r=stats.readings;
  add('Changed pixels',stats.changed.toLocaleString('en-US'),'Pixels whose red, green or blue values changed relative to the starting draft.');
  add('Changes outside the selection',stats.exteriorChanged.toLocaleString('en-US')+' of '+stats.exterior.toLocaleString('en-US')+' pixels','Zero means every pixel outside the selection kept its original color.');
  if(r){
   const range=(a,b)=>a.toFixed(2)+' to '+b.toFixed(2);
   add('Average lightness',range(r.lBefore,r.lAfter),'Measured before and after editing inside the selection. A higher L* means a lighter area.');
   add('Average color intensity',range(r.cBefore,r.cAfter),'Average chroma in this selection before and after editing. Higher values indicate more vivid colors.');
   add('Average color difference',r.deltaE.toFixed(2),'The mean color distance (ΔE76) between corresponding pixels in the selection. A value of zero means identical colors.');
  }
 }
 if(!local){
  add('Original proposal',d.plan.title,'The starting idea for this composition. Your classification and decision are recorded separately.');
  add('Proposed direction',direction((d.basePlan||d.plan).direction)+' exploration','Vertical exploration preserves the roles of visual elements. Horizontal exploration changes their roles. This is the proposal’s direction, which can differ from your interpretation.');
  if(!['color','browser','hybrid'].includes(d.mode)){
   add('Rendering prompt',d.plan.prompt,'The main text used to render this draft. The prompt can be edited for a future version.');
   add('Additional instructions',d.params?.feedback,'Your extra directions were sent with the main prompt. They did not replace it.');
  }
 }
 const colors=d.metrics?.palette||[];
 return `<div class="review-receipt">
  <dl class="draft-facts">${rows.join('')}</dl>
  ${!local&&['studio','guided'].includes(d.mode)&&(d.record?.reference??d.params?.reference)===0?'<p class="fine">Reference influence was off. The reference did not guide color or style through IP-Adapter.</p>':''}
  ${colors.length?`<div class="draft-colors">
   <div class="draft-colors-title"><h3>Representative colors in ${esc(id)}</h3>${helpControl(prefix+'palette','About representative colors')}</div>
   ${helpText(prefix+'palette','The workbench groups similar pixels across this entire draft, ranks the groups by area and shows up to six distinct colors. The swatches have equal widths. To measure coverage, open Compare drafts and choose Compare colors.')}
   <div class="palette" role="img" aria-label="${esc(colors.map(c=>c.name+' '+c.hex).join(', '))}">${colors.map(c=>/^#[0-9a-f]{6}$/i.test(c.hex)?'<span style="background:'+c.hex+'" title="'+esc(c.name+' '+c.hex)+'"></span>':'').join('')}</div>
   <p class="fine">These colors summarize the whole draft, ordered from most to least common. Swatch widths do not show area.</p></div>`:''}

 </div>`;
}
function stageDecision(field,value){
 const d=selected();
 const edit=d.reviewDraft??={};
 if(value===d[field])delete edit[field];
 else edit[field]=value;
 if(!Object.keys(edit).length)delete d.reviewDraft;
}
function reviewPage(){
 const current=selected(),ref=origin(s,current),id=idFor(s.current);
 const d=current.reviewDraft?{...current,...current.reviewDraft}:current;
 const items=[...figures(s).filter(x=>x.id!==d.id),{id:'guide',label:'Composition guide',src:d.guide}];
 const pair=items.find(x=>x.id===compare)||items.find(x=>x.id===ref);
 const comparison=`<select aria-label="Compare draft with" id="compare">${items.map(x=>`<option value="${x.id}"${select(x.id,pair.id)}>${esc(x.label)}</option>`).join('')}</select>`;
 const followUp=!d.mask&&scopeAfter(d);
 const pairs=followUp?.groups?.length;
 const selectionHint=followUp?`<div class="scope-recommendation">
   <h3>Suggested selection</h3>
   <p class="fine">${pairs?'The workbench identified '+pairs+(pairs===1?' pair':' pairs')+' of revised strokes in your drawing.':'The workbench located the revised paths in your drawing.'} Preview the selection to check how closely it follows the rendered marks.</p>
   ${btn('refine-paths','Preview suggested selection')}
 </div>`:'';
 const renderOptions=reviewTools(current)+targetControlsForReview(current);
 const revising=d.choice==='Revise',stroke=revising&&strokeGoal(d);
 const decisionHelp=revising?'Choose Regional revision to edit an area, or describe a change to get a suggested approach.':
   d.choice==='Keep'?(d.reviewDraft?.choice?'Save your decision to mark this draft as accepted.':'Accepted. This draft stays in Process record.'):
   d.choice==='Set aside'?(d.reviewDraft?.choice?'Save your decision to mark this draft as rejected.':'Rejected. This draft remains in Process record.'):
   'Choose Revise to edit an area, change the composition or get a suggestion.';
 const fields=`<h2>Review ${id.toLowerCase()}</h2>
   <p class="lead">Compare the images, then select Save decision to update the process record.</p>
   ${d.pendingInstruction&&!d.followUp?`<div class="field pending-revision"><h3>Next revision instruction</h3><p>${esc(d.pendingInstruction)}</p>${btn('review-pending','Review this instruction')}</div>`:''}
   <div class="field">
     <h3 id="classification">Your interpretation</h3>
     <p class="fine">Choose <b>Vertical</b> if forms kept their roles or <b>Horizontal</b> if their roles changed. Your reading can differ from the proposal.</p>
     <div class="group" role="group" aria-labelledby="classification">
       ${[['V','Vertical'],['H','Horizontal'],['?','Unclassified']].map(([k,t])=>`<button data-read="${k}" aria-pressed="${d.reading===k}">${t}</button>`).join('')}
     </div>
   </div>
   <div class="field">
     <h3 id="decision">Your decision</h3>
     <div class="group" role="group" aria-labelledby="decision">
       ${[['Keep','Accept'],['Revise','Revise'],['Set aside','Reject']].map(([k,t])=>`<button data-verdict="${k}" aria-pressed="${d.choice===k}">${t}</button>`).join('')}
     </div>
     <p class="fine decision-help" role="status">${decisionHelp}</p>
   </div>
   ${revising?revisionControls(d,stroke,selectionHint):''}
   ${d.choice||d.reason||d.retain?`<section class="decision-notes">
    <h3>Decision notes <span class="muted">Optional</span></h3>
    <div class="field"><label for="reason">Reason for your decision</label>
     <textarea id="reason" maxlength="600" rows="3" placeholder="The open center separates the two groups of forms.">${esc(d.reason)}</textarea></div>
    <div class="field"><label for="retain">Elements to preserve</label>
     <textarea id="retain" maxlength="240" rows="3" placeholder="The spacing between the two groups.">${esc(d.retain)}</textarea></div>
    <p class="fine">These notes go into Process record and do not change the image.</p>
   </section>`:''}
   <div class="review-save"><button type="button" class="primary" data-do="save-decision" ${d.choice||d.reading!=='?'||d.reviewDraft?'':'disabled'}>Save decision</button>
    <p class="fine" id="decision-status" role="status">${d.reviewDraft?'Unsaved changes. Select Save decision to update the record.':d.choice==='Revise'?'Save your notes and continue editing.':d.choice||d.reading!=='?'?'Save and view this draft in Process record.':'Choose a classification or decision first.'}</p></div>`;
 const versionChoice=s.drafts.length>1?`<select aria-label="Draft to review" id="review-version">${s.drafts.map((v,i)=>'<option value="'+i+'"'+(i===s.current?' selected':'')+'>'+idFor(i)+'</option>').join('')}</select>`:'';
 const plates=art(pair.src,pair.label,comparison)+art(d.image,id,versionChoice);
 return spread('review','',plates,renderOptions,fields)
}
function paintPage(){
 if(!s)return;
 $('comfy').textContent=methods[mode];toast();
 const home=isEntry&&!layer;
 trackView(home);
 $('credit').hidden=!home;
 $('start-page').hidden=home;
 const last=paused[lastDesk];
 $('resume-actions').hidden=!home||!last;
 if(home&&last){
   const view=last.layer==='archive'?'Process record':last.layer?'Contrast comparison':names[last.s.stage];
   $('resume-last').querySelector('small').innerHTML='<em>'+esc(last.s.name)+'</em><span>Last viewed in '+esc(view==='Process record'?'Process record':view==='Contrast comparison'?'the contrast comparison':view)+'</span>';
   $('resume-project').hidden=lastDesk==='project'||!paused.project;
   if(!$('resume-project').hidden)$('resume-project').textContent='Resume your upload, '+paused.project.s.name;
 }
 $('welcome').hidden=!home;
 $('work').hidden=home;
 document.querySelector('nav').hidden=isEntry;
 $('save-session').hidden=isEntry||!!s.st?.pending;
 $('trail').hidden=true;
 plateSize.disconnect();
 if(isEntry){
   $('trail').replaceChildren();
   if(home)$('work').replaceChildren();
   else{
     $html('work',sampleGallery());
     setupGallery(document.querySelector('.sample-gallery'),examples,sampleIndex,i=>{sampleIndex=i});
   }
   return;
 }
 all('[data-stage]').forEach((el,k)=>{el.disabled=!([true,!!s.ps,!!s.plan,!!s.drafts.length,!!s.st?.source][k]);el.setAttribute('aria-current',(layer==='archive'?k===4:layer&&returnLayer==='archive'?k===4:s.stage===k)?'step':'false')});
 $html('work',layer==='archive'?processRecord(s,draftRecord,recordInstruction,savedDecision):layer?compareView(s,filters,'Back to '+(returnLayer==='archive'?'process record':names[s.stage].toLowerCase()),s.stage===3):[firstPage,directionPanel,composePage,reviewPage][s.stage]());
 connectionNotice();
 const board=document.querySelector('.plates');
 if(board){
   board.classList.toggle('portrait',s.st.width<s.st.height*.76);
   let aspect=s.st.width/s.st.height;
   if(s.stage===1&&$('drawing')){
     // Size the preview against the larger aspect ratio, keeping both works intact.
     const [w,h]=drawingSize(previewDrawing(),s.st);
     aspect=Math.max(aspect,w/h);
   }
   board.style.setProperty('--ratio',aspect);
   setupDrawing();
   if($('drawing'))plateSize.observe($('drawing').closest('.drawing'));
   updateDependencies();
 }
 $('trail').replaceChildren();
}
function showPage(){
 paintPage();window.scrollTo(0,0)
}
function stage(n){if(n===4){openArchive();return}layer='';s.stage=n;showPage()}
let savedDecision='';
function recordInstruction(d,i){
 const current=d.ruleDraft||d.rule||{};
 const controls=[['condition','When to apply it','When two areas of color overlap'],['preserve','What to preserve','Keep the lower color visible'],['exception','When to make an exception','When the top shape should be opaque']];
 return `<section class="log-instruction"><h3>Instruction for a future draft <span class="muted">Optional</span></h3>
  <p class="fine">Describe a choice you want to repeat. To use it, add the saved instruction to a prompt in Compose.</p>
  ${controls.map(([key,label,example])=>`<label class="field">${label}<textarea data-rule-field="${key}" maxlength="140" rows="2" placeholder="${example}">${esc(current[key]||'')}</textarea></label>`).join('')}
  <button class="primary" data-do="note-rule">Save instruction</button>
  <p class="fine" id="instruction-state" role="status">${d.ruleDraft?'Unsaved changes to this instruction.':d.rule?'Saved for use in Compose.':''}</p>
 </section>`
}
function saveInstruction(){
 const d=selected(),fields=all('[data-rule-field]');
 const empty=fields.find(el=>!el.value.trim());
 if(empty){$('instruction-state').textContent='Complete all three fields to save this instruction.';empty.focus();return}
 d.rule=readRule({sha:d.sha,...Object.fromEntries(fields.map(el=>[el.dataset.ruleField,el.value]))});
 delete d.ruleDraft;
 const copy=document.querySelector('.log-print-copy');
 if(copy&&d.rule){
  const label=document.createElement('b'),body=document.createElement('p');
  label.textContent='Instruction saved for later';
  body.textContent=ruleText(d.rule);
  copy.replaceChildren(label,body);
 }
 $('instruction-state').textContent='Instruction saved. You can now use it in Compose or choose Export.';
}
function saveDecision(){
 const d=selected(),id=idFor(s.current);
 if(!d)return;
 const edit=d.reviewDraft||{};
 for(const key of ['reason','retain'])if(edit[key]!=null)d[key]=edit[key];
 for(const key of ['reading','choice'])if(edit[key]!=null)recordChange(d,key,edit[key]);
 delete d.reviewDraft;
 const result=d.choice?decision(d.choice):d.reading==='V'?'Vertical exploration':d.reading==='H'?'Horizontal exploration':'Unclassified';
 savedDecision=id+' saved to this project. '+result+'.';
 if(d.choice==='Revise'){
  $('decision-status').textContent=savedDecision+' Continue with the revision tools above.';
  savedDecision='';return;
 }
 openArchive();
 document.querySelector('.log-confirmation')?.focus({preventScroll:true});
 savedDecision='';
}
function openArchive(){
 for(const d of s.drafts)d.infoViewed=true;
 layer='archive';showPage();
}

function showMeasurements(open){
 $('show-method').setAttribute('aria-expanded',String(open));
 $('measurements').hidden=!open;
}
function refresh(id){
 const pos=window.scrollY,methodOpen=$('measurements')&&!$('measurements').hidden;
 const scales=$('scale-guide')&&!$('scale-guide').hidden;
 paintPage();
 if(scales&&$('scale-guide')){$('scale-guide').hidden=false;$('scale-info').setAttribute('aria-expanded','true')}
 if(methodOpen&&$('measurements'))showMeasurements(true);
 window.scrollTo(0,pos);
 if(id)$(id)?.focus({preventScroll:true})
}
function download(name,data,mime='application/json'){
 const a=document.createElement('a'),url=mime?URL.createObjectURL(new Blob([mime==='application/json'?JSON.stringify(data):data],{type:mime})):data;
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 if(mime)setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function saveImage(name,img){
 download(name+'.'+(img.startsWith('data:image/png')?'png':img.startsWith('data:image/webp')?'webp':'jpg'),img,'')
}
function toPlan(p){
 const clean=structuredClone(p);if(clean.title==='Build an arcade')clean.form='arcade';return clean
}
const editId=()=>s.parent?'r'+s.parent:'p'+s.idx;
function remember(){
 if(s.plan)s.edits[editId()]={plan:structuredClone(s.plan),settings:structuredClone(s.settings)};
}
function prepareEdit(d=null){
 const id=d?.id||null;
 if(s.plan&&s.parent===id){if(d)s.plan.direction=d.reading==='?'?d.plan.direction:d.reading;return}
 remember();s.parent=id;
 const existing=s.edits[editId()];
 if(existing){s.plan=structuredClone(existing.plan);s.settings=structuredClone(existing.settings)}
 else if(d){s.plan=structuredClone(d.plan);s.settings={...d.params,pixelId:undefined,targetMode:'none',refId:d.id,usePrevious:true,feedback:d.next}}
 else Object.assign(s,newProposalEdit());
 if(d)s.plan.direction=d.reading==='?'?d.plan.direction:d.reading;
 if(d&&d.next&&!s.settings.feedback&&!s.settings.separateNote&&!s.plan.promptRevision)s.settings.feedback=d.next;
 if(!onGPU()){s.settings.reference=clamp(s.settings.reference);s.settings.structure=clamp(s.settings.structure)}
 undo=[];pen=false;drawer=false;ghost=true
}
function edit(d=null){prepareEdit(d);stage(2)}
function priorEvidence(d){
 if(!d?.plan?.prompt?.trim()||mode!=='studio')return;
 const version=studies(s).find(t=>t.id===(d.studyId||'flat'));
 if(version)return {anchor:version.flat,priorPrompt:d.plan.prompt};
}
async function nextPlans(fresh=false,from=null,intent=s.intent,independent=false,renderFromStudy=false,reading='',later=''){
 if(!fresh&&!from&&intent===s.intent&&sameSketches()){stage(1);return}
 if((s.rounds?.length||0)>=80)return toast('Save your project before starting a new series.');
 if(from&&mode==='studio'&&!access.revisionPlans)return toast('Gemini draft analysis is unavailable. Check the connection in Settings. No draft was sent.');
 const prior=priorEvidence(from);
 if(prior&&reading)prior.observation=reading;
 const copy=(prior?'Send the original painting, the color study used for '+nameFor(s,from.id)+', that draft and its rendering prompt':'Send the original painting and '+(from?nameFor(s,from.id):'the current color study'))+
  (intent?' with these instructions to Gemini. “'+intent+'”':' to Gemini without your notes or priorities.')+
  (prior?.observation?' Include this earlier observation. “'+prior.observation+'”':'')+
  (localReading()&&!independent?' The workbench includes a short description of the visual relationships to examine.':'')+
  ' Gemini will analyze the images and suggest two compositions for vertical exploration and two for horizontal exploration. No draft will be rendered.'+(mode==='studio'?'':' This uses one request on your own Google project.');
 if(usesAI()&&!await flyout(from?'Review the draft and propose revisions':'Review before sending to Gemini',copy))return;
 await run('Preparing vertical and horizontal proposals',async()=>{
  const input=from?{...s.st,flat:from.image,measured:from.metrics}:s.st;
  const options={mode,key,revision:!!from,prior,guidedEdits:access.guidedEdits};
  const ps=localReading()&&!independent?await adaptiveProposals(input,intent,options,from?'':currentStudyNote()):await propose(input,intent,options);
  noteProposalUse();remember();stashRound(s);
  s.ps={...ps,intent,mode,renderFromStudy,from:from?.id,studyId:active(s),independent,savedIntent:s.intent,
   revisionContext:revisionContext(from,intent),pendingInstruction:later};
  ghost=true;stage(1)
 });
}
// Keep the review that existed when this branch was made. A later edit to a
// source draft must not rewrite the intention of an earlier child. This
// snapshot is local documentation and never enters the renderer settings.
function revisionContext(d,instruction){
 if(!d?.sha||!instruction?.trim()&&!d.reason?.trim()&&!d.retain?.trim())return;
 return {sourceId:d.id,sourceSha:d.sha,instruction:(instruction||'').trim().slice(0,360),
   reason:(d.reason||'').trim().slice(0,600),preserve:(d.retain||'').trim().slice(0,600)};
}
async function checkRegionalService(){
 if(busy)return false;
 let available=false;
 await run('Checking the renderer',async()=>{
   let fresh=await availability();
   // A cold renderer can take longer than the initial capability read.
   // This second check contains no artwork and does not start a render.
   if(fresh.cloud&&!fresh.maskedRevision)fresh=await availability();
   if(fresh.cloud)access=fresh;
   available=!!(fresh.cloud&&fresh.maskedRevision);
   if(available)refresh();else updateScope();
 });
 toast(available?'The renderer is ready. Review the selection before rendering.':'The renderer could not confirm support for a selected area. No image was sent. Save your project or check again later.');
 return available;
}
async function createDraft(){
 if(s.drafts.length>=80)return toast('Save your project before starting a new series. A project can contain up to 80 drafts.');
 if(!s.plan.paths.length)return toast('Restore the previous guide with Undo or return to the proposals to select a sketch.');
 const context=parentDraft(),base=pixelBase(),mask=s.settings.whole?null:base?.mask;
 if(base!==context&&!mask&&!base?.targets?.length)return toast('Choose a draft with a saved selection.');
 if(onGPU()&&!access.maskedRevision&&(mask||base?.targets?.length&&['text','anchored'].includes(s.settings.targetMode))){
   // Refresh capabilities only. A successful check still requires consent
   // in the normal render dialog. Never retry an earlier generation.
   if(!await checkRegionalService())return;
 }
 if(base!==context&&!mask&&!(onGPU()&&access.maskedRevision&&['text','anchored'].includes(s.settings.targetMode)))return toast('Select a regional color test or choose a draft with a redraw selection.');
 const useTargets=!!(base?.targets?.length&&onGPU()&&access.maskedRevision&&['text','anchored'].includes(s.settings.targetMode));
 const targetText=useTargets?' Target colors '+base.targets.map(t=>t.color).join(', ')+'.':'';
 if(targetText.length+s.plan.prompt.length>540)return toast('Shorten the prompt to leave room for your color targets.');
 if(onGPU()){
   if(s.settings.edgeSource==='reference'&&!access.edgeSources?.includes('reference'))return toast('This renderer cannot extract edges from the reference. Choose the edited drawing to continue.');
   if(s.settings.adapterStep===1300&&!access.adapterSteps?.includes(1300))return toast('The selected checkpoint is unavailable. Select a supported checkpoint before rendering.');
   if(!s.plan.prompt.trim())return toast('Describe your composition in the image prompt.');
   if(!Number.isInteger(s.settings.seed)||s.settings.seed<0||s.settings.seed>2147483647)return toast('Choose a whole seed number from 0 to 2147483647.');
   const {note='',offerGuide=false}=mask||useTargets?{}:await preflightGuide();
   const basis=base&&base!==context?'Use the selection and pixels from '+nameFor(s,base.id)+' with the instructions for '+nameFor(s,context.id)+'. ':'';
   const extras=useTargets?'Include the mask, target colors and '+(s.settings.targetMode==='anchored'?'draft with swatches':'original draft')+'. ':mask&&access.maskedRevision?'Include the draft and selection mask. ':'';
   const inputs='Send the reference image, guide, prompt, additional instructions and settings to ComfyUI on Modal. ';
   const options=offerGuide?{label:'Render with this guide',alternate:'Redraw with Gemini'}:{};
   const paletteNote=s.settings.reference===0?'Reference influence is off. This draft may use different colors and a different style. ':'';
   const choice=await flyout('Render this composition',paletteNote+note+basis+inputs+extras+'The first render may take a minute.','ComfyUI','render',options);
   // A separate guide request has its own consent and never queues a render.
   if(choice==='alternate'){await detailedDrawing();return}
   if(!choice)return;
 }
 if(mode==='gemini'&&!await flyout('Render a new image','Send the original, current reference, edited line drawing, prompt and revision directly to Google. This is one paid '+imageModel+' image request on your API project.'))return;
 const ref=referenceChoice(),parent=base?.id||null;
 const params={...structuredClone(s.settings),pixelId:base?.id,refId:ref.id,usePrevious:ref.id===parent},plan=structuredClone(s.plan);
 if(!onGPU()){delete params.adapterStep;delete params.edgeSource}
 if(!useTargets)params.targetMode='none';
 const previous=ref.src,review=s.parent?revisionContext(context,context?.next||(!s.settings.separateNote&&s.settings.feedback)||base?.maskRecord?.instruction):s.ps?.revisionContext;
 await run(onGPU()?'Rendering with ComfyUI':'Rendering the edited composition',async()=>{
 const targets=useTargets?await prepareTargets(base.image,base.targets):null;
 const region=targets?.mask||mask;
 const masked=region&&onGPU()&&access.maskedRevision?{mask:region,parentImage:targets&&params.targetMode==='anchored'?targets.anchored:base.image}:{};
 if(useTargets)plan.prompt+=targetText;
 const savedGuide=onGPU()&&plan.archiveKey?await archiveGuide(plan):null;
 let draft;
 try{draft=await render(s.st,plan,{...params,previous,savedGuide,...masked},{mode,key})}
 catch(err){
   const details=['Reference '+nameFor(s,ref.id),'seed '+params.seed,'structure '+params.structure,'reference strength '+params.reference,
    'LoRA '+(params.lora?params.lora+' at step '+(params.adapterStep||120):'off'),'edge source '+(params.edgeSource||'guide'),
    'base '+(base?nameFor(s,base.id):'none'),region?'mask '+await fingerprint(region):'full composition',
    useTargets?'target condition '+params.targetMode:'','Prompt '+plan.prompt,params.feedback&&'Revision '+params.feedback];
   (s.entries??=[]).push({stage:'Rendering attempt without a draft',text:details.filter(Boolean).join('. '),created:new Date().toISOString()});
   throw err;
 }
 const id=crypto.randomUUID(),ancestor=s.parent?context:null;
 const basePlan=ancestor?ancestor.basePlan:structuredClone(previewPlan(s.idx));
 if(region){
   const merged=await composite(base.image,draft.image,region,{feathered:draft.record?.masked===true});
   draft.action=draft.record?.masked?'Masked generation with exterior verification.':'Composited the rendered draft inside the selected area.';
   draft.appliedMask=region;
   if(useTargets)draft.appliedTargets=structuredClone(base.targets);
   Object.assign(draft,merged);draft.metrics=read(await bitmap(draft.image));
   if(draft.record){draft.record.rendererOutputSha=draft.record.outputSha;delete draft.record.outputSha}
 }
 const map=analyze(await bitmap(draft.image));
 const sha=await fingerprint(draft.image);
 if(base){
  draft.scope=guideScope(plan,base,s.parent===base.id);
  if(useTargets)await attachTargets(draft,base,sha,params.targetMode,targets);
  if(region&&!useTargets&&base.maskRecord)await attachRegion(draft,base,base.maskRecord,sha);
 }
 s.drafts.push({...draft,sha,id,parent,feedbackSource:context?.id,revisionContext:review,pendingInstruction:(s.parent?context?.followUp:s.ps?.pendingInstruction)||'',plan,basePlan,params,mode,map,retain:'',studyId:active(s),proposalSource:ancestor?.proposalSource||sourceLabel(s.ps),intent:ancestor?.intent??s.ps?.intent??'',reading:'?',next:'',reason:'',choice:'',created:new Date().toISOString()});
 s.current=s.drafts.length-1;compare=region?parent:origin(s,selected());stage(3);
 if(onGPU()){access=await availability();connectionNotice()}
 })
}
// Rerun from immutable draft inputs. Never inherit later notes, selections, or the live editor.
async function runComparison(d,field,value,label,dialog,request){
 if(s.drafts.length>=80)throw Error('This project already contains 80 drafts.');
 const ref=figures(s).find(x=>x.id===d.params.refId),version=studies(s).find(x=>x.id===(d.studyId||'flat'));
 const base=s.drafts.find(x=>x.id===d.parent);
 if(!ref||!version||d.appliedMask&&!base)throw Error('This draft lacks the original rendering inputs.');
 const change=field==='edgeSource'?'Edge source changed to the '+(value==='reference'?'rendering reference':'edited drawing'):label+' from '+d.params[field]+' to '+value;
 if(onGPU()&&!await flyout('Render one comparison',change+'. Send the same reference, drawing, prompt, revision text and all remaining settings'+(d.appliedMask?', base pixels and selection':'')+' to ComfyUI on Modal. This uses one render.','ComfyUI'))return false;
 dialog.close();
 await run('Rendering the comparison',async()=>{
   const params=structuredClone(d.params);params[field]=value;
   const flat=await bitmap(version.flat);
   const st={...s.st,flat:version.flat,width:flat.width,height:flat.height,measured:read(flat)};
   const inputs={...params,previous:ref.src,savedGuide:d.guide};
   if(d.appliedMask&&onGPU()){
     inputs.mask=d.appliedMask;
     inputs.parentImage=params.targetMode==='anchored'?(await prepareTargets(base.image,d.appliedTargets)).anchored:base.image;
   }
   const plan=structuredClone(d.plan),draft=await render(st,plan,inputs,{mode,key});
   if(d.appliedMask){
     const merged=await composite(base.image,draft.image,d.appliedMask,{feathered:draft.record?.masked===true});
     draft.appliedMask=d.appliedMask;
     if(d.appliedTargets?.length)draft.appliedTargets=structuredClone(d.appliedTargets);
     Object.assign(draft,merged);draft.metrics=read(await bitmap(draft.image));
     if(draft.record){draft.record.rendererOutputSha=draft.record.outputSha;delete draft.record.outputSha}
   }
   const warning=comparisonNotice(d.record,draft.record,field,value);
   const id=crypto.randomUUID(),sha=await fingerprint(draft.image);
   if(draft.appliedTargets?.length)await attachTargets(draft,base,sha,params.targetMode);
   if(d.appliedMask&&d.localEdit)await attachRegion(draft,base,d.localEdit,sha);
   if(d.scope)draft.scope=structuredClone(d.scope);
   const action='Compared with '+nameFor(s,d.id)+'. '+change+'.'+warning;
   s.drafts.push({...draft,id,sha,parent:d.parent,feedbackSource:request?d.id:d.feedbackSource,revisionContext:request?revisionContext(d,request.instruction):d.revisionContext,pendingInstruction:request?request.after||'':d.pendingInstruction,
     plan,basePlan:d.basePlan,params,mode,map:analyze(await bitmap(draft.image)),
     studyId:d.studyId,proposalSource:d.proposalSource,intent:d.intent,action,
     controlled:{sourceId:d.id,field},reading:'?',choice:'',reason:'',retain:'',next:'',created:new Date().toISOString()});
   s.current=s.drafts.length-1;compare=d.id;stage(3);
   if(onGPU()){access=await availability();connectionNotice()}
   if(warning)toast('Check this comparison before interpreting it.'+warning);
 });
}
async function restoreSession(file){
 if(!file)return;
 if(file.size>320*1024*1024)throw Error('This project file exceeds 320 MB.');
 let v;try{v=JSON.parse(await file.text())}catch{throw Error('Choose the .json file you downloaded with Save project.')}
 const bad=()=>{throw Error('Choose a complete project file (.json). A decision record cannot be reopened for editing.')};
 if(v?.format!=='authorship-session-1'||!v.session?.st||!Array.isArray(v.session.drafts))bad();
 const q=v.session;
 const check=async img=>{if(!safeImage(img))bad();return await bitmap(img)};
 const img=await check(q.st.flat);await check(q.st.source);
 const next=blank(String(q.name).slice(0,90),{source:q.st.source,flat:q.st.flat,width:img.width,height:img.height,measured:read(img),model:String(q.st.model).slice(0,50)});
 next.intent=String(q.intent||'').slice(0,360);
 const short=(v,n=2400)=>String(v??'').slice(0,n);
 const studyId=value=>value==='flat'||/^flat(?:[2-9]|1[0-6])$/.test(value)?value:'flat';
 const isHex=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
 next.swatches=Array.isArray(q.swatches)?q.swatches.filter(isHex).slice(0,8):[];
 next.swatchSources={};
 for(const hex of next.swatches){
  const src=q.swatchSources?.[hex.toUpperCase()];
  if(typeof src==='string'&&/^(Original painting|Custom color|(Color study|Adjusted study|Unadjusted study) ([1-9]|1[0-6]))$/.test(src))
   next.swatchSources[hex.toUpperCase()]=src;
 }
 next.studyId=studyId(q.studyId);next.description=short(q.description);next.prior=q.prior?studyId(q.prior):undefined;
 next.entries=(Array.isArray(q.entries)?q.entries:[]).slice(0,600).map(v=>({stage:short(v.stage,80),text:short(v.text),created:short(v.created,60)}));
 next.otherStudies=[];
 if(q.otherStudies&&!Array.isArray(q.otherStudies)||q.otherStudies?.length>15)bad();
 for(const item of q.otherStudies||[]){
  const id=studyId(item.id);
  if(id===next.studyId||next.otherStudies.some(x=>x.id===id))bad();
  next.otherStudies.push({id,description:short(item.description),model:short(item.model,80),prior:item.prior?studyId(item.prior):undefined,flat:item.flat,flatMap:analyze(await check(item.flat))});
 }
 const refIds=new Set(['source',...studies(next).map(x=>x.id)]);
 for(let j=1;j<=next.otherStudies.length+1;j++)if(!refIds.has(j===1?'flat':'flat'+j))bad();
 next.studyRevisions=importedRevisions(q.studyRevisions,studies(next));
 function readRevisionContext(link,id){
   const source=next.drafts.find(v=>v.id===link?.sourceId);
   if(!source||source.id!==id||source.sha!==link.sourceSha||
      !['instruction','reason','preserve'].every(k=>typeof link[k]==='string'&&link[k].length<=(k==='instruction'?360:600))||![link.instruction,link.reason,link.preserve].some(t=>t.trim()))bad();
   return {sourceId:source.id,sourceSha:source.sha,instruction:link.instruction,reason:link.reason,preserve:link.preserve};
 }
 function readSet(p){
  if(p.from&&!next.drafts.some(d=>d.id===p.from)||!refIds.has(studyId(p.studyId)))bad();
  return {...checkPlans(p),analysisRequest:short(p.analysisRequest,360),...(!p.from&&['browser','guided'].includes(p.mode)&&p.layoutAction&&p.layoutAction===layoutInstruction(short(p.intent,360))?{layoutAction:p.layoutAction}:{}),revisionContext:p.revisionContext!=null?readRevisionContext(p.revisionContext,p.from):undefined,
    pendingInstruction:short(p.pendingInstruction,240),archivedLotus:p.mode==='saved'&&p.archivedLotus===true,renderFromStudy:p.renderFromStudy===true,model:short(p.model,70),intent:short(p.intent,360),mode:short(p.mode,50),studyId:studyId(p.studyId),from:p.from||undefined,independent:!!p.independent,savedIntent:short(p.savedIntent,360)}
 }
 function validatePlan(p){
 if(!p||!['V','H'].includes(p.direction)||typeof p.prompt!=='string'||typeof p.title!=='string'||!Array.isArray(p.paths)||!p.paths.length||p.paths.length>64||p.paths.some(a=>!Array.isArray(a)||a.length<2||a.length>125||a.some(pt=>!Array.isArray(pt)||pt.length!==2||pt.some(r=>!Number.isFinite(r)||r<0||r>1))))bad();
 if(p.ground!==undefined&&(typeof p.ground!=='string'||!/^#([a-f0-9]{2})\1\1$/i.test(p.ground)))bad();
 return {...readGuideProof(p),adaptation:checkedRecord(p.adaptation),ground:p.ground,promptRevision:p.promptRevision===true,archiveKey:['v','h','rejected'].includes(p.archiveKey)?p.archiveKey:undefined,rule:readRule(p.rule),...Object.fromEntries(['retained','change','previousRole','newRole','detailPrompt','detailIntent','detailSource','detailReference'].filter(k=>p[k]).map(k=>[k,short(p[k],540)])),direction:p.direction,prompt:p.prompt.slice(0,540),title:p.title.slice(0,100),note:String(p.note||'').slice(0,400),paths:p.paths,styles:p.styles?cleanStyles(p.styles,p.paths):undefined,form:p.form==='arcade'?'arcade':''}
 }
 function validateSettings(p){if(!p||!['variation','reference','structure','seed'].every(k=>Number.isFinite(p[k])))bad();if(p.refId&&!refIds.has(p.refId)||p.pixelId&&!next.drafts.some(d=>d.id===p.pixelId))bad();return {...(p.whole===true?{whole:true}:{}),separateNote:p.separateNote===true,pixelId:p.pixelId||undefined,edgeSource:p.edgeSource==='reference'?'reference':'guide',targetMode:['text','anchored'].includes(p.targetMode)?p.targetMode:'none',refId:p.refId||undefined,adapterStep:p.adapterStep===1300?1300:120,variation:clamp(p.variation),reference:clamp(p.reference,0,1.3),structure:clamp(p.structure,0,1.4),...(p.structure===0&&Number.isFinite(p.suspendedStructure)&&p.suspendedStructure>0?{suspendedStructure:clamp(p.suspendedStructure,.01,1.4)}:{}),lora:Number.isFinite(p.lora)?clamp(p.lora,0,1.85):0,seed:Math.round(clamp(p.seed,0,2147483647)),usePrevious:!!p.usePrevious,focus:String(p.focus),feedback:String(p.feedback||'').slice(0,240)}}
 if(q.drafts.length>80)bad();
 for(const d of q.drafts){
 if(typeof d.id!=='string'||!/^[0-9a-f-]{36}$/.test(d.id)||d.parent&&!next.drafts.some(t=>t.id===d.parent)||next.drafts.some(t=>t.id===d.id))bad();
 const dm=await check(d.image);await check(d.guide);
 const sha=await fingerprint(d.image);
 if(d.sha&&sha!==d.sha)throw Error('A saved draft no longer matches its image. Reopen the original project to preserve the decision record.');
 const rule=readRule(d.rule);
 if(rule&&rule.sha!==sha)bad();
 const history=Array.isArray(d.history)?d.history.slice(0,300).map(h=>({created:short(h.created,40),field:h.field==='choice'?'choice':'reading',previous:short(h.previous,16),value:short(h.value,16),reason:short(h.reason,600)})):[];
 if(d.feedbackSource&&!next.drafts.some(v=>v.id===d.feedbackSource))bad();
 const extra={sha,rule,history,visualReading:short(d.visualReading,600),followUp:short(d.followUp,240),pendingInstruction:d.pendingInstruction===undefined?undefined:short(d.pendingInstruction,240),feedbackSource:d.feedbackSource||undefined,infoViewed:d.infoViewed===true,action:short(d.action,900),studyId:studyId(d.studyId),measurements:(Array.isArray(d.measurements)?d.measurements:[]).slice(0,500).map(v=>short(v))};
 if(d.reviewDraft){
  const raw=d.reviewDraft,edit={};
  if(['V','H','?'].includes(raw.reading))edit.reading=raw.reading;
  if(['Keep','Revise','Set aside'].includes(raw.choice))edit.choice=raw.choice;
  if(typeof raw.reason==='string')edit.reason=raw.reason.slice(0,600);
  if(typeof raw.retain==='string')edit.retain=raw.retain.slice(0,240);
  if(Object.keys(edit).length)extra.reviewDraft=edit;
 }
 if(d.ruleDraft)extra.ruleDraft=Object.fromEntries(['condition','preserve','exception'].map(key=>[key,short(d.ruleDraft[key],140)]));
 if(d.revisionContext!=null)extra.revisionContext=readRevisionContext(d.revisionContext,d.feedbackSource||d.parent);
 if(d.controlled){
   if(!next.drafts.some(t=>t.id===d.controlled.sourceId)||!['lora','structure','reference','variation','edgeSource','seed'].includes(d.controlled.field))bad();
   extra.controlled={sourceId:d.controlled.sourceId,field:d.controlled.field};
 }
 for(const k of ['mask','appliedMask'])if(d[k]){
   const im=await check(d[k]);if(im.width!==dm.width||im.height!==dm.height)bad();extra[k]=d[k]
 }
 if(d.stats&&['changed','exterior','exteriorChanged','total'].every(k=>Number.isSafeInteger(d.stats[k])&&d.stats[k]>=0))extra.stats=Object.fromEntries(['changed','exterior','exteriorChanged','total'].map(k=>[k,d.stats[k]]));
 if(d.adviceUsed)extra.adviceUsed=validateAdvice(d.adviceUsed);
  if(Array.isArray(d.advice))extra.advice=d.advice.slice(0,100).map(a=>({...validateAdvice(a),intent:short(a.intent,360)}));
  for(const group of ['targets','appliedTargets','removedTargets'])if(d[group]){
   if(!Array.isArray(d[group])||d[group].length>8)bad();
   extra[group]=[];
   for(const t of d[group]){
    if(!isHex(t.color))bad();
    const mask=await check(t.mask);if(mask.width!==dm.width||mask.height!==dm.height)bad();
    const info={mask:t.mask,color:t.color};
    if(t.record){
     const source=group!=='appliedTargets'?{sha,map:dm}:next.drafts.find(x=>x.id===d.parent);
     info.record=(await checkRegionRecord(t.record,source,t.mask)).record;
     if(info.record.kind!=='target'||info.record.color!==t.color)bad();
    }
    extra[group].push(info);
   }
  }
  if(d.material){
   extra.material={intent:short(d.material.intent,600),result:short(d.material.result,600)};
   for(const [k] of materialFields)if(d.material[k]){await check(d.material[k]);extra.material[k]=d.material[k]}
 }
 next.drafts.push({...extra,id:d.id,map:analyze(dm),basePlan:d.basePlan?validatePlan(d.basePlan):undefined,retain:String(d.retain||'').slice(0,240),record:d.record&&/^[a-f0-9]{64}$/.test(d.record.outputSha||d.record.rendererOutputSha)?Object.fromEntries(Object.entries(d.record).filter(([name,value])=>['id','width','height','seconds','steps','checkpoint','controlNet','ipAdapter','adapter','seed','structure','reference','lora','outputSha','rendererOutputSha','adapterStep','masked','denoise','cfg','sampler','scheduler','training_updates','referenceWeightType','controlNetEnd','controlNetActive','edgeSource','requestedEdgeSource'].includes(name)&&(typeof value==='string'&&value.length<=120||Number.isFinite(value)||typeof value==='boolean'||value===null))):undefined,parent:d.parent||null,choice:['Keep','Revise','Set aside'].includes(d.choice)?d.choice:'',reading:['V','H'].includes(d.reading)?d.reading:'?',created:String(d.created),reason:String(d.reason||'').slice(0,600),next:String(d.next||'').slice(0,240),model:String(d.model),mode:String(d.mode),proposalSource:String(d.proposalSource||sourceLabel(next.ps)).slice(0,95),intent:String(d.intent||''),image:d.image,guide:d.guide,plan:validatePlan(d.plan),params:validateSettings(d.params),metrics:read(dm)});
 if(next.drafts.at(-1).record&&Array.isArray(d.record.cannyThresholds)&&d.record.cannyThresholds.length===2&&d.record.cannyThresholds.every(Number.isFinite))next.drafts.at(-1).record.cannyThresholds=d.record.cannyThresholds;
 const current=next.drafts.at(-1),sourceDraft=next.drafts.find(v=>v.id===d.parent);
 if(d.maskRecord){
   if(d.maskRecord.kind!=='mask')bad();
   current.maskRecord=(await checkRegionRecord(d.maskRecord,current,current.mask)).record;
 }
 if(d.priorSelections){
   if(!Array.isArray(d.priorSelections))bad();
   current.priorSelections=[];
   for(const prev of d.priorSelections){
     if(!prev?.mask||prev.record?.kind!=='mask')bad();
     const im=await check(prev.mask);if(im.width!==dm.width||im.height!==dm.height)bad();
     const {record}=await checkRegionRecord(prev.record,current,prev.mask);
     current.priorSelections.push({mask:prev.mask,record});
   }
 }
 if(current.appliedTargets?.length){
   if(d.localEdit||!sourceDraft||!current.appliedMask)bad();
   await attachTargets(current,sourceDraft,sha,current.mode==='color'?'direct':current.params.targetMode);
   if(d.targetReadings){
     const prior=d.targetReadings,rebuilt=current.targetReadings;
     if(prior.sourceSha!==rebuilt.sourceSha||prior.resultSha!==sha||prior.maskSha!==rebuilt.maskSha||prior.mode!==rebuilt.mode||
       prior.regions?.length!==rebuilt.regions.length||rebuilt.regions.some((r,i)=>r.maskSha!==prior.regions[i]?.maskSha||r.color!==prior.regions[i]?.color))bad();
   }
 }else if(d.targetReadings)bad();
 if(d.localEdit){
   if(!sourceDraft||!current.appliedMask||d.localEdit.resultSha!==sha||!['mask','color','tone','restore'].includes(d.localEdit.kind))throw Error('The regional edit does not match the saved result. Reopen the original project.');
   if((current.mode==='color')!==(d.localEdit.kind!=='mask'))bad();
   await attachRegion(current,sourceDraft,d.localEdit,sha,next.drafts);
 }
 if(d.scope&&sourceDraft)current.scope=guideScope(current.plan,sourceDraft,current.feedbackSource===sourceDraft.id);
 refIds.add(d.id);
 }
 next.readings=validateReadings(next,q.readings);
 if(q.ps)next.ps=readSet(q.ps);
 function recoverEdits(input){
   const edits={};
   for(const [k,e] of Object.entries(input||{}))if(/^p[0-3]$/.test(k)||next.drafts.some(d=>'r'+d.id===k))edits[k]={plan:validatePlan(e.plan),settings:validateSettings(e.settings)};
   return edits
 }
 if(q.rounds&&(!Array.isArray(q.rounds)||q.rounds.length>80))bad();
 next.rounds=(q.rounds||[]).map(r=>({ps:readSet(r.ps),idx:clamp(Math.floor(+r.idx||0),0,3),edits:recoverEdits(r.edits)}));
 for(const [i,d] of q.drafts.entries()){
  const c=d.comparison;
  if(c&&Number.isInteger(c.cell)&&places[c.cell]&&Number.isInteger(c.band)&&bands[c.band]&&refIds.has(c.base)&&c.base!==d.id){
   next.drafts[i].comparison={base:c.base,cell:c.cell,band:c.band}
  }
 }
 next.current=next.drafts.length?clamp(Math.floor(+q.current||0),0,next.drafts.length-1):-1;
 if(q.plan&&(next.ps||q.parent)){next.plan=validatePlan(q.plan);next.settings=validateSettings(q.settings);next.parent=next.drafts.find(d=>d.id===q.parent)?.id||null;next.idx=clamp(Math.floor(+q.idx||0),0,3)}
 next.stage=[0,1,2,3].includes(q.stage)&&[true,!!next.ps,!!next.plan,!!next.drafts.length][q.stage]?q.stage:0;
 await studyMaps(next.st);
 next.edits={};next.lotus=q.lotus===true;next.idx=clamp(Math.floor(+q.idx||0),0,3);
 next.edits=recoverEdits(q.edits);
 if(!next.ps&&next.plan&&!next.parent)bad();
 useProject();s=next;ready=!!next.ps||q.started!==false||!cloudStudy();clearView();if(selected())compare=selected().controlled?.sourceId||origin(s,selected());if(!onGPU()){s.settings.reference=clamp(s.settings.reference);s.settings.structure=clamp(s.settings.structure)}showPage();
}
function saveSession(){
 remember();
 exportProject(s,ready);
}
function exportProject(work,started){
 const session={...work,started};
 download('painting-session.json',{format:'authorship-session-1',session});
}
function logRecord(){
 const drafts=s.drafts.map(({image,guide,metrics,mask,appliedMask,material,targets,appliedTargets,removedTargets,priorSelections,reviewDraft,ruleDraft,...v},i)=>({number:i+1,...v,priorSelections:priorSelections?.map(v=>v.record),maskApplied:!!appliedMask,targets:targets?.map(t=>t.color),appliedTargets:appliedTargets?.map(t=>t.color),
  removedTargetRecords:removedTargets?.map(t=>({color:t.color,record:t.record})),
  targetRecords:targets?.map(t=>t.record),appliedTargetRecords:appliedTargets?.map(t=>t.record),
  material:material?{intent:material.intent,result:material.result,photographs:materialFields.filter(([key])=>material[key]).map(([,name])=>name)}:undefined,
  ...(v.mode==='color'?{parametersFor:'Subsequent rendering only',pixelSource:nameFor(s,v.parent),rendered:false}:{renderingReference:nameFor(s,origin(s,v))}),region:gridInfo(v.map)}));
 download('decision-record.json',{format:'authorship-decisions-1',painting:s.name,translation:s.st.model,proposals:sourceLabel(s.ps),reading:s.ps?.reading,
  readings:s.readings||[],swatches:s.swatches,swatchSources:s.swatchSources,studyRevisions:s.studyRevisions||{},studies:studies(s).map(({flat,flatMap,...meta})=>meta),proposalSets:[...(s.rounds||[]).map(r=>r.ps),s.ps].filter(Boolean).map(set=>({...set,plans:set.plans.map((_,i)=>proposalAt(set,i))})),observations:s.entries,
  contrast:{method,bands,places,original:s.st.originalMap,flat:s.st.flatMap},drafts})
}
function exportChoices(){
 const d=selected(),dialog=document.createElement('dialog');
 dialog.className='record-export';
 dialog.setAttribute('aria-labelledby','export-title');
 const option=(id,label,info)=>`<button type="button" data-format="${id}"><b>${label}</b><span>${info}</span></button>`;
 dialog.innerHTML=`<div><h2 id="export-title" tabindex="-1" autofocus>Export</h2><button type="button" aria-label="Close" data-dismiss></button></div>
  ${option('print','Print or save as PDF','Share the illustrated process record.')}
  ${option('csv','Contrast measurements (CSV)','Open the nine regions at each scale in a spreadsheet.')}
  ${option('log','Decision record (JSON)','Analyze choices, prompts and settings without the images.')}
  ${d?.rule?option('export-rule','Saved instruction (JSON)','Reuse the instruction from '+idFor(s.current)+' in another project.'):''}
  ${d?.appliedMask?option('applied-mask','Selection mask (PNG)','Download the area used to edit '+idFor(s.current)+'.'):''}`;
 dialog.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const key=b.dataset.format;dialog.close();dialog.remove();
  if(key&&Object.hasOwn(actions,key))actions[key]();
 };
 dialog.onclose=()=>dialog.remove();
 document.body.append(dialog);dialog.showModal();
}
function printArchive(){
 if(!document.querySelector('.process-record')||s.st.pending)return;
 const before=document.title;document.title='Process record — '+s.name;
 const restore=()=>{document.title=before};
 window.addEventListener('afterprint',restore,{once:true});
 try{window.print()}catch(e){restore();throw e}
}

function lineSnapshot(){return structuredClone({adaptation:s.plan.adaptation,paths:s.plan.paths,ground:s.plan.ground,styles:s.plan.styles,guideRevision:s.plan.guideRevision,guideCanvas:s.plan.guideCanvas,detailPrompt:s.plan.detailPrompt,detailIntent:s.plan.detailIntent,detailSource:s.plan.detailSource,detailReference:s.plan.detailReference})}
function restoreLines(p){
 const undone=s.plan.guideRevision,priorApproval=s.plan.adaptation;
 if($('drawing'))delete $('drawing').dataset.selected;
 if(p.beforeReview?.draft&&p.beforeReview.draft===parentDraft()?.id){
   const {draft,...prior}=p.beforeReview;
   Object.assign(parentDraft(),prior);
 }
 if(undone&&undone.approved!==p.guideRevision?.approved){
   (s.entries??=[]).push({stage:'Drawing revision undone',text:'Restored the drawing from before the change approved at '+undone.approved+'.',created:new Date().toISOString()});
 }
 if(priorApproval?.accepted&&priorApproval.accepted!==p.adaptation?.accepted){
   (s.entries??=[]).push({stage:'Guide replacement undone',text:'Restored the drawing from before the guide accepted at '+priorApproval.accepted+'.',created:new Date().toISOString()});
 }
 for(const key of ['ground','adaptation','detailPrompt','detailIntent','detailSource','detailReference','guideRevision','guideCanvas'])s.plan[key]=p[key];
 s.plan.paths=structuredClone(p.paths);s.plan.styles=p.styles?cleanStyles(p.styles,p.paths):undefined;drawGuide();updateScope()
}
const currentInput=()=>s.drafts.find(d=>d.id===s.ps?.from);
const parentDraft=()=>s.drafts.find(d=>d.id===(s.parent||s.ps?.from));
function pixelBase(){
 return parentDraft()&&(s.drafts.find(d=>d.id===s.settings.pixelId)||parentDraft())
}
function baseMenu(context,base){
 if(!context)return '';
 const choices=s.drafts.filter(d=>d===context||d.mask||d.targets?.length||d===base);
 if(choices.length<2)return '';
 return `<label class="field historyPicker">Base image and selection<select id="pixelBase">${choices.map(d=>`<option value="${d.id}"${select(d,base)}>${nameFor(s,d.id)}${d.mask?' · Selection':d.targets?.length?' · Color targets':' · Entire image'}</option>`).join('')}</select></label>
 <p class="fine">${nameFor(s,context.id)} informs the revision. The base image supplies the pixels outside the selected region. The rendering reference controls appearance.</p>`;
}
function referenceChoice(){
 const id=s.settings.refId||(s.settings.usePrevious&&parentDraft()?.id)||active(s);
 return figures(s).find(x=>x.id===id)||figures(s).find(x=>x.id===active(s))
}
function referenceEffect(){
 if(!onGPU())return 'This image supplies the reference colors. Switching it leaves the drawing unchanged.';
 if(s.settings.reference===0)return 'Reference influence is off. To guide the palette and style with this image, raise Reference influence in Rendering settings.';
 return 'This image guides the palette and style. Switching it leaves the drawing unchanged.';
}
function referenceMenu(){
 const ref=referenceChoice();
 return `<div class="field historyPicker">${fieldTitle('referenceId','Rendering reference','Select the image whose colors and shapes should inform the next draft. The sketch controls placement separately. Changing the image keeps your sketch and prompt.')}<select id="referenceId" aria-describedby="reference-effect">${figures(s).map(x=>`<option value="${x.id}" ${select(x.id,ref.id)}>${esc(x.label)}</option>`).join('')}</select></div><p id="reference-effect" class="fine">${referenceEffect()}</p>`
}
async function switchStudy(value){
 const versions=studies(s),target=typeof value==='string'?versions.find(x=>x.id===value):value;
 if(!target)throw Error('Study not found.');
 const img=await bitmap(target.flat),measured=read(img),flatMap=target.flatMap||analyze(img);
 s.otherStudies=versions.filter(x=>x.id!==target.id);
 s.studyId=target.id;s.description=target.description||'';s.prior=target.prior;
 s.st={...s.st,flat:target.flat,model:target.model,measured,width:img.width,height:img.height,flatMap};
 ready=true;
}
async function addStudy(image,description,model,display=true){
 if(studies(s).length>=16)throw Error('This project already contains 16 color studies.');
 remember();
 await switchStudy({id:'flat'+(studies(s).length+1),flat:image,description,model,prior:active(s)});
 stashRound(s);if(display)stage(0)
}
async function restoreRound(i){
 const item=s.rounds[i];if(!item)return;
 remember();await switchStudy(item.ps.studyId||'flat');
 s.rounds.splice(i,1);stashRound(s);
 s.ps=item.ps;s.idx=item.idx;s.intent=s.ps.independent?s.ps.savedIntent||'':s.ps.intent;Object.assign(s.edits,item.edits);stage(1)
}
function saveNote(text){
 const d=selected();if(!d)return;
 (d.measurements??=[]).push(String(text).slice(0,2400));refresh();
}
function reviewTool(action,label,info,key=action){
 const id='review-'+key;
 return `<div class="review-tool"><div class="review-tool-row">${btn(action,label,'review-command')}${helpControl(id,'About '+label)}</div>${helpText(id,info)}</div>`;
}
function reviewGroup(id,label,info,contents){
 const key='review-'+id;
 return `<section class="review-section ${id}" aria-labelledby="${key}-button">
  <div class="review-tool-row"><button type="button" class="section-name" data-disclose="${key}-panel" id="${key}-button" aria-controls="${key}-panel" aria-expanded="false">${label}</button>${helpControl(key,'About '+label)}</div>
  ${helpText(key,info)}<div class="review-panel" id="${key}-panel" hidden>${contents}</div></section>`;
}
function reviewTools(d){
 const measures=comparisonMetrics()+[
   reviewTool('measure','Compare colors','Select the same area on both images to compare lightness, color intensity and hue.'),
   comparisonAvailable(d,mode,access)?reviewTool('compare-setting','Vary one setting','Keep the same sketch, reference and prompt. Test one change in a separate draft. Cloud rendering requires confirmation.'):'',
   s.drafts.some(v=>v.sha!==d.sha)?reviewTool('first-reading','Compare without labels','Review two drafts before seeing which settings produced them.'):''
 ].join('');
 return `<div class="review-more">
   <div class="review-utility">
    ${reviewTool('analysis','Compare contrast','Select one region to compare its share of contrast across the original painting, color studies and drafts.')}
    ${reviewTool('download','Save draft image','Download the image on the right. Save project keeps editable drafts, settings and notes.')}
   </div>
   ${reviewGroup('measure-options','Compare drafts','See how much of this draft differs from the left image and how closely its edges align with the sketch. You can change the comparison image above.',measures)}
 </div>`;
}
function targetControlsForReview(d){
 const targets=(d.targets?.length?reviewTool('apply-targets','Preview assigned colors','See every assigned color at full opacity and decide whether to create a new draft.')+reviewTool('target-score','Measure assigned colors','Record how much of each selected area matches its assigned color.')+reviewTool('remove-target','Remove last target','Remove the most recent target from this draft. The image itself stays unchanged.'):'')+
    (d.removedTargets?.length&&!(d.targets?.length>=8)?reviewTool('recover-target','Restore last target','Bring back the most recently removed color and its selection.'):'');

 return targets?reviewGroup('color-targets','Assigned colors','Review the colors you assigned to specific areas in Regional revision.',targets):'';
}
function revisionControls(d,stroke,selectionHint){
 const colors=usesAI()&&(mode!=='studio'||access.revisionPlans);
 const tools=[
  reviewTool('revise',d.mask?'Review settings for the selected area':'Edit composition and prompt',d.mask?'Adjust rendering settings for the selected area. The rest of this draft will stay intact.':'Keep this proposal and open Compose to change the drawing, prompt or settings. You decide when to render.'),
  reviewTool('continue-series',usesAI()?'Explore new compositions':'Develop new sketches','Start a new round of vertical and horizontal proposals using this draft. The current version remains in the process record.'),
  colors?reviewTool('suggest-accent','Ask Gemini for a color suggestion','After confirmation, Gemini compares the painting with this draft and suggests an accent and location. You can review the selection first.'):'',
  d.advice?.length?reviewTool('inspect-advice','Review previous color suggestions','Reopen previous suggestions on this draft. No new request is sent.'):''
 ].join('');
 const reopen=d.localEdit&&['color','tone'].includes(d.localEdit.kind);
 return `<section class="field revision-inputs">
  ${reviewTool('region','Regional revision','Use a brush or outline to select an area. Redraw it, adjust existing colors or add an accent. Everything outside the area is protected.')}
  ${d.mask?'<p class="fine mask-saved" role="status">A selection is ready. Review the settings below before rendering.</p>':''}
  ${selectionHint}
  ${stroke?`<div class="scope-recommendation"><p class="fine">Check the ${stroke.tone} line between the groups against its surroundings.</p>${btn('review-stroke','Check the connecting line')}</div>`:''}
  <label for="next">Describe a change</label>
  <textarea id="next" rows="3" maxlength="240" placeholder="The center draws too much attention. Keep the shapes intact.">${esc(d.next)}</textarea>
  ${reviewTool('plan-revision','Plan a revision','The workbench uses your description to suggest a tool. You review the suggestion before making a change.')}
  <div class="revision-paths">${tools}</div>
  ${reopen?reviewTool('reopen-color','Adjust the previous edit','Reopen the exact selection and color settings from '+esc(nameFor(s,d.parent))+'. Saving produces another version from that starting draft.') :''}
 </section>`;
}
function inspectPair(){
 const d=selected(),id=$('compare')?.value||compare,pair=figures(s).find(x=>x.id===id)||(id==='guide'?{src:d.guide,label:'Composition guide'}:null);
 if(!pair||pair.id===d.id)throw Error('Choose a painting, study or draft as the comparison image.');
 return {d,pair};
}
const usesAI=()=>['studio','hybrid','gemini'].includes(mode);
function startContinuation(prefill,reading='',later=''){
 const d=selected();
 const settings=onGPU()?'<label class="observation"><input id="studyReference" type="checkbox" '+(typeof prefill==='string'?'checked':'')+'><span>Use '+esc(studyName(active(s)))+' as the rendering reference. The draft informs the new composition.</span></label>':'';
 const form=panel('Continue from '+idFor(s.current),inputPanel(s,d)+settings,
  usesAI()?'Review Gemini request':'Prepare four guides',async el=>{
    const intent=el.querySelector('#approvedText').value.trim();
    const useStudy=el.querySelector('#studyReference')?.checked===true;
    el.close();await nextPlans(true,d,intent,false,useStudy,reading,later)
  });
 if(typeof prefill==='string'){
   const t=form.querySelector('#approvedText');t.value=prefill;t.dispatchEvent(new Event('input'));
 }
}
function copyNote(){
 const parent=parentDraft();
 const el=panel('Select revision instructions',inputPanel(s,parent).split('<p class="fine">')[0],
 'Apply to revision',el=>{s.settings.feedback=el.querySelector('#approvedText').value.trim();s.settings.separateNote=true;refresh()});
 const text=el.querySelector('#approvedText');text.maxLength=240;
 text.value=s.settings.feedback;text.dispatchEvent(new Event('input'));
}
// Local revisions do not run a model. Carry the rendering conditions forward
// only as defaults for a later, separately confirmed render of this branch.
function nextRenderSettings(source){
 const p=source.params,settings=defaultSettings();
 for(const k of ['seed','structure','reference','lora','adapterStep','edgeSource','focus','variation']){
   if(p[k]!=null)settings[k]=p[k];
 }
 return {...settings,refId:source.id,targetMode:'none',usePrevious:true};
}
async function attachRegion(d,source,record,sha,branch=s.drafts){
 const restoreFrom=record.kind==='restore'?branch.find(v=>v.id===source.parent)?.image:undefined;
 const result=await checkRegionRecord({...record,resultSha:sha},source,d.appliedMask,{image:d.image,sha,restoreFrom});
 d.localEdit=result.record;d.stats=result.stats;
}
async function colorRevision(d,result){
 if(s.drafts.length>=80)throw Error('This project already contains 80 drafts.');
 const {image,mask,description,stats}=result,im=await bitmap(image);
 const next={sha:await fingerprint(image),id:crypto.randomUUID(),parent:d.id,image,metrics:read(im),map:analyze(im),guide:d.guide,
   plan:structuredClone(d.plan),basePlan:d.basePlan,params:nextRenderSettings(d),
   model:result.restored?'Restored region':'Regional color edit',mode:'color',studyId:d.studyId||active(s),intent:d.intent,proposalSource:d.proposalSource,
   appliedMask:mask,action:description,pendingInstruction:d.followUp||'',adviceUsed:result.suggestion,revisionContext:result.review,stats,choice:'',reason:'',reading:'?',retain:'',next:'',created:new Date().toISOString()};
 if(result.record)await attachRegion(next,d,result.record,next.sha);
 if(result.trial){
   const stage=idFor(s.drafts.length)+' · Local contrast preview';
   (s.entries??=[]).push({stage,text:result.trial.slice(0,2300),created:new Date().toISOString()});
 }
 if(result.targets){
   next.appliedTargets=structuredClone(result.targets);
   await attachTargets(next,d,next.sha,'direct',result.prepared);
 }
 s.drafts.push(next);s.current=s.drafts.length-1;compare=d.id;stage(3)
}
function comparisonMetrics(){
 return `<div class="draft-metrics">
  <div class="draft-metric"><div class="draft-colors-title"><h3>Changed pixels</h3>${helpControl('pixels','About changed pixels')}</div>
   <output id="changed-share" aria-live="polite"></output>
   ${helpText('pixels','The draft is scaled to the dimensions of the comparison image on the left. A pixel counts once if its red, green or blue value differs. This measures the area of change, including small differences in color.')} 
  </div>
  <div class="draft-metric"><div class="draft-colors-title"><h3>Edge alignment with sketch</h3>${helpControl('edge-score','About edge alignment')}</div>
   <output id="edge-share" aria-live="polite"></output>
   ${helpText('edge-score','This score compares edges in the current draft with the sketch, regardless of the image on the left. Precision is the share of draft edges within four pixels of a sketch edge. Recall is the share of sketch edges near a draft edge. Their harmonic mean (F1) combines the two. A high score indicates close alignment, not artistic quality.<p id="edge-detail"></p>')}
  </div></div>`;
}
function updateDraftComparison(){
 const d=selected(),left=$('compare')?.value;
 const pair=figures(s).find(x=>x.id===left)||(left==='guide'?{src:d.guide,label:'Composition guide'}:null);
 const px=$('changed-share'),edges=$('edge-share'),detail=$('edge-detail');
 if(!px||!edges)return;
 d.infoViewed=true;
 px.textContent='Comparing images…';edges.textContent='Comparing edges…';
 const share=n=>(n*100).toFixed(2)+'%';
 if(pair)pixelChange(pair.src,d.image).then(({changed,total})=>{
  if(px.isConnected)px.innerHTML='<b>'+share(changed/total)+'</b> <span>compared with '+esc(pair.label)+'</span>';
 }).catch(()=>{px.textContent='Choose a different comparison image.'});
 else px.textContent='Choose a comparison image on the left.';
 if(!d.guide){edges.textContent='No sketch available.';return}
 edgeF1(d.guide,d.image).then(res=>{
  if(!edges.isConnected)return;
  edges.innerHTML='<b>'+share(res.f1)+'</b>';
  detail.textContent='Precision '+share(res.precision)+'. Recall '+share(res.recall)+'.';
 }).catch(()=>{edges.textContent='Edges could not be measured.'});
}
function showDraftComparison(){
 const panel=$('review-measure-options-panel');
 if(!panel)return;
 panel.hidden=false;$('review-measure-options-button').setAttribute('aria-expanded','true');
 updateDraftComparison();
}
function targetControls(d){
 if(!d?.targets?.length)return '';
 if(!onGPU()||!access.maskedRevision)return '<p class="fine">Color targets are available for measurement. Rendering with assigned swatches requires the masked cloud renderer.</p>';
 return `<label class="field">Regional color test<select id="targetMode">
  <option value="none">Use current drawing and selection</option>
  <option value="text" ${select(s.settings.targetMode,'text')}>Text only</option>
  <option value="anchored" ${select(s.settings.targetMode,'anchored')}>Text and swatches</option>
 </select></label><p class="fine">Both color tests use your target regions instead of the redraw selection. Keep the seed and other settings fixed. Generated colors may differ from the assigned colors. For exact fills, use Preview assigned colors in Review.</p>`;
}
// The masks and the scores belong to the draft that was actually rendered.
// Subsequent changes on the parent must not rewrite this comparison.
async function attachTargets(d,source,sha,mode,prepared){
 const targets=d.appliedTargets;
 const {mask,anchored}=prepared||await prepareTargets(source.image,targets);
 if(mode==='direct'&&(await pixelChange(anchored,d.image)).changed)throw Error('The painted regions do not match the assigned colors.');
 d.stats=await verifyTargetBoundary(source.image,d.image,d.appliedMask,mask);
 const measured=await measureTargets({image:d.image,targets,details:true});
 if(measured.total!==d.stats.total-d.stats.exterior)throw Error('The measured color regions do not match the render selection.');
 const regions=await Promise.all(measured.regions.map(async(r,i)=>({...r,maskSha:await fingerprint(targets[i].mask)})));
 d.targetReadings={...measured,mode,regions,sourceSha:source.sha,resultSha:sha,maskSha:await fingerprint(d.appliedMask),
  method:'CIELAB D65',deltaE76Limit:12,overlap:'last target wins'};
 d.targetResults=targetScoreText(measured);
}
async function scoreTargets(image,targets){
 return targetScoreText(await measureTargets({image,targets}));
}
function targetScoreText(result){
 return 'Assigned color match: '+result.hits+' of '+result.total+' pixels ('+result.percent.toFixed(2)+'%) within ΔE76 ≤ 12 of the target for each region.'
}
function targetLog(d,t,action){
 const r=t.record,prior=s.drafts.indexOf(d);
 (s.entries??=[]).push({stage:idFor(prior)+' · Color target '+action,
   text:[t.color,r?.selected&&r.selected+' pixels',r&&maskSummary(r),r?.instruction,r?.maskSha].filter(Boolean).join('. '),created:new Date().toISOString()});
}
async function applyTargets(){
 const d=selected();
 const targets=structuredClone(d.targets);
 const prepared=await prepareTargets(d.image,targets);
 const plate=(src,label)=>'<figure><img src="'+esc(src)+'" alt="'+label+'"><figcaption>'+label+'</figcaption></figure>';
 const dialog=panel('Preview assigned colors','<div class="drawingProof">'+
  plate(d.image,'Source draft')+plate(prepared.anchored,'Solid color preview')+'</div>'+
  '<p>Apply '+targets.map(t=>esc(t.color)).join(', ')+' at full opacity inside the target regions. '+
  (targets.length>1?'The last color takes precedence where regions overlap. ':'')+
  'This creates a separate draft in this browser. No model request is sent.</p>','Save as a new draft',async()=>{
   if(d!==selected())throw Error('Return to the source draft before applying the colors.');
   await colorRevision(d,{targets,prepared,image:prepared.anchored,mask:prepared.mask,
     review:revisionContext(d,d.next),description:'Applied the assigned colors at full opacity in the selected regions. No model was used.'});
  });
 dialog.classList.add('drawingDialog');
}
function localReading(){
 return mode==='studio'&&access.guidedEdits;
}
function currentStudyNote(id=active(s)){
 const revision=s.studyRevisions?.[id];
 // The model only receives the derived visual rule. Never append private
 // artist notes, an archive, or another branch's prompt to a fresh request.
 if(revision)return revision.original||revision.submitted||'';
 const item=studies(s).find(t=>t.id===id);
 return /^Revision of /i.test(item?.description||'')?item.description:'';
}
function freshLayout(ref){
 // A new set can start with a color study or a previous draft. A direct
 // revision stays on its own branch, with its existing marks and mask.
 if(!localReading()||s.ps?.archivedLotus||!ref||(s.stage!==1&&s.parent))return false;
 if(studies(s).some(t=>t.id===ref.id))return true;
 return !!s.ps?.from&&s.drafts.some(d=>d.id===ref.id);
}
function layoutNotes(ref,adjustment=''){
 return {adjustment,intent:s.ps?.independent?'':s.ps?.intent||'',studyNote:s.ps?.independent?'':currentStudyNote(ref.id)};
}
async function proposeCheckedGuide({ref,plan,settings,compose=false,prior}){
 const session=s,proposalSet=s.ps,index=s.idx,step=s.stage;
 const unchanged=()=>session===s&&s.ps===proposalSet&&s.idx===index&&s.stage===step;
 const name=proposalName(plan.title),note=settings.feedback?.trim()||'';
 const ctx=layoutNotes(ref,note),instruction=note||ctx.intent;
 const source={...s.st,flat:ref.src};
 const detail=await requestDrawing(source,plan,{mode,key,guidedEdits:access.guidedEdits,prior,
  revision:s.drafts.some(d=>d.id===ref.id)},ctx);
 noteProposalUse();
 if(backRequested||!unchanged())return;
 const {result,check}=await reviewDrawing(source,plan,detail.raw,ctx,detail);
 if(backRequested||!unchanged())return;
 let receipt;
 openGuidePreview({st:source,ref,name,note,check,result,raw:detail.raw,request:detail.request,compose,
  disabled:onGPU()&&(settings.structure===0||settings.edgeSource==='reference')?guideEffect(result,settings):'',
  accept(geometry,record){
   if(!unchanged())throw Error('The proposal changed. Select it again to review the guide.');
   if(!compose)prepareEdit();
   undo.push(lineSnapshot());if(undo.length>32)undo.shift();
   receipt=record;
   Object.assign(s.plan,{ground:undefined,guideCanvas:undefined,guideRevision:undefined},structuredClone(geometry),{
    adaptation:record,detailPrompt:detail.request.prompt,detailSource:textModel,detailReference:ref.id,detailIntent:instruction
   });
   pen=false;ghost=false;
   if(compose)refresh();else stage(2);
  },
  finish(applied){
   (session.entries??=[]).push({stage:applied?'Composition guide accepted':'Guide preview closed',
    text:name+'. '+(applied?checkHistory(receipt):'No changes were made to the composition.')+(note?' Artist adjustment: '+note:''),
    created:new Date().toISOString()});
  }
 });
}
async function preflightGuide(){
 const f=s.settings,ref=referenceChoice();
 if(!freshLayout(ref)||f.structure===0||f.edgeSource==='reference'||s.plan.archiveKey)return {};
 const ctx=layoutNotes(ref,f.feedback);
 const check=await checkDrawing({...s.st,flat:ref.src},s.plan,ctx);
 const warning=flagText(check.flags,'render');
 if(warning){
   const offerGuide=canRequestLayout()&&!needsConnection('plans')&&access.remaining?.plans!==0&&access.remaining?.render!==0&&
    check.flags.some(flag=>['sparse','planes','connections','linework','unlinked','outline'].includes(flag));
   return {note:warning+' ',offerGuide};
 }
 if(s.plan.adaptation?.policy==='planes'&&!check.measure.strokes&&!check.measure.outline)return {note:'The guide uses filled shapes only. The renderer may still add visible outlines. '};
 return {};
}

function layoutCanvas(){
 const ratio=s.st.height/s.st.width;
 return ratio>=1.6&&ratio<=1.95?[512,896]:ratio>1?[Math.max(128,Math.round(768/ratio)),768]:[768,Math.max(128,Math.round(768*ratio))];
}
// Ask for geometry only. Preserve the original proposal, edited guide, study
// and render history until the artist accepts the proposed replacement.
async function previewLayout(){
 if(s.stage!==1||!canRequestLayout())return;
 const {plan,settings}=currentProposal();
 const prompt=plan.prompt.trim(),ref=proposalReference();
 if(!prompt)return toast('Enter a rendering prompt in Compose before requesting a layout.');
 const note=settings.feedback.trim();
 const intent=note||(!s.ps.independent?s.ps.intent?.trim():'')||'';
 const name=proposalName(plan.title);
 const previous=s.drafts.find(d=>d.id===ref.id);
 const prior=priorEvidence(previous);
 const materials=prior?'the original painting, the color study for '+ref.label+', that draft and its previous prompt':'the original painting and '+ref.label;
 const scope=guideChanged(plan,previewPlan(s.idx))?' Your edited guide stays in place unless you accept the replacement.':'';
 const details='Send '+materials+' to Gemini with the selected prompt for “'+name+'”.'+(intent?' '+(note?'Additional instructions':'Your earlier instructions')+' — “'+intent+'”':'')+' This uses one proposal request to redraw the sketch. Preview it before you decide. No draft will be rendered.'+scope;
 if(!await flyout('Review the sketch request',details))return;
 const project=s,set=s.ps,index=s.idx;
 await run('Preparing a detailed layout',async()=>{
   // Ask for editable color fields on first proposals. The previous-draft
   // comparison needs the three-image structural endpoint. It returns only
   // grayscale geometry. Never infer the color of a contour from its order.
   if(freshLayout(ref)){await proposeCheckedGuide({ref,plan,settings,prior});return}
   const layoutPrompt=prior?prompt:proposalLayoutPrompt(prompt);
   let result;
   try{
     result=await detailGuide({...s.st,flat:ref.src},layoutPrompt,{mode,key,prior,canvas:prior?layoutCanvas():undefined,guidedEdits:access.guidedEdits,revision:!!previous},intent);
   }catch(error){
     if(/incomplete|drawing paths|invalid guide|drawing could not be read/i.test(error?.message||'')){
       if(mode==='studio')access=await availability();
       throw Error('Gemini returned an incomplete layout. Your proposal and adjustments are unchanged. Use the current sketch or request a new preview.');
     }
     throw error;
   }
   noteProposalUse();
   if(backRequested||s!==project||s.ps!==set||s.idx!==index||s.stage!==1)return;
   const [w,h]=drawingSize(result,s.st);
   const inactive=onGPU()&&(settings.structure===0||settings.edgeSource==='reference');
   const visual=`<div class="layout-pair">
     <figure><img alt="${esc(ref.label)}" src="${ref.src}"><figcaption>${esc(ref.label)}</figcaption></figure>
     <figure><svg aria-label="Gemini layout preview" role="img" viewBox="0 0 ${w} ${h}">${renderPaths(result,w,h)}</svg><figcaption>${result.ground?'Proposed edge guide':'Proposed layout'}</figcaption></figure>
   </div>`;
   const copy=`${note?'<p class="layout-note"><b>Your adjustment</b> '+esc(note)+'</p>':''}${visual}
    <p class="fine">${result.ground?'This grayscale guide shows shapes and edges only.':onGPU()?'The colors identify shapes. ComfyUI uses the guide’s edges for placement.':'This sketch approximates color and placement.'} You can move or reshape forms in Compose before rendering.${inactive?' '+esc(guideEffect(result,settings)):''}</p>`;
   let applied=false;
   const el=panel(name,copy,'Use this layout in Compose',()=>{
     if(s!==project||s.ps!==set||s.idx!==index||s.stage!==1)throw Error('The selected proposal changed. Return to Explore to review it.');
     prepareEdit();
     undo.push(lineSnapshot());
     if(undo.length>32)undo.shift();
     Object.assign(s.plan,{ground:undefined,guideCanvas:undefined,guideRevision:undefined,adaptation:undefined},result,{detailPrompt:layoutPrompt,detailSource:textModel,detailReference:ref.id,detailIntent:intent});
     applied=true;
     pen=false;ghost=false;stage(2);
   });
   el.classList.add('layout-review');
   el.querySelector('[data-dismiss]').textContent='Return to proposal';
   el.addEventListener('close',()=>{
     (project.entries??=[]).push({stage:applied?'Layout accepted in Compose':'Layout preview declined',
       text:name+' · '+ref.label+'. '+result.paths.length+' paths proposed by Gemini.'+(intent?' Instructions: '+intent:''),
       created:new Date().toISOString()});
   },{once:true});
 });
}
async function detailedDrawing(){
 if(!s.plan?.prompt.trim())return toast('Enter a composition brief first.');
 if(!usesAI()||mode==='studio'&&!access.revisionPlans)return toast('Detailed guides are unavailable in this mode.');
 const intent=guideInstruction();
 const priorities=intent?' Include these instructions. “'+intent+'”':'';
 const ref=referenceChoice(),checked=freshLayout(ref);
 const previous=checked?s.drafts.find(d=>d.id===ref.id):parentDraft(),prior=priorEvidence(previous);
 const target=prior?'the previous color study, '+nameFor(s,previous.id)+', its prompt':ref.label;
 const canvas=layoutCanvas();
 if(!await flyout('Review the sketch request','Send the original painting, '+target+' and the current prompt to Gemini.'+priorities+' This uses one proposal request. Gemini proposes a separate layout. Your current drawing stays in place unless you accept the new guide.'))return;
 const project=s,plan=s.plan,settings=s.settings;
 await run('Preparing a detailed drawing',async()=>{
  if(checked)return proposeCheckedGuide({ref,plan,settings,compose:true,prior});
  const result=await detailGuide({...project.st,flat:prior?previous.image:ref.src},plan.prompt,{mode,key,prior,canvas,guidedEdits:access.guidedEdits,revision:!!prior||project.drafts.some(d=>d.id===ref.id)},intent);
  noteProposalUse();
  const current=()=>s===project&&s.plan===plan&&s.settings===settings&&s.stage===2;
  if(backRequested||!current())return;
  // An explicit request for a new guide on an existing revision must not
  // discard a hand edit, a mask, or a prior accepted guide on receipt.
  const figure=(guide,title)=>{
    const [w,h]=drawingSize(guide,project.st);
    return '<figure><svg role="img" aria-label="'+title+'" viewBox="0 0 '+w+' '+h+'">'+renderPaths(guide,w,h)+'</svg><figcaption>'+title+'</figcaption></figure>';
  };
  const copy='<div class="guide-scroll" role="region" aria-label="Guide comparison" tabindex="0"><div class="layout-pair">'+
    figure(plan,'Current guide')+figure(result,'Suggested guide')+'</div>'+
    (intent?'<p class="layout-note"><b>Your instructions</b> '+esc(intent)+'</p>':'')+
    '<p class="fine">Compare the placement of the shapes and lines. Replacing the guide changes the editable drawing in Compose. Your draft and any saved selection stay unchanged.</p></div>';
  let applied=false;
  const dialog=panel('Review the proposed guide',copy,'Replace the current guide',()=>{
   if(!current())throw Error('This draft is no longer selected. Return to Compose to review the current guide.');
   undo.push(lineSnapshot());if(undo.length>32)undo.shift();
   Object.assign(plan,{ground:undefined,guideCanvas:undefined,guideRevision:undefined,adaptation:undefined},result,
     {detailPrompt:plan.prompt,detailSource:textModel,detailIntent:intent,detailReference:prior?previous.id:ref.id});
   pen=false;ghost=false;applied=true;refresh();
  });
  dialog.classList.add('layout-review','reviewed-guide');
  dialog.querySelector('[data-dismiss]').textContent='Keep my current guide';
  dialog.addEventListener('close',()=>{
   (project.entries??=[]).push({stage:applied?'Revision guide accepted':'Guide preview closed',
    text:(prior?nameFor(project,previous.id):ref.label)+'. '+(applied?'Replaced the guide with '+result.paths.length+' proposed paths.':'The current guide was unchanged.')+(intent?' Instructions: '+intent:''),
    created:new Date().toISOString()});
  },{once:true});
 })
}
function regionEditor(d,suggestion,review,options={}){
 const {selectedEdit,compose,proposal,initialMode,follow,reviewText,controlPreview,boundaryPreview,onCancel}=options;
 const mask=selectedEdit?.appliedMask||(suggestion?adviceMask(suggestion,d.map.width,d.map.height):d.mask||null);
 const parent=!suggestion&&d.appliedMask&&s.drafts.find(x=>x.id===d.parent);
 const compatible=parent&&parent.map.width===d.map.width&&parent.map.height===d.map.height;
 const index=s.drafts.indexOf(d),label=idFor(index);
 const instruction=reviewText||review?.instruction||selectedEdit?.localEdit?.instruction||suggestion?.intent||(!proposal&&!suggestion&&d.maskRecord?.instruction)||'';
 const maskRecord=selectedEdit?.localEdit||(!suggestion?d.maskRecord:null);
 const priorSelections=d.priorSelections||[];
 const priorLogs=priorSelections.map(item=>item.record.maskSha);
 const pastMasks=[...priorSelections];
 for(const child of s.drafts){
   if(child.parent!==d.id||!child.appliedMask||!child.localEdit||priorLogs.includes(child.localEdit.maskSha)||child.localEdit.maskSha===maskRecord?.maskSha)continue;
   priorLogs.push(child.localEdit.maskSha);
   pastMasks.push({mask:child.appliedMask,record:child.localEdit});
 }
 return openRegion({image:d.image,mask,suggestion,proposal,mode:initialMode,start:selectedEdit?.localEdit,
    instruction,maskRecord,strokeReview:options.strokeReview,observation:options.observation,balance:options.balance,onExplain:options.onExplain,controlPreview,boundaryPreview,pastMasks,exclusions:options.exclusions,manualBoundary:options.manualBoundary,
    reason:d.reason,preserve:d.retain,
    onCancel:review?.instruction&&!selectedEdit?()=>{
      onCancel?.();
      (s.entries??=[]).push({stage:label+' · Previous revision instruction (preview canceled)',text:review.instruction,created:new Date().toISOString()});
    }:null,previousRecord:d.localEdit,savedMask:d.mask,restrictToMask:!!compose,
    plan:compose?s.plan:d.plan,priorPlan:compose?d.plan:null,
    baseLabel:selectedEdit?'Adjust the original pixels of '+label+'. Saving creates a separate draft.':label+' · '+d.map.width+' × '+d.map.height+' px',
    onExport:src=>saveImage('mask-'+(index+1),src),
    previousMask:compatible?d.appliedMask:null,previousImage:compatible?parent.image:null,swatches:s.swatches||[],onTarget:async target=>{
   if(d.targets?.length>=8)throw Error('Remove a target before adding another. The limit is eight.');
   const targets=[...(d.targets||[]),target];await prepareTargets(d.image,targets);d.targets=targets;targetLog(d,target,'assigned');refresh()
 },onMask:async(mask,record)=>{
   const old=d.maskRecord;
   if(old||record)(s.entries??=[]).push({stage:label+' · Selection '+(!mask?'removed':d.mask?'replaced':'saved'),
     text:[record?.instruction,record?.origin,maskSummary(record||old),record?.selected&&record.selected+' pixels'].filter(Boolean).join(' '),created:new Date().toISOString()});
   if(old&&d.mask&&old.maskSha!==record?.maskSha){
     const history=d.priorSelections??=[];
     if(!history.some(v=>v.record.created===old.created&&v.record.maskSha===old.maskSha))history.push({record:old,mask:d.mask});
   }
   d.mask=mask;d.maskRecord=record;
   const settings=revisionState(d)?.settings;
   if(settings)delete settings.whole;
   if(compose){delete s.settings.whole;s.settings.targetMode='none'}
   if(mask&&review?.instruction&&!compose&&!follow&&initialMode==='mask'&&!boundaryPreview&&!selectedEdit){
    d.next=review.instruction;
    if(settings){settings.feedback=d.next;settings.separateNote=false}
   }
   if(follow&&mask){
    const state=revisionState(d);
    const reset=!state||unchanged(d.plan,state.plan)&&!editedInputs(d,state.settings);
    edit(d);
    if(reset){
     s.settings={...d.params,pixelId:undefined,targetMode:'none',separateNote:true};
     delete s.settings.whole;
    }
    refresh();$('referenceId')?.scrollIntoView({block:'center'});
   }else refresh();
 },onColor:result=>colorRevision(d,{...result,suggestion,review:result.restored?revisionContext(d,''):review||revisionContext(d,instruction)})})
}
function refinePaths(){
 const d=selected(),proposal=scopeAfter(d);
 if(!proposal)return toast('No revised paths were identified. You can select a region manually.');
 const note=d.plan.guideRevision?.note||d.revisionContext?.instruction||'';
 return regionEditor(d,null,null,{proposal,follow:true,reviewText:note});
}
function composeMask(){
 const d=pixelBase();if(!d)return;
 const scope=s.parent===d.id?guideScope(s.plan,d,true):null;
 const proposal=scope?.recommendation==='region'?scopeBefore(scope):null;
 return regionEditor(d,null,null,{proposal,compose:true,reviewText:parentDraft()?.next||s.plan.guideRevision?.note||''});
}
function reopenColor(){
 const child=selected(),base=s.drafts.find(d=>d.id===child.parent);
 if(!base||!child.localEdit)return;
 return regionEditor(base,null,child.revisionContext,{selectedEdit:child});
}
function inspectAdvice(d){
 const choices=d.advice.map((v,i)=>`<option value="${i}">${i+1}. ${esc(v.color)}</option>`).reverse().join('');
 const dlg=panel('Review a suggested accent',`<label class="field">Suggestion<select>${choices}</select></label><div class="adviceBody"></div>`,'Preview and edit selection',async el=>{
   await regionEditor(d,d.advice[+el.querySelector('select').value])
 });
 const select=dlg.querySelector('select');
 select.onchange=()=>{
   const a=d.advice[+select.value];
   dlg.querySelector('.adviceBody').innerHTML=[['Observation',a.observation],['Relationship to preserve',a.preserve],['Suggested change',a.change],['Risk',a.risk]].map(([name,value])=>`<p><b>${name}</b> ${esc(value)}</p>`).join('')
 };
 select.onchange();
}
function requestAccent(prefill){
 const d=selected();
 const form=panel('Request a regional color suggestion','<label class="field">Optional instruction<textarea maxlength="360" rows="3" placeholder="Describe the relationship to preserve."></textarea></label><p>Only the instruction above will accompany your original painting and this draft. You can review the selection before applying any change.</p>','Review request',async el=>{
   const intent=el.querySelector('textarea').value.trim();
   el.close();
   if(!await flyout('Request a regional color suggestion','Send the original painting and '+idFor(s.current)+' to Gemini'+(intent?' with this instruction. “'+intent+'”':'.')+' This uses one proposal request.'))return;
   let proposal;
   await run('Preparing a color suggestion',async()=>{
     proposal=await accentAdvice(s.st.source,d.image,intent,{mode,key});
     noteProposalUse();(d.advice??=[]).push({...proposal,intent});refresh()
   });
   if(proposal)inspectAdvice(d)
 })
 if(typeof prefill==='string')form.querySelector('textarea').value=prefill;
}
const studyReviews=new WeakMap();
function canInterpretStudy(note){
 return note.length<=240&&(mode==='gemini'||mode==='studio'&&access.feedbackReview&&access.remaining?.plans!==0&&!needsConnection('plans'));
}
async function refineStudy(){
 if(busy||!s?.st?.flat)return;
 if(studies(s).length>=16)return toast('This project already contains 16 color studies.');
 if(s.ps&&(s.rounds?.length||0)>=80)return toast('Save your project before starting a new series.');
 if(!canReviseStudy())return toast('Study revision is unavailable.');
 const session=s,base=s.st,prior=active(s),note=s.intent.trim(),method=mode;
 if(!note){$('intent')?.focus();return}
 const here=()=>s===session&&s.st===base&&active(s)===prior&&mode===method&&s.intent.trim()===note;
 const cost=mode==='studio'?(access.development?'One study request from the development allowance.':'One color study request on the workbench’s cloud account.'):'One paid image request on your Google project.';
 function readyForImage(){
  if(!here()||busy)return false;
  if(!canReviseStudy()||needsConnection('study')||mode==='studio'&&access.remaining?.study===0){
   toast(serviceMessage('study'));return false;
  }
  return true;
 }
 if(!readyForImage())return;
 async function generate(review,prompt,route){
  if(!readyForImage())return;
  await run('Preparing the flat color revision with Gemini',async()=>{
    const result=await reviseStudy(base,prompt,{mode:method,key});
    if(!here())throw Error('The active study changed. This result was not added to another version.');
    const trace=revisionRecord(review,prompt,route,review.model);
    // Check the returned pixels, not the model's description. A review cue
    // never replaces, discards or silently regenerates the artist's version.
    if(review.plan&&/^(?:edge-|inside)/.test(review.plan.rule)&&route!=='original'){
     try{
      const flag=await checkFills(base.flat,result.flat);
      if(flag)trace.comparison=fillCheckLabel(flag.area);
     }catch{trace.comparison='The color check was unavailable. Compare both versions before continuing.'}
    }
    if(review.plan?.rule==='remove-subject'&&route==='suggestion')
     trace.comparison='Check both the colors and the outlines in the edited areas. Compare the background and nearby forms with the previous study.';
    await addStudy(result.flat,'Revision of '+studyName(prior)+'. '+prompt,result.model,false);
    (s.studyRevisions??={})[active(s)]=trace;
    studyReviews.delete(session);
    s.intent='';studyAdvanced=false;
    if(mode==='studio')access=await availability().catch(()=>access);
    stage(0);
  });
 }
 async function verbatim(reason=''){
  if(!here())return;
  const copy=reason+'Send the original painting, this study and your exact wording to Gemini without a separate interpretation. “'+note+'” '+cost+' Your current version stays available.';
  if(await flyout('Revise with your own wording',copy,'Gemini','study',{label:'Generate revised study'}))await generate({prior,note},note,'direct');
 }
 function show(review){
  if(!readyForImage())return;
  const summary='Gemini will receive the original painting, this study and the instruction above. '+cost+' The result will appear as a separate version.';
  reviewStudy(panel,review,summary,(prompt,route)=>generate(review,prompt,route));
 }
 // Reopening an interpretation for the same source, version and exact note
 // neither charges twice nor carries a proposed edit to another branch.
 const cached=studyReviews.get(session);
 if(cached&&cached.note===note&&cached.prior===prior&&cached.mode===method&&cached.flat===base.flat)return show(cached);
 if(!canInterpretStudy(note))return verbatim(note.length>240?'Interpretation accepts up to 240 characters. Shorten your request to use it, or continue with the full text. ':'Image interpretation is unavailable. ');
 const ok=await flyout('Interpret your request','Gemini will review your original painting, this study and your request. You can edit the proposed instruction before generating a new image. This step uses one analysis request.','Gemini','plans',{label:'Interpret with Gemini',alternate:'Use my wording directly'});
 if(!ok||!here())return;
 if(ok==='alternate')return verbatim();
 let review;
 await run('Comparing your request with the painting and color study',async()=>{
  const evidence=await studyEvidence(base.flat);
  const brief=interpretationBrief(note,evidence);
  const {reading,model}=await readStudyIntent(base.source,base.flat,brief,{mode:method,key,guidedEdits:access.guidedEdits});
  const plan=proposeStudyInstruction(note,reading,evidence,base.measured?.palette);
  review={prior,note,flat:base.flat,mode:method,reading,model,evidence,brief,plan};
  studyReviews.set(session,review);
  if(method==='studio'){noteProposalUse();access=await availability().catch(()=>access)}
 });
 if(review&&here()&&$('intent'))show(review);
}
function planRevision(reviewPending=false){
 const d=selected(),number=idFor(s.current);
 const studyLabel=priorEvidence(d)?studyName(d.studyId||'flat'):'';
 const reviewText=value=>reviewImageLabels(value,number,studyLabel);
 const canReview=mode==='studio'&&access.feedbackReview&&access.remaining?.plans!==0;
 const observeImages=priorEvidence(d)&&canReview?async started=>{
   const approved=await flyout('Compare images without feedback','Send only the original, its color study and '+number+' to Gemini. No rendering prompt, decision or revision note will be included. This uses one proposal request.');
   if(!approved)return;
   started();
   try{
     const result=await readBeforeFeedback(s.st.source,priorEvidence(d).anchor,d.image);
     d.visualReading=result;
     (s.entries??=[]).push({stage:number+' · Independent Gemini comparison',text:reviewText(result),created:new Date().toISOString()});
     return result;
   }catch(error){logIssue(s,'Comparing three images',error);throw error}
   finally{Object.assign(access,await availability());if(!access.gemini||access.remaining?.plans===0)access.feedbackReview=false}
 }:null;
 const reviewImages=canReview?async(text,started,observation)=>{
   const prior=priorEvidence(d);if(prior&&observation)prior.observation=observation;
   const evidence=prior?'the original painting, the color study, '+number+' and its rendering prompt':'the original painting and '+number;
   const guideIndex=prior&&access.guidedEdits?indexGuide(d.plan):undefined;
   const inventory=guideIndex?' Include path numbers, positions, stroke widths and tones from the control drawing.':'';
   const approved=await flyout('Compare the painting and '+number,
    'Send '+evidence+' with this revision note to Gemini. “'+text+'”'+inventory+(observation?' Include this observation. “'+observation+'”':'')+' One proposal request will be used. No image will be changed.');
   if(!approved)return;
   started();
   try{
     return await interpretRevision(s.st.source,d.image,text,{mode,key,prior,guideIndex,guidedEdits:access.guidedEdits});
   }catch(error){logIssue(s,'Reviewing a revision note',error);throw error}
   finally{Object.assign(access,await availability());if(!access.gemini||access.remaining?.plans===0)access.feedbackReview=false}
 }:null;
 openFeedback({s,d,mode,access,reviewImages,observeImages,reviewText,reviewPending,onChoose:async result=>{
   if(d!==selected())throw Error('Return to the draft you were reviewing.');
   const {action,focus,protect,change,observation,reason,check}=result;
   const text=result.instruction||result.text;
   if(!['region','editor','reference','revise','compare-setting','suggest-accent','continue-series','target-score','measure','agreement'].includes(action))throw Error('Choose a revision tool.');
   const before={pendingInstruction:d.pendingInstruction,followUp:d.followUp,next:d.next};
   // A preview or a canceled comparison does not advance this branch.
   const schedule=()=>{
     if(result.text===d.pendingInstruction)d.pendingInstruction='';
     d.followUp=(result.after||'').slice(0,240);
   };
   if(['region','reference','revise'].includes(action))schedule();
   const log=[result.text,result.usePrompt&&result.action==='revise'&&'Proposed prompt selected for editing. '+result.revisedPrompt,result.instruction&&'First instruction. '+text,result.suggestedTool&&'Suggested tool. '+result.suggestedTool,'Selected tool. '+result.tool,observation&&'Visual observation. '+reviewText(observation),protect&&'Preserve. '+protect,change&&'Change. '+change,reason,check&&'Check. '+check].filter(Boolean).join(' ');
   (s.entries??=[]).push({stage:number+' · '+(result.source==='Gemini'?'Gemini review':'Local review')+' · '+(result.override?'Artist selection':'Revision plan'),text:log,created:new Date().toISOString()});
   if(action==='measure'&&focus==='grid'&&result.grid){
     return openContrastTable(result.grid);
   }
   if(action==='editor'){
     const current=revisionState(d);
     const matching=!current||unchanged(d.plan,current.plan);
     const pending=editedInputs(d,current?.settings);
     const independent=matching&&!pending;
     const manual=()=>{schedule();openInputRevision(d,text,independent);researchActions.editor()};
     if(matching&&!result.override&&result.intentRule!=='inspect-prompt'&&await offerDrawing(d.plan,text,{d,pending:pending?current.settings:null,index:result.guideIndex,drawing:result.drawing,reusePrompt:result.intentRule==='compare-prompt',onManual:manual,accept:schedule,previous:before}))return;
     return manual();
   }
   if(['reference','revise'].includes(action)){
     const settings=s.parent===d.id?s.settings:s.edits['r'+d.id]?.settings;
     const previous=new Set([d.next,settings?.feedback]);
     for(const note of previous){
       if(note&&note!==text)s.entries.push({stage:number+' · Previous revision instruction',text:note,created:new Date().toISOString()});
     }
     // Compare with the previous note before overwriting it. A note that
     // Compose filled in automatically is not an independent prompt edit.
     if(action==='reference'){
       const pending=revisionState(d);
       openInputRevision(d,text,!pending||unchanged(d.plan,pending.plan)&&!editedInputs(d,settings));
       $('referenceId')?.focus();
       $('referenceId')?.scrollIntoView({block:'center'});
       return;
     }
     d.next=text;
     if(settings){
       settings.feedback=text;
       settings.separateNote=false;
     }
     refresh();
   }
   if(action==='region'&&result.balance){
     // Only the visible detail pair and the approved request go to Gemini.
     const onExplain=canReview?async ({before,after,prompt})=>{
       if(!access.feedbackReview||access.remaining?.plans===0)throw Error('Gemini review is unavailable. Your local preview is still available.');
       const approved=await flyout('Compare these details with Gemini',
         'Send the two details shown here with this request. “'+prompt+'” Only the cropped images and this text will be shared. The mask and your other notes stay in the browser. This uses one proposal request.');
       if(!approved)return;
       try{
         const reply=await interpretRevision(before,after,prompt,{mode,key});
         return (reply.observation||'').replace(/\bimage 1\b/ig,'the unedited detail').replace(/\bimage 2\b/ig,'the preview').replace(/\bthe original painting\b/ig,'the unedited detail');
       }catch(error){logIssue(s,'Reviewing local contrast',error);throw error}
       finally{Object.assign(access,await availability());if(!access.gemini||access.remaining?.plans===0)access.feedbackReview=false}
     }:null;
     await regionEditor(d,null,revisionContext(d,text),{balance:result.balance,onExplain,proposal:result.pairScope,
       exclusions:protectionIds(text,d.plan),initialMode:'tone',onCancel:()=>Object.assign(d,before)});
     return;
   }
   if(action==='region'){
     // Only the artist's words may define a selection or numeric adjustment.
     // A model's description can be read alongside the image, never used as
     // a substitute coordinate or slider value.
     const stated=result.source==='Gemini'?interpretFeedback(text,{d,mode,access}).change:change;
     const tone=focus==='color'&&tonalRequest(stated||text);
     const exclusions=protectionIds(text,d.plan);
     const guide=activePathIds(text,d.plan)||(!result.override&&['mask','color'].includes(focus)&&
       describedStrokes(text,d.plan,indexGuide(d.plan),d.map.width,d.map.height));
     const prepared=!guide&&focus!=='target'&&focus!=='selection'&&!result.override&&
       /(?:刚才|之前|刚|这次|先前)?(?:修改|修|改|移动|调整|画|改动|修正)(?:过|完|后)?的(?:那几[条组]|这[些组])?(?:笔触|线条|线|路径|笔画|形状|部分)|\b(?:revised|edited|moved|adjusted|changed|modified)\s+(?:marks?|strokes?|shapes?|paths?|lines?|regions?)\b|\b(?:marks?|strokes?|lines?|paths?)\s+(?:we |I |you )?(?:just )?(?:changed|revised|moved|edited)\b/i.test(stated||text)?scopeAfter(d):null;
     const fromColor=!guide&&focus!=='target'&&focus!=='selection'?colorInNote(stated||text,protect):null;
     const proposal=result.pairScope||(guide?{...guide,precise:focus==='color'}:fromColor||prepared||null);
     const active=stated||text;
     const controlPreview=tone?requestedAdjustments(active):{};
     const boundaryPreview=focus==='selection'?requestedBoundary(active):null;
     await regionEditor(d,null,revisionContext(d,text),{proposal,exclusions,controlPreview,boundaryPreview,
       observation:result.source==='Gemini'?reviewText(observation):'',
       manualBoundary:!proposal&&focus!=='selection'&&needsSpecificBoundary(active),follow:!!prepared&&proposal===prepared&&focus==='mask',
       onCancel:()=>Object.assign(d,before),initialMode:tone?'tone':['target','color'].includes(focus)?'color':'mask'});
     return;
   }
   if(action==='revise'){
     edit(d);
     if(result.usePrompt&&result.revisedPrompt){
       const direction=s.plan.direction;
       s.plan=structuredClone(d.plan);s.plan.direction=direction;
       s.plan.prompt=result.revisedPrompt;s.plan.promptRevision=true;
       s.settings={...d.params,feedback:'',targetMode:'none',pixelId:undefined,usePrevious:d.params.refId===d.id};
       undo=[];refresh('prompt');$('prompt')?.focus();return;
     }
     const field=focus==='target'?$('targetMode'):$('feedback');
     if(field){field.focus();field.scrollIntoView({block:'center'})}
     return;
   }
   if(action==='continue-series')return startContinuation(text,result.earlierReading,result.after||'');
   if(action==='suggest-accent')return requestAccent(text);
   d.infoViewed=true;
   if(action==='compare-setting'){
     const request={instruction:text,after:result.after};
     compareSettings({s,d,mode,access,focus,suggestion:result.testValue,rerun:(...args)=>runComparison(...args,request)});
     return;
   }
   return researchActions[action]();
 }});
}
function guideInstruction(){
 return s.settings.feedback?.trim()||s.plan?.guideRevision?.note||(s.parent?parentDraft()?.next||parentDraft()?.intent:s.ps?.intent)||'';
}
function revisionState(d){
 return s.parent===d.id?{plan:s.plan,settings:s.settings}:s.edits['r'+d.id];
}
function openInputRevision(d,note,independent){
 const previous=d.next;
 d.next=note;
 edit(d);
 // Keep the source draft's actual inputs when testing one change.
 // Preserve any separate edits already made in the drawing editor.
 const auto=!s.settings.separateNote&&(s.settings.feedback===note||previous&&s.settings.feedback===previous);
 s.settings.separateNote=true;
 if(independent){
  const params=d.params;
  s.settings={...defaultSettings(),...params,separateNote:true,feedback:params.feedback||'',refId:params.refId||d.studyId||active(s),pixelId:undefined,targetMode:'none',usePrevious:false};
  if(!onGPU()){s.settings.reference=clamp(s.settings.reference);s.settings.structure=clamp(s.settings.structure)}
 }else if(auto){
   s.settings.feedback=d.params.feedback||'';
 }
 refresh();
}
async function offerDrawing(plan,note,{d,index,drawing,pending,onManual,accept,previous,reusePrompt=false}={}){
 const size=drawingSize(plan,s.st),last=d||parentDraft();
 const selectedReference=pending?.refId||d?.params?.refId||(!d&&referenceChoice()?.id);
 const src=figures(s).find(q=>q.id===selectedReference)?.src||
   (last&&studies(s).find(q=>q.id===last.studyId)?.flat)||s.st.flat;
 const promptMatch=reusePrompt&&d&&!pending&&!d.mask&&!d.appliedMask&&requestedDrawing(plan,note,size);
 if(reusePrompt&&!promptMatch)return false;
 const reference=promptMatch||canCompare(plan,note)?colorPreview(await bitmap(src),...size):null;
 const settings=pending||d?.params||s.settings;
 const warning=onGPU()&&settings.edgeSource==='reference'?'The renderer currently uses edges from the reference. Select the drawing as the edge source to test these changes.':
  onGPU()&&settings.structure===0?'Line guidance is currently off. Increase it to use these changes.':d?.mask?'The current mask limits the visible revision.':'';
 const rendered=d?colorPreview(await bitmap(d.image),...size):undefined;
 return showDrawingReview({plan,note,reference,rendered,draftImage:d?.image,size,index,drawing,promptMatch,inspect:!d,lock:!!d,pending:!!pending,warning,onManual,
  onApply:updated=>{
    accept?.();
    if(d)openInputRevision(d,note,!pending);
    const snapshot=lineSnapshot();
    if(d&&previous)snapshot.beforeReview={draft:d.id,...previous};
    undo.push(snapshot);
    if(undo.length>32)undo.shift();
    Object.assign(s.plan,updated);pen=false;
    const r=updated.guideRevision;
    const source=d||(selected()&&unchanged({...plan,...r.before},selected().plan)?selected():null);
    const stage=(source?nameFor(s,source.id):s.plan.title)+' · Drawing revision';
    (s.entries??=[]).push({stage,text:[note,...r.changes].join(' '),created:r.approved});
    refresh();
  }});
}
async function inspectDrawing(explain=true){
 const ok=await offerDrawing(s.plan,guideInstruction(),{onManual:()=>researchActions.editor()});
 if(!ok&&explain)toast('No further drawing change could be identified with confidence. You can still edit specific paths.');
}
function openContrastTable(requested){
 for(const draft of s.drafts)draft.infoViewed=true;
 returnLayer=layer;layer='analysis';
 if(s.stage===3){
  const d=selected();
  filters=d.comparison?{...d.comparison}:{...filters,base:returnLayer||compare==='guide'?origin(s,d):compare};
  if(requested){
    if(places[requested.cell])filters.cell=requested.cell;
    if(bands[requested.band])filters.band=requested.band;
    if(requested.source)filters.base='source';
  }
 }
 showPage();
}
const researchActions={
 'check-guide':inspectDrawing,
 'retry-connection':async()=>{
  await run('Checking service availability',async()=>{access=await availability();connectionNotice()});
 },
 'prepare-local':browserStudyForOriginal,
 'plan-revision':planRevision,
 'review-pending':()=>planRevision(true),
 'study-revision':refineStudy,
 'first-reading':()=>openFirstReading({session:s,onSave:()=>refresh()}),
 'compare-setting':()=>compareSettings({s,d:selected(),mode,access,rerun:runComparison}),
 'suggest-accent':requestAccent,
 'inspect-advice':()=>inspectAdvice(selected()),
 'note-rule':saveInstruction,'save-decision':saveDecision,
 'apply-rule':()=>chooseRule(s,refresh),
 'export-rule':()=>{const d=selected();if(d.rule&&d.sha===d.rule.sha)download('instruction-'+(s.current+1)+'.json',{format:'authorship-instruction-1',rule:d.rule})},
 'detail':detailedDrawing,
 'target-score':async()=>{const d=selected();saveNote(await scoreTargets(d.image,d.targets))},
 'apply-targets':applyTargets,
 'remove-target':()=>{
   const d=selected(),t=d.targets.pop();if(!t)return;
   d.removedTargets=[...(d.removedTargets||[]),t].slice(-8);
   targetLog(d,t,'removed');refresh()
 },
 'recover-target':async()=>{
   const d=selected(),t=d.removedTargets.at(-1);if(!t)return;
   const list=[...(d.targets||[]),t];await prepareTargets(d.image,list);
   d.targets=list;d.removedTargets.pop();targetLog(d,t,'restored');refresh()
 },
 'study-color':()=>openColorLab({source:s.st.source,flat:s.st.flat,title:studyName(active(s)),studyNumber:Number(active(s).slice(4))||1,swatches:s.swatches||[],swatchSources:s.swatchSources,onSwatches:(colors,sources)=>{s.swatches=colors;s.swatchSources=sources;refresh()},onApply:({image,description})=>addStudy(image,description,'Artist color correction'),onRecord:text=>{(s.entries??=[]).push({stage:studyName(active(s)),text});refresh()}}),
 'editor':()=>openPathEditor({plan:structuredClone(s.plan),flat:referenceChoice().src,width:drawingSize(s.plan,s.st)[0],height:drawingSize(s.plan,s.st)[1],palette:s.st.measured.palette,onApply:p=>{undo.push(lineSnapshot());s.plan=p;pen=false;refresh()}}),
 'region':()=>regionEditor(selected(),null,null,{reviewText:selected().next||''}),'regional-check':checkRegionalService,
 'refine-paths':refinePaths,'compose-mask':composeMask,'reopen-color':reopenColor,
 'applied-mask':()=>saveImage('mask-'+(s.current+1),selected().appliedMask),
 'toggle-scope':()=>{s.settings.whole=!s.settings.whole;refresh()},
 'measure':()=>{const {pair,d}=inspectPair();return openColorLab({source:pair.src,flat:s.st.flat,target:d.image,swatches:s.swatches||[],swatchSources:s.swatchSources,title:pair.label+' compared with '+idFor(s.current)})},
 'agreement':()=>{showDraftComparison();$('edge-share')?.scrollIntoView({block:'nearest'})},
 'continue-series':startContinuation,'copy-note':copyNote,
 'edit-instructions':()=>{stage(0);$('intent')?.focus()},
 'priorities':()=>stage(0),
 'previous-priorities':()=>{s.intent=s.ps.savedIntent||'';stage(0)}
};

const actions={
 ...researchActions,
 'review-stroke':()=>{
   const d=selected(),goal=strokeGoal(d);
   if(!goal)return toast('Return to the draft that used the connecting line.');
   return regionEditor(d,null,revisionContext(d,goal.words),{initialMode:'tone',reviewText:goal.words,strokeReview:goal});
 },
 home:backToStart,
 'resume-last':()=>resumeDesk(lastDesk),
 resume:()=>resumeDesk('project'),
 samples:showSamples,
 'start-sample':()=>chooseSample(sampleIndex),
 'resume-sample':()=>resumeDesk('example'),
 'select-method':()=>{ready=false;paintPage()},
 'browser-study':()=>{ready=true;paintPage()},
 'ai-study':async()=>{
 if(studies(s).length>=16)return toast('This project already contains 16 color studies.');
 if(mode==='studio'&&!await flyout('Create a flat color study','Send the original painting and Sophia’s instructions for flat color studies to Google Gemini.'+(s.st.pending?' No composition will be generated yet.':' Your current study will remain available.'),'Gemini','study'))return;
 if(mode==='gemini'&&!await flyout('Create a flat color study','Send the original painting and Sophia’s instructions to Google. This is one paid '+imageModel+' image request on your project.'))return;
 await run('Preparing the flat color study with Gemini',async()=>{
   const original=s.st;
   const st=await study(original.source,{mode,key});
   if(original.pending){
     s.st=await studyMaps(st);
     ready=true;stage(0);
   }else await addStudy(st.flat,'',st.model);
   if(mode==='studio'){access=await availability();connectionNotice()}
 })
 },
 upload:()=>$('file').click(),restore:()=>$('restore').click(),directions:()=>nextPlans(),fresh:()=>nextPlans(true),render:createDraft,
 'download-study':()=>saveImage('flat-study',s.st.flat),
 'toggle-guidance':toggleLineGuidance,
 'preview-layout':previewLayout,
 'show-options':()=>{document.querySelector('[data-choice="'+s.idx+'"]')?.focus({preventScroll:true});document.querySelector('.proposal-intro')?.scrollIntoView({block:'start'})},
 choose:()=>edit(),alternatives:()=>stage(s.ps?1:0),
 'remove-path':removePath,
 points:()=>setDrawingTool(false),pen:()=>setDrawingTool(true),ghost:()=>{
   ghost=!ghost;
   document.querySelector('.compose img.ghost').style.opacity=ghost?'.17':'0';
   document.querySelector('[data-do="ghost"] .reference-verb').textContent=referenceVerb(ghost);
 },
 undo:()=>{if(undo.length){restoreLines(undo.pop())}else toast('There are no line edits to undo.')},
 reset:()=>{undo.push(lineSnapshot());restoreLines(s.drafts.find(d=>d.id===s.parent)?.plan||previewPlan(s.idx))},
 download:()=>saveImage('draft-'+(s.current+1),selected().image),
 save:saveSession,log:logRecord,archive:openArchive,exports:exportChoices,print:printArchive,
 csv:()=>download('session-contrast.csv',csvData(s),'text/csv;charset=utf-8'),
 analysis:()=>openContrastTable(),
 back:()=>{layer=layer==='archive'?'':returnLayer;showPage()},
 revise:()=>{
   const d=selected();
   edit(d);
   if(d.mask){
     delete s.settings.whole;
     delete s.settings.pixelId;
     s.settings.targetMode='none';
     refresh();
   }
 }
};
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 const a=b.dataset;
 if('dismiss' in a){const modal=b.closest('dialog');if(modal.open)modal.close();return}
 if('zoom' in a){$('zoomArt').src=b.querySelector('img').src;$('zoom').showModal();return}
 if(!s){
   if(a.do==='upload'||a.do==='restore')return actions[a.do]();
   if(!a.do)return;
   b.disabled=true;
   try{await startup}finally{b.disabled=false}
   if(!s)return;
 }
 if(a.disclose){
   const panel=$(a.disclose);
   panel.hidden=!panel.hidden;
   if(a.disclose==='review-measure-options-panel'&&!panel.hidden)updateDraftComparison();
   
   b.setAttribute('aria-expanded',String(!panel.hidden));
   return;
 }
 if(b.id==='scale-info'||b.matches('.spread .method-info[aria-controls],.process-record .method-info[aria-controls]')){
   const guide=$(b.getAttribute('aria-controls'))
   // Only collapse help when it shares the same space below a row of buttons.
   // Closing help higher on the page would move the button under the pointer.
   const actions=b.closest('.sketch-actions,.compose .guide-grid');
   if(actions)for(const other of actions.querySelectorAll('.method-info[aria-expanded="true"]')){
     if(other===b)continue;
     $(other.getAttribute('aria-controls')).hidden=true;
     other.setAttribute('aria-expanded','false');
   }
   guide.hidden=!guide.hidden
   if(b.id==='edgeSource-info')refreshEdgeExample();
   b.setAttribute('aria-expanded',String(!guide.hidden))
   return
 }
 if(b.id==='show-method'){
   const open=$('measurements').hidden;
   showMeasurements(open);
   if(open)$('measurements').scrollIntoView({block:'nearest'});
   return
 }
 if(a.stage!==undefined){isEntry=false;stage(+a.stage)}
 if(a.choice!==undefined){if(s.idx!==+a.choice){remember();s.idx=+a.choice;s.plan=null;s.parent=null;ghost=true}refresh();document.querySelector('[data-choice="'+s.idx+'"]')?.focus({preventScroll:true})}
 if(['measure','coverage','agreement','target-score','compare-setting'].includes(a.do)&&s&&selected())selected().infoViewed=true;
 if(a.do&&Object.hasOwn(actions,a.do))try{await actions[a.do]()}catch(error){toast(error.message);$('alert').scrollIntoView({block:'nearest'})}
 if(a.version!==undefined){s.current=+a.version;compare=selected().controlled?.sourceId||origin(s,selected());stage(3)}
 if(a.read){stageDecision('reading',a.read);refresh();document.querySelector('[data-read="'+a.read+'"]')?.focus({preventScroll:true})}
 if(a.verdict){stageDecision('choice',a.verdict);refresh();document.querySelector('[data-verdict="'+a.verdict+'"]')?.focus({preventScroll:true})}
 if(a.cell!==undefined){filters.cell=+a.cell;const buttons=all('[data-cell]'),i=buttons.indexOf(b);refresh();all('[data-cell]')[i]?.focus({preventScroll:true})}
});
document.addEventListener('toggle',e=>{
 if(e.target.id!=='study-advanced'||!e.target.isConnected)return;
 const opened=e.target.open&&!studyAdvanced;studyAdvanced=e.target.open;
 if(opened)e.target.scrollIntoView({block:'nearest'});
},true);
document.addEventListener('toggle',e=>{if(e.target.id==='advanced')drawer=e.target.open},true);
document.addEventListener('input',e=>{
 if(!s)return;
 const el=e.target,v=el.value;
 if(el.id==='proposal-note'&&s.stage===1){
   const {settings}=currentProposal(true);
   settings.feedback=v;settings.separateNote=true;
 }
 if(el.id==='prompt'){
   s.plan.prompt=v;
   if($('promptSource'))$('promptSource').textContent=promptSource();
   const note=$('placementReview');
   if(note)note.textContent=placementReview(v);
   updateDrawingReview();updateGuideStatus();
 }
 if(el.id==='inline-strength'){
   const field=$('tune-structure');field.value=v;field.dispatchEvent(new Event('input',{bubbles:true}));return;
 }
 if(el.id==='seed')s.settings.seed=Number.isFinite(el.valueAsNumber)?el.valueAsNumber:-1;
 if(el.id==='intent'){s.intent=v;reflectInstructions(e.inputType==='insertText'&&!!e.data&&e.data.length===1)}
 if(el.dataset.ruleField&&layer==='archive'){
  selected().ruleDraft=Object.fromEntries(all('[data-rule-field]').map(n=>[n.dataset.ruleField,n.value]));
  $('instruction-state').textContent='Save this instruction before using it in Compose.';
 }
 if(['reason','retain','next'].includes(el.id)&&$('decision-status')){
  $('decision-status').textContent='Notes updated. Save decision to confirm.';
  document.querySelector('[data-do="save-decision"]').disabled=false;
 }
 if(el.id==='reason'||el.id==='retain')stageDecision(el.id,v);
 if(el.id==='next'){
  const d=selected(),settings=revisionState(d)?.settings;
  if(settings&&!settings.separateNote&&settings.feedback===d.next)settings.feedback=v;
  d.next=v;
 }
 if(el.id==='feedback'){s.settings.feedback=v;s.settings.separateNote=true;updateGuideStatus();if($('placementReview'))$('placementReview').textContent=placementReview(s.plan.prompt)}
 if(el.dataset.param==='structure'&&+v===0&&s.settings.structure>0)s.settings.suspendedStructure=s.settings.structure;
 if(el.dataset.param){el.style.setProperty('--amount',100*v/el.max+'%');s.settings[el.dataset.param]=+v;$(el.dataset.param+'-v').value=settingValue(el.dataset.param,+v);if(el.dataset.param==='reference'&&$('reference-effect'))$('reference-effect').textContent=referenceEffect();if(el.dataset.param==='lora')updateDependencies();if(el.dataset.param==='structure'){if(+v>0)delete s.settings.suspendedStructure;updateScope()}}
});
document.addEventListener('change',async e=>{
 const el=e.target;
 if(!s)await startup;
 if(el.id==='file'&&el.files[0]){
 const f=el.files[0];el.value='';
 if(f.size>16*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type))return toast('Choose a single JPG, PNG or WebP under 16 MB.');
 await loadArt(f.name.replace(/\.\w+$/,''),f)
 }
 if(el.id==='restore'&&el.files[0]){let f=el.files[0];el.value='';if(!await replaceStudy())return;await run('Reopening your drawings',()=>restoreSession(f))}
 if(el.id==='retainLines'&&!busy){
  const previous=s.st;const lines=el.checked;
  const versioned=!!(s.otherStudies?.length||s.ps||s.drafts.length||s.rounds?.length||s.entries?.length);
  const target=lines?'Flat color with contours':'Flat color regions';
  await run('Updating the color study',async()=>{
   if(versioned&&s.ps&&(s.rounds?.length||0)>=80)throw Error('Save your project before starting a new series.');
   const matching=versioned&&studies(s).find(item=>item.model===target);
   if(matching){
     remember();await switchStudy(matching);stashRound(s);
   }else{
     const updated=await study(previous.source,{lines});
     if(s.st!==previous)return;
     if(versioned){
       // Never replace a study referenced by a sketch, a note or a draft.
       await addStudy(updated.flat,'',updated.model,false);
     }else{
       updated.originalMap=previous.originalMap;
       updated.flatMap=analyze(await bitmap(updated.flat));
       s.st=updated;
     }
   }
  });
  if(s.st===previous)el.checked=previous.model==='Flat color with contours';
  else if(!isEntry&&!layer&&!s.stage)refresh('retainLines');
 }
 if(el.id==='edgeSource'){s.settings.edgeSource=el.value;updateScope()}
 if(el.id==='pixelBase'){delete s.settings.whole;s.settings.pixelId=el.value;s.settings.targetMode='none';refresh('pixelBase')}
 if(el.id==='targetMode'){s.settings.targetMode=el.value;updateScope()}
 if(el.id==='adapterStep')s.settings.adapterStep=+el.value;
 if(el.id==='referenceId'){s.settings.refId=el.value;s.settings.usePrevious=el.value===parentDraft()?.id;refresh('referenceId')}
 if(el.id==='previousRound'&&el.value!=='')await run('Restoring proposals',()=>restoreRound(+el.value));
 if(el.id==='previousStudy')await run('Opening study',async()=>{remember();await switchStudy(el.value);stashRound(s);stage(0)});
 if(el.id==='review-version'){
  s.current=Number(el.value);
  compare=selected().controlled?.sourceId||origin(s,selected());
  refresh('review-version');return;
 }
 if(el.id==='compare'){
  const opened=$('review-measure-options-panel')?.hidden===false;
  compare=el.value;refresh('compare');if(opened)showDraftComparison();
 }
 if(el.id==='focus')s.settings.focus=el.value;

 if(['band','baseline'].includes(el.id)){if(el.id==='baseline')filters.base=el.value;else filters[el.id]=+el.value;refresh(el.id)}
});
$('connect').onclick=async()=>{
 if(busy)return;
 if(!key){
  $('connect').disabled=true;
  try{
   if(!s)await startup;
   else access=await availability();
  }finally{$('connect').disabled=false}
  if(busy||document.querySelector('dialog[open]'))return;
 }
 const option=mode;
 $('access').textContent=key?'Your Gemini key is connected for this tab only.':
   access.disconnected?'The cloud connection could not be verified. Your processing method has not changed. Reopen Settings to check again.':
   access.development?'Development session. '+(access.study&&access.gemini?'Gemini is available. ':'Gemini availability could not be confirmed. ')+
    (access.cloud?'ComfyUI is available. ':'ComfyUI availability could not be confirmed. ')+
    'Gemini development budget remaining: $'+(access.developmentRemaining/1000000).toFixed(2)+'. '+(access.remaining?.render===0?'Test rendering is unavailable.':'Provider spending limits still apply to test renders.'):
   access.visitorRequestLimit===null&&access.cloud&&access.gemini?'Gemini and ComfyUI are available. No personal API key is required.':
   access.remaining?'Remaining shared requests today: '+access.remaining.study+' for color studies, '+access.remaining.plans+' for proposals and reviews, '+access.remaining.render+' for rendering.':
   access.cloud?'Choose how to prepare the study and generate each draft.':'Cloud rendering is unavailable. Your processing method has not changed.';
 $('comfy').parentElement.hidden=false;
 $('studioMethod').hidden=false;
 $('guidedMethod').hidden=!access.cloud&&mode!=='guided';
 connectionNotice();
 $('own').open=!!key||mode==='hybrid'||mode==='gemini';
 $('disconnect').hidden=!key;$('authArea').hidden=!!key;
 document.querySelector('input[name="method"][value="'+option+'"]').checked=true;$('settings').showModal();$('settings-options').scrollTop=0;$('settingsTitle').focus({preventScroll:true});
};
// Keep the title, Close and Apply visible while the additional methods open.
$('own').addEventListener('toggle',()=>{
 if(!$('settings').open)return;
 const container=$('settings-options');
 const keyOptions=$('own');
 keyOptions.style.minHeight='';
 if(!keyOptions.open||container.scrollHeight<=container.clientHeight){container.scrollTop=0;return}
 // Align the open section with the top rule so a previous paragraph
 // cannot be left hanging above the expanded settings on short screens.
 const start=keyOptions.getBoundingClientRect().top-container.getBoundingClientRect().top+container.scrollTop;
 const bottom=parseFloat(getComputedStyle(container).paddingBottom);
 keyOptions.style.minHeight=Math.max(0,container.clientHeight-bottom+2)+'px';
 container.scrollTop=start+1;
});
$('settings').onclose=()=>{$('key').value=''};
$('verify').onclick=async()=>{
 const k=$('key').value.trim();$('key').value='';$('verify').disabled=true;
 try{const names=await checkKey(k);if(!names.length)throw Error('Neither model is available.');key=k;$('access').textContent='Connected for this tab. Model access depends on your project quota.';$('authArea').hidden=true;$('disconnect').hidden=false;document.querySelector('input[value="hybrid"]').checked=true}
 catch(e){$('access').textContent=e.message||'Could not verify your key.';$('settings-options').scrollTop=0;}
 finally{$('verify').disabled=false}
};
$('disconnect').onclick=async()=>{
 key='';mode='studio';$('settings').close();
 if(s?.st&&!s.ps&&s.st.model!==imageModel)ready=false;
 paintPage();access=await availability();connectionNotice();
};
$('saveSetup').onclick=async()=>{
 const method=document.querySelector('input[name="method"]:checked').value;
 if(['hybrid','gemini'].includes(method)&&!key){$('own').open=true;$('access').textContent='Connect your own key to use Gemini.';$('key').focus();return}
 mode=method;
 if(s?.st&&!s.ps&&s.st.model!==imageModel)ready=!cloudStudy();
 if(!onGPU()&&s?.settings){s.settings.reference=clamp(s.settings.reference);s.settings.structure=clamp(s.settings.structure)}
 $('settings').close();paintPage();
 if(s?.st?.pending&&!cloudStudy())await browserStudyForOriginal();
};
$('zoom').onclick=e=>{if(e.target.id==='zoom')$('zoom').close()};
// Check available methods without opening any painting or generating a study.
const startup=availability().then(caps=>{
 access=caps;
 // A failed status check must never select a different method.
 mode='studio';ready=false;
 s=blank('',null);clearView();paintPage()
});
// Only expose active controls once the module and its event handlers are ready.
// File pickers can already open while the cloud status check finishes.
$('connect').textContent='Settings';
for(const entry of document.querySelectorAll('#connect,#open-session,#welcome .actions [data-do]'))entry.disabled=false;
