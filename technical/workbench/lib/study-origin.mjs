// A match certifies file identity for the archived study, not agreement with an artist.
import {pairs,excluded} from "./archive-index.mjs";
export function originCheck(a,b){
 if(excluded.includes(b)||excluded.includes(a))return "excluded";
 const original=pairs.find(p=>p.a.includes(a)),study=pairs.find(p=>p.b===b);
 if(pairs.some(p=>p.b===a||p.a.includes(b)))return "role";
 if(original&&study)return original===study?"verified":"mismatch";
 if(original||study)return "variant";
 return "unknown";
}
export function ineligible(a,b){
 return ["excluded","mismatch","role"].includes(originCheck(a,b));
}
