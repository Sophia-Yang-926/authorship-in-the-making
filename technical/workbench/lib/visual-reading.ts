// Statistics on the caller's sRGB ImageData. No file, network, model or drawing dependency.
type Tile = { region: string; dark: number; light: number; chroma: number; edge: string; swatch: string };
export type Region = Tile & {
  ridgePct: number | null; colorEdgePct: number | null;
  toneLimits: [number, number, number, number]; // L* <30, <40, >70, >80
  coverage: number; meanL: number; contrastPct: number | null;
  edgePct: number | null; swatchPct: number;
};
type Accent = { color: string; area: number; location: string };
export type VisualReading = { width: number; height: number; ridgeRadius: number; regions: Region[]; accents: Accent[] };

const names = ["Whole", "Top left", "Top center", "Top right", "Middle left", "Center",
  "Middle right", "Bottom left", "Bottom center", "Bottom right"];
const linear = Float64Array.from({ length: 256 }, (_, i) => {
  const c = i / 255;
  return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
});
const labF = (t: number) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
const round = (v: number) => Math.round(v * 100) / 100;
const percent = (part: number, total: number) => total ? round(100 * part / total) : 0;
const rgb = (b: Bin) => b.weight ? "#" + [b.r, b.g, b.b].map(c =>
  Math.round(c / b.weight).toString(16).padStart(2, "0")).join("").toUpperCase() : "#FFFFFF";

function bin() { return { weight: 0, r: 0, g: 0, b: 0 }; }
type Bin = ReturnType<typeof bin>;
function addColor(b: Bin, w: number, r: number, g: number, blue: number) {
  b.weight += w; b.r += r * w; b.g += g * w; b.b += blue * w;
}
function counters() {
  return { n: 0, mass: 0, L: 0, C: 0, dark: 0, light: 0, d30:0, d40:0, l70:0, l80:0, pairs: 0, strong: 0,
    tested: 0, edges: 0, colorEdges: 0, ridges: 0, eligible: 0, xx: 0, yy: 0, xy: 0, samples: 0,
    colors: Array.from({ length: 512 }, bin) };
}
type Counts = ReturnType<typeof counters>;

function finish(a: Counts, index: number): Region {
  const total = a.xx + a.yy;
  const coherence = total && Math.hypot(a.xx - a.yy, 2 * a.xy) / total;
  // The major eigenvector is a gradient normal. Rotate by 90° for the boundary tangent.
  const angle = Math.round(90 + Math.atan2(2 * a.xy, a.xx - a.yy) * 90 / Math.PI) % 180;
  const edge = !a.mass ? "Empty" : a.samples < 4 ? "Unclear" : coherence < .35 ? "Mixed" : angle + "°";
  const color = a.colors.reduce((best, b) => b.weight > best.weight ? b : best);
  return { region: names[index],
    toneLimits:[percent(a.d30,a.mass),percent(a.d40,a.mass),percent(a.l70,a.mass),percent(a.l80,a.mass)],
    ridgePct:a.eligible?percent(a.ridges,a.eligible):null,
    colorEdgePct:a.tested?percent(a.colorEdges,a.tested):null, coverage: percent(a.mass, a.n),
    dark: percent(a.dark, a.mass), light: percent(a.light, a.mass),
    meanL: a.mass ? round(a.L / a.mass) : 0, chroma: a.mass ? round(a.C / a.mass) : 0,
    edge, swatch: rgb(color), swatchPct: percent(color.weight, a.mass),
    contrastPct: a.pairs ? percent(a.strong, a.pairs) : null,
    edgePct: a.tested ? percent(a.edges, a.tested) : null };
}

/** Straight (non-premultiplied) RGBA. Alpha weights area, not perceived paint opacity.
 *  Dark and light use L* < 35 and > 75. Neighbor contrasts are anchored at the
 *  right or lower sample and use the smaller alpha. Gradients do not cross holes. */
export function readPixels(data: Uint8ClampedArray, width: number, height: number): VisualReading {
  const count = width * height;
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
      width < 1 || height < 1 || count > 4_194_304 || data.length !== count * 4)
    throw new Error("Expected RGBA samples for up to 4,194,304 pixels.");

  const fields = names.map(counters);
  const values = new Float32Array(count);
  const ridgeRadius=Math.max(1,Math.min(4,Math.round(Math.max(width,height)/320)));
  const hues = Array.from({ length: 12 }, () => ({ ...bin(), cells: new Float64Array(10) }));
  // A three-row window provides centered differences without a full second raster.
  const stride = 3 * width;
  const lab = new Float32Array(stride * 3);
  const whole = fields[0];
  const cellAt = (x: number, y: number) =>
    1 + Math.floor((x + .5) * 3 / width) + 3 * Math.floor((y + .5) * 3 / height);

  for (let y = 0; y < height; y++) {
    const row = (y % 3) * stride, prev = ((y + 2) % 3) * stride;
    for (let x = 0; x < width; x++) {
      const id = cellAt(x, y), cell = fields[id], p = (y * width + x) * 4;
      whole.n++; cell.n++;
      const alpha = data[p + 3] / 255;
      if (!alpha) continue;
      const R = data[p], G = data[p + 1], B = data[p + 2];
      const r = linear[R], g = linear[G], b = linear[B];
      const fx = labF((.4124564 * r + .3575761 * g + .1804375 * b) / .95047);
      const fy = labF(.2126729 * r + .7151522 * g + .0721750 * b);
      const fz = labF((.0193339 * r + .1191920 * g + .9503041 * b) / 1.08883);
      const L = Math.max(0, Math.min(100, 116 * fy - 16)), A = 500 * (fx - fy), V = 200 * (fy - fz);
      const C = Math.sqrt(A * A + V * V);
      values[p/4]=L;
      const k = row + 3 * x;
      lab[k] = L; lab[k + 1] = A; lab[k + 2] = V;
      const slot = ((R >> 5) << 6) | ((G >> 5) << 3) | (B >> 5);
      if (C >= 18) {
        const h = Math.floor(Math.atan2(V, A) * 6 / Math.PI + 12) % 12;
        addColor(hues[h], alpha, R, G, B);
        hues[h].cells[id] += alpha;
      }
      const left = x ? Math.min(data[p - 1] / 255, alpha) : 0;
      const up = y ? Math.min(data[p + 3 - 4 * width] / 255, alpha) : 0;
      const strong = (left && Math.abs(L - lab[k - 3]) >= 30 ? left : 0)
        + (up && Math.abs(L - lab[prev + x * 3]) >= 30 ? up : 0);
      for (let i = 0; i < 2; i++) {
        const a = i ? cell : whole;
        a.mass += alpha; a.C += C * alpha; a.L += L * alpha;
        if (L < 30) a.d30 += alpha;
        if (L < 40) a.d40 += alpha;
        if (L > 70) a.l70 += alpha;
        if (L > 80) a.l80 += alpha;
        if (L < 35) a.dark += alpha;
        if (L > 75) a.light += alpha;
        a.pairs += left + up; a.strong += strong;
        addColor(a.colors[slot], alpha, R, G, B);
      }
    }
    if (y < 2) continue;
    // Sum the 2x2 structure tensor across L*, a*, b* for chromatic edges as well.
    for (let x = 1; x < width - 1; x++) {
      const p = ((y - 1) * width + x) * 4 + 3;
      const w = Math.min(data[p], data[p - 4], data[p + 4], data[p - width * 4], data[p + width * 4]) / 255;
      if (!w) continue;
      const cell = fields[cellAt(x, y - 1)];
      whole.tested += w; cell.tested += w;
      let xx = 0, yy = 0, xy = 0, dL2 = 0;
      for (let ch = 0; ch < 3; ch++) {
        const z = x * 3 + ch;
        const dx = (lab[prev + z + 3] - lab[prev + z - 3]) / 2;
        const dy = (lab[row + z] - lab[((y + 1) % 3) * stride + z]) / 2;
        if(ch===0)dL2=dx*dx+dy*dy;
        xx += dx * dx; yy += dy * dy; xy += dx * dy;
      }
      if (xx + yy < 12 * 12) continue;
      for (let i = 0; i < 2; i++) {
        const a = i ? cell : whole;
        if(dL2<36 && xx+yy-dL2>=144)a.colorEdges+=w;
        a.edges += w; a.samples++; a.xx += w * xx; a.yy += w * yy; a.xy += w * xy;
      }
    }
  }
  // A dark dip between two lighter flanks is a place to look at, never a stroke count.
  // Include a pixel once if either orthogonal direction qualifies. Do not cross alpha holes.
  const d=ridgeRadius;
  for(let y=d;y<height-d;y++)for(let x=d;x<width-d;x++){
    const k=y*width+x,alpha=data[4*k+3];
    if(!alpha) continue;
    let ax=alpha,ay=alpha;
    for(let i=1;i<=d;i++){
      ax=Math.min(ax,data[(k-i)*4+3],data[(k+i)*4+3]);
      ay=Math.min(ay,data[(k-i*width)*4+3],data[(k+i*width)*4+3]);
    }
    const eligible=Math.max(ax,ay)/255;
    if(!eligible)continue;
    const limit=values[k]+12;
    const hit=Math.max(Math.min(values[k-d],values[k+d])>=limit?ax:0,
      Math.min(values[k-d*width],values[k+d*width])>=limit?ay:0)/255;
    const cell=fields[cellAt(x,y)];
    whole.eligible+=eligible;cell.eligible+=eligible;whole.ridges+=hit;cell.ridges+=hit;
  }
  const accents = hues.filter(b => b.weight > 0 && b.weight >= .001 * whole.mass && b.weight <= .03 * whole.mass)
    .sort((a, b) => b.weight - a.weight).slice(0, 3)
    .map(b => ({ color: rgb(b), area: percent(b.weight, whole.mass),
      location: names[b.cells.indexOf(Math.max(...b.cells))] }));
  return { width, height, ridgeRadius, regions: fields.map(finish), accents };
}

export function readingTiles(r: VisualReading): Tile[] {
  return r.regions.map(({ region, dark, light, chroma, edge, swatch }) =>
    ({ region, dark, light, chroma, edge, swatch }));
}

export function readingSummary(r: VisualReading): string {
  if (r.regions[0].edge === "Empty") return "No visible pixels. Ask for a visible image before making proposals.";
  const lines = [
    "Sample " + r.width + "x" + r.height + " sRGB D65 Lab. Alpha weights area, not paint opacity. Compare within this sample.",
    "Columns: coverage%, mean L*, dark% (L*<35), light% (L*>75), mean C*, main RGB bin (8 levels/channel), adjacent |dL*|>=30 %, edge %, edge tangent clockwise from right (mod 180).",
    "Edges use Lab gradient >=12 per pixel. Color boundaries and texture count too. Do not infer stroke counts, order or pressure. Verify with the image.",
  ];
  for (const t of r.regions) lines.push(t.region + ": " + (t.edge === "Empty" ? "empty" :
    [t.coverage, t.meanL, t.dark, t.light, t.chroma, t.swatch, t.contrastPct ?? "-", t.edgePct ?? "-", t.edge].join(" ")));
  if (r.accents.length) lines.push("Minor hue sectors (30°, C*>=18, 0.1–3% area), mean color and peak cell: "
    + r.accents.map(a => a.color + " " + a.area + "% " + a.location).join(", "));
  return lines.join("\n");
}

export function detailSummary(r:VisualReading){
  const values=(key:"ridgePct"|"colorEdgePct")=>r.regions.map(v=>v[key]??"-").join(" ");
  return [
    "Whole then nine tiles in row order. Candidate dark details, % with both flanks at least 12 L* brighter at ±"+r.ridgeRadius+" px along x or y: "+values("ridgePct"),
    "Chromatic boundaries with weak lightness change, % (ab gradient >=12 and L* gradient <6): "+values("colorEdgePct"),
    "Only locate areas for visual checking. Dots, gaps, texture and sampling all affect these proxies. They cannot identify a line group."
  ].join("\n");
}
