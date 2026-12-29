// A fresh attempt ID follows each explicit approval. Never replay a failed POST.
const client=crypto.randomUUID();
const endpoint=location.origin==='https://jimengyang.com'
  ? 'https://authorship-making-p3-sophia.tgnxnbmptj.chatgpt.site/api/studio'
  : '/api/studio';
export async function availability(){
  try{
    const r=await fetch(endpoint+'?client='+client,{credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(16000)});
    if(r.ok){
      const state=await r.json();
      if(typeof state?.cloud==='boolean'&&typeof state.gemini==='boolean')return state;
    }
  }catch{}
  return {cloud:false,gemini:false,study:false,disconnected:true};
}
export async function requestStep(op,payload){
  let response;
  try{
    response=await fetch(endpoint,{method:'POST',credentials:'omit',redirect:'error',
      signal:AbortSignal.timeout(149000),referrerPolicy:'same-origin',
      headers:{'Content-Type':'application/json','X-Studio-Intent':'confirm'},
      body:JSON.stringify({...payload,op,client,approved:true,requestId:crypto.randomUUID()})});
  }catch{throw Error('The cloud service did not respond in time. Your study is unchanged. No automatic retry was sent.')}
  const result=await response.json().catch(()=>null);
  if(!response.ok||!result)throw Error(result?.error||'The service could not finish. Your work is unchanged.');
  return result;
}
