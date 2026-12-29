// Read an explicit request to use the existing contrast grid. A percentage
// describes the image, not attention or the merit of the composition.
import {places,bands} from './contrast.mjs?v=23';
export function gridCheck(note){
 const s=String(note||'').toLowerCase().replace(/[‑–—-]/g,' ').replace(/\s+/g,' ');
 if(!/\bcontrast\b/.test(s)||!/\b(?:cell|square|grid|third|proportion|percentage|percent|share|fraction|total|distribution|concentration|3 ?[x×] ?3|scale|middle|cent(?:er|re)|corner)\b/.test(s))return;
 if(!/\b(?:compare|what|where|how much|how is|how does|measure|calculate|check|inspect|show|see|share|percentage|fraction|quantify|read|report)\b/.test(s)||
    /\b(?:increase|change the contrast|reduce|decrease|adjust|tone down|too (?:low|high|bright)|open up|soften|sample (?:the |a )?(?:color|colour|pixel)|improve|repaint|move the|push the)\b/.test(s))return;
 const locations=[
  /\b(?:upper|top) left\b/,/\b(?:upper|top) (?:middle|cent(?:er|re))\b/,/\b(?:upper|top) right\b/,
  /\b(?:middle|cent(?:er|re)) left\b|\bleft (?:middle|cent(?:er|re))\b/,/\b(?:middle|central|cent(?:er|re))\b/,/\b(?:middle|cent(?:er|re)) right\b|\bright (?:middle|cent(?:er|re))\b/,
  /\b(?:lower|bottom) left\b/,/\b(?:lower|bottom) (?:middle|cent(?:er|re))\b/,/\b(?:lower|bottom) right\b/
 ];
 const key=s.replace(/\b(?:upper|lower|bottom|top) (?:middle|cent(?:er|re))\b|\b(?:middle|cent(?:er|re)) (?:left|right)\b|\b(?:left|right) (?:middle|cent(?:er|re))\b/g,'');
 const matches=locations.map((v,i)=>v.test(i===4?key:s)?i:-1).filter(i=>i>=0);
 const cell=matches.length===1?matches[0]:undefined;
 const band=/\b(?:fine detail|finest scale|smallest scale)\b/.test(s)?1:/\b(?:intermediate|medium scale)\b/.test(s)?2:/\b(?:broad shapes|coarsest scale|largest scale)\b/.test(s)?3:0;
 const source=/\b(?:original (?:painting|image)|the original|source (?:painting|image))\b/.test(s);
 const reason=cell==null?
   'Compare the nine regions in the table. Each percentage is the share of total contrast in one cell.':
   'Compare the '+places[cell].toLowerCase()+' cell across drafts. Its percentage is the share of total contrast in that cell.';
 return {cell,band,source,reason,check:(band?'Selected scale. '+bands[band]+'. ':'The initial view averages the three scales. ')+'Check the baseline before recording the comparison.'};
}

