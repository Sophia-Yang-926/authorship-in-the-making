# Studio research and evidence

[Project overview](../README.md) and [implementation guide](../technical/README.md)

I traced authorship through changes between versions. Each chapter pairs a studio question with a record of the proposal, my response and the resulting image. The early experiments used a manual transfer from Gemini to a local ComfyUI workflow. Some ceramic studies preceded the later software tests.

| Section | Research focus | Inspect the evidence |
| --- | --- | --- |
| [Authorship in AI-assisted painting](01-authorship.md) | Attribute the proposal, the artist’s response and its visible consequences separately. | [Decision records](../evidence/decisions.tsv) |
| [The co-creation workflow](02-workflow.md) | Compare the original, the selected study and a new test of a rejected draft. | [Inside the workbench](https://jimengyang.com/#project/authorship/stones) and [early research tools](../technical/workbench/) |
| [Defining a visual language](03-translation.md) | Distinguish hatching from texture and test color across overlapping washes. | [Four instruction sets](../technical/skills/) and [ten adopted translations](../evidence/translation/adopted.tsv) |
| [From observation to prompt](04-composition.md) | Rearrange a subject or give a familiar relationship a new function. | [Repeated transformations](04-composition.md#repeated-transformation-on-the-gemini-website), [proposals](../evidence/proposals/) and [layout records](../evidence/guides.json) |
| [Controlling image generation](05-models.md) | Separate reference guidance, geometry and learned weights in paired tests. | [Training history](../technical/training/history.json) and [twelve-image review](../evidence/stones-screen.tsv) |
| [Judgment and revision](06-feedback.md) | Compare my judgment with image measurements and verify the extent of a local edit. | [Koi revisions](https://jimengyang.com/#project/authorship/fish), [seed comparison](06-feedback.md#counterexamples), [Withered Lotus details](https://jimengyang.com/#project/authorship/revision) and [decision records](../technical/workbench/ledger.mjs) |
| [Selective translation to clay](07-ceramics.md) | Trace decisions made at the rim and changes observed after firing. | [Eight before-and-after pairs](../results/ceramics/) |
| [Artist feedback](08-limits.md) | Trace how four artists’ feedback informed new editing tools and future work. | [Facilitated sessions](https://jimengyang.com/#project/authorship/study) |
| [Reflection](09-reflection.md) | Distinguish deliberate changes from unexpected results I chose to keep. Identify what the study leaves open. | [Portfolio reflection](https://jimengyang.com/#project/authorship/reflection) and [proposed tests](09-reflection.md#tests-i-would-run-next) |

### Artwork titles in the archive

The titles below identify the source paintings and sketches. The original labels remain in the [study records](../evidence/decisions.tsv) and [translation files](../evidence/translation/adopted.tsv) so each result can be traced to its source. Series numbers refer to *After Sophia Yang*.

| Portfolio title | Series number | Earlier label in the records | Evidence |
| --- | ---: | --- | --- |
| *Koi* | 03 | Fish | [Two layouts across three seeds](06-feedback.md#counterexamples) |
| *Cliff Face* | 04 | Colored Stones | [Guide comparison](05-models.md#the-effect-of-a-guide) |
| *Mondrian’s Garden* | 06 | White Blossoms | [White flowers on clay](07-ceramics.md#mondrians-garden) |
| *Swan Lake* | 08 | Swan | [Line samples](03-translation.md#two-samples-in-swan-lake) |
| *Withered Lotus* | 09 | Lotus Leaves | [Color accents](06-feedback.md#withered-lotus-and-the-placement-of-accents) |
| *Study for a Floral Diptych* | — | Flowers and a Vessel, Flowers and Vessel | [Bowl studies](07-ceramics.md#study-for-a-floral-diptych) |

## Findings from my studio

**Changing the subject helped me read the composition.** I kept both a new arrangement of lotus leaves and a landscape. Both moved contrast away from the center despite using less teal than a rejected study. The [four-image comparison](04-composition.md#comparing-the-four-paintings) separates my reading of each image from measurements of its surface.

**A closer global match can lose a local relationship.** In *Withered Lotus*, adjusting the midtones brought the reference closer to the painting. The resulting render lost much of the teal that had carried the eye across the composition. [Color analysis](03-translation.md#checking-the-correction-in-a-render)

**A guide improved spatial agreement in four paired comparisons.** I measured both coverage of the proposed drawing and agreement of rendered edges with it. The scores describe placement. I reviewed the images separately for artistic value. [Layout test](05-models.md#the-effect-of-a-guide)

**An edit can respect a boundary and still miss its target.** Seven masked *Koi* renders preserved every exterior pixel. In a separate color experiment, no selected pixels fell within tolerance when the prompt alone specified the colors. Adding swatches raised that share to 44.09% and 48.28% at the two seeds tested. [Local tests](06-feedback.md#swatch-control)
**The contribution of a style adapter depends on the composition.** In a review with settings hidden, the study I singled out used both guidance inputs with the personal adapter disabled. To test transfer, I would reserve whole paintings before selecting training crops. [Adapter experiments](05-models.md#personal-lora)


## From a proposed layout to a fired surface

| Source painting | Proposed layout | Selected render | Underglaze | Fired surface |
| :---: | :---: | :---: | :---: | :---: |
| <img src="../results/artworks/new_right-o.jpg" height="145" alt="Pink and violet flowers in a narrow field"> | <img src="../evidence/inputs/b2c1680643242568.png" height="145" alt="Line drawing of flowers inside a bowl"> | <img src="../evidence/outputs/bowl-035.png" height="145" alt="The bowl on an open pink ground"> | <img src="../results/ceramics/painted-05.webp" height="145" alt="Painted round tile before clear glaze"> | <img src="../results/ceramics/fired-05.webp" height="145" alt="Darkened leaves and yellow-green center after firing"> |

For *Study for a Floral Diptych*, an early proposal placed the flowers in a bowl. I retained the drawing, prompt, seed and LoRA strength and increased the reference weight from [0.20](../evidence/graphs/bowl-020.json) to [0.35](../evidence/graphs/bowl-035.json). I selected the second study for the space around the flowers. On clay, I redrew the rim and shifted the stems. In the kiln, the blue leaves darkened almost to black, changing the contrast around the yellow center. [Read the material study](07-ceramics.md).

## Reproducing the measurements

The [verification guide](verification.md) explains how to check the archive, rebuild graph definitions and recompute image measurements offline. The [research sources and image credits](credits.md) identify the works and methods behind the studies.
