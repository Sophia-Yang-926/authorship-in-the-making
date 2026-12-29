// Relate an artist's intention to the smallest reversible comparison.
// Scope, preservation clauses and the active inputs matter more than nouns.
// This layer suggests an operation. It never sets pixels or saves a judgment.
import {requestedDrawing} from './prompt-drawing.mjs';
import {gridCheck} from './contrast-request.mjs';
import {partsOfLines} from './mark-intent.mjs';
import {deferredIntent,protectPairValue,rejectSpan} from './intent-limits.mjs';
import {closerTips,spansGap} from './span-gap.mjs';
import {pairedIntent} from './relation-values.mjs';
import {localIntent,contrastPause,emphasizeMark} from './local-balance.mjs?v=research13-wb23';

const norm=s=>s.replace(/[’‘]/g,"'").toLowerCase().trim();
const short=s=>s.trim().replace(/^[,.;\s]+|[,.;\s]+$/g,'');
function requests(s){
 // "Keep the color but move the line" and "move the line without changing
 // its color" must not become two operations. Preserve the unedited note.
 return s.split(/[,;.!?\n]|\b(?:but|except|rather than|instead of|without|while|and (?=(?:keep|preserve|leave|do not|don't)))\b/i)
 .map(short).filter(t=>t&&!/^(?:(?:please|just|also) )?(?:i (?:like|love|prefer the current|want to keep|want to preserve|want to retain)|i (?:do not|don't) want|i(?:'m| am) not (?:asking|trying|looking) (?:you )?to|keep|retain|preserve|protect|avoid|don't|do not|never|no changes? to|leave .{0,60}(?:place|as |where|alone|intact|untouched|unchanged)|preserve:)\b/.test(t)).join(' · ');
}
// Keep praise and explicit requests for inspection separate from edits.
const favorable=/\b(?:i (?:like|love|want|prefer) (?:it|this|that) (?:just |exactly )?(?:that|this) way|that(?:'s| is) (?:exactly |precisely )?(?:what i (?:wanted|intended|was after)|intentional)|(?:just|precisely|exactly) (?:what|how) i (?:want(?:ed)?|meant|intended)|the effect i wanted|that was intentional|that's deliberate|it's intentional|(?:i like|i love) (?:that|this) effect)\b/;
const unaltered=/\b(?:(?:leave|keep) (?:it|this|that|everything|the (?:draft|painting|image)) (?:alone|as (?:it )?is|unchanged|as it stands)|no (?:edits?|changes?|adjustments?) (?:yet|needed|for now|please)|i (?:don't|do not) want (?:to (?:change|adjust|edit) (?:it|anything|this)|any changes)|(?:don't|do not) (?:change|edit|adjust|touch) (?:it|anything|this|the (?:image|picture|work|painting|draft))(?: yet| for now)?[.!]?$)/;
const uncertain=/\b(?:not sure (?:if|how|whether|what|which|why)|can't (?:decide|tell)|cannot (?:decide|tell)|haven't decided|unsure|could be (?:the|either)|hard to tell|i'm torn|i am torn|might be (?:either|the))\b/;
const marks=/\b(?:lines?|outlines?|arcs?|contours?|brush\s*strokes?|marks?|strokes?|curves?|traces?|ribbons?|bands?|hatching|paths?|stripes?|dashes|edges?|pairs?|slashes|stems?)\b/;
const pigment=/\b(?:colou?rs?|value|lightness|weight|light|dark|bright|tone|shade|chroma|hue|contrast|saturation|intensity|brightness|palette|vivid|colourful|colorful)\b/;
const shape=/\b(?:placement|positions?|shapes?|size|arrangement|spacing|structure|gaps?|direction|layout|crowd\w*|composition|scale|lines?|contours?|distance|space|density|pattern)\b/;
const movement=/\b(?:bend|follow (?:one another|each other|the)|spread|shift|stretch|move|separate|relocate|widen|narrow|take (?:it|them) (?:up|down)|pull .{1,30} (?:apart|closer)|further (?:left|apart|right)|farther|reshape|rotate|reposition|squeeze|push .{0,24} (?:to|away)|scale|grow|shrink|shorten|thicken|lengthen|spacing)\b/;
const hint=/\b(?:repe\w*|parallel|paired|stiff|short|long|straight|longer|shorter|distance|irregular|uneven|regular|mechanical|rhythm|length|change pace|gaps?|intervals?|cross\w*|fragment\w*|more (?:room|space) between)\b/;

function fixedDrawing(s){
 const guide=/\b(?:guide|sketch|linework|drawing|outline|line drawing|i drew|i've drawn|i have (?:already )?drawn|i painted)\b/;
 // Requesting a break in the sketch and reporting a break in the
 // rendered line are opposite cases even when both mention the sketch.
 if(/\b(?:break|split|cut|divide|shorten|fragment|broken|split)\b[^.;?!]{0,45}\binto\b[^.;?!]{0,52}\b(?:sketch|drawing|guide)\b/.test(s)&&
    /\b(?:want|need|please|could|would|let|try|i'd like)\b/.test(s))return false;
 const loss=/\b(?:disappear\w*|(?:chop|cut|break|split|interrupt|truncate)(?:ped|ting|s|ed|ing)? (?:them |it |the )?(?:in half|up|off|short)|lost|los(?:e|es|ing)|break(?:ing|s)? up|broken|drop(?:s|ped|ping)?|missing|ignor(?:e|ed|es|ing)|not follow\w*|drift\w*|fall(?:s|ing)? apart|omit\w*|vanish\w*|gone|fade[ds]?|fading|disconnected|no longer|didn't make it|won't (?:stay|follow)|not show\w*|doesn't (?:show|follow)|came out|blur\w*|closer to|more (?:closely|faithfully))\b/;
 const direct=/\b(?:closer to|match|follow\w*|stay (?:closer|true) to|respect|honou?r) (?:the |my |this )?(?:guide|drawing|sketch|linework|outlines?)/;
 const approved=/\b(?:where (?:i|they|it)|already|in (?:my|the) (?:guide|drawing|sketch)|(?:guide|drawing|sketch) (?:is|looks|has|shows)|as i drew|i drew|(?:don't|do not) (?:move|touch|edit|redraw)|without redrawing)\b/;
 return guide.test(s)&&(loss.test(s)&&approved.test(s)||direct.test(s)&&!/\b(?:avoid|not to|don't|do not|stop) (?:try\w* to )?(?:match|follow|stay|respect)/.test(s))&&
  !/\b(?:redraw|move|rework|edit|change|replace|erase|omit|remove|correct|reposition) (?:my|the) (?:sketch|drawing|guide|linework)\b/.test(requests(s));
}
function anchors(s){
 const study=/\b(?:original|earlier|previous|first|flat|reference|initial|starting|colour study|color study|source (?:image|painting)|first version)\b/;
 return study.test(s)&&/\b(?:bring back|use .{0,28}again|go back to|return to|get back|recover|use (?:my|the|that|this)|i miss|restore|from the|closer to|switch (?:back )?to|lost .{0,25}from)\b/.test(s)&&
  /\b(?:colou?rs?|palette|range|tones?|warmth|brushwork|greens?|reds?|yellows?|blues?|contrast|reference|hues?|pigments?)\b/.test(s)&&
  !/\b(?:only (?:the |this )?(?:spot|area|patch)|inside|mask|within|outside (?:it|the)|touch up)\b/.test(s);
}
function shiftRoles(s){
 return /\b(?:new (?:purpose|role|subject|function)|take the place of|turn .{1,42} into|transform .{1,40} into|read (?:like|as)|(?:let|have|make) .{1,36} become|stand (?:in )?for|what if .{1,43} (?:became|turned into|formed)|(?:can|could|might|should|to|would) become|(?:can|could) .{1,34} become|reimagine .{1,38} as)\b/.test(s)&&
  !/\b(?:read as (?:a )?(?:too|more|less)|become (?:more|less|quieter|stronger|lighter|darker|dimmer|brighter|warmer|cooler|softer|smaller|larger|wider|thicker|fainter|more muted|faint|red|green|blue|yellow|purple))\b/.test(s);
}
function arrange(s){
 if(/\b(?:distance|spacing|space|gap|interval)s? between (?:the |those |these )?(?:two |three |four |paired )?(?:lines|strokes|marks|arcs|traces|curves|paths|stems|bands)\b/.test(s)&&
    !/\b(?:whole (?:composition|layout)|regroup|recompose|different compositions?)\b/.test(s))return false;
 if(/\b(?:other|different|alternative|several|new|a few) ways (?:of |to |the )?[^.;!?]{0,24}\b(?:painting|picture|groups|masses|shapes|composition|whole)\b/.test(s)&&
    /\b(?:arrange|position|place|organize|fit|come together|relate|connect|distribute|group|lay out)\b/.test(s))return true;
 const group=/\b(?:groups?|clusters?|forms?|masses|islands?|whole|everything|main shapes|large shapes|composition|arrangement|objects?|foreground|background|the picture|layout)\b/;
 return /\b(?:regroup|redistribute|recompose|rearrange (?:the )?(?:whole|big|main|entire|groups?|forms?|clusters?)|single (?:strong )?cent(?:er|re)|(?:a few|some|several|other|alternative|different) (?:arrangements?|layouts?|compositions?)|try (?:a |some )?(?:different|new|another) (?:arrangement|composition|layout)|(?:space|room) for (?:it|my eye|the eye) to (?:travel|move|wander|rest)|(?:open|clear) (?:up )?(?:the )?(?:middle|cent(?:er|re)))\b/.test(s)||
 group.test(s)&&/\b(?:open up|gather|distribute|rearrang\w*|separate the groups|grouping|organize|group .{1,25} around|more (?:empty |negative )?(?:space|room|water) between|room to breathe|distance between|spread .{0,22}(?:out|apart)|room for .{0,12}to (?:move|travel)|leave more room|clear a path|free (?:up )?the (?:middle|cent(?:er|re)))\b/.test(s);
}
const patch=/\b(?:spot|patch|corner|passage|section|part|area|detail|region|mask|selection|inside|outside|within|just here|only here)\b/;
const texture=/\b(?:repaint\w*|redo|redraw\w*|rework\w*|replace|regenerate|cover|texture|brushwork|paint (?:over|inside)|scrub out|fill in)\b/;
function clipContrast(s){
 return /\b(?:soften|reduce|ease|lower|tone down|lessen|dampen|take down|quiet|subdue|mut(?:e|ed)|dial (?:it|this|that) back)\b/.test(s)&&
   /\b(?:contrast|intensity|brightness|vividness|emphasis|prominence|impact|visual weight|colou?rs?|hue|tone|spot|patch|light|here|corner|area|that part|the red|the green|the blue|the yellow)\b/.test(s);
}
const askReason='The same effect can come from spacing or color. Choose what to test first. Each option keeps the other variable as stable as possible.';
const directTest=/\b(?:measure|quantify|verify|inspect|compare|check|count|calculate|how (?:much|well|close|strong)|show me (?:the )?(?:differences?|scores?|measurements?|alignment|numbers?))\b/;
const positionOnly=/\b(?:keep|preserve|retain|leave|maintain|don't (?:change|alter)|do not (?:change|alter)|without (?:changing|altering)) (?:the |this |my |their |its )?(?:positions?|spacing|shapes?|edges?|layout|composition|lines?|outlines?|silhouette|arrangement)\b|\b(?:positions?|shapes?|spacing|placement|layout|edges?|outlines?) (?:is|are|look|feel) (?:just )?right\b/;

function targetSetting(d,focus,why,code) {
 const edge=focus==='structure'&&d.params?.edgeSource==='reference';
 const max=d.mode==='studio'||d.mode==='guided'?(focus==='structure'?1.4:1.3):1;
 const current=d.params?.[focus];
 if(!edge&&current>=max)return {code:code+'-inspect',action:focus==='structure'?'agreement':'reference',reason:why+' The current setting is at its limit. Review the inputs before changing the drawing.'};
 const next=Math.min(max,Math.round(100*(Number(current)+Math.min(.2,max*.16)))/100);
 return {action:'compare-setting',focus:edge?'edgeSource':focus,code,
  reason:edge?'The renderer used the reference for edges. Compare the same draft with edges from your drawing.':why,
  testValue:edge||!Number.isFinite(current)||next<=current?undefined:next,
  check:focus==='structure'?'Check which lines reappear and whether nearby contours shift.':'Compare the palette and check whether the shapes also shifted.'};
}

export function resolveIntention(local,{d={},mode,available}={}){
 const artist=local.instruction||local.text||'';
 const s=norm(artist),a=requests(s);
 const pause=contrastPause(artist);
 const legacy=localIntent(artist);
 const guide=!!d.plan?.paths?.length;
 const annotate=spec=>{
  const ok=!spec.action||!available||available.has(spec.action);
  if(!ok&&spec.action==='compare-setting'&&available?.has('agreement')&&spec.code==='drawing-fidelity')
    return annotate({action:'agreement',code:'inspect-guide',reason:'The original rendering method is unavailable. Inspect alignment without editing the drawing.'});
  if(!ok&&spec.action==='compare-setting'&&available?.has('reference')&&spec.code==='palette-fidelity')
    return annotate({action:'reference',code:'inspect-palette',reason:'Review the current color reference. A controlled render requires the original rendering method.'});
  const change=local.change||artist;
  return {...local,focus:'',check:'',change,clarify:false,...spec,
    ...(!ok?{action:'',focus:'',balance:null,clarify:true,reason:'This comparison requires the original rendering method. Choose a method or review the draft without editing it.'}:{}),
    intentRule:spec.code};
 };
 const ask=(reason,choices)=>annotate({action:'',code:'separate',clarify:true,reason,choices});
 const tone=(balance=legacy||{axis:'auto'})=>annotate({action:'region',focus:'color',balance,code:'local-contrast',
  reason:'Compare the selected area with adjacent colors. Review a local preview before saving a new draft.'});
 const arrangement=role=>annotate({action:'continue-series',code:role?'role':'arrangement',
   reason:role?'Compare proposals in which the forms take on a new role. Decide which relationships still matter.':
    'The change concerns the space between groups. Compare new arrangements before adjusting individual marks.',
   check:role?'Compare what each form does in the new image with its earlier role.':'Check the distribution of forms and the intervals between them before revising a detail.'});
 const drawing=reason=>annotate({action:'editor',code:'drawing',reason,
  check:'Inspect the affected paths and their neighbors before rendering. The drawing remains editable.'});
 const isolated=()=>annotate({action:'region',focus:'mask',code:'local-texture',
   reason:'The change is confined to a surface or detail. Mark its boundary on this draft, then review the mask before rendering.',
   check:'Check the transition at the boundary. Pixels outside the mask are protected.'});
 const fallback=()=>legacy&&!local.after&&!movement.test(a)&&!/\b(?:elongate|lift the line|make (?:it|them) (?:bigger|smaller|shorter|longer))\b/.test(a)?tone(legacy):local;
 if(!s)return local;
 const grid=gridCheck(a);
 if(grid&&!/\b(?:do not|don't|never|avoid|skip|not asking (?:you )?to)\b.{0,12}\b(?:compare|measure|show|inspect|calculate|check)\b/.test(s))
   return annotate({action:'measure',focus:'grid',code:'contrast-grid',grid,reason:grid.reason,check:grid.check});
 if(pause)return annotate({action:'',code:'hold',reason:pause,hold:true});
 if(!/[a-z]/.test(s))return fallback();
 if(guide&&!d.mask&&!d.appliedMask&&!deferredIntent(s)&&!local.hold){
   const req=requestedDrawing(d.plan,artist,[d.map?.width,d.map?.height],true);
   if(req)return annotate({action:'editor',code:req.manual?'inspect-prompt':'compare-prompt',reason:req.reason,
    check:req.countMatched&&available?.has('compare-setting')?'If the strokes are in place but disappear in the rendered draft, choose Vary one setting and test line guidance.':req.manual?'Edit the drawing directly. The prompt will remain unchanged.':'Compare the placement of the groups with your current prompt. You can edit the drawing manually.'});
 }
 if(/\b(?:see|show|check|compare|inspect|measure)\b[^.!?]*\b(?:edges?|line ?work|contours?|lines?|sketch|drawing|guide)\b[^.!?]*\b(?:match(?:es)?|align(?:s)?|corresponds?|agree[sd]?|line[sd]? up|fit[s]?|follow[s]?|coincide[s]?)\b[^.!?]*\b(?:edges?|sketch|drawing|guide|image|draft|contours?)\b/.test(a))
   return annotate({action:'agreement',code:'review-alignment',reason:'Compare the visible edges with your drawing before changing any settings.'});
 if(/\b(?:check|compare|measure|inspect|assess)\b[^.!?]*\b(?:edge|line|contour|drawing|guide) (?:alignment|agreement|fidelity|match)\b/.test(a))
   return annotate({action:'agreement',code:'alignment',reason:'Inspect the existing edges against the drawing before choosing an edit.'});
 if(/\b(?:remove|drop|delete|omit|lose|take away|erase) (?:the |that |this )?(?:picture |outer )?(?:frame|border)\b/.test(a)&&!/\b(?:do not|don't|never|avoid) (?:remove|erase|drop)/.test(s)){
   if(local.action==='editor')return {...local,border:true};
 }
 if(/\b(?:think of|imagine|try using|use|see|recast|treat|read|using)\b[^.!?]{0,50}\bas (?!it is|they are|a (?:whole|group)|the reference|a reference|my reference)\b[^.!?]*\b(?:instead of|rather than|new role)\b/.test(s)&&!/^\s*(?:do not|don't|never|i(?:'m| am) not asking)\b/.test(s))return arrangement(true);
 const inspect=directTest.test(s)&&['agreement','measure','target-score'].includes(local.action);
 // Asking to test stronger guidance is distinct from asking for a
 // comparison of the edges already rendered.
 const followRender=/\b(?:can|could|should|will|would) (?:it|the (?:result|draft|image|render(?:ing)?)) (?:follow|match) (?:my|our|the) (?:lines|strokes|curves|sketch|outlines?|drawing|guide) more (?:closely|faithfully|accurately)\b/.test(a)&&/\b(?:render|rendering|rendered|result|generated|draft)\b/.test(a);
 if(guide&&followRender&&!directTest.test(a)&&!/\b(?:not sure|whether|don't|do not|avoid|rather than|instead of)\b/.test(s))
   return annotate(targetSetting(d,'structure','Keep the drawing unchanged and test how closely the rendered edges follow your lines.','drawing-fidelity'));
 if(guide&&local.explicitAlignment&&!directTest.test(a)&&fixedDrawing(s)&&
    /\b(?:can we|please|let's|try to|i want (?:it )?to|i'd like (?:it )?to)\b.{0,24}\b(?:follow|match|stick to)\b.{0,32}\b(?:more closely|better|more faithfully|more accurately)\b/.test(a))
   return annotate(targetSetting(d,'structure','Keep your drawing fixed and compare how closely two renders follow it.','drawing-fidelity'));
 if(inspect||local.explicitAlignment||local.border||(local.styleOnly&&!(patch.test(a)&&texture.test(a)))||local.focus==='selection'||local.focus==='target'||local.action==='compare-setting')return local;
 const cautious=deferredIntent(s);
 if(cautious==='hold')return annotate({action:'',code:'hold',reason:'No change requested. Return to review to record your decision.',hold:true});
 if(cautious==='unsure'&&!directTest.test(a))return ask('Identify what to compare before choosing an edit. The current draft is unchanged.',['agreement','editor','balance']);
 if(spansGap(s)&&rejectSpan(s)&&!/\b(?:but|instead|only) (?:move|change|make|reduce|alter|raise|lower|replace|redraw|darken|brighten|lighten|shift|bend)\b/.test(a))
   return ask('Keep the gap unchanged. Specify the adjustment you want to make to the strokes.',['editor','balance']);
 if(/\bpairs?\b/.test(s)&&protectPairValue(s)&&!/\b(?:change the (?:color|ink|spacing)|move|bend|extend|separate|rotate|repaint|redraw)\b/.test(a))return ask('The note protects the existing values. Specify another property to change, or keep the current draft.',['editor','balance']);
 const approvedEffect=favorable.test(s)&&!(/\b(?:but|except|however|yet|change|adjust|make|try|move|shift|reduce|add|bring back|compare|measure|inspect|repaint|redraw|quiet|increase|tone down|shrink|rearrange)\b/.test(a));
 const hold=unaltered.test(s)&&!directTest.test(a)&&!/\b(?:instead|but|try|change only|just change|adjust|make|move|review|repaint|replace|except|only|rework|shift|can we)\b/.test(a);
 if(hold||approvedEffect||/^(?:please )?(?:stop|no edits?|nothing (?:else )?to change|i(?:'m| am) happy with (?:it|this)(?: as (?:it )?is)?)[.! ]*$/.test(s))
   return annotate({action:'',code:'hold',reason:'No change requested. Return to review to record your decision.',hold:true});
 if((uncertain.test(s)&&!directTest.test(a)&&!/\b(?:first|start by|try (?:moving|adjusting|changing|rearranging))\b/.test(a))||
    shape.test(s)&&pigment.test(s)&&/\b(?:or|versus|vs\.?)\b/.test(s)&&!positionOnly.test(s))
   return ask(askReason,['balance','editor','continue-series']);
 if(!a&&local.protect&&!legacy)return local;
 // Explicit means outrank an intended effect. A larger or relocated
 // stroke can gain emphasis without changing the color of a single stroke.
 const prominence=/\b(?:bring out|emphasize|emphasise|accentuate|stand out more|more prominent|greater contrast|more visible)\b/.test(a);
 if(prominence&&guide&&marks.test(a)&&!directTest.test(a)&&
    /\b(?:by (?:moving|varying the (?:spacing|length)|changing (?:the |its )?(?:position|size|width|length|spacing)|making (?:it|them|the \w+) (?:wider|narrower|longer|shorter|thicker|larger|smaller))|by (?:extending|widening|enlarging|stretching|rotating|repositioning))\b/.test(a))
     return drawing('Adjust the geometry of the mark first. Compare the effect on its prominence without changing its color.');
 const emphasize=emphasizeMark(s);
 if(emphasize&&!directTest.test(a))return tone(emphasize);
 if(guide&&marks.test(a)&&!directTest.test(a)&&!/\b(?:repaint|redraw|rework the texture|prompt|instead of|preserve all)\b/.test(a)&&(
    /\b(?:break|split|cut|divide|shorten|fragment|broken)\b[^.;?!]{0,45}\binto\b[^.;?!]{0,52}\b(?:sketch|drawing|guide)\b/.test(a)||
    /\b(?:make|draw|give|want|need|should be)\b[^.;!?]{0,39}\b(?:wider|narrower|thicker|thinner|shorter|longer)\b/.test(a)&&!arrange(a)||
    /\b(?:increase|reduce|decrease|change|narrow|widen|vary)\b[^.;!?]{0,20}\b(?:distance|spacing|space|gap|interval)s? between (?:the |those |these )?(?:(?:two|three|four|paired) )?(?:lines|strokes|marks|arcs|traces|curves|paths|stems|bands)\b/.test(a)))
    return drawing('Adjust the dimensions or intervals of the affected marks in the drawing. Check the result against the surrounding forms.');
 if(/\b(?:let's|i'd like to|could we|can we|try to) (?:see|use|imagine|read|recast|treat) (?:the |those |these |my )?[^.!?]{1,32} as (?!they |it |is\b|a whole|a group|(?:a |the |my )?(?:study|reference|guide|line drawing|starting point|mask|sketch|example|baseline|background|before|comparison|source))\w+/.test(a)&&!directTest.test(a))return arrangement(true);
 if(/\b(?:[a-z]+ (?:is |looks |feels )?(?:so |quite )?overwhelming|overpowers? the rest)\b/.test(a)&&
    /\b(?:pink|teal|blue|green|orange|red|yellow|ochre|brown|purple|violet|colou?r|tone|light|shadow|brightness|hue|saturation|chroma)\b/.test(a)&&
    /\b(?:this|that|one|corner|spot|mark|patch|area|only|here)\b/.test(a)&&!movement.test(a)&&!directTest.test(a))
    return tone(legacy||localIntent('This area stands out too much. '+a)||{axis:'auto'});
 // An intention can concern a relationship without naming the tool.
 // Preserve uncertainty and negative constraints above before classifying it.
 const measureContrast=/\b(?:compar\w*|measure|inspect|check|quantify|calculate)\b/.test(a)&&
    /\b(?:value distribution|light and dark|lightness|tonal (?:range|balance)|luminance|contrast)\b/.test(a)&&
    !/\b(?:more|less|reduce|adjust|fix|correct|raise|lower the contrast|make it)\b/.test(a);
 if(measureContrast&&!local.explicitAlignment)return annotate({action:'measure',code:'read-values',
    reason:'Compare lightness and color contrast before making any edits. Select a reference and a region in the grid.'});
 if(guide&&marks.test(a)&&/\b(?:move|push|shift|slide|pull|nudge|drag|bring|position)\b.{0,55}\b(?:higher|lower|up|down|to the left|to the right|inward|outward|further|farther|closer|apart|away)\b/.test(a)&&
    !/(?:\b(?:up|down) (?:the )?(?:contrast|intensity|saturation|color|colour|volume|lightness|brightness|value|chroma|strength)\b|\b(?:tone|saturation|chroma|brightness|intensity|volume|lightness|value|contrast)\b.{0,18}\b(?:up|down)\b)/.test(a)&&
    !arrange(a)&&!directTest.test(a)&&!positionOnly.test(s)&&!local.clarify)
   return drawing('Check the position of the selected stroke against adjacent shapes. Keep the rendering settings and colors fixed.');
 const inner=closerTips(s);
 if(guide&&inner)return drawing('Change the distance between the facing ends of the two strokes. Leave their outer endpoints fixed.');
 const followShape=partsOfLines(a);
 if(guide&&followShape)return drawing('Keep portions of the lines within the intended shapes. Check their intersections in the drawing. A whole line may contain both wanted and unwanted segments.');
 if(guide&&/\b(?:wind|wrap|twist|curl|weave|intertwine|interlace)(?:s|ing)?\b/.test(a)&&
    /\b(?:one another|together|each other|side by side|intertwine|interlace)\b/.test(a)&&
    (marks.test(a)||/\b(?:two|paired|both) colou?rs\b/.test(a)&&/\bpairs?\b/i.test(d.plan?.prompt||''))&&!arrange(a))
   return drawing('Review how the paired strokes turn in relation to one another. Keep the existing groups in place.');
 if(!directTest.test(a)&&!/\b(?:just (?:this|that)|local|within|repaint|mask|redraw)\b/.test(a)&&
    (/\b(?:room|space|gaps?|air|water) (?:at |in |through |around |for )?(?:the |that |my )?(?:middle|cent(?:er|re))\b/.test(a)&&
     /\b(?:trapped|crowded|further out|outward|outside|farther out|edge[s]? of|dispers\w*|too full)\b/.test(a)||
     /\b(?:forms|clusters|groups|masses|shapes|elements|clumps|bunches)\b/.test(a)&&/\b(?:breathing room|room to breathe|open up (?:some )?(?:gaps?|space)|(?:some |more )?(?:air|space|water) (?:in )?between)\b/.test(a)))return arrangement(false);
 if(/\b(?:repaint|redraw|rework|paint over)\b/.test(a)&&
    /\b(?:only|just|this|that|the rest|nothing else|bit|piece|portion|inside)\b/.test(s)&&
    /\b(?:below|above|top|bottom|left|right|corner|bit|area|edge|inside|section|here|within)\b/.test(a)&&
    !/\b(?:everything|entire|everywhere|whole|all of)\b/.test(a))return isolated();
 if(/\b(?:less (?:punch|impact|force)|take (?:some|a little) (?:of )?the (?:punch|edge) (?:off|out)|tone it down)\b/.test(a)&&
    !/\b(?:everywhere|whole|entire|all over|overall|repaint|redraw|smaller|less space)\b/.test(a))
    return tone(localIntent('This area stands out too much. '+a)||{axis:'auto'});
 const trim=/\b(?:horizontal|vertical)s?\b/.test(a)&&/\b(?:fine|thin|narrow)\b/.test(a)&&/\b(?:dark|black)\b/.test(a)&&
   /\b(?:only (?:on|inside|within|where)|trim|cut off the ends)\b/.test(a)&&/\b(?:fields?|shapes?|forms?|patches|planes?|blocks?)\b/.test(a);
 if(guide&&trim&&!arrange(a)&&!/\b(?:new proposals?|new compositions?|new arrangements?|different compositions?)\b/.test(a))
   return drawing('Check where the fine lines cross the filled regions. Inspect the proposed cuts before changing the drawing.');
 if(/\b(?:alternatives?|possibilities|a few ways|ways to|different ideas)\b/.test(a)&&/\b(?:trade places|arrange|entire composition|across the (?:picture|image|painting|canvas)|spread (?:the )?weight|redistribute|balance the|locations|positions of|placements?)\b/.test(a))return arrangement(false);
 if(/\b(?:just|only|within|inside|local)\b/.test(a)&&/\b(?:less|more|reduce|remove|rougher|smoother|replace|different)\b[^.]{0,24}\b(?:grain|texture|brushwork|impasto)\b/.test(a)&&!/\b(?:entire|whole|across all|everywhere|overall)\b/.test(a))return isolated();
 const concern=/\b(?:shouting|screaming|pulls? (?:much )?(?:too hard|harder than|more than)|visually loud|shouts? at me|a little quieter|tone it down)\b/.test(a);
 if(concern&&(!legacy||/not (?:asking|trying|looking)/.test(s))&&!movement.test(a)&&!arrange(a)&&!directTest.test(a)&&!/\b(?:i like|intended|don't want|not too|no longer|just right|keep .{0,34}as .{0,12}(?:bright|loud))\b/.test(a))
   return tone(localIntent('This area stands out too much. '+a)||{axis:'auto'});
 if(guide&&/\b(?:tilt|slant|lean|rotate|angle|straighten|lengthen|extend|connect|reach across|curve around|bend towards?)\b/.test(a)&&
   (marks.test(a)||/\b(?:trunk|stem|rim|outline|silhouette|shape|object|form)\b/.test(a))&&!/\b(?:no change|looks good|matches|just right|not to)\b/.test(a)&&!arrange(a)&&!fixedDrawing(s))
   return drawing('Revise the shape or direction of the mark in the drawing. Keep the other forms in view for comparison.');
 const pairing=guide&&pairedIntent(s,d);
 if(pairing){
    if(pairing.manual)return ask(pairing.reason,[pairing.redraw?'region':'balance','editor']);
    return annotate({action:'region',focus:pairing.redraw?'mask':'color',pairScope:pairing.proposal,
      balance:pairing.balance,code:pairing.redraw?'paired-redraw':'paired-value',reason:pairing.reason,
      check:pairing.redraw?'Check how closely the highlighted paths follow the brushwork before rendering.':''});
 }
 if(guide&&fixedDrawing(s)&&!(directTest.test(a)&&/\b(?:well|agreement|alignment|how (?:close|far)|matches?)\b/.test(s)))
    return annotate(targetSetting(d,'structure','Your drawing already has the intended placement. Test closer guidance on the same drawing, reference, prompt and seed.','drawing-fidelity'));
 if(anchors(a)&&!/\b(?:move|shift|rearrange|reshape|redraw|repaint|measure|inspect|compare|check|count)\b/.test(a)){
   const study=/\b(?:flat|study|flat-colou?r)\b/.test(a);
   const actual=d.params?.refId;
   const same=study&&(actual==='flat'&&(!d.studyId||d.studyId==='flat'||/\b(?:first|initial)\b/.test(a))||actual&&actual===d.studyId&&!/\b(?:first|initial|previous|another|earlier)\b/.test(a));
   if(same&&mode!=='gemini')return annotate(targetSetting(d,'reference','This study is already the reference. Test a stronger influence while keeping the drawing, prompt and seed fixed.','palette-fidelity'));
   return annotate({action:'reference',code:'palette-source',reason:'Review the source of the palette. Keep the drawing fixed and choose the earlier reference before rendering.',check:'Check color relationships across the whole draft, including the midtones.'});
 }
 if(patch.test(a)&&texture.test(a)&&/\b(?:inside|within|this patch|this spot|this area)\b/.test(a)&&!/\b(?:prompt|description|words|text)\b/.test(a))return isolated();
 if(guide&&marks.test(a)&&!/\b(?:redraw|erase|repaint|measure|compare|check|inspect|new (?:guide|drawing|layout|composition)|brighten|darken)\b/.test(a)&&
    /\b(?:push|pull|move|draw) .{1,22} (?:apart|closer)|\b(?:lengthen|shorten|straighten|reposition|thicken|extend|bend|widen) (?:this |that |the |my |a |these |those )?(?:\w+ ){0,2}(?:strokes?|lines?|bands?|stems?|curves?|arcs?|outlines?|paths?|gaps?)\b/.test(a))
   return drawing('Change the geometry of the existing mark. Inspect the surrounding space before rendering.');
 if(local.artistOperation&&['suggest-accent','revise','reference','measure','target-score','agreement'].includes(local.action))return local;
 const newRole=local.roleChange||shiftRoles(a);
 const wide=arrange(a)||local.action==='continue-series'&&(!legacy||local.artistOperation);
 const surface=texture.test(a)&&patch.test(s);
 const limited=patch.test(s)&&/\b(?:inside|within|outside|only (?:here|this|in)|just (?:this|the texture)|patch|mask|nothing else|rest of)\b/.test(s);
 const adjust=marks.test(a)&&(movement.test(a)||hint.test(a));
 const appearance=legacy||clipContrast(a);
 const approved=positionOnly.test(s);
 if(newRole&&!limited)return arrangement(true);
 if(!local.after&&wide&&appearance&&patch.test(a)&&/\b(and|also|as well)\b/.test(a)&&!approved)
   return ask('Your note concerns both the overall arrangement and a local contrast. Choose which to review first.',['continue-series','balance']);
 if(surface&&limited&&!wide&&!adjust)return isolated();
 if(wide&&!limited&&!/\b(?:keep|retain|preserve|without changing|do not change|don't change) (?:the |this )?(?:current |overall |same )?(?:arrangement|layout|composition)\b/.test(s))return arrangement(false);
 if(/\b(?:breathing room|breath[e]?|cramped|too heavy|overwhelming|too busy|too crowded|too dense|off balance)\b/.test(a)&&!appearance&&!wide&&!adjust&&!approved)
   return ask('Specify whether to change a local boundary or reconsider the spacing between groups.',['editor','continue-series']);
 if(local.action==='editor'&&local.artistOperation&&!clipContrast(a))return local;
 if(appearance&&!movement.test(a)&&(!adjust||approved||clipContrast(a))&&!/\b(?:move|shift|repaint|redraw|erase|remove|resize|enlarge|add|rearrange|extend|measure|increase|change the hue|change the colou?r|saturate|replace|sample)\b|\d|%|[#]/.test(a)){
   if(!legacy&&/\b(?:keep|retain|preserve|leave|without changing|no change to) (?:the |its )?(?:contrast|value and colou?r|colou?r and (?:value|brightness))\b/.test(s))return local;
   if(!legacy&&/\b(?:whole|entire|everywhere|everything|globally)\b/.test(a))return local;
   const suggestion=legacy||localIntent('This area stands out too much. '+s);
   return tone(suggestion||{axis:'auto'});
 }
 if(adjust&&guide&&!surface&&!directTest.test(a)&&!local.clarify&&!local.artistOperation&&!(local.focus==='color'&&pigment.test(a)&&!movement.test(a)))
   return drawing('Review the spacing and curvature of the strokes in the drawing. Keep the rendering settings fixed for comparison.');
 if(!wide&&surface&&!adjust&&local.action!=='region'&&local.focus!=='mask')return isolated();
 if(guide&&adjust&&!wide&&!appearance&&!surface&&!directTest.test(a)&&!local.clarify&&local.action!=='editor'&&!pigment.test(a))
   return drawing('Test the spacing and direction of the existing paths in the drawing.');
 return fallback();
}

