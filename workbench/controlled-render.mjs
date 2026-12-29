import {panel} from './process.mjs?v=wb23';

const cloud=m=>m==='studio'||m==='guided';
const browser=m=>m==='browser'||m==='hybrid';
const limits=(gpu)=>gpu?{
  structure:['Line guidance (ControlNet)',1.4],
  reference:['Reference influence (IP-Adapter)',1.3],
  lora:['Personal LoRA strength',1.85]
}:{structure:['Line guidance',1],reference:['Reference color',1],variation:['Variation',1]};

export function comparisonAvailable(d,mode,access){
 if(!d || d.mode==='color'||d.mode==='gemini'||!d.params.refId)return false;
 if(browser(d.mode))return browser(mode);
 if(!cloud(d.mode)||!cloud(mode)||!access.cloud)return false;
 if(d.params.adapterStep===1300&&!access.adapterSteps?.includes(1300))return false;
 if(d.params.edgeSource==='reference'&&!access.edgeSources?.includes('reference'))return false;
 return !d.appliedMask || (d.record?.masked===true&&access.maskedRevision);
}

export function compareSettings({s,d,mode,access,rerun,focus,suggestion}){
 if(!comparisonAvailable(d,mode,access))throw Error('Select the same rendering method as the original draft.');
 const fields=limits(cloud(mode));
 fields.seed=['Starting noise (seed)',2147483647];
 const edgeSource=cloud(mode)&&access.edgeSources?.includes('reference')&&d.params.structure>0;
 if(edgeSource)fields.edgeSource=['Edges from drawing or reference'];
 const options=Object.entries(fields).map(([id,[label]])=>'<option value="'+id+'">'+label+'</option>').join('');
 const el=panel('Vary one rendering setting',
    '<p>Reuse the drawing, reference and prompt from Draft '+String(s.drafts.indexOf(d)+1).padStart(2,'0')+
    (d.appliedMask?', including its original selection.':'.')+' Only the selected setting will change. The comparison will be saved separately.</p>'+
    '<label class="field historyPicker">Setting<select id="testVariable">'+options+'</select></label>'+
    '<p id="testOriginal"></p><label class="field">New value<input type="number" min="0" step="0.01" id="testValue"></label>'+
    '<p id="edgeChoice" hidden></p>'+
    '<p class="fine">'+(cloud(mode)?'Review the inputs before sending one rendering request.':'The browser renders this comparison locally.')+'</p>',
    cloud(mode)?'Review render request':'Render comparison',async dialog=>{
      const [label,max]=fields[key.value],n=input.valueAsNumber;
      if(key.value==='edgeSource')return rerun(d,key.value,other,label,dialog);
      if(!input.checkValidity()||!Number.isFinite(n)||n<0||n>max||n===d.params[key.value])throw Error('Choose a different number between 0 and '+max+'.');
      return rerun(d,key.value,n,label,dialog)
    });
 const other=d.params.edgeSource==='reference'?'guide':'reference';
 const key=el.querySelector('#testVariable'),input=el.querySelector('#testValue');
 if(focus&&Object.hasOwn(fields,focus))key.value=focus;
 key.onchange=()=>{
  const n=d.params[key.value],max=fields[key.value][1],edge=key.value==='edgeSource';
  input.closest('label').hidden=edge;input.disabled=edge;
  el.querySelector('#edgeChoice').hidden=!edge;
  if(edge){
    el.querySelector('#testOriginal').textContent='Current edge source is the '+(other==='guide'?'rendering reference.':'edited drawing.');
    el.querySelector('#edgeChoice').textContent='Use the '+(other==='reference'?'rendering reference':'edited drawing')+' for the comparison. Keep the original line guidance strength.';
    return;
  }
  el.querySelector('#testOriginal').textContent='Current value '+n+'. Available range 0 to '+max+'.';
  input.max=max;input.step=key.value==='seed'?1:.01;input.value=n;
  if(key.value===focus&&Number.isFinite(suggestion)&&suggestion>n&&suggestion<=max){
    input.value=suggestion;
    el.querySelector('#testOriginal').textContent='Current value '+n+'. Suggested trial '+suggestion+'. You can adjust it before rendering.';
  }
 };
 key.onchange();
}

// The server can attach different defaults from those requested by the
// client. Check the returned settings, including the two guidance strengths.
// Some model fields disappear when a conditioning input is switched off.
export function compareRecords(a,b,field){
 if(!a&&!b)return [];
 const keys=['width','height','seed','steps','cfg','sampler','scheduler','adapterStep','checkpoint',
  'referenceWeightType','controlNetEnd','masked','denoise','structure','reference','lora','edgeSource',
  'requestedEdgeSource','controlNetActive','controlNet','ipAdapter','adapter','cannyThresholds'];
 const omit=new Set([field]);
 if(field==='edgeSource')omit.add('requestedEdgeSource');
 if(field==='structure'&&[a,b].some(v=>v?.controlNetActive===false||v?.structure===0)){
   for(const k of ['controlNetActive','controlNet','controlNetEnd','cannyThresholds','edgeSource'])omit.add(k);
 }
 if(field==='reference'&&(a?.reference===0||b?.reference===0)){
   omit.add('ipAdapter');omit.add('referenceWeightType');
 }
 if(field==='lora'&&(a?.lora===0||b?.lora===0))omit.add('adapter');
 return keys.filter(k=>!omit.has(k)&&JSON.stringify(a?.[k]??null)!==JSON.stringify(b?.[k]??null));
}
export function comparisonNotice(a,b,field,requested){
 if(!a&&!b)return '';
 const differences=compareRecords(a,b,field);
 const labels={seed:'seed',width:'width',height:'height',steps:'sampling steps',cfg:'CFG',adapterStep:'LoRA checkpoint',
  referenceWeightType:'reference weighting',controlNetEnd:'guidance end point',masked:'mask mode',
  structure:'line guidance',reference:'reference influence',lora:'LoRA strength',edgeSource:'edge source',
  requestedEdgeSource:'requested edge source',controlNetActive:'ControlNet status',controlNet:'ControlNet model',
  ipAdapter:'IP-Adapter model',adapter:'LoRA model',cannyThresholds:'Canny thresholds'};
 const warning=[];
 if(b?.[field]!==requested)warning.push('The renderer did not confirm the requested '+(labels[field]||field)+'.');
 if(differences.length)warning.push('Other settings also differ: '+differences.map(k=>labels[k]||k).join(', ')+'.');
 if(!a||!b)return ' The rendering records are incomplete. A single change cannot be verified.';
 return warning.length?' '+warning.join(' '):'';
}
