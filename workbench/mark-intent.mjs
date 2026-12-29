// Interpret relational descriptions against the current drawing only. A
// class of marks never supplies path IDs, colors to paint, or permission.
import {pairedNote,suggestRelations} from './guide-relations.mjs?v=research8-wb23';
import {linePreview,segmentsOnly,trimCrossings} from './guide-contact.mjs?v=research8-wb23';
import {namedScope} from './guide-scope.mjs?v=research8-wb23';

const preserve=/\b(?:leave|keep|unchanged|don't|do not|avoid|never|preserve|retain|without)\b/i;
const marks=/\b(?:horizontals|verticals|ribbons?|lines?|stripes?|brush\s*strokes?|marks?|strokes?|bands?|curves?|traces?|streaks?|paths?)\b/i;
const bend=/\b(?:bend|turn|curv(?:e|ing)|flex|sway|wind|winding|intertwine|weave|wrap|twist|undulate|undulating|too straight|stiff|mechanical|change pace|vary the rhythm|wave|wavy)\b/i;
const related=/\b(?:together|paired|in pairs|parallel|alongside|side by side|each other|one another|(?:follow|echo|move|bend|run|rise|fall|meet|travel|flow|curve|move with|follow the|echo the) (?:the )?(?:light|pale|bright|dark|other|white|black|darker|lighter)\b)/i;
const lockMarks=/\b(?:leave|keep|preserve|retain|protect|avoid changing|do not (?:edit|change|touch|move)|don't (?:edit|change|touch|move)) (?:the |these |those |my |all |both )?(?:white |pale |light |dark |brown |black |faint |thin |wavy |broad |thick |other |paired |two )?(?:strokes?|lines?|marks?|ribbons?|curves?|pairs?|stripes?|bands?|one)\b/i;
const positive=text=>text.split(/[.!?;\n]|\bbut\b/i).filter(t=>!preserve.test(t)).join('. ');

// Keep implicit pair revisions conservative. No new marks or change of
// layer order. Take direction from the note, then the approved prompt or
// drawing. Preserve the existing region and tonal values of each group.
export function relatedRequest(plan,note){
 if(!plan?.paths?.length||!plan.styles?.length||typeof note!=='string')return;
 const s=positive(note),scope=namedScope(note);
 const knownDuo=/\b(?:two|both|paired) colou?rs\b/i.test(s)&&/\bpairs?\b/i.test(plan.prompt||'')&&/\b(?:wind|weave|curl|intertwine|twist)\b/i.test(s);
 if(!knownDuo&&!marks.test(s)||!related.test(s)||!bend.test(s)||lockMarks.test(note)||scope.unclear||scope.blocked.length||scope.ids.length||
    /\b(?:without (?:moving|changing|redrawing|altering)|not (?:their |the |to )?(?:shapes?|position|geometry)|only (?:the )?(?:colou?r|value|width|spacing)|(?:don't|do not|never|stop|avoid|no) (?:bend\w*|pair\w*|change|mov\w*|draw\w*|straighten\w*|wavy|curv\w*)|instead of (?!sitting side by side)|rather than (?!sitting side by side)|except|retain (?:every|each)|outside|exactly|independently)\b|\d|%/i.test(note))return;
 if(pairedNote(note,plan.prompt))return;
 const tempo=/\b(?:pace|rhythm|uneven|regular|mechanical|straight|stiff|different|same length|var\w*|wider gaps?)\b/i.test(s);
 const derived=note+'. Paired, bending, wavy strokes'+(tempo?' with uneven intervals.':'.');
 if(!pairedNote(derived,plan.prompt))return;
 return derived;
}

export function pairedProof({plan,note,reference,size,drawing}){
 const derived=relatedRequest(plan,note);
 if(!derived)return;
 const [width,height]=size;
 const v=suggestRelations({plan,note:derived,width,height,reference,fields:false,crossings:false,strict:false,fixed:drawing?.fixed||[],version:'coupled'});
 if(!v||v.unlocated.length||v.paths.length!==plan.paths.length||v.removed.length||v.underpaint||v.crossings||v.hatches||v.toned.length)return;
 const selection=v.changed.flatMap(q=>q.from.map(i=>i+1));
 if(selection.length>16||new Set(selection).size!==selection.length)return;
 const {paths,styles}=plan;
 const proposed=structuredClone(paths);
 // Keep widths and values exactly, including distinctive differences in
 // weight. Center each new pair over the pair it replaces.
 for(const {from} of v.changed){
   const box=arrays=>[0,1].map(axis=>{const q=from.flatMap(id=>arrays[id].map(pt=>pt[axis]));return [Math.min(...q),Math.max(...q)]});
   const original=box(paths),trial=box(v.paths);
   const offset=trial.map(([a,b],k)=>((original[k][0]+original[k][1])-a-b)/2);
   const scale=trial.map(([a,b],k)=>{const center=(a+b)/2+offset[k];return Math.min(1,(Math.min(center,1-center)-.009)/Math.max(.001,(b-a)/2))});
   if(scale.some(v=>v<.68))return;
   for(const id of from){
     if(styles[id].fill||styles[id].closed||styles[id].width<=0)return;
     proposed[id]=v.paths[id].map(pt=>pt.map((x,k)=>+(x*scale[k]+(1-scale[k])*(trial[k][0]+trial[k][1])/2+offset[k]).toFixed(6)));
     if(proposed[id].some(p=>p.some(x=>!Number.isFinite(x)||x<0||x>1)))return;
   }
 }
 const pairList=v.changed.map(q=>q.from.map(i=>i+1).join(' and ')).join(', ');
 const axes=[...new Set(v.changed.map(q=>q.axis==='y'?'vertical':'horizontal'))];
 const axis=axes.length===1?axes[0]+' ':'';
 const mismatch=drawing?.moves?.length&&drawing.moves.some(m=>m.op!=='pair'||m.ids.some(i=>!selection.includes(i)));
 return {guide:{paths:proposed,styles:structuredClone(styles),ground:plan.ground,guideCanvas:plan.guideCanvas},selection,inferred:true,coupled:true,relation:true,
   changes:['Bend the '+axis+'pairs together, with a change of pace along each stroke. Paths '+pairList+'.',
    'Keep the center of each pair, the stroke widths and all other paths fixed.',
    ...(v.req?.count&&!v.req.expected&&v.req.count!==v.changed.length?['The earlier prompt describes '+v.req.count+' groups. The drawing contains '+v.changed.length+' candidate pairs. Check each highlighted pair before applying this change.']:[]),
    ...(mismatch?['The image suggestion covered different paths. Only pairs checked against the drawing are shown.']:[])]};
}

// A painted object is not a path label. If an artist names a subject in
// the prompt, the filled shapes can be offered as a proxy to confirm. Never
// erase whole paths in response to a request about parts of a line.
export function partsOfLines(note){
 const s=String(note).toLowerCase();
 if(!/\b(?:lines|strokes|marks|stripes|ribbons|edges)\b/.test(s)||
     !/\b(?:nothing (?:in )?between|nothing else|only|nowhere else|cut (?:off|back)|not (?:in|outside|between))\b/.test(s))return;
 const noun=s.match(/\b(?:bits|parts|pieces|segments|sections|portions|fragments)\b (?:that (?:fall|lie|sit|remain) )?(?:on|within|inside|over|through|across) (?:the |these |those |my )?([a-z]{3,})\b/)?.[1];
 return noun;
}
export function restrictFragments(note){
 if(partsOfLines(note))return true;
 const s=String(note||'').replace(/\bonly on (?:the )?/ig,'only inside the ');
 return /\b(?:fine|thin|slender|narrow|hairline)\b/i.test(s)&&/\b(?:dark|black|ink)\b/i.test(s)&&marks.test(s)&&
  /\b(?:only|nowhere else|confine|restrict|trim|limit)\b/i.test(s)&&
  /\b(?:segments?|fragments?|parts?|sections?|bits?|portions?|pieces?|inside|only where|only within|only over|cut (?:off|back)|trim)\b/i.test(s)&&
  /\b(?:cross\w*|pass through|intersect\w*|overlap\w*|inside|within|meet)\b/i.test(s)&&
  /\b(?:shapes?|fields?|planes?|patches|blocks?|areas?|masses|forms?)\b/i.test(s);
}

export function fragmentProof(plan,note,size,index,fixed=[]){
 if(!restrictFragments(note)||!index)return;
 const named=partsOfLines(note),proxy=!!named&&!segmentsOnly(note);
 if(!proxy&&!segmentsOnly(note))return;
 if(proxy&&(!/\b(?:dark|black|fine|thin|hairline)\b/i.test(note)||
   !String(plan.prompt||'').toLowerCase().match(/[a-z]+/g)?.includes(named)||
   /\b(?:keep (?:these |the )?(?:whole|entire)|unbroken|intact|full length|not the|elsewhere|except|instead|either|thick|broad|heavy|light|pale|white)\b/i.test(note)))return;
 if(/\b(?:except|unless|outside (?:the )?(?:mask|region|selection)|upper|lower|bottom|left|right|corner|top|only the first|protect|not sure|unsure|maybe|never|do not|don't|not to|instead of|red|blue|yellow|brown|green|hold)\b|\d|%/i.test(note))return;
 const directions=new Set(),[w,h]=size;
 for(const [kind,gray,width,l,t,r,b]of index){
   if(kind||gray>86||width>Math.min(w,h)*.101)continue;
   const dx=(r-l)*w/1000,dy=(b-t)*h/1000;
   if(Math.max(dx,dy)<.05*Math.min(w,h))continue;
   directions.add(dx>=5*dy?'horizontal':dy>=5*dx?'vertical':'slanted');
 }
 const axis=/\bhorizontals?\b/i.test(note)?'horizontal':/\bverticals?\b/i.test(note)?'vertical':directions.size===1?[...directions][0]:'';
 if(!axis||axis==='slanted'||!directions.has(axis))return;
 if(proxy){
   const adjusted=trimCrossings(plan,axis,size,fixed);
   if(!adjusted?.ids?.length)return;
   const {paths,styles}=adjusted.guide;
   return {guide:{paths,styles,ground:plan.ground,guideCanvas:plan.guideCanvas},selection:adjusted.ids,clip:true,
    changes:['Check that the filled shapes correspond to the areas you described. The drawing does not label objects.',
     'Trim paths '+adjusted.ids.join(', ')+' to their intersections with the filled shapes. No entire path is removed.']};
 }
 const result=linePreview(plan,axis,size,note,fixed);
 if(!result||!result.trim?.length)return;
 const {guide,drop,trim}=result;
 return {guide:{paths:guide.paths,styles:guide.styles,ground:plan.ground,guideCanvas:plan.guideCanvas},selection:[...trim,...drop],
   clip:true,removed:!!drop.length,changes:['Trim paths '+trim.join(', ')+' at the boundaries of the filled shapes in the drawing.',
   ...(drop.length?['Omit isolated paths '+drop.join(', ')+'.']:[]),
   'Keep the portions inside the shapes. Other strokes and filled shapes stay in place.']};
}
