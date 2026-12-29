import {lineD} from './geometry.mjs';

const MAX_PATHS = 64, MAX_POINTS = 125;
const validColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
const validPoint = p => Array.isArray(p) && p.length === 2 &&
  p.every(n => Number.isFinite(n) && n >= 0 && n <= 1);
const validPath = p => Array.isArray(p) && p.length >= 2 && p.length <= MAX_POINTS && p.every(validPoint);
const clamp = n => Math.min(1, Math.max(0, n));

function canClose(points) {
  if (!validPath(points) || points.length < 3) return false;
  const [x,y] = points[0];
  const second = points.find(([a,b]) => a !== x || b !== y);
  if (!second) return false;
  const [a,b] = second;
  return points.some(([c,d]) => Math.abs((a-x)*(d-y)-(b-y)*(c-x)) > 1e-9);
}

export function cleanStyles(styles, paths) {
  return paths.map((points,i) => {
    const s = Array.isArray(styles) ? styles[i] : null;
    const closed = s?.closed === true && canClose(points);
    const fill = closed && validColor(s.fill) ? s.fill : null;
    const stroke = validColor(s?.stroke) ? s.stroke : '#111111';
    const width = Number.isFinite(s?.width) ? Math.min(32, Math.max(fill ? 0 : 1, s.width)) : 3;
    return {closed,fill,stroke,width,smooth:s?.smooth !== false};
  });
}

// Both renderers consume the same normalized geometry. Only a closed path can carry a fill.
function contours(plan,w,h) {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) throw Error('Invalid guide size.');
  if (!Array.isArray(plan?.paths) || plan.paths.length>MAX_PATHS) throw Error('Invalid guide paths.');
  const styles = cleanStyles(plan.styles,plan.paths);
  return plan.paths.map((points,i) => {
    if (!validPath(points)) throw Error('Invalid guide points.');
    const style = styles[i];
    const d = style.smooth ? lineD(points,w,h) :
      'M ' + points.map(([x,y]) => [x*w,y*h].join(' ')).join(' L ');
    return {...style,d:d + (style.closed ? ' Z' : '')};
  });
}

// A neutral drawing ground keeps both dark and white marks visible to Canny.
// It is independent of the reference painting and never becomes a selectable path.
function guideGround(plan) {
  if (!validColor(plan.ground)) return null;
  const value = plan.ground.toLowerCase();
  return value.slice(1,3) === value.slice(3,5) && value.slice(3,5) === value.slice(5) ? value : null;
}

export function renderPaths(plan,w,h) {
  const ground = guideGround(plan);
  const background = ground ? '<rect data-ground="" width="100%" height="100%" fill="'+ground+'" pointer-events="none"/>' : '';
  return background + contours(plan,w,h).map(({d,stroke,width,fill},i) =>
    '<path data-contour="'+i+'" d="'+d+'" fill="'+(fill||'none')+'" stroke="'+stroke+
    '" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"/>').join('');
}

function surface(w,h,ground='#fff') {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = ground;
  ctx.fillRect(0,0,w,h);
  return ctx;
}

export function guideImage(plan,w,h) {
  const ctx = surface(w,h,guideGround(plan) || '#fff');
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const {d,stroke,width,fill} of contours(plan,w,h)) {
    const path = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (width) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke(path);
    }
  }
  return ctx.canvas.toDataURL('image/png');
}

// The workbench study's measure.py uses Sobel magnitude / 4 on luminance,
// a threshold of 0.15, and a two-pixel exclusion at the image boundary.
function edgeMask(rgba,w,h) {
  if (rgba.length !== w*h*4) throw Error('The guide and draft must have the same resolution.');
  const y = new Float64Array(w*h), edges = new Uint8Array(w*h);
  for (let i=0,j=0;i<y.length;i++,j+=4)
    y[i] = (rgba[j]*.2126 + rgba[j+1]*.7152 + rgba[j+2]*.0722)/255;
  for (let row=2;row<h-2;row++) {
    for (let i=row*w+2;i<(row+1)*w-2;i++) {
      const top = i-w, bottom = i+w;
      const gx = y[top+1]-y[top-1]+2*(y[i+1]-y[i-1])+y[bottom+1]-y[bottom-1];
      const gy = y[bottom-1]-y[top-1]+2*(y[bottom]-y[top])+y[bottom+1]-y[top+1];
      if (gx*gx + gy*gy >= .36) edges[i] = 1;
    }
  }
  return edges;
}

// The two-pixel excluded border on each side prevents a horizontal wrap
// from matching across rows at this four-pixel tolerance.
function edgeCoverage(a,b,offsets) {
  let hits = 0, count = 0;
  for (let i=0;i<a.length;i++) if (a[i]) {
    count++;
    for (const offset of offsets) if (b[i+offset]) { hits++; break; }
  }
  return count ? hits/count : 0;
}

export function edgeScore(guideRGBA,imageRGBA,width,height) {
  const g = edgeMask(guideRGBA,width,height), e = edgeMask(imageRGBA,width,height);
  const offsets = [0];
  for (let dy=-4;dy<=4;dy++) for (let dx=-4;dx<=4;dx++)
    if ((dx||dy) && dx*dx+dy*dy <= 16) offsets.push(dx+dy*width);
  const p = edgeCoverage(e,g,offsets), r = edgeCoverage(g,e,offsets);
  const rounded = n => Number(n.toFixed(5));
  return {precision:rounded(p),recall:rounded(r),f1:p+r ? rounded(2*p*r/(p+r)) : 0,width,height};
}

async function decoded(value) {
  if (typeof value !== 'string') return value;
  const im = new Image();
  im.src = value;
  await im.decode();
  return im;
}

export async function edgeF1(guide,image) {
  const [g,im] = await Promise.all([decoded(guide),decoded(image)]);
  const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
  if (!(w>0 && h>0 && w*h<=5_000_000)) throw Error('The rendered draft has an unsupported resolution.');
  const ctx = surface(w,h);
  function pixels(src) {
    ctx.fillRect(0,0,w,h);
    ctx.drawImage(src,0,0,w,h);
    return ctx.getImageData(0,0,w,h).data;
  }
  return edgeScore(pixels(g),pixels(im),w,h);
}

const editorMarkup = `
  <div class="pe-heading">
    <h2 id="pe-title">Edit the composition guide</h2>
    <div class="pe-row">
      <button data-cmd="undo">Undo</button>
      <button data-cmd="cancel">Cancel</button>
      <button data-cmd="apply" class="primary">Apply changes</button>
    </div>
  </div>
  <div class="pe-body">
    <div class="pe-visual">
      <div class="pe-stage">
        <svg tabindex="0" role="group" aria-label="Composition guide. Use the arrow keys to move the selected point.">
          <image width="100%" height="100%" opacity=".34" preserveAspectRatio="none"/>
          <g class="pe-lines"></g><g class="pe-handles"></g>
        </svg>
      </div>
      <div class="pe-row pe-toolbar">
        <button data-cmd="new">Draw a path</button>
        <button data-cmd="finish">Finish path</button>
        <button data-cmd="discard">Discard path</button>
        <label><input type="checkbox" name="ref" checked> Show reference</label>
      </div>
      <p role="status" aria-live="polite"></p>
    </div>
    <div class="pe-controls">
      <label>Selected path<select name="path"></select></label>
      <div class="pe-row">
        <button data-cmd="back">Move backward</button>
        <button data-cmd="front">Move forward</button>
        <button data-cmd="delete">Delete path</button>
      </div>
      <label>Path type<select name="type">
        <option value="line">Open line</option>
        <option value="outline">Closed outline</option>
        <option value="solid">Filled shape</option>
      </select></label>
      <label class="pe-smooth"><input type="checkbox" name="smooth"> Smooth curves</label>
      <div class="pe-colors">
        <label>Stroke<input type="color" name="stroke"></label>
        <label>Width in px<input type="number" name="width" min="0" max="32" step="1"></label>
        <label>Fill<input type="color" name="fill"></label>
      </div>
      <div class="pe-palette" role="group" aria-label="Colors from the flat study"></div>
      <label>Selected point<select name="point"></select></label>
      <div class="pe-row">
        <button data-cmd="insert">Add point</button>
        <button data-cmd="remove">Delete point</button>
      </div>
    </div>
  </div>`;

export function openPathEditor({plan,flat,onApply,palette=[],width,height}) {
  let {paths} = structuredClone(plan);
  if (!paths.length || paths.length>MAX_PATHS || !paths.every(validPath)) throw Error('Invalid guide paths.');
  let styles = cleanStyles(plan.styles,paths);
  const original = JSON.stringify({paths,styles});
  const colors = [...new Set(palette.map(p => p?.hex || p).filter(validColor))].slice(0,12);
  const dlg = document.createElement('dialog');
  dlg.className = 'pathEditor';
  dlg.setAttribute('aria-labelledby','pe-title');
  dlg.innerHTML = editorMarkup;
  const $ = sel => dlg.querySelector(sel);
  const button = name => $('[data-cmd="'+name+'"]');
  const field = name => $('[name="'+name+'"]');
  const board = $('svg'), reference = $('image'), status = $('[role="status"]');
  // Put the ground behind the optional tracing image in the editor.
  board.style.backgroundColor = guideGround(plan) || '';
  let w = width || 768, h = height || 768;
  let index = 0, point = 0, drawing = false, drag = null;
  const undo = [];
  const snapshot = () => structuredClone({paths,styles,index,point,drawing});
  const remember = () => {
    undo.push(snapshot());
    if (undo.length > 64) undo.shift();
  };
  const selected = () => paths[index];
  const style = () => styles[index];
  function validation() {
    const bad = paths.findIndex((p,i) =>
      !validPath(p) || !p.some(([x,y]) => x!==p[0][0] || y!==p[0][1]) ||
      (styles[i].closed && !canClose(p)));
    if (bad===-1) return '';
    return 'Path '+(bad+1)+' needs '+(styles[bad].closed ?
      'at least three points that enclose an area.' : 'at least two distinct points.');
  }
  function notify(text) {
    status.textContent = text || (drawing ? 'Place points on the study, then finish the path.' :
      'Drag a path to move it. Drag a point to reshape the path. Add point inserts a point after the selection.');
  }
  function paint() {
    const r = 5*w/Math.max(10,board.getBoundingClientRect().width);
    const points = selected();
    const handleLine = points.map(([x,y]) => x*w+','+y*h).join(' ');
    const drawn = drawing && points.length<2 ? paths.slice(0,-1) : paths;
    $('.pe-lines').innerHTML = renderPaths({paths:drawn,styles},w,h);
    // A transparent hit target keeps thin strokes draggable at reduced zoom.
    for (const line of $('.pe-lines').querySelectorAll('path')) {
      const target = line.cloneNode();
      target.setAttribute('fill','none');
      target.setAttribute('stroke','transparent');
      target.setAttribute('stroke-width',r*2.6);
      line.before(target);
    }
    $('.pe-handles').innerHTML =
      '<polyline points="'+handleLine+'" stroke="#69524a" stroke-opacity=".68" stroke-dasharray="4 4" fill="none" vector-effect="non-scaling-stroke" pointer-events="none"/>'+
      points.map(([x,y],j) =>
        '<circle data-node="'+j+'" cx="'+x*w+'" cy="'+y*h+'" r="'+(point===j?r*1.3:r)+
        '" fill="'+(point===j?'#794435':'#ffffff')+'" stroke="'+(point===j?'#ffffff':'#372d28')+
        '" stroke-width="1.6" vector-effect="non-scaling-stroke"/>').join('');
  }
  const updateOptions = (name,n,current) => {
    const el = field(name);
    el.replaceChildren();
    for (let i=0;i<n;i++) el.add(new Option((i+1)+' of '+n,i));
    el.selectedIndex = current;
  };
  function update(text) {
    const s = style(), size = selected().length;
    updateOptions('path',paths.length,index);
    updateOptions('point',size,point);
    field('path').disabled = drawing;
    field('point').disabled = !size;
    field('type').value = s.fill?'solid':s.closed?'outline':'line';
    field('smooth').checked = s.smooth;
    field('stroke').value = s.stroke;
    field('width').value = s.width;
    field('width').min = s.fill?0:1;
    field('fill').value = s.fill || '#ffffff';
    field('fill').parentElement.hidden = !s.fill;
    const swatches = $('.pe-palette');
    swatches.hidden = !colors.length;
    for (const item of swatches.children) {
      const label = 'Set '+(s.fill?'fill':'stroke')+' to '+item.dataset.hex;
      item.setAttribute('aria-label',label);
      item.title = label;
    }
    button('back').disabled = drawing || index===0;
    button('front').disabled = drawing || index>=paths.length-1;
    button('delete').disabled = drawing || paths.length<=1;
    button('undo').disabled = !undo.length;
    button('insert').disabled = drawing || size>=MAX_POINTS;
    button('remove').disabled = size<=(drawing?0:s.closed?3:2);
    button('apply').disabled = drawing;
    button('new').disabled = paths.length>=MAX_PATHS;
    button('new').hidden = drawing;
    button('finish').hidden = button('discard').hidden = !drawing;
    board.classList.toggle('pe-draw',drawing);
    notify(text);
    paint();
  }
  for (const hex of colors) {
    const swatch = document.createElement('button');
    swatch.dataset.hex = hex;
    swatch.style.background = hex;
    $('.pe-palette').append(swatch);
  }
  function reorder(offset) {
    const target = index+offset;
    for (const list of [paths,styles]) [list[index],list[target]] = [list[target],list[index]];
    index = target;
  }
  function insert() {
    const p = selected();
    let next = point+1;
    if (next===p.length && !style().closed) next--;
    const a = p[next-1], b = p[next%p.length];
    p.splice(next,0,[(a[0]+b[0])/2,(a[1]+b[1])/2]);
    point = next;
  }
  const commands = {
    new() {
      index = paths.length;
      paths.push([]);
      styles.push({closed:false,fill:null,stroke:'#111111',width:3,smooth:false});
      drawing = true;
      point = 0;
    },
    discard() {
      paths.pop();
      styles.pop();
      index = paths.length-1;
      point = 0;
      drawing = false;
    },
    finish() { drawing = false; },
    back() { reorder(-1); },
    front() { reorder(1); },
    delete() {
      paths.splice(index,1);
      styles.splice(index,1);
      index = Math.min(index,paths.length-1);
      point = 0;
    },
    insert,
    remove() {
      selected().splice(point,1);
      point = Math.max(0,Math.min(point,selected().length-1));
    }
  };
  dlg.addEventListener('click',e => {
    e.stopPropagation();
    const el = e.target.closest('button');
    if (!el || el.disabled || drag) return;
    const {cmd,hex} = el.dataset;
    if (cmd==='cancel') return dlg.close();
    if ((cmd==='finish'||cmd==='apply') && validation()) return notify(validation());
    if (cmd==='apply') {
      // A selection or a reference toggle alone must not change the rendering.
      if (JSON.stringify({paths,styles})!==original)
        onApply({...structuredClone(plan),paths,styles:cleanStyles(styles,paths)});
      return dlg.close();
    }
    if (cmd==='undo') {
      if (undo.length) ({paths,styles,index,point,drawing} = undo.pop());
    } else if (hex) {
      remember();
      style()[style().fill?'fill':'stroke'] = hex;
    } else if (commands[cmd]) {
      remember();
      commands[cmd]();
    }
    update(cmd==='insert'?'Drag the selected point to its new position.':'');
  });
  dlg.addEventListener('change',e => {
    e.stopPropagation();
    const {name,value,checked} = e.target;
    if (name==='ref') return reference.setAttribute('opacity',checked?'.34':'0');
    if (name==='path') { index = Number(value); point = 0; }
    else if (name==='point') point = Number(value);
    else {
      remember();
      const s = style();
      if (name==='type') {
        s.closed = value!=='line';
        s.fill = value==='solid' ? (s.fill || colors[0] || '#b9b2a5') : null;
        if (!s.fill && !s.width) s.width = 1;
      } else if (name==='smooth') s.smooth = checked;
      else if (name==='width') s.width = Math.min(32,Math.max(s.fill?0:1,Math.round(Number(value))));
      else if (name==='stroke'||name==='fill') s[name] = value;
    }
    update(!drawing && validation());
  });
  function position(e) {
    const bounds = board.getBoundingClientRect();
    return [clamp((e.clientX-bounds.left)/bounds.width),clamp((e.clientY-bounds.top)/bounds.height)];
  }
  board.addEventListener('pointerdown',e => {
    if (!e.isPrimary || e.button!==0 || drag) return;
    e.preventDefault();
    board.focus({preventScroll:true});
    const {node,contour} = e.target.dataset;
    const origin = position(e);
    if (node !== undefined) point = Number(node);
    else if (drawing) {
      if (selected().length>=MAX_POINTS) return notify('This path has reached its point limit. Finish the path to continue.');
      remember();
      point = selected().push(origin)-1;
      update();
      return;
    } else if (contour !== undefined) {
      index = Number(contour);
      point = 0;
    } else return;
    board.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId,origin,before:selected(),whole:node===undefined,started:false};
    update();
  });
  board.addEventListener('pointermove',e => {
    if (!drag || drag.id!==e.pointerId) return;
    const q = position(e);
    if (!drag.started) { remember(); drag.started = true; }
    if (drag.whole) {
      const offset = q.map((v,k) => {
        const coords = drag.before.map(p=>p[k]);
        return Math.max(-Math.min(...coords),Math.min(1-Math.max(...coords),v-drag.origin[k]));
      });
      paths[index] = drag.before.map(([x,y])=>[clamp(x+offset[0]),clamp(y+offset[1])]);
    } else selected()[point] = q;
    paint();
  });
  board.addEventListener('lostpointercapture',() => {
    drag = null;
    update(!drawing && validation());
  });
  board.addEventListener('keydown',e => {
    if (drag || !selected().length) return;
    if (e.key==='Delete' || e.key==='Backspace') {
      e.preventDefault();
      button('remove').click();
      return;
    }
    const vector = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if (!vector) return;
    e.preventDefault();
    if (!e.repeat) remember();
    const step = e.shiftKey?10:1;
    const [x,y] = selected()[point];
    selected()[point] = [clamp(x+vector[0]*step/w),clamp(y+vector[1]*step/h)];
    update();
  });
  function fitBoard() {
    const bounds = $('.pe-stage').getBoundingClientRect();
    const ratio = Math.min(bounds.width/w,bounds.height/h);
    board.style.width = w*ratio+'px';
    board.style.height = h*ratio+'px';
    board.setAttribute('viewBox','0 0 '+w+' '+h);
    paint();
  }
  const observer = new ResizeObserver(fitBoard);
  dlg.addEventListener('close',() => { observer.disconnect(); dlg.remove(); },{once:true});
  document.body.append(dlg);
  dlg.showModal();
  observer.observe($('.pe-stage'));
  fitBoard();
  update();
  if (flat) {
    reference.setAttribute('href',flat);
    decoded(flat).then(img => {
      if (!dlg.isConnected) return;
      w = width || img.naturalWidth;
      h = height || img.naturalHeight;
      fitBoard();
    }).catch(() => notify('The reference could not be displayed. The guide is still editable.'));
  } else field('ref').parentElement.hidden = true;
  return dlg;
}
