// Decode the studio's absolute path format into editable normalized points.
// Only numeric points and generated gray colors leave this module.
const MAX_PATHS=64, MAX_POINTS=125, TAU=2*Math.PI;
const fields={M:2,L:2,Q:4,T:2,C:6,A:7,Z:0};
const same=(a,b)=>Math.abs(a[0]-b[0])<1e-8&&Math.abs(a[1]-b[1])<1e-8;
const lerp=([x,y],[u,v],t=.5)=>[x+(u-x)*t,y+(v-y)*t];
function check(valid){
  if(!valid)throw Error('The drawing contains an invalid or oversized path. The current guide is unchanged.');
}
function gray(n){
  check(Number.isInteger(n)&&n>=0&&n<=255);
  return '#'+n.toString(16).padStart(2,'0').repeat(3);
}

function decode(text,width,height,solid){
  check(typeof text==='string'&&text.length<=5000);
  const tokens=text.match(/[MLQCTAZ]|[-+]?(?:\d+(?:\.\d+)?|\.\d+)/g);
  check(tokens&&tokens.length<=1024&&tokens[0]==='M'&&
    tokens.join('')===text.replace(/[ ,\n\r\t]/g,'')&&
    !/(?:,\s*(?:,|[A-Z]|$)|[A-Z]\s*,|\.\d*\.)/.test(text));
  const paths=[];
  let index=0,op='',start=null,current,reflected,segments=[];
  function finish(closed){
    check(start&&segments.length&&(!solid||closed));
    paths.push({start,segments,closed});
    start=null;segments=[];op='';reflected=null;
  }
  while(index<tokens.length){
    if(Object.hasOwn(fields,tokens[index]))op=tokens[index++];
    check(op&&(op==='M'||start));
    if(op==='Z'){finish(true);continue}
    const count=fields[op],raw=tokens.slice(index,index+count),v=raw.map(Number);
    index+=count;
    check(raw.length===count&&raw.every(s=>s.length<=14)&&v.every(Number.isFinite));
    if(op==='A'){
      check(v[0]>0&&v[1]>0&&v[0]<=2*width&&v[1]<=2*height&&Math.abs(v[2])<=360);
      check(/^[01]$/.test(raw[3])&&/^[01]$/.test(raw[4]));
    }
    for(let j=op==='A'?5:0;j<count;j+=2){
      const margin = j === count-2 ? .15 : .3;
      check(v[j]>=-margin*width&&v[j]<=(1+margin)*width&&
            v[j+1]>=-margin*height&&v[j+1]<=(1+margin)*height);
    }
    const end=v.slice(-2);
    if(op==='M'){
      if(start)finish(false);
      start=current=end;op='L';continue;
    }
    const control=op==='Q'?v.slice(0,2):op==='T'?reflected||current:null;
    if(op==='A')segments.push({arc:v});
    else segments.push({points:control?[current,control,end]:
      op==='C'?[current,v.slice(0,2),v.slice(2,4),end]:[current,end]});
    reflected=control?[2*end[0]-control[0],2*end[1]-control[1]]:null;
    current=end;
    check(segments.length<=MAX_POINTS);
  }
  if(start)finish(false);
  return paths;
}

// Subdivide by the distance of the control polygon from its chord. Sampling
// adaptive to curvature preserves the endpoints and avoids rounding corners.
function bezier(points,tolerance,append,depth=0){
  const a=points[0],b=points.at(-1),dx=b[0]-a[0],dy=b[1]-a[1],len2=dx*dx+dy*dy;
  const flat=points.slice(1,-1).every(([x,y])=>{
    const t=len2?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/len2)):0;
    return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<=tolerance;
  });
  if(flat){append(b);return}
  check(depth<12);
  const left=[a],right=[b];
  while(points.length>1){
    points=points.slice(1).map((q,i)=>lerp(points[i],q));
    left.push(points[0]);right.unshift(points.at(-1));
  }
  bezier(left,tolerance,append,depth+1);
  bezier(right,tolerance,append,depth+1);
}

// SVG endpoint-to-center ellipse conversion, in pixels before normalization.
function arc([x,y],args,tolerance,append){
  let [rx,ry,degrees,large,sweep,u,v]=args;
  if(same([x,y],[u,v]))return;
  const angle=degrees*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const px=(c*(x-u)+s*(y-v))/2,py=(c*(y-v)-s*(x-u))/2;
  const scale=Math.max(1,Math.hypot(px/rx,py/ry));
  rx*=scale;ry*=scale;
  const ax=px/rx,ay=py/ry,d=ax*ax+ay*ay;
  const k=(large===sweep?-1:1)*Math.sqrt(Math.max(0,(1-d)/d));
  const cx=k*rx*ay,cy=-k*ry*ax;
  const start=Math.atan2((py-cy)/ry,(px-cx)/rx);
  let delta=Math.atan2((-py-cy)/ry,(-px-cx)/rx)-start;
  if(sweep&&delta<0)delta+=TAU;
  if(!sweep&&delta>0)delta-=TAU;
  const step=2*Math.acos(Math.max(0,1-tolerance/Math.max(rx,ry)));
  const n=Math.ceil(Math.abs(delta)/Math.min(Math.PI/5,step));
  check(Number.isFinite(n)&&n<=512);
  for(let j=1;j<n;j++){
    const t=start+delta*j/n,a=cx+rx*Math.cos(t),b=cy+ry*Math.sin(t);
    append([(x+u)/2+c*a-s*b,(y+v)/2+s*a+c*b]);
  }
  append([u,v]);
}

// Clip the sampled geometry, not the control points. A stroke that leaves
// and re-enters the canvas must not acquire a connector along the margin.
const edges=[[0,0,1],[0,1,-1],[1,0,1],[1,1,-1]];
function clip(points,solid,closed){
  const inside=p=>p[0]>=0&&p[0]<=1&&p[1]>=0&&p[1]<=1;
  if(points.every(inside))return [{points,closed}];
  if(solid){
    for(const [axis,bound,sign] of edges){
      const out=[];
      let a=points.at(-1);
      for(const b of points){
        const i=(a[axis]-bound)*sign>=0,j=(b[axis]-bound)*sign>=0;
        if(i!==j)out.push(lerp(a,b,(bound-a[axis])/(b[axis]-a[axis])));
        if(j)out.push(b);
        a=b;
      }
      points=out;
    }
    return [{points,closed:true}];
  }
  const parts=[];
  if(closed)points.push(points[0]);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    let lo=0,hi=1;
    for(const [axis,bound,sign] of edges){
      const x=(a[axis]-bound)*sign,y=(b[axis]-bound)*sign;
      if(x<0&&y<0){hi=-1;break}
      if(x<0)lo=Math.max(lo,x/(x-y));
      else if(y<0)hi=Math.min(hi,x/(x-y));
    }
    if(hi<=lo)continue;
    const p=lerp(a,b,lo),q=lerp(a,b,hi),last=parts.at(-1)?.points;
    if(last&&same(last.at(-1),p))last.push(q);
    else parts.push({points:[p,q],closed:false});
  }
  return parts;
}

function sample(shape,width,height,solid){
  const {start,segments,closed}=shape;
  for(const tolerance of [.25,.5,1,1.5]){
    const curve=[start];
    const append=p=>{
      check(curve.length<2048&&p.every(Number.isFinite)&&
            p[0]>=-.3*width&&p[0]<=1.3*width&&p[1]>=-.3*height&&p[1]<=1.3*height);
      if(!same(curve.at(-1),p))curve.push(p);
    };
    for(const segment of segments){
      if(segment.arc)arc(curve.at(-1),segment.arc,tolerance,append);
      else bezier(segment.points,tolerance,append);
    }
    if(closed&&same(curve[0],curve.at(-1)))curve.pop();
    const parts=clip(curve.map(([x,y])=>[x/width,y/height]),solid,closed);
    if(parts.every(p=>p.points.length<=MAX_POINTS))return parts;
  }
  check(false);
}

export function toEditorGuide(raw,width=512,height=896){
  check([width,height].every(n=>Number.isSafeInteger(n)&&n>0&&n<=4096));
  check(Array.isArray(raw?.paths)&&raw.paths.length>0&&raw.paths.length<=MAX_PATHS);
  const ground=gray(raw.bg),paths=[],styles=[];
  let length=0;
  for(const row of raw.paths){
    check(Array.isArray(row)&&row.length===3&&typeof row[2]==='string');
    const [shade,weight,text]=row,tone=gray(shade),solid=weight===0;
    length+=text.length;
    check(length<=48000&&Number.isFinite(weight)&&(solid||weight>=1)&&weight<=32);
    for(const shape of decode(text,width,height,solid)){
      const parts=sample(shape,width,height,solid);
      check(parts.length>0);
      for(const {points,closed} of parts){
        const path=[];
        for(const point of points){
          const p=point.map(n=>Math.max(0,Math.min(1,n)));
          if(!path.length||!same(p,path.at(-1)))path.push(p);
        }
        if(closed&&path.length>1&&same(path[0],path.at(-1)))path.pop();
        check(paths.length<MAX_PATHS&&path.length>=(closed?3:2)&&path.length<=MAX_POINTS);
        if(closed){
          const [[x,y],[u,v]]=path;
          check(path.some(([a,b])=>Math.abs((u-x)*(b-y)-(v-y)*(a-x))>1e-9));
        }
        paths.push(path);
        styles.push({closed,fill:solid?tone:null,stroke:tone,width:weight,smooth:false});
      }
    }
  }
  check(paths.length>0);
  return {ground,paths,styles};
}
