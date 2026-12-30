# Workbench source guide

[Research overview](../../README.md)<br>
[Portfolio workflow](https://jimengyang.com/#project/authorship/directions)<br>
[Verification instructions](../../docs/verification.md)

This folder contains the earlier studio tools. For the browser application, see the [web source](../../workbench/) and the [implementation guide](../README.md).

The workbench keeps three kinds of evidence separate. The proposal records the change requested. The graph records what the renderer received. The review records what I saw in the resulting image. Keeping the three together makes a mistaken interpretation visible.

## Try a local review

Open [review.html](review.html) from a downloaded copy of this folder in a current browser. The interface is in Chinese. Choose two static PNG, JPEG or WebP files and, optionally, an original. Record a first impression before looking at the measurements. A local selection lets you describe a passage separately from the whole image.

The page opens with no sample answers. It computes locally, stores the review in the current browser and lets you export your record. To revisit a saved image, select the same file again. The record uses file fingerprints. The page does not upload images or generate a new one.

## Follow a painting through the workflow

| Stage | Source | What to inspect |
| --- | --- | --- |
| [Photograph and translate](https://jimengyang.com/#project/authorship/reading) | [Instructions](../skills/)<br>[Preflight](preflight.py)<br>[Calibration](calibrate.cjs) | Record the source and the translation as separate versions. Check a tonal correction against a subsequent render. |
| [Analyze](https://jimengyang.com/#project/authorship/line-color) | [Reading brief](lib/reading-brief.ts)<br>[Visual evidence](lib/visual-evidence.ts)<br>[Reading session](lib/reading-session.ts) | Associate an observation with a location in the image. Preserve uncertainty and counterexamples alongside the reading. |
| [Compose](https://jimengyang.com/#project/authorship/tools) | [Web handoff](lib/web-composition.ts)<br>[Path validation](lib/spatial-plan.mjs)<br>[Vector serialization](vector.mjs) | Inspect the suggested relationship and retain the geometry returned by the proposal. Check that the paths can be parsed before using them. |
| [Render](https://jimengyang.com/#project/authorship/models) | [Base graph](generation_engine.py)<br>[Color graph](palette.py)<br>[Structural edit](structure.py) | Trace the reference, drawing, seed and mask to the corresponding nodes in a saved ComfyUI graph. |
| [Revise](https://jimengyang.com/#project/authorship/workbench) | [Review ledger](ledger.mjs)<br>[Measurements](lens.mjs)<br>[Revision brief](revision-brief.mjs) | Separate the first response from the measurements. Match a comment to the version that prompted it before it informs a new brief. |
| [Repaint and fire](https://jimengyang.com/#project/authorship/clay) | [Studio account](../../docs/07-ceramics.md)<br>[Paired photographs](../../results/ceramics/) | Follow the choice of a render into a hand-painted revision. The material decisions have a photographic record. |

## A judgment from another painting

The local studio has a separate [transfer module](judgment.mjs). A review can supply a reason even if the artist declined both images. The artist selects a reason, writes a new instruction and chooses a different work. The module checks the source revision, the target files and the exact wording before the second question. The original comment and artwork stay out of that question. The [tests](tests/judgment.test.mjs) use synthetic records. This source excerpt contains the checks and prompt wording. The standalone review page above remains a separate browser tool.

## A reproducible example

In [Koi R42](../../evidence/proposals/r42.json), the image reviewed for feedback and the image supplying the preserved pixels were different. Compare the [R41 result](../../evidence/plates/trials/fish-first-pass.png) with the [R35 parent](../../evidence/plates/trials/fish-a.png). In the [R42 graph](../../evidence/graphs/r42-bounded-112916.json), follow the image and mask branches to the final composite. The [verification script](../../verify.py) checks the exterior against R35. [Measurement](measure.py), [regional sampling](segment.py) and [stability analysis](stability.py) document the numerical comparisons.

## Software boundaries

- [The interface components](app/) and [supporting modules](lib/) are selected source files from the workbench. They illustrate the interface and its state transitions. Only the standalone review page runs directly in a browser from this folder.
- I transferred Gemini’s proposals from a browser. ComfyUI performed inference separately. The published graph builders omit the service and network client. The [vector exporter](vector.mjs) and [revision brief](revision-brief.mjs) isolate parts of the original implementation for inspection.
- [Training](../train_lora.py) is a separate experiment. Recording a preference does not train an adapter. The [training history](../training/history.json) identifies the runs and their inputs.
- The historical calibration source expects Sharp and the original studio folder structure. The public checks use the saved color study. The [test suite](tests/) and [offline audit](../../docs/verification.md) need neither a GPU nor account credentials.
