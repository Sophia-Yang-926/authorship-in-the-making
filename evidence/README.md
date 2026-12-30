# Evidence index

[Research overview](../README.md)<br>
[Verification](../docs/verification.md)<br>
[Portfolio](https://jimengyang.com/#project/authorship)

## Locate a study

- The [portfolio file index](portfolio-files.tsv) maps archived studies to their paths, chapter references, digests and display orientations. It covers 121 art or process records, one illustrated studio reconstruction and 24 contextual assets. The three `Support` entries preserve the original Chinese workbench screens. The [title index](../docs/README.md#artwork-titles-in-the-archive) connects the current titles to the labels used in the experimental data.
- [Artist feedback](../docs/08-limits.md) documents the sessions and approved uses of the images. [Reflection](../docs/09-reflection.md) separates my interpretation from the participants’ decisions. The index covers selected assets and excludes the artists’ private photographs and signed forms.
- [Study plates](study-plates.json) link the [composition series](../docs/04-composition.md), [training windows](../docs/05-models.md) and [studio sequence](../docs/07-ceramics.md) to the displayed images. Each `display_sha256` checks the archived preview. Each `source_sha256` identifies the source before display conversion. For the reviewed series, `selected_result_sha256` identifies the selected output behind its presentation image. The raw generations and training originals remain outside this display archive.
- [Decision index](decisions.tsv) links 22 observations to the relevant output, graph and follow-up. File paths in the tables start at the repository root. The text is an edited research summary. It does not contain private conversations.
- [Translation trials](translation/trials.tsv) separate the eight-work test cohort, a separate retry and the targeted line tests. [Adopted studies](translation/adopted.tsv) record a later set of ten. [Reading measurements](readings.json) identify the source size, native samples and thresholds described in the [method](../docs/03-translation.md).
- [Studio photographs](plates/studio/) and [ceramic pairs](../results/ceramics/) accompany the [material record](../docs/07-ceramics.md).

## Inference records

This release contains 117 recorded graph–output pairs. The total includes controls, repeated seeds and different versions of a common proposal. These are observations from one studio. The count has no bearing on the number of artists or finished works.

| Index | Entries | Purpose |
| --- | ---: | --- |
| Reference baselines<br>[TSV](baselines.tsv) or [JSON](baselines.json) | 10 | Initial image-conditioned renders without an explicit drawing. Includes the first two vertical requests for *Withered Lotus*. |
| Workbench trials<br>[TSV](runs.tsv) or [JSON](runs.json) | 60 | 12 repeated-seed renders and 31 follow-up tests on *Koi* and *Cliff Face*, nine silhouette tests and eight *Withered Lotus* studies. |
| Model comparisons<br>[TSV](comparisons.tsv) or [JSON](comparisons.json) | 47 | 12 hidden-setting trials, two strength tests, six continuation tests, two isolated controls, 11 follow-up comparisons around fresh training, two water studies, two value corrections, eight pilot renders and two vessel studies. |

## Trace a result

For *Koi* R42, read the [manual proposal](proposals/r42.json), the [guide record](guides.json), the [saved workflow](graphs/r42-bounded-112916.json) and the [output](plates/trials/fish-revised.png). The parent for pixel comparison is [R35](plates/trials/fish-a.png). [R41](plates/trials/fish-first-pass.png) was reviewed to inform R42.

| Field or file | Meaning |
| --- | --- |
| `graph` | ComfyUI API-format node graph. Input names and save prefixes are portable replacements for local job names. |
| `inputs` | Maps the graph’s `LoadImage` names to repository files. Shared inputs can have one stored copy. |
| `output` | Public PNG. Text and local job metadata have been removed where present. RGB equality was checked against the archived raster. |
| `original_png_sha256` and `public_png_sha256` | File digests before and after metadata removal. A changed byte digest can describe the same pixels. |
| `requested_mode` | Proposal requested as V for vertical, H for horizontal or C for a local color change. It does not constitute an artistic classification. |
| `reviewed_draft` | The version to which feedback refers. A `from-` prefix denotes a source fingerprint. For the actual pixel parent consult the recipe and graph. |
| [Recipes](recipes.json) | Settings and bindings for 70 graph reconstructions. Text comes from the stored positive and negative nodes. |
| [Guide records](guides.json) | Path counts, dimensions and separate digests for vector text, rasterized guide and prepared model input. R31 references R16 geometry. |
| [Contrast summaries](contrast.json) | Three-scale contrast shares. Native grid orientation follows the saved file. |
| [Model digests](models.json) | Local checkpoint identities verified for the repeated workbench tests. They do not cover every older adapter. |
| [Hidden-setting key](stones-screen.tsv) | Setting and output at each position in the twelve-image review. |

## Orientation and interpretation

Pixel coordinates refer to the stored raster, with the origin at upper left. For the artist’s intended presentation, the website rotates *Koi* counterclockwise and *Withered Lotus* clockwise where indicated in the portfolio file index. The website uses the original files for the comparison views. An image made for a technical check is not automatically a work the artist endorsed.
