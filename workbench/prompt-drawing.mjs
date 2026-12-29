// Compare an explicitly approved rendering prompt to this version's guide.
// No draft title, older notes, model suggestion or previous selection can
// authorize it. Preserve narrower requests for ordinary editing instead.
import {inspectPairCount,pairedNote} from './guide-relations.mjs?v=research8-wb23';
import {contactRule} from './guide-contact.mjs?v=research8-wb23';
// Narrow opt-in for recovering details from a prompt. An extra local
// constraint, an alternative or an unknown clause stays a manual review.
export function promptInstruction(note){
 const s=String(note||'').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
 const prompt='(?:(?:my|our|the|this) )?(?:(?:current|existing|saved|rendering) )?prompt';
 const drawing='(?:(?:the|this|my|our) )?(?:current )?(?:guide|drawing|control drawing|sketch|line drawing|linework)';
 const edit='(?:match|align|adapt|adjust|fix|revise|correct|update|rework|bring|change)';
 const action="^(?:(?:can|could|would) you |let's )?(?:please )?";
 const explicit=[
  new RegExp(action+edit+' '+drawing+' (?:to match|to fit|to follow|to reflect|with|to|against|according to|based on|in line with) '+prompt+'$'),
  new RegExp(action+'(?:use|follow) '+prompt+' (?:to |and )'+edit+' '+drawing+'$')
 ];
 const intended=new RegExp('^(?:'+prompt+' (?:works|is (?:right|good|correct|fine))|i (?:like|prefer|approve|am happy with) '+prompt+')$');
 const differs=new RegExp('^'+drawing+" (?:still )?(?:(?:doesn't|does not|fails to) (?:yet )?(?:match|follow|reflect)|isn't following|is not following) "+prompt+'$');
 const adjust=new RegExp(action+edit+' '+drawing+' (?:to match|to follow|to fit|to reflect) it$');
 const fix=new RegExp(action+edit+' (?:it|that|this|'+drawing+')$');
 let accepted=false,wrong=false,match=false,trim;
 for(const line of s.split(/[.!?;]+/).map(c=>c.trim()).filter(Boolean)){
   if(explicit.some(re=>re.test(line))||accepted&&adjust.test(line)||wrong&&fix.test(line))match=true;
   else if(intended.test(line))accepted=true;
   else if(differs.test(line))wrong=true;
   else if(!trim&&/^(?:please )?(?:leave|keep|show|retain) .{1,58} only (?:where|inside|within|over)\b/.test(line)&&contactRule(line,true))trim=contactRule(line,true);
   else return;
 }
 if(match)return {trim};
}
export function requestedDrawing(plan,note,canvas,inspect=false){
 if(!plan?.prompt||!plan.paths?.length||!canvas?.every(n=>Number.isInteger(n)&&n>=80))return;
 const request=promptInstruction(note);
 if(!request)return;
 const {trim}=request;
 const manual=reason=>inspect?{manual:true,reason}:undefined;
 const counts=plan.ground&&inspectPairCount(plan,plan.prompt,canvas),req=counts&&pairedNote(plan.prompt);
 if(!counts||!req||!req.wavy||!req.long||req.count!==req.regions.length||!req.count||req.vetoExtras)
    return manual('The prompt does not identify a single set of paths to adjust. Inspect the drawing and select the marks that should change.');
 const orientation=counts.axis==='y'?'vertical':'horizontal';
 if(counts.count===counts.expected)
   return inspect?{manual:true,countMatched:true,reason:'The control drawing contains '+counts.count+' possible '+orientation+(counts.count===1?' pair.':' pairs.')+' Check whether the positions match your intent.'}:undefined;
 const measured=counts.count===0?'The drawing check found none.':counts.count===1?'The drawing check found one possible match.':'The drawing check found '+counts.count+' possible matches.';
 return {expected:counts.expected,found:counts.count,trim,
  reason:'The prompt calls for '+counts.expected+' long '+orientation+(counts.expected===1?' pair.':' pairs.')+' '+measured+' Inspect the proposed drawing before changing the rendering settings.'};
}


