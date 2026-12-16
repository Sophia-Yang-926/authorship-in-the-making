// One recipe for the Studio, the local reader, and the local generation runner.
// Only the seed is looked up by exact provenance. No subject, positions or wording here.
export const version = "workbench/35.1";
export const RECIPE = Object.freeze({
  negativePrompt:"neon, glossy, heavy outline, photograph, typography, watermark",
  mode: /** @type {const} */ ("style transfer"),
  weight:0.60,steps: /** @type {const} */ (16),cfg:6,ipAdapterEnd:0.85,
  controlStrength:0.50,controlEnd:0.65,cannyLow:0.20,cannyHigh:0.60
});
export const strengths=Object.freeze([0.35,RECIPE.controlStrength,0.70,0.85,1]);
export const weights=Object.freeze([0,0.35,0.55,RECIPE.weight,0.80,0.85]);
export const sizes=Object.freeze({
  square:Object.freeze([512,512]),portrait:Object.freeze([512,896]),landscape:Object.freeze([896,512]),
});
const verified = [
 ["6c4b6f8987275cfe542b405be0bb3461fce048506af91ef132a0ef7fb5bc2415","08f3dce8722140d7124b9379d2a72fdbe78d196771703bc39435838115b895c3",806423],
 ["d62fd44a091027a12f2c8ca4d3b901b5aae27f9e20f1e6898dd3b4eaadecdb8b","82f48ad7eae89f9231c3cb48b5149770e0e31e656bbfaa1bb9e7f91c58a73552",461204],
 ["c773c41d7df9808290dbd79bd3a311f7508581cba93e77bbac2ed7acd295fb86","015ee553ef47146e30b988724ca7e43d6ce0a233ec42e04de213db45791c75f8",112916]
];
export function pairSeed(a,b) {
  if(![a,b].every(v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v))||a===b)throw Error("请重新核对原画和平面稿");
  const known=verified.find(r=>r[0]===a&&r[1]===b);
  return known?Number(known[2]):(parseInt(a.slice(0,8),16)^parseInt(b.slice(0,8),16))&0x7fffffff;
}
const format=/^(?:(?:a|an|the)\s+)?(vertical(?:ly[- ]oriented)?|horizontal(?:ly[- ]oriented)?|square(?:[- ]format)?|portrait[- ](?:format|oriented)|landscape[- ](?:format|oriented))\s+(?:(?:[a-z]+(?:-[a-z]+)*)\s+){0,4}?(?:painting|composition|landscape|scene|interior|study|artwork|canvas|image|drawing|illustration|layout)\b/i;
/** @returns {"portrait"|"square"|"landscape"} */
export function canvasFor(text){
  const orientation=format.exec(text.trim())?.[1]||"";
  if(/^(vertical|portrait)/i.test(orientation))return "portrait";
  if(/^(horizontal|landscape)/i.test(orientation))return "landscape";
  return "square";
}
export function profile(prompt,a,b){
  return {seed:pairSeed(a,b),canvas:canvasFor(prompt),negativePrompt:RECIPE.negativePrompt,weight:RECIPE.weight,
          referenceMode:RECIPE.mode,steps:RECIPE.steps};
}
export function settingsFor(view,guide=false){
 const {canvas,weight,referenceMode,steps}=view;
 if(!Object.hasOwn(sizes,canvas)||!weights.includes(weight)||!['linear','style transfer'].includes(referenceMode)||![16,24].includes(steps))
    throw Error("画幅、参考方式、权重或步数超出工作台范围");
 const [width,height]=sizes[canvas];
 const level=view.controlStrength??RECIPE.controlStrength;
 if(!strengths.includes(level))throw Error("请从可用的结构强度中选择");
 return {width,height,steps,cfg:RECIPE.cfg,ipAdapterWeight:weight,ipAdapterMode:referenceMode,
    ipAdapterEnd:RECIPE.ipAdapterEnd,controlStrength:guide?level:0,controlEnd:RECIPE.controlEnd,
    cannyLow:RECIPE.cannyLow,cannyHigh:RECIPE.cannyHigh};
}
export function readyToDraw(d){
  return !!(d.prompt?.trim() && (d.proposalOrigin||(d.preserve?.trim()&&d.change?.trim()&&d.reason?.trim())));
}
export function fromProposal(p){
  const record=JSON.parse(p.proposalOrigin);
  const init=profile(p.prompt,record.receipt?.a,record.receipt?.b);
  return {...init,manual:p.prompt,proposalOrigin:p.proposalOrigin,originalApplied:p.prompt,
      preserve:p.preserve,change:p.change,reason:p.reason,
      proposalNotes:{change:p.change,preserve:p.preserve,reason:p.reason},
      guide:null,useGuide:false};
}
