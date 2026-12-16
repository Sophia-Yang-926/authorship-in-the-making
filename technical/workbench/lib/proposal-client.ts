// Optional loopback adapter. Keys and provider access stay on the local server.
type Identified = {id:string;file:Blob};
async function encoded(file:Blob):Promise<string>{
  return await new Promise((resolve,reject)=>{
    const reader=new FileReader();reader.onerror=()=>reject(Error("Image read failed"));
    reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.readAsDataURL(file);
  });
}
export async function requestText(a:Identified,b:Identified,ticket:string,brief:string,signal:AbortSignal){
  if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(location.origin))throw Error("Use the local launcher / 仅本机服务可连接");
  if(a.file.size+b.file.size>13_000_000)throw Error("Use two files under 13 MB combined / 两张图合计须在 13 MB 以内，或使用网页方式。");
  const images=await Promise.all([a,b].map(async s=>({sha256:s.id,mime:s.file.type,data:await encoded(s.file)})));
  const r=await fetch("/api/study/propose",{method:"POST",headers:{"Content-Type":"application/json","X-Study-Action":"propose"},
    body:JSON.stringify({ticket,brief,images}),credentials:"omit",cache:"no-store",redirect:"error",signal});
  const result=await r.json() as Record<string,unknown>;
  if(!r.ok||!result)throw Error(typeof result?.error==="string"?result.error:"Gemini request did not complete / 未完成，请改用网页方式。");
  if(result.ticket!==ticket||!Array.isArray(result.hashes)||result.hashes[0]!==a.id||result.hashes[1]!==b.id||
    typeof result.raw!=="string"||result.raw.length>50000||typeof result.model!=="string")throw Error("Wrong response / 回复与本轮不符");
  return {raw:result.raw as string,source:"Gemini API · "+result.model+" · "+(result.id||"local request")};
}
