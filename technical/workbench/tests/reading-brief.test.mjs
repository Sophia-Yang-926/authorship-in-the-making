import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBrief, readReply, adopt, method } from '../lib/reading-brief.ts';

// Only protocol tokens. Tests never call a provider or prepare a model run.
const ticket = 'R-021';
function reply() {
  return {
    ticket,
    relations: [1, 2].map(i => ({ where: 'W'+i, seen: 'S'+i, comparison: 'C'+i, inference: 'I'+i })),
    uncertain: 'U', translation: 'T',
    proposals: ['horizontal','vertical','vertical','horizontal'].map((direction,i) => ({
      direction, evidence: i%2+1, title:'T'+i, preserve:'P'+i, change:'C'+i,
      reason:'R'+i, test:'X'+i, prompt:'Q '+i,
    })),
  };
}
function parse(change = () => {}) {
  const input = reply();
  change(input);
  return readReply(JSON.stringify(input),ticket);
}

test('instructions ask the provider to invent options and contain no populated example or layout',()=>{
  const text = makeBrief(ticket,'A_00','B_00');
  assert.match(text,/TEXT ONLY/);
  assert.match(text,/No composition is supplied/);
  assert.match(text,/YOU invent/);
  assert.match(text,/two per direction/);
  assert.match(text,/Do not force figurative content/);
  assert.doesNotMatch(text,/for example|e\.g\.|such as|example\s*:|(?:https?:\/\/|<svg\b)/i);
  assert.ok(text.includes('A\nA_00\n\nB\nB_00'));
  const schema = JSON.parse(text.split('\n').find(s=>s.startsWith('{')));
  assert.equal(schema.ticket,ticket);
  assert.deepEqual(schema.proposals.map(p=>p.direction),['vertical','horizontal']);
  for (const item of [...schema.proposals,...schema.relations]) {
    for(const [k,v] of Object.entries(item)) if(!['direction','evidence'].includes(k)) assert.equal(v,'');
  }
  const prior='X_1"\nX_2';
  const retry = makeBrief('R-022','A_00','B_00',prior,true);
  assert.match(retry,/plain Chinese/);
  assert.ok(retry.endsWith(JSON.stringify(prior)));
  assert.ok(!retry.includes(ticket));
});

test('accept raw or fenced valid JSON and preserve order without importing a provider selection',()=>{
  const input = reply();
  input.selected = 0;
  input.proposals[0].selected = true;
  input.proposals[0].proposalOrigin = 'X';
  const raw = JSON.stringify(input);
  for (const source of [raw,'  ```JSON\n'+raw+'\n```  ','```\n'+raw+'\n```']) {
    const clean = readReply(source,ticket);
    assert.deepEqual(clean,reply());
    for (const i of [undefined,null,-1,4]) assert.throws(()=>adopt(clean,i,'X',''),/Choose/);
  }
});

test('reject stale artwork or round tickets and reject malformed, oversized and incomplete replies',()=>{
  assert.throws(()=>readReply(JSON.stringify(reply()),'R-022'),/request/);
  assert.throws(()=>readReply(JSON.stringify({...reply(),ticket:''}),''),/request/);
  assert.throws(()=>readReply('null',ticket),/request/);
  assert.throws(()=>readReply('X'.repeat(50001),ticket),/long/);
  for (const s of ['','{','['+JSON.stringify(reply()),'X'+JSON.stringify(reply())]) {
    assert.throws(()=>readReply(s,ticket),/JSON/);
  }
  for (const value of [null,[],[{}],Array(5).fill({})]) {
    assert.throws(()=>parse(r=>{r.relations=value;}),/observations/);
  }
  for (const value of [null,[],Array(3).fill({}),Array(5).fill({})]) {
    assert.throws(()=>parse(r=>{r.proposals=value;}),/four proposals/);
  }
  for (const key of ['where','seen','comparison','inference']) {
    assert.throws(()=>parse(r=>{r.relations[0][key]='  ';}),/field/);
  }
  for (const key of ['title','preserve','change','reason','test','prompt']) {
    for (const value of [null,'  ',123,'X'.repeat(901)]) {
      assert.throws(()=>parse(r=>{r.proposals[0][key]=value;}),/field/);
    }
  }
  for(const key of ['uncertain','translation']) assert.throws(()=>parse(r=>{delete r[key];}),/field/);
});

test('evidence links are one-based and must point to an existing observation',()=>{
  for (const n of [0,3,-1,1.5,'1',null,false]) {
    assert.throws(()=>parse(r=>{r.proposals[0].evidence=n;}),/link/);
  }
  const result=parse(r=>{
    r.relations.push({...r.relations[0],where:'W3'},{...r.relations[1],where:'W4'});
    r.proposals[0].evidence=4;
  });
  const note=JSON.parse(adopt(result,0,'Q 0','').proposalOrigin);
  assert.equal(note.relation.where,'W4');
});

test('both directions require two proposals and four distinct normalized prompts',()=>{
  assert.throws(()=>parse(r=>{r.proposals[0].direction='X';}),/direction/);
  for (const direction of ['horizontal','vertical']) {
    assert.throws(()=>parse(r=>{r.proposals.forEach(p=>{p.direction=direction;});}),/distinct/);
  }
  for (const index of [1,3]) {
    assert.throws(()=>parse(r=>{r.proposals[index].prompt='  q   0 \n';}),/distinct/);
  }
});

test('explicit adoption preserves untouched provider text, evidence, provenance and author revision',()=>{
  const data = parse();
  const chosen = adopt(data,1,'Q 1','X0');
  const revised = adopt(data,1,'Q 1a','X1');
  const origin = JSON.parse(revised.proposalOrigin);
  assert.equal(JSON.parse(chosen.proposalOrigin).artist,'selected');
  assert.equal(revised.prompt,'Q 1a');
  assert.equal(origin.artist,'edited');
  assert.equal(origin.note,'X1');
  assert.equal(origin.method,method);
  assert.match(origin.source,/manual import.*unverified/);
  assert.equal(origin.ticket,ticket);
  assert.equal(origin.uncertain,data.uncertain);
  assert.equal(origin.translation,data.translation);
  assert.deepEqual(origin.original,reply().proposals[1]);
  assert.deepEqual(origin.relation,reply().relations[1]);
  assert.deepEqual(data,reply());
  assert.throws(()=>adopt(data,0,'  ',''),/field/);
  assert.throws(()=>adopt(data,0,'X'.repeat(4001),''),/field/);
});

test("provider messages are separate from partial JSON and cannot become proposals",()=>{
 for (const note of ["I seem to be encountering an error. Can I try something else for you?", "I'm having a hard time fulfilling your request. Can I help you with something else instead?", "暂时无法回复。"]) {
   assert.throws(()=>readReply(note,ticket),/No JSON proposal found/);
 }
 assert.throws(()=>readReply('{"ticket":',ticket),/incomplete JSON/);
});
