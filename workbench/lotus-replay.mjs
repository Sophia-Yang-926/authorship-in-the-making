import {data, rejected, flatURL} from './lotus-archive.mjs';
import {toEditorGuide} from './guide-paths.mjs';

// Archive keys are local to the built-in Withered Lotus study. Files and
// geometry always come from this module, never from a saved session URL.
const examples = new Map([
  ['v', [data.v, {
    direction: 'V',
    title: 'Distribute the leaf contours',
    note: 'Place three groups of pale and brown contours around an open center. Keep the fine horizontal lines that cross the leaves.',
    retained: 'Broken leaf contours, fine crossing lines and small ochre marks.',
    change: 'Distribute the contours across the upper left, upper right and lower left.',
    previousRole: '', newRole: ''
  }]],
  ['h', [data.h, {
    direction: 'H',
    title: 'Reinterpret the leaves as islands',
    note: 'Place islands along opposite edges of an open sea. The pale lines that traced the leaves now indicate currents.',
    retained: 'Green forms, pale lines and small yellow accents.',
    change: 'Use the open center to separate two groups of islands.',
    previousRole: 'Green fields described leaves and pale lines followed their edges.',
    newRole: 'The green fields form islands. The pale lines trace currents between them.'
  }]],
  ['rejected', [rejected, {
    direction: 'V',
    title: 'Concentrate the leaves',
    note: 'Group the green forms in the center and surround them with clockwise curves. Leave the outer margins sparsely marked.',
    retained: 'Pale and green leaf forms, brown curves and small yellow marks.',
    change: 'Concentrate the forms and curved lines in the center.',
    previousRole: '', newRole: ''
  }]]
]);

function entryFor(plan) {
  return plan && Object.hasOwn(plan, 'archiveKey') ? examples.get(plan.archiveKey) : null;
}

async function readImage(relative, mime) {
  const response = await fetch(new URL(relative, import.meta.url), {credentials:'omit'});
  if (!response.ok) throw Error('The archived painting study could not be loaded.');
  const bytes = new Uint8Array(await response.arrayBuffer());
  const header = mime === 'image/jpeg' ? [255,216,255] : [137,80,78,71,13,10,26,10];
  if (!header.every((n,i)=>bytes[i] === n)) throw Error('The archived image format is invalid.');
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 16384)
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
  return 'data:' + mime + ';base64,' + btoa(binary);
}

export async function archiveStudy() {
  return readImage(flatURL, 'image/jpeg');
}

export function archivePlan(plan) {
  const entry = entryFor(plan);
  if (!entry) return plan;
  const [{route,prompt,seed,reference,structure}, text] = entry;
  return {...plan, ...text, prompt, seed, reference, structure, ...toEditorGuide(route,512,896)};
}

// Use exact numeric values and set equality on style fields. Property order
// may change during export and re-opening, while path order must not change.
function same(a,b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b) || (Array.isArray(a) && a.length !== b.length)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k=>Object.hasOwn(b,k) && same(a[k],b[k]));
}

export async function archiveGuide(plan) {
  const entry = entryFor(plan);
  if (!entry) return null;
  const [{route,guideURL}] = entry;
  const original = toEditorGuide(route,512,896);
  if (plan.ground !== original.ground || !same(plan.styles,original.styles) || !same(plan.paths,original.paths))
    return null;
  return readImage(guideURL, 'image/png');
}

// Only the built-in example uses archived inputs. The on-screen proposal,
// editor, decision record and printable index must describe the same paths.
export function proposalAt(set,index) {
  const raw=set.plans[index];
  const key=set.archivedLotus&&set.mode==='saved'?['rejected','v',null,'h'][index]:null;
  return key?archivePlan({...raw,archiveKey:key}):raw;
}
