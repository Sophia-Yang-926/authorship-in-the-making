// Same vector serialization as the local renderer, without a rasterizer or file output.
import {parsePlan} from './lib/spatial-plan.mjs'

export function vectorFor(bg,paths,spec) {
 const tag='public-review'
 const obj=parsePlan(JSON.stringify({bg,paths,tag}),{...spec,exactCurves:'absolute/2',tag})
 const gray=v=>'rgb('+[v,v,v].join(',')+')'
 const body=obj.paths.map(([g,w,d])=>'<path d="'+d+'" '+(w>0?'fill="none" stroke="'+gray(g)+'" stroke-width="'+w+'"':'fill="'+gray(g)+'"')+'/>').join('')
 const vector='<svg xmlns="http://www.w3.org/2000/svg" width="'+spec.w+'" height="'+spec.h+'"><rect width="100%" height="100%" fill="'+gray(obj.bg)+'"/>'+body+'</svg>'
 return vector
}
