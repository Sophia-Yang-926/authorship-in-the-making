import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createHash } from "node:crypto"
import { vectorFor } from "../vector.mjs"
import { makeBrief } from "../revision-brief.mjs"

const base = new URL("../../../", import.meta.url)
const read = path => readFileSync(new URL(path, base))
const json = path => JSON.parse(read(path))
const digest = data => createHash("sha256").update(data).digest("hex")
const guides = json("evidence/guides.json")
const runs = json("evidence/runs.json")

test("submitted guides correspond to the archived path sequences and model inputs", () => {
  assert.equal(Object.keys(guides).length, 30)
  for (const [name, receipt] of Object.entries(guides)) {
    let plan = json(receipt.proposal)
    if (plan.reuse) plan = json(plan.reuse)
    const vector = vectorFor(plan.bg, plan.paths, receipt)
    assert.equal(plan.paths.length, receipt.paths, name)
    assert.equal(digest(vector), receipt.vectorSha, name)
    assert.equal(digest(read(receipt.file)), receipt.inputSha, name)
    assert.ok(Object.values(runs[name].inputs).includes(receipt.file), name)
  }
  assert.equal(new Set(Object.values(guides).map(g => g.vectorSha)).size, 12)
})

test("an invalid background, injected markup or incomplete path cannot be rendered", () => {
  const spec = {w:512,h:896}
  assert.throws(() => vectorFor(266, [[0,2,"M 0 0 L 1 1"]], spec))
  assert.throws(() => vectorFor(128, [[0,2,'M 0 0 L 1 1" onload="1']], spec))
  assert.throws(() => vectorFor(128, [[0,2,"M 0 0 L 1"]], spec))
})

test("feedback and intended direction are bound to a new revision brief", () => {
  const fields = {mode:"V",note:"Keep short interruptions.",prior:{title:"Study",change:"Reduce",prompt:"Test"},
    parentName:"draft.png",pair:"example",files:{"photo.jpg":1,"flat.png":2},settings:{width:512,height:896},negative:""}
  const response = makeBrief(fields)
  assert.ok(response.brief.includes(fields.note))
  assert.equal(response.tag, makeBrief({...fields}).tag)
  assert.notEqual(response.tag, makeBrief({...fields,mode:"H"}).tag)
  assert.notEqual(response.tag, makeBrief({...fields,note:""}).tag)
  assert.throws(() => makeBrief({...fields,mode:"unknown"}))
})
