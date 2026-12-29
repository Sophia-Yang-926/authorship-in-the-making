export function lineD(points,w,h){
 const p=points.map(([x,y])=>[Math.round(w*x*100)/100,Math.round(h*y*100)/100]);
 let d='M '+p[0].join(' ');
 for(let i=1;i<p.length-1;i++){
 const [x,y]=p[i],[u,v]=p[i+1];d+=' Q '+x+' '+y+' '+(x+u)/2+' '+(y+v)/2;
 }
 return d+' L '+p.at(-1).join(' ');
}
export function monochrome(paths,w,h){
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'"><rect width="100%" height="100%" fill="white"/><g stroke="#161616" fill="none" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">'+paths.map(p=>'<path d="'+lineD(p,w,h)+'"/>').join('')+'</g></svg>';
}
