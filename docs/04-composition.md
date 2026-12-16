# 04 · Composition and visual weight

[Project overview](../README.md) · [Landscape-oriented portfolio plates](https://jimengyang.com/#project/authorship/tools)

A **vertical** exploration keeps the subject or identity of the forms and changes a spatial relationship. A **horizontal** exploration gives an existing relationship a different compositional role. The labels describe development of an idea. They are independent of the aspect ratio and display rotation.

I use two separate labels. The request records my intention before rendering. The review describes what I can actually see afterward. I can retain an image while disagreeing with the requested direction.

## Reclassifying Lotus Leaves

| Initial proposal | Reference alone | With a layout | My reading of the results |
| --- | --- | --- | --- |
| Vertical 1 | [Initial render](../evidence/outputs/04V1S.png) | [Guided render](../evidence/outputs/04V1layout.png) | The initial abstraction still suggested leaves through blue-green marks, pale segments and shadow. I rejected the guided version because one central form held my gaze. |
| Vertical 2 | [Initial render](../evidence/outputs/04V2S.png) | [Guided render](../evidence/plates/trials/lotus-reference.png) | I read both versions as horizontal. The guided version preserved organic forms and palette but lost some pale yellow and orange accents. I used it for the local color study. |

In the [initial renders](../evidence/baselines.tsv), the prompt described the layout and the reference supplied image features. The later graphs added a drawing. For V1 I retained the one complete, independently valid object from a restarted text stream. I did not reconstruct any missing coordinates. The [validator](../technical/workbench/lib/spatial-plan.mjs) rejects incomplete paths and ambiguous payloads.

## From observation to a guide

1. The [web exchange](../technical/workbench/lib/web-composition.ts) asks for observations before proposals. I manually transfer the response and review the evidence, the intended change and the risk.
2. The [layout contract](../technical/workbench/lib/spatial-plan.mjs) asks for a background value and paths. Each path specifies a gray value, stroke width and geometry. A width of zero denotes a filled shape.
3. The [serializer](../technical/workbench/vector.mjs) preserves path order and coordinates. A drawing becomes a spatial input to ControlNet. I retain the model’s proposal separately from any artist edits.
4. A [test](../technical/workbench/tests/guides.test.mjs) rebuilds 12 distinct vectors used in 30 guided entries. Vector digests and submitted input digests are checked separately because preparing a PNG for the renderer can change its file encoding.

In the revised blind comparison I recognized [the new leaf arrangement](../evidence/proposals/r17.json) as vertical and [the landscape](../evidence/proposals/r31.json) as horizontal. I retained both. R31 **reused the geometry of [R16](../evidence/proposals/r16.json)** while revising the words. I count these as two renders of a single layout. The proposals have different histories, so their artistic comparison cannot isolate direction as a causal variable.

## A diagnostic for a heavy center

I measured multiscale contrast to flag compositions worth inspecting. The [calculation](../technical/workbench/measure.py) scales the short side to 192 samples, converts to CIELAB and takes the magnitude of differences between Gaussian smoothings at three scale pairs. It normalizes each map and averages them before summing a 3 × 3 grid.

The center cell accounted for 16.099% in the rejected V1 layout, 9.602% in R17 and 6.847% in R31. [All regional shares](../evidence/contrast.json) are available. These are descriptive comparisons across different compositions. A high-contrast region can matter less to a person than a recognizable object. I have no gaze measurements and do not classify centered compositions as errors.

## An unsuccessful change of rule

In an earlier flower study I asked for lines to determine the boundaries of the color fields. In [one proposal](../evidence/plates/decisions/fragments.png) the stem broke up. In [another](../evidence/plates/decisions/intervals.png) the flowers moved. The lines still connected the flowers. A new arrangement alone did not satisfy my criterion.

[Next section · Rendering and training](05-models.md)
