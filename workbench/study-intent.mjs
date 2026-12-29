// The artist's wording, the model's interpretation and the submitted edit
// are separate records. None of these rules selects an artwork or a palette.
const norm=s=>String(s||'').replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim().toLowerCase();
const visualCue={
 color:'Some lines separate distinct colors.',
 value:'Some lines separate different values.',
 line:'Many strokes have matching fills on both sides.',
 uncertain:''
};
// A subject can be removed without deleting unrelated marks. A request
// about its fill, linework or texture must never expand to the whole subject.
// Keep ambiguous wording in the normal editable interpretation flow.
const eraseVerb=/\b(?:remove|delete|erase|eliminate|omit|get rid of|take out)\s+/;
const fillTerms=/\b(?:colou?rs?|pigments?|fills?|saturation|chroma|values?|shading|hues?|tones?|tints?|paint)\b/;
const propertyTerms=/\b(?:brushwork|marks?|dots?|shadows?|light|lightness|glare|highlights?|reflections?|noise|details?|contrast|brightness|darkness|texture|emphasis|spacing|gaps?|gradients?|pressure|clutter|blurriness|effects?|style|feeling|rhythm|tension|symmetry|pattern|transparency|layers?|weight|stains?|sharpness|wash(?:es)?|warmth|accents?|speckles?|edges?|silhouettes?|blobs?|background|foreground|dabs?|smudges?|borders?|boundaries)\b/;
const colorOnly=/\b(?:red|blue|black|white|green|orange|yellow|pink|purple|grey|gray|brown|gold|teal|beige|violet|indigo|ochre|magenta|cyan|dark|light)\b(?:$| (?:in|from|on|of|near|inside|around|out of)\b)/;
const flowerHead=/\b(?:flowers?|blossoms?|blooms?|lily|lilies|roses?|tulips?|daisies|daisy|poppies|poppy|sunflowers?|orchids?|peonies|peony|lotus(?:es)?)(?: (?:heads?|on|in|at|from|to|near|above|below|behind|beside)\b|$)/;
function removalScope(note){
 const raw=norm(note);
 if(!eraseVerb.test(raw)||negated.test(raw)||/\b(?:whether|if i|should i|would it|might|maybe|consider|before|after|instead of|rather than|not to|don't want to|except|unless|replac\w*|swap|substitute|instead|excluding|without (?:changing|moving)|leave (?:a |the )?(?:gap|blank|hole))\b/.test(raw))return '';
 const parts=raw.split(/[,.;!?]|\b(?:but|while|and then|and (?=keep|preserve|retain|leave|protect|remove|erase|delete|add|repaint|move|replace|change|adjust))\b/).map(s=>s.trim()).filter(Boolean);
 const commands=parts.filter(t=>eraseVerb.test(t));
 if(commands.length!==1)return '';
 const [command]=commands,[prefix,object]=command.split(eraseVerb);
 if(/\b(?:not|never|without|don't|can't|won't|cannot|try to|avoid|shouldn't|wouldn't|mustn't|unable to)\b/.test(prefix))return '';
 const noun=object.replace(/\s+(?:please|entirely|completely)$/,'')
  .replace(/\s+(?:including|along with|and) (?:their |the |its )?(?:outlines?|contours?|line ?work|strokes?)$/,'');
 if(!noun||noun.length>104||/\b(?:it|them|this|these|that|those|everything|anything|something|one|ones|some|all|more|less|parts?)$/.test(noun))return '';
 const retained=parts.filter(p=>p!==command&&preserve.test(p)).join(' ');
 const keepMarks=stroke.test(retained)||/\b(?:silhouettes?|boundaries|edges?|shapes?|forms?)\b/.test(retained)||
  /\b(?:keep|retain|preserve|leav\w+|maintain)\b[^,.;!?]*\b(?:outlines?|contours?|silhouettes?|line ?work|edges?|boundaries)\b/.test(raw);
 // Removing all color can mean a monochrome conversion. Only suggest
 // clearing a fill when the artist identifies the fill or a confined area.
 if(keepMarks&&/\b(?:fills?|colou?r(?:s)? (?:from|in|of|inside)|[a-z]+['’]s? colou?r)\b/.test(noun)&&!stroke.test(noun)&&!hatch.test(noun))return 'fill';
 if(keepMarks||stroke.test(noun)||hatch.test(noun)||fillTerms.test(noun)||propertyTerms.test(noun)||colorOnly.test(noun))return '';
 // Preserve stems and leaves only when flower heads are the direct target.
 // The same rule must still permit removing a whole plant or a flower pot.
 if(flowerHead.test(noun)&&!/\b(?:stems?|leaves|leaf|buds?|plants?|petals?|vases?|pots?|garden|bed|print|and|of flowers?|from the flowers?)\b/.test(noun))return 'bloom';
 return 'subject';
}
function removalPlan(kind,note){
 if(kind==='fill')return result('fill-only','The instruction preserves the specified contours and changes only their fill.',join(note,
  'Remove only the specified fill. Preserve the outline, its interior marks and its shape. Leave surrounding areas intact.',
  'Keep the specified outlines and remove only their fill.'));
 const bloom=kind==='bloom';
 const parts=bloom?'each specified flower head, including petals, centers, dark edges and fine sketch lines':'each specified subject, including its fill, interior marks, outlines and silhouette';
 const protect=bloom?'Preserve all stems, leaves and unrelated marks.':'Preserve all unrelated forms and lines.';
 const prompt=join(note,
  'Erase '+parts+'. Continue the surrounding background shapes, colors and lines through the cleared areas. Leave no recognizable outline, cutout or replacement. '+protect,
  'Erase the specified subject, including its outlines and internal marks. Continue the adjacent background through the cleared areas. '+protect,
  'Erase the specified forms and outlines. Extend the surrounding background across each gap.',
  'Erase their outlines too. Continue the surrounding background.');
 return result('remove-subject','Removing a subject also removes the lines that describe it. The surrounding background continues through the cleared area.',prompt);
}
export function interpretationBrief(note,evidence){
 const kind=removalScope(note);
 const focus=kind==='bloom'?'Remove each specified bloom, including petals, centers and contours. Extend the adjacent background. Keep stems and leaves.':
  kind==='subject'?'Remove each specified subject with its outlines and internal marks. Identify the adjacent background to extend into its place.':
  kind==='fill'?'Keep the specified contours and clear only the requested fill.':'';
 const review=['Flat color study.',note,focus].join(' ');
 if(focus&&review.length<=240)return review;
 const cue=stroke.test(norm(note))||hatch.test(norm(note))?visualCue[evidence?.support]||'':'';
 const options=[
  ['Flat color study.',note,'Describe how existing visual relationships can serve the intended effect.',cue],
  ['Flat color study.',note,cue],['Flat color study.',note],[note]
 ];
 return options.map(parts=>parts.filter(Boolean).join(' ')).find(x=>x.length<=240);
}
function join(note,...variations){
 const base=note.trim(),sep=/[.!?。！？]$/.test(base)?' ':'. ';
 return variations.filter(Boolean).map(v=>base+sep+v).find(t=>t.length<=360)||base;
}
const stroke=/\b(line(?:\s?work)?s?|outlines?|contours?|ink(?:ing| work)?|seams?|rims?|keylines?|[a-z-]*strokes?|tracings?|borders?)\b|线条|线稿|描边|轮廓线/;
const hatch=/\b(hatch(?:ing|es)?|cross[- ]?hatch(?:ing|es)?|scratch(?:es|y)|striations?|texture|stippl(?:es|ing)|interior marks?|shading)\b|排线|纹理/;
const subtract=/\b(don't want|do not want|remov\w*|eras\w*|eliminat\w*|omit\w*|delet\w*|discard\w*|drop|strip|lose|losing|get rid of|without|no more|no|take (?:out|away)|do away with|disappear\w*|gone|line[- ]?free)\b|去掉|移除|删掉|删除|抹掉|消除/;
const preserve=/\b(keep|preserve|retain|protect|leave|maintain|save|unchanged|intact|as (?:it is|they are))\b|保留|保持|不动/;
const negated=/\b(don't|do not|never|avoid|without|stop|not|no need to)\s+(?:\w+\s+){0,2}(?:remov|eras|los|delet|chang|strip|discard|dropp|drop|eliminat|touch)|不要去掉|不要删|别删/;
const narrow=/\b(except|only|just|interior|inner|inside|outside|some|right|left|top|bottom|upper|lower|center|centre|around|behind|along|on the|near|thin|thick|white|black|dark|light|red|blue|green|brown|yellow|orange|purple|pink|teal|gray|grey|colored|coloured|background|foreground|small|short|long|crossing)\b|只|仅|局部|除.+外/;
const select=/\b(softe\w*|fade|lighten|less|reduce|subdu\w*|thin out|fewer|quieter|simplif\w*|break up|subtler|fainter)\b/;
const composition=/\b(reposition|move|shift|recompose|rearrange|crop|zoom|rotate|relocate|resize|enlarge|spread|reorder|bigger|smaller|closer|further apart|reshape)\b/;
function requested(note){
 // Scope belongs to the requested change. "Keep the red shape, remove
 // the outlines" is different from "Remove only the red outlines".
 const parts=norm(note).split(/[,.;!?，。；]|\b(?:but|while|and then|and (?=keep|preserve|remove|erase|delete|leave|retain|maintain|take |lose|drop|discard|strip|get rid of)|(?=without (?:changing|altering|losing|touching)))\b|但是|同时/)
 .map(t=>t.trim()).filter(Boolean);
 const removes=parts.filter(t=>subtract.test(t)&&!negated.test(t));
 const keeps=parts.filter(t=>negated.test(t)||preserve.test(t)&&!subtract.test(t));
 const removeMarks=removes.filter(t=>stroke.test(t));
 const keepMarks=keeps.filter(t=>stroke.test(t));
 // Treat every modifier as meaningful by default. A construction line,
 // every second stroke or an artist's own term must not expand to all marks.
 const whole=t=>!narrow.test(t)&&!hatch.test(t)&&
  (/\b(?:remove|erase|delete|lose|eliminate|omit|drop|strip|take out|do away with|get rid of|without|no|don't want|do not want)\s+(?:(?:all|any|the|every|drawn|existing|visible|of|my|your)\s+)*(?:lines?|line ?works?)(?:\s+(?:entirely|everywhere|completely|please))?$/.test(t)||
   /^(?:删除|去掉|移除|抹掉)(?:全部|所有)?(?:线条|线稿)$/.test(t));
 // Resolve “the black ones” only when another line is explicitly named.
 const restricted=keepMarks.length>0&&removes.some(t=>/\bones?\b/.test(t)&&narrow.test(t))||
  parts.some(t=>/^(?:only|just)\b/.test(t)&&stroke.test(t)&&!preserve.test(t))&&parts.some(t=>negated.test(t)&&!stroke.test(t));
 return {
  remove:restricted||removeMarks.length>0||/\b(line[- ]?free|outlineless)\b/.test(norm(note)),
  keep:keepMarks.length>0,
  interior:removeMarks.some(t=>/\b(inner|interior|internal|inside|within (?:the )?(?:forms?|shapes?|fills?))\b|内部/.test(t))&&!removeMarks.some(t=>/\b(outer|exterior|contours?|outlines?)\b/.test(t)),
  protectedHatch:keeps.some(t=>hatch.test(t)),
  specific:restricted||!removeMarks.length||!removeMarks.every(whole),
  hatch:removes.some(t=>hatch.test(t)),
  conflict:removeMarks.some(t=>!narrow.test(t)&&!hatch.test(t))&&keepMarks.some(t=>!narrow.test(t)&&!hatch.test(t))
 };
}
function result(rule,why,text,question='',choice=''){
 return {rule,why,text,question,choice};
}
// If the artist requested a palette/value change, do not lock it. Otherwise
// anchor to a measured field from this version, never to an example palette.
function paintConstraint(raw,palette){
 const change=/\b(?:change|adjust|shift|warm|cool|swap|tint|darken|lighten|mute|dull|soften|tone down|reduce|increase|saturat\w*|desaturat\w*|more|less|brighter|darker|lighter|recolor|recolour|replace|turn|make|brighten|deepen|change|push|fade|add|introduce|different|richer)\b|改色|调色|变亮|变暗/;
 if(change.test(raw))return 'Keep unmentioned colors and positions intact.';
 const anchor=palette?.find(p=>p.share>=15&&/^#[\da-f]{6}$/i.test(p.hex)&&/^[a-z -]{2,26}$/i.test(p.name));
 return anchor?'Keep positions and exact fill colors, including the '+anchor.name+' field ('+anchor.hex+').':'Keep the exact fill colors, positions and spacing.';
}
export function proposeStudyInstruction(note,reading,evidence,palette=[]){
 note=note.trim();
 const raw=norm(note),change=norm(reading.change),target=requested(raw),interpreted=requested(change);
 const lockColor=/\b(?:do not|don't|never|avoid)\s+(?:change|alter|touch|modify|chang\w+|altering)\b[^.,;]{0,24}\b(?:colou?rs?|tones?|values?|palette|fills?)\b|\b(?:no (?:new )?(?:color|colour|tone|value|fill)|(?:keep|preserve|maintain|same|unchanged|without (?:changing|altering))[^.,;]{0,26}(?:color|colour|tone|value|fill|white|palette)|(?:color|colour|tone|value|fill|white|palette)\w* (?:unchanged|intact|the same))\b|不改颜色|不许上色/.test(raw);
 if(target.conflict)return result('clarify','The request protects and removes the same kind of line.',note,'Specify which marks should remain and which should disappear.');
 if(reading.action==='clarify')return result('clarify','The requested change is open to more than one reading.',note,reading.check);
 if(['measure','agreement'].includes(reading.action)&&!target.remove&&!target.hatch)
  return result('inspect','The note asks for an assessment.',note,'Describe the change you want to see before requesting a new image.');
 const removal=removalScope(note);
 if(removal)return removalPlan(removal,note);
 if(target.interior&&!target.protectedHatch)return result('inside','The outer edges already describe the shapes. The requested marks can be removed within each fill.',join(note,'Replace only the specified interior lines with their surrounding flat fill. Preserve the contours between adjacent shapes.','Fill only the specified interior lines. Keep the outer edges.'));
 const inferred=interpreted.remove&&!target.keep&&!target.hatch&&!negated.test(raw)&&!select.test(raw)&&!hatch.test(raw)&&!stroke.test(raw);
 if((target.remove||inferred)&&!target.conflict){
  const support=evidence?.support||'uncertain';
  const scoped=target.keep||target.specific||target.protectedHatch||inferred;
  const positive=raw.replace(/\b(?:do not|don't|never|avoid|without)\s+(?:losing|lose|moving|changing|merging|blending|combining|move|shift|merge|blend|combine|change|reposition|rotate|crop|resize|reshap\w*)\b/g,'');
  const merge=/\b(merge|combine|dissolve|fuse|blend|lose|join|disappear|unify)\b[^.]{0,30}\b(shapes?|fields?|areas?|forms?|colors?|silhouettes?)\b|\b(shapes?|fields?|areas?|forms?|colors?|silhouettes?)\b[^.]{0,20}\b(merge|combine|dissolve|fuse|blend|disappear)\b/.test(positive);
  const keepForms=!composition.test(positive)&&!merge;
  const resolve=/\b(fill them with|fill(?:s)? (?:the |with )|use (?:flat |new |existing |different )?(?:colo[u]?rs?|tones?|values?|gr[ae]ys?)|replace [^.,;]+ with|(?:change|add|introduce|assign) (?:new |flat |different )?(?:colo[u]?rs?|tones?|values?))\b/.test(raw);
  if(keepForms&&!resolve&&(support==='line'||support==='uncertain')){
   const why=support==='line'?'Many strokes have similar colors on both sides. Removing them could merge shapes.':'The sampled edges do not show a reliable way to separate the shapes after removing the marks.';
   const question=lockColor?'Specify how to distinguish shapes without changing their fills, or keep the lines that separate them.':'Specify how to separate the forms, or vary the lightness of matching fills.';
   return result('needs-support',why,note,question,lockColor?'':join(note,'Use flat fills of distinct lightness where shapes would merge. Preserve the existing hues, visible silhouettes and overlap order. Do not reveal hidden edges or introduce transparency.','Use lightness to separate matching fills. Preserve visible shapes and overlap order.'));
  }
  if(keepForms&&!resolve){
   const byValue=support==='value';
   const why=byValue?'The fills on opposite sides of some lines differ in lightness. Those differences can define the forms.':'Some lines separate areas of different color. Where the colors differ, their shared edge can define the form.';
   // A limited or inferred request never silently expands to every line.
   const mixed=evidence.similar>0.2*evidence.marks;
   const scope=scoped?'Keep all other lines intact.':mixed?'Erase all drawn lines, including curved outlines, long strokes and hatching of any color.':'Remove all outlines and hatching, including long dark and pale lines.';
   const inside=mixed&&!target.protectedHatch?(scoped?'Replace only the selected marks with the surrounding fill.':'Replace interior lines with local fills.'):'';
   const edge=byValue?'Let adjacent flat tones meet at each former contour. Use lightness alone.':'Let adjacent flat colors meet at each former contour.';
   const short=byValue?'Use adjoining flat tones to separate shapes.':'Separate shapes with adjoining flat colors.';
   const action=inferred?reading.change:'';
   const constraints=paintConstraint(raw,palette);
   const detail=[action,scope,inside,edge,constraints,mixed?'Do not recolor or retrace lines.':'Do not retrace lines.'].filter(Boolean).join(' ');
   const compact=[action,scope,mixed&&!target.protectedHatch?'Fill erased marks from the same field.':'',short,'Preserve other colors and gaps.'].filter(Boolean).join(' ');
   const proposed=join(note,detail,compact,[action,scope,short].filter(Boolean).join(' '),[action,short].filter(Boolean).join(' '),short);
   return result('edge-'+support,mixed?'Where the two sides match, the surrounding fill can replace the line. '+(byValue?'Where values differ, lightness can define the edge.':'Where colors differ, their shared edge can define the form.'):why,proposed);
  }
 }
 const protectLines=target.keep;
 const hatchWork=target.hatch||hatch.test(raw)&&!target.protectedHatch||hatch.test(change)&&!target.protectedHatch;
 if(!target.remove&&!target.protectedHatch&&hatchWork&&
    (select.test(raw)||target.hatch||subtract.test(change)||select.test(change))&&!composition.test(raw)){
  const explicit=target.hatch||/\b(remove|erase|delete|eliminate)\b/.test(raw);
  const marks=/\b(?:hatch\w*|cross[- ]?hatch\w*|scratch\w*|parallel\s+(?:marks?|lines?|strokes?))\b|排线/.test(raw+' '+change);
  const method=(marks?(explicit?'Erase the interior hatching.':'Thin out the interior hatching by removing alternating strokes.'):'Simplify the requested interior texture.')+
   ' Use the local fill to close the gaps. Keep outer contours and the background.';
  const protect=/\b(background|behind|sky|ground|between|outside)\b/.test(raw)?method.replace(' and the background',' and other regions').replace('interior hatching','specified hatching'):method;
  const instruction=join(note,protect+' '+paintConstraint(raw,palette),protect,'Simplify only the specified interior marks. Keep existing contours.');
  return result('inside','Interior marks can be simplified without changing the boundaries between shapes.',instruction);
 }
 // For other goals the visual comparison supplies the actual operation.
 // Keep the artist's note unabridged and show the inference for review.
 if(protectLines&&interpreted.remove&&!interpreted.hatch)
  return result('clarify','The suggested edit may remove a line you asked to preserve.',note,'Specify which features may change while those lines remain intact.');
 const guard=reading.protect.trim();
 const method=reading.change.trim();
 const text=join(note,method+' '+guard,method);
 if(text===note||norm(method)===raw)return result('verbatim','The visual comparison did not yield a separate edit that fits this instruction.',note);
 return result('context','',text);
}

