// Confirm a verbal selection using visible geometry, separately from the
// model's path numbers. A tie at the requested count remains unresolved.
const numerals={'一':1,'二':2,'两':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,both:2};
function countOf(s){
 const n=s.match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(?!(?:percent|degrees|px)\b)(?:(?:broad|long|short|thin|small|fine|slanted|light|dark|upper|lower|parallel|hatching|curved|near-horizontal|curving|sweeping|very|diagonal|wavy|interior|of its|of their|of the)\s+){0,5}(?:lines?|strokes?|arcs?|marks?|dots?)\b|(\d+|[一二两三四五六七八九十]{1,3})\s*[条组个根道笔]/i);
 const num=(n?.[1]||n?.[2]||'').toLowerCase();
 return Number(num)||numerals[num]||(num&&number(num))||(/\bpair\b|一对/.test(s)?2:undefined);
}
function number(s){
 const [a,b]=s.split('十');
 if(b===undefined)return numerals[a];
 return (numerals[a]||1)*10+(numerals[b]||0);
}
// A count in a description refers to marks, not to control points, a
// percentage change or the ordinal of a path. Use it as a veto, never to
// choose arbitrary paths when more than one selection is plausible.
export function fitsMarkRequest(text,rows,w,h){
 // For a stroke selected by value, veto a model suggestion at the
 // opposite extreme. A numbered path takes precedence over this cue.
 if(rows.length&&rows.every(r=>r[0]===0)){
   const white=/\b(?:white|ivory)\s+(?:\w+ ){0,3}(?:lines?|strokes?|arcs?|marks?|curve|ribbons?)\b|白(?:色)?的?[长短粗细波浪形弯曲平行斜横竖]{0,5}(?:线|笔触|笔画)/i.test(text);
   const black=/\bblack\s+(?:\w+ ){0,3}(?:lines?|strokes?|arcs?|marks?|curve|ribbons?)\b|黑(?:色)?的?[长短粗细波浪形弯曲平行斜横竖]{0,5}(?:线|笔触|笔画)/i.test(text);
   if(white!==black&&rows.every(r=>white?r[1]<=60:r[1]>=224))return false;
 }
 const marks=[...text.matchAll(/\b(one|both|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(?:(?:thin|thick|narrow|broad|short|long|fine|white|black|light|dark|parallel|curved|diagonal|slanted|hatching|wavy|horizontal|vertical)\s+){0,5}(?:lines?|strokes?|arcs?|marks?)\b|(?<![第\d])(\d+|[一二两三四五六七八九十]{1,3})\s*(?:条|道|根|笔)(?:[深浅明暗白黑长短粗细色的斜横竖垂直水平波浪形平行曲弯排]{0,9})(?:线|笔触|笔画)/gi)];
 if(!marks.length)return true;
 if(marks.length!==1)return false;
 const [[phrase,en,zh]]=marks;
 const n=Number(en||zh)||numerals[en?.toLowerCase()]||(zh&&number(zh));
 if(!n||n!==rows.length||rows.some(r=>r[0]!==0))return false;
 const x=/\bhorizontal\b|横线|水平/i.test(phrase),y=/\bvertical\b|竖线|垂直/i.test(phrase);
 if(x===y)return true;
 return rows.every(([, , ,l,t,r,b])=>x?(r-l)*w>(b-t)*h:(r-l)*w<(b-t)*h);
}

export const amounts=text=>text.replace(/百分之([一二三四五六七八九十]{1,3})/g,(_,n)=>number(n)+'%')
 .replace(/([二三四五六七八九])分之([一二三四五六七八])/gu,(_,a,b)=>String(100*number(b)/number(a))+'%')
 .replace(/\b(?:one[ -]third|a third)\b/gi,'33.3333333333%');
function rank(items,n,value,tolerance){
 const by=[...items].sort((a,b)=>value(b)-value(a));
 if(by.length>n&&value(by[n-1])-value(by[n])<=tolerance)return [];
 return by.slice(0,n);
}
// Resolve only counted, visually separable groups. Grayscale and geometry
// suggest paths in the guide. They cannot identify the objects in the
// painting with certainty, so the artist must confirm the selection.
export function inferredSelection(text,rows){
 const note=text.toLowerCase();
 const pale=/\b(?:white|ivory|bright|pale)\s+(?:painted |small )?(?:shapes?|forms?|spots?|blossoms?|flowers?|petals?|dis[ck]s?|patches?)\b|(?:白|亮|浅色)(?:色|色的|的)?(?:小)?(?:花|形状|斑点|圆点|圆形|色块|块)/.test(note);
 const dark=/\b(?:black|dark)\s+(?:shapes?|forms?|spots?|blossoms?|flowers?|petals?|dis[ck]s?|patches?)\b|(?:黑|深)(?:色|色的|的)?(?:花|形状|斑点|圆点|圆形|色块)/.test(note);
 const upright=/\b(?:trunks?|poles?|masts?|posts?|uprights?|upright strokes?|vertical (?:lines?|strokes?))\b|树干|船桅|桅杆|立柱|竖线|垂直线/.test(note);
 if([pale,dark,upright].filter(Boolean).length!==1)return;
 // Ignore motion words when establishing the position before a move.
 const subject=note.replace(/(?:往|向|移到|移至)[左右上下]|\b(?:to (?:the )?|towards? (?:the )?)(?:right|left)\b|\b(?:left|right)(?:wards?)? (?=by \d|\d)/g,'');
 const left=/\b(?:leftmost|(?:on |at |in )?(?:the |far )?left)\b|左(?:侧|边|上|下)|最左|靠左/.test(subject);
 const right=/\b(?:rightmost|(?:on |at |in )?(?:the |far )?right)\b|右(?:侧|边|上|下)|最右|靠右/.test(subject);
 const top=/\b(?:topmost|uppermost|top|upper|highest)\b|最高|最上|上方|[左右]上/.test(subject);
 const bottom=/\b(?:bottommost|lowermost|bottom|lower|lowest)\b|最低|最下|下方|[左右]下/.test(subject);
 if(left&&right||top&&bottom||!left&&!right&&!top&&!bottom)return;
 const nums=[...note.matchAll(/\b(one|two|both|three|four|five|six|seven|eight|nine|ten|\d+)\s+(?:(?:tall|thin|thick|small|big|leftmost|rightmost|white|ivory|black|dark|pale|bright|upright|vertical|tree|slender|short|long|highest|lowest|smallest)\s+){0,6}(?:trunks?|poles?|masts?|posts?|uprights?|lines?|strokes?|shapes?|forms?|spots?|blossoms?|flowers?|petals?|dis[ck]s?|patches?)\b|([一二两三四五六七八九十]{1,3}|\d{1,2})\s*(?:个|道|棵|根|枝|支|朵|瓣|片|条|块|座)/g)];
 const counts=new Set(nums.map(([,a,b])=>Number(a||b)||numerals[a]||(b&&number(b))));
 if(counts.size!==1)return;
 const [n]=counts;
 if(!n||n>24)return;
 let group=rows.map(([kind,value,weight,l,t,r,b],i)=>({id:i+1,kind,value,weight,x:(l+r)/2000,y:(t+b)/2000,dx:r-l,dy:b-t}));
 group=group.filter(q=>upright?q.kind===0&&q.weight>0&&q.dy>120&&q.dy>4*q.dx:
   q.kind===1&&(pale?q.value>=224:q.value<=60)&&q.dx*q.dy>30&&q.dx*q.dy<240000);
 if(left||right)group=group.filter(q=>left?q.x<.48:q.x>.52);
 if((top||bottom)&&!/(?:lowest|highest|最上|最下|最高|最低)/.test(note))
   group=group.filter(q=>top?q.y<.48:q.y>.52);
 if(/\b(?:leftmost|rightmost)\b|最[左右]/.test(subject))group=rank(group,n,q=>left?-q.x:q.x,.035);
 if(/\b(?:uppermost|lowermost|highest|lowest|bottommost|topmost)\b|最[上下高低]/.test(subject))group=rank(group,n,q=>top?-q.y:q.y,.025);
 if(group.length!==n)return [];
 return group.map(q=>q.id);
}

// A white patch on the guide may have rendered as a dark leaf. When a
// decision refers to what the artist sees in the draft, look for nearby
// evidence before suggesting that the numbered shape represents it.
// This is a veto on unmatched values, not a claim of object recognition.
export function visibleValue(row,pixels){
 if(!pixels||!row||row[0]!==1)return true;
 const [,value,,l,t,r,b]=row;
 if(value>60&&value<224)return true;
 const {width:w,height:h,data}=pixels;
 const pad=.024*Math.min(w,h);
 const xmin=Math.max(0,Math.floor(l*w/1000-pad)),xmax=Math.min(w,Math.ceil(r*w/1000+pad));
 const ymin=Math.max(0,Math.floor(t*h/1000-pad)),ymax=Math.min(h,Math.ceil(b*h/1000+pad));
 let count=0;
 for(let y=ymin;y<ymax;y++)for(let x=xmin;x<xmax;x++){
   const i=4*(y*w+x);
   if(data[i+3]<140)continue;
   const rgb=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
   if(value>=224?rgb>=195:rgb<=80)count++;
 }
 return count>=Math.max(3,.035*(xmax-xmin)*(ymax-ymin));
}

// A hatch is a group of nearby marks with a comparable direction,
// weight and length. A larger contour can have the same bounding angle.
// Only return a full group when it is the sole match for the count.
function hatchGroup(rows,n,w,h){
 if(n<2)return [];
 const adjacent=(a,b)=>{
   const factor=(u,v)=>Math.max(u,v)/Math.max(1e-6,Math.min(u,v));
   const distance=Math.hypot((a.u-b.u)*w,(a.v-b.v)*h)/Math.min(w,h);
   const diff=Math.abs(Math.atan2(a.dy,a.dx)-Math.atan2(b.dy,b.dx));
   return diff<.32&&factor(a.size,b.size)<1.6&&factor(a.len,b.len)<1.72&&
     Math.abs(a.value-b.value)<46&&distance<Math.max(.06,.9*Math.min(a.len,b.len));
 };
 const pending=new Set(rows),found=[];
 for(const a of pending){
   const queue=[a];pending.delete(a);
   for(const q of queue)for(const b of pending)if(adjacent(q,b)){queue.push(b);pending.delete(b)}
   if(queue.length===n)found.push(queue);
 }
 return found.length===1?found[0]:[];
}
// A band can locate short marks even when the artist has not numbered
// the paths. Use only one unambiguous band, side, tone and count. The
// artist must verify the highlighted selection against the rendered image.
export function marksByBand(text,index,w,h){
 const note=text.toLowerCase();
 const sides=[
   [/\babove (?:the |this )?(?:horizon|(?:horizontal )?(?:band|stripe))\b|(?:地平线|水平带|横带|色带)(?:的)?上方/,false,-1],
   [/\b(?:below|under) (?:the |this )?(?:horizon|(?:horizontal )?(?:band|stripe))\b|(?:地平线|水平带|横带|色带)(?:的)?下方/,false,1],
   [/\bleft of (?:the |this )?(?:vertical )?(?:band|stripe)\b|(?:竖带|色带)(?:的)?左侧/,true,-1],
   [/\bright of (?:the |this )?(?:vertical )?(?:band|stripe)\b|(?:竖带|色带)(?:的)?右侧/,true,1]
 ].filter(([expr])=>expr.test(note));
 if(!sides.length||!/\b(?:dashes|short (?:\w+ ){0,3}(?:lines|strokes|marks))\b|短(?:线|笔触|横线|竖线)/.test(note))return;
 const count=countOf(note.replace(/\b(?:white|black|pale)\b\s*/g,'').replace(/\bdashes\b/g,'marks'));
 const dark=/\b(?:black|dark)\b|黑|深色/.test(note),pale=/\b(?:white|pale|light)\b|白|浅色/.test(note);
 if(sides.length!==1||!count||count>10||dark===pale)return [];
 const [,vertical,side]=sides[0];
 const rows=index.map(([kind,value,,l,t,r,b],i)=>({
   id:i+1,kind,value,along:vertical?b-t:r-l,across:vertical?r-l:b-t,
   start:vertical?l:t,end:vertical?r:b,mid:vertical?(t+b)/2:(l+r)/2,
   span:vertical?t:l,limit:vertical?b:r
 }));
 const bands=rows.filter(q=>q.kind===1&&q.along>=600&&q.across>0&&q.across<=150);
 if(bands.length!==1)return [];
 const band=bands[0],group=rows.filter(q=>{
   const gap=side<0?band.start-q.end:q.start-band.end;
   const len=q.along*(vertical?h:w),thickness=q.across*(vertical?w:h);
   return q.kind===0&&(dark?q.value<90:q.value>185)&&q.mid>=band.span&&q.mid<=band.limit&&
     gap>0&&gap<180&&q.along<=250&&len>3*thickness;
 });
 return group.length===count?group.map(q=>q.id):[];
}

export function qualifiedMarks({text,inventory,match,width,height,plan}){
 const note=text.toLowerCase(),dot=/\b(?:bright|light|tiny|small) (?:marks|dots)\b|(?:小|亮|浅色)(?:的)?[亮白色]*[圆点]/.test(note);
 const longest=/\blong\b|长(?:横线|竖线|斜线|曲线|笔触|线)/.test(note);
 const tiny=/\b(?:small|short|tiny|brief)\b|小|短/.test(note);
 const thin=/\b(?:thinner|thinnest|thin|fine)\b|最细|细线|细的/.test(note);
 const maximum=/最高(?!处|位置|点)|最长|\b(?:tallest|longest)\b/.test(note);
 const sloped=/\b(?:slanted|oblique|diagonal|hatching)\b|斜线|排线/.test(note);
 const narrow=/最细|thinnest/.test(note);
 const across=/\bhorizontal\b|横线/.test(note);
 const arcs=/\barcs?\b|弧线/.test(note);
 const subject=dot||/\b(?:lines?|strokes?|marks?|arcs?|pair|hatching)\b|线|排线|曲线|笔触/.test(note);
 const center=/正中|中心|中央|\b(?:in|at|near) the cent(?:er|re)\b/.test(note);
 const left=/\b(?:leftmost|far left)\b|左边|最左|靠左|左侧/.test(note);
 const right=/\b(?:rightmost|far right)\b|右边|最右|靠右|右侧/.test(note);
 const top=/(?:最|偏|靠)上(?:方|面|边)?|上方|上面|\b(?:upper|top|topmost)\b/.test(note);
 const bottom=/(?:最|偏|靠)下(?:方|面|边)?|下方|下面|\b(?:lower|bottom|bottommost)\b/.test(note);
 if(!subject||!((dot&&center&&tiny)||(tiny&&(thin||right||left))||(maximum&&thin)||(narrow&&across)||(sloped&&match)||longest&&match||(tiny&&across&&top!==bottom)||sloped&&left!==right||arcs&&/upper|lower|top|bottom|上方|下方/.test(note)))return;
 if(!dot&&/(?:连同|包括).{0,12}(?:里面|内部)|\b(?:with|including|and) (?:all |its |the )*.{0,15}\b(?:interior|inside)\b/i.test(note))return;
 if(!dot&&/\b(?:and|including|with) (?:its|their|the)?\s*(?:shapes?|outlines?|contours?)\b|包括|和它的/.test(note))return;
 const n=countOf(note)||(narrow?1:undefined);
 if(!n)return;
 const d=Math.min(width,height);
 let group=inventory.map(([kind,value,weight,l,t,r,b],i)=>{
   const u=(l+r)/2000,v=(t+b)/2000,dx=(r-l)*width/1000,dy=(b-t)*height/1000;
   return {id:i+1,kind,value,size:weight*.1/d,u,v,dx,dy,len:Math.hypot(dx,dy)/d};
 }).filter(q=>q.len>0&&(dot?q.kind===1:q.kind===0)&&(!match||match(inventory[q.id-1])));
 if(center&&dot)group=group.filter(q=>Math.abs(q.u-.5)<.17&&Math.abs(q.v-.5)<.17&&q.value>150&&q.len<.07);
 if(!dot&&tiny)group=group.filter(q=>q.len<.28);
 if(!match&&bottom!==top)group=group.filter(q=>top?q.v<.48:q.v>.52);

 if(maximum&&/最高(?!处|位置|点)|\btallest\b/.test(note))group=group.filter(q=>q.dy>q.dx*3&&q.len>.4);
 if(across)group=group.filter(q=>q.dx>q.dy*3);
 if(arcs)group=group.filter(q=>plan.paths[q.id-1].length>2&&q.dy>0&&q.dx>0&&(/upper|top|上方/.test(note)?q.v<.5:q.v>.5));
 if(arcs&&group.length>n)group=rank(group,n,q=>top?-q.v:q.v,.029);
 if(sloped)group=group.filter(q=>Math.min(q.dx,q.dy)>.14*Math.max(q.dx,q.dy));
 if(/白色|纯白|\bwhite\b/.test(note))group=group.filter(q=>q.value>=229);
 if(/深色|黑色|\bdark\b/.test(note))group=group.filter(q=>q.value<105);
 if(narrow&&group.length){
   const m=Math.min(...group.map(q=>q.size));
   group=group.filter(q=>q.size<=m*1.02);
 }
 if(!match&&left!==right){
   group=group.filter(q=>left?q.u<.48:q.u>.52);
   if(/最左|最右|最外|far |leftmost|rightmost/.test(note))group=rank(group,n,q=>left?-q.u:q.u,.07);
 }
 if(group.length>n&&top!==bottom&&/最高处|最低处|最上|最下|topmost|bottommost/.test(note))group=rank(group,n,q=>top?-q.v:q.v,.015);
 if(longest&&group.length>n)group=rank(group,n,q=>q.len,.035);
 if(maximum&&group.length>n)group=rank(group,n,q=>q.len,.04);
 if(group.length>=n&&n>1&&/(?:排线|\bhatch(?:es|ing)?\b)/.test(note))group=hatchGroup(group,n,width,height);
 // A selection may have a different count or a weak spatial match. In
 // that case do not silently extend a suggested edit to unrelated forms.
 if(group.length!==n)return [];
 return group.map(q=>q.id);
}

// Propose a boundary only when the description identifies one mark or one
// complete group. Position, value and direction refer to the *old* drawing.
// The caller must still ask for explicit confirmation before applying it.
export function locatedMarks(text,inventory,width,height){
 const s=text.toLowerCase().replace(/(?:往|向|移到|移至)[左右上下]|\bto (?:the )?(?:right|left)\b|(?<!upper |lower |bottom |top |far |the |on |at )\b(?:left|right)(?:wards?)?\s+(?=by\s+\d|\d)/g,'')
    .replace(/^\s*(?:please )?lower\b/,'').replace(/(?:加粗|调粗|变粗|变细|加长|拉长|缩短|调暗|提亮)/g,'');
 if(/其中|里面|之外|除外|一深一浅|一浅一深|相交|交点|同色|穿过|之间|附近|(?<![黑白浅深])色块.{0,3}(?:的|旁)|\b(?:except|between|intersect\w*|above|below|outside|inside|of them|at the edge of)\b/i.test(s))return;
 const line=/\b(?:lines?|strokes?|arcs?|curves?|dashes|marks?|hatching)\b|[线線]|笔触|笔画/.test(s);
 const fill=/\b(?:patch(?:es)?|shape[s]?|planes?|fields?|spots?)\b|色块|色面|形状/.test(s);
 if(line===fill||/(?:这稿|刚才|上一次|之前|之中|看起来|原来的)|\b(?:seems?|previous|without|except|other|same|original)\b/.test(s))return;
 const left=/\b(?:left|leftmost)\b|最左|左(?:[上下边侧半]|面)/.test(s),right=/\b(?:right|rightmost)\b|最右|右(?:[上下边侧半]|面)/.test(s);
 const top=/\b(?:upper|top|topmost)\b|[左右]上|上方|上半/.test(s),bottom=/\b(?:lower|bottom|bottommost)\b|[左右]下|下方|下半/.test(s);
 if(left&&right||top&&bottom||!left&&!right&&!top&&!bottom)return;
 const light=/\b(?:pale|light|white|ivory)\b|白|浅色/.test(s),dark=/\b(?:dark|black)\b|黑|深色/.test(s);
 if(light&&dark)return;
 const horizontal=/\bhorizontal\b|水平|横线/.test(s),vertical=/\bvertical\b|竖线|垂直/.test(s);
 if(horizontal&&vertical)return;
 const small=/\b(?:short|small|tiny)\b|小|短/.test(s),long=/\b(?:long|tall)\b|长(?:[黑白]|笔触|[斜竖横]?线)/.test(s);
 const thick=/\b(?:thick|heavy|broad)\b|粗/.test(s),thin=/\b(?:thin|fine)\b|细/.test(s);
 const parallel=/\bparallel\b|平行/.test(s);
 if(!light&&!dark&&!horizontal&&!vertical&&!parallel&&!thick&&!thin)return;
 if(!light&&!dark&&/\b(?:red|blue|pink|green|yellow|teal|orange|purple)\b|[红蓝紫绿黄青粉橙]/.test(s))return;
 const counts=[...s.matchAll(/\b(one|two|both|three|four|five|six|seven|eight|nine|ten|\d+)\s+(?!(?:l\*|px|%|degrees?|percent)\b)(?=[a-z])|(\d+|[一二两三四五六七八九十]{1,3})\s*(?:个|道|根|组|支|朵|片|条|块|笔)/g)];
 if(counts.length>1)return;
 const [,eng,zh]=counts[0]||[];
 const pair=/\bpair\b|一对/.test(s);
 const n=Number(eng||zh)||numerals[eng]||(zh&&number(zh))||(pair?2:
    /\b(?:line|stroke|curve|arc|mark|shape|patch|plane|spot)\b|那[条根个块]|这[条根个块]|根|那条|的(?:黑|白|浅色|深色)色?块/.test(s)?1:0);
 if(!n||n>20||/一组|一排/.test(s))return;
 const d=Math.min(width,height);
 let candidates=inventory.map(([kind,value,weight,l,t,r,b],i)=>{
   const dx=(r-l)*width/1000,dy=(b-t)*height/1000;
   return {id:i+1,kind,value,size:weight*.1/d,u:(l+r)/2000,v:(t+b)/2000,dx,dy,len:Math.hypot(dx,dy)/d};
 }).filter(q=>q.kind===Number(fill)&&q.len>0&&
    (!left||q.u<.49)&&(!right||q.u>.51)&&(!top||q.v<.49)&&(!bottom||q.v>.51)&&
    (!light||q.value>=185)&&(!dark||q.value<=100)&&
    (!horizontal||q.dx>q.dy*8)&&(!vertical||q.dy>q.dx*8)&&
    (!thick||q.size>=.009)&&(!thin||q.size<=.013)&&
    (!long||q.len>=.22)&&(!small||q.len<=.29));
 if(n>1&&(parallel||horizontal||vertical||thin||small)&&candidates.length>=n){
   const cluster=hatchGroup(candidates,n,width,height);
   if(cluster.length)candidates=cluster;
   else if(parallel)return;
 }
 if(candidates.length>n&&/最左|最右|\b(?:leftmost|rightmost|far (?:left|right))\b/.test(s))
   candidates=rank(candidates,n,q=>left?-q.u:q.u,.04);
 if(candidates.length!==n)return;
 const ids=candidates.map(q=>q.id);
 if(!fitsMarkRequest(s,ids.map(i=>inventory[i-1]),width,height))return;
 return ids.sort((a,b)=>a-b);
}
