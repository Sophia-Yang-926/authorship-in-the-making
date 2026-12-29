// The original swatch study placed solid RGB targets before VAE encoding.
// A single union mask restricts sampling. The unmodified draft remains the
// pixel reference for the subsequent boundary check.
const png='data:image/png;base64,';
async function decode(url,expected){
 if(typeof url!=='string'||!(expected?url.startsWith(png):/^data:image\/(png|jpeg|webp);base64,/.test(url))){
  throw Error(expected?'Select a PNG mask for every color target.':'Select a draft image first.');
 }
 const image=new Image();
 image.src=url;
 try{await image.decode()}catch{throw Error('The draft or a color target mask could not be decoded.')}
 const {width,height}=image;
 if(!width||!height||width*height>8388608)throw Error('Use a draft up to eight megapixels for color targets.');
 if(expected&&(width!==expected.width||height!==expected.height)){
  throw Error('Each color target mask must match the draft’s dimensions.');
 }
 return image;
}

export async function prepareTargets(image,targets){
 if(!Array.isArray(targets)||!targets.length||targets.length>8)throw Error('Select between one and eight color targets.');
 const entries=targets.map(item=>{
  if(typeof item?.color!=='string'||!/^#[0-9a-f]{6}$/i.test(item.color))throw Error('Choose a six-digit RGB color for each target.');
  return {mask:item.mask,rgb:parseInt(item.color.slice(1),16)};
 });
 const parent=await decode(image);
 const {width,height}=parent;
 const canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 function read(img){
  ctx.clearRect(0,0,width,height);
  ctx.drawImage(img,0,0);
  return ctx.getImageData(0,0,width,height);
 }
 function encode(frame){
  ctx.putImageData(frame,0,0);
  const out=canvas.toDataURL('image/png');
  if(!out.startsWith(png))throw Error('The color targets could not be saved.');
  return out;
 }
 const frame=read(parent),union=ctx.createImageData(width,height);
 const ink=frame.data,selection=union.data;
 for(let i=3;i<selection.length;i+=4)selection[i]=255;
 // Masks are aligned grayscale PNGs. Thresholding keeps the diffusion region
 // binary. Later targets replace earlier ones where selections intersect.
 for(const {mask,rgb} of entries){
  const pixels=read(await decode(mask,parent)).data;
  let count=0;
  for(let i=0;i<pixels.length;i+=4){
   if(pixels[i]<=127||pixels[i+3]<=127)continue;
   selection[i]=selection[i+1]=selection[i+2]=255;
   ink[i]=rgb>>16;
   ink[i+1]=(rgb>>8)&255;
   ink[i+2]=rgb&255;
   ink[i+3]=255;
   count++;
  }
  if(!count)throw Error('A color target has no selected pixels. Enlarge the selection and try again.');
 }
 const mask=encode(union),anchored=encode(frame);
 // Decode the actual saved PNG to verify the exterior, including any
 // transparent pixels affected by canvas color conversions.
 const result=read(await decode(anchored,parent)).data;
 for(let i=0;i<result.length;i++){
  if(result[i]!==ink[i])throw Error('The PNG changed during export. The color targets were not applied.');
 }
 return {mask,anchored};
}
