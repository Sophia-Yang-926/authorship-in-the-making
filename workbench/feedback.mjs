// Local routing for the artist's own revision notes. No image recognition,
// cloud request, automatic edit, or implicit use of a private rationale.
import {separateTasks} from './revision-order.mjs';
import {resolveIntention} from './creative-intent.mjs?v=research14';
import {panel,draftName} from './process.mjs?v=wb23';
import {contactRule} from './guide-contact.mjs?v=research8-wb23';
import {twoFields} from './guide-intersections.mjs?v=research5';
import {differentTargets} from './regional-plan.mjs?v=research13-wb23';
import {namedScope} from './guide-scope.mjs?v=research8-wb23';
import {comparisonAvailable} from './controlled-render.mjs?v=research5-wb23';

const keep=/\b(keep|keeping|retain|retaining|preserve|preserving|protect|leave|avoid|maintain|unchanged|untouched|intact|do not|don't|don’t|stay the same|should remain|without (?:moving|changing|altering|touching))\b|保留|保護|不希望|不想|别帮我直接改|先别着急动图|别急着生成|别把|不要动|(?<!能)不能|别改|别调|别换|别重新|别重画|别重绘|不需要|不必|避免|不调整|别碰|不用动|不用改|不要再|无需|留住|保护|維持|维持|保持|不要|别动|別動|不变|不變|不动|不動|不改|不碰|没(?:有)?说要|无需更换|不再用|照旧|照舊|原样|原樣/i;
const optionsForScope = {
 'balance':'Test local contrast','editor':'Adjust existing shapes','continue-series':'Compare arrangements','region':'Repaint a detail','agreement':'Check line alignment','measure':'Compare areas'
};
const steps = {
 'region':'Edit a region', 'revise':'Prepare a revision', 'editor':'Edit shapes and layers',
 'reference':'Choose a rendering reference','continue-series':'Develop new proposals',
 'suggest-accent':'Request a color suggestion', 'compare-setting':'Vary one setting',
 'measure':'Compare colors','target-score':'Measure assigned colors','agreement':'Measure edge alignment'
};

const unwantedFrame=/(?:remove|(?:do not|don['’]t) want|omit|leave out) (?:the |this |a )?(?:picture )?(?:frame|border)\b|(?:移除|删掉|删除|去除|去掉|不想要|不需要|不要)(?:这个|这圈|这层|这条|多余的|外面的|生成的|自动添加的)?(?:外框|画框|边框)/i;
const checks={
 region:'Compare the revised area with its source. Verify that the pixels outside the selection have not changed.',
 editor:'Compare the guide and draft at crossings, endpoints and gaps. Check that the surrounding forms still have the intended spacing.',
 reference:'Compare the two drafts against the same drawing. Identify which color or shape relationships changed with the reference.',
 revise:'Compare the result with the current draft and inspect the relationships you specified for retention.',
 'continue-series':'Record your reading of the new draft before reviewing its proposed direction. Identify which elements retained or changed function.',
 'suggest-accent':'Check whether the proposed accent redirects attention without covering a boundary or closing a gap.',
 'compare-setting':'Compare the two drafts with the same guide, prompt, seed and reference. Verify which setting changed in the record.',
 measure:'Sample corresponding regions at the same scale. Treat the contrast share as an image measurement, not a measure of attention.',
 agreement:'Inspect the crossings and gaps alongside the edge score. A higher score alone does not establish a better composition.',
 'target-score':'Check the color match in each selected region independently.'
};
function clauses(text){
 // Keep the artist's exact wording in text. These two fields are suggestions
 // only, and their text is never substituted into the original instruction.
 const protect=[],change=[];
 // A copied constraint is visible in the note and remains one unit, including commas.
 const split=text.split('\n').filter(line=>{
   if(!/^Preserve: /i.test(line))return true;
   protect.push(line);return false
 }).join('\n')
   .replace(/\bbut\s+(?=(?:the |my |these |those |its )?[^.!?;]{1,45}\b(?:must not|should not|should remain|must stay|needs? to stay|is to stay|must remain)\b)/gi,'\n')
   .replace(/\b(?:but|instead)\s+(?=add|only|just|vary|switch|restore|make|try|change|redraw|adjust|remove|compare|check|measure|warm|cool)/gi,'\n')
   .replace(/(?:(?:我)?只(?:想|希望|需要|要)|(?=只把|只在|仅改|仅在|我希望|我想把|而是|不过))/g,'\n')
   .replace(/\b(and|but|then|while)\s+(?=(?:only\s+)?(?:shorten|lengthen|raise|lower|narrow|widen|enlarge|increase|decrease|reduce|keep|keeping|leave|retain|retaining|preserve|preserving|protect|change|revise|edit|rewrite|reword|modify|move|rearrange|repaint|redraw|restore|recolou?r|adjust|alter|add|compare|check|measure|warm|cool|vary|switch|replace|remove|make|shift|turn|transform|bring|recover|rework|try|prepare|create|provide|generate|suggest|reintroduce|do not|don't|don’t)\b)/gi,'\n')
   .replace(/\s+(?=(?:keeping|preserving|retaining)\b|without (?:moving|changing|altering|touching|covering|filling|obscuring|closing|blocking|redrawing|losing|sacrificing|repainting|disturbing|erasing|removing)\b|(?:and )?only (?:change|edit|revise|rewrite|reword|modify|redraw|repaint|adjust|alter|modify)\b)/gi,'\n')
   .replace(/(?:但是|同时|然后|而且|只需要|(?=但[只保改调把让换])|(?=只(?:改|调|重|动|变|画|修|换)))/g,'\n')
   .replace(/(提示词|渲染描述|渲染指令|prompt)\s*(?=保留|不动|保持|不改|别动|别改)/gi,'$1\n')
   .split(/,(?!\s*(?:and\s+)?(?:layout|scale|size|spacing|positions?|proportions?|outlines?|contours?)\b)|[，。！？!?；;\n]|\.(?=\s|$)/i).map(v=>v.trim()).filter(Boolean);
 for(const part of split){
   // “The accents don't stand out” describes the current image. “Don't
   // brighten those accents” is a constraint on the next edit.
   // "Keep going" describes a stroke; "keep the stroke" protects one.
   // A request to leave more space changes the layout. It is not a lock.
   const descriptive=/\b(?:keep(?:s|ing)? (?:on )?(?:going|wandering|spreading|drifting|breaking|bleeding|stopping|crossing|pulling|repeating|covering|spilling|slipping|taking|cutting|running|growing|jumping)|leave(?:s)? (?:more|a little|extra|some|too little|enough|less|a larger|a wider|a bigger) (?:empty |negative |open |breathing )?(?:room|gaps?|space|air|water)|can(?:not|['’]t) (?:decide|tell|see|understand|work out)|(?:i|we) (?:do not|don't) know (?:if|whether))\b/i.test(part);
   const weakColor=/\b(?:accents?|colou?rs?|yellow|orange|red|green|blue|teal|turquoise|pink|white|purple|flecks?|marks?)\b.*\b(?:do(?:es)? not|do(?:es)?n['’]t)\s+(?:really |quite )?(?:stand out|pop|read clearly|show up)\b/i.test(part);
   const retainWhileChanging=/\b(?:make|propose|suggest|show|explore|prepare|create|generate|try)\b.{1,45}\b(?:alternatives|arrangements?|layouts?|compositions?|proposals?)\b/i.test(part);
   if(retainWhileChanging&&/\b(?:that|which) (?:keep|preserve|retain)\b/i.test(part)){
     const [request,condition]=part.split(/\b(?:that|which) (?=keep|preserve|retain)/i);
     change.push(request.trim());protect.push(condition.trim());
   }
   else if(descriptive||unwantedFrame.test(part)||weakColor||/\bwith and without\b/i.test(part))change.push(part);
   else if(/^(?:not (?:a |another )?(?:change|adjustment|comparison)|(?:use |the )?(?:identical|same) (?:starting noise|initial noise|seed))\b|^(?:别着急|先别急着|先不急着)(?:去)?(?:改|调|换|做|画)/i.test(part))protect.push(part);
   else if((keep.test(part)||/\b(?:never|without|(?:with )?no (?:colou?r|hue|tonal|size|shape|position|layout|scale|spacing|contrast|palette|texture|line) changes?|no changes? to|no new (?:composition|guide|drawing)|must not|should not|can['’]t|don['’]t want)\b/i.test(part))&&!/\b(?:keep|keeps|keeping)\s+(?:losing|disappearing|adding|getting|changing|appearing)\b/i.test(part))protect.push(part);
   else change.push(part);
 }
 return {protect:protect.join(' · '),change:change.join(' · ')};
}

function actions({d,mode,access}){
 const set=new Set(Object.keys(steps));
 if(!d?.targets?.length)set.delete('target-score');
 if(!d?.params||!comparisonAvailable(d,mode,access))set.delete('compare-setting');
 if(!(['gemini','hybrid'].includes(mode)||mode==='studio'&&access.revisionPlans&&access.remaining?.plans!==0))set.delete('suggest-accent');
 if(mode==='studio'&&(!access.revisionPlans||access.remaining?.plans===0))set.delete('continue-series');
 return set;
}

function explain(action,focus,{d,mode,access}){
 const gpu=['guided','studio'].includes(mode);
 const targets=d.targets?.length||0;
 switch(action){
 case 'region':
   if(focus==='color')return 'Select a region to adjust its lightness and color or apply a color accent. Preview the result before saving a new draft.';
   if(focus==='target')return 'Mark each area separately in Color accents and assign its swatch. You can then measure the match against those targets.';
   return 'Outline only the area to redraw. Check the selection boundary before rendering so that the rest of the image stays unchanged.';
 case 'revise':
   if(focus==='target'&&gpu&&access.maskedRevision&&targets)return 'Check the assigned regions in Regional color test. Compare text alone with text and swatches under the same rendering conditions.';
   if(d.mask)return 'Check the base image and selection before rendering. '+(gpu&&access.maskedRevision?'Only the selected area will be regenerated.':'The browser will combine the new rendering with the untouched exterior.');
   return 'Review the prompt, rendering reference and guide before preparing a new draft.';
 case 'reference':return 'Use an earlier study as the rendering reference to change the visual source. Keep the drawing and seed fixed for comparison.';
 case 'editor': return 'Adjust the position, weight or order of the drawn paths. Compare the revised guide with the rendering to check line continuity.';
 case 'continue-series':return (mode==='studio'||mode==='hybrid'||mode==='gemini')?
   'Review the instructions for four proposals. Vertical proposals retain the roles of the forms. Horizontal proposals assign them new roles.':
   'Compare four guides developed from this draft. Browser guides use image structure and do not interpret written instructions.';
 case 'compare-setting':return focus==='seed'?'Change only the starting noise. Keep the guide, prompt, reference and strengths fixed.':'Reuse the reference, drawing, prompt and seed. Vary only '+({lora:'LoRA strength',reference:'reference influence',structure:'line guidance',variation:'variation'}[focus]||'one rendering setting')+' to isolate its effect.';
 case 'target-score':return 'Measure the share of pixels in the marked regions that match their assigned colors within a ΔE76 tolerance of 12.';
 case 'measure': return 'Sample corresponding areas in both images to distinguish changes in lightness from changes in color.';
 case 'agreement':return 'Measure how closely rendered edges align with the drawing. Inspect the image separately to assess the role of those lines.';
 case 'suggest-accent': return 'Review a proposed accent and its location before adjusting the selection. This requires a separate Gemini request.';
 default:return 'Specify the area or relationship to change, or choose the appropriate tool.';
 }
}

// Resolve independent clauses separately. Never combine two unrelated
// instructions into one image edit or send the second step to the first tool.
export function interpretFeedback(text,context={}){
 const input=String(text||'').trim();
 const result=route(input,context);
 const boundary=/\b(?:and\s+)?then\b|(?:然后|之后再|接着|随后|(?<![不没])再(?=考虑|决定|调整|改|把|缩小|放大|重画|重绘|局部|只|仅|压暗|提亮|比较|检查|用|测量|补|拉|加))/i.exec(input);
 const ordered=!!boundary;
 const sequence=ordered?[input.slice(0,boundary.index),input.slice(boundary.index+boundary[0].length)]:[input];
 const parts=ordered?sequence:result.change.split(' · ');
 if(!ordered&&result.action==='region'&&result.focus==='color'&&differentTargets(result.change)){
   return {...result,action:'',focus:'',check:'',clarify:true,reason:'These changes refer to different areas. Select one area at a time, or use “then” to specify the order.'};
 }
 if(parts.length>1){
   const request=/\b(?:add|change|remove|adjust|measure|compare|vary|choose|switch|restore|move|edit|replace|redraw|repaint|fix|suggest|bring|apply|make|request|rethink|recompose|rearrange|generate|reduce|increase|raise|lower|darken|lighten|use|correct|specify|warm(?= (?:the|up|this|those|that)\b)|cool(?= (?:the|down|this|those|that)\b))\b|更换|换|改|调整|测量|比较|检查|重画|重绘|拉开|加|选择|尝试|还原|恢复|调[低高暗亮]|缩[小短]|放大|移动|挪|重组|重新|补回|推荐|提案|降低|提升|提高/i;
   // A palette or mark description following a style-only request belongs
   // to that render. Do not reinterpret it as a second request to draw lines.
   const styleDetail=part=>result.styleOnly&&
     /^(?:恢复|还原|找回|补回|restore|recover|bring back|reinstate)/i.test(part)&&
     /(?:颜色|配色|色调|笔触|质感|肌理|色|暖|冷|灰|绿|红|蓝|黄|colou?rs?|tones?|palette|texture|warm|cool|gr[ae]ys?|blues?|greens?|reds?|yellows?|(?:brush)?strokes?|brushwork|marks?)/i.test(part)&&
     !/(?:线稿|引导图|位置|轮廓|构图|\b(?:guide|drawing|layout|contours?|outlines?|positions?)\b)/i.test(part);
   const choices=parts.filter(part=>ordered||request.test(part)&&!styleDetail(part)).map(part=>route(part.replace(/^[，。,.、\s]+|[，。,.、\s]+$/g,''),context)).filter(v=>v.action);
   const operations=new Set(choices.map(c=>c.action+(c.action==='compare-setting'?c.focus:'')));
   if(ordered&&choices[0]?.text&&sequence[1].trim()&&sequence[0].includes(choices[0].text)){
     const first=choices[0];
     return {...first,text:input,instruction:first.text,after:sequence[1].trim(),ordered:true};
   }
   if(ordered&&sequence[0].trim()&&sequence[1].trim()&&!choices.some(c=>sequence[0].includes(c.text))){
     const first=route(sequence[0].replace(/[,，。\s]+$/,'').trim(),context);
     if(first.change&&!first.action)return {...first,text:input,after:sequence[1].trim(),ordered:true,clarify:true};
   }
   // Several color coordinates can belong to the same adjustment. A clause
   // such as "raise lightness" inherits the selection in the first clause.
   if(!ordered&&result.action==='region'&&result.focus==='color'&&parts.every(t=>tonalRequest(t)&&!geometryRequested(t))&&
     choices.every(v=>['region','revise'].includes(v.action))&&!parts.some(t=>/全(?:图|局)|整体|整幅|(?:the entire|whole) (?:image|painting)|prompt|提示词|重新渲染/i.test(t)))return result;
   if(operations.size>1){
     return {...result,action:'',focus:'',check:'',clarify:true,reason:'These changes require different tools. Specify the first operation or enter a single revision.'};
   }
 }
 return result
}
// A named stroke can be the location of a paint correction. In that case
// neither its path nor the density of the surrounding strokes should change.
// An adjective describing the current stroke ("move the lighter line") does
// not request a paint correction.
// Treat a requested *attribute* separately from the object it belongs to.
// "Closer to blue" is a hue change, "closer to the blue line" a change of
// spacing. Neither request authorizes an inferred selection or a render.
function geometryRequested(text){
 const geometry=/\b(?:resize|enlarge|scale|lengthen|shorten|widen|narrow|thicken|rotate|reposition(?:ed)?|redraw|mov(?:e[ds]?|ing)|shifted|relocate(?:d)?|turned|straighten|reshape|rearrange|spacing|position|width|shape|length|thickness|distance|wider|longer|thinner|thicker|shorter|closer|farther)\b|形状|缩放|加宽|放大|调整位置|缩小|移[到至动]|拉长|变细|变粗|加粗|平移|粗细|线宽|长度|间距|重新排列|重画|重新绘制/i;
 return geometry.test(text.replace(/\bnot (?:its|their|the) [^·]*/gi,''));
}
export function tonalRequest(t){
 return /\b(?:lightness|brightness|chroma|saturation|desaturate|saturate|hue|bright(?:er|en)|light(?:er|en)|dark(?:er|en)|paler|muted|mute|more saturated|less saturated|dimmer)\b|明度|亮度|色相|饱和|彩度|纯度|提亮|压暗|调亮|调暗|发暗|亮一些|亮一点|暗一些|暗一点|淡一点|变淡|变浅|变深|更亮|更暗|更淡/i.test(t);
}
function paintAttribute(t) {
 const hue=/\b(?:closer to|towards?|back to|more like) (?:a |an )?(?:(?:warm|cool|deep|pale|muted|neutral|bright|lighter|darker) )?(?:red|orange|yellow|green|blue|violet|grey|gray|purple|pink|indigo|white|ivory|ochre|teal|black|brown|umber|cream|turquoise|magenta|cyan|navy|crimson|#[\da-f]{6})\b(?=\s*(?:[.·,;!?]|$))/i;
 const value=/\b(?:(?:warm|cool)(?: it)? (?:up|down)|(?:warm|cool|lighten|darken|brighten|mute|desaturate) (?:just |only )?(?:the|that|those|this|these|my) |(?:should|needs? to|has to|could|must) be (?:a |an |slightly |much |a little )*(?:lighter|darker|brighter|warmer|cooler|paler|whiter|less saturated|more saturated))\b/i;
 const tone=/(?:调(?:得|成)?|改得|变得|弄得|偏向|需要更|希望更|再|更)(?:偏|更|稍微|有点|一点)?[冷暖深浅白暗亮淡浓灰]|(?:明度|亮度|纯度|彩度|饱和度|对比度)(?:再|略微|稍微)?(?:收|降|提高|降低|减|增加|减弱|压|提|调|往下|往上)|(?:提亮|压暗|加深|调亮|调暗|减淡|降饱和|降明度)|(?:调成|改成|换成|改为|涂成|变为)(?:深|浅|淡|暖|冷|偏|象牙|乳|米|墨|靛|草|天|橄榄|赭|土|柠檬|藏)?[橙黄白青蓝红黑绿紫褐棕灰粉]/;
 const adjustAttribute=/\b(?:increase|decrease|raise|lower|reduce|restore|change|adjust) (?:the |its |their )?(?:hue|brightness|lightness|saturation|value|chroma|tone|colou?r temperature)\b/i;
 const changeToHue=hue.test(t);
 const adjust=/\b(?:make|turn|want)\b[^·]{1,86}\b(?:warmer|cooler|darker|lighter|brighter|paler|whiter|more saturated|less saturated|more muted)\b/i;
 if(!changeToHue&&!value.test(t)&&!adjust.test(t)&&!tone.test(t)&&!adjustAttribute.test(t))return false;
 if(geometryRequested(t.replace(hue,''))||/\bsize\b|位置|拉开/i.test(t))return false;
 const named=/\b(?:on the (?:left|right)|(?:upper|lower|top|bottom|left|right|foreground|background|corner)|this (?:area|part)|lines?|strokes?|curves?|marks?|patch(?:es)?|shapes?|forms?|panels?|branches|leaves|edges?|[a-z]+ (?:on|in|near|along|beneath|at) (?:the|my|that))\b|[左右上下](?:边|侧|方|角|上|下|面|部)|笔触|色[面块带]|线条|条线|[这那一]笔|[这那一]块|叶|花瓣|选区|前景|背景|局部|[红黄蓝绿白黑紫橙灰褐棕粉]线|[\u3400-\u9fff]{1,12}(?:里|里面|内部|上的?|中的?)(?:的)?(?:[红橙黄绿蓝青紫白黑灰褐棕粉]色|那[一几]?[笔块片条])|(?:第[一二三四五六七八九十\d]{1,3}|[那这])(?:个|块|片|笔|条|处)/i;
 // A concrete noun following an adjustment verb can name an unfamiliar
 // motif. Exclude global changes, measurements and requests for advice.
 const namedByVerb=/\b(?:warm up|cool down|darken|lighten|brighten|desaturate|mute) (?:only |just )?(?:the |this |that |those |these )?(?!palette\b|tones?\b|painting\b|image\b|canvas\b|scene\b|draft\b|colou?rs?\b)\w+/i;
 return named.test(t)||namedByVerb.test(t)||changeToHue&&/\b(?:this|that|it|the)\b/i.test(t);
}
function localPaintRequest(text) {
 const subject=/\b(?:strokes?|curves?|lines?|arcs?|leaves|leaf|petals?|marks?|edges?|trunks?|branches|flowers?|contours?|ribbons?|outline|marked|selected|area|region|corner|(?:upper|lower|left|right|top|bottom) one|one on the (?:left|right))\b|\b(?:upper|lower|bottom|top)[ -](?:left|right)\b|笔触|弧线|线条|曲线|轮廓|[白黄红绿蓝紫褐黑]线|这条线|边缘|色块|树干|树枝|花瓣|花朵|叶片|叶子|花瓶|局部|选区|[左右][上下]/i;
 if(!subject.test(text))return false;
 if(geometryRequested(text))return false;
 const tone=/\b(?:recolou?r|brighten|darken|lighten|desaturate|saturate)\b|\b(?:make|needs?|want|turn)\b[^·]{0,86}\b(?:darker|lighter|brighter|paler|warmer|cooler|whiter|more saturated|less saturated|more muted)\b|\b(?:adjust|restore|change|shift|reduce|increase|alter|lower|raise|recover)\b[^·]{0,40}\b(?:brightness|lightness|hue|saturation|value|chroma|colou?r|tone)\b/i;
 const tint=/\b(?:restore|recover|add|apply|use)\b[^·]{0,26}\b(?:ochre|white|blue|brown|green|ivory|yellow|orange|black|red|purple|teal|indigo)\b(?:\s+(?:of|to|in|on|along|at|within|over)\b|\s*(?:·|$))|\b(?:tint|paint|make|turn|change)\b[^·]{1,58}\b(?:to |it |them )?(?:ochre|white|blue|brown|green|ivory|yellow|orange|black|red|purple|teal|indigo)\s*(?:·|$)/i;
 const value=/(?:只|把|让|使|再|调|变|希望|想|请)[^·]{0,36}(?:调[低高冷暖暗亮]|提亮|压暗|增亮|加深|[变更偏][白暗亮暖冷]|亮一点|暗一点)|(?:调(?:整)?|还原|恢复|提高|提升|降低|增加|减小|改变)[^·]{0,28}(?:颜色|色彩|明度|亮度|饱和度|色相|色温|彩度|纯度)|(?:饱和度|明度|亮度|纯度|彩度)(?:再|稍微)?[高低上下][一点些调]|(?:改成|换成|改为|涂成|变为|染成)(?:深|浅|淡|暖|冷|偏)?[橙黄白青蓝红黑绿紫褐棕灰粉]色/;
 return tone.test(text)||tint.test(text)||value.test(text);
}
function route(text,{d={},mode='browser',access={}}={}){
 const input=String(text||'').trim();
 const {protect,change}=clauses(input);
 const available=actions({d,mode,access});
 const propose=(action,focus='',reason='')=>{
   if(action&&!available.has(action))return propose('','','That operation is unavailable with the current study method. Select another tool.');
   return {text:input,protect,change,action,focus,reason:reason||explain(action,focus,{d,mode,access}),check:checks[action]||''};
 };
 const clarity=reason=>({...propose('','',reason),clarify:true});
 if(/^(?:我)?(?:没有|没)(?:让|叫|要求)你|^I (?:did not|didn['’]t|never) ask (?:you )?to/i.test(change)&&
    !/(?:\b(?:instead|but please)\b|而是|应该|改成|请|重新)/i.test(change))
   return clarity('That change is excluded. Specify an operation only if you want to revise the draft.');
 if(/(?:还没|没有|尚未|没法)(?:决定|确定|想好|选好)|\b(?:haven't|haven’t|have not) (?:decided|chosen|settled on)\b/i.test(change)&&
    !/(?:只|先|请|帮我)(?:量|测|查|确认|比较|看|对比)|\b(?:check|measure|compare|assess|inspect)\b/i.test(change))
   return clarity('Specify which operation to test first. Nothing will change until you choose a tool.');
 const isolated=contactRule(input);
 if(isolated){
   const edit=propose('editor','','Check which thin dark lines miss the filled shapes in the drawing. Review the selection before removing any lines.');
   return {...edit,change:input,protect:'Keep intersecting strokes and all other paths unchanged.',artistOperation:true};
 }
 if(!change)return clarity(protect?'Describe what should change as well as what to preserve.':'Enter a revision instruction.');
 const test=pattern=>pattern.test(change);
 if(test(/^(?:do (?:it|that)|same|like before|do the same|continue|again|再来一次|照之前的|和上次一样|按刚才的|还是一样|再调一下|继续)(?: please)?$/i))
   return clarity('Identify the relationship to preserve or change. An earlier note can be added explicitly.');
 if(test(/^(?:too busy|too messy|too cluttered|(?:这次的)?画面太乱了?|太乱了?|太杂了?|有点乱|太密了?)$/i))
   return clarity('Specify whether the issue concerns spacing, competing accents or surface texture.');
 // Uncertainty alone gives no authority to edit or assess a specific feature.
 const uncertain=test(/\b(?:not sure|unsure|uncertain|can(?:not|['’]t) (?:tell|decide)|don['’]t know (?:if|whether|what))\b|不(?:太|是很)?确定|拿不准|不(?:太)?清楚|说不准|好不好|行不行|合不合适/i);
 const explicitRequest=test(/\b(?:compare|inspect|check|measure|quantify|please|suggest|recommend|try|adjust|change|move|switch|restore|rearrange|show|generate|revise|rewrite)\b|比较|检查|核对|测量|量化|建议|推荐|试试|调整|调[高低暗亮]|挪|移动|换|恢复|重[排画绘]|改[成变写]|生成|重新|请/i);
 if(uncertain&&!explicitRequest)return clarity('Identify the area or relationship to check before choosing a revision.');
 if(test(/^(?:(?:再|给我|请|总之|就是|还是|我觉得|看起来|有点|这张|这个|不太|不够|不对|对|不像|我画的|我|不太对|不对劲|改一改|调一调|试试|改改|再试|一下|试一下|好|不好|吧|了|很|[ ·])+|(?:something |this |it )?(?:doesn['’]t feel right|feels off|looks wrong|needs work|try again|is off|not quite right))$/i))
   return clarity('Specify the relationship to change, such as spacing, lightness or the function of a shape.');
 if(test(/\b(?:hold off on (?:any )?changes|not ready to (?:change|revise|edit)|cannot yet tell|not sure what to (?:change|revise))\b|说不清|不知道怎么改|还没想好/i)&&!test(/\b(?:inspect|check|measure|compare)\b|测量|检查|比较|核对/i))
   return clarity('Specify the area or relationship you want to assess before choosing a revision.');
 const fixed=/\b(?:exactly (?:as|where)|same position|unchanged|do not move|in place|fixed|must stay|need to stay)\b|位置不[能要]?变|不要动|不能动|别动|固定/i;
 const shift=/\b(?:move|reposition|shift|relocate|raise|lower|lift)\b|移动|挪|平移|[往向][上下左右]移/i;
 // A repeated named target is stronger evidence of a conflict than
 // different properties of two objects with a common noun.
 const scope=namedScope(input);
 if(scope.ids.some(id=>scope.blocked.includes(id)))
   return clarity('The same path is marked for both protection and revision. Specify which change, if any, is permitted.');
 const protectedTarget=protect.match(/\b(?:keep|leave|preserve|hold)\s+(?:the\s+)?([a-z][a-z -]{1,56}?)\s+(?:fixed|in place|unchanged|where it is)\b/i)?.[1]?.toLowerCase()||
  protect.match(/(?:保留|保持|锁定|固定住?)(.{2,12}?)(?:的位置|不动|不变|固定)(?:$| ·)/)?.[1];
 if(protectedTarget&&shift.test(change)&&change.toLowerCase().includes(protectedTarget))
  return clarity('Specify whether the named element should move or stay in place.');
 const subject=/\b(?:same|these|those)\b|同一|这几|同样|原来那/i;
 const distinctSupport=/\b(?:behind|under(?:neath)?|below|beside|around) (?:it|them|these|those)\b|(?:它们?|线条|笔触)(?:后面|下方|下面|底下)/i.test(protect);
 if(shift.test(change)&&subject.test(change)&&(!distinctSupport&&fixed.test(protect)||fixed.test(change)))
    return clarity('Confirm whether the position is fixed, or only the contour shape should be preserved.');
 // Separate a change to the rendering instruction from an edit to the
 // drawing it describes. Mentioning a guide or a subject does not select it.
 const requested=(action,focus='',reason='')=>({...propose(action,focus,reason),artistOperation:true});
 if(test(/(?:先|请|帮我|看看|想|再)?(?:量(?:一)?下|看一下|看一看)[^·]{0,24}(?:色彩|对比|占比|明度|颜色|色相|彩度)|\bmeasure (?:the )?(?:chroma|contrast|hue|lightness|value)\b/i))return requested('measure');
 if(test(/(?:量一?下|测量|核对|检查|看一?下).{0,18}(?:跟上|跟随|偏离|偏差|符合|一致|贴合|吻合|对齐|跟着).{0,6}(?:线稿|引导线|轮廓|引导图)|(?:线稿|引导线|轮廓|引导图).{0,9}(?:吻合|对齐|贴合|偏差).{0,5}(?:多少|如何)/))
   return {...requested('agreement'),explicitAlignment:true};
 const promptEdit=test(/\b(?:rewrite|revise|edit|reword|change|modify|update|adjust|refine|replace)\b[^·]{0,32}\b(?:prompts?|word(?:s|ing) (?:about|for|describing) (?:the )?(?:surface|brushwork|composition|texture|palette|style|rendering)|render(?:ing)? (?:instructions?|description|text|wording))\b|(?:修改|调整|改写|改动|重写|改|完善|润色|优化|换|编辑)[^·]{0,12}(?:渲染(?:描述|指令|说明|文字)|提示词|prompt)|(?:渲染描述|渲染指令|提示词|prompt)[^·]{0,6}(?:重写|调整|修改|润色|改)/i);
 const styleEdit=test(/(?:调整|修改|改变|改|换|优化|改进)[^·]{0,10}(?:绘画语言|绘画风格|表现手法|画面语言|表现语言|画风|笔法|渲染风格)|\b(?:change|adjust|alter|revise|modify|refine|rework)\b[^·]{0,30}\b(?:(?:painterly|painting|visual|rendering|artistic|pictorial) (?:language|style|treatment)|style|brushwork)\b/i);
 const styleOnly=styleEdit&&(/线稿|布局|位置|大小|构图|轮廓|\b(?:guide|linework|drawing|layout|positions?|scale|composition)\b/i.test(protect)||test(/只|仅|\b(?:only|just)\b/i));
 if(styleOnly)return {...requested('revise','','Retain the existing guide. Revise the rendering instructions and check how the colors and marks change within that layout.'),styleOnly:true};
 if(!promptEdit&&test(/(?:换|调整|改动?|改写|替换).{0,12}(?:质感|渲染|材质|风格|表现手法).{0,9}(?:词|描述)|\b(?:render|rendering|painting|image|draft)\s+(?:is|looks|feels)\s+too\s+(?:photographic|realistic|literal|muddy|glossy|textured)\b/i)&&
    (/位置|布局|结构|构图|形态|轮廓|\b(?:positions?|layout|shapes?|scale|drawing|guide)\b/i.test(protect)||test(/(?:只|词|描述)|\b(?:wording|description|prompt)\b/i)))
   return {...requested('revise','surface','Retain the drawing and change only the words describing the paint.'),styleOnly:true};
 if(promptEdit)return requested('revise','','Edit the rendering instructions for this draft. Review the existing guide before rendering.');
 const gpu=['guided','studio'].includes(mode);
 const target=test(/\b(?:swatch(?:es)?|assigned colou?rs?|target colou?rs?|colou?r targets?)\b|色样|色樣|色卡|目标色|目標色|指定色|指定颜/iu);
 const local=test(/\b(?:fish|koi|water|petals?|flowers?|leaves|leaf|stems?|foreground|background|selected|selection|region|area|mask|corner|detail|local|window|curtains?|interior|this part|only (?:the )?object)\b|鱼|魚|锦鲤|錦鯉|花瓣|花朵|叶|葉|水面|选区|選區|区域|區域|遮罩|蒙版|局部|窗帘|内部|这块|部分|细节|前景|背景|窗/i);
 const color=test(/\b(?:colou?rs?|recolou?r|chroma|contrast|lightness|value|darker|lighter|saturation|saturated|bright(?:er|en)?|warmer|cooler|hue|tones?|palette|teal|turquoise|blue|green|red|pink|orange|yellow|black|white|purple|warm|cool|warmth|brighter|lighter|darken|lighten)\b|#[a-f0-9]{6}\b|色|明度|暗|饱和|对比|亮|暖|冷|青|绿|红|蓝|黄/i);
 const accent=test(/\b(?:accents?|touch of|dab of|spots? of|flecks?|small (?:patch(?:es)?|marks?)|(?:ochre|yellow|orange|red|teal|blue|ochre-yellow) (?:marks|dabs|spots))\b|点缀|点睛|一抹|色点|点色|跳色|提亮色/i);
 const line=test(/\b(?:hatch(?:ing)?|cross[- ]?hatch(?:ing)?|line(?:s|work)?|outlines?|edges?|contours?|strokes?|drawing|paths?)\b|排线|排線|线稿|線稿|线条|線條|曲线|曲線|条线|直线|横线|竖线|细线|线排|轮廓|描线|笔触|路径|边缘|边界|交叉线|跨色/i);
 const analyze=test(/\b(?:measure|compare|evaluate|quantify|alignment|f1|match rate|how close|how (?:much|many)|check)\b|^对比(?!度)|测量|^(?:请|我想|能不能)?先?测(?:一下|下)?(?=中|左|右|色|对比|明度|亮度)|量化|统计|比較|比较|检查|看看(?:比例|对比度|明度)|算一下|核对|检测|匹配率|重合度|对齐度/i);
 const composition=test(/\b(?:composition|recompose|layout|alternative|horizontal (?:exploration|composition|proposal|option|study|direction)|vertical (?:exploration|composition|proposal|option|study|direction)|subject|theme|landscape|new role|turn .{1,24} into|change the role|proposals?)\b|构图|構圖|场景|题材|主题|横向(?!的?线)|纵向(?!的?线)|功能|换个角色|角色|变成|提案|新方案|重新布局/i);
 const position=test(/\b(?:spacing|intervals?|closer|further apart|move|shift|reposition|resize|enlarge|layer order)\b|大小|长短|缩短|间距|位置|间隔|移动|挪|平移|[往向][左右上下].{0,5}移|缩小|放大|图层|顺序|拉开/i);
 const redraw=test(/\b(?:redraw|repaint|regenerate|inpaint|replace|reshape|rework)\b|重绘|重畫|重画|重新画|重新绘制|重新生成|换成|形状|形态/i);
 const reference=test(/\b(?:use|choose|change|switch|replace|return to|go back to|select|different|other)\b.{0,35}\b(?:reference|original (?:painting|image|as)|previous draft|earlier draft|first draft|colou?r study|flat study)\b|\bas (?:the |a )?reference\b|(?:换|切|改|用|重新选|选|回到).{0,15}(?:参考图|參考圖|参考稿|原画|原图|平面稿|色稿|上一稿|底稿)|(?:作为|做|当(?:作)?)(?:新的?)?参考|参考图.{0,4}(?:换|切|改|重选)/i);
 const allOver=test(/\b(?:whole (?:draft|image|painting)|overall|throughout|across the (?:entire|whole))\b|整[张幅个体]|全[图局]|遍布|到处/i);
 const surface=test(/\b(?:muddy|smudg\w*|blurr?y|washed out|brushy|watercolou?r|texture|flat(?:ten)?|grainy)\b|糊|水彩|浑浊|混浊|笔触肌理|纹理|肌理|平涂|太花|太湿|水润/i);
 const lookingLike=test(/\b(?:looks?|feels?|as if|like)\b.{0,30}\blora\b|像.{0,16}(?:lora|适配器)/i);
 const parameter=test(/\b(?:change|vary|compare|different|new|another|try|switch|random)\b.{0,25}\bseeds?\b|(?:换|变|改|不同|比较|试).{0,7}(?:随机)?种子/i)?'seed':!lookingLike&&test(/\blo[- ]?ra\b|适配器/i)?'lora':
   test(/control[- ]?net|line guidance|(?:structure|structural|guidance|contour|drawing) strength|结构强度|线稿引导/i)?'structure':
   test(/ip[- ]?adapter|reference (?:weight|influence|strength)|参考(?:图)?(?:强度|权重|影响)/i)?'reference':
   test(/\bvariation (?:setting|strength)\b|变化强度/i)?'variation':'';
 // If a constraint and a requested change appear to name the same subject,
 // ask for an explicit choice instead of treating the noun as a mask.
 const sharedSubject=[/\bwater\b|水面|水域/i,/\b(?:fish|koi)\b|鱼|魚/i,/\bbackground\b|背景/i,/\b(?:flower|petal)s?\b|花朵|花瓣/i]
   .some(term=>term.test(protect)&&test(term));
 const protectedGeometry=/\b(?:shape|silhouette|position|contours?|outlines?)\b|形状|位置|轮廓|造型/i.test(protect);
 const colorOnly=(color||accent)&&!redraw;
 const geometryOnly=(line||position)&&!redraw;
 const interiorEdit=/\b(?:interior|inside|within)\b|内部|里面|以内|之内|身体|躯干/i.test(change)&&
   /\b(?:outlines?|contours?|silhouette|boundary)\b|轮廓|边界|外形/i.test(protect);
 const separateAttributes=interiorEdit||colorOnly&&(protectedGeometry||/大小|间距|线条|边缘|spacing|size|edges?|lines?/i.test(protect))||
   geometryOnly&&/\b(?:colou?r|hue|tone|palette|lightness)\b|颜色|明度|色彩|色调/i.test(protect);
 if(sharedSubject&&!separateAttributes&&!analyze)return {...propose('','','The protected and editable areas may overlap. Specify the property to preserve and the area to change.'),clarify:true};
 if(!analyze&&test(/(?:遮罩|蒙版|选区|掩膜|选中范围)|\b(?:mask|selection|selected area)\b/i)&&
    test(/反选|扩(?:大|展|选|张)|外扩|内缩|收缩|缩小|擦除|套索|涂抹|修整|编辑|缩窄|拓宽|重新圈|圈出|重新选|\b(?:expand|shrink|contract|grow|invert|erase|brush|lasso|edit|refine|increase the selection|reduce the selection|adjust the boundaries of)\b/i)&&!tonalRequest(change)&&!redraw)
   return requested('region','selection','Review the mask on this draft. The original pixels remain unchanged until you approve a revision.');
 if(parameter){
   if(!available.has('compare-setting')||!gpu&&parameter==='lora'||gpu&&parameter==='variation'||!gpu&&test(/control[- ]?net|ip[- ]?adapter/i))
    return propose('','','The requested setting is unavailable for this draft and rendering method. Choose an alternative or restore the original rendering method.');
   if(parameter==='structure'&&test(/\b(?:comparison|compare|lower|higher|raise|adjust|increase|decrease|reduce)\b|比较|提高|增加|减[小少]|降低|调[高低]/i))return requested('compare-setting',parameter);
   if(parameter==='seed')return requested('compare-setting','seed','Vary the starting noise while keeping the prompt, reference and control drawing fixed.');
   return propose('compare-setting',parameter);
 }
 if(gpu&&/线稿|引导图|drawing|guide/i.test(input)&&/(?:参考图|参照图).{0,6}(?:边界|轮廓|边缘)|\breference (?:image )?(?:edges?|outlines?)\b/i.test(input)&&
    /比较|换成|改用|引导|轮换|compare|switch|guidance/i.test(change)&&access.edgeSources?.includes('reference'))
    return requested('compare-setting','edgeSource','Compare the drawing and the rendering reference as edge sources, with all other inputs fixed.');
 // Selecting an accent location is distinct from generating new compositions.
 if(!analyze&&!target&&available.has('suggest-accent')&&test(/(?:点缀|点睛|点色|色点|色彩重音|一抹|一点[冷暖深浅]?[橙红黄蓝绿紫赭粉]|[红蓝黄绿橙紫]色?小点|几[个处笔点].{0,8}(?:暖|冷|橙|赭|红色|黄色)|\b(?:colou?r accents?|accents?|touch of|dabs? of|flecks? of|dots? of)\b)/i)&&
   test(/(?:哪[里个些儿]|建议|推荐|方案|where|suggest|options|alternate places|different locations|before adding)/i)&&!test(/比例|占比|百分比|percentage|how much|measure/i))
   return requested('suggest-accent','color');
 if(test(/\b(?:size|scale|resize|enlarge|rescale|shrink)\b/i)&&test(/\b(?:filled shapes?|outlines?|strokes?|polygons?|paths?)\b/i)&&test(/\d(?:%| percent)|\b(?:double|halve)\b/i))return requested('editor');
 if(test(/(?:\b(?:show|inspect|measure|check|analy[sz]e)\b.{0,26}\bcontrast (?:distribution|map|grid|share)\b|对比度分布)/i))return requested('measure');
 if(twoFields(change))return requested('editor');
 if(!redraw&&test(/(?:加长|拉长|缩短|加宽|加粗|减小线宽|变细|拉开间距)\s*(?:到|至|为|约|原来的)?\s*(?:\d+(?:\.\d+)?\s*[%％]|百分之|一半|两倍)|(?:width|length) of (?:the |these |those )?.{1,40}\b(?:strokes?|lines?|marks?)\b.{0,17}\d\s*(?:%|percent)/i))return requested('editor');
 if(!redraw&&test(/\b(?:increase|adjust|reduce|decrease|change|make|widen|narrow)\b[^·]{0,25}\b(?:gap|spacing|intervals?|distance)\b[^·]{0,64}\d\s*(?:%|percent)|\b(?:shorten|lengthen|move|shift|rotate|enlarge|scale|thin|thicken|resize)\b[^·]{0,58}\b(?:strokes?|lines?|marks?|paths?|panels?|arcs?|group)\b[^·]{0,24}\d\s*(?:%|percent|degrees?)|(?:remove|delete|erase)\b.{0,24}\b(?:pair|lines?|dots?|marks?|paths?|strokes?)\b|(?:删除?|去掉|抹掉).{0,18}(?:亮点|小点|短线|线条|笔触)|\bsize of (?:the )?.{0,20}\bpanels?\b.{0,10}\d\s*%/i))return requested('editor');
 const newSet=test(/\b(?:propose|develop|offer|show|generate|explore|try|produce|create|give me|need|see) (?:a few |new |further |more |some |other |different |several )*alternatives\b|(?:做|给|画|提|想|列)(?:几种|几组|一组|两个).{0,15}(?:方案|构图|安排|提案)|(?:重新|再|多|另外)(?:生成|做|出|画|给我|设计|来).{0,9}(?:构图|布局|提案|安排)|\b(?:more|alternative|new|another|different|other) (?:set of |group of |series of )?(?:arrangements?|layouts?|compositions?|proposals?)\b/i);
 if(newSet&&!test(/\b(?:only|just)\s+(?:change|switch|replace|select)\b|只(?:改变?|更换|替换|换)/i))return requested('continue-series');
 if(reference)return requested('reference');
 if(!analyze&&!target&&!redraw&&!position&&
    test(/(?:把|让|将|画面|构图)?(?:正中|中心|中央|中间)(?:位置|区域)?(?:再|多|更|有|变得|留)?(?:空出|空一|空些|留白|留空|空白|开阔|宽松)|(?:调整|重排|重组|改变)(?:一下)?(?:整体|全图|整幅|整个)(?:画面)?(?:的)?(?:构图|布局)|\b(?:open (?:up )?(?:the )?(?:cent(?:er|re)|middle)|(?:make|leave|create) (?:more )?(?:open |negative )?space (?:in|at) (?:the )?(?:middle|cent(?:er|re))|rework the overall layout)\b/i))
  return requested('continue-series','','Review the composition as a whole before selecting individual marks. Use a revised draft as the basis for any regional change.');
 if(!analyze&&!target&&!redraw&&!allOver&&!parameter&&tonalRequest(change)&&
   test(/(?:明度|亮度|色相|彩度|饱和度|提亮|压暗)|\b(?:lightness|brightness|saturation|chroma|hue|brighten|darken|lighten)\b/i)&&
   test(/(?:选区|遮罩|区域|局部|上方|下方|[左右]|色块|[黄红蓝白灰黑棕褐绿紫粉橙]色)|\b(?:mask|selection|selected|area|region|left|right|upper|lower|paths?|strokes?|patch|teal|red|blue|yellow|green|white|orange|black)\b/i)&&
   !test(/移动|拉开|挪|平移|重新安排|改位置|调位置|\b(?:move|reposition|space|rearrange|resize|distance|spacing)\b/i))
   return requested('region','color','Review the mask and the color settings independently. A new draft is saved only after you confirm the adjustment.');
 if(test(/\b(?:raise|lower|lift|shift|move)\b.{0,42}\bby\s*\d+(?:\.\d+)?\s*(?:%|percent)|(?:往|向)[上下左右]移动?.{0,12}(?:%|％)/i)&&!redraw)return requested('editor');
 if(redraw&&/\b(?:outside|except|rest of|every other)\b.{0,66}\b(?:unchanged|identical|same|untouched|intact|fixed)\b|(?:其他|其余|以外|外面|之外).{0,18}(?:完全相同|不(?:变|动|改)|不要改变)/i.test(input)){
   return d.mask?requested('revise','mask'):requested('region','mask');
 }
 // A placement proposal is useful when the artist has not already chosen
 // where to paint. A direct edit to a named area should open that selection.
 const weakAccent=accent||color&&test(/跳出|跳起来|不突出|不明显|不够醒目|没有凸显|\b(?:pop|stand out|too faint|barely visible)\b/i);
 const placement=test(/重新(?:安排|分配|布置|分布|布局|组织|排布|放置)|重排|调(?:整|换|一下).{0,8}(?:位置|分布)|换.{0,4}位置|(?:上下|左右|彼此|相互|互相|前后)呼应|分散(?:开|一些)|\b(?:rearrange|redistribute|reposition|relocate|new (?:placement|locations?|positions?)|change (?:their |the )?distribution)\b/i);
 const advice=test(/\b(?:suggest|recommend|where|advise|propose)\b|建议|推荐|哪[儿里]|何处|提议/i);
 const placed=test(/(?:放|移|挪|加|添|画|涂|点|补|改)(?:到|在|去|进|入|成|至)|(?:请|直接|只)?在.{0,10}(?:加|补|画|涂|点|改)|\b(?:add|place|move|shift|paint|apply|put|reposition|relocate)\b[^·]{0,54}\b(?:at|to|on|in|near|along|around|inside|by|over|above|below|between|under)\b/i);
 if(weakAccent&&!target&&!advice&&placed&&!analyze)return requested('region','color');
 if(weakAccent&&!target&&!analyze&&(placement||advice)&&available.has('suggest-accent'))return requested('suggest-accent','color');
 // Contrast can be measured. Rebalancing a dominant shape is a spatial
 // proposal, not a prediction about where someone will look.
 const center=test(/视觉重心|重心|中心|中央|中间|正中|画面中心|视线|目光|\b(?:cent(?:er|re|ral)|visual (?:weight|focus|balance)|focal (?:area|point)|gaze|eye)\b/i);
 const dominance=test(/过强|过重|过于|太[重强大抢满集中亮显]|太突出|太醒目|太靠|抢眼|抢戏|吸住|吸引|停在|停留|困[在住]|锁[定住]|集中在|失衡|不平衡|偏[上下左右]|有[点些]?问题|不合适|不满意|不理想|\b(?:too|dominant|dominates?|overpower\w*|overwhelm\w*|traps?|trapped|stuck|unbalanced|distract\w*|pulls?|draws?|holds?|stays?|lingers?)\b/i);
 const alternatives=test(/\b(?:(?:two|other|alternative|different|new|further)\s+arrangements?|recompositions?|other layouts?)\b/i)||test(/(?:再|继续|另外|多)(?:做|画|看|出|生成|试|探索|给我).{0,8}(?:[二两三四几多\d]+版|种(?:构图|布局|方案|变化)|新稿)|\b(?:new set of|additional|further|more|another|alternative) (?:compositions?|variations?|proposals?|versions?|layouts?)\b/i);
 const rearrange=alternatives||placement||test(/重新分布|重新生成|换个(?:位置|方案|布局)|(?:重[新做排组]|调整|调一下|改变|换).{0,8}(?:位置|布局|重心|构图)|(?:换|做|来|出|给|画|生成|试|想看).{0,8}(?:一版|新(?:的)?(?:版本|稿|方案|草稿)|一稿|另[一外]版)|不同(?:的)?位置|挪|移(?:动|开|[到向走]|一点)|散开|拆[开散]|分散|\b(?:move|shift|recompose|rework|relocate|rebalance|spread|disperse|distribute|reorganize|redesign|(?:new|another|alternative|different|fresh) (?:one|positions?|draft|layout|composition|proposal|version|arrangement|study))\b/i);
 if(center&&dominance&&rearrange&&!accent)return requested('continue-series');
 if(local&&placement&&!accent&&!line&&!analyze&&!redraw&&test(/\b(?:rearrange|redistribute|reorganize)\b|重新(?:安排|排布|布局|组织)|重排/i))return requested('continue-series');
 if(center&&!rearrange&&!target&&!line&&(analyze||test(/量化|占比|份额|\b(?:inspect|share|percentage)\b/i)))return requested('measure');
 if(center&&dominance&&!rearrange&&!accent&&!line&&!redraw&&!test(/调整|改变|降低|减少|\b(?:change|reduce|adjust|lighten|darken)\b/i))
   return clarity('Specify whether to measure contrast or explore a different arrangement of forms.');
 if(test(/\b(?:suggest|evoke|read as|represent|become|function as|serve as|resemble)\b.{1,42}\b(?:instead of|rather than|in place of)\b|(?:看成|读成|变成|转化为|改作|充当|作为|当成).{1,36}(?:而不|不再|来表现|构思|构图|方案)/i))
   return {...propose('continue-series'),roleChange:true};
 if(alternatives)
   return propose('continue-series');
 if(test(/(?:画框|外框|相框).{0,16}(?:多余|自己加|不需要|不想要)|(?:added|generated|unwanted).{0,15}(?:border|picture frame)/i))
   return {...propose('editor','','Inspect the outer guide first. If the frame appears only in the rendering, revise the prompt or the boundary region.'),border:true};
 if(test(unwantedFrame))return propose('editor','','Review the outermost paths. Remove a frame only if it appears in the guide and was not intended.');
 if(surface&&(!local||allOver||test(/色块内部|inside (?:each|the) colou?r field/i))&&!line&&!analyze)return propose('revise','surface','Review the rendering instructions against the original color fields. Identify the texture to simplify and the lines that must remain distinct.');
 if(redraw&&local&&test(/(?:only (?:the )?|just |inside |within |selected |masked |only in ).{0,26}(?:mask|fish|region|area|form|part|body|silhouette|interior|outline)|只.{0,10}(?:画|绘)|选区|蒙版/i)&&
   /pixel for pixel|identical|outside|untouched|unchanged|protect|mask|原样|不变|保护|别动|保留|不动|不改/i.test(input)){
   if(d.mask)return requested('revise','mask');
   return requested('region','mask','Mark the shapes to redraw. Check the protected area before editing the guide.');
 }
 if(analyze&&target&&d.targets?.length)return propose('target-score');
 if(analyze&&color&&!target&&test(/(?:central|center|corners?|centre|中央|中心|中间|四角|边缘).{0,24}(?:contrast|lightness|对比度|明度)|(?:contrast|lightness|对比度|明度).{0,24}(?:center|corners?|centre|中央|中心|四角|边缘)/i))return propose('measure');
 const lineCheck=test(/贴不贴|贴合度|是否.{0,5}(?:贴合|重合|吻合|对齐|一致)|对得上|对不对得上|合不合|偏差有多大|跟没跟|\b(?:align(?:ment|ed|s)?|overlap|line up|coincide|follow(?:s)? (?:the |my )?(?:guide|lines|drawing))\b/i);
 if(!lineCheck&&analyze&&test(/(?:对比|比较|测量|核对|检查|统计).{0,15}(?:颜色|明度|色相|色彩|彩度|色温)|(?:compare|measure|check|inspect) (?:the )?(?:colou?rs?|lightness|values?|palette)/i)&&!target)return requested('measure');
 if((lineCheck||analyze)&&(line||test(/我画的线|勾的线|\bguide\b/i))&&!redraw)
   return {...propose('agreement'),explicitAlignment:lineCheck};
 if(analyze&&color&&!redraw&&!target)return propose('measure');
 if(allOver&&redraw&&!local)return propose('revise');
 if(target){
   if(d.targets?.length&&gpu&&access.maskedRevision)return propose('revise','target');
   if(d.targets?.length)return propose('region','color','Review the existing color targets or assign another swatch. Rendering with assigned swatches requires the masked cloud renderer.');
   return propose('region','target');
 }
 if(!analyze&&!redraw&&!allOver&&!advice&&!composition&&
    (localPaintRequest(change)||paintAttribute(change)||tonalRequest(change)&&!geometryRequested(change)&&
      test(/上角|下角|[左右](?:侧|边|半)|[青蓝红黄白绿紫粉橙褐棕黑灰]色|选区|遮罩|局部|路径\s*\d|(?:path|stroke)\s*#?\d|\b(?:mask|selection|selected|teal|green|red|blue|purple|orange|yellow|upper|lower|left|right)\b/i)))
   return requested('region','color',tonalRequest(change)?'Inspect the selection and adjust lightness, chroma or hue. The line drawing remains unchanged.':'Select the area to recolor and choose a swatch. The line drawing remains unchanged.');
 if(line&&test(/\b(?:restore|recover|reinstate|bring back)\b|恢复|还原|补回/i))return propose('editor');
 if((accent||color&&test(/where|哪[里儿]|何处/i))&&test(/\b(?:suggest|recommend|where|advise|propose)\b|建议|推荐|哪[儿里]|哪里|位置|提议/i)&&available.has('suggest-accent'))return propose('suggest-accent','color');
 if(!analyze&&!redraw&&!allOver&&!advice&&!composition&&local&&color&&test(/(?:调|加|再|变|更)(?:一点|得|深|浅|暗|亮|淡|冷|暖)|(?:浓|深|淡|暗|亮|浅|冷|暖)(?:一[些点]|点|些)/))
   return requested('region','color');
 if(local&&test(/(?:窗帘|窗簾|curtains?).*(?:旋涡|光影|漩涡|swirl|brushwork)|(?:swirl|brushwork).*(?:curtains?)/i))return propose('region','mask');
 if(accent&&line)return propose('','','The note concerns both line and color. Choose which relationship to address first.');
 if(accent||color&&local&&!redraw&&!composition&&(!line||test(/inside|interior|内部|里面/i))&&!position)return propose('region','color');
 if(composition&&(!redraw||test(/主题|题材|场景|横向探索|纵向探索|\b(?:subject|theme|new composition)\b/i)))return propose('continue-series');
 if(!analyze&&!redraw&&test(/(?:线|笔触|曲线|色[面块]|形状|轮廓).{0,20}(?:[往向][上下左右](?:移|走|靠|挪)|靠近|离.{0,12}远一点)/))
   return requested('editor','position');
 // Prefer an explicit edit to existing geometry over a model's proposed
 // repaint. A description of the existing spacing is not an instruction.
 if(!redraw&&!analyze&&!advice&&!composition&&(
   test(/\b(?:widen|narrow|increase|decrease|reduce|adjust|change)\b[^·]{0,26}\b(?:gaps?|spacing|intervals?|distance)\b|\b(?:lengthen|shorten|straighten|thicken|thin|widen|narrow|rotate|move|reposition|rescale)\b[^·]{1,40}\b(?:arcs?|curves?|lines?|strokes?|marks?|outlines?|paths?|hatching|edges?|contours?)\b/i)||
   test(/(?:拉开|缩小|增大|缩短|调整).{0,18}(?:间距|距离|间隔)|(?:加长|缩短|拉长|变细|加粗|移动).{0,14}(?:弧线|曲线|笔触|轮廓|排线|线条)/)
 ))return requested('editor',position?'position':'');
 if(position&&!redraw)return propose('editor','position','Adjust the spacing or order of the shapes in the drawing before rendering. Compare the new arrangement with the previous draft.');
 if(line&&(!local||!redraw))return propose('editor');
 if(local||redraw){
   if(!local&&!d.mask)return propose('','','Specify the area to redraw or request a revision to the whole composition.');
   if(d.mask)return propose('revise','mask');
   return propose('region','mask');
 }
 if(color&&test(/\b(?:adjust|change|make|shift|reduce|increase|raise|darken|lighten)\b|调[整低高暗亮]|偏[暗亮暖冷]|加深|降低|提升|提高|改成/i))return propose('revise');
 if(color)return propose('measure');

 return clarity('Specify which area or relationship you want to inspect or revise.');
}

// Only retention notes explicitly approved on this branch can be copied.
// The artist sees and can edit the entire proposed instruction before sharing.
// Keep stated constraints and ordering authoritative. An image can explain
// the draft but cannot establish a new intention on the artist's behalf.
export function revisionSuggestion(text,context={}){
 const available=actions(context);
 const split=separateTasks(text);
 if(split){
   const part=interpretFeedback(split.first,context);
   const leading=resolveIntention({...part,text:String(text).trim(),instruction:split.first,ordered:true,after:split.after},{...context,available});
   const next=resolveIntention(interpretFeedback(split.after,context),{...context,available});
   const blocked=next.hold||leading.hold||leading.clarify;
   if(!blocked&&(split.explicit||leading.action&&next.action&&leading.action!==next.action)){
     // This is an ordering recommendation, not a promise to apply two edits.
     return {...leading,proposedOrder:!split.explicit,
       reason:(split.explicit?'':'Review the structure first. A local detail may move in the next draft. ')+(leading.reason||'')};
   }
 }
 const original=interpretFeedback(text,context);
 // Even if the first clause had no tool, keep the next one out of this action.
 const first=original.after&&original.text.endsWith(original.after)?
    original.text.slice(0,-original.after.length).replace(/[,，.\s]*(?:and\s+)?then\s*$/i,'').trim():'';
 const ordered=first&&/\bthen\s*$/i.test(original.text.slice(0,-original.after.length));
 const local=ordered?{...interpretFeedback(first,context),text:original.text,instruction:first,ordered:true,after:original.after}:original;
 return resolveIntention(local,{...context,available});
}

export function reviewDecision(local,result,available){
 const inspection=['agreement','measure','target-score'].includes(local.action)&&/\b(?:measure|inspect|check|compare)\b|测量|比较|检查|核对|检测/i.test(local.change);
 const conflict=local.clarify||local.ordered&&local.action!==result.action||
   inspection&&!['agreement','measure','clarify'].includes(result.action);
 // The model may infer a preference. Only the artist's own words can
 // populate the protected elements of the decision record.
 const observed={observation:result.observation,source:'Gemini',revisedPrompt:result.revisedPrompt,...(result.action==='editor'&&result.drawing?{drawing:result.drawing,guideIndex:result.guideIndex}:{})};
 // A provider can describe the image. It cannot turn a change in palette
 // into a change in position, or substitute a new drawing for an approved one.
 if(local.intentRule){
   const proof=!['compare-prompt','inspect-prompt'].includes(local.intentRule)&&local.action==='editor'&&result.action==='editor'&&!local.after&&result.drawing?
    {drawing:result.drawing,guideIndex:result.guideIndex}:{};
   return {...local,source:'Gemini',observation:result.observation,...proof,
     suggestedTool:local.action===result.action?'':steps[result.action]||''};
 }
 // Use the specified order, role change or guide inspection rather than an
 // inferred pixel edit. Preserve the model suggestion separately for audit.
 // A conflicting repaint request cannot supply an unstated measurement area.
 if(inspection&&local.action==='measure'&&result.action==='region'&&!local.protect&&!local.ordered)return {...local,...observed,action:'',clarify:true,reason:'Select the comparison to run. The image review suggested a repaint.'};
 const specified=inspection||local.ordered||local.roleChange||local.border||local.explicitAlignment||local.artistOperation;
 if(specified&&!local.clarify&&available.has(local.action)&&(result.action!=='clarify'||inspection||local.explicitAlignment||local.artistOperation)){
   return {...local,...observed,suggestedTool:local.action!==result.action?steps[result.action]:'',protect:local.protect};
 }
 if(conflict){
   return {...local,...observed,action:'',clarify:true,reason:local.reason};
 }
 const action=available.has(result.action)?result.action:'';
 const exact=local.action===action;
 return {...result,...observed,text:local.text,action,focus:exact?local.focus:'',
    instruction:local.instruction,after:local.after,protect:local.protect,
    change:local.ordered?local.change:result.change,
    check:inspection?local.check:result.check};
}

function retainedSource(s,d){
 const visited=new Set();
 let source=d;
 while(source&&!visited.has(source.id)){
   visited.add(source.id);
   if(['Keep','Revise'].includes(source.choice)&&source.retain?.trim())return source;
   const parent=source.feedbackSource||source.parent;
   source=parent?s.drafts.find(v=>v.id===parent):null;
 }
 return null
}

// In a comparison, image order is a property of the request. The number
// is not the draft or study number the artist sees in the session.
export function reviewImageLabels(text,draft,study){
 if(!text)return text;
 const names=study?['the original painting',study,draft]:['the original painting',draft];
 const sentence=(value,pos,source)=>pos===0||/[.!?]\s+$/.test(source.slice(0,pos))?
   value[0].toUpperCase()+value.slice(1):value;
 // A comparison may refer to two or three images together. Only resolve
 // numbers explicitly introduced as images. Never renumber paths or drafts.
 const group=/\b(?:the\s+)?images\s+#?([123])(?:\s*,\s*#?([123]))?,?\s+(and|or)\s+#?([123])\b/gi;
 const multiple=text.replace(group,(term,a,b,join,c,pos)=>{
   const list=[a,b,c].filter(Boolean).map(i=>names[i-1]);
   if(list.includes(undefined))return term;
   const last=list.pop();
   return sentence(list.join(', ')+(b?', ':' ')+join+' '+last,pos,text);
 });
 const single=/\b(?:the\s+)?(?:(draft|original painting|(?:flat )?color study)\s+(?:shown\s+)?in\s+)?image\s*#?\s*([123])\b/gi;
 return multiple.replace(single,(term,kind,n,pos)=>{
   const name=names[n-1];
   if(!name)return term;
   const repeat=kind&&(name===draft?/^draft$/i:name===study?/study$/i:/painting$/i).test(kind);
   if(kind&&!repeat)return term.replace(/image\s*#?\s*[123]$/i,name);
   return sentence(name,pos,multiple);
 });
}

// All text remains editable. Choosing a different operation is explicit and
// bypasses the suggested action, without changing the stored artist decision.
export function openFeedback({s,d,mode='browser',access={},onChoose,reviewImages,observeImages,reviewText=value=>value,reviewPending=false}){
 const context={d,mode,access};
 const available=actions(context);
 const title=draftName(s,d.id),prior=retainedSource(s,d);
 const parent=s.drafts?.find(v=>v.id===(d.feedbackSource||d.parent));
 const pending=d.pendingInstruction;
 const follow=d.followUp?d:pending!==undefined?(pending&&parent?{id:parent.id,followUp:pending}:null):parent?.followUp?parent:null;
 const el=panel('Plan a revision',
   '<div class="revision-columns"><div class="revision-input">'+
   '<label class="field" for="revisionNote">Your revision note for '+title+'</label>'+
   '<p class="fine" id="noteHelp">Describe the change in your own words. The workbench suggests a first step as you type.</p>'+
   '<textarea id="revisionNote" aria-describedby="noteHelp" dir="auto" rows="3" maxlength="240" placeholder="The patch near the top draws too much attention. I like its shape."></textarea>'+
   (follow&&!reviewPending?'<button type="button" id="loadFollowUp">Review the next instruction from '+draftName(s,follow.id)+'</button>':'')+
   (prior?'<button type="button" id="addConstraint">Insert elements to retain from '+draftName(s,prior.id)+'</button>':'')+
   ((reviewImages||observeImages)?'<details class="gemini-review"><summary>Compare images with Gemini</summary>'+
    '<p class="fine" id="geminiHelp">You can request a visual comparison before choosing a tool. Review the images to be sent first.</p>'+
    (reviewImages?'<button type="button" id="readImages">Include my revision note</button>':'')+
    (observeImages?'<button type="button" id="observeImages">Compare images only</button><div id="independentReading" aria-live="polite"></div>':'')+
    '</details>':'')+
   '</div><div class="revision-output"><div class="revision-response">'+
   '<h3 id="feedbackOrigin">Revision guidance</h3>'+
   '<p class="fine" id="feedbackReason" aria-live="polite"></p>'+
   '<div id="feedbackRoles" aria-live="polite"></div></div>'+
   '<details class="tool-override"><summary>Select a different tool</summary>'+
   '<label class="field historyPicker" for="feedbackAction">Revision tool</label>'+
   '<select id="feedbackAction"><option value="">Choose a tool</option><option value="balance">Preview a local contrast adjustment</option>'+
   [...available].map(k=>'<option value="'+k+'">'+steps[k]+'</option>').join('')+
   '</select></details></div></div>',
   'Open tool',async dialog=>{
     const result=read();
     if(!result.text)throw Error('Enter a revision note.');
     if(!result.action)throw Error('Clarify the intended change or choose a tool.');
     if(!result.change)throw Error('Describe what should change.');
     if(result.text.length>240)throw Error('Use up to 240 characters.');
     await onChoose({...result,earlierReading:approvedReading(),usePrompt:el.querySelector('#useRevisionPrompt')?.checked===true,tool:result.balance?'Preview a local contrast adjustment':steps[result.action]});
   });
 el.classList.add('revision-dialog');
 const note=el.querySelector('#revisionNote'),select=el.querySelector('#feedbackAction');
 const origin=el.querySelector('#feedbackOrigin'),confirm=el.querySelector('[data-confirm]');
 let reviewed=null;
 if(follow&&!reviewPending)el.querySelector('#loadFollowUp').onclick=()=>{
   if(note.value.trim()&&note.value.trim()!==(d.next||'').trim()){
     el.querySelector('[role=alert]').textContent='Clear the current note before reviewing the next instruction.';return;
   }
   note.value=follow.followUp;note.oninput();note.focus();
 };
 if(prior)el.querySelector('#addConstraint').onclick=()=>{
   const prefix='Preserve: '+prior.retain.trim().replace(/\s+/g,' ');
   if(note.value.split('\n').includes(prefix))return;
   const updated=prefix+'\n'+note.value;
   if(updated.length>note.maxLength){
     el.querySelector('[role=alert]').textContent='The combined note exceeds 240 characters. Copy only the relevant words from the earlier draft.';
     return
   }
   note.value=updated;note.oninput();note.focus()
 };
 const independent=el.querySelector('#observeImages');
 const approvedReading=()=>el.querySelector('#includeReading')?.checked?d.visualReading:'';
 function showReading(){
   if(!independent||!d.visualReading)return;
   const area=el.querySelector('#independentReading');
   const line=document.createElement('p'),label=document.createElement('label'),check=document.createElement('input');
   line.className='fine';line.textContent=reviewText(d.visualReading);
   check.type='checkbox';check.id='includeReading';label.className='observation';
   check.onchange=()=>note.oninput();
   label.append(check,document.createTextNode('Include this observation in the next Gemini request.'));
   const title=document.createElement('h3');title.textContent='Gemini observation without notes';
   area.replaceChildren(title,line,label);independent.hidden=true;
 }
 showReading();
 const inspect=el.querySelector('#readImages');
 if(independent)independent.onclick=async()=>{
   const error=el.querySelector('[role=alert]');
   el.inert=true;
   try{
    const reading=await observeImages(()=>{independent.textContent='Comparing the images…'});
    if(reading&&el.open){showReading();updateAvailability()}
   }catch(e){error.textContent=e.message}
   finally{el.inert=false;independent.textContent='Compare images only'}
 };
 function updateAvailability(){
   if(access.feedbackReview!==false)return;
   if(inspect)inspect.disabled=true;
   if(independent)independent.disabled=true;
   const help=el.querySelector('#geminiHelp');
   if(help)help.textContent='Image review is unavailable. You can still revise the draft using the workbench tools.';
   for(const key of ['suggest-accent','continue-series'])available.delete(key);
   for(const opt of select.options)if(opt.value&&opt.value!=='balance'&&!available.has(opt.value))opt.disabled=true;
 }
 if(inspect)inspect.onclick=async()=>{
   const error=el.querySelector('[role=alert]'),text=note.value.trim();
   if(!text){error.textContent='Describe the intended revision first.';return}
   el.inert=true;
   try{
     const planned=revisionSuggestion(text,context);
     const result=await reviewImages(planned.instruction||text,()=>{inspect.textContent='Comparing the images…'},approvedReading());
     if(!el.open||!result||text!==note.value.trim())return;
     const local=planned;
     updateAvailability();
     reviewed=reviewDecision(local,result,available);
     const suggested=reviewed.action,conflict=reviewed.clarify;
     select.value=reviewed.balance?'balance':suggested;refresh();
     if(!suggested&&!reviewed.choices&&!reviewed.hold)error.textContent=conflict||result.action==='clarify'?'Clarify the first change or select a tool before continuing.':'The recommended tool is unavailable. Choose a different tool or method.';
     if(innerWidth<=760)origin.scrollIntoView({block:'start'});
   }catch(e){error.textContent=e.message}
   finally{el.inert=false;inspect.textContent='Include my revision note'}
 };
 const roles=el.querySelector('#feedbackRoles'),reason=el.querySelector('#feedbackReason');
 note.value=reviewPending&&follow?follow.followUp:d.next||'';
 function read(){
   const value=note.value.trim();
   const parsed=reviewed?.text===value?reviewed:revisionSuggestion(note.value,context);
   const choice=parsed.balance?'balance':parsed.action;
   if(choice===select.value)return parsed;
   const manual={...parsed,action:select.value,change:parsed.change||value,focus:'',choices:null,hold:false,clarify:false,
    balance:null,pairScope:null,grid:null,drawing:null,guideIndex:null,testValue:undefined,override:true,intentRule:'',
    suggestedTool:choice==='balance'?optionsForScope.balance:steps[choice]||''};
   if(select.value==='balance'&&value){
     return {...manual,action:'region',balance:{axis:'auto',manual:true},focus:'color',
       reason:'Compare the selected area with nearby colors before adjusting contrast.'};
   }
   return {...manual,reason:explain(select.value,'',context),check:checks[select.value]||''};
 }
 function refresh(){
   const result=read();
   roles.replaceChildren();
   const observation=result.source==='Gemini'?reviewText(result.observation):'';
   const recommendation=result.override?result.suggestedTool:'';
   origin.textContent=result.override?'Your tool selection':observation?'Recommendation after Gemini review':'Workbench recommendation';
   confirm.textContent=result.action?(result.action==='region'?'Open region editor':steps[result.action]):'Open selected tool';
   const tools=el.querySelector('.tool-override');
   tools.querySelector('summary').textContent=result.action?'Select a different tool':'Select a tool manually';
   tools.hidden=!!result.hold||!result.text;
   if(!result.text)tools.open=false;
   const gemini=el.querySelector('.gemini-review');
   if(gemini)gemini.hidden=!!result.balance;
   confirm.disabled=!!result.hold||!result.action||!result.text;
   confirm.hidden=!!result.hold||!result.action||!result.text;
   const dismiss=el.querySelector('[data-dismiss]');
   if(dismiss)dismiss.textContent=result.hold?'Return to review':'Cancel';
   const gridMode=result.action==='measure'&&result.focus==='grid';
   const measureOption=select.querySelector('option[value="measure"]');
   if(measureOption)measureOption.textContent=gridMode?'Compare contrast by region':steps.measure;
   if(gridMode)confirm.textContent='Compare contrast by region';
   if(!result.text){
     origin.textContent='Revision guidance';
     reason.textContent='Start with one visual concern, such as a distracting highlight or a narrow gap between shapes. No image is sent as you type.';
     el.querySelector('[role=alert]').textContent='';
     return;
   }
   if(result.hold){
     reason.textContent=result.reason;
     origin.textContent='Review without editing';
     el.querySelector('[role=alert]').textContent='';
     return;
   }
   if(result.choices){
     origin.textContent='Choose the first comparison';
     reason.textContent=result.reason;
     const choices=document.createElement('div');choices.className='scope-options';
     for(const option of result.choices){
       if(option!=='balance'&&!available.has(option))continue;
       const button=document.createElement('button');button.type='button';
       button.textContent=optionsForScope[option];button.dataset.scope=option;
       button.onclick=()=>{select.value=option;refresh();confirm.focus()};
       choices.append(button);
     }
     roles.append(choices);
     if(observation){const info=document.createElement('p');info.className='fine';info.textContent='Gemini observation. '+observation;roles.append(info)}
     confirm.disabled=confirm.hidden=true;
     el.querySelector('[role=alert]').textContent='';
     return;
   }
   if(result.balance){
     origin.textContent=result.balance.manual?'Your choice of adjustment':'Suggested contrast adjustment';
     reason.textContent=result.pairScope?result.reason:(d.mask?'Check the saved selection on the draft. ':'Mark the part you mean on the draft. ')+
       'The browser can preview a change in lightness or color intensity without moving the shapes.';
     if(result.after){
       const later=document.createElement('p');later.className='fine';later.textContent='For a later revision. '+result.after;roles.append(later);
     }
     if(reviewImages){
       const extra=document.createElement('p');extra.className='fine';
       extra.textContent='After selecting an area, use Compare details with Gemini to review the change before saving.';roles.append(extra);
     }
     confirm.textContent=d.mask||result.pairScope?'Review selection':'Select area on draft';
     el.querySelector('[role=alert]').textContent='';
     return;
   }
   const observationHeader=['inspect-prompt','compare-prompt'].includes(result.intentRule)?'Gemini reading of the rendered draft':'Gemini observation';
   for(const [name,part] of [[observationHeader,observation],['Original recommendation',recommendation],['First step',result.after&&result.instruction],['Preserve',result.protect],['Change',result.after||result.intentRule?'':result.change],['Check',result.action&&!result.override?result.check:''],['For a later revision',result.after]]){
     if(!part)continue;
     const p=document.createElement('p'),label=document.createElement('b');
     p.className=['Preserve','Change','Check'].includes(name)?'fine feedback-line':'fine feedback-observation';label.textContent=name+' ';
     const display=result.source==='Gemini'&&['Change','Check'].includes(name)&&!result.text.includes(part)?reviewText(part):part;
     p.append(label,document.createTextNode(display));roles.append(p);
   }
   if(result.action==='revise'&&result.revisedPrompt&&!result.override){
     const label=document.createElement('label'),box=document.createElement('input'),prompt=document.createElement('span');
     box.type='checkbox';box.id='useRevisionPrompt';label.className='observation';
     prompt.textContent='Review this prompt in the editor with the draft’s original guide, reference and settings. '+result.revisedPrompt;
     label.append(box,prompt);roles.append(label);
   }
   const specific=!result.override&&result.action==='region'&&result.focus==='color';
   reason.textContent=
    specific?(tonalRequest(result.change||result.text)?
    'Use Lightness and color to adjust the selected area without rendering a new composition.':
    'Use Color accents to preview a color within a selection. Saving creates a separate draft.'):result.source==='Gemini'?reviewText(result.reason):result.reason;
   el.querySelector('[role=alert]').textContent='';
 }
 note.oninput=()=>{
   const hadReview=!!reviewed;
   reviewed=null;
   const suggestion=revisionSuggestion(note.value,context);
   select.value=suggestion.balance?'balance':available.has(suggestion.action)?suggestion.action:'';
   refresh();
   if(hadReview&&note.value.trim())el.querySelector('#feedbackOrigin').textContent='Workbench recommendation for the revised note';
 };
 select.onchange=refresh;
 note.oninput();note.focus();
 return el;
}

// Flag wording only. A missing location in a prompt does not prove that
// the guide is wrong, and a negative constraint is never a placement order.
const corners = [
  ['upper left', /左上|\b(?:upper|top)[\s‐‑–-]*left\b/i],
  ['upper right', /右上|\b(?:upper|top)[\s‐‑–-]*right\b/i],
  ['lower left', /左下|\b(?:lower|bottom)[\s‐‑–-]*left\b/i],
  ['lower right', /右下|\b(?:lower|bottom)[\s‐‑–-]*right\b/i]
];
// Review the proposed words against a stated constraint. A line may cross
// open space intentionally, so flag the tension without rewriting the prompt.
export function centerReview(note='',prompt=''){
 const preserve=String(note).toLowerCase().split(/[.;!?\n]/).some(s=>
  !/\b(?:no longer|don't|do not|not to|never|rather than|tired of|dislike|lose|fill|close)\b/.test(s)&&
  /\b(?:(?:leave|keep|hold|open up|clear|protect|free up|preserve|want|need|open)\b[^,]{0,15}(?:cent(?:er|re)|middle)\b[^,]{0,19}\b(?:open|free|clear|empty|quiet|uncluttered|untouched)|(?:clear|open|empty|uncluttered|quiet|bare) (?:cent(?:er|re)|middle)|(?:open up|clear|free up|empty|open) (?:the |that |this )?(?:middle|cent(?:er|re))|(?:space|a gap|open water|breathing room) (?:at|in|through) (?:the )?(?:middle|cent(?:er|re)))\b/.test(s));
 if(!preserve)return '';
 const clauses=String(prompt).toLowerCase().split(/[.!?;\n]|\bbut\b/).filter(s=>
   !/\b(?:avoid\w*|never|no|without|not|neither|doesn't|don't|won't|outside|clear of|except|free of)\b/.test(s));
 const middle='(?:the |an? )?(?:(?:open|bare|empty|very|exact|quiet) )?(?:cent(?:er|re)|middle)\\b';
 const action=v=>new RegExp('\\b(?:'+v+') (?:directly |right )?'+middle);
 if(clauses.some(s=>action('dominates?|fills?|occup(?:y|ies)|cover[s]?|cluster(?:s)? (?:at|in)|concentrated (?:at|in)|gather(?:s)? (?:at|in)|placed (?:at|in)').test(s)||
  /\b(?:cent(?:er|re)|middle) (?:is )?(?:dominated|covered|filled|occupied) (?:by|with)\b/.test(s)))
   return 'You asked for an open center. The prompt concentrates forms there. Check the wording before rendering.';
 if(clauses.some(s=>action('cross(?:es|ing)?|bisects?|cut(?:s|ting)? across|(?:weav(?:e|es|ing)|pass(?:es|ing)?|run(?:s|ning)?|stretch(?:es|ing)?|flow(?:s|ing)?|cut(?:s|ting)?) (?:through|across)').test(s)))
   return 'You asked for an open center. The prompt describes marks crossing it. Check whether you want those crossings.';
 return '';
}
export function locationCheck(note, prompt) {
 const missing=corners.filter(([,pattern])=>pattern.test(note||'')&&!pattern.test(prompt||'')).map(([name])=>name);
 const words=String(note||'').replace(/\b(?:vertical|horizontal) (?:exploration|approach|proposal|direction|composition|study|painting|canvas)\b|[纵横]向(?:探索|研究|提案|画幅|构图)/gi,'');
 const markers=[
   ['horizontal',/横线|水平(?:的)?(?:笔触|线条|线段)|\bhorizontal (?:black |fine |short |thin )*(?:lines?|strokes?|marks?)\b/i,/\b(?:horizontal(?:ly)?|transverse|left to right)\b|横线|水平/i],
   ['vertical',/竖线|(?:垂直|竖向|纵向)(?:的)?(?:笔触|线条|线段)|\bvertical (?:wavy |fine |bold |thick )*(?:lines?|strokes?|marks?)\b/i,/\b(?:vertical(?:ly)?|upright|top to bottom)\b|竖线|垂直/i],
 ];
 const absent=markers.filter(([,mention,match])=>mention.test(words)&&!match.test(String(prompt||'').replace(/\b(?:vertical|horizontal) (?:painting|study|canvas|exploration|composition)/gi,''))).map(([name])=>name);
 const list=a=>new Intl.ListFormat('en').format(a);
 return [centerReview(note,prompt),missing.length?'Your note mentions '+list(missing)+', but the prompt does not name '+(missing.length===1?'this area.':'these areas.'):'',
   absent.length?'Check the '+list(absent)+' marks. The prompt does not specify that orientation.':''].filter(Boolean).join(' ');
}
