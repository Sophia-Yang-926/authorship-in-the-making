// An observation may be an acceptance, a deferred decision, or a request to
// inspect an alternative. Do not turn it into approval of a geometry edit.
export function deferredIntent(value){
 const s=String(value||'').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
 if(/\b(?:leave|keep) (?:it|this|the (?:drawing|sketch|draft|image|painting)) (?:just |exactly )?(?:the way i (?:drew|painted|made) it|as i (?:drew|painted|made) it)\b[.!\s]*$/.test(s)&&
    !/\b(?:but|except|instead|compare|measure|check|analyse|analyze|test|inspect|adjust only|change only|just change)\b/.test(s)&&
    /^(?:please )?(?:leave|keep|i (?:do not|don't) want|don't|do not|no changes|i(?:'m| am) (?:happy|satisfied))\b/.test(s))return 'hold';
 if(/\b(?:leave|keep) (?:it|this|these|them|those) (?:exactly |just )?(?:that way|as (?:it is|they are|is)|how (?:it is|they are))\b[.!\s]*$/.test(s)&&
  !/\b(?:but|except|compare|measure|check|look at|try|instead|change|alter|move|rearrange|soften|lighten|darken|edit|bring out|lower|raise|open up|first|then)\b/.test(s))return 'hold';
 if(/\b(?:i(?:'m| am) not ready to (?:make|edit|change|commit|adjust|move|redraw|repaint)|no (?:changes?|adjustments?|edits?)(?: yet| please| for now| needed)?|i (?:do not|don't) want to make (?:any |a )?(?:changes?|edits?|adjustments?)[.!]?(?: [^.!?]{0,54}\b(?:intentional|on purpose|deliberate|intended|what i wanted))?|leave everything as is|i (?:like|prefer|love) it that way|i want to leave (?:it|this) alone|i(?:'m| am) not (?:asking|looking) for (?:a |any )?(?:change|revision|edit|adjustment)s?|i(?:'m| am) only (?:noting|describing|thinking)|don't (?:do|change) anything yet)\b[^.!?]*[.!?]*$/.test(s)
   &&!/\b(?:except|but change|but adjust|only change|instead|compare|inspect|measure|other than|changes? to|no (?:changes?|edits?) (?:in|on|to|outside|except|elsewhere|beyond|inside|apart))\b/.test(s))return 'hold';
 if(/\b(?:not (?:yet )?decided|haven't (?:yet )?decided|undecided|i(?:'m| am) still deciding|i(?:'m| am) wondering (?:whether|if)|haven't made up my mind|would .{1,52} (?:look|feel|seem) .{0,24}(?:if|when))\b/.test(s)&&
   !/\b(?:compare|measure|inspect|try|show me|test|preview|first|for now|go ahead)\b/.test(s))return 'unsure';
 return '';
}
export function rejectSpan(value){
 const s=String(value||'').toLowerCase().replace(/[’‘]/g,"'");
 return !!deferredIntent(s)||/\b(?:not|never|avoid|shouldn't|won't|mustn't|cannot|can't|rather than|instead of|stop|prevent|without|don't)\b[^.;!?]{0,65}\b(?:extend|reach|stretch|continue|carry|go|run|flow|pass|travel|draw|come|sweep)(?:ing|s)?\b/.test(s);
}
export function protectPairValue(value){
 const s=String(value||'').toLowerCase().replace(/[’‘]/g,"'");
 return /\b(?:do not|not to|don't|never|avoid|no need to|without|stop|shouldn't|mustn't)\b[^.;!?]{0,18}\b(?:lighten|brighten|darken|restore|raise|correct|alter|change (?:the |their )?(?:tone|light|value))/.test(s)&&
  !/\b(?:but|instead|except|only) (?:please )?(?:make|repaint|change|brighten|lighten|darken|mute|move|extend|redraw|bend)\b/.test(s);
}

