// Describe only repeated, measured features in the selected study. These
// are cues for a composition proposal. They never modify a saved prompt,
// a previous draft, an artist's text, the color study or the render settings.
function joins(terms){
 if(terms.length<2)return terms.join('');
 return terms.length===2?terms.join(' and '):terms.slice(0,-1).join(', ')+' and '+terms.at(-1);
}
const round=x=>Math.round(x*10)/10;
const clampHue=Math.PI/180;
function hueFamily(r){
 const h=(Math.atan2(r.b,r.a)/clampHue+360)%360;
 if(h<15||h>=346)return 'rose';
 if(h<48)return 'red';
 if(h<77)return r.L<54?'brown':'orange';
 if(h<105)return r.L<65?'ochre':'yellow';
 if(h<124)return 'olive';
 if(h<165)return 'green';
 if(h<213)return 'teal';
 if(h<295)return 'blue';
 if(h<324)return 'violet';
 return 'magenta';
}
function notableFields(shapes){
 const ranked=new Map();
 for(const r of shapes){
  if(r.fine||r.area<.003||r.span<.065||r.contrast<15||r.L<19||r.L>86)continue;
  const chroma=Math.hypot(r.a,r.b);
  if(chroma<23)continue;
  const name=hueFamily(r);
  ranked.set(name,(ranked.get(name)||0)+r.area*chroma*Math.min(1,r.contrast/32));
 }
 const best=[...ranked.entries()].sort((a,b)=>b[1]-a[1]);
 return best.filter(([k,v])=>v>.38&&v>best[0][1]*.38).slice(0,2).map(([name])=>name);
}
const protectedTone=t=>String(t).replace(/\b(?:without (?:losing|changing|weakening|altering)|(?:do not|don't|never) (?:lose|weaken|alter|change)|keep|retain|preserve) (?:the |my |its |our |original |current |existing )*(?:contrast|character|balance|visual (?:identity|language)|palette|colou?rs?|values?|tones?|rhythm|shapes?|line\s*work|lines?)\b/gi,'');
const prohibit=/\b(?:erase|delete|avoid|omit|remove|eliminate|no|without|lose|leave out|except|only|suppress|mute|less contrast|low[ -]contrast|lower|soft(?:en|er)?|subdue|fade|lighten|darken|monochrom\w*|gr[ea]yscale|palette|colou?r\w*|saturat\w*|complementary|negative|lighter|darker|brighter|paler|turn|instead|replace|limit|change the (?:value|line|tone)|reduce)\b|简化|减少|修改|去掉|删除|仅|色彩|明度|降低|弱化|模糊|只保留/i;
export function tonalCues(scan,opts,notes=[]){
 if(!opts.structural||opts.minimal||opts.policy!=='preserve'||notes.filter(Boolean).some(t=>prohibit.test(protectedTone(t))))return null;
 const shapes=scan.regions.regions;
 const marks=shapes.filter(r=>r.fine&&r.contrast>=22&&r.area>=.00055&&r.span>.057&&r.compact<.6);
 // Require independent observations of both extremes, away from cut edges.
 const high=marks.filter(r=>r.L>=83&&Math.hypot(r.a,r.b)<20);
 const low=marks.filter(r=>r.L<=31);
 if(high.length<3||low.length<3)return null;
 const sum=(a,fn)=>a.reduce((z,r)=>z+fn(r)*r.area,0)/a.reduce((z,r)=>z+r.area,0);
 const lab=a=>['L','a','b'].map(k=>round(sum(a,r=>r[k])));
 const light=lab(high),dark=lab(low);
 const white=light[2]>=6?'bright ivory':'white';
 const ink=dark[1]>3&&dark[2]>3?'dark brown':dark[0]<18?'near-black':'dark';
 const fields=notableFields(shapes);
 const tones=white+' strokes and '+ink+' lines';
 const cue=tones.charAt(0).toUpperCase()+tones.slice(1)+' in strong contrast'+(fields.length?', with distinct '+joins(fields)+' shapes':'')+'.';
 return {cue,light,dark,fields,high:high.length,low:low.length};
}
export function cueForReading(scan,opts,userText){
 const data=tonalCues(scan,opts,[userText]);
 if(!data)return '';
 return 'Verify and describe in each prompt. '+data.cue;
}

