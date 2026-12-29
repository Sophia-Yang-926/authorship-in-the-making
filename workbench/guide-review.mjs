// A proposed change is a local, reversible drawing. Nothing in a proposal
// is executed by the model, and opening one never starts a rendering.
import {panel} from './process.mjs?v=wb23';
import {pairedProof,relatedRequest,fragmentProof,restrictFragments} from './mark-intent.mjs?v=research14';
import {cleanStyles,guideImage,renderPaths} from './path-editor.mjs?v=research3';
import {spansGap,gapProof} from './span-gap.mjs';
import {indexGuide,resolveEdits} from './guide-operations.mjs?v=research9-wb23';
import {visibleValue} from './guide-features.mjs?v=research9';
import {namedScope} from './guide-scope.mjs?v=research8-wb23';
import {contactRule,separateLines,linePreview} from './guide-contact.mjs?v=research8-wb23';
import {twoFields} from './guide-intersections.mjs?v=research5';
import {suggestRelations,pairedNote,inspectPairCount} from './guide-relations.mjs?v=research8-wb23';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const list=items=>new Intl.ListFormat('en').format(items);
// Imported styles can have their keys in a different order. Stroke order
// and point order matter. The order of the fields describing a stroke does not.
function same(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
}
export const snapshot=g=>structuredClone({paths:g.paths,styles:g.styles,ground:g.ground,guideCanvas:g.guideCanvas});
export const unchanged=(a,b)=>a&&b&&same(snapshot(a),snapshot(b))&&a.prompt===b.prompt;
export function editedInputs(draft,settings){
 if(!settings)return false;
 const p=draft.params;
 if(['seed','structure','reference','variation','focus','lora'].some(k=>settings[k]!==p[k]))return true;
 if((settings.edgeSource||'guide')!==(p.edgeSource||'guide')||
    (settings.adapterStep||120)!==(p.adapterStep||120))return true;
 if(settings.pixelId||settings.targetMode&&settings.targetMode!=='none')return true;
 if(settings.refId&&settings.refId!==draft.id&&settings.refId!==p.refId)return true;
 if(settings.separateNote)return (settings.feedback||'')!==(p.feedback||'');
 return !!settings.feedback&&![p.feedback,draft.next].includes(settings.feedback);
}

export function drawingSize(plan,st){
 const r=st.height/st.width;
 if(plan?.ground&&r>=1.6&&r<=1.95)return [512,896];
 return plan?.guideCanvas||[st.width,st.height];
}

export function colorPreview(img,w,h){
 const el=document.createElement('canvas');
 const k=150/Math.min(w,h);
 el.width=Math.max(1,Math.round(w*k));el.height=Math.max(1,Math.round(h*k));
 if(el.width*el.height>180000)return;
 const ctx=el.getContext('2d');
 ctx.drawImage(img,0,0,el.width,el.height);
 return ctx.getImageData(0,0,el.width,el.height);
}
export function canCompare(plan,note){
 return !!(plan?.paths?.length&&note&&(twoFields(note)||contactRule(note)||restrictFragments(note)||relatedRequest(plan,note)||(plan.ground&&pairedNote(note,plan.prompt))));
}
function describe(q){
 const detail=q.changed.map(t=>t.from.map(i=>String(i+1)).join(' and ')+(t.at!==undefined?' over shape '+(t.at+1):''));
 const changes=['Reshape paired strokes along the '+(q.changed[0].axis==='y'?'vertical':'horizontal')+' axis. Original paths '+list(detail)+'.'];
 if(q.tonal)changes.push('Increase the contrast between overlapping paths in the drawing only. The color reference stays unchanged.');
 if(q.toned?.length)changes.push('Adjust the gray value of '+(q.toned.length===1?'shape ':'shapes ')+list(q.toned.map(i=>String(i+1)))+' to keep the overlapping strokes distinct.');
 if(q.removed.length)changes.push('Omit paths '+list(q.removed.slice().sort((a,b)=>a-b).map(i=>String(i+1)))+' to match the requested placement and openings.');
 if(q.underpaint)changes.push('Add '+q.underpaint+' supporting '+(q.underpaint===1?'shape':'shapes')+' behind the existing marks.');
 if(q.crossings)changes.push('Add '+q.crossings+' short '+(q.crossings===1?'line':'lines')+' transverse to the paired strokes.');
 if(q.hatches)changes.push('Repeat a group of '+q.hatches+' parallel marks measured in the reference study.');
 if(q.unlocated.length)changes.push('Review manually. No clear match in the '+list(q.unlocated)+'.');
 return changes;
}
export function proposeDrawing({plan,note,index,drawing,reference,rendered,size,inspect=false,detail=true,promptMatch}){
 const [width,height]=size;
 const original=indexGuide(plan);
 if(index&&!same(original,index))return;
 if(promptMatch){
  const v=suggestRelations({plan,note:plan.prompt,width,height,reference,fields:detail,crossings:detail,reviewPrompt:true});
  if(!v||v.unlocated?.length)return;
  const guide={paths:v.paths,styles:v.styles,ground:v.ground,guideCanvas:plan.guideCanvas};
  const revised=inspectPairCount(guide,plan.prompt,size);
  if(revised?.count!==promptMatch.expected)return;
  return {guide,changes:describe(v),relation:true,
     support:!!(v.underpaint+v.crossings+v.hatches+v.toned.length),removed:v.removed.length};
 }
 if(spansGap(note))return gapProof(plan,note,size,drawing);
 // An inferred whole-path deletion would destroy a requested fragment.
 // If the intersection or direction is uncertain, leave the editor manual.
 if(restrictFragments(note)&&!pairedNote(note,plan.prompt)&&!relatedRequest(plan,note))return fragmentProof(plan,note,size,original,drawing?.fixed||[]);
 if(relatedRequest(plan,note))return pairedProof({plan,note,reference,size,drawing});
 const direction=contactRule(note);
 if(direction){
  const result=separateLines(plan,direction,size,drawing?.fixed||[]);
  if(!result)return;
  return {guide:snapshot(result.guide),selection:result.drop,omission:true,removed:true,
   changes:['The artist checked the highlighted paths before removing them.',
    'Omit '+direction+' '+(result.drop.length===1?'path ':'paths ')+list(result.drop.map(String))+'. No contact with a distinct filled shape was detected in the drawing.']};
 }
 // Use a geometric correction when the note specifies a relation, rather
 // than interpreting the whole instruction as another rendering prompt.
 const relation=!twoFields(note)&&canCompare(plan,note)&&
  !/[%％]|\bpath(?:s)?\s*#?\d|第\s*\d|仅|只改|不动|别动|\bonly\s+(?:move|change|scale|shift)\b/i.test(note);
 if(relation){
  const v=suggestRelations({plan,note,width,height,reference,fields:detail,crossings:detail,fixed:drawing?.fixed||[]});
  if(v&&!v.unlocated.length){
   return {guide:{paths:v.paths,styles:v.styles,ground:v.ground,guideCanvas:plan.guideCanvas},changes:describe(v),relation:true,
    support:!!(v.underpaint+v.crossings+v.hatches+v.toned.length),removed:v.removed.length};
  }
 }
 if((inspect&&!twoFields(note))||!original)return;
 const v=resolveEdits({plan,drawing,index:original,note,width,height});
 if(!v)return;
 if(v.inferred&&v.inferred.some(i=>!visibleValue(original[i-1],rendered)))return;
 const disputed=v.inferred||v.operations.moves.flatMap(m=>m.ids).filter(id=>drawing?.fixed?.includes(id));
 const selection=v.inferred||v.operations.moves.flatMap(m=>m.ids);
 const verified=disputed?.length?{selection,inferred:true,changes:['The artist confirmed the selection by position and shape in the drawing.',...v.changes]}:{};
 return {guide:{paths:v.paths,styles:v.styles,ground:v.ground,guideCanvas:plan.guideCanvas},changes:v.changes,...verified,removed:v.operations.moves.some(m=>m.op==='erase')};
}

// A model may misidentify a mark and infer the wrong protected paths.
// A second, drawing-only interpretation requires explicit confirmation.
// Only offer it for a unique geometric target with no named path conflict.
export function drawingAlternative({plan,note,index,drawing,size,inspect}){
 if(inspect||contactRule(note)||spansGap(note)||restrictFragments(note)||!drawing||!index||!same(indexGuide(plan),index))return;
 const scope=namedScope(note);
 const constraints=note
   .replace(/(?:其余|周围|其他|旁边)(?:的)?(?:线|线条|笔触|形状|色块)?(?:全部|一律|都)?(?:不动|别动|不要改|不能动)/g,'')
   .replace(/\bdo not move (?:the )?(?:patch|plane|shape|field) (?:behind|under) (?:them|the strokes|the lines)\b/gi,'');
 if(scope.unclear||scope.ids.length||scope.blocked.length||twoFields(note)||
    /(?:do not|don't|never|not|avoid)\s+(?:change|remove|edit|move|modify|delete|touch|shift)|不要(?:改|动|调|删除)|不能(?:改|动)|别(?:挪|改|动)/i.test(constraints))return;
 const [width,height]=size;
 const local=resolveEdits({plan,note,index,width,height});
 const m=local?.operations.moves[0];
 if(!m||local.operations.moves.length!==1)return;
 const modelIds=[...new Set(drawing.moves?.flatMap(change=>change.ids)||[])];
 const disagrees=local.inferred&&modelIds.length&&
   (m.ids.some(id=>!modelIds.includes(id))||modelIds.some(id=>!m.ids.includes(id)));
 if(!disagrees&&!m.ids.some(id=>drawing.fixed?.includes(id)))return;
 if(!['length','width','move','spacing','scale'].includes(m.op))return;
 return {guide:{paths:local.paths,styles:local.styles,ground:local.ground,guideCanvas:plan.guideCanvas},
   changes:['The drawing and image review identified different paths. The artist confirmed the selection by position.',...local.changes],
   selection:m.ids,dispute:modelIds,removed:false};
}

export function showDrawingReview({plan,note,index,drawing,reference,rendered,draftImage,size,promptMatch,inspect=false,lock=false,pending=false,warning='',onApply,onManual}){
 const args={plan,note,index,drawing,reference,rendered,size,inspect,promptMatch};
 let choice=proposeDrawing(args)||(!promptMatch&&drawingAlternative(args));
 // A light control shape can become dark in the image. Do not treat these
 // as the same mark. Expose the discrepancy before any path can change.
 const unverified=choice||rendered&&draftImage&&proposeDrawing({...args,rendered:null});
 const mismatch=unverified?.selection&&!unverified.clip&&!unverified.bridge&&!unverified.coupled&&rendered&&draftImage&&
   unverified.selection.some(id=>!visibleValue(indexGuide(plan)[id-1],rendered));
 if(mismatch){
   choice={...unverified,changes:['The rendered value differed from the drawing. The artist confirmed the path in the drawing.',...unverified.changes]};
 }
 if(!choice)return false;
 const dispute=choice.dispute?.length?'The image review identified '+(choice.dispute.length>1?'paths ':'path ')+list(choice.dispute.map(String))+'. ':'';
 const compareDraft=(mismatch||choice.dispute||choice.clip||choice.bridge||choice.coupled)&&draftImage;
 const base=snapshot(plan),initial=choice;
 const direction=choice.relation&&!drawing?.fixed?.length&&contactRule(note,true);
 // In a multi-part request, keep the inferred supporting marks and the
 // request to remove isolated lines as two independently reversible edits.
 const filtered=q=>direction?linePreview(q.guide,direction,size,note):null;
 const extra=filtered(initial);
 const text=pending?'Your current reference, prompt and rendering settings will be retained. They may differ from the reviewed draft.':lock?'The rendering prompt, reference, seed and strengths will be copied from the reviewed draft.':'The prompt and rendering settings will stay as shown in Compose.';
 const html='<p class="fine">'+esc(note)+'</p>'+
  (promptMatch?'<details data-prompt-review><summary>Review the current prompt</summary><p class="fine">'+esc(plan.prompt)+'</p></details>':'')+
  '<div class="drawingProof">'+
  (compareDraft?'<figure><img data-draft alt="Current rendered draft"><figcaption>Rendered draft</figcaption></figure>':'')+
  '<figure><img data-before alt="Current control drawing"><figcaption>Current drawing</figcaption></figure>'+
  '<figure><img data-after alt="Proposed control drawing"><figcaption>Proposed drawing</figcaption></figure></div>'+
  (choice.selection?'<p>'+(choice.bridge?'The highlighted paths would extend across the gap. Check both ends against the rendered draft.':choice.clip?'The proposed drawing retains the parts of fine dark lines inside the filled shapes. Check where each line stops.':choice.coupled?'These pairs were identified by their spacing and direction in the drawing. Check their position against the rendered draft.':mismatch?'The value of the highlighted shape differs between the drawing and the rendered draft. Confirm the path in the drawing, or select a different area manually.':choice.omission?'The highlighted lines in the current drawing do not touch a distinct filled shape. Check the selection before removing them.':choice.inferred?'The selection is based on the position and shape of marks in the drawing. Check that they correspond to the intended forms in the painting.':dispute+'The drawing suggests a different selection based on the position and shape of the marks.')+' The selected paths are outlined in rust for review only.</p><label class="observation"><input type="checkbox" data-verify> I intend to '+(choice.omission?'remove ':'edit ')+(choice.selection.length===1?'path ':'paths ')+list(choice.selection.slice().sort((a,b)=>a-b).map(String))+'.</label>':'')+
  (choice.support?'<label class="observation"><input type="checkbox" data-support> Include the additional shapes and strokes inferred from the study</label>':'')+
  (extra?'<label class="observation" data-contact-label><input type="checkbox" data-contact> <span></span></label>':'')+
  '<ul data-changes></ul>'+
  '<p class="fine">'+esc(text)+' The next rendering may also change areas outside the edited paths.'+(warning?' '+esc(warning):'')+'</p>';
 const draw=g=>guideImage(g,...size);
 const dialog=panel('Review drawing changes',html,'Apply to drawing',()=>{
   if(choice.selection&&!dialog.querySelector('[data-verify]').checked)return false;
   if(!same(snapshot(plan),base))throw Error('The original drawing has changed. Review it again.');
   const revision={before:base,note:String(note).slice(0,360),changes:promptMatch?['Compared the current drawing with its saved prompt. '+plan.prompt,...choice.changes]:choice.changes,approved:new Date().toISOString()};
   onApply({...choice.guide,guideRevision:revision});
 });
 dialog.classList.add('drawingDialog');
 const verify=dialog.querySelector('[data-verify]');
 if(verify){
   const apply=dialog.querySelector('[data-confirm]');apply.disabled=true;
   verify.onchange=()=>{apply.disabled=!verify.checked};
 }
 const comparison=dialog.querySelector('.drawingProof');
 if(compareDraft){comparison.classList.add('with-draft');comparison.querySelector('[data-draft]').src=draftImage}
 const [width,height]=size;
 comparison.classList.toggle('landscape',width>=height*1.35);
 const illustrate=(img,guide)=>{
   img.src=draw(guide);
   if(!choice.selection||(choice.omission||choice.clip)&&img.hasAttribute('data-after'))return;
   // Highlight the proposed selection on a separate, noninteractive overlay.
   // Never pass display colors into the actual drawing or the renderer.
   const surface=document.createElement('div');
   surface.className='selectionProof';
   const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');
   overlay.setAttribute('aria-hidden','true');
   overlay.setAttribute('viewBox','0 0 '+width+' '+height);
   overlay.innerHTML=renderPaths(guide,width,height);
   for(const item of [...overlay.children]){
      if(!choice.selection.includes(Number(item.dataset.contour)+1)){item.remove();continue}
      item.removeAttribute('data-contour');
      item.setAttribute('stroke','#a2462d');
      item.setAttribute('stroke-opacity','0.88');
      item.setAttribute('fill','none');
      item.setAttribute('stroke-width','1.6');
      item.setAttribute('vector-effect','non-scaling-stroke');
   }
   img.before(surface);surface.append(img,overlay);
 };
 illustrate(dialog.querySelector('[data-before]'),base);
 const filter=dialog.querySelector('[data-contact]');
 let unfiltered=initial;
 const render=()=>{
  choice=unfiltered;
  if(filter){
   const option=unfiltered===initial?extra:filtered(unfiltered);
   const label=filter.closest('label');
   label.style.display=option?'':'none';
   if(option){
    const n=option.drop.length;
    const change=[
      n?'Omit '+n+' isolated '+direction+(n===1?' line':' lines'):'',
      option.trim?'Trim '+option.trim.length+' thin dark '+direction+(option.trim.length===1?' line':' lines')+' at the edges of filled shapes':''
    ].filter(Boolean).join('. ');
    label.querySelector('span').textContent=change;
    if(filter.checked)choice={...unfiltered,guide:option.guide,changes:[...unfiltered.changes,change+'.']};
   }
  }
  illustrate(dialog.querySelector('[data-after]'),choice.guide);
  dialog.querySelector('[data-changes]').innerHTML=choice.changes.filter(c=>!choice.selection||!/The artist (?:checked|confirmed) /.test(c)).map(c=>'<li>'+esc(c)+'</li>').join('');
 };
 const details=dialog.querySelector('[data-support]');
 if(details){
   // Extra marks are an interpretation. Keep them optional, and show the
   // precise difference before allowing the artist to adopt any of them.
   details.checked=true;
   const minimal=proposeDrawing({...args,detail:false});
   if(minimal){
    details.onchange=()=>{
     unfiltered=details.checked?initial:minimal;
     if(filter)filter.checked=false;
     render();
    };
   }else{details.checked=true;details.disabled=true}
 }
 if(filter)filter.onchange=render;
 if(onManual){
   const button=document.createElement('button');button.type='button';
   button.textContent='Edit manually';button.dataset.manual='';button.onclick=()=>{dialog.close();onManual()};
   dialog.querySelector('[data-dismiss]').before(button);
 }
 render();
 return true;
}

// Imported sessions are data, never instructions to reapply an operation.
export function readGuideProof(plan){
 const valid=a=>Array.isArray(a)&&a.length===2&&a.every(x=>Number.isInteger(x)&&x>=128&&x<=1024);
 const fields=valid(plan.guideCanvas)?{guideCanvas:[...plan.guideCanvas]}:{};
 const r=plan.guideRevision,g=r?.before;
 if(!r||!Array.isArray(g?.paths)||!g.paths.length||g.paths.length>64||
   !g.paths.every(p=>Array.isArray(p)&&p.length>=2&&p.length<=125&&p.every(v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0&&n<=1)))||
   !Array.isArray(r.changes)||r.changes.length>12||r.changes.some(s=>typeof s!=='string'||s.length>720)||
   typeof r.note!=='string'||r.note.length>360||typeof r.approved!=='string'||r.approved.length>40)return fields;
 const before={paths:g.paths,styles:cleanStyles(g.styles,g.paths)};
 if(typeof g.ground==='string'&&/^#([a-f0-9]{2})\1\1$/i.test(g.ground))before.ground=g.ground;
 if(valid(g.guideCanvas))before.guideCanvas=[...g.guideCanvas];
 fields.guideRevision={before,note:r.note,changes:r.changes.slice(),approved:r.approved};
 return fields;
}
