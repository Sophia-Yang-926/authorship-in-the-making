# Authorship in the Making

**Sophia Yang** · Painting, human–AI interaction and ceramics · 2026–present

[Illustrated portfolio](https://jimengyang.com/#project/authorship) · [Gemini instructions](docs/03-translation.md#instruction-development) · [Workbench source](technical/workbench/) · [Evidence index](evidence/README.md) · [Run the checks](docs/verification.md)

What remains of my visual language when a model suggests a subject I have never painted? I asked Gemini to explore two directions. In a **vertical exploration**, it rearranged a subject while retaining the roles of its forms. In a **horizontal exploration**, a familiar form could take on a new role. A curve that described a flower, for instance, could become the ridge of a hill.

I built a [research workbench](https://jimengyang.com/#project/authorship/archive) to trace my decisions across these changes. I transferred the prompt and coordinates from Gemini by hand, edited the line drawing and rendered alternatives locally in ComfyUI. I recorded what I kept, revised or rejected and why. Comparing those records with what I painted on clay helped me identify where my choices shaped the work.

## One decision from proposal to fired tile

| Source painting | Proposed layout | Selected render | Underglaze | Fired surface |
| :---: | :---: | :---: | :---: | :---: |
| <img src="results/artworks/new_right-o.jpg" height="145" alt="Pink and violet flowers in a narrow field"> | <img src="evidence/inputs/b2c1680643242568.png" height="145" alt="Line drawing of flowers inside a bowl"> | <img src="evidence/outputs/bowl-035.png" height="145" alt="The bowl on an open pink ground"> | <img src="results/ceramics/painted-05.webp" height="145" alt="Painted round tile before clear glaze"> | <img src="results/ceramics/fired-05.webp" height="145" alt="Darkened leaves and yellow-green center after firing"> |

An early AI-assisted layout placed the flowers in a bowl. I kept the drawing, text, initial noise and personal LoRA strength (0.60) fixed. I increased the influence of the original painting from [0.20](evidence/graphs/bowl-020.json) to [0.35](evidence/graphs/bowl-035.json). I chose the second version for the space around its flowers, then shifted the stems to fit the rim. The greens and blues darkened during firing. I accepted the shift because the resulting contrast kept the pot and plant in focus. [Read the studio record](docs/07-ceramics.md).

## Research and implementation

The chapters follow the [studio workflow](docs/02-workflow.md). Some ceramic studies preceded the software experiments that revisited them. The [ComfyUI graph builder](technical/workbench/generation_engine.py) shows how a drawing, an image reference and optional LoRA weights enter a render.

| Section | Research focus | Inspect the evidence |
| --- | --- | --- |
| [01 · Authorship in AI-assisted painting](docs/01-authorship.md) | Attribute the proposal, the artist’s response and its visible consequences separately. | [Decision records](evidence/decisions.tsv) |
| [02 · The co-creation workflow](docs/02-workflow.md) | Compare the original, the selected study and a new test of a rejected draft. | [Inside the workbench](https://jimengyang.com/#project/authorship/stones) and [source guide](technical/workbench/) |
| [03 · Defining a visual language](docs/03-translation.md) | Distinguish hatching from texture and test color across overlapping washes. | [Four instruction sets](technical/skills/) and [ten adopted translations](evidence/translation/adopted.tsv) |
| [04 · From observation to prompt](docs/04-composition.md) | Rearrange a subject or give a familiar relationship a new function. | [Repeated transformations](docs/04-composition.md#repeated-transformation-on-the-gemini-website), [proposals](evidence/proposals/) and [layout records](evidence/guides.json) |
| [05 · Controlling image generation](docs/05-models.md) | Separate reference guidance, geometry and learned weights in paired tests. | [Training history](technical/training/history.json) and [twelve-image review](evidence/stones-screen.tsv) |
| [06 · Judgment and revision](docs/06-feedback.md) | Compare my judgment with image measurements and verify the extent of a local edit. | [Koi revisions](https://jimengyang.com/#project/authorship/fish), [seed comparison](docs/06-feedback.md#counterexamples), [Withered Lotus details](https://jimengyang.com/#project/authorship/revision) and [decision records](technical/workbench/ledger.mjs) |
| [07 · Selective translation to clay](docs/07-ceramics.md) | Trace decisions made at the rim and changes observed after firing. | [Eight before-and-after pairs](results/ceramics/) |
| [08 · Artist feedback](docs/08-limits.md) | Trace which choices each artist made and where a system restriction interrupted the process. | [Facilitated sessions](https://jimengyang.com/#project/authorship/study) |
| [09 · Reflection](docs/09-reflection.md) | Distinguish deliberate changes from unexpected results I chose to keep. Identify what the study leaves open. | [Decisions and consequences](https://jimengyang.com/#project/authorship/reflection) and [proposed tests](docs/09-reflection.md#tests-i-would-run-next) |

### Artwork titles in the archive

The titles below identify the source paintings and sketches. The original labels remain in the [study records](evidence/decisions.tsv) and [translation files](evidence/translation/adopted.tsv) so each result can be traced to its source. The numbers below refer to *After Sophia Yang*.

| Portfolio title | Earlier label in the records | Evidence |
| --- | --- | --- |
| *Koi* · No. 03 | Fish | [Two layouts across three seeds](docs/06-feedback.md#counterexamples) |
| *Cliff Face* · No. 04 | Colored Stones | [Guide comparison](docs/05-models.md#the-effect-of-a-guide) |
| *Mondrian’s Garden* · No. 06 | White Blossoms | [White flowers on clay](docs/07-ceramics.md#mondrians-garden) |
| *Swan Lake* · No. 08 | Swan | [Line samples](docs/03-translation.md#two-samples-in-swan-lake) |
| *Withered Lotus* · No. 09 | Lotus Leaves | [Color accents](docs/06-feedback.md#withered-lotus-and-the-placement-of-accents) |
| *Study for a Floral Diptych* | Flowers and a Vessel, Flowers and Vessel | [Bowl studies](docs/07-ceramics.md#study-for-a-floral-diptych) |

## Findings from my studio

- **Changing the subject helped me read the composition.** I kept both a new arrangement of lotus leaves and a landscape. Both moved contrast away from the center despite using less teal than a rejected study. The [four-image comparison](docs/04-composition.md#comparing-the-four-paintings) separates my reading of each image from measurements of its surface.
- **A closer global match can lose a local relationship.** In *Withered Lotus*, adjusting the midtones brought the reference closer to the painting. The resulting render lost much of the teal that had carried the eye across the composition. [Color analysis](docs/03-translation.md#checking-the-correction-in-a-render)
- **A guide improved spatial agreement in four paired comparisons.** I measured both coverage of the proposed drawing and agreement of rendered edges with it. The scores describe placement. I reviewed the images separately for artistic value. [Layout test](docs/05-models.md#the-effect-of-a-guide)
- **An edit can respect a boundary and still miss its target.** Seven masked *Koi* renders preserved every exterior pixel. In a separate color experiment, no selected pixels fell within tolerance when the prompt alone specified the colors. Adding swatches raised that share to 44.09% and 48.28% at the two seeds tested. [Local tests](docs/06-feedback.md#swatch-control)
- **Personal LoRA remains experimental.** In a review with settings hidden, the study I singled out used both guidance inputs with the personal adapter disabled. Repeated training has yet to establish transfer of my decisions to a new painting. [Adapter experiments](docs/05-models.md#personal-lora)

## What I learned from four artists

From October through late November 2026, I guided [four artists](docs/08-limits.md#four-individual-sessions) through the workflow individually. Each brought three of their own paintings. Their responses suggested ways to elicit the theme of a series, distinguish brushwork across regions and plan detail for the intended canvas size. One session also raised questions about control over private images and how to preserve an artist’s decisions when a subject restriction interrupts generation.

I added an [artist-approved instruction for a new painting](docs/06-feedback.md#trying-one-judgment-on-a-new-work). Even a declined draft can help an artist identify a relationship, a condition and an exception. I verified the handoff with synthetic notes. Its effect on later paintings remains untested.

## Running the audit

Use Python 3.13 with the [recorded dependencies](requirements-audit.txt) and Node.js 24. Run from a local copy of this repository.

```sh
python3 -m pip install -r requirements-audit.txt
python3 -B verify.py
node --test technical/workbench/tests/*.test.mjs
```

The checks run offline after installation. They rebuild graph definitions, verify file relationships and recompute image measurements. They make no model calls. The [blank review tool](technical/workbench/review.html) is a self-contained, Chinese-language file for comparing images locally.

## Scope

The image experiments document **my own studio practice**. The facilitated sessions extend the qualitative inquiry. The measurements below each experiment refer to my work. Gemini was used through a web browser. I transferred its text and layout data manually. Stable Diffusion 1.5 ran locally through ComfyUI. I trained the optional LoRA separately and used it in selected renders. I decide which feedback enters a new brief. Saving a note does not retrain a model.

The [archive](evidence/README.md) includes the public artwork and process files used by the portfolio, selected workbench components, training scripts, inference graphs and measurements. The running service, model weights, full-resolution training corpus and private conversations are excluded. The earlier static prototype remains in the repository for historical context. The [personal portfolio](https://jimengyang.com/#project/authorship) presents the current project.
