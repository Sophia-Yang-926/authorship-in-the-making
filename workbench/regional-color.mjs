// D65, sRGB. Work from the original plate on every preview so repeated
// slider movements never compound conversion or rounding errors.
import {colorPlate} from './color-lab.mjs?v=research9-wb23';
export {colorPlate};
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
const toByte=v=>Math.round(255*clamp(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
const inv=v=>v>6/29?v*v*v:(116*v-16)*27/24389;
function linear(l,a,b,out){
 const y=(l+16)/116,x=.95047*inv(y+a/500),z=1.08883*inv(y-b/200),m=inv(y);
 out[0]=3.2404542*x-1.5371385*m-.4985314*z;
 out[1]=-.969266*x+1.8760108*m+.041556*z;
 out[2]=.0556434*x-.2040259*m+1.0572252*z;
 return out[0]>=-.000001&&out[0]<=1.000001&&out[1]>=-.000001&&out[1]<=1.000001&&out[2]>=-.000001&&out[2]<=1.000001;
}
export function adjustRegion(before,plate,bits,{lightness=0,chroma=0,hue=0},frame){
 if(before.data.length!==bits.length*4||plate.values.length!==bits.length*3||frame.data.length!==before.data.length)throw Error('Check the dimensions of the selected region.');
 frame.data.set(before.data);
 if(!lightness&&!chroma&&!hue)return frame;
 const v=plate.values,rgb=[0,0,0],dst=frame.data;
 const angle=hue*Math.PI/180;
 for(let n=0;n<bits.length;n++){
  if(!bits[n]||!dst[4*n+3])continue;
  const f=bits[n]/255,k=3*n;
  const l=clamp(v[k]+lightness*f,0,100),gain=1+chroma*f/100;
  const cos=Math.cos(angle*f)*gain,sin=Math.sin(angle*f)*gain;
  const a=v[k+1]*cos-v[k+2]*sin,b=v[k+1]*sin+v[k+2]*cos;
  // If the requested color is outside sRGB, reduce chroma along its hue
  // instead of clipping red, green and blue independently.
  if(!linear(l,a,b,rgb)){
   let lo=0,hi=1;
   for(let j=0;j<11;j++){
    const t=(lo+hi)/2;
    if(linear(l,a*t,b*t,rgb))lo=t;else hi=t;
   }
   linear(l,a*lo,b*lo,rgb);
  }
  for(let c=0;c<3;c++)dst[4*n+c]=toByte(rgb[c]);
 }
 return frame;
}
const round=v=>Math.round(v*1000)/1000;
export function regionReadings(original,output,bits){
 const a=original.values,b=output.values;
 let l0=0,l1=0,c0=0,c1=0,de=0,n=0;
 for(let i=0,k=0;i<bits.length;i++,k+=3){
  if(!bits[i])continue;
  n++;l0+=a[k];l1+=b[k];
  c0+=Math.hypot(a[k+1],a[k+2]);c1+=Math.hypot(b[k+1],b[k+2]);
  de+=Math.hypot(b[k]-a[k],b[k+1]-a[k+1],b[k+2]-a[k+2]);
 }
 if(!n)throw Error('The selection is empty.');
 return {lBefore:round(l0/n),lAfter:round(l1/n),cBefore:round(c0/n),cAfter:round(c1/n),deltaE:round(de/n)};
}
// The color sample is fixed, not a running average. This prevents a slow
// gradient from leaking into a second region of quite a different color.
export function sampleRegion({values:v,width:w,height:h},point,tolerance=12,connected=true){
 const x=clamp(Math.floor(point[0]),0,w-1),y=clamp(Math.floor(point[1]),0,h-1),p=y*w+x;
 const result=new Uint8Array(w*h),l=v[p*3],a=v[p*3+1],b=v[p*3+2],r=tolerance*tolerance;
 const matches=n=>(v[n*3]-l)**2+(v[n*3+1]-a)**2+(v[n*3+2]-b)**2<=r;
 if(!connected){
  for(let i=0;i<result.length;i++)if(matches(i))result[i]=255;
  return result;
 }
 const q=new Uint32Array(w*h);
 let head=0,tail=0;
 function visit(n){if(!result[n]&&matches(n)){result[n]=255;q[tail++]=n}}
 visit(p);
 while(head<tail){
  const n=q[head++],col=n%w;
  if(col>0)visit(n-1);
  if(col+1<w)visit(n+1);
  if(n>=w)visit(n-w);
  if(n<result.length-w)visit(n+w);
 }
 return result;
}
// Rectangular max/min filter in two sliding passes. A mask touching the
// edge of the paper has no invisible black margin beyond the image.
export function reshape(bits,w,h,radius,expand){
 const tmp=new Uint8Array(w*h),out=new Uint8Array(w*h);
 const q=new Int32Array(Math.max(w,h));
 function pass(src,dst,rows,len,step,stride){
  for(let row=0;row<rows;row++){
   const start=row*stride;
   let head=0,tail=0,added=0;
   for(let i=0;i<len;i++){
    while(head<tail&&q[head]<i-radius)head++;
    while(added<len&&added<=i+radius){
     const v=src[start+added*step];
     while(tail>head&&(expand?src[start+q[tail-1]*step]<=v:src[start+q[tail-1]*step]>=v))tail--;
     q[tail++]=added++;
    }
    dst[start+i*step]=src[start+q[head]*step];
   }
  }
 }
 pass(bits,tmp,h,w,1,w);pass(tmp,out,w,h,w,1);
 return out;
}
