// A bounded vocabulary for the browser's first four sketches. Match the
// entire request. Never carry an unrecognized instruction into a render.
const actions={
  open:'leave more space in the center',
  wide:'increase the spacing between lines',
  tight:'bring the lines closer together',
  small:'reduce the scale of the composition',
  large:'enlarge the composition',
  left:'shift the composition to the left',
  right:'shift the composition to the right',
  up:'move the composition up',
  down:'move the composition down'
};
export const instructionLabel=key=>Object.hasOwn(actions,key)?actions[key]:'';
export function layoutInstruction(input){
 const text=String(input||'').trim().toLowerCase().replace(/[.?!]+$/,'').replace(/\s+/g,' ')
    .replace(/^(?:(?:could|can|would) you |i(?:(?:'d|’d| would) like| want) (?:to )?)?(?:please )?/,'')
    .replace(/,? please$/,'').replace(/\b(?:a little|a bit|slightly) /g,'').replace(/\bcentre\b/g,'center').replace(/\bmiddle\b/g,'center')
    .replace(/\b(?:all )?(?:the |my |these )?(?:main |whole |entire )?(?:shapes|forms|lines|elements|groups|marks|composition|layout|linework|drawing|sketch|everything|them|it)\b/g,'forms');
 if(!input?.trim())return '';
 if(/^(?:(?:the )?center (?:is|feels|looks|seems) too (?:crowded|busy|dense|tight)|(?:the )?center (?:to (?:be|feel) |needs )(?:more (?:space|room)|(?:more )?open))$/.test(text))return 'open';
 if(/^(?:forms (?:(?:are|feel|seem|look) too (?:close(?: together)?|crowded|tight)|(?:to be )?(?:further|farther) apart)|(?:give|leave) forms more (?:breathing )?(?:room|space)|space out forms)$/.test(text))return 'wide';
 if(/^(?:forms (?:(?:are|feel|seem|look) too far apart|(?:to be )?closer(?: together)?))$/.test(text))return 'tight';
 if(/^(?:(?:leave|keep|make) (?:the )?center (?:more )?(?:open|clear|empty)|open (?:up )?(?:the )?center|(?:(?:leave|add|create|give|allow|make|use) )?(?:more |some |more negative )?(?:space|room) (?:in|at|around|near) (?:the )?center|give (?:the )?center (?:some |more )?(?:breathing )?(?:room|space))$/.test(text))return 'open';
 if(/^(?:(?:widen|open up|increase|expand) (?:the )?(?:spacing|distance|space|gaps?|intervals?)(?: between forms)?|(?:(?:leave|add|allow|create|give|put) )?more (?:space|room) between forms|(?:move|space|spread|push) forms (?:further |farther |more )?(?:out|apart)|spread out forms|separate forms)$/.test(text))return 'wide';
 if(/^(?:(?:bring|move|pull|place|group) forms (?:closer(?: together)?|together)|(?:reduce|narrow|decrease|close) (?:the )?(?:spacing|distance|space|gaps?|intervals?)(?: between forms)?|(?:leave )?less (?:space|room) between forms)$/.test(text))return 'tight';
 if(/^(?:(?:make|draw) forms smaller|(?:shrink|reduce|scale down) forms|scale forms down)$/.test(text))return 'small';
 if(/^(?:(?:make|draw) forms (?:larger|bigger)|(?:enlarge|expand|scale up) forms|scale forms up)$/.test(text))return 'large';
 const shift=text.match(/^(?:move|shift|push|slide|place) (?:forms )?(?:(?:to|toward|towards) (?:the )?)?(left|right|up|down|higher|lower|upward|downward|upwards|downwards)(?: side)?$/);
 if(shift)return shift[1].startsWith('up')||shift[1]==='higher'?'up':shift[1].startsWith('down')||shift[1]==='lower'?'down':shift[1];
 return 'note';
}

// Position is normalized per painting. Spacing acts perpendicular to each
// stroke's main axis, preserving long lines and the order of their points.
function profile(points){
 const span=k=>Math.max(...points.map(q=>q[k]))-Math.min(...points.map(q=>q[k]));
 const axis=span(0)>span(1)?1:0;
 const mid=points.reduce((sum,q)=>sum+q[axis],0)/points.length;
 return {axis,mid};
}
function adjustLines(paths,action){
 const profiles=paths.map(profile);
 return paths.map((points,i)=>{
   const {axis,mid}=profiles[i];
   const parallel=profiles.filter(p=>p.axis===axis);
   const center=parallel.reduce((sum,p)=>sum+p.mid,0)/parallel.length;
   const side=mid===center&&parallel.length>1?
     Math.sign(parallel.indexOf(profiles[i])-(parallel.length-1)/2):Math.sign(mid-center);
   return changePath(points,action,axis,mid,side);
 });
}
function changePath(points,action,axis,mid,side){
 const edge=mid<.5?Math.max(...points.map(q=>q[axis])):1-Math.min(...points.map(q=>q[axis]));
 const push=Math.min(.75,.38/Math.max(.01,edge));
 const expand=t=>t-.108*Math.sin(2*Math.PI*t);
 return points.map(q=>q.map((t,k)=>{
   if(action==='small')return .5+(t-.5)*.73;
   if(action==='large')return expand(t);
   if((action==='left'&&k===0)||(action==='up'&&k===1))return t*.78;
   if((action==='right'&&k===0)||(action==='down'&&k===1))return .22+t*.78;
   if(k!==axis)return t;
   if(action==='open')return mid<.5?t*push:1-(1-t)*push;
   if(action==='wide')return side<0?t*.72:side>0?.28+t*.72:t;
   if(action==='tight')return .5+(t-.5)*.62;
   return t;
 }));
}
export function applyLayout(set,action){
 if(!action)return set;
 const label=instructionLabel(action);
 if(!label)return {...set,layoutAction:'note',reading:set.reading+' The instructions were recorded as a note. The browser did not apply them to the sketches.'};
 return {...set,layoutAction:action,reading:set.reading+' All four sketches were adjusted to '+label+'.',
   plans:set.plans.map(p=>({...p,paths:adjustLines(p.paths,action),
     prompt:label[0].toUpperCase()+label.slice(1)+'. '+p.prompt}))};
}
