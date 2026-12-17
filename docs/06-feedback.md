# 06 · Artist feedback and local revision

[Project overview](../README.md) · [Interactive comparisons](https://jimengyang.com/#project/authorship/workbench) · [Blank offline review tool](../technical/workbench/review.html)

I can prefer the background of one version and the contours of another. A single rating would conflate those judgments. I compare unlabeled images, identify what drew my attention and record my own words before examining measurements.

The [review ledger](../technical/workbench/ledger.mjs) stores the file identity, first response, selected region and later readings. The [measurement module](../technical/workbench/lens.mjs) describes color, contrast and spatial distribution. These values help me formulate an interpretation that I can reject. A confirmed observation can be used in a [subsequent brief](../technical/workbench/revision-brief.mjs). The artist decides whether it applies. Automatic preference learning across artists has not been tested.

## Trying one judgment on a new work

My original notes remain bound to the image I reviewed. In the local workbench I can now select a reason from a comparison, including one in which I rejected both drafts. I can write a new instruction that applies to a different painting. It has three parts.

| Condition | Intended relationship | Exception |
| --- | --- | --- |
| Where two translucent shapes overlap | Preserve a boundary that helps me see which form is closer | Let the edge disappear where I intend the forms to merge |

This example illustrates the interface. It is not a participant quotation.

1. The artist previews the exact instruction, selects a different work and identifies one target draft. The source record stays unchanged.
2. The first reading of the new work contains no instruction. If the artist confirms again, the second question asks Gemini to locate evidence and exceptions before using it in either a vertical or horizontal proposal. The artist handles the web exchange manually.
3. The local handoff checks the source record, latest reading, file fingerprints and wording. A deleted or changed source requires a fresh decision. The browser handoff expires after 30 minutes. The local service records the use with the proposal and blocks a second proposal under the same approval.

[Source](../technical/workbench/judgment.mjs) and [tests](../technical/workbench/tests/judgment.test.mjs) cover the transfer checks. The browser and server integration runs in the local studio. I checked that path with synthetic notes and a local prompt, without submitting it to an image model. Whether this helps the painter is a [separate experiment](08-limits.md#tests-i-would-run-next).

## Lotus Leaves and the placement of accents

[Compare three linked details](https://jimengyang.com/#project/authorship/revision) in the landscape view. My initial note asked for touches of pale yellow and orange. I preferred the second revision because the color varied, returned across the image and made one passage more intricate. The [reference](../evidence/plates/trials/lotus-reference.png) is the guided second proposal from the [composition study](04-composition.md).

| Revision | Direct input | Left | Middle | Right | Total changed |
| --- | --- | ---: | ---: | ---: | ---: |
| [R22](../evidence/plates/trials/lotus-a.png) | Reference | 11,646 | 0 | 0 | 11,646 |
| [R23](../evidence/plates/trials/lotus-b.png) | [R11](../evidence/outputs/r11-anchor-461204.png), with a restoration from the reference | 6,651 | 527 | 1,308 | 8,486 |

I counted positions where at least one RGB channel differs from the **same reference**. The table follows the landscape display, rotated clockwise from the stored raster. The [record](../technical/study-record.json) retains native top, middle and bottom counts. R23 changed fewer positions but distributed them more widely. Its direct parent differs from R22. The comparison suggests a preference to test with color area held constant. It cannot isolate distribution from complexity or hue.

## Fish and the limits of a global color statistic

In an early test I changed the description of the water. The bodies changed too. The source painting had 15.4156% dark pixels. I preferred V3 even though V4 came closer to that global figure.

| Render | Dark in the entire image | Dark in two body regions | Pink and orange in those regions |
| --- | ---: | ---: | ---: |
| [V3](../evidence/plates/studies/fish-v3.png) | 4.69% | 23.03% | 67.54% |
| [V4](../evidence/plates/studies/fish-v4.png) | 10.01% | 52.39% | 26.55% |

[Coordinates and full-precision values](../evidence/readings.json) refer to the saved 512 × 896 images. I pooled both regions, weighting each pixel equally. Dark means L* below 35. Pink and orange require a* above 12, chroma at least 18, lightness at least 42 and hue in [350°, 360°) or [0°, 70°). These cutoffs describe this comparison.

## Swatch control

Gemini proposed target colors and locations. The local [region analysis](../technical/workbench/segment.py) and [color graph](../technical/workbench/palette.py) keep the editable regions explicit. I ran a wording-only control and a swatch-guided variant. The following values compare each **swatch-guided output with its own parent**. A direct comparison between the two variants would answer a different question.

| Work | Seed | Selected pixels | Moved closer | Within ΔE76 ≤ 12 | Changes outside |
| --- | ---: | ---: | ---: | ---: | ---: |
| Colored Stones | 806423 | 38,505 | 96.82% | 65.35% | 0 |
| Colored Stones | 806424 | 38,505 | 98.71% | 88.12% | 0 |
| Fish | 112916 | 6,709 | 98.33% | 44.09% | 0 |
| Fish | 112917 | 6,709 | 95.25% | 48.28% | 0 |

Each pixel is compared with the target assigned to its region. [The computation](../technical/workbench/stability.py) uses Euclidean distance in CIELAB. Twelve units is my study tolerance. The result depends on the threshold. A pixel can move closer and remain outside it. The [wording-only graph](../evidence/graphs/r38-text-112916.json) and [swatch graph](../evidence/graphs/r38-anchor-112916.json) preserve the two conditions.

## Revising a silhouette

[Compare the water, the mask and both drawings](https://jimengyang.com/#project/authorship/fish). I wanted the turquoise water in [R35](../evidence/plates/trials/fish-a.png), but the enclosed shapes no longer read as separate fish. Another draft had a more legible creature and an overly sparse background. I kept the background judgment separate from the subject judgment.

I returned the problem to Gemini. [R41](../evidence/proposals/r41.json) still enclosed the bodies in one outline. After reviewing that render, Gemini returned a different [prompt and paths for R42](../evidence/proposals/r42.json). I ran both on the R35 image. R41 was evidence for the feedback, while R35 remained the pixel source for R42. The shared seed was 112916, the denoise setting 0.86, the image weight 0.60 and edge strength 0.50. Personal LoRA was disabled.

Compare the [first result](../evidence/plates/trials/fish-first-pass.png), [revised result](../evidence/plates/trials/fish-revised.png) and [R42 graph](../evidence/graphs/r42-bounded-112916.json). The words and geometry changed together. Their individual contributions remain unresolved.

The [structure code](../technical/workbench/structure.py) restricts latent sampling, softens the transition inside the supplied mask and composites over the parent. All seven masked runs preserved 347,182 exterior pixels each. Two unmasked comparisons changed every exterior pixel. This exact agreement comes from the final composite. A successful boundary check alone says nothing about anatomy.

## Counterexamples

- In *Fish*, chromatic dispersion in the outer 15% was larger for R35 at seed 112916. The order reversed at 112917 and 112918. Only the first pair received the initial artist review. The [record](../technical/study-record.json) uses root mean squared distance from the region’s mean a* and b* coordinates.
- In *Colored Stones*, I preferred the fuller [R32](../evidence/plates/trials/stones-a.png). [R34](../evidence/plates/trials/stones-b.png) felt fragmented. The share of adjacent pairs differing by at least 12 lightness units was 3.94% and 5.82%. A [technical revision](../evidence/plates/trials/stones-test.png) reached 3.79%. I did not rate that revision. A lower number cannot stand in for approval.

[Next section · Repainting on clay](07-ceramics.md)
