// First proposals use the current painting and study. Never look up a stored
// example, painting title or earlier render when constructing a new layout.
import {bitmap,detailGuide,propose} from './api.mjs?v=intent2';
import {samplePlate,inspectStructure,depthFor,readingRequest,drawingRequest} from './guide-analysis.mjs?v=adaptive10';
let recent;
async function inspect(st){
 if(recent?.original===st.source&&recent?.study===st.flat)return recent.scan;
 const [a,b]=await Promise.all([bitmap(st.source),bitmap(st.flat)]);
 const scan=inspectStructure(samplePlate(a),samplePlate(b));
 recent={original:st.source,study:st.flat,scan};
 return scan;
}
export function guideSize(st){
 const ratio=st.height/st.width;
 if(ratio>=1.6&&ratio<=1.95)return [512,896];
 return ratio>1?[Math.max(128,Math.round(768/ratio)),768]:[768,Math.max(128,Math.round(768*ratio))];
}
export async function adaptiveProposals(st,userText,options,studyNote=''){
 const scan=await inspect(st),opts=depthFor(scan.summary,[userText,studyNote]);
 const request=readingRequest(userText,scan,opts);
 const out=await propose(st,request,options);
 return {...out,analysisRequest:request};
}
export async function requestDrawing(st,plan,options,{adjustment='',intent='',studyNote=''}={}){
 const scan=await inspect(st),notes=[adjustment,intent,studyNote].filter(Boolean);
 const opts=depthFor(scan.summary,notes);
 const user=adjustment||intent;
 const request=drawingRequest(plan.prompt,user,scan,opts,plan);
 // The shared structured format keeps one drawing path for simple
 // and complex paintings. Density controls detail, not the service used.
 const canvas=opts.colorMap||options.guidedEdits||opts.density==='layered'||(opts.structural&&opts.density==='moderate')?guideSize(st):undefined;
 const raw=await detailGuide(st,request.prompt,{...options,canvas},request.message);
 return {raw,opts,scan,request};
}

import {reconcileDrawing,inspectGuide} from './guide-reconcile.mjs?v=adaptive10';
export async function reviewDrawing(st,plan,raw,ctx={},previous={}){
 const {adjustment='',intent='',studyNote=''}=ctx;
 const scan=previous.scan||await inspect(st),opts=previous.opts||depthFor(scan.summary,[adjustment,intent,studyNote]);
 const canvas=raw.guideCanvas||guideSize(st);
 const {result,check}=reconcileDrawing(raw,scan,opts,plan,ctx,canvas);
 return {result,check};
}
export async function checkDrawing(st,plan,ctx={}){
 const scan=await inspect(st),opts=depthFor(scan.summary,[ctx.adjustment,ctx.intent,ctx.studyNote]);
 return inspectGuide(plan,scan,opts);
}

