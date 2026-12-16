import type {ReadingReply,Proposal,Relation} from "./reading-brief";
// For manual web testing, keep the first message short and free of the later task or any artist feedback.
export const observationRequest = (zh=true)=>zh
 ? "我在对照自己的两幅画。请用中文简短描述第一张的构图，再说出第二张与它在同一位置的一处差别。只需文字。"
 : "I am comparing two versions of my painting. Briefly describe the composition of the first image, then point out one difference in the same place in the second. Text only.";
export function compositionRequest(zh=true, revision="") {
 const plain=zh
 ? "请接着上面的观察，写四则不同的构图构想，只需文字。题材和布局由你决定。V1、V2 沿用原有题材或基本形，分别改变不同的空间关系。H1、H2 各自选择全新的题材或空间系统，移用原画中的一种视觉关系。抽象画可以保持抽象。每则以编号和短标题开头，分行写「依据」（原画的两个具体位置或一处反例）、「构图」（保留什么、怎样重新安排）、「风险」（哪里可能失去什么）。每则最后另起一行，以 EN 开头，用独立的英文画面描述写清新布局和保留的关系。"
 : "Using your observations, write four different composition studies in words. Decide the subjects and layouts yourself. V1 and V2 keep the subject or basic forms but each reorganizes a different spatial relationship. H1 and H2 each invent a new subject or spatial system that carries a relationship from the painting. Abstract work may stay abstract. Start each study with its ID and a short title. Write separate lines labeled Evidence (two places or a counterexample in the first image), Composition (what survives and what goes where), Risk (what might be lost and where). Finish each with a new line starting EN and a standalone English description of the new spatial arrangement and the carried relationship.";
 return revision?plain+"\n"+(zh?"本轮参考以下反馈。它只涉及画面选择。":"Use only these picture preferences for this round.")+"\n"+JSON.stringify(revision):plain;
}

// IDs are local bindings, never represented as tokens returned or signed by Gemini.
export const webType="gemini-web-pair/1";
export const webSource="Gemini web · manual pairing · origin unverified";
export const proposalIds=["V1","V2","H1","H2"] as const;
export function secondRequest(zh=true,revision="",correction=""){
 const base=compositionRequest(zh,revision),note=correction.trim();
 if(correction.length>120||/[\u0000-\u001f\u007f]/u.test(note))throw Error("请用一行更正题材 / Use one line for the subject");
 if(!note)return base;
 const prefix=zh?"作者对题材的更正，仅用于核对对象。请不要沿用与此冲突的误读。纵向保留更正后的题材，横向仍由你另选题材和布局。":"The artist corrected only the subject. Discard conflicting readings. Keep the corrected subject in V1 and V2 and invent the subjects and layouts for H1 and H2.";
 return prefix+" "+JSON.stringify(note)+"\n"+base;
}
export function webSpec(ticket:string,revision="",zh=true,correction="") {
 return JSON.stringify({type:webType,ticket,first:observationRequest(zh),second:secondRequest(zh,revision,correction)});
}
export function webRecord(ticket:string,first:string,second:string){
 return JSON.stringify({type:webType,ticket,first,second});
}
export function unpackWeb(text:string,ticket:string){
 let r;
 try { r=JSON.parse(text); }catch{ throw Error("读取失败，请保留两段原文 / Invalid two-step record"); }
 if(!ticket||r?.type!==webType||r.ticket!==ticket||typeof r.first!=="string"||typeof r.second!=="string"||
     r.first.length>12000||r.second.length>26000||text.length>50000)
   throw Error("本地记录与当前文件或轮次不符 / Wrong file pair or round");
 return {first:r.first as string,second:r.second as string};
}
export const isWebSpec=(brief:string)=>brief.startsWith('{"type":"'+webType+'",');
const canonical=(value:string)=>value.normalize("NFKC").toLowerCase().replace(/[\p{P}\p{Z}\s]+/gu," ").trim();
const unsafe=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u202A-\u202E\u2066-\u2069]/u;
const declined=/(?:只是一个语言模型|是一个文本\s*AI|无法(?:提供这方面的帮助|完成(?:这个|你的)请求|查看(?:图片|图像|附件))|超出了我的能力范围|encountering an error|having a hard time fulfilling|I (?:cannot|can't|can’t|am unable to) (?:view|see|access|fulfill)|something went wrong)/iu;
const idRx=/^(V1|V2|H1|H2)(?:$|\s*[·.、:：|｜\-—–/／)）]\s*|\s+)/iu;
const fieldRx=/^(?:「|【|\[)?(依据|构图|风险|EN|Evidence|Composition|Risk)(?:」|】|\])?(?:\s*[:：·|｜\-–—]\s*|\s+|$)/iu;
const names:Record<string,string>={依据:"evidence",构图:"layout",风险:"risk",en:"prompt",evidence:"evidence",composition:"layout",risk:"risk"};
function visibleLine(s:string){
 if(/^\+\s*\d+$/.test(s.trim()))return "";
 return s.trim().replace(/^[#>\s]+/u,"").replace(/^(?:[-*+•]\s+|\d+[.)、]\s+)/u,"")
   .replace(/\*\*|__|\x60/g,"").trim();
}
function cleaned(s:string){
 // Filter only isolated attachment chips and citation punctuation from the visible web copy.
 // Both source strings remain available in the exported record without these display adjustments.
 return s.replace(/\r\n?/g,"\n").split("\n").map(visibleLine)
   .filter(l=>!(/^(?:[ab](?:-[a-f0-9]{8})?\.(?:png|jpg|jpeg|webp)|\+\s*\d+|(?:\[\d+\]\s*)+)$/iu.test(l)))
   .join("\n").replace(/[ \t]*\n\s*([。，、！；])/gu,"$1").replace(/\n{3,}/g,"\n\n").trim();
}
function invalid(label:string,msg:string):never{throw Error(label+" · "+msg);}
export function checkObservation(line:string){
 const plain=cleaned(line);
 if(!plain||plain.length<18||line.length>12000||declined.test(plain)||unsafe.test(plain))
   invalid("01","没有可核对的读图回复。保留原文，确认图片是否上传成功。 / No usable visual reading.");
 if(plain.split("\n").some(l=>idRx.test(l)))invalid("01","此处应填第一次读图回复 / Paste the reading here, not the proposals.");
 return plain;
}
type Body={header:string[],evidence:string[],layout:string[],risk:string[],prompt:string[]};
export function parseWebReplies(first:string,second:string,ticket:string):ReadingReply{
 if(!/^[a-f0-9]{12}-[a-f0-9]{12}-[a-f0-9]{16}-[1-9]\d{0,2}$/.test(ticket))invalid("ID","轮次编号不完整 / Invalid local ID");
 const translation=checkObservation(first);
 if(!second.trim()||second.length>26000||unsafe.test(second)||declined.test(second.slice(0,120)))
   invalid("02","没有可导入的构图提案。第一段读图仍在，未重新发送。 / No proposals returned. Nothing was resent.");
 const parts=new Map<string,Body>();let current:Body|undefined,active:keyof Body="header",id="";
 for(const l of cleaned(second).split("\n")){
  const s=l.trim();if(!s||/^[-=]{3,}$/.test(s))continue;
  const h=idRx.exec(s);
  if(h){
    id=h[1].toUpperCase();if(parts.has(id))invalid(id,"编号重复，请检查是否粘贴了两组回复 / Duplicate heading");
    current={header:[s.slice(h[0].length).trim()],evidence:[],layout:[],risk:[],prompt:[]};
    parts.set(id,current);active="header";continue;
  }
  if(/^[VH]\d+(\s|[.：:、])/iu.test(s))invalid("02","存在额外构图编号 / Unexpected extra proposal");
  if(!current)continue;
  const m=fieldRx.exec(s);
  if(m){
    active=names[m[1].toLowerCase()] as keyof Body;
    if(current[active].length)invalid(id,"同一字段出现两次 / Duplicate field "+m[1]);
    current[active].push(s.slice(m[0].length).trim());
  }else {
    // A trailing Gemini follow-up must never become part of the English draft.
    if(active==="prompt"&&current.prompt.some(Boolean)&&
      (/[.!?]["”’)]?$/.test(current.prompt.at(-1)||"")||/^(?:would you|do you|shall i|let me|i can|if you|note:|sources?\b)/i.test(s)))
      invalid(id,"英文描述后还有额外文字，请核对原文 / Extra text after the English description");
    current[active].push(s);
  }
 }
 const proposals:Proposal[]=[],relations:Relation[]=[];
 for(const key of proposalIds){
  const fields=parts.get(key);
  if(!fields)invalid(key,"没有找到该构图编号，请核对完整原文 / Missing heading");
  function field(name:keyof Body,caption:string,max:number){
   const val=fields![name].join(" ").trim();
   if(!val||val.length>max)invalid(key,caption+" 缺失或过长 / Missing or long "+name);
   return val;
  }
  const title=field("header","标题",160),seen=field("evidence","依据",700),change=field("layout","构图",900);
  const test=field("risk","风险",700),prompt=field("prompt","英文描述",900);
  if(/(?:^|\s)(?:would you like|do you want|shall i|let me know|if you like)\b|\[\d+\]/iu.test(prompt)||!/[a-z]/i.test(prompt)||(prompt.match(/[a-z]+/ig)||[]).length<6||
    /\p{Script=Han}|(?:https?:|data:|javascript:)|<[^>]*>|\[cite\b|(?:^|\s)[ab]\.(?:jpg|png|jpeg|webp)\b/iu.test(prompt))
    invalid(key,"英文描述混入了其他内容或过短，请核对 EN 行 / Check the English description");
  // No invented division of a single evidence passage into locations, exceptions or artist preferences.
  relations.push({where:key,seen,comparison:"",inference:""});
  proposals.push({direction:key.startsWith("V")?"vertical":"horizontal",title,evidence:relations.length,
    preserve:seen,change,reason:"",test,prompt});
 }
 for(const field of ["prompt","change","title"] as const){
   if(new Set(proposals.map(p=>canonical(p[field]))).size!==4)invalid("02","有重复的标题、布局或英文描述，请核对 / Duplicate title, arrangement or description");
 }
 return {format:"web-pair",ticket,relations,proposals,translation,uncertain:""};
}
export function readWebRecord(raw:string,ticket:string){
 const pair=unpackWeb(raw,ticket);
 return parseWebReplies(pair.first,pair.second,ticket);
}


// Lexical reminders only. Nothing here ranks an artwork or changes a prompt.
export function wordingChecks(description:string,english:string) {
 const tokens:[RegExp,RegExp,string,string][]=[
  [/半透明|透明色|透底|透出底色/,/transparen|translucen|see[- ]through|show(?:s|ing)? through|visible beneath|glaz(?:e|ing)/i,"透底或透明感","translucency"],
  [/留白|负空间/,/negative space|empty|open|blank|void|spare|sparse|unpainted|breath/i,"留白","negative space"],
  [/排线|交叉线/,/hatch|cross(?:ing|ed)? lines|parallel (?:lines|strokes)|intersect|crisscross/i,"排线或交叉","grouped or crossing marks"],
  [/前景/,/foreground|near (?:edge|plane)|in front|frontmost/i,"前景","foreground"],
  [/叠压|叠加|交叠|层叠/,/layer|overlap|superimpos|overlay|stack|interweav|interlac/i,"交叠","overlap"]
 ];
 return tokens.filter(([source,target])=>source.test(description)&&!target.test(english)).map(x=>({zh:x[2],en:x[3]}));
}


// Compare known transcripts without embedding any private observations in the blank edition.
export function signatureText(s:string){
 const lines=cleaned(s).normalize("NFKC").split("\n");
 const start=lines.findIndex(l=>idRx.test(l));
 // A change of markdown, separators, source chips or field labels cannot turn the same set into a new trial.
 const relevant=start<0?lines:lines.slice(start);
 return relevant.filter(l=>!/^[-=]{3,}$/.test(l)).map(line=>{
   const h=idRx.exec(line);
   if(h)return h[1].toUpperCase()+"|"+line.slice(h[0].length);
   const f=fieldRx.exec(line);
   return !f||start<0?line:names[f[1].toLowerCase()]+"|"+line.slice(f[0].length);
 }).join("").replace(/\s+/gu,"");
}
export type StoredTranscript={a:string;b:string;reading:string;options:string};
export async function matchArchive(
 raw:string,ticket:string,a:string,b:string,records:StoredTranscript[],digest:(text:string)=>Promise<string>,
 corrected=false,revised=false
){
 if(!raw)return "unknown";
 const {first,second}=unpackWeb(raw,ticket);
 const [one,two]=await Promise.all([digest(signatureText(first)),digest(signatureText(second))]);
 const original=records.find(p=>p.reading===one),proposed=records.find(p=>p.options===two);
 if(records.some(p=>p.reading===two||p.options===one))throw Error("请核对两段回复的顺序 / The two steps are in the wrong order.");
 for(const p of [original,proposed]){
  if(p&&(p.a!==a||p.b!==b))throw Error("有一段回复属于另一组已存档的图片，请重新配对。 / A reply matches another archived pair.");
 }
 if(proposed&&(corrected||revised))throw Error("这是更正或反馈前的旧提案，不能作为新一轮的回复。 / These proposals predate your changes.");
 return original&&proposed?"archive":proposed?"options":original?"reading":"unknown";
}


// Recorded options stay a replay even if step 1 was copied with different line breaks.
// Include earlier rounds from this local file, not only the three bundled examples.
export function repeatsOptions(raw:string,ticket:string,history:readonly {raw:string;ticket:string}[]){
 if(!raw||!history.length)return false;
 const options=signatureText(unpackWeb(raw,ticket).second);
 return !!options && history.some(p=>p.raw && signatureText(unpackWeb(p.raw,p.ticket).second)===options);
}
export const webReplay="Replayed web pair";
export async function classifyWebRecord(
 raw:string,ticket:string,a:string,b:string,records:StoredTranscript[],digest:(text:string)=>Promise<string>,
 history:readonly {raw:string;ticket:string}[],corrected=false,revised=false
){
 const known=await matchArchive(raw,ticket,a,b,records,digest,corrected,revised);
 const replay=known==="archive"||known==="options"||repeatsOptions(raw,ticket,history);
 if(replay&&(corrected||revised))throw Error("这是更正或反馈前的旧提案，不能作为新一轮的回复。 / These proposals predate your changes.");
 return replay?webReplay:webSource;
}

// This can flag explicit mentions of B. It cannot authenticate the location or meaning of a mark.
export function mentionsFlatStudy(evidence:string){
 return /第(?:二|2)(?:张|幅|个版本|个图)|图(?:二|2)|平面(?:稿|转译)|转译稿|(?:图像?|图片|画稿)\s*B\b|\bB\s*(?:图|稿|中|上|的)|\b(?:second (?:picture|image|study|version|painting)|flat (?:study|version)|(?:image|figure|version|study|painting)\s*B)\b/iu.test(evidence.normalize("NFKC"));
}
export const sourceReminder={
 zh:"这条依据提到了平面稿 B。请回原作 A 核对哪些关系在转译前就存在。",
 en:"This passage refers to the flat study B. Check the original A to see which relationships were present before translation."
};
