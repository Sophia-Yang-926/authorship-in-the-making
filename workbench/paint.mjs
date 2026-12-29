// Browser study. Fit color fields to the current painting, then displace or
// reassign them along the edited paths. No text or image leaves the browser.
import {clamp} from './features.mjs';
import {lineD} from './geometry.mjs';
const mix=(a,b,t)=>a+(b-a)*t;
const reflect=t=>1-Math.abs((Math.abs(t)%2)-1);
function field(paths,vertical){
 const map=new Float32Array(241);
 for(let i=0;i<map.length;i++){
 const x=i/240;
 let val=0,wt=0;
 for(const path of paths)for(let j=1;j<path.length;j++){
 const a=path[j-1],b=path[j],key=vertical?1:0;
 const t=clamp((x-a[key])/(b[key]-a[key]||.00001)),dist=Math.abs(x-mix(a[key],b[key],t));
 const strength=1/(.004+dist*dist);
 val+=strength*mix(a[1-key],b[1-key],t);
 wt+=strength;
 }
 map[i]=val/Math.max(wt,.0001);
 }
 for(let pass=0;pass<4;pass++){const prev=map.slice();for(let i=0;i<map.length;i++){let s=0;for(let t=-6;t<=6;t++)s+=prev[clamp(i+t,0,240)];map[i]=s/13;}} return map;
}
export async function compose(im,m,plan,settings){
 const {seed,structure,reference,variation,feedback,focus}=settings;
 const canvas=document.createElement('canvas'),size=Math.min(1,1200/Math.max(im.width,im.height));
 const w=canvas.width=Math.round(im.width*size),h=canvas.height=Math.round(im.height*size);
 const g=canvas.getContext('2d',{willReadFrequently:true});
 g.drawImage(im,0,0,w,h);
 const a=g.getImageData(0,0,w,h).data,out=g.createImageData(w,h),dst=out.data;
 const ps=plan.paths,xx=field(ps,true),yy=field(ps,false),ridges=ps.map(path=>{
  const span=k=>Math.max(...path.map(p=>p[k]))-Math.min(...path.map(p=>p[k]));
  const tall=span(1)>span(0);
  return {tall,profile:field([path],tall)};
 });
 const columns=ridges.filter(p=>p.tall).length,rows=ridges.length-columns;
 const extent=k=>Math.max(...ps.flat().map(p=>p[k]))-Math.min(...ps.flat().map(p=>p[k]));
 const scaleX=clamp(1+(.63-extent(0))*structure*.82,.75,1.36);
 const scaleY=clamp(1+(.63-extent(1))*structure*.82,.75,1.36);
 const colors=m.palette.map(f=>f.rgb);
 const luminance=([r,g,b])=>.2126*r+.7152*g+.0722*b;
 const order=colors.slice().sort((a,b)=>luminance(a)-luminance(b)),ink=order[0],paper=order.at(-1);
 const saturated=colors.slice().sort((a,b)=>(Math.max(...b)-Math.min(...b))-(Math.max(...a)-Math.min(...a)))[0];
 const H=plan.direction==='H',arc=plan.form==='arcade';
 const words=(feedback||"").toLowerCase();
 const shiftLight=focus==='lighter'||/\b(pale|lighter|brighten)\b/.test(words);
 const shiftDark=focus==='darker'||/\b(darker|deeper|darken)\b/.test(words);
 const open=focus==='space'||/\b(open space|empty|open center|negative space|wider)\b/.test(words);
 const contour=focus==='line'||/\b(ink|sharper|crisp|contrast|hatching)\b/.test(words);
 const phi=((seed%777)/777)*6.28,warp=variation*.6+.12;
 let orderColors=colors.slice();if(H)orderColors=orderColors.slice().sort((x,y)=>luminance(y)-luminance(x));
 const arches=ps.map(line=>({cx:(line[0][0]+line.at(-1)[0])/2,top:Math.min(...line.map(p=>p[1])),width:Math.abs(line[0][0]-line.at(-1)[0])/2+.01,base:Math.max(line[0][1],line.at(-1)[1])}));
 const screen=(x,y)=>4*(Math.round(reflect(y)*(h-1))*w+Math.round(reflect(x)*(w-1)));
 for(let y=0;y<h;y++){
 let v=y/(h-1),sx=xx[Math.round(240*v)]-.5;
 for(let x=0;x<w;x++){
 const u=x/(w-1),i=4*(y*w+x),ix=Math.round(240*u),sy=yy[ix]-.5;
 const q=Math.sin(8*u+4*v+phi),r=Math.cos(6*v-5*u+phi);
 let X=u+(sx*structure*.86+.06*q)*warp,Y=v-(sy*structure*.77+.045*r)*warp, pigment=saturated;
 let glaze=.035+(.9-reference)*.13;
 if(H&&!arc){
 let col=0,row=0,cx=0,cy=0,distance=1;
 for(let k=0;k<ridges.length;k++){
  const {tall,profile}=ridges[k],along=tall?v:u,across=tall?u:v;
  const pos=tall?++cx/(columns+1):++cy/(rows+1);
  const locus=mix(pos,profile[Math.round(along*240)],structure)+warp*.08*(1-structure)*Math.sin(phi+along*(k+2)*2.1);
  if(across>locus){if(tall)col++;else row++}
  distance=Math.min(distance,Math.abs(across-locus));
 }
 const band=col*(rows+1)+row;
 X=reflect(u*(.84+warp*.29)+band*.31+q*.01);Y=reflect(.04+row*.19-col*.08+v*.75+r*.032);
 pigment=orderColors[band%orderColors.length];
 glaze=clamp(.69+.19*structure-.38*reference+(distance<.005?-.22:0));
 }else if(H){
 let index=0,inside=false,falloff=0;
 for(let k=0;k<ps.length;k++){
 const {cx,top,width,base}=arches[k];
 const d=Math.abs((u-cx)/width);
 if(d<1&&v>top+.19*(1-Math.sqrt(1-d*d))&&v<base){index=k+1;inside=true;falloff=d;break;}
 }
 X=reflect(u+.2*index+q*.05);Y=reflect(v*(inside?.86:.5)+index*.15+falloff*.12);
 pigment=inside?orderColors[(index+1)%orderColors.length]:paper;glaze=.37+.3*structure-.18*reference;
 }else{
 X=(X-.5)*scaleX+.5;Y=(Y-.5)*scaleY+.5;
 if(open){X=u<.5?X+.09:X-.09;Y=v<.5?Y+.06:Y-.06}
 pigment=colors[Math.min(colors.length-1,Math.floor(reflect(X+.08*r)*colors.length))];
 }
 const at=screen(X,Y);const dist=Math.hypot(u-.5,v-.5);
 for(let c=0;c<3;c++){
 let value=mix(a[at+c],pigment[c],glaze);
 if(open)value=mix(value,paper[c],.74*clamp((.33-dist)*9));
 if(shiftLight)value=mix(value,249,.18);
 if(shiftDark)value=mix(value,ink[c],.30);
 dst[i+c]=value;
 }
 dst[i+3]=255;
 }
 }
 g.putImageData(out,0,0);
 g.lineCap='round';g.lineJoin='round';
 if(plan.styles){
   const {renderPaths}=await import('./path-editor.mjs?v=research3');
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.innerHTML=renderPaths(plan,w,h);
   for(const path of svg.querySelectorAll('path')){
     const line=new Path2D(path.getAttribute('d')),fill=path.getAttribute('fill');
     if(fill!=='none'){g.fillStyle=fill;g.fill(line)}
     const width=+path.getAttribute('stroke-width');
     if(width){g.strokeStyle=path.getAttribute('stroke');g.lineWidth=width;g.stroke(line)}
   }
 }else ps.forEach((path,k)=>{
 const line=new Path2D(lineD(path,w,h)),c=k%3===2&&!contour?paper:ink;
 g.strokeStyle='rgb('+c.join(',')+')';g.globalAlpha=.38+structure*.55;g.lineWidth=Math.max(1,Math.min(w,h)*(.002+structure*.0023))*(contour?1.55:1);
 g.stroke(line);
 if(contour){g.save();g.translate(3.2,-3.8);g.globalAlpha=.55;g.lineWidth=.9;g.stroke(line);g.restore()}
 });
 g.globalAlpha=1;
 if(focus==='mono'){
  const frame=g.getImageData(0,0,w,h),px=frame.data;
  for(let i=0;i<px.length;i+=4){const value=(.2126*px[i]+.7152*px[i+1]+.0722*px[i+2]-125)*1.2+125;px[i]=px[i+1]=px[i+2]=value}
  g.putImageData(frame,0,0);
 }
 return canvas.toDataURL();
}
