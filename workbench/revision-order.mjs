// Never interpret an object name as a second operation. Queue a later note
// only when the artist orders the steps or requests two distinct changes.
// Preserve the original text for review. A new draft requires a fresh choice.
const clean=s=>s.trim().replace(/^[,; ]+|[,; ]+$/g,'');
const metal=/\b(?:new (?:role|arrangement|composition)|different (?:arrangements?|compositions?|versions?)|(?:other|several|alternative) (?:arrangements?|compositions?)|regroup|rearrange|recompose|redistribute|spread .{0,20}weight|open (?:up )?(?:the )?(?:space|middle|cent(?:er|re))|more (?:space|room) between (?:the )?(?:groups|clusters|masses|forms))\b/i;
const adjustPaths=/\b(?:move|turn|bend|space|squeeze|tilt|shift|pull|push|rotate|straighten|thicken|shorten|stretch|lengthen|distance|spread|separate|spacing|gaps?|curve|trim|widen|extend|reposition|place)\b/i;
const mark=/\b(?:lines?|strokes?|curves?|paths?|contours?|arcs?|marks?|bands?|outlines?|ribbons?|forms?|shapes?|pairs?|stems?|dashes)\b/i;
const texture=/\b(?:repaint|redraw|rework|change the texture|replace the brushwork|paint over)\b/i;
const local=/\b(?:corner|top|upper|bottom|lower|spot|streak|patch|detail|area|section|part|mark|this|here|there|green|red|yellow|blue|violet|orange|pink|white|purple|black|gray|grey|ochre|teal)\b/i;
const tone=/\b(?:recede|mute|quieter|less (?:bright|obvious|prominent|saturated)|too (?:bright|loud|strong|dark|intense|vivid|prominent)|competes? with|stands? out too much|tone .{0,25}down|tone down|brighten|dim|lighten|darken|quiet|distract\w*|overpower\w*)\b/i;
const action=t=>t.split(/[!?;,.]|\b(?:but|and keep|without)\b/i).filter(z=>! /^(?:please )?(?:keep|preserve|retain|leave|do not|don't|don't change|never|no |i like|i love|not to|i am not asking|i'm not asking)\b/i.test(z.trim())).join(' ');
function kind(t){
 const a=action(t);
 if(metal.test(a))return 'layout';
 if(texture.test(a)&&local.test(a))return 'repaint';
 if(adjustPaths.test(a)&&mark.test(a)&&!/\b(?:i like|as is|already|where they (?:belong|are)|right place|goes with|stay|without changing)\b/i.test(a))return 'path';
 if(tone.test(a)&&local.test(a))return 'tone';
 return '';
}
export function separateTasks(input){
 const text=String(input||'').trim();
 if(text.length<12||!/^[\s\S]*[a-z]/i.test(text))return;
 const explicit=/(?:[,.!;?]\s*|\s+)(?:(?:and )?then\b[, ]*|after (?:that|this)[, ]+|once (?:i|we) (?:see|review|approve) (?:that|this|it)[, ]+|after (?:i|we) (?:see|review|approve) (?:that|this|it)[, ]+)/i.exec(text);
 if(explicit){
   const first=clean(text.slice(0,explicit.index)),after=clean(text.slice(explicit.index+explicit[0].length));
   if(!first||!after||/^(?:only )?if\b|^(?:by |since )?then\b/i.test(first)||/\b(?:until|every now and|back|since|before) *$/i.test(first))return;
   return {first,after,explicit:true};
 }
 if(/\b(?:either|whether|or|instead|might|could be|not sure|not certain|no edits|unsure|haven't decided|not yet|don't know|can't decide|cannot tell)\b/i.test(text))return;
 // Unordered: isolate independent clauses only if a local edit depends on
 // the layout. A negation, comparison, or preservation clause stays intact.
 for(const stop of text.matchAll(/[.!?;]\s+(?:also[, ]+)?|,\s*(?:and|also)\s+|\s+(?:and also|and separately)\s+/gi)){
   const first=clean(text.slice(0,stop.index)),after=clean(text.slice(stop.index+stop[0].length));
   if(!first||!after||/^(?:keep|preserve|retain|leave|do not|don't|but|without|instead|protect|i like|i love|never)\b/i.test(after))continue;
   const a=kind(first),b=kind(after);
   if(!a||!b||a===b)continue;
   const structural=x=>['layout','path'].includes(x),detail=x=>['tone','repaint'].includes(x);
   if(structural(a)&&detail(b))return {first,after,explicit:false};
   if(structural(b)&&detail(a)&&!/\b(?:first|before|later|last|next|second|start with)\b/i.test(text))return {first:after,after:first,explicit:false};
 }
}

