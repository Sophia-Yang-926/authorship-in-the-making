// Regional operations are local to a draft. No selection or rationale is
// sent to the renderer until the artist approves the rendering request.
import {fingerprint} from './decisions.mjs?v=wb23';
const kinds=['mask','tone','color','restore','target'];
const tools=['brush','lasso','erase','polygon','clear','reuse','saved','guide','toneRange','sample','grow','shrink','invert','suggestion','prior','initial','path','exclude','import'];
const set=new Set(tools);
const clean=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function fail(){throw Error('The regional edit record does not match its source or selection. Check the original session.')}
const whole=(x,l,h)=>{if(!Number.isSafeInteger(x)||x<l||x>h)fail();return x};
const word=(s,n)=>{if(typeof s!=='string'||s.length>n)fail();return s};
const hash=s=>{if(typeof s!=='string'||!/^[a-f0-9]{64}$/.test(s))fail();return s};
const hex=s=>{if(typeof s!=='string'||!/^#[0-9a-f]{6}$/i.test(s))fail();return s};
function pathList(a){
 if(!Array.isArray(a)||a.length>64)fail();
 return a.map(n=>whole(n,1,64));
}
function step(e,w,h){
 if(!set.has(e?.tool))fail();
 const row={tool:e.tool};
 if(e.subtract)row.subtract=true;
 if(e.intersect){
   if(e.subtract||!['sample','path','lasso','polygon'].includes(e.tool))fail();
   row.intersect=true;
 }
 if(e.connected!=null)row.connected=!!e.connected;
 for(const k of ['ids','prior','blocked','layers'])if(e[k]?.length)row[k]=pathList(e[k]);
 if(e.points){
  if(!Array.isArray(e.points)||e.points.length>30000)fail();
  row.points=e.points.map(pair=>{
   if(!Array.isArray(pair)||pair.length!==2||!pair.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=(i?h:w)))fail();
   return pair.slice();
  });
 }
 for(const key of ['padding','radius','diameter','tolerance'])if(e[key]!=null)row[key]=whole(e[key],0,Math.max(255,w,h));
 for(const key of ['geometry','name','side','stage','source'])if(e[key])row[key]=word(e[key],100);
 if(e.from)row.from=hash(e.from);
 if(e.tool==='toneRange'&&!row.name)fail();
 if(e.tool==='import'&&(!row.from||!['alpha','grayscale'].includes(row.source)))fail();
 if(e.tool==='sample'&&(!row.points||row.points.length!==1||row.tolerance==null))fail();
 if(e.tool==='exclude'&&!row.blocked?.length)fail();
 if(['lasso','polygon','brush','erase'].includes(e.tool)&&!row.points?.length)fail();
 if(e.tool==='path'&&!row.ids?.length)fail();
 if(e.groups){
  if(!Array.isArray(e.groups)||e.groups.length>64)fail();
  row.groups=e.groups.map(pathList);
 }
 return row;
}
export function checkedRecord(raw){
 if(!raw||raw.version!==1||!kinds.includes(raw.kind)||!Array.isArray(raw.steps)||raw.steps.length>1500)fail();
 const w=whole(raw.width,1,8388608),h=whole(raw.height,1,8388608);
 if(w*h>8388608)fail();
 const box=raw.bounds;
 if(!Array.isArray(box)||box.length!==4)fail();
 const item={version:1,sourceSha:hash(raw.sourceSha),maskSha:hash(raw.maskSha),
   width:w,height:h,kind:raw.kind,selected:whole(raw.selected,1,w*h),
   bounds:box.map((v,i)=>whole(v,0,(i%2?h:w)-1)),created:word(raw.created,40),
   instruction:word(raw.instruction,360),origin:word(raw.origin,560),
   steps:raw.steps.map(e=>step(e,w,h))};
 if(raw.resultSha)item.resultSha=hash(raw.resultSha);
 if(raw.reason)item.reason=word(raw.reason,600);
 if(raw.preserve)item.preserve=word(raw.preserve,600);
 if(raw.kind==='tone'){
  item.lightness=whole(raw.lightness,-40,40);
  item.chroma=whole(raw.chroma,-100,100);
  item.hue=whole(raw.hue,-180,180);
 }
 if(['target','color'].includes(raw.kind))item.color=hex(raw.color);
 if(raw.kind==='color')item.opacity=whole(raw.opacity,1,100);
 return item;
}
export async function regionalRecord({image,mask,bits,width:w,height:h,steps,instruction,origin,kind,reason,preserve,...controls}){
 const bounds=[w,h,0,0];
 let selected=0;
 for(let i=0;i<bits.length;i++)if(bits[i]){
  const x=i%w,y=Math.floor(i/w);
  selected++;bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);
  bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);
 }
 return checkedRecord({version:1,sourceSha:await fingerprint(image),maskSha:await fingerprint(mask),
  width:w,height:h,selected,bounds,created:new Date().toISOString(),origin:origin||'Manual selection',
  instruction:instruction||'',steps,kind,reason,preserve,...controls});
}
const signed=n=>n>0?'+'+n:String(n);
export const toneLabel=t=>'Lightness '+signed(t.lightness)+' L*, chroma '+signed(t.chroma)+'%, hue '+signed(t.hue)+'°';
const stepLabel=e=>{
 const a=e.intersect?'Keep overlap with ':e.subtract?'Subtract ':'';
 switch(e.tool){
  case 'guide':case 'path':
   if(e.geometry==='extension')return 'New segments on paths '+(e.ids||[]).join(', ')+', with a '+e.padding+' px margin.'+(e.blocked?.length?' Protected paths '+e.blocked.join(', ')+'.':'');
   if(e.geometry==='layers')return 'Visible overlap after changing layer order'+(e.layers?.length?' on paths '+e.layers.join(', '):'')+
     (e.ids?.length||e.prior?.length?', including the edited contours with a '+e.padding+' px margin':'');
   return a+(e.ids?.length?'Guide paths '+e.ids.join(', '):'')+(e.prior?.length?' with original paths '+e.prior.join(', '):'')+
    (e.blocked?.length?', excluding '+e.blocked.join(', '):'')+(e.geometry==='envelope'?' in separate rectangles':' along contours')+', margin '+e.padding+' px';
  case 'import':return 'Loaded a PNG mask ('+(e.source==='alpha'?'opacity':'grayscale')+')'+(e.blocked?.length?', excluding paths '+e.blocked.join(', '):'');
  case 'exclude':return 'Exclude guide paths '+e.blocked.join(', ');
  case 'toneRange':return e.name[0].toUpperCase()+e.name.slice(1)+' pixels'+(e.side?' in the '+e.side+' region':' across the draft')+(e.blocked?.length?', excluding paths '+e.blocked.join(', '):'');
  case 'sample':return a+(e.connected?'Contiguous':'All')+' pixels within ΔE76 '+e.tolerance+' of ('+e.points[0].map(Math.floor).join(', ')+')';
  case 'grow':case 'shrink':return (e.tool==='grow'?'Expand':'Contract')+' by '+e.radius+' px';
  case 'brush':case 'erase':return (e.tool==='brush'?'Brush':'Eraser')+' · '+e.diameter+' px';
  default:return a+({polygon:'Closed polygon',lasso:'Freehand selection',invert:'Invert selection',clear:'Clear selection',reuse:'Previous edit boundary',saved:'Saved selection',suggestion:'Suggested color region',initial:'Imported boundary',prior:'Reopened boundary'})[e.tool];
 }
};
export function summary(item){
 if(!item)return '';
 const rows=item.steps.map(stepLabel).reduce((arr,label)=>{
  const last=arr.at(-1);
  if(last?.label===label)last.n++;else arr.push({label,n:1});
  return arr;
 },[]);
 return rows.map(({label,n})=>label+(n>1?' × '+n:'')).join(' · ');
}
export function recordDetails(d,inline=false){
 const item=d.localEdit,shown=[];
 if(d.scope)shown.push('<p><b>Suggested scope</b> '+clean(d.scope.explanation)+'</p>');
 if(item){
  const stat=d.stats?.readings;
  const comparison=item.kind==='tone'&&item.steps.some(e=>e.tool==='guide'&&e.stage==='rendered stroke');
  if(comparison&&item.origin)shown.push('<p><b>Workbench suggestion</b> '+clean(item.origin)+'</p>');
  if(!inline&&item.kind==='tone')shown.push('<p><b>'+(comparison?'Adjustment applied by the artist':'Adjustment')+'</b> '+clean(toneLabel(item))+'.</p>');
  if(!inline&&item.kind==='color')shown.push('<p><b>Accent color</b> '+clean(item.color)+' at '+item.opacity+'% opacity.</p>');
  if(!inline&&d.stats)shown.push('<p><b>Boundary check</b> '+d.stats.changed.toLocaleString('en-US')+' pixels changed inside. '+d.stats.exteriorChanged.toLocaleString('en-US')+' of '+d.stats.exterior.toLocaleString('en-US')+' changed outside.</p>');
  // Keep the unabridged proposal in the session. The archive describes the
  // applied selection rather than repeating instructions for a future edit.
  const start=item.steps.find(e=>e.tool==='guide'||e.tool==='toneRange');
  const source=start?.tool==='toneRange'?'Measured color range':start?.geometry==='layers'?'Visible changes in layer order':
   start?.tool==='guide'?({named:'Numbered paths',description:'Paths matched by position and shape',
     before:'Original and revised paths',after:'Revised paths','rendered stroke':'Guide path and matching color in the rendered draft'}[start.stage]||'Drawing guide'):item.origin;
  if(!inline||d.mode!=='color')shown.push('<p><b>Selection</b> '+item.selected.toLocaleString('en-US')+' pixels ('+(100*item.selected/(item.width*item.height)).toFixed(2)+'% of the draft).</p>');
  if(source)shown.push('<p><b>Selection source</b> '+clean(source)+'</p>');
  if(item.instruction&&item.instruction!==d.revisionContext?.instruction)shown.push('<p><b>Instruction</b> '+clean(item.instruction)+'</p>');
  if(!inline&&stat)shown.push('<p><b>Selected pixels</b> Mean L* '+stat.lBefore.toFixed(2)+' to '+stat.lAfter.toFixed(2)+
   '. Mean chroma '+stat.cBefore.toFixed(2)+' to '+stat.cAfter.toFixed(2)+'. Mean ΔE76 '+stat.deltaE.toFixed(2)+'.</p>');
  if(item.steps?.length)shown.push(inline?'<p><b>Selection tools used</b> '+clean(summary(item).replace(/ · (?=\d+ px)/g,' ').replaceAll(' · ', ', '))+'</p>':'<p><b>Mask operations</b> '+clean(summary(item))+'</p>');
 }
 for(const [items,used] of [[d.appliedTargets,true],[d.targets,false]]){
   if(!items?.length)continue;
   const results=used?d.targetReadings:null;
   const method=results?.mode==='direct'?'Solid colors at full opacity in the browser':results?.mode==='text'?'Color codes in the prompt':results?.mode==='anchored'?'Color codes in the prompt and swatches on the base image':'Assigned colors';
   shown.push('<p><b>'+(used?'Applied color targets':'Targets saved for comparison')+'</b>'+(used?' '+method+'.':'')+'</p>');
   if(items.length>1)shown.push('<p>Where regions overlap, each pixel counts toward the last assigned color.</p>');
   for(const [i,t] of items.entries()){
     const r=results?.regions[i],meta=t.record;
     const score=!r?'':r.total?r.hits.toLocaleString('en-US')+' of '+r.total.toLocaleString('en-US')+' pixels matched ('+r.percent.toFixed(2)+'%).':'All pixels were reassigned to a later target.';
     shown.push('<button type="button" class="maskPreview" data-zoom><img alt="Selection for target '+(i+1)+'" src="'+clean(t.mask)+'">Region '+(i+1)+' · '+clean(t.color)+'</button>'+
       (score?'<p>'+score+'</p>':'')+(meta?'<p>'+clean(summary(meta))+'</p>':''));
   }
 }
 if(d.maskRecord)shown.push('<p><b>Selection for the next render</b> '+d.maskRecord.selected.toLocaleString('en-US')+' pixels. '+clean(summary(d.maskRecord))+'</p>');
 if(d.priorSelections?.length){
   shown.push('<p><b>Earlier selections</b></p><ol>'+d.priorSelections.map(({record:r})=>'<li>'+r.selected.toLocaleString('en-US')+' pixels. '+clean(summary(r))+(r.instruction?' · '+clean(r.instruction):'')+(r.reason?' · '+clean(r.reason):'')+'</li>').join('')+'</ol>');
 }
 if(!shown.length)return '';
 if(inline)return '<div class="log-regions">'+shown.join('')+'</div>';
 return '<details class="sampleLog region-history"><summary>Revision method and measurements</summary>'+shown.join('')+'</details>';
}
