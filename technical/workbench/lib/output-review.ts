import type {Direction} from "./reading-brief";
import type {Review} from "./reading-session";

// Post-generation interpretation never changes what the archived request asked the model to do.
export type PictureReview={
  number:number;id:string;sha256:string;proposal:string;intent:Direction;seed:number;control:number;
  direction:Direction|null;decision:"recognised"|"reject-composition"|"especially-liked";
  label:string;observation:string;point:string;
};
export type ArtistReview={
  schema:"output-review/1";title:string;work:string;date:string;pair:[string,string];reviews:PictureReview[];
  scope:"only-these-files";sharedWithProvider:false;modelTraining:false;publicSelection:null;
};
export const resultDirection=(v:Direction|null)=>v==="vertical"?"纵向":v==="horizontal"?"横向":"未归类";
export function reviewForPair(data:ArtistReview|undefined,a?:string,b?:string,blind=false){
  if(blind||!a||!b||data?.schema!=="output-review/1"||data.scope!=="only-these-files"||
     data.pair[0]!==a||data.pair[1]!==b)return undefined;
  return data;
}
export function reviewForOutput(data:ArtistReview|undefined,digest?:string){
  if(!digest||!/^[a-f0-9]{64}$/.test(digest))return undefined;
  return data?.reviews.find(r=>r.sha256===digest);
}
// Explicit local copy, separate from choosing a proposal. Do not overwrite, truncate or escalate sharing.
export function appendObservation(current:Review,r:PictureReview):Review{
  if(current.scope!=="private"||!r.point.trim()||current.note.includes(r.point))return current;
  const note=[current.note,r.point].filter(Boolean).join("\n");
  return note.length>500?current:{...current,note};
}
