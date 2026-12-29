// Parse a positive spatial instruction, not just the mention of a problem.
// A gap between two fields and a stroke crossing that gap can coexist.
const groups=/\b(?:groups?|clusters?|shapes?|forms?|masses|areas?|planes?|blocks?|fields?|patches?|islands?|sides|halves|sections?)\b/;
const mark=/\b(?:(pale|light|cream|ivory|white|dark|brown|black)\s+)?(?:thin |fine |broken |long |curved |painted )?(?:lines?|linework|strokes?|brushstrokes?|marks?|threads?)\b/;
const connect=/\b(?:bridge|bridg(?:es|ing)|link(?:s|ing)?|join(?:s|ing)?|connect(?:s|ing)?|span(?:s|ning)?|tie|ties|tying|run(?:s|ning)? (?:through|between)|cross(?:es|ing)?)\b/;
const avoid=/\b(?:don['’]t|doesn['’]t|can['’]t|cannot|shouldn['’]t|do not|not|never|no|without|avoid|stop|remove|erase|unwanted|sever|break|disconnect|instead of|rather than|except|unchanged|preserve the existing)\b/;
const center=/\b(?:cent(?:er|re)|middle|central (?:area|space|gap|interval|opening|void|region))\b/;
const empty=/\b(?:cent(?:er|re)|middle|central (?:area|space|region))\s+(?:is |looks? |feels? |seems? |appears? )(?:a (?:bit|little) |much |far |just |too |very |overly )*(?:empty|vacant|bare|sparse|unresolved|hollow)\b/;
const retainGap=/\b(?:leave|keep|preserv\w*|retain|maintain|allow|stay|remain|separate)\b[^.;]{0,60}\b(?:gap|space|interval|distinct|apart|separate|separated)\b/;
export function lineConnection(note=''){
 const s=String(note||'').toLowerCase().replace(/\s+/g,' ');
 if(!groups.test(s)||!mark.test(s)||!connect.test(s)||avoid.test(s))return null;
 const instruction=s.split(/[.!?;]/).find(q=>mark.test(q)&&connect.test(q)&&
  (groups.test(q)||/\b(?:them|these|the two|both|across the gap)\b/.test(q)));
 if(!instruction||/\b(?:too (?:strong|much|many)|already|used to|why|could have|the original|looks? like|as if)\b/.test(instruction))return null;
 // A descriptive observation about an existing stroke is not consent to
 // move it. Preserve position, count and non-central constraints.
 if(!/\b(?:let|please|use|draw|add|want|need|make|have|could|should|can you|try|extend|bring|reposition|move|adjust|wish|would like)\b/.test(instruction)&&
    !/^\s*(?:connect|join|link|bridge|tie|span|run)\b/.test(instruction))return null;
 if(/\b(?:still|remain|as is|without changing|keep(?:ing)? (?:the |my )?(?:existing |same )?(?:pale |light |dark |white |black )?(?:line|stroke|mark)s?\b|keep.*(?:fixed|in place))\b/.test(instruction))return null;
 const hint=instruction.match(mark)[1]||'';
 const tone=/^(?:pale|light|cream|ivory|white)$/.test(hint)?'light':/^(?:dark|black)$/.test(hint)?'dark':'';
 const uncertain=/\b(?:top|bottom|upper|lower|left|right|three|four|each|every|many|different|all|several|except|avoid|leave in place|do not move|across panels|vertical|horizontal|diagonal|parallel)\b/.test(s)||
  /\b(?:red|green|yellow|blue|brown|orange|teal|black|white|purple|pink|ivory|navy|violet|gray|grey)\s+(?:shapes?|fields?|forms?|groups?|areas?|patches?|planes?|blocks?)\b/.test(s)||
  !/\b(?:two|both|the groups|the clusters|the shapes)\b/.test(s);
 return {tone,gap:retainGap.test(s),center:empty.test(s)||center.test(instruction),empty:empty.test(s),uncertain};
}
export function connectionBrief(rule){
 if(!rule||rule.uncertain)return '';
 const stroke=rule.tone?'a '+rule.tone+' stroke':'a stroke';
 return 'Draw '+stroke+' from one group '+(rule.center?'through the center ':'')+'to the other.'+
  (rule.gap?' Keep the color fields apart.':'')+(rule.empty?' Do not widen the central void.':'');
}
export function conflictWithGoal(note,proposal){
 const rule=lineConnection(note);
 if(!rule?.empty)return '';
 const text=[proposal.title,proposal.change,proposal.prompt].join('. ').toLowerCase();
 if(!/\b(?:increase\w*|enlarg\w*|broaden\w*|expan\w*|widen\w*|wider|larger|more)\b[^.;]{0,22}\b(?:central (?:void|gap|opening|interval|space)|gap (?:in|at) the (?:center|centre|middle))\b/.test(text))return '';
 return 'You wanted a connection through the center. This proposal may widen the gap. Check where the lines cross before rendering.';
}

