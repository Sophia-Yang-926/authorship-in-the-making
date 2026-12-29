// A control drawing describes the artist's intention, not a segmentation of
// generated paint. Project it onto the draft and require a visual check.
import {deferredIntent,protectPairValue} from './intent-limits.mjs';
import {indexGuide} from './guide-operations.mjs?v=research9-wb23';
import {pairedMarks,guideMask} from './regional-plan.mjs?v=research13-wb23';
import {readArea,areaName} from './local-balance.mjs?v=research13-wb23';
import {adjustRegion,colorPlate} from './regional-color.mjs?v=research9-wb23';

function location(text,x,y){
 const corners=Array.from(text.matchAll(/\b(upper|lower|top|bottom)[ -](left|right)\b/g));
 if(corners.length)return corners.some(([,v,h])=>(h==='right'?x>2/3:x<1/3)&&(/upper|top/.test(v)?y<1/3:y>2/3));
 if(/\b(left|right)(?: side| hand)? (?:pair|group|cluster)\b|\bon the (?:left|right)\b/.test(text))return /\bleft\b/.test(text)?x<1/3:x>2/3;
 if(/\b(top|upper|bottom|lower) (?:pair|group|cluster)\b/.test(text))return /\b(top|upper)\b/.test(text)?y<1/3:y>2/3;
 if(/\b(central|cent(?:er|re)|middle) (?:pair|group|cluster)\b/.test(text))return Math.abs(x-.5)<=1/6&&Math.abs(y-.5)<=1/6;
 return true;
}
const manual='The drawing does not identify one clear set of paired marks for this request. Select the area on the draft, or specify which pair to review.';
export function pairedIntent(text,d){
 text=String(text||'').toLowerCase().replace(/[’‘]/g,"'");
 if(deferredIntent(text)||protectPairValue(text))return;
 if(!/\bpairs?\b/.test(text)||!/\b(?:drawing|sketch|guide|linework|as i drew)\b/.test(text))return;
 const active=text.split(/[.;!?]|\b(?:but|without|rather than|instead of|and (?:keep|leave|preserve|protect))\b/).filter(s=>! /^(?:please )?(?:protect|keep|preserve|leave|avoid|don't|do not|never|i like)\b/.test(s.trim())).join(' ');
 const light=/\b(?:pale|white|light(?:er)?|bright(?:er)?) (?:side|one|member|part|partner|mark|stroke|line|path|band|stem|edge|ribbon|curve|arc)s?\b/.test(active);
 const dark=/\b(?:dark(?:er)?|deep(?:er)?|black) (?:side|one|member|part|partner|mark|stroke|line|path|band|stem|edge|ribbon|curve|arc)s?\b/.test(active);
 const redraw=/\b(?:repaint|redraw|re-render|regenerate|replace the texture)\b/.test(active);
 if(light===dark||!redraw&&!/\b(?:lighten|brighten|darken|restore|reverse[ds]?|swapped|backward[s]?|too (?:dark|pale|light|bright)|came out (?:dark|pale|light|bright)|bring back|lost (?:its|their) (?:light|value)|make .{1,34}(?:lighter|darker))\b/.test(active))return;
 if(/\b(?:bend|stretch|move|shift|separate|rotate|resize|extend|lengthen|erase|delete|remove|raise|lower by|hue|saturation|chroma|contrast control|test the settings|change the guidance)\b|#[a-f0-9]|\d/i.test(active)||
    !redraw&&(light?/\b(?:darken|too (?:pale|light|bright)|make .{0,34}darker)\b/:/\b(?:lighten|brighten|too dark|make .{0,34}lighter)\b/).test(active))return;
 const unsure={manual:true,redraw,reason:manual};
 if(/\b(?:except|apart from|other than|but not|unless|all but|nearest|farther|second|first|last|next to|behind|ahead of)\b/.test(text)||
   /\b(?:protect|leave|keep|don't|do not|preserve)\b[^.;]{0,28}\b(?:top|upper|lower|bottom|left|right|central)\b/.test(text))return unsure;
 if(/\b(?:nearest|furthest|close to|beside|near|along|towards?) (?:the )?(?:edge|border|frame|side|corner|bottom edge|top edge)\b|\b(?:some|several|another|those) (?:of (?:these|the) )?pairs\b/.test(text))return unsure;
 const {plan,map,record}=d,w=map?.width,h=map?.height;
 if(!w||!h||!plan||record?.edgeSource==='reference'||record?.controlNetActive===false)return unsure;
 const index=indexGuide(plan);if(!index)return unsure;
 const all=pairedMarks(plan,index.map((_,i)=>i+1),w,h);
 const pairs=[];
 for(const [a,b] of all){
   const p=index[a-1],q=index[b-1];
   const x=(p[3]+p[5]+q[3]+q[5])/4000,y=(p[4]+p[6]+q[4]+q[6])/4000;
   if(!location(text,x,y))continue;
   if(Math.abs(p[1]-q[1])<64)return unsure;
   const [id,other]=(p[1]>q[1])===light?[a,b]:[b,a];
   pairs.push({id,other,where:areaName(x,y)});
 }
 if(!pairs.length||pairs.length>8||pairs.length>1&&!/\b(?:each|every|both|all|pairs)\b/.test(text)||/\bboth pairs\b/.test(text)&&pairs.length!==2)return unsure;
 const requested=Array.from(text.matchAll(/\b(one|a|this|two|three|four|five|six|seven|eight) (?:specific |single )?pairs?\b/g),m=>({one:1,a:1,this:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8})[m[1]]);
 if(requested.some(n=>n!==pairs.length))return unsure;
 const ids=pairs.map(p=>p.id),blocked=pairs.map(p=>p.other);
 const tone=light?'lighter':'darker',unit=ids.length===1?'one pair':ids.length+' pairs';
 const reason='The drawing shows '+unit+'. Check where the '+tone+' '+(ids.length===1?'stroke falls':'strokes fall')+' on the draft. '+(redraw?'The selection protects the corresponding partners.':'Compare the values before changing the drawing.');
 return {redraw,reason,proposal:{kind:'guide',prior:[],groups:[],stage:'description',precise:true,ids,blocked,
    explanation:'Pink follows the '+tone+' '+(ids.length===1?'path':'paths')+' in the drawing. The rendered paint may have shifted.'},
   balance:redraw?null:{axis:'lightness',direction:light?1:-1,pairs}};
}

// Compare only opaque, sufficiently covered samples. Do not infer a new
// objective from a hand-modified mask or from a different saved selection.
export function pairedPreview(before,plate,bits,goal,plan,fromGuide){
 const area=readArea(before,plate,bits);
 if(area.error)return area;
 const manual=error=>({...area,error});
 if(!fromGuide)return manual('This selection differs from the paired paths. Adjust the sliders manually, or choose Follow paths to compare the pairs.');
 const {width:w,height:h}=plate,{pairs,direction:dir}=goal;
 const grids=[];
 for(const {id,other,where} of pairs){
   const first=guideMask({ids:[id],padding:0},plan,null,w,h),second=guideMask({ids:[other],padding:0},plan,null,w,h);
   const left=[],right=[];
   for(let i=0;i<bits.length;i++){
     if(before.data[4*i+3]<250)continue;
     if(first[i]>=128&&bits[i]>=128&&!second[i])left.push(i);
     if(second[i]>=128&&!bits[i]&&!first[i])right.push(i);
   }
   if(left.length<15||right.length<15)return manual('Too few nonoverlapping pixels are available. Compare the marks visually or adjust them manually.');
   grids.push({id,other,where,left,right});
 }
 const mean=(v,idx)=>idx.reduce((s,i)=>s+v[3*i],0)/idx.length;
 const rows=grids.map(({id,other,where,left,right})=>{
   const a=mean(plate.values,left),b=mean(plate.values,right);
   return {id,other,where,a,b,gap:dir*(b-a)};
 });
 const method='Mean L* on the projected paths, selected path first. '+rows.map(r=>'Paths '+r.id+' and '+r.other+' ('+r.where+'), '+r.a.toFixed(1)+' and '+r.b.toFixed(1)+'.').join(' ')+
 ' The measurements use nonoverlapping parts of the drawing projected onto the draft. Verify their alignment visually.';
 const n=rows.length;
 if(rows.some(r=>r.gap<=1)){
   const mixed=rows.some(r=>r.gap>1);
   return {...area,method,error:mixed?'Only some pairs show a reversal. Review one pair at a time before adjusting.':'The projected values do not show a clear reversal. Check the alignment before making a manual change.'};
 }
 // Use a separate strength for each verified pair. The mask encodes the
 // weights, so the saved PNG and the original controls reproduce the pixels.
 // A 2 L* margin is a small trial offset, not a perceptual threshold.
 const strengths=rows.map((r,i)=>{
   const coverage=grids[i].left.reduce((t,j)=>t+bits[j]/255,0)/grids[i].left.length;
   return Math.min(30,Math.ceil((r.gap+2)/coverage));
 });
 const amount=Math.max(...strengths);
 const control={lightness:amount*dir,chroma:0,hue:0};
 const weights=new Uint8Array(bits.length);
 for(const [i,{id}] of rows.entries()){
   const line=guideMask({ids:[id],padding:0},plan,null,w,h);
   for(let j=0;j<bits.length;j++)if(bits[j]&&line[j]){
     weights[j]=Math.max(weights[j],Math.max(1,Math.round(Math.min(bits[j],line[j])*strengths[i]/amount)));
   }
 }
 for(let i=0;i<bits.length;i++)if(!!weights[i]!==!!bits[i])return manual('The mask has been edited. Review its boundary and adjust lightness manually.');
 const frame={data:new Uint8ClampedArray(before.data),width:w,height:h};
 adjustRegion(before,plate,weights,control,frame);
 const revised=colorPlate(frame);
 const proposed=grids.map(({left})=>mean(revised.values,left));
 const improved=grids.filter((_,i)=>dir*(proposed[i]-rows[i].a)>.5).length;
 if(improved<n)return {...area,method,error:'A shared adjustment has little effect on at least one pair. Check the overlay or select one pair instead.'};
 const resolved=grids.filter((_,i)=>dir*(proposed[i]-rows[i].b)>0).length;
 const label=(dir>0?'+':'−')+amount+' L*';
 const state=n===1?(resolved?'The preview restores the order of the two values.':'This adjustment narrows the difference. The order is still reversed.'):
   'The preview restores the intended order in '+resolved+' of '+n+' pairs.';
 const weighted=n>1&&new Set(strengths).size>1;
 const explanation=(n===1?'The two values are reversed':'The values are reversed in all '+n+' pairs')+' along the projected paths. '+state;
 const note=weighted?'The mask applies a different strength to each stroke. The sliders control the maximum adjustment.':'Only the selected path'+(n===1?' is':'s are')+' adjusted.';
 const detail=rows.map((r,i)=>'Path '+r.id+' at '+Math.round(strengths[i]*100/amount)+'%, mean L* '+r.a.toFixed(1)+' to '+proposed[i].toFixed(1)+'.').join(' ');
 return {...area,control,label,method:method+' Each step uses the measured reversal plus 2 L*, adjusted for edge coverage, up to 30 L*. '+detail,explanation,property:'lightness',paired:true,rows,resolved,weights,weighted,note,detail};
}

