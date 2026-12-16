# 04 · Composition and visual weight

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

I gave the seven selected works their labels after looking at them. **In rounds 2, 3 and 4 I requested a horizontal move and judged the selected result vertical.** The intermediate flat study let me reconsider the opening between green and dark red without introducing another object.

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
