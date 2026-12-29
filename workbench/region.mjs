import {pairedPreview} from './relation-values.mjs';
import {measureStroke} from './stroke-check.mjs?v=adaptive10';
import {recommend,areaFacts,reviewRequest,previewMeans,comparisonCaution} from './local-balance.mjs?v=adaptive10';
import {colorPlate,adjustRegion,regionReadings,sampleRegion,reshape} from './regional-color.mjs?v=research9-wb23';
import {guideMask,pathRadius,colorMask,showGuide,hitPath} from './regional-plan.mjs?v=research13-wb23';
import {checkedRecord,regionalRecord,toneLabel} from './regional-record.mjs?v=research9-wb23';
import {fingerprint} from './decisions.mjs?v=wb23';
// Grayscale PNG masks. Black is protected, white is fully editable. Preserve
// fractional edge coverage to match the masks used in the original Koi study.
function surface(w,h){
 const canvas=document.createElement('canvas');
 canvas.width=w; canvas.height=h;
 return canvas.getContext('2d',{willReadFrequently:true});
}
async function pixels(src,size,strict=false){
 if(!src)throw Error('Select a draft and an editable area first.');
 const img=new Image();
 img.src=src;
 await img.decode();
 const {width:w,height:h}=size||img;
 if(strict&&(img.width!==w||img.height!==h))throw Error('The selection does not match this draft’s dimensions.');
 if(!w||!h||w*h>8388608)throw Error('Use a draft up to eight megapixels for regional editing.');
 const ctx=surface(w,h);
 ctx.drawImage(img,0,0,w,h);
 return ctx.getImageData(0,0,w,h);
}
function encode(frame){
 const ctx=surface(frame.width,frame.height);
 ctx.putImageData(frame,0,0);
 return ctx.canvas.toDataURL('image/png');
}
function selection(frame){
 const bits=new Uint8Array(frame.width*frame.height);
 const rgba=frame.data;
 // Also read transparent overlays by alpha. Opaque black remains protected in grayscale masks.
 let channel=0;
 for(let i=3;i<rgba.length;i+=4)if(rgba[i]<255){channel=3;break}
 for(let n=0;n<bits.length;n++)bits[n]=rgba[4*n+channel];
 return bits;
}
// Read a saved mask at the source resolution. Do not downscale masks
// silently. Alpha controls coverage if the PNG has any transparent pixels.
export async function readMaskFile(file,size){
 if(!file||file.size<33||file.size>16*1024*1024)throw Error('Choose a PNG mask up to 16 MB.');
 const bytes=new Uint8Array(await file.slice(0,24).arrayBuffer());
 if(![137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82].every((v,i)=>bytes[i]===v))throw Error('Choose a PNG mask.');
 const header=new DataView(bytes.buffer);
 if(header.getUint32(16)!==size.width||header.getUint32(20)!==size.height)
    throw Error('Choose a mask that matches this draft ('+size.width+' × '+size.height+' px). The selection is unchanged.');
 const url=await new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(reader.result);
  reader.onerror=reader.onabort=()=>reject(Error('The mask could not be read.'));
  reader.readAsDataURL(file.type==='image/png'?file:file.slice(0,file.size,'image/png'));
 });
 const frame=await pixels(url,size,true);
 let alpha=false,gray=true;
 for(let i=0;i<frame.data.length;i+=4){
  const d=frame.data;if(d[i+3]!==255)alpha=true;
  if(d[i]!==d[i+1]||d[i]!==d[i+2])gray=false;
 }
 if(!gray&&!alpha)throw Error('Use a grayscale PNG or a transparent overlay.');
 const bits=selection(frame);
 if(!bits.some(Boolean))throw Error('This mask has no editable pixels. The selection is unchanged.');
 return {from:await fingerprint(url),source:alpha?'alpha':'grayscale',frame:makeMask(size,bits)};
}
function makeMask({width:w,height:h},bits){
 const frame=surface(w,h).createImageData(w,h),rgba=frame.data;
 for(let i=0,n=0;i<rgba.length;i+=4,n++){
  rgba[i]=rgba[i+1]=rgba[i+2]=bits[n];
  rgba[i+3]=255;
 }
 return frame;
}
function compare(before,after,bits){
 const a=before.data,b=after.data,total=a.length/4;
 let changed=0,exterior=0,exteriorChanged=0;
 for(let i=0,n=0;i<a.length;i+=4,n++){
  const different=a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2];
  if(different)changed++;
  if(bits&&!bits[n]){
   exterior++;
   if(different)exteriorChanged++;
  }
 }
 return {changed,exterior,exteriorChanged,total};
}
// Rebuild the target union from the original color regions. A saved mask may
// have been encoded by a different browser, so compare coverage, not PNG bytes.
export async function verifyTargetBoundary(source,output,appliedMask,union){
 const before=await pixels(source);
 const expected=selection(await pixels(union,before,true));
 const used=selection(await pixels(appliedMask,before,true));
 if(expected.some((n,i)=>n!==used[i]))throw Error('The applied selection differs from the assigned color regions.');
 const stats=compare(before,await pixels(output,before,true),expected);
 if(stats.exteriorChanged)throw Error('Pixels outside the assigned color regions no longer match the source draft.');
 return stats;
}
export async function pixelChange(reference,result){
 const before=await pixels(reference);
 const {changed,total}=compare(before,await pixels(result,before));
 return {changed,total};
}
async function verify(before,frame,bits){
 const image=encode(frame);
 // Measure the PNG that goes into the archive, including any canvas color conversion.
 const stats=compare(before,await pixels(image,before,true),bits);
 if(stats.exteriorChanged)throw Error('Pixels outside the selection changed. The revision was not saved.');
 return {image,stats};
}
// A two-pixel Gaussian transition inside the boundary only. The renderer need not
// support inpainting: the unselected part is taken directly from the parent draft.
function feather(bits,w,h){
 const k=[.054488685,.244201342,.402619946,.244201342,.054488685];
 const blur=new Float32Array(bits.length),alpha=new Float32Array(bits.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let v=0;
  for(let dx=-2;dx<=2;dx++)v+=bits[y*w+Math.min(w-1,Math.max(0,x+dx))]*k[dx+2];
  blur[y*w+x]=v/255;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(!bits[y*w+x])continue;
  let v=0;
  for(let dy=-2;dy<=2;dy++)v+=blur[Math.min(h-1,Math.max(0,y+dy))*w+x]*k[dy+2];
  alpha[y*w+x]=v*bits[y*w+x]/255;
 }
 return alpha;
}
export async function composite(parent,render,mask,{feathered=false}={}){
 const before=await pixels(parent);
 const bits=selection(await pixels(mask,before,true));
 if(!bits.some(Boolean))throw Error('The selection is empty. Mark a region to redraw.');
 const after=await pixels(render,before);
 // A bounded GPU pass already softened the interior edge. Reimpose only
 // the hard exterior there, including after any size conversion.
 const alpha=feathered?bits.map(v=>Number(v>0)):feather(bits,before.width,before.height);
 for(let n=0;n<bits.length;n++)for(let i=n*4;i<n*4+4;i++){
  after.data[i]=Math.round(before.data[i]+alpha[n]*(after.data[i]-before.data[i]));
 }
 return verify(before,after,bits);
}

function stroke(ctx,{tool,points,diameter,subtract=false,intersect=false}){
 ctx.beginPath();
 const [x,y]=points[0];
 ctx.moveTo(x,y);
 for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
 ctx.fillStyle=ctx.strokeStyle=tool==='erase'||subtract?'black':'white';
 if(tool==='polygon'||tool==='lasso'){
   ctx.closePath();
   if(intersect){
    // Clear only the exterior. Areas that were black stay protected.
    ctx.rect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.fillStyle='black';
   }
   ctx.fill('evenodd');
 }
 else if(points.length===1){ctx.arc(x,y,diameter/2,0,2*Math.PI);ctx.fill()}
 else{ctx.lineJoin=ctx.lineCap='round';ctx.lineWidth=diameter;ctx.stroke()}
}
function tint(before,bits,color,amount,frame){
 frame.data.set(before.data);
 const target=color.slice(1).match(/../g).map(c=>parseInt(c,16));
 for(let n=0;n<bits.length;n++)if(bits[n]){
  for(let c=0;c<3;c++){
   const i=n*4+c;
   frame.data[i]=Math.round(before.data[i]+amount*bits[n]/255*(target[c]-before.data[i]));
  }
 }
 return frame;
}

export async function openRegion({image,mask,previousMask,previousImage,onMask,onColor,onTarget,swatches=[],suggestion,
   plan,priorPlan,proposal,mode:initialMode,maskRecord,observation='',instruction='',start,previousRecord,balance,onExplain,strokeReview,
   restrictToMask=false,onExport,baseLabel='',manualBoundary=false,savedMask,onCancel,controlPreview={},boundaryPreview,pastMasks=[],exclusions=[],reason='',preserve=''}){
 const before=await pixels(image),{width:w,height:h}=before;
 let plate;
 const lab=()=>plate??=colorPlate(before);
 if(strokeReview&&!mask){
  const measured=measureStroke(before,plan,strokeReview);
  if(measured){proposal=measured.proposal;controlPreview=measured.controlPreview}
  else manualBoundary=true;
 }
 const initial=mask?selection(await pixels(mask,before,true)):new Uint8Array(w*h);
 const previous=previousMask?makeMask(before,selection(await pixels(previousMask,before,true))):null;
 const base=makeMask(before,initial),layer=surface(w,h);
 const dialog=document.createElement('dialog');
 dialog.className='region-editor'+(h>1.3*w?' portrait-plate':'');
 dialog.setAttribute('aria-labelledby','region-title');
 dialog.innerHTML=`
  <div class="region-row region-heading">
   <h2 id="region-title">Regional revision</h2>
   <div class="region-options-row region-confirm"><button class="region-close">Cancel</button><button class="primary region-apply"></button></div>
  </div>
  <small class="region-error" role="alert" hidden></small>
  <div class="region-columns">
   <div class="region-plate">
    <div class="region-meta"><p class="region-source fine" hidden></p><small class="region-origin" hidden></small></div>
    <canvas tabindex="0" aria-label="Select regions on the current draft" aria-describedby="region-keys"></canvas>
    <div class="region-row">
     <small class="region-count"></small>
     <button class="region-overlay" aria-pressed="false">Show selection</button>
     <button class="region-original" aria-pressed="false">View unedited draft</button>
    </div>
    <small id="region-keys">Use the arrow keys to position the cursor, Shift to move faster and Space to mark a point.</small>
    <div class="region-note" hidden>
     <h3>Your revision note</h3>
     <p dir="auto"></p>
    </div>
   </div>
   <div class="region-options" tabindex="0" role="region" aria-label="Guidance and editing tools">
    <div class="region-advice">
     <div class="region-observation" hidden><h3>Gemini observation</h3><p dir="auto"></p></div>
     <h3 class="region-help-title">Workbench guidance</h3>
     <div class="region-proposal" hidden>
      <p class="fine"></p>
      <div class="region-options-row">
       <button class="region-use">Preview selection</button>
       <button class="region-pairs">Include gaps</button>
      </div>
     </div>
     <p class="fine region-manual" hidden></p>
     <p class="hint region-method" role="status" aria-live="polite" id="region-next"></p>
     <div class="balance-actions" hidden>
      <div class="balance-pair" hidden>
       <figure><canvas aria-label="Detail before adjustment"></canvas><figcaption>Before<span></span></figcaption></figure>
       <figure><canvas aria-label="Detail with current settings"></canvas><figcaption>Preview<span></span></figcaption></figure>
      </div>
      <button type="button" class="balance-preview primary" hidden>Preview suggestion</button>
      <details class="balance-data" hidden><summary>How this was measured</summary><p class="fine"></p></details>
      <button type="button" class="balance-explain" hidden>Ask Gemini about this area</button>
      <div class="balance-reading" hidden><h3>Gemini interpretation of the detail</h3><p class="fine"></p><div class="measured-note" hidden><h3>Measured change</h3><p class="fine"></p></div></div>
     </div>
     <small class="region-locked" hidden></small>
    </div>
    <div class="region-selection">
     <div class="region-section-head"><h3>Select an area</h3><button class="method-info" type="button" aria-expanded="false" aria-label="About select an area" aria-controls="region-tools-help">i</button></div>
     <div class="region-help" id="region-tools-help" hidden><p><b>Brush</b> marks the area to edit. <b>Eraser</b> removes areas from your selection. <b>Lasso</b> encloses a freehand outline.</p><p>Use <b>Polygon</b> for straight sides, <b>Sample color</b> for similar pixels or <b>Guide paths</b> to follow sketch lines when available.</p></div>
     <div class="region-options-row region-tools" role="group" aria-label="Selection tool">
     <button data-tool="brush" aria-pressed="true">Brush</button>
     <button data-tool="erase" aria-pressed="false">Eraser</button>
     <button data-tool="lasso" aria-pressed="false">Lasso</button>
     </div>
     <details class="region-extras">
      <summary>More selection tools</summary>
      <div class="region-options-row region-tools" role="group" aria-label="More selection tools">
     <button data-tool="polygon" aria-pressed="false">Polygon</button>
     <button data-tool="sample" aria-pressed="false">Sample color</button>
     <button data-tool="path" aria-pressed="false">Guide paths</button>
    </div>
     </details>
     <p class="fine region-tool-hint" hidden></p>
    </div>
    <div class="region-sample" hidden>
     <label>Color tolerance <output></output><input type="range" min="1" max="50" value="12"></label>
     <label class="observation"><input type="checkbox" class="region-connected" checked> Connected pixels only</label>
    </div>
    <div class="region-path" hidden>
     <label>Path numbers<input type="text" class="region-indices" maxlength="230" placeholder="2, 5, 7"></label>
     <label>Margin <output></output><input type="range" min="0" max="48" value="0"></label>
     <button class="region-path-add">Select paths</button>
     <small class="region-picked" aria-live="polite"></small>
    </div>
    <label class="field region-combine" hidden>Selection method
     <select id="region-combine">
      <option value="add">Add to selection</option>
      <option value="subtract">Subtract from selection</option>
      <option value="intersect">Keep only the overlap</option>
     </select>
    </label>
    <label class="region-size">Brush diameter <output></output><input type="range" min="1"></label>
    <div class="region-polygon" hidden>
     <small>Mark at least three corners, then close the shape.</small>
     <button class="region-finish">Close polygon</button>
    </div>
    <div class="region-options-row region-history-buttons" role="group" aria-label="Selection history">
     <button class="region-undo">Undo</button>
     <button class="region-redo">Redo</button>
     <button class="region-clear">Clear selection</button>
    </div>
    ${previous?'<button class="region-reuse">Use the previous edit boundary</button>':''}
    <details class="region-prior" hidden>
     <summary>Earlier selections on this draft</summary>
     <label>Saved selection<select class="region-past"></select></label>
     <p class="region-history-note fine"></p>
     <button class="region-load">Preview earlier selection</button>
    </details>
    <details class="region-refine">
     <summary>Refine selection</summary>
     <label>Boundary width <output></output><input type="range" min="1" max="32" value="4"></label>
     <div class="region-options-row">
      <button class="region-grow">Expand</button><button class="region-shrink">Contract</button>
      <button class="region-invert">Invert</button><button class="region-mask-view" aria-pressed="false">View mask</button>
      <button class="region-import">Load mask image</button>
      <input type="file" class="region-mask-file" accept="image/png" hidden>
      <button class="region-export">Save mask image</button>
     </div>
     <small>Use a PNG at ${w} × ${h} px. White selects pixels and black protects them. In a transparent image, opacity defines the selection.</small>
    </details>
    <div class="region-adjust">
     <div class="region-section-head"><h3>Choose an adjustment</h3><button class="method-info" type="button" aria-expanded="false" aria-label="About choose an adjustment" aria-controls="region-methods-help">i</button></div>
     <div class="region-help" id="region-methods-help" hidden><p><b>Local redraw</b> saves an area for the next render. Review the settings before you generate a new image.</p><p><b>Lightness and color</b> changes existing colors. Lightness controls how light or dark they appear, chroma sets color intensity and hue shifts colors around the color wheel.</p><p><b>Color accents</b> blends one color into the selection. Both color tools preview changes on this device. Save as new draft keeps a separate version.</p></div>
     <div class="region-options-row region-modes" role="group" aria-label="Revision method">
      <button data-mode="mask" aria-pressed="true">Local redraw</button>
      <button data-mode="tone" aria-pressed="false">Lightness and color</button>
      <button data-mode="color" aria-pressed="false">Color accents</button>
     </div>
     <p class="fine region-mode-hint"></p>
    </div>
    <div class="region-tones" hidden>
     <label>Lightness <output></output><input id="region-lightness" type="range" value="0" min="-40" max="40"></label>
     <label>Chroma <output></output><input id="region-chroma" type="range" value="0" min="-100" max="100"></label>
     <label>Hue <output></output><input id="region-hue" type="range" value="0" min="-180" max="180"></label>
     <div class="region-options-row"><button class="region-reset">Reset adjustments</button></div>
    </div>
    <div class="region-tint" hidden>
     <label class="region-row">Accent color <input type="color" value="#ebb656"></label>
     ${onTarget?'<div class="region-options-row region-swatches" role="group" aria-label="Saved colors"></div>':''}
     <label class="region-amount">Opacity <output></output><input type="range" min="1" max="100" value="85"></label>
     ${onTarget?'<details class="region-assign"><summary>Use this color as a target</summary><small>Keep the color and selection for comparison or a later redraw. The opacity and preview are not saved. To keep this preview, choose Save as new draft.</small><button class="region-target">Save target color only</button></details>':''}
    </div>
    <div class="region-submit">
     <button class="region-save-only">Save selection without adjusting color</button>
     ${previousImage?'<button class="region-recover" disabled>Restore selected pixels from the parent draft</button>':''}
     <button class="region-remove"  hidden>Remove saved mask</button>
    </div>
   </div>
  </div>`;
 const $=selector=>dialog.querySelector(selector);
 const area=$('canvas');
 area.width=w;area.height=h;
 area.style.setProperty('--art-ratio',String(w/h));
 const ctx=area.getContext('2d'),frame=ctx.createImageData(w,h);
 const size=$('.region-size input'),color=$('[type=color]'),amount=$('.region-amount input');
 size.max=Math.max(2,Math.round(Math.min(w,h)/3));
 size.value=Math.max(1,Math.round(Math.min(w,h)/22));
 if(onTarget)for(const hex of swatches){
   if(!/^#[0-9a-f]{6}$/i.test(hex))continue;
   const button=document.createElement('button');button.textContent=hex;button.style.borderLeft='1em solid '+hex;
   button.onclick=()=>{color.value=hex;paint()};$('.region-swatches').append(button);
 }
 const toneInputs=['lightness','chroma','hue'].map(key=>$('#region-'+key));
 const [lightness,chroma,hue]=toneInputs;
 const tone=()=>({lightness:+lightness.value,chroma:+chroma.value,hue:+hue.value});
 const tolerance=$('.region-sample input'),connected=$('.region-connected'),margin=$('.region-path input[type=range]'),radius=$('.region-refine input');
 const combine=$('#region-combine');
 const combination=()=>combine.value==='intersect'?{intersect:true}:combine.value==='subtract'?{subtract:true}:{};
 const overlay=$('.region-overlay'),showMask=$('.region-mask-view');
 const original=$('.region-original'),apply=$('.region-apply'),remove=$('.region-remove');
 const error=$('.region-error');
 apply.setAttribute('aria-describedby','region-next');
 if(instruction.trim()){
   $('.region-note p').textContent=instruction.trim();
   $('.region-note').hidden=false;
 }
 const seen=suggestion?[suggestion.change,suggestion.risk].filter(Boolean).join(' '):observation;
 if(seen){
   $('.region-observation p').textContent=seen;
   if(suggestion)$('.region-observation h3').textContent='Gemini color suggestion';
   $('.region-observation').hidden=false;
 }
 if(suggestion)color.value=suggestion.color;
 if(baseLabel)$('.region-source').hidden=false;
 if(!start&&initialMode==='tone'){
  for(const el of toneInputs)if(controlPreview[el.id?.slice(7)]!==undefined)el.value=controlPreview[el.id.slice(7)];
 }
 if(start?.kind==='tone'){lightness.value=start.lightness;chroma.value=start.chroma;hue.value=start.hue}
 if(start?.kind==='color'){color.value=start.color;amount.value=start.opacity}
 const readyProposal=proposal&&!!(plan||proposal.kind==='color');
 const initialSteps=maskRecord?.steps?structuredClone(maskRecord.steps):mask?[{tool:suggestion?'suggestion':'initial'}]:[];
 const seedOrigin=maskRecord?.origin||(suggestion?'Gemini color suggestion':mask?'Saved selection':'Manual selection');
 let confirmed=false;
 let tool=balance?'sample':'brush',mode=restrictToMask?'mask':initialMode||(suggestion?'color':'mask'),pointer=null,keyboard=null,busy=false;
 $('.region-modes').hidden=restrictToMask;
 $('[data-tool=path]').hidden=!plan;
 $('.region-export').hidden=!onExport;
 const auto=$('.region-proposal');
 if(manualBoundary){
   const tip=$('.region-manual');
   tip.textContent=strokeReview?'The stroke could not be isolated reliably. Use Sample color or trace it with Brush to adjust the area yourself.':mask?'The saved area may differ from your note. Check its boundary or clear the selection.':'Your note does not define an exact boundary.';
   tip.hidden=false;
 }
 if(readyProposal){
  auto.hidden=false;
  $('.region-proposal p').textContent=mask?'The saved selection is active. Replace it with the proposed area below or adjust its boundary. You can undo either change.':proposal.explanation;
  $('.region-pairs').hidden=!proposal.groups?.length;
  $('.region-pairs').textContent='Include gaps between strokes';
  $('.region-use').textContent=proposal.sample?'Reselect matched pixels':proposal.extension?'Select new segments':proposal.layers?.length?'Select changed overlaps':proposal.kind==='guide'?'Follow paths':'Select matching pixels';
 }
 if(start&&start.kind==='tone')mode='tone';
 if(start&&start.kind==='color')mode='color';
 let edits=[],redo=[],points=[],bits=initial,selected=0;
 const studioRecord=!!plan;
 const prior=$('.region-past'),loaded=new Map(),locking=$('.region-locked');
 if(pastMasks.length){
  $('.region-prior').hidden=false;
  for(const [i,{record:r}] of pastMasks.entries()){
    const opt=document.createElement('option');opt.value=i;
    const label={mask:'Mask',tone:'Tone edit',restore:'Restoration',color:'Accent'}[r.kind]||'Selection';
    opt.textContent=(i+1)+'. '+label+' · '+r.selected.toLocaleString('en-US')+' px';
    prior.append(opt);
  }
  const describe=()=>{const r=pastMasks[Number(prior.value)].record;
    $('.region-history-note').textContent=[r.instruction||r.origin,r.created.slice(0,16).replace('T',' ')+' UTC'].filter(Boolean).join(' · ')};
  prior.addEventListener('change',describe);describe();
 }
 // Protect explicitly excluded guide paths throughout operations such as
 // grow, brush and invert. A new selection may have different exclusions.
 const locks=new Map();
 const excluded=ids=>[...new Set([...(ids||[]),...exclusions])];
 if(exclusions.length){
  const prior=initialSteps.findLast(e=>e.blocked?.length)?.blocked;
  initialSteps.push({tool:'exclude',blocked:excluded(prior)});
 }
 function protect(){
  const seed=edits.findLast(e=>['clear','guide','reuse','toneRange','saved','import'].includes(e.tool))||initialSteps.findLast(e=>e.blocked?.length);
  const ids=plan&&seed?.blocked?.filter(n=>n>=1&&n<=plan.paths.length)||[];
  locking.hidden=!ids.length;
  if(!ids.length)return;
  const token=ids.join(', ');
  locking.textContent=(ids.length===1?'Path ':'Paths ')+token+' excluded. Clear the selection to remove this constraint.';
  if(!locks.has(token))locks.set(token,guideMask({ids,padding:1},plan,null,w,h));
  const fixed=locks.get(token);
  for(let i=0;i<fixed.length;i++)if(fixed[i])bits[i]=0;
 }
 function selectionMessage(text){error.textContent=text;error.hidden=false;error.scrollIntoView?.({block:'nearest'})}
 function sampleOptions(){return {tolerance:+tolerance.value,connected:connected.checked===true}}
 function slider(input,unit){
  input.previousElementSibling.textContent=input.value+unit;
  input.style.setProperty('--amount',100*(input.value-input.min)/(input.max-input.min)+'%');
 }
 let committed=base,reference=base,trial=null,reading='',pendingReview=false;
 const assist=$('.balance-actions'),suggest=$('.balance-preview'),ask=$('.balance-explain');
 const info=$('.balance-data'),readingBox=$('.balance-reading'),pair=$('.balance-pair');
 const details=balance?Array.from(pair.querySelectorAll('canvas')):[];
 let pairKey='',observed=null;
 const activeMask=()=>mode==='tone'&&trial?.weights||bits;
 function compareDetails(show){
  pair.hidden=!show;
  if(!show)return;
  const key=JSON.stringify(tone());
  if(pairKey===key)return;
  pairKey=key;reading='';observed=previewMeans(lab(),frame,activeMask());
  const {width,height,x,y}=trial.crop;
  for(const [i,el] of details.entries()){
   el.width=width;el.height=height;
   el.getContext('2d').putImageData(i?frame:before,-x,-y);
   el.nextElementSibling.querySelector('span').textContent=tone().chroma&&!tone().lightness?'Mean chroma '+observed['c'+i]+'\u00a0C*':
    tone().lightness&&!tone().chroma?'Mean lightness '+observed['l'+i]+'\u00a0L*':observed['l'+i]+' L* and '+observed['c'+i]+'\u00a0C*';
  }
 }
 if(balance){
  dialog.classList.add('balance-editor');
  $('#region-title').textContent='Local contrast';$('#region-title').tabIndex=-1;
  overlay.setAttribute('aria-pressed','true');
  $('.region-adjust').hidden=true;
  $('.region-tones').insertAdjacentHTML('afterbegin','<h3>Your adjustments</h3>');
 }
 function invalidate(){
  if(!balance||reference===committed)return;
  reference=committed;trial=null;reading='';pairKey='';observed=null;
  info.open=false;
  for(const el of toneInputs){el.value=0;slider(el,el===lightness?' L*':el===chroma?'%':'°')}
  overlay.setAttribute('aria-pressed','true');showMask.setAttribute('aria-pressed','false');
  original.setAttribute('aria-pressed','false');
 }
 function previewLocal(){
  const current=edits.at(-1);
  const aligned=current?.tool==='guide'&&current.padding===0&&current.geometry==='contours'&&
    current.ids.join()===proposal?.ids?.join();
  trial=balance.pairs?pairedPreview(before,lab(),bits,balance,plan,aligned):recommend(before,lab(),bits,balance);
  if(trial.control){
   for(const el of toneInputs)el.value=trial.control[el.id.slice(7)];
   overlay.setAttribute('aria-pressed','false');
  }
  showMask.setAttribute('aria-pressed','false');
  update();$('.region-options').scrollTop=0;
 }
 function guideTrial(fallback,preview,maskView,highlight){
  if(readyProposal)auto.hidden=!!trial?.control;
  const ready=!!selected&&!points.length&&pointer===null;
  const proposed=trial?.control;
  const numeric=Object.values(tone()).some(Boolean);
  const changed=proposed&&!Object.entries(tone()).every(([k,v])=>v===proposed[k]);
  const viewing=!!proposed&&!highlight&&!preview&&!maskView;
  assist.hidden=!ready||preview||maskView;
  suggest.hidden=!!trial&&!changed;
  suggest.textContent=changed?'Restore suggestion':'Preview suggestion';
  info.hidden=!trial?.inside;
  if(trial?.inside){
   const detail=(trial.paired?trial.method+' '+areaFacts(trial):areaFacts(trial)+' '+(trial.method||''))+' These values describe color differences. They cannot determine what a viewer will notice.';
   if(info.querySelector('p').textContent!==detail)info.querySelector('p').textContent=detail;
  }
  compareDetails(!!(trial?.inside&&numeric&&ready&&!highlight&&!preview&&!maskView));
  ask.hidden=pair.hidden||!onExplain||!!reading||!observed?.changed;
  if(!pair.hidden&&!observed?.changed)apply.disabled=true;
  dialog.classList.toggle('reviewing-detail',!pair.hidden);
  $('.region-adjust').hidden=true;
  ask.disabled=pendingReview;ask.textContent=pendingReview?'Reviewing the area…':'Compare details with Gemini';
  readingBox.hidden=!reading||pair.hidden;
  if(reading&&!pair.hidden){
    const note=readingBox.querySelector('.measured-note');
    note.hidden=!observed?.changed;
    if(!note.hidden){
      const a=observed;
      const stats=[a.l0!==a.l1?'mean lightness from '+a.l0+' to '+a.l1+' L*':'',a.c0!==a.c1?'mean chroma from '+a.c0+' to '+a.c1+' C*':''].filter(Boolean);
      const pixels=a.changed.toLocaleString('en-US')+(a.changed===1?' pixel changed':' pixels changed');
      const check=comparisonCaution(reading,a);
      const summary=note.querySelector('p');
      summary.textContent=pixels+(stats.length?', '+stats.join(', '):'')+'. ';
      if(check){
        const caution=document.createElement('strong');
        caution.textContent=check;
        summary.append(caution);
      }else summary.append('Check the effect in the full draft.');
    }
  }
  if(readingBox.querySelector('p').textContent!==reading)readingBox.querySelector('p').textContent=reading;
  $('.region-tones').hidden=!trial;
  original.hidden=!numeric;
  overlay.hidden=!trial&&!numeric;
  if(trial&&!numeric)overlay.textContent=highlight?'Hide selection':'Show selection';
  if(!overlay.hidden&&numeric)overlay.textContent=highlight?'View adjustment':'Show selection';
  apply.textContent='Save as new draft';
  apply.hidden=!numeric;
  $('.region-save-only').hidden=true;
  $('.region-recover')&&($('.region-recover').hidden=true);
  $('.region-help-title').textContent=viewing?(changed?'Your preview':'Workbench preview'):'Workbench guidance';
  if(preview||maskView||points.length||pointer!==null)return fallback;
  if(!ready)return tool==='sample'?'Select a color on the draft. The workbench highlights nearby pixels of a similar color in pink. For a larger area, trace its outline with Lasso.':
    tool==='lasso'?'Trace the area that draws your attention. Release to review the selection.':
    tool==='brush'?'Paint over the area that draws your attention. Pink shows where the adjustment will apply.':fallback;
  if(!trial&&balance.pairs&&edits.at(-1)?.tool==='guide')return 'Check the pink overlay before previewing. The values will be compared with the other stroke in each pair.';
  if(!trial)return (mask&&!edits.length?'The saved selection is shown in pink. ':'Check the area in pink. ')+
   'If it matches your note, preview the adjustment. Otherwise, clear it and select a different area.';
  if(highlight&&numeric)return 'Pink shows the area you selected. Choose View adjustment to compare the result with the unedited draft.';
  if(!pair.hidden&&!observed?.changed)return 'These settings leave the selected pixels unchanged. Adjust a slider to try a different value.';
  if(!proposed)return numeric?'The draft shows your manual adjustment. Compare it with the unedited draft before saving.':trial.error;
  if(changed)return (trial.weighted?'The mask scales each stroke separately. The initial maximum was ':'The initial suggestion was ')+trial.label+'. '+(numeric?'The draft now shows your slider settings.':'The draft is back at its original values.');
  return trial.explanation+(trial.note?' '+trial.note:'');
 }
 function trialRecord(controls){
  if(!trial)return '';
  return ['Artist note: '+instruction,areaFacts(trial),trial.method&&balance?.pairs&&trial.method,'Workbench suggestion: '+(trial.explanation||trial.error),
   reading&&'Gemini interpretation of the detail: '+reading,observed&&'Measured on the selection: mean lightness '+observed.l0+' to '+observed.l1+' L*, mean chroma '+observed.c0+' to '+observed.c1+' C*.',comparisonCaution(reading,observed),'Saved by the artist: '+toneLabel(controls)+'.'].filter(Boolean).join('\n');
 }
 function redraw(){
  invalidate();
  layer.putImageData(committed,0,0);
  if(points.length&&['brush','erase','lasso'].includes(tool))stroke(layer,{tool,points,diameter:+size.value,...(tool==='lasso'?combination():{})});
  bits=selection(layer.getImageData(0,0,w,h));
  protect();
  selected=0;
  for(let i=0;i<bits.length;i++)if(bits[i])selected++;
  paint();
 }
 function commit(edit){
  if(edit.tool==='saved'||edit.tool==='import')layer.putImageData(loaded.get(edit.from),0,0);
  else if(edit.tool==='reuse')layer.putImageData(previous,0,0);
  else if(edit.tool==='clear'){layer.fillStyle='black';layer.fillRect(0,0,w,h)}
  else if(['sample','guide','path','toneRange','invert','grow','shrink'].includes(edit.tool)){
   const current=selection(layer.getImageData(0,0,w,h));
   let next;
   if(edit.tool==='sample')next=sampleRegion(lab(),edit.points[0],edit.tolerance,edit.connected);
   else if(edit.tool==='guide'||edit.tool==='path'){
    next=guideMask(edit,plan,priorPlan,w,h);
    if(edit.sample){
     const sample=sampleRegion(lab(),edit.sample.points[0],edit.sample.tolerance,true);
     for(let i=0;i<next.length;i++)if(!sample[i])next[i]=0;
    }
   }
   else if(edit.tool==='toneRange')next=colorMask(lab(),edit);
   else if(edit.tool==='invert')next=current.map(v=>255-v);
   else next=reshape(current,w,h,edit.radius,edit.tool==='grow');
   if(['sample','path'].includes(edit.tool)){
    for(let i=0;i<current.length;i++)next[i]=edit.intersect?Math.min(current[i],next[i]):edit.subtract?Math.min(current[i],255-next[i]):Math.max(current[i],next[i]);
   }
   layer.putImageData(makeMask(before,next),0,0);
  }else stroke(layer,edit);
 }
 function replay(){
  layer.putImageData(base,0,0);
  for(const edit of edits)commit(edit);
  committed=layer.getImageData(0,0,w,h);points=[];redraw();
 }
 function addEdit(edit){
  if(edits.length+initialSteps.length>=1499&&edit.tool!=='clear'){selectionMessage('This selection has reached the operation limit. Save a copy or start a new selection.');points=[];redraw();return false}
  if(['guide','reuse','toneRange','saved','import'].includes(edit.tool)&&exclusions.length)edit.blocked=excluded(edit.blocked);
  layer.putImageData(committed,0,0);
  commit(edit);
  edits.push(edit);redo=[];
  committed=layer.getImageData(0,0,w,h);
  points=[];redraw();
  if(!selected&&edit.intersect){
   edits.pop();replay();
   if(selected)combine.value='intersect';
   selectionMessage('The two areas do not overlap. Your selection is unchanged.');
   return false;
  }
  return true;
 }
 function selectProposed(rectangles=false){
  const previousCount=selected;
  const spec=proposal.kind==='guide'?{tool:'guide',ids:proposal.ids,prior:proposal.prior,stage:proposal.stage,
    groups:proposal.groups||[],blocked:proposal.blocked||[],padding:proposal.extension||pathRadius(proposal,plan,w,h),
    ...(proposal.layers?.length?{layers:proposal.layers}:{}),
    ...(proposal.sample?{sample:proposal.sample}:{}),
    geometry:proposal.extension?'extension':proposal.layers?.length?'layers':rectangles?'envelope':'contours'}:{tool:'toneRange',name:proposal.name,side:proposal.side};
  if(!addEdit(spec))return;
  if(!selected||selected>w*h*.75){
    edits.pop();replay();
    selectionMessage('The suggested region is empty or too broad. '+(previousCount?'Your selection is unchanged. ':'')+'Trace the area or sample a color in the draft.');
    return;
  }
  if(mode!=='mask')overlay.setAttribute('aria-pressed','true');
  showMask.setAttribute('aria-pressed','false');
  paint();
 }
 // The artist's words, a model observation and a geometric selection have
 // different sources. Describe the current mask even after Undo or Clear.
 function guideNext(preview,maskView,highlight){
  const hint=$('.region-method');
  const last=edits.at(-1);
  const numeric=mode==='tone'&&Object.values(tone()).some(Boolean);
  const provided=numeric&&!start&&initialMode==='tone'&&Object.keys(controlPreview).length&&
   Object.entries(tone()).every(([key,v])=>v===(controlPreview[key]||0));
  const linked=last?.tool==='guide'||last?.tool==='toneRange';
  const origin=$('.region-origin');
  const source=last?.tool;
  const sourceText=last?.sample?'Stroke matched to the guide':source==='guide'?'Selection from drawing':source==='toneRange'?'Selection by color':
    source==='import'?'Imported mask':source==='reuse'?'Previous edit boundary':source==='saved'?'Earlier selection':
    source?'Your selection':suggestion?'Gemini selection':start?'Original edit boundary':'Saved selection';
  origin.hidden=!selected;
  if(origin.textContent!==sourceText)origin.textContent=sourceText;
  if(readyProposal){
   const grouped=proposal.groups?.length;
   const shape=last?.geometry;
   $('.region-pairs').setAttribute('aria-pressed',String(linked&&shape==='envelope'));
   $('.region-use').setAttribute('aria-pressed',String(linked&&shape!=='envelope'));
   const brief=grouped?'The drawing contains '+grouped+(grouped===1?' pair':' pairs')+' of revised strokes.':
    proposal.kind==='color'?'The workbench matched '+proposal.name+' pixels'+(proposal.side?' in the '+proposal.side+' area':'')+'.':proposal.explanation;
   $('.region-proposal p').textContent=linked?brief:!edits.length&&mask?'Your saved selection is active. Use the options below to replace it.':
    selected?'Your selection is active. Reapplying the suggestion will replace it.':
    'You can start from the suggested area or select your own.';
  }
  if(manualBoundary)$('.region-manual').hidden=!!(selected&&edits.length)||!!(mask&&!selected)||!!(provided&&!mask);
  let message;
  if(preview)message='This is the unedited draft. Choose View revision to continue.';
  else if(points.length&&tool==='polygon')message=points.length<3?'Mark at least three corners on the draft.':'Close the polygon to add it to the selection.';
  else if(!selected){
   if(tool==='erase')message='There is no selection to erase. Choose Brush or Lasso to mark an area.';
   else if(provided){
    const amounts=[['lightness','Lightness',' L*'],['chroma','Chroma','%'],['hue','Hue','°']]
     .filter(([k])=>controlPreview[k]).map(([k,label,unit])=>label+' '+(controlPreview[k]>0?'+':'')+controlPreview[k]+unit).join(', ');
    message=amounts+(strokeReview?' from the lightness check. ':' from your note. ')+(tool==='brush'?'Paint the area or outline it with Lasso to preview the change.':'Mark the area on the draft to preview the change.');
   }
   else if(mode==='mask')message='Mark the area to redraw. Everything outside the selection will remain unchanged.';
   else if(mode==='tone')message='Select an area on the draft, then adjust its lightness, chroma or hue.';
   else message='Select an area on the draft, then choose the accent color and opacity.';
  }else if(maskView)message='White marks the editable area. Choose View draft in Refine selection to return to the image.';
  else if(mode!=='mask'&&highlight)message='Pink marks the selection. Choose Preview adjustment below the image to check the result before saving.';
  else if(selected===w*h&&mode==='mask')message='This selection covers the entire draft. Use Eraser to protect specific areas.';
  else if(last===boundaryPreview&&boundaryPreview)message='The requested boundary change is shown in pink. Undo restores the previous selection.';
  else if(mode==='mask'){
   message=linked&&proposal.groups?.length?(last.geometry==='envelope'?'The pink area includes the spaces between each pair. Choose Follow paths to protect the gaps.':'Pink follows the revised strokes. Include the gaps only if those areas also need redrawing.'):
    'Only the area in pink will be redrawn. Confirm the mask, then review the rendering settings.';
  }else if(mode==='tone'&&!numeric)message='The area is selected. Move a slider to preview a change.';
  else message='The draft shows your adjustment. Compare it with the unedited image before saving a separate draft.';
  if(strokeReview&&last?.sample&&!highlight&&!preview&&!maskView&&mode==='tone'&&numeric)
   message='Choose Show selection to check the boundary. Adjust Lightness before saving a new draft.';
  if(balance)message=guideTrial(message,preview,maskView,highlight);
  if(hint.textContent!==message)hint.textContent=message;
 }
 function paint(){
  const preview=original.getAttribute('aria-pressed')==='true';
  const maskView=showMask.getAttribute('aria-pressed')==='true';
  const highlight=overlay.getAttribute('aria-pressed')==='true';
  if(preview)ctx.putImageData(before,0,0);
  else if(maskView)ctx.putImageData(makeMask(before,activeMask()),0,0);
  else{
   if(!highlight&&mode==='color')tint(before,bits,color.value,+amount.value/100,frame);
   else if(!highlight&&mode==='tone')adjustRegion(before,lab(),activeMask(),tone(),frame);
   else tint(before,bits,'#df5d78',.55,frame);
   ctx.putImageData(frame,0,0);
   const scale=w/(area.clientWidth||w);
   if(tool==='path'&&plan)showGuide(ctx,plan,w,h,scale);
   if(tool==='polygon'&&points.length){
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(const point of points)ctx.lineTo(...point);
    ctx.lineWidth=3*scale;ctx.strokeStyle='white';ctx.stroke();
    ctx.lineWidth=1.5*scale;ctx.strokeStyle='#50242f';ctx.stroke();
    for(const [x,y] of points){
     ctx.beginPath();ctx.arc(x,y,3*scale,0,2*Math.PI);
     ctx.fillStyle='white';ctx.fill();ctx.stroke();
    }
   }
   if(keyboard){
    ctx.beginPath();ctx.arc(...keyboard,tool==='polygon'?4*scale:size.value/2,0,2*Math.PI);
    ctx.lineWidth=3*scale;ctx.strokeStyle='white';ctx.stroke();
    ctx.lineWidth=scale;ctx.strokeStyle='black';ctx.stroke();
   }
  }
  const share=100*selected/(w*h);
  $('.region-count').textContent=selected?(share<.1?'<0.1':share.toFixed(1))+'% selected ('+selected.toLocaleString('en-US')+' pixels)':'No area selected';
  if(!points.length){
    combine.options[1].disabled=combine.options[2].disabled=!selected;
    if(!selected)combine.value='add';
  }
  $('.region-finish').disabled=points.length<3;
  $('.region-undo').disabled=!edits.length&&!points.length;
  $('.region-clear').disabled=!selected&&!points.length;
  $('.region-redo').disabled=!redo.length||!!points.length;
  $('.region-export').disabled=!selected||!!points.length;
  $('.region-grow').disabled=$('.region-shrink').disabled=!selected||!!points.length;
  $('.region-invert').disabled=!!points.length||!selected;
  overlay.hidden=mode==='mask';
  overlay.disabled=preview||!selected;
  overlay.textContent=highlight?'Preview adjustment':'Show selection';
  showMask.textContent=maskView?'View draft':'View mask';
  original.disabled=!selected&&!points.length;
  original.textContent=preview?'View revision':'View unedited draft';
  apply.disabled=busy||!selected||points.length>0||preview;
  if(onTarget)$('.region-target').disabled=apply.disabled;
  if(previousImage) $('.region-recover').disabled=apply.disabled;
  remove.hidden=!!suggestion||!(savedMask??mask)||mode!=='mask'||!!start;
  $('.region-save-only').hidden=mode==='mask'||!!start;
  $('.region-save-only').disabled=apply.disabled;
  if(mode==='tone'&&!Object.values(tone()).some(Boolean))apply.disabled=true;
  if((highlight||maskView)&&mode!=='mask')apply.disabled=true;
  guideNext(preview,maskView,highlight);
 }
 function update(){
  const isColor=mode==='color',isTone=mode==='tone',polygon=tool==='polygon';
  for(const el of dialog.querySelectorAll('[data-tool]'))el.setAttribute('aria-pressed',String(el.dataset.tool===tool));
  for(const el of dialog.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',String(el.dataset.mode===mode));
  $('.region-size').hidden=!['brush','erase'].includes(tool);
  $('.region-polygon').hidden=!polygon;
  $('.region-combine').hidden=!['lasso','sample','polygon','path'].includes(tool);
  $('.region-sample').hidden=tool!=='sample';
  $('.region-path').hidden=tool!=='path';
  const more=$('.region-extras'),active=more.querySelector('[aria-pressed=true]');
  if(active)more.open=true;
  $('.region-mode-hint').textContent=isColor?'Blend one color into the selection. Lower opacity reveals more of the draft.':isTone?'Change existing colors in the selection. The image updates as you move each slider.':'Confirm the selection, then review the render settings. Nothing is generated yet.';
  const help=$('.region-tool-hint');
  help.textContent=({brush:'Paint over the area you want to change.',erase:'Paint over selected areas to remove them.',lasso:'Trace the boundary and release to close it.',sample:'Select a point in the image. Adjust tolerance to refine the most recent sample.',path:'Select a contour or shape on the draft, or enter its path number.'})[tool]||'';
  help.hidden=!help.textContent;
  $('.region-tint').hidden=!isColor;
  $('.region-tones').hidden=!isTone;
  apply.textContent=isTone||isColor?'Save as new draft':'Confirm mask';
  slider(size,' px');slider(amount,'%');slider(margin,' px');slider(radius,' px');slider(tolerance,' ΔE76');
  slider(lightness,' L*');slider(chroma,'%');slider(hue,'°');
  original.setAttribute('aria-pressed','false');
  paint();
 }
 function endStroke(){
  if(tool==='lasso'&&points.length<3){points=[];redraw();selectionMessage('Trace a closed area to select it.');return}
  const edit={tool,points};
  if(tool==='sample')Object.assign(edit,sampleOptions());
  if(['brush','erase'].includes(tool))edit.diameter=+size.value;
  else Object.assign(edit,combination());
  error.hidden=true;addEdit(edit);
 }
 function point(e){
  const box=area.getBoundingClientRect();
  return [Math.min(w,Math.max(0,(e.clientX-box.left)*w/box.width)),Math.min(h,Math.max(0,(e.clientY-box.top)*h/box.height))];
 }
 let requested=0;
 function schedule(){
  if(!requested)requested=requestAnimationFrame(()=>{requested=0;if(dialog.open)redraw()});
 }
 area.onpointerdown=e=>{
  if(busy||e.button!==0||pointer!==null)return;
  original.setAttribute('aria-pressed','false');
  keyboard=null;
  if(tool==='path'){
   const id=hitPath(ctx,plan,w,h,point(e),w/(area.clientWidth||w));
   if(!id){selectionMessage('No guide path here. Select a contour or use the lasso.');return}
   error.hidden=true;
   if(!addEdit({tool:'path',ids:[id],padding:+margin.value,...combination()}))return;
   $('.region-picked').textContent=(combine.value==='intersect'?'Limited to path ':combine.value==='subtract'?'Subtracted path ':'Selected path ')+id+'.';
   return;
  }
  if(tool==='sample'){points=[point(e)];endStroke();return}
  if(tool==='polygon'){points.push(point(e));paint();return}
  pointer=e.pointerId;area.setPointerCapture(pointer);
  points=[point(e)];schedule();
 };
 area.onpointermove=e=>{
  if(pointer!==e.pointerId)return;
  if(points.length<29999)points.push(point(e));schedule();
 };
 area.onpointerup=e=>{
  if(pointer!==e.pointerId)return;
  pointer=null;
  const p=point(e);
  if(p.some((v,i)=>v!==points.at(-1)[i]))points.push(p);
  endStroke();
 };
 area.onpointercancel=area.onlostpointercapture=e=>{
  if(e.pointerId===pointer){pointer=null;points=[];redraw()}
 };
 area.onkeydown=e=>{
  if(busy||pointer!==null||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))return;
  e.preventDefault();
  original.setAttribute('aria-pressed','false');
  keyboard??=[Math.floor(w/2)+.5,Math.floor(h/2)+.5];
  if(e.key===' '){
   if(tool==='path'){$('.region-indices').focus();return}
   if(tool==='lasso'){selectionMessage('Use Polygon to trace a boundary with the keyboard.');return}
   points.push([...keyboard]);
   if(tool!=='polygon'){endStroke();return}
  }else{
   const axis=['ArrowLeft','ArrowRight'].includes(e.key)?0:1;
   const sign=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
   keyboard[axis]=Math.min((axis?h:w)-.5,Math.max(.5,keyboard[axis]+sign*(e.shiftKey?10:1)));
  }
  paint();
 };
 area.onblur=()=>{keyboard=null;paint()};
 dialog.oninput=e=>{
  if(busy)return;
  if(toneInputs.includes(e.target)||e.target===color||e.target===amount){
   overlay.setAttribute('aria-pressed','false');showMask.setAttribute('aria-pressed','false');
  }
  const last=edits.at(-1);
  if([tolerance,connected].includes(e.target)&&last?.tool==='sample'&&tool==='sample'){
   Object.assign(last,sampleOptions());redo=[];replay();
  }
  update();
 };
 const maskInput=$('.region-mask-file');
 maskInput.onchange=async()=>{
  if(busy||!maskInput.files?.length||points.length)return;
  const file=maskInput.files[0];maskInput.value='';
  busy=true;dialog.inert=true;
  try{
   const {frame,from,source}=await readMaskFile(file,before);
   loaded.set(from,frame);
   if(!addEdit({tool:'import',from,source}))return;
   if(!selected){edits.pop();replay();selectionMessage('The mask contains only protected paths. The selection is unchanged.');return}
   showMask.setAttribute('aria-pressed','false');
   if(mode!=='mask')overlay.setAttribute('aria-pressed','true');
   paint();
  }catch(err){selectionMessage(err.message)}
  finally{busy=false;dialog.inert=false;if(dialog.open)paint()}
 };
 dialog.oncancel=e=>{if(busy)e.preventDefault()};
 const phone=globalThis.matchMedia?.('(max-width:800px)');
 const placeControls=()=>{
   if(!phone)return;
   const note=$('.region-note'),history=$('.region-history-buttons');
   if(phone.matches){
    $('.region-options').prepend(note);
    $('.region-polygon').after(history);
   }else{
    $('.region-plate').append(note);
    $('.region-confirm').before(history);
   }
   if(baseLabel)$('.region-source').textContent=phone.matches?baseLabel.replace(' · ','\n'):baseLabel;
 };
 placeControls();
 phone?.addEventListener('change',placeControls);
 dialog.onclose=()=>{phone?.removeEventListener('change',placeControls);if(!confirmed)onCancel?.();dialog.remove()};
 $('.region-extras').addEventListener('toggle',e=>{
  const extra=e.currentTarget,active=extra.querySelector('[aria-pressed=true]');
  extra.querySelector('summary').textContent=active&&!extra.open?'Active tool — '+active.textContent:'More selection tools';
 });
 dialog.onclick=async e=>{
  const button=e.target.closest('button');
  if(!button||busy||pointer!==null)return;
  error.hidden=true;
  if(button.matches('.method-info')){
   const expand=$('#'+button.getAttribute('aria-controls')).hidden;
   for(const control of dialog.querySelectorAll('.region-section-head .method-info')){
    const open=control===button&&expand;
    $('#'+control.getAttribute('aria-controls')).hidden=!open;
    control.setAttribute('aria-expanded',String(open));
   }
   return;
  }
  if(button.matches('.region-close')){dialog.close();return}
  if(balance&&button===suggest&&selected&&!points.length){
   previewLocal();return;
  }
  if(balance&&button===ask&&onExplain&&trial?.inside&&!pendingReview){
   if(pair.hidden)return;
   const when=reference;
   busy=pendingReview=true;
   paint();dialog.inert=true;
   try{
    const answer=await onExplain({before:details[0].toDataURL('image/png'),after:details[1].toDataURL('image/png'),prompt:reviewRequest(instruction,trial,tone())});
    if(answer&&when===reference)reading=answer;
   }catch(err){selectionMessage('Gemini could not review this area. Your local preview is unchanged. '+err.message)}
   finally{dialog.inert=false;busy=pendingReview=false;if(dialog.open)paint()}
   return;
  }
  if(button===original){
   original.setAttribute('aria-pressed',String(original.getAttribute('aria-pressed')!=='true'));
   paint();return;
  }
  original.setAttribute('aria-pressed','false');
  if(button===overlay||button===showMask){
   const val=button.getAttribute('aria-pressed')!=='true';
   overlay.setAttribute('aria-pressed','false');showMask.setAttribute('aria-pressed','false');
   button.setAttribute('aria-pressed',String(val));paint();return;
  }
  if(button.dataset.mode){mode=button.dataset.mode;overlay.setAttribute('aria-pressed','false');showMask.setAttribute('aria-pressed','false');update();return}
  if(button.matches('.region-reset')){for(const el of toneInputs)el.value=0;overlay.setAttribute('aria-pressed','false');update();return}
  if(button.matches('.region-use')||button.matches('.region-pairs')){selectProposed(button.matches('.region-pairs'));return}
  if(button.matches('.region-path-add')){
    const text=$('.region-indices').value.trim();
    if(!/^\d{1,2}(?:[ ,，、]+\d{1,2})*$/.test(text))return selectionMessage('Enter path numbers separated by commas.');
    const ids=[...new Set(text.split(/[ ,，、]+/).map(Number))];
    if(ids.some(n=>n<1||n>plan.paths.length))return selectionMessage('Choose paths from 1 to '+plan.paths.length+'.');
    addEdit({tool:'path',ids,padding:+margin.value,...combination()});return;
  }
  for(const choice of ['grow','shrink','invert'])if(button.matches('.region-'+choice)){
    addEdit({tool:choice,...(choice==='invert'?{}:{radius:+radius.value})});return;
  }
  if(button.matches('.region-load')){
    if(points.length)return selectionMessage('Close the current shape before changing the selection.');
    const item=pastMasks[Number(prior.value)],from=item.record.maskSha;
    busy=true;dialog.inert=true;
    try{
     if(!loaded.has(from))loaded.set(from,makeMask(before,selection(await pixels(item.mask,before,true))));
     const blocked=item.record.steps.findLast(e=>e.blocked?.length)?.blocked||[];
     addEdit({tool:'saved',from,blocked});
     showMask.setAttribute('aria-pressed','false');
     if(mode!=='mask')overlay.setAttribute('aria-pressed','true');
     paint();
    }catch(err){selectionMessage(err.message)}
    finally{busy=false;dialog.inert=false;if(dialog.open)paint()}
    return;
  }
  if(button.matches('.region-import')){
   if(points.length)return selectionMessage('Close or undo the polygon first.');
   maskInput.click();return;
  }
  if(button.matches('.region-export')){onExport(encode(makeMask(before,activeMask())));return}
  if(button.dataset.tool){
   if(tool!==button.dataset.tool)points=[];
   tool=button.dataset.tool;
   const extra=$('.region-extras');
   if(!extra.contains(button))extra.open=false;
   extra.querySelector('summary').textContent='More selection tools';
   update();return;
  }
  if(button.matches('.region-finish')){endStroke();return}
  if(button.matches('.region-undo')){
   if(points.length){points.pop();redraw()}
   else if(edits.length){redo.push(edits.pop());replay()}
   return;
  }
  if(button.matches('.region-redo')){if(redo.length){edits.push(redo.pop());replay()}return}
  if(button.matches('.region-reuse')){addEdit({tool:'reuse',from:previousRecord?.maskSha,blocked:previousRecord?.steps.findLast(e=>e.blocked?.length)?.blocked||[]});return}
  if(button.matches('.region-clear')){addEdit({tool:'clear'});return}
  const assign=onTarget&&button.matches('.region-target');
  const restore=previousImage&&button.matches('.region-recover');
  const saveOnly=button.matches('.region-save-only');
  if(button!==apply&&button!==remove&&!assign&&!restore&&!saveOnly)return;
  busy=true;dialog.inert=true;
  try{
   if(button===remove)await onMask(null);
   else{
    const maskUrl=encode(makeMask(before,activeMask()));
    const kind=restore?'restore':assign?'target':saveOnly?'mask':mode;
    const controls=kind==='tone'?tone():kind==='color'?{color:color.value,opacity:+amount.value}:kind==='target'?{color:color.value}:{};
    const resetAt=edits.findLastIndex(v=>['clear','reuse','saved','guide','toneRange','import'].includes(v.tool));
    // Commit both measurements to the record, while Undo treats the suggestion as one selection.
    const steps=(resetAt<0?[...initialSteps,...edits]:edits.slice(resetAt)).flatMap(e=>e.sample?[e,e.sample]:[e]);
    const root=resetAt<0?null:edits[resetAt].tool;
    const origin=root==='clear'?'Manual selection':root==='reuse'?'Previous edit boundary':root==='saved'?'Earlier selection on the same draft':root==='import'?'Imported PNG mask':root?proposal.explanation:seedOrigin;
    const originNote=trial?.weighted?origin+' The mask scales the controls by path. '+trial.detail.split('. Path').map(v=>v.split(', mean')[0]).join('. Path')+'.':origin;
    const record=studioRecord?await regionalRecord({image,mask:maskUrl,bits:activeMask(),width:w,height:h,origin:originNote,instruction,steps,kind,reason,preserve,...controls}):undefined;
    if(restore){
      // Restore every covered pixel, including partially tinted edge pixels.
      const source=await pixels(previousImage,before,true);
      const output=surface(w,h).createImageData(w,h);
      output.data.set(before.data);
      for(let i=0;i<bits.length;i++)if(bits[i])output.data.set(source.data.subarray(i*4,i*4+4),i*4);
      const result=await verify(before,output,bits);
      if(!result.stats.changed)throw Error('The selected pixels already match the parent draft.');
      await onColor({...result,mask:maskUrl,restored:true,record,description:'Restored the selected pixels from the parent draft.'});
    }else if(assign)await onTarget({mask:maskUrl,color:color.value,record});
    else if(kind==='mask')await onMask(maskUrl,record);
    else if(kind==='tone'){
     const result=await verify(before,adjustRegion(before,lab(),activeMask(),controls,frame),activeMask());
     if(!result.stats.changed)throw Error('These settings leave the selected pixels unchanged. Adjust the range or selection.');
     await onColor({...result,mask:maskUrl,record,trial:trialRecord(controls),description:toneLabel(controls)+'.'});
    }
    else{
     const rgb=color.value,opacity=+amount.value;
     const result=await verify(before,tint(before,bits,rgb,opacity/100,frame),bits);
     if(!result.stats.changed)throw Error('This accent leaves the selected pixels unchanged. Adjust the color or opacity.');
     await onColor({...result,mask:maskUrl,record,description:'Applied '+rgb.toUpperCase()+' at '+opacity+'% opacity within the selection.'});
    }
   }
   confirmed=true;dialog.close();
  }catch(err){selectionMessage(err.message)}
  finally{busy=false;dialog.inert=false;if(dialog.open)paint()}
 };
 document.body.append(dialog);
 update();redraw();dialog.showModal();
 if(balance)$('#region-title').focus({preventScroll:true});
 if(readyProposal&&!mask)selectProposed(proposal.geometry==='envelope');
 if(boundaryPreview&&mask){
   $('.region-refine').open=true;
   if(boundaryPreview.radius){radius.value=boundaryPreview.radius;slider(radius,' px')}
   addEdit(boundaryPreview);

 }
 if(studioRecord&&initialMode==='tone'&&Object.keys(controlPreview).length){
   overlay.setAttribute('aria-pressed','false');

   paint();
 }
 return dialog;
}

// Recompute boundaries, counts and color readings from the saved bytes on
// import as well as on creation. Imported statistics are not authoritative.
export async function checkRegionRecord(input,source,mask,output=null){
 const r=checkedRecord(input);
 const bad=()=>{throw Error('The regional edit no longer matches the source draft, mask or saved result.')};
 if(!source||!mask||source.sha!==r.sourceSha||r.maskSha!==await fingerprint(mask)||
   r.width!==source.map.width||r.height!==source.map.height)bad();
 const size={width:r.width,height:r.height};
 const bits=selection(await pixels(mask,size,true));
 const bounds=[r.width,r.height,0,0];
 let n=0;
 for(let i=0;i<bits.length;i++)if(bits[i]){
  const x=i%r.width,y=Math.floor(i/r.width);
  bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);
  bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);n++;
 }
 if(n!==r.selected||r.bounds.some((v,i)=>v!==bounds[i]))bad();
 if(!output)return {record:r};
 if(r.resultSha!==output.sha)bad();
 const before=await pixels(source.image,size,true),after=await pixels(output.image,size,true);
 const stats=compare(before,after,bits);
 if(stats.exteriorChanged)bad();
 const base=colorPlate(before);
 stats.readings=regionReadings(base,colorPlate(after),bits);
 if(r.kind==='restore'){
  if(!output.restoreFrom)bad();
  const original=await pixels(output.restoreFrom,size,true);
  for(let i=0;i<bits.length;i++)if(bits[i]){
   for(let j=i*4;j<i*4+4;j++)if(original.data[j]!==after.data[j])bad();
  }
 }
 if(r.kind==='tone'||r.kind==='color'){
  const frame=surface(r.width,r.height).createImageData(r.width,r.height);
  const check=r.kind==='tone'?adjustRegion(before,base,bits,r,frame):tint(before,bits,r.color,r.opacity/100,frame);
  if(compare(check,after).changed)bad();
 }
 return {record:r,stats};
}
