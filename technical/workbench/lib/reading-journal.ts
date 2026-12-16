// Private reflections describe the author’s own observations. Never interpolate into a brief or a run.
export type Reflection={first:string;second:string;later:string;firstSite:number;secondSite:number;beforeReply:boolean};
export const blankReflection=():Reflection=>({first:"",second:"",later:"",firstSite:0,secondSite:0,beforeReply:true});
export const hasReflection=(v:Reflection)=>!!(v.first.trim()||v.second.trim()||v.later.trim()||v.firstSite||v.secondSite);
export function loadReflection(raw:unknown,hash:string):Reflection{
 const r=raw as {hashes?:string[];reflection?:Reflection};
 const fail=()=>{throw Error("Check original and note / 请核对原作与观察记录")};
 if(!hash||!Array.isArray(r?.hashes)||r.hashes[0]!==hash)return fail();
 if(r.reflection===undefined)return blankReflection();
 const v=r.reflection;
 if(!v||typeof v.beforeReply!=="boolean"||![v.first,v.second,v.later].every(s=>typeof s==="string"&&s.length<=700)||
    ![v.firstSite,v.secondSite].every(s=>Number.isInteger(s)&&s>=0&&s<=9))return fail();
 return {first:v.first,second:v.second,later:v.later,firstSite:v.firstSite,secondSite:v.secondSite,beforeReply:v.beforeReply};
}
