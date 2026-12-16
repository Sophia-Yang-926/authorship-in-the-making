import test from 'node:test';
import assert from 'node:assert/strict';
import { readPixels, readingTiles, readingSummary } from '../lib/visual-reading.ts';

// Numeric RGBA fixtures only. The module is independent of the DOM and any image files.
const black = [0, 0, 0, 255], white = [255, 255, 255, 255], clear = [233, 21, 3, 0];
function sample(w,h,pixel) {
  const data = new Uint8ClampedArray(4*w*h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) data.set(pixel(x,y),4*(y*w+x));
  return readPixels(data,w,h);
}
test('sample size, known D65 red, no mutation, and summary length', () => {
  const p = new Uint8ClampedArray([255,0,0,255]), copy = p.slice();
  const r = readPixels(p,1,1);
  assert.deepEqual(p,copy);
  assert.equal(r.regions[0].meanL,53.24);
  assert.equal(r.regions[0].chroma,104.55);
  assert.equal(r.regions[0].swatch,'#FF0000');
  assert.equal(r.regions[0].contrastPct,null);
  assert.equal(readingTiles(r).length,10);
  assert.equal(readingTiles(r)[5].swatch,'#FF0000');
  assert.ok(readingSummary(r).length<=1700);
  for(const [w,h] of [[2,1],[0,0],[-1,-1],[1.5,1],[1,NaN],[2049,2049]]) {
    assert.throws(()=>readPixels(p,w,h),/RGBA/);
  }
});
test('transparent samples do not affect representative color, contrast or edges', () => {
  const r=sample(9,9,(x,y)=>x===4&&y===4 ? black : clear);
  assert.equal(r.regions[0].dark,100);
  assert.equal(r.regions[0].coverage,1.23);
  assert.equal(r.regions[0].edge,'Unclear');
  assert.equal(r.regions[0].contrastPct,null);
  assert.equal(r.regions[1].edge,'Empty');
  assert.equal(r.regions[5].swatch,'#000000');
  assert.equal(r.regions[5].dark,100);
  assert.match(readingSummary(sample(1,3,()=>clear)),/No visible pixels/);
  const partial=sample(2,1,x=>x ? [255,255,255,127] : black).regions[0];
  assert.equal(partial.dark,66.75);
  assert.equal(partial.light,33.25);
  assert.equal(partial.contrastPct,100);
});
test('overall area counts and row-major cells retain regional information',()=>{
  const r=sample(9,9,(x,y)=>x<3 && y<3 ? black : white);
  const tiles=readingTiles(r);
  assert.equal(tiles[0].dark,11.11);
  assert.equal(tiles[1].dark,100);
  assert.equal(tiles[9].light,100);
  assert.equal(tiles[9].region,'Bottom right');
  assert.equal(r.regions[0].contrastPct,4.17);
  assert.equal(r.regions[0].edge,'Mixed');
  assert.equal(tiles[0].swatch,'#FFFFFF');
  assert.equal(tiles[1].swatch,'#000000');
});
test('angle describes the tangent and neutral fields have no forced direction',()=>{
  const main=fn=>sample(24,24,(x,y)=>fn(x,y) ? white : black).regions[0];
  assert.equal(main(x=>x<12).edge,'90°');
  assert.equal(main((x,y)=>y<12).edge,'0°');
  assert.equal(main((x,y)=>x<y).edge,'45°');
  assert.equal(main((x,y)=>x+y<24).edge,'135°');
  assert.equal(main(()=>true).edge,'Unclear');
  assert.equal(main(()=>true).edgePct,0);
  assert.equal(main(x=>x<12).edgePct,9.09);
});
test('rare hue locations are measured from the input only',()=>{
  const r=sample(10,10,(x,y)=>x!==9 ? white : y===9 ? [255,0,0,255] :
    y===0 ? [0,0,255,255] : y===5 ? [0,255,0,255] : white);
  assert.equal(r.accents.length,3);
  assert.deepEqual(r.accents.find(a=>a.color==='#FF0000'),{color:'#FF0000',area:1,location:'Bottom right'});
  const s=readingSummary(r);
  assert.ok(s.length<=1700);
  assert.match(s,/Color boundaries/);
  assert.match(s,/1% Middle right/);
  assert.deepEqual(sample(5,5,()=>black).accents,[]);
});
