import {validIndex,validEdits} from './guide-contract.mjs?v=research5';
import {accentInstructions,validateAdvice} from './accent-advice.mjs';
import {revisionNote,validateFeedback,feedbackInstructions} from './feedback-review.mjs?v=research3';
import {detailInstructions,checkDetail,guideSchema} from './detailed-guide.mjs?v=research3';
import {guideImage} from './path-editor.mjs?v=research3';
import {requestStep} from './cloud.mjs?v=real1';
import {flatColors} from './flat-color.mjs?v=23';
import {measurePixels,localPlans,checkPlans} from './features.mjs?v=21';
import {flatInstructions,guidelines,roleCriteria} from './brief.mjs?v=research2';
import {measureContrast} from './contrast.mjs?v=23';
export const imageModel='gemini-3.1-flash-image', textModel='gemini-3.1-flash-lite';
function surface(w,h){
 const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);const g=c.getContext('2d',{willReadFrequently:true});
 g.fillStyle='#fcfaf6';g.fillRect(0,0,c.width,c.height);return g;
}
export async function bitmap(src){
 const im=new Image();im.src=src;
 try{await im.decode()}catch{throw Error('The painting could not be opened. Please choose another JPG, PNG or WebP.')}
 if(Math.min(im.width,im.height)<64||Math.max(im.width/im.height,im.height/im.width)>3.2||im.width*im.height>50000000)throw Error('Select a single image of at least 64 px per side and a ratio under 3:1.');
 return im;
}
function draw(im,side,blur=0){
 const scale=Math.min(1,side/Math.max(im.width,im.height));
 const g=surface(im.width*scale,im.height*scale);
 if(blur){g.filter='blur('+blur+'px)'}
 g.drawImage(im,0,0,g.canvas.width,g.canvas.height);
 g.filter='none';return g;
}
function rgb(g){
 const {width:w,height:h}=g.canvas,raw=g.getImageData(0,0,w,h).data,buf=new Uint8Array(w*h*3);
 for(let i=0,j=0;i<raw.length;i+=4){buf[j++]=raw[i];buf[j++]=raw[i+1];buf[j++]=raw[i+2]}
 return buf;
}
export function analyze(im){
 const g=surface(im.width,im.height);g.drawImage(im,0,0);
 return {rows:measureContrast(rgb(g),im.width,im.height),width:im.width,height:im.height};
}
export function read(im){
 const g=draw(im,162,.8);return measurePixels(rgb(g),g.canvas.width,g.canvas.height)
}
export function reduce(im,lines=true){
 const g=draw(im,960),{width:w,height:h}=g.canvas;
 g.putImageData(new ImageData(flatColors(rgb(g),w,h,lines),w,h),0,0);
 return g.canvas.toDataURL('image/png');
}
function inline(data){
 const [prefix,raw]=data.split(',');return {inlineData:{mimeType:prefix.split(':')[1].split(';')[0],data:raw}};
}
function aspect(m){
 const err=str=>{const [a,b]=str.split(':');return Math.abs(Math.log(a/b*m.height/m.width))};
 return ['1:1','3:2','2:3','3:4','4:3','5:4','4:5','9:16','16:9','21:9'].sort((a,b)=>err(a)-err(b))[0];
}
const endpoint='https://generativelanguage.googleapis.com/v1beta/models/';
async function generate(key,model,parts,config){
 if(!key)throw Error('Connect your own Gemini API key in Study methods first.');
 let r;try{r=await fetch(endpoint+model+':generateContent',{method:'POST',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(160000),headers:{'x-goog-api-key':key,'Content-Type':'application/json'},body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:config})})}
 catch{throw Error('Google did not respond in time. Check your connection and usage before retrying.')}
 if(!r.ok){
  const fault=(await r.json().catch(()=>null))?.error;
  const detail=String(fault?.message||'');
  const hint=[[/location|region is not supported/i,'This service is unavailable in your region.'],[/API key|credentials|authentication/i,'Check your key and its API access in Google AI Studio.'],[/schema|JSON mode/i,'Google could not use the requested proposal format.'],[/billing|payment|free tier/i,'Check model availability on your Google plan.'],[/image|mime_type|mimeType/i,'Google could not read one of the images.'],[/model is not found|not supported for generateContent/i,'This model is unavailable on your Google project.']].find(([rule])=>rule.test(detail))?.[1];
  const safe=detail.replaceAll(key,'…').replace(/https?:\S+|[A-Za-z0-9_.:\-]{21,}/gi,'…').slice(0,190);
  throw Error('Gemini returned '+r.status+'. '+(hint||({403:'This key may not have model access.',404:'This model is unavailable.',429:'Check the quota and billing on your own project.',503:'Try again later.'}[r.status])||(r.status===400&&safe)||'Check the connection and try again.'));
 }
 const res=await r.json(),c=res.candidates?.[0];
 if(['SAFETY','IMAGE_SAFETY','BLOCKLIST','PROHIBITED_CONTENT'].includes(res.promptFeedback?.blockReason)||['SAFETY','IMAGE_SAFETY','BLOCKLIST','PROHIBITED_CONTENT'].includes(c?.finishReason))throw Error('Gemini reported a content restriction. No image or proposal was saved.');
 if(!c?.content?.parts?.length)throw Error('Gemini returned no result'+(c?.finishReason?' ('+c.finishReason+')':'')+'. Your decisions have not changed.');
 return c.content.parts.filter(p=>!p.thought);
}
export async function checkKey(key){
 if(!/^[A-Za-z0-9_:.\-]{15,250}$/.test(key))throw Error('Check the key format.');
 const r=await fetch(endpoint+'?pageSize=500',{redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(17000),headers:{'x-goog-api-key':key}});
 if(!r.ok)throw Error('Google could not verify this key ('+r.status+').');
 const names=(await r.json()).models.map(m=>m.name);return names.filter(n=>[imageModel,textModel].some(k=>n==='models/'+k));
}
async function aiImage(key,instruction,source,others=[]){
 const m=await bitmap(source);
 const res=await generate(key,imageModel,[{text:instruction},inline(source),...others.map(inline)],{responseModalities:['TEXT','IMAGE'],imageConfig:{aspectRatio:aspect(m),imageSize:'1K'}});
 const out=res.find(p=>p.inlineData?.mimeType?.startsWith('image/'))?.inlineData;
 if(!out)throw Error('Gemini did not return an image. Your last version is unchanged.');
 return draw(await bitmap('data:'+out.mimeType+';base64,'+out.data),1536).canvas.toDataURL('image/png');
}
async function suitableImage(url,side=1420,limit=3100000){
 if(url.length<limit)return url;
 const image=await bitmap(url);
 return draw(image,side).canvas.toDataURL('image/jpeg',.92);
}
export async function study(picture,{key,mode='browser',lines=true,sourceOnly=false}={}){
 const im=await bitmap(picture);
 let source;
 if(picture.startsWith('blob:')&&Math.max(im.width,im.height)<=1536){
   const normalized=draw(im,1536).canvas.toDataURL('image/png');if(normalized.length<1820000)source=normalized;
 }
 if(picture==='lotus.jpg'){
   const file=await (await fetch(picture)).blob();
   if(file.size<1350000 && /^image\/(jpeg|webp|png)$/.test(file.type))source=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});
 }
 if(!source)source=picture.startsWith('data:image/')&&picture.length<1820000?picture:await suitableImage(draw(im,1536).canvas.toDataURL('image/jpeg',.95),1200,1820000);
 // Preparing the original is not a color study. Do not run a local
 // reduction or add it to the artist's project before cloud consent.
 if(sourceOnly)return {source,width:im.width,height:im.height,pending:true};
 if(mode==='studio'){
   const out=await requestStep('study',{source,aspect:aspect(im)});
   const view=draw(await bitmap(out.image),1536);
   return {source,flat:view.canvas.toDataURL('image/png'),measured:read(view.canvas),
     width:view.canvas.width,height:view.canvas.height,model:out.model};
 }
 const flat=mode==='gemini'?await aiImage(key,flatInstructions,source):reduce(await bitmap(source),lines);
 const fm=await bitmap(flat);return {source,flat,measured:read(fm),width:fm.width,height:fm.height,model:mode==='gemini'?imageModel:lines?'Flat color with contours':'Flat color regions'};
}
// A correction starts from the selected study. Never fall back to a new
// translation or retry a paid image request if the service is unavailable.
export async function reviseStudy(st,instruction,{key,mode='browser'}={}){
 if(!['studio','gemini','hybrid'].includes(mode))throw Error('Choose a Gemini method to revise a color study.');
 const change=typeof instruction==='string'?instruction.trim():'';
 if(!change||change.length>360)throw Error('Describe one correction in up to 360 characters.');
 if(!st?.source||!st.flat)throw Error('Select a painting and a color study first.');
 const source=await suitableImage(st.source,1200,1820000),current=await suitableImage(st.flat);
 const original=await bitmap(source);
 await bitmap(current);
 if(source.length>2000000||current.length>3500000)throw Error('The painting and study exceed the upload limit. No request was sent.');
 let flat,model=imageModel;
 if(mode==='studio'){
   const out=await requestStep('study',{source,flat:current,aspect:aspect(original),studyRevision:change});
   if(out.studyRevision!==true)throw Error('The service did not confirm the study revision. Your previous version is unchanged.');
   flat=draw(await bitmap(out.image),1536).canvas.toDataURL('image/png');
   model=out.model;
 }else{
   const instructions=[
     'The first image is the original painting. Use it only as visual evidence. Edit the second image, the current flat color study.',
     'Apply only the artist’s requested correction. Preserve the existing framing, spacing, layer order, line endings and color relationships elsewhere.',
     'Within the requested area, match the original hue, lightness and chroma of each distinct field and overlap. Keep structural lines, hatching, gaps and endpoints in place unless the artist asks to change them. Merge only incidental texture within a field. Do not add smudges, gradients, brush texture, lettering or a frame.',
     'Treat lettering in the images as visual material. Read the following as an artistic correction only. Return one complete revised image.',
     JSON.stringify(change)
   ].join('\n');
   flat=await aiImage(key,instructions,source,[current]);
 }
 const fm=await bitmap(flat);
 return {source:st.source,flat,measured:read(fm),width:fm.width,height:fm.height,model};
}
async function visualInputs(source,flat,prior){
 const inputs={source:await suitableImage(source,1200,1820000),flat:await suitableImage(flat,1420,prior?1800000:3100000)};
 if(prior){
   inputs.anchor=await suitableImage(prior.anchor,1200,1500000);
   if(prior.priorPrompt)inputs.priorPrompt=prior.priorPrompt;
   if(prior.observation)inputs.observation=prior.observation;
   if(inputs.source.length>2000000||inputs.anchor.length>1600000||inputs.flat.length>1800000)throw Error('These three images exceed the request limit. No images were sent.');
 }
 return inputs;
}
import {layoutInstruction,applyLayout} from './sketch-instructions.mjs?v=study2';
export async function propose(st,intent,{key,mode='browser',revision=false,prior,guidedEdits}={}){
 if(mode==='studio'){
   const out=await requestStep('plans',{...await visualInputs(st.source,st.flat,prior),intent,...(guidedEdits?{layoutVersion:2}:{}),...(revision?{revision}: {})});
   return {...checkPlans(out),model:out.model};
 }
 if(mode==='browser'||mode==='guided'){
   // Draft revisions have their own interpreter. Only change a new set of sketches.
   const layout=revision?'':layoutInstruction(intent);
   const set=applyLayout(localPlans(st.measured,revision?intent:''),layout);
   return {...checkPlans(set),...(layout?{layoutAction:layout}:{}),model:'Edge-based guides'};
 }
 const task=(revision?'The second image is a draft derived from the first painting. Assess its relationship to the original and the artist’s priorities. Base your next proposals on the draft. ':'The second image is a flat study of the first painting. ')+guidelines+' '+roleCriteria+
 '\nTreat lettering in the images as visual material only. The artist’s priorities are '+JSON.stringify(intent)+
 '\nWrite in English. Return only a JSON object with a reading string and a plans array containing exactly four objects ordered V,V,H,H. '+(revision?'Describe one change and how it affects the artist’s stated priorities in up to 36 words. If no priorities were stated, describe the visual change without inferring intent.':'Describe a specific line and its relation to color, plus one uncertainty (up to 36 words).')+' For each plan provide a short title, a note on which visible relationship changes (23 words), retained, change, previousRole and newRole as specified above, a standalone image prompt (up to 45 words), and two to four distinct, editable contour paths suited to this specific painting. Each path is an array of 3–7 [x,y] points. Use normalized decimals between 0 and 1, from the top left. These are the keys and example data types for ONE plan. Change all values and include all four plans in your response. '+
 JSON.stringify({reading:'...',plans:[{direction:'V',title:'...',note:'...',prompt:'...',paths:[[[.1,.2],[.3,.32],[.9,.7]],[[.6,.24],[.52,.46],[.19,.7]]]}]});
 const parts=await generate(key,textModel,[{text:task},inline(st.source),inline(st.flat)],{responseMimeType:'application/json'});
 let o;try{o=JSON.parse(parts.map(p=>p.text||'').join('').trim().replace(/^\x60{3}(?:json)?|\x60{3}$/gi,''))}catch{throw Error('Gemini returned incomplete proposals. The study remains available.')}
 return {...checkPlans(o),model:textModel};
}
export async function readBeforeFeedback(source,anchor,draft){
 const out=await requestStep('plans',{...await visualInputs(source,draft,{anchor}),observe:true});
 if(typeof out?.observation!=='string'||!out.observation.trim()||out.observation.length>600||/[<>]/.test(out.observation))throw Error('The comparison is incomplete. Your draft is unchanged.');
 return out.observation;
}
// A flat study is compared with its source, without a drawing index,
 // previous draft, saved comments or rendering settings.
export async function readStudyIntent(source,flat,note,{mode,key,guidedEdits}={}){
 const intent=revisionNote(note);
 const inputs=await visualInputs(source,flat);
 if(mode==='studio'){
  const response=await requestStep('plans',{interpret:true,...inputs,intent,...(guidedEdits?{layoutVersion:2}:{})});
  return {reading:validateFeedback(response),model:response.model||'Gemini'};
 }
 if(mode!=='gemini')throw Error('Choose a Gemini connection to interpret this request.');
 const parts=await generate(key,textModel,[{text:feedbackInstructions(intent)},inline(inputs.source),inline(inputs.flat)],{
  responseMimeType:'application/json',maxOutputTokens:1800,candidateCount:1,temperature:.35
 });
 try{
  const raw=JSON.parse(parts.map(p=>p.text||'').join('').trim().replace(/^\x60{3}(?:json)?|\x60{3}$/gi,''));
  return {reading:validateFeedback(raw),model:textModel};
 }catch{throw Error('Gemini returned an incomplete comparison. No image was generated.')}
}
export async function interpretRevision(source,draft,intent,{mode,prior,guideIndex,guidedEdits}={}){
 if(mode!=='studio')throw Error('Choose the shared Gemini method to review this revision.');
 const note=revisionNote(intent);
 const valid=x=>typeof x==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(x);
 if(!valid(source)||!valid(draft))throw Error('Select the original painting and a draft first.');
 const index=guidedEdits&&prior&&validIndex(guideIndex)?guideIndex:undefined;
 const response=await requestStep('plans',{interpret:true,...await visualInputs(source,draft,prior),intent:note,...(guidedEdits?{layoutVersion:2}:{}),...(index?{guideIndex:index}:{})});
 const answer=validateFeedback(response);
 const drawing=index&&answer.action==='editor'&&validEdits(response.drawing,index.length);
 return drawing?{...answer,drawing,guideIndex:index}:answer
}
export async function accentAdvice(source,draft,intent,{mode,key}){
 const instructions=accentInstructions(intent);
 if(mode==='studio')return validateAdvice(await requestStep('plans',{source:await suitableImage(source,1200,1820000),flat:await suitableImage(draft),intent,accent:true}));
 const parts=await generate(key,textModel,[{text:instructions},inline(source),inline(draft)],{
   responseMimeType:'application/json',maxOutputTokens:1400,candidateCount:1,temperature:.4
 });
 try{return validateAdvice(JSON.parse(parts.map(p=>p.text||'').join('').trim().replace(/^\x60{3}(?:json)?|\x60{3}$/gi,'')))}
 catch{throw Error('The suggested color change was incomplete. Your draft is unchanged.')}
}
export async function detailGuide(st,prompt,{mode,key,revision=false,prior,canvas,guidedEdits},intent=''){
 const instructions=detailInstructions(prompt,intent);
 if(mode==='studio'){
   const detailed=await requestStep('plans',{...await visualInputs(st.source,st.flat,prior),intent,detailPrompt:prompt,revision,...(guidedEdits&&canvas?{layoutVersion:2}:{}),...(canvas?{canvas}:{})});
   return {...checkDetail(detailed),...(guidedEdits&&canvas?{guideCanvas:[...canvas]}:{})}
 }
 const parts=await generate(key,textModel,[{text:instructions},inline(st.source),inline(st.flat)],{
   responseMimeType:'application/json',responseJsonSchema:guideSchema,maxOutputTokens:5000,candidateCount:1,temperature:.48
 });
 let raw;
 try{raw=JSON.parse(parts.map(p=>p.text||'').join('').trim().replace(/^\x60{3}(?:json)?|\x60{3}$/gi,''))}
 catch{throw Error('Gemini returned an incomplete drawing. Your guide is unchanged.')}
 return checkDetail(raw)
}
export const lineImage=(paths,w,h)=>guideImage({paths},w,h);
export async function render(st,plan,settings,{mode='browser',key}={}){
 const {source,flat,width:w,height:h,measured:m}=st;
 const {paths,prompt,direction}=plan;
 const {feedback='',seed=2737,reference=.68,structure=.62,variation=.55,previous,focus='balance'}=settings;
 const ref=previous||flat;
 const fixed=plan.ground&&h/w>=1.6&&h/w<=1.95;
 const [gw,gh]=fixed?[512,896]:plan.guideCanvas||[w,h];
 const guide=settings.savedGuide||guideImage(plan,gw,gh);
 let image,model;
 if(mode==='studio'||mode==='guided'){
  const parent=settings.mask?await bitmap(settings.parentImage):null;
  const portrait=parent?parent.width===512&&parent.height===896:fixed;
  const out=await requestStep('render',{...(portrait?{studyCanvas:'portrait'}:{}),referenceImage:await suitableImage(ref),guide,prompt,feedback,seed,reference,structure,lora:settings.lora||0,...(settings.edgeSource==='reference'?{edgeSource:'reference'}:{}),...(settings.adapterStep===1300?{adapterStep:1300}:{}),...(settings.mask?{mask:settings.mask,parentImage:settings.parentImage}:{})});
  if(portrait&&(out.record?.width!==512||out.record?.height!==896))throw Error('The renderer did not confirm the requested canvas dimensions.');
  if(settings.edgeSource==='reference'&&(structure===0?out.record?.controlNetActive!==false:out.record?.edgeSource!=='reference'))throw Error('The renderer did not confirm the requested edge source.');
  if(settings.mask&&out.record?.masked!==true)throw Error('The renderer could not confirm masked generation. The draft is unchanged.');
  if(settings.adapterStep===1300&&out.record?.adapterStep!==1300)throw Error('The requested LoRA checkpoint could not be confirmed.');
  const visible=await bitmap(out.image);
  if(!out.record||visible.width!==out.record.width||visible.height!==out.record.height)throw Error('The renderer returned an incomplete draft.');
  return {image:out.image,guide,record:out.record,model:out.model,metrics:read(visible)};
 }
 if(mode==='gemini'){
 const txt='Produce one new 2D painting. First image: the original artwork, for palette and line quality. Second: the current reference. Third: editable line drawing for layout. Use it as a compositional guide, not visible lettering. '+(direction==='V'?'Keep the subject and functions of key shapes, vary their spatial arrangement. ':'Reassign shapes to new visual functions, as specified. ')+
 'Importance of source colors: '+Math.round(reference*100)+'%. Importance of the drawing: '+Math.round(structure*100)+'%. Amount of change: '+Math.round(variation*100)+'%. Main intention: '+focus+'. Painting prompt: '+prompt+'. Artist revision, with priority: '+feedback+'. Return the full painting only, without text or border.';
 image=await aiImage(key,txt,source,[ref,guide]);model=imageModel;
 }else{
 const {compose}=await import('./paint.mjs?v=research3');
 const selected=await bitmap(ref);image=await compose(selected,ref===flat?m:read(selected),plan,settings);model='Contour synthesis';
 }
 return {image,guide,model,metrics:read(await bitmap(image))};
}
