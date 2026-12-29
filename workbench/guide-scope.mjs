function firstIds(note){
  const canon=note.replace(/[一二三四五六七八九十零两]{1,3}(?=[、,，和与条根个])/g,(v,offset,input)=>{
   if(!/(?:第|路径|线段|笔画|轮廓|笔触)[\d、,，和与一二三四五六七八九十零两\s]*$/.test(input.slice(0,offset)))return v;
   const digits=s=>'零一二三四五六七八九'.indexOf(s.replace('两','二'));
   const [a,b]=v.split('十');
   return b===undefined?(v.length===1?String(digits(v)):v):String((a?digits(a):1)*10+(b?digits(b):0));
 });
 // In “第六条和第十条线”, the shared noun applies to both ordinals.
 const shared=canon.replace(/第(\d{1,2})(?:条|根|个)([和与、及])(?=第\d{1,2}(?:条|根|个))/g,'第$1、').replace(/、第(?=\d{1,2}(?:条|根|个))/g,'、');
 const ids=shared.match(/\b(?:paths?|strokes?|polylines?)\s*#?\s*(\d{1,2}(?:(?:\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*)#?\d{1,2})*)\b(?!\s*(?:%|px|percent))|(?:路径|线段|笔画|轮廓|笔触)(?:编号|号|第)?\s*#?\s*(\d{1,2}(?:\s*[、,，和与]\s*#?\d{1,2})*)(?!\s*(?:[%％]|倍|像素|度|\d))|第\s*(\d{1,2}(?:(?:\s*[、,，和与]\s*|\s+)\d{1,2})*)\s*(?:条|根|个)\s*(?:线|笔|曲线|路径|轮廓|形状|色块)/i);
 return ids?(ids[1]||ids[2]||ids[3]).match(/\d+/g).map(Number):[];
}
// Local checks are deliberately conservative. Never let an ID in a protection
// clause turn into the target of an operation from another clause.
export function namedScope(text){
 // The repeated ordinal in “第 6 和第 7 条线” names one group.
 // Join it only if the last number supplies a shared unit. Commands
 // with separate verbs or different offsets must remain separate.
 text=text.replace(/第\s*(\d{1,2}(?:\s*[和与及、]\s*第\s*\d{1,2})+)(?=\s*(?:条|根|个|笔)(?:\s*线|\s*笔|\s*曲线|\s*路径|\s*轮廓|\s*形状|\s*色块))/g,
   (_,list)=>'第'+list.split(/\s*[和与及、]\s*第\s*/).join('、'));
 const parts=text.replace(/(\d)\s*，\s*(?=\d)/g,"$1、").split(/(?:[;\n。；，!?！？]|\.(?=\s|$)|,\s*(?!\s*(?:(?:and\s+)?#?\d))|\b(?:but|and|then)\s+(?=(?:only |just )?(?:make|narrow|widen|decrease|move|keep|protect|leave|preserve|do not|shift|lower(?![ -](?:left|right|center|centre|middle))|raise|shorten|lengthen|change|reduce|enlarge|rotate|delete|remove|increase|scale)\b)|(?:但(?:是)?|然后|同时)(?=只|仅|不要|保留|把|将|第)|(?=leaving\s+|without\s+(?:changing|moving|altering|touching|covering|filling|obscuring|closing|blocking)))/iu);
 const active=[],blocked=[],ids=[],specified=[];
 const protect=/\b(?:keep|avoid|without|don't|don’t|do not|never|preserve|protect|intact|unchanged|untouched|unmoved|stationary|fixed|leave|leaving|exclude|except)\b|别动|不动|不变|不挪|不要|保持|保留|禁止|不改|不允许|不能|保护|不许|不做|不要动|不移动|别移动|不调整|不变动|无需|维持/i;
 const negative=/\b(?:no|not|cannot|don['’]?t|never)\s+(?:move|moving|change|changing|remove|removing|erase|delet\w*|adjust\w*|rotate|scale|edit\w*|touch)\b|先不|别改|不要|不再|不必|不用|别把|别将|不许|无需|别删|别(?:缩|减|拉|加粗|加长|删|旋转|放大|移动)/i;
 for(const c of parts){
  const found=firstIds(c);
  if(negative.test(c)||protect.test(c)){
    blocked.push(...found);
  }else if(c.trim()){
    ids.push(...found);active.push(c);if(found.length)specified.push({ids:found,text:c});
  }
 }
 // Multiple named clauses may carry different units. Do not apply a single
 // number or a direction to all of them.
 const unclear=active.filter(c=>firstIds(c).length).length>1||
   active.some(c=>(c.match(/\bpaths?\s*#?\s*\d|第\s*\d/gi)||[]).length>1)||
   (active.join(' ').match(/\d\s*(?:%|％|percent\b)/gi)||[]).length>1||
   /\b(?:do not|don['’]?t|never)\s+(?:move|change|shift|touch|edit|adjust)\s+(?:the\s+)?(?:same |these |those |either |any |both )?(?:paths?|strokes?|marks?|lines?|shapes?|drawing)\b/i.test(text)&&!blocked.length&&ids.length>0;
 // A judgement about one version is not permission to perform the edit
 // explicitly ruled out in a following clause. Keep the original text
 // available for discussion, but don't propose geometry from that clause.
 const refused=parts.some(c=>negative.test(c)||/\b(?:do not|don['’]?t|never|cannot|avoid|without)\s+(?:narrow|thin|reduce|increase|shrink|rotate|change|move|extend|redraw|alter|shorten|lengthen|adjust|shift|delete|scale|touch|modify|thicken)|不能(?:把|将|让|删|改|调|移|动|缩|旋转)/i.test(c));
 const hasAction=active.some(c=>/\b(?:move|rotate|shift|bend|curve|flex|sway|follow|echo|narrow|widen|lift|raise|change|make|space|adjust|alter|lower|thicken|thin|reduce|enlarge|increase|lengthen|shorten|extend|scale|translate|erase|remove|delete|bring|send|align|spread|position|pull|push|draw|redraw|place|separate|reshape)\b|(?:平移|移动|挪|调整|修改|变动|减小|缩小|缩短|拉长|放大|拉开|加粗|加长|减半|变细|扩大|增加|减少|去掉|删|擦掉|旋转|改为|改成|画出|画成|改画|重画|重绘|[向往][上下左右])|[0-9]\s*(?:%|％|percent|度|°)/i.test(c));
 return {specified,active:refused&&!hasAction?'':active.join(' '),ids:[...new Set(ids)],blocked:[...new Set(blocked)],unclear};
}
