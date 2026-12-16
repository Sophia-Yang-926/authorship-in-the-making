import {createHash} from 'node:crypto'
const sha=x=>createHash('sha256').update(x).digest('hex')
const names={V:'纵向发展',H:'横向探索',C:'原图局部改色'}
const directions={
 V:'纵向发展。辨认原作中反复出现的造型单位、笔触或关系，保留题材与这些单位的身份，只发展其中一项重要的关系。在构图中指出两处可回到 A 核对的依据。不要用画布长宽来定义方向。',
 H:'横向探索。提出与原作可区分的一种新情境、功能或空间逻辑，明确原作的哪项视觉关系由什么承接，仍可在 A 中指出依据。不要用画布长宽来定义方向。',
 C:'只做颜色的局部调整，保留这张试稿与要求无关的像素。观察原作里各处颜色的功能、面积、节奏、邻色和反例。在试稿上独立决定适合的最小区域、色值、形状、尺度与数量。每个区域将在本机同时限制扩散和最后的回贴。'
}
export function makeBrief({mode,note,prior,parentName,pair,files,settings,negative,issue='',attempt=1,previous=null}){
 const local=mode==='C',w=settings.width,h=settings.height
 if(!Object.hasOwn(names,mode)||typeof note!=='string'||note.length>1200||typeof issue!=='string'||issue.length>1400)throw Error('请检查方向和意见长度')
 const task={mode,note,prior,parentName,pair,files,settings,negative,issue,attempt,previous}
 const tag='R'+mode+'-'+sha(JSON.stringify(task)).slice(0,12)
 const lines=[
  '只需要文字数据。请只返回单个完整的 JSON 对象，不要调用绘图工具，不生成或编辑图片，不要代码块、注释、文献或网址。',
  '这是一个艺术家复核后的新任务。'+Object.keys(files)[0]+' 是原作预览，'+Object.keys(files)[1]+' 是对应平面稿，'+parentName+' 是根据你原提案做出来的试稿 C。请对照三个文件。原提案只用于追溯，以下本轮任务和作者意见优先。',
  '原提案名 '+prior.title,'原构图 '+prior.change,'原英文 '+prior.prompt,
  '本轮 '+directions[mode],
  note?'作者意见（只对这张试稿有效） '+note:'本次不提供作者评价。请独立复查并提出一个新的方案。',
  issue?'上次执行核对 '+issue:'',
  '请你自行判断如何响应，决定全部形态、构图、位置、数量与英文生成词。请说明你在 C 上观察到的情况、你打算改变什么、保留什么以及还有什么风险。只写一个方案。英文简洁具体，限约 55 个英文单词，直接供本机 SD 1.5 使用。不要输出艺术家名字。固定排除词沿用 '+negative+'。',
  'JSON 必须含有 tag、title、observe、keep、change、risk、en，均为非空字符串。tag 精确填写 "'+tag+'"。en 用英语，其余说明用中文短句。'+
    (local?'另有字段 zones。每种需要改动的颜色单独一组，zones 为数组，组内包含 color（你从原作或平面稿估计的 #RRGGBB 色值）、role（该色在此处的作用）、paths（闭合路径字符串的数组）。不超过 6 组。只标记实际允许改动的像素，不同组不要相交。不更换构图。':'另有 bg 与 paths。bg 是 0 至 255 的整数背景灰度。paths 是按从后到前叠放的数组，每一项为 [灰度,线宽,"路径指令"]。整数灰度 0 到 255 只传边缘，不表示实际颜色。线宽用像素，0 表示实心闭合色块，正数表示不填充的线。构图应对应你新写的英文。'),
  '坐标以 C 的 '+w+' × '+h+' 像素为准，左上角为原点，x 向右，y 向下。路径字符串只用大写绝对指令和数字，参数用空格隔开。M x y 起点，L x y 直线，Q cx cy x y 二次曲线，C cx cy dx dy x y 三次曲线，Z 闭合。每条路径以 M 开始，实心形状以 Z 结束。数据力求简练完整。不要包含 SVG 标签或其他字段。'
 ]
 return {...task,tag,w,h,brief:lines.filter(Boolean).join('\n')}
}
