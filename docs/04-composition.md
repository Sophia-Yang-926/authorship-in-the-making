# 04 · From observation to prompt

[Project overview](../README.md) · [Landscape-oriented portfolio plates](https://jimengyang.com/#project/authorship/tools)

A **vertical** exploration keeps the subject or identity of the forms and changes a spatial relationship. A **horizontal** exploration gives an existing relationship a different compositional role. The labels describe development of an idea. They are independent of the aspect ratio and display rotation.

I use two separate labels. The request records my intention before rendering. The review describes what I can actually see afterward. I can retain an image while disagreeing with the requested direction.

## Repeated transformation on the Gemini website

I used a single floral painting in two studies. In one, I varied the references supplied at each step. In the other, I chose which proposals to pursue and recorded how I classified each result. I generated these studies on the Gemini website. The later ComfyUI tests address a separate question about controlling the location of a mark.

### Changing the available references

I alternated horizontal (H) and vertical (V) requests, starting once in each direction. Within each starting direction the two branches share the first result. Rounds 2–4 use either the previous result alone or the previous result together with the original painting. This gives **14 distinct outputs** across four sequences.

| Starting image | First H request | First V request |
| --- | --- | --- |
| <img src="../evidence/plates/series/painting.webp" height="128" alt="Dense clusters of flowers cover a green and pink ground."> | <img src="../evidence/plates/series/h1-shared.webp" height="128" alt="Pale contours separate undulating rose, olive and violet bands."> | <img src="../evidence/plates/series/v1-shared.webp" height="128" alt="A diagonal cluster of flowers with green leaves and curling pale lines."> |

| Requested order | References after round 1 | Round 2 | Round 3 | Round 4 |
| --- | --- | --- | --- | --- |
| H V H V | Previous result | <img src="../evidence/plates/series/hvhv-last-2.webp" height="126" alt="A pale pink opening narrows to a seam between folded bands."> | <img src="../evidence/plates/series/hvhv-last-3.webp" height="126" alt="An open pink field sits above two slopes meeting in a dark valley."> | <img src="../evidence/plates/series/hvhv-last-4.webp" height="126" alt="Folded bands of paint descend toward a dark central valley."> |
| H V H V | Previous result and painting | <img src="../evidence/plates/series/hvhv-both-2.webp" height="126" alt="The bands curl around a small spiral in the left half."> | <img src="../evidence/plates/series/hvhv-both-3.webp" height="126" alt="Olive and pink bands continue across the surface around a magenta curl."> | <img src="../evidence/plates/series/hvhv-both-4.webp" height="126" alt="Pale contours gather around small flower shapes threaded through the bands."> |
| V H V H | Previous result | <img src="../evidence/plates/series/vhvh-last-2.webp" height="126" alt="Rose and olive marks collect in a column near the middle."> | <img src="../evidence/plates/series/vhvh-last-3.webp" height="126" alt="A central column of green, red and cream flowers."> | <img src="../evidence/plates/series/vhvh-last-4.webp" height="126" alt="The flowers remain closely grouped along a central axis."> |
| V H V H | Previous result and painting | <img src="../evidence/plates/series/vhvh-both-2.webp" height="126" alt="A slanting cluster of flowers separates open pink fields."> | <img src="../evidence/plates/series/vhvh-both-3.webp" height="126" alt="A diagonal cluster runs between two large pink openings."> | <img src="../evidence/plates/series/vhvh-both-4.webp" height="126" alt="Two garlands enclose a continuous band of empty pink."> |

In the horizontal start, the line between two bands became the edge of a valley in the first branch. In the second, the line enclosed small flowers again. In the vertical start, the first branch retained a column of flowers. In the second, two garlands framed an open pink field.

I observed one continuation per branch at each step. The web interface exposed no fixed seed. After the first divergence, the parent images differ as well. These examples document possible trajectories. They cannot isolate the causal effect of adding the painting or estimate its likelihood.

### Revising the direction during review

My readings of the seven works were **1 · 0 · 0 · 0 · 1 · 0 · 1**. I used 0 for vertical development and 1 for a horizontal change in the role of a form. These labels describe my reading of each result. The table also preserves the original requests and the intermediate flat study, which I excluded from the count.

Some later works felt closer to the source painting than earlier ones. The sequence records local choices, so counting changes of direction tells me little about the resemblance of the final image to the first. Over a longer sequence, which relationships might recur even after the forms that first carried them have disappeared?

| Study | Request | My reading | Selected view |
| --- | --- | --- | --- |
| 1 | H | H | <img src="../evidence/plates/series/review-1.webp" height="110" alt="A wide pink field opens between olive and deep wine."> |
| 2 | H | V | <img src="../evidence/plates/series/review-2.webp" height="110" alt="Pink wraps around an olive island below a dark plane."> |
| Intermediate translation | flat | flat | <img src="../evidence/plates/series/review-3.webp" height="110" alt="The same shapes reduced to flat patches of color."> |
| 3 | H | V | <img src="../evidence/plates/series/review-4.webp" height="110" alt="The olive field separates into two lobes."> |
| 4 | H | V | <img src="../evidence/plates/series/review-5.webp" height="110" alt="The curved pink passage narrows between olive and wine."> |
| 5 | H | H | <img src="../evidence/plates/series/review-6.webp" height="110" alt="Loose clumps of olive and wine break across a pale field."> |
| 6 | V | V | <img src="../evidence/plates/series/review-7.webp" height="110" alt="A larger opening separates the painted marks."> |
| 7 | H | H | <img src="../evidence/plates/series/review-8.webp" height="110" alt="Translucent rectangular strokes cross dark planes and pink marks."> |

Selection, revision and changes of reference interrupt this sequence. The row order documents my review. It does not imply that each displayed image served as the sole input to the next one.

[Plate records](../evidence/study-plates.json) include the exact prompt and ordered input digests for each of the 14 branch outputs. The independent review series distinguishes the selected result from its presentation preview. The [portfolio](https://jimengyang.com/#project/authorship/tools) lets readers switch rounds and enlarge details.

## Reclassifying Withered Lotus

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

## Comparing the four paintings

I first described my reaction to the images. The loop in the draft I rejected kept drawing my attention back to the center. I asked for a different distribution of emphasis. With the labels hidden, I recognized a vertical change in the rearranged leaves and a horizontal change in the landscape. I then compared two observable properties of the four images.

| Image | File size in pixels | Center share of contrast | Teal pixels | Teal area |
| --- | ---: | ---: | ---: | ---: |
| [Original painting](../evidence/plates/studies/lotus-source.jpg) | 640 × 1200 | 12.15% | 83,497 | 10.87% |
| [Rejected central loop](../evidence/outputs/04V1layout.png) | 512 × 896 | 16.10% | 21,939 | 4.78% |
| [Vertical, R17](../evidence/plates/trials/lotus-vertical.png) | 512 × 896 | 9.60% | 18,371 | 4.00% |
| [Horizontal, R31](../evidence/plates/trials/lotus-horizontal.png) | 512 × 896 | 6.85% | 8,673 | 1.89% |

**Distribution of contrast.** I used the [workbench calculation](../technical/workbench/measure.py) on each recorded file. I scaled the shorter side to 192 samples, converted to CIELAB and compared Gaussian smoothings at three pairs of scales (1 and 5, 3 and 13, 7 and 27). I normalized each difference map by its sum, averaged the three maps and divided the result into nine regions. The displayed maps rotate the cells clockwise with the images. The center held the highest share only in the rejected draft.

**Teal area.** I counted every pixel with a CIELAB hue from 155° inclusive to 230° exclusive and chroma at least 12. The denominator is the pixel count of each linked file. The earlier [calibration test](03-translation.md) uses a different pair and a sampled grid. The dot maps on the portfolio divide each displayed image into 68 columns of nearly square patches. Dot area is proportional to the fraction of teal in a patch. The measurements use the original pixels before display scaling.

**Interpretation.** Both studies I kept distributed contrast away from the center even though each contained less teal than the rejected draft. In one I could still follow the stems. In the other I saw a field of water. I assigned the two directions from the role of the forms. I used the maps to check my initial assessment of visual weight across the composition. The original is a photograph and the three generated images have different layouts and prompts. This is a retrospective comparison in one artist’s practice.

[Four image records](../evidence/lotus-comparison.json) · [Other regional data](../evidence/contrast.json) · [Recompute the measurements](../verify.py)

## An unsuccessful change of rule

In an earlier flower study I asked for lines to determine the boundaries of the color fields. In [one proposal](../evidence/plates/decisions/fragments.png) the stem broke up. In [another](../evidence/plates/decisions/intervals.png) the flowers moved. The lines still connected the flowers. A new arrangement alone did not satisfy my criterion.

[Next section · Controlling image generation](05-models.md)
