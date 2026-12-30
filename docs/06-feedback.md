# Judgment and revision

[Project overview](../README.md)<br>
[Interactive comparisons](https://jimengyang.com/#project/authorship/workbench)<br>
[Blank offline review tool](../technical/workbench/review.html)

I can prefer the background of one version and the contours of another. A single rating would conflate those judgments. I compare unlabeled images, identify what drew my attention and record my own words before examining measurements.

In the browser workbench, an artist can [edit a mask](../workbench/region.mjs), save a [conditional instruction](../workbench/decisions.mjs) in the process record and review it in Compose before applying it to another proposal.

## Early review prototype

The [review ledger](../technical/workbench/ledger.mjs) stores the file identity, first response, selected region and later readings. The [measurement module](../technical/workbench/lens.mjs) describes color, contrast and spatial distribution. These values help me formulate an interpretation that I can reject. A confirmed observation can be used in a [subsequent brief](../technical/workbench/revision-brief.mjs). The artist decides whether it applies. Automatic preference learning across artists has not been tested.

## Trying one judgment on a new work

In the early prototype, I used a file fingerprint (SHA-256) to link each note and selected region to the exact image I reviewed. Even if I reject both drafts, I can restate my reasoning as a **three-part instruction** for a new painting. Saving the note does not retrain the model.

| Condition | Intended relationship | Exception |
| --- | --- | --- |
| Two translucent washes overlap. | Keep the boundary visible so I can tell which shape is in front. | Let the edge disappear where I intend the two shapes to merge. |

This example illustrates the interface. It is not a participant quotation.

1. The artist previews the exact instruction, selects a different work and identifies one target draft. The source record stays unchanged.
2. The first reading of the new work contains no instruction. If the artist confirms again, the second question asks Gemini to locate evidence and exceptions before using it in either a vertical or horizontal proposal. The artist handles the web exchange manually.
3. The local handoff checks the source record, latest reading, file fingerprints and wording. A deleted or changed source requires a fresh decision. The browser handoff expires after 30 minutes. The local service records the use with the proposal and blocks a second proposal under the same approval.

[Source](../technical/workbench/judgment.mjs) and [tests](../technical/workbench/tests/judgment.test.mjs) cover the transfer checks. The browser and server integration runs in the local studio. I checked that path with synthetic notes and a local prompt, without submitting it to an image model. Whether this helps the painter is a [separate experiment](09-reflection.md#tests-i-would-run-next).

## Withered Lotus and the placement of accents

[Compare three linked details](https://jimengyang.com/#project/authorship/revision) in the landscape view. My initial note asked for touches of pale yellow and orange. I chose R23 because the small yellow mark on the right echoes the denser cluster on the left. The [reference](../evidence/plates/trials/lotus-reference.png) is the guided second proposal from the [composition study](04-composition.md).

| Revision | Direct input | Left | Middle | Right | Pixels changed vs. reference |
| --- | --- | ---: | ---: | ---: | ---: |
| [R22](../evidence/plates/trials/lotus-a.png) | Reference | 11,646 | 0 | 0 | 11,646 (2.54%) |
| [R23](../evidence/plates/trials/lotus-b.png) | [R11](../evidence/outputs/r11-anchor-461204.png), with a restoration from the reference | 6,651 | 527 | 1,308 | 8,486 (1.85%) |

I compared both revisions with the **same reference**, even though R23 started from R11. Each percentage is the share of the 458,752 pixels where at least one RGB channel changed. The table follows the landscape display, rotated clockwise from the stored raster. The [record](../technical/study-record.json) retains native top, middle and bottom counts. R23 changed fewer positions but distributed them more widely. Its direct parent differs from R22. The comparison suggests a preference to test with color area held constant. It cannot isolate distribution from complexity or hue.

## Choosing a check for a revision

I select a check based on the intended change. The four comparisons in the [portfolio](https://jimengyang.com/#project/authorship/workbench) are independent. I measure [local contrast](#koi-and-the-limits-of-a-global-color-statistic) or [color error](#swatch-control), inspect the [lines outside an edit](#revising-a-silhouette), or [vary the initial noise](#koi-across-three-seeds) to test whether a result persists.

## Koi and the limits of a global color statistic

In an early test I changed the description of the water. The bodies changed too. The source painting had 15.4156% dark pixels. I preferred V3 even though V4 came closer to that global figure.

| Render | Dark in the entire image | Dark in two body regions | Pink and orange in those regions |
| --- | ---: | ---: | ---: |
| [V3](../evidence/plates/studies/fish-v3.png) | 4.69% | 23.03% | 67.54% |
| [V4](../evidence/plates/studies/fish-v4.png) | 10.01% | 52.39% | 26.55% |

[Coordinates and full-precision values](../evidence/readings.json) refer to the saved 512 × 896 images. I pooled both regions, weighting each pixel equally. Dark means L* below 35. Pink and orange require a* above 12, chroma at least 18, lightness at least 42 and hue in [350°, 360°) or [0°, 70°). These cutoffs describe this comparison.

## Swatch control

For *Koi*, Gemini proposed three target colors. I compared two ways to specify them in the same 6,709 pixels. Within each pair, I held the initial draft, prompt, masks and seed fixed. The [text condition](../evidence/graphs/r38-text-112916.json) named the colors in the prompt. The [swatch condition](../evidence/graphs/r38-anchor-112916.json) also placed the target colors inside the masks before encoding the image.

### Share of selected pixels within tolerance

I measured [CIELAB color distance](../technical/workbench/stability.py) from each pixel to the target for its region. I set the tolerance at ΔE76 ≤ 12 for this study. Each percentage links to its source render.

| Koi seed | Text only | Text and swatches |
| --- | ---: | ---: |
| `112916` | [0%](../evidence/plates/trials/fish-color-text.png) | [44.09%](../evidence/plates/trials/fish-color-target.png) |
| `112917` | [0%](../evidence/outputs/r38-text-112917.png) | [48.28%](../evidence/outputs/r38-anchor-112917.png) |

Adding swatches increased the share within tolerance at both seeds. **Fewer than half the selected pixels met the criterion in either swatch-guided render.** All four renders preserved the 452,043 pixels outside the masks. I judged separately whether the orange accented the dark shape or obscured it.

### Change relative to the initial draft

A pixel can move closer to its target and still fall outside the tolerance. At seed 112916, 98.33% of selected pixels in the swatch-guided *Koi* render moved closer, while 44.09% fell within tolerance. The [region analysis](../technical/workbench/segment.py) and [color graph](../technical/workbench/palette.py) define the editable areas. The [measurement record](../technical/study-record.json) includes the results for both *Koi* conditions.

| Work | Seed | Color specification | Selected pixels | Moved closer | Within ΔE76 ≤ 12 | Changes outside |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| Cliff Face | 806423 | Text and swatches | 38,505 | 96.82% | 65.35% | 0 |
| Cliff Face | 806424 | Text and swatches | 38,505 | 98.71% | 88.12% | 0 |
| Koi | 112916 | Text only | 6,709 | 13.03% | 0% | 0 |
| Koi | 112916 | Text and swatches | 6,709 | 98.33% | 44.09% | 0 |
| Koi | 112917 | Text only | 6,709 | 49.69% | 0% | 0 |
| Koi | 112917 | Text and swatches | 6,709 | 95.25% | 48.28% | 0 |

## Revising a silhouette

[Compare the water, the mask and both drawings](https://jimengyang.com/#project/authorship/fish). I wanted the turquoise water in [R35](../evidence/plates/trials/fish-a.png), but the enclosed shapes no longer read as separate fish. Another draft had a more legible creature and an overly sparse background. I kept the background judgment separate from the subject judgment.

I returned the problem to Gemini. [R41](../evidence/proposals/r41.json) still enclosed the bodies in one outline. After reviewing that render, Gemini returned a different [prompt and paths for R42](../evidence/proposals/r42.json). I ran both on the R35 image. R41 was evidence for the feedback, while R35 remained the pixel source for R42. The shared seed was 112916, the denoise setting 0.86, the image weight 0.60 and edge strength 0.50. Personal LoRA was disabled.

Compare the [first result](../evidence/plates/trials/fish-first-pass.png), [revised result](../evidence/plates/trials/fish-revised.png) and [R42 graph](../evidence/graphs/r42-bounded-112916.json). The words and geometry changed together. Their individual contributions remain unresolved.

The [structure code](../technical/workbench/structure.py) restricts latent sampling, softens the transition inside the supplied mask and composites over the parent. All seven masked runs preserved 347,182 exterior pixels each. Two unmasked comparisons changed every exterior pixel. This exact agreement comes from the final composite. A successful boundary check alone says nothing about anatomy.

## Counterexamples

### Koi across three seeds

At seed 112916, I preferred the turquoise water in [R35](../evidence/plates/trials/fish-a.png) and the figure in [R33](../evidence/plates/trials/fish-b.png). I then tested whether the greater color variation at the edges of R35 persisted when I changed the starting noise. I made an artistic judgment only on the first pair.

| Seed | R35 | R33 |
| --- | ---: | ---: |
| 112916 | [**20.30**](../evidence/plates/trials/fish-a.png) | [17.16](../evidence/plates/trials/fish-b.png) |
| 112917 | [13.03](../evidence/outputs/r35-layout-112917.png) | [**24.31**](../evidence/outputs/r33-layout-112917.png) |
| 112918 | [13.43](../evidence/outputs/r35-layout-112918.png) | [**14.15**](../evidence/outputs/r33-layout-112918.png) |

Each value links to its render. I measured the root mean square distance from the mean CIELAB a\* and b\* coordinates in a band extending 15% inward from each edge. **The ranking reversed at both additional seeds.** The first run alone could not establish a consistent difference between layouts. The [measurement record](../technical/study-record.json) reports the values to four decimal places.

### Cliff Face and edge contrast

In *Cliff Face*, I preferred the fuller [R32](../evidence/plates/trials/stones-a.png). [R34](../evidence/plates/trials/stones-b.png) felt fragmented. The share of adjacent pairs differing by at least 12 lightness units was 3.94% and 5.82%. A [technical revision](../evidence/plates/trials/stones-test.png) reached 3.79%. I did not rate that revision. A lower number cannot stand in for approval.

[Selective translation to clay](07-ceramics.md)
