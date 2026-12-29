// Port of technical/workbench/measure.py, functions descaled, lab, grid and weight.
// Independent normalization at each scale makes the distribution comparable across images.
export const places=['Upper left','Upper center','Upper right','Middle left','Center','Middle right','Lower left','Lower center','Lower right'];
export const bands=['All three scales','Fine detail','Intermediate forms','Broad shapes'];
export const pairs=[[1,5],[3,13],[7,27]];
export const method='The shorter side is resampled to 192 pixels. Contrast is measured in CIELAB under D65 using pairs of Gaussian blurs with standard deviations of 1 and 5, 3 and 13, and 7 and 27 pixels. Each scale with measurable contrast receives equal weight.';
const linear=Float64Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4);
const tf=x=>x>216/24389?Math.cbrt(x):(24389/27*x+16)/116;
const even=x=>x%1===.5?2*Math.round((x-.5)/2):Math.round(x);
function resample(image,w,h,nw,nh){
  // Separable box sampling, with rounding after each pass as in Pillow.
  const hpass=new Uint8Array(nw*h*3),out=new Uint8Array(nw*nh*3);
  for(let x=0;x<nw;x++){
    const lo=Math.min(w-1,Math.floor(x*w/nw+.5)),hi=Math.max(lo+1,Math.floor((x+1)*w/nw+.5));
    for(let y=0;y<h;y++)for(let k=0;k<3;k++){
      let sum=0;
      for(let i=lo;i<hi;i++)sum+=image[(y*w+i)*3+k];
      hpass[(y*nw+x)*3+k]=Math.round(sum/(hi-lo));
    }
  }
  for(let y=0;y<nh;y++){
    const lo=Math.min(h-1,Math.floor(y*h/nh+.5)),hi=Math.max(lo+1,Math.floor((y+1)*h/nh+.5));
    for(let x=0;x<nw*3;x++){
      let sum=0;
      for(let i=lo;i<hi;i++)sum+=hpass[i*nw*3+x];
      out[y*nw*3+x]=Math.round(sum/(hi-lo));
    }
  }
  return out;
}
function lab(rgb){
  const a=new Float32Array(rgb.length);
  for(let i=0;i<rgb.length;i+=3){
    const r=linear[rgb[i]],g=linear[rgb[i+1]],b=linear[rgb[i+2]];
    const x=tf((.4124564*r+.3575761*g+.1804375*b)/.95047),y=tf(.2126729*r+.7151522*g+.072175*b),z=tf((.0193339*r+.119192*g+.9503041*b)/1.08883);
    a[i]=116*y-16;a[i+1]=500*(x-y);a[i+2]=200*(y-z);
  }
  return a;
}
function filter(a,w,h,sigma){
  const radius=sigma*4,weights=Float64Array.from({length:radius+1},(_,i)=>Math.exp(-.5*(i/sigma)**2));
  const total=weights.reduce((s,x)=>s+2*x,-1);
  for(let i=0;i<=radius;i++)weights[i]/=total;
  const tmp=new Float32Array(a.length),out=new Float32Array(a.length);
  function pass(src,dst,n,lines,step,offset){
    const buffer=new Float32Array(n+2*radius);
    for(let j=0;j<lines;j++)for(let c=0;c<3;c++){
      const start=j*offset+c;
      for(let k=-radius;k<n+radius;k++){
        const q=k<0?-k-1:k>=n?2*n-1-k:k;
        buffer[k+radius]=src[start+step*q];
      }
      for(let k=0;k<n;k++){
        const mid=k+radius;
        let sum=buffer[mid]*weights[0];
        for(let l=1;l<=radius;l++)sum+=(buffer[mid+l]+buffer[mid-l])*weights[l];
        dst[start+k*step]=sum;
      }
    }
  }
  pass(a,tmp,h,w,w*3,3);pass(tmp,out,w,h,3,w*3);
  return out;
}
export function measureContrast(data,width,height){
  const k=192/Math.min(width,height),w=even(width*k),h=even(height*k);
  if(!width||!height||Math.max(w,h)>620||data.length!==3*width*height)throw new Error('The image dimensions do not support contrast analysis.');
  const im=lab(resample(data,width,height,w,h)),groups=pairs.map(([near,far])=>{
    const a=filter(im,w,h,near),b=filter(im,w,h,far),cells=Array(9).fill(0);
    let sum=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=3*(w*y+x);
      const m=Math.max(0,Math.sqrt((a[i]-b[i])**2+(a[i+1]-b[i+1])**2+(a[i+2]-b[i+2])**2)-.001);
      cells[3*Math.floor(3*y/h)+Math.floor(3*x/w)]+=m;sum+=m;
    }
    return cells.map(v=>sum?100*v/sum:0);
  });
  const count=groups.filter(c=>c.some(x=>x>0)).length;
  const combined=groups[0].map((_,i)=>count?groups.reduce((s,c)=>s+c[i],0)/count:0);
  return [combined,...groups];
}
export function rotateForPrint(grid){
  return [6,3,0,7,4,1,8,5,2].map(i=>grid[i]);
}
export function strongest(row){
  return row?.some(v=>v>0)?row.indexOf(Math.max(...row)):-1;
}
export const percent=(row,i)=>strongest(row)<0?'—':row[i].toFixed(2)+'%';
