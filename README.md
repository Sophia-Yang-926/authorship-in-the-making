# Authorship in the Making

**Sophia Yang** · Painting, human–AI interaction and ceramics · 2026–present

[**Open the workbench**](https://jimengyang.com/workbench/) · [Web app source](workbench/) · [Illustrated portfolio](https://jimengyang.com/#project/authorship) · [Research archive](technical/workbench/) · [Evidence index](evidence/README.md)

I built a web workbench that lets artists develop new compositions from their own paintings. Start with one of my sample paintings or upload your own. You can follow a line from the original painting into a new composition, redraw it, and compare how the change affects the result.

## Inside the workbench

| Stage | What you can do | Source |
| --- | --- | --- |
| Study | Compare a flat color study with the original. Sample colors, measure a region and adjust lightness before choosing a reference. | [Color studies](workbench/color-lab.mjs) |
| Explore | My [Gemini instructions](docs/03-translation.md#instruction-development) guide two kinds of exploration. **Vertical** proposals rearrange forms within the subject. **Horizontal** proposals give familiar forms a new role, such as turning petals into islands. | [Composition brief](workbench/brief.mjs) |
| Compose | Edit the prompt or move control points in the drawing. In ComfyUI, adjust the image reference (IP-Adapter), line guidance (ControlNet) and the influence of a personal LoRA trained on my paintings. | [Drawing editor](workbench/path-editor.mjs) · [Render settings](workbench/app.mjs) |
| Review | Compare contrast across a 3 × 3 grid. Mark a region to revise its colors or redraw it, then decide whether to keep, revise or reject the draft. | [Contrast](workbench/contrast.mjs) · [Regional editing](workbench/region.mjs) |
| Process record | Trace a result back to its reference, prompt, settings and decisions. Save an editable project to continue later, or print the illustrated record. | [Process record](workbench/process.mjs) |

### Try the browser tools locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1`. Open [the local workbench](http://127.0.0.1:8000/workbench/) and choose **Settings → Browser only → Apply settings**. This mode prepares a flat study, compares contrast and lets you edit four rule-based compositions on your device.

The [published web app](https://jimengyang.com/workbench/) connects to a separate service for Gemini and ComfyUI. A static server alone cannot run those models. This repository includes the [browser client](workbench/cloud.mjs) and public examples. The hosted backend, credentials, model weights and private artwork stay outside the repository.

### Source and research history

The [web app](workbench/) matches the [December 27, 2026 release](https://github.com/Sophia-Yang-926/jimengyang-site/tree/999059f045be3ff0931c9942b061d1645a18dfe6/workbench). Keep the accompanying images in `assets/` when copying it. The [earlier research tools](technical/workbench/), [experimental records](evidence/README.md) and [verification guide](docs/verification.md) document how the project developed. In the early experiments I transferred Gemini’s prompts and coordinates by hand and rendered locally. The web app now carries the selected proposal into the drawing editor.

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
| [02 · The co-creation workflow](docs/02-workflow.md) | Compare the original, the selected study and a new test of a rejected draft. | [Inside the workbench](https://jimengyang.com/#project/authorship/stones) and [early research tools](technical/workbench/) |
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

The image experiments document **my own studio practice**. The facilitated sessions extend the qualitative inquiry. The measurements below each experiment refer to my work. For these archived experiments, I transferred text and layout data from Gemini in a web browser to a local ComfyUI workflow running Stable Diffusion 1.5. I trained the optional LoRA separately and used it in selected renders. I decide which feedback enters a new brief. Saving a note does not retrain a model.

The [archive](evidence/README.md) includes the public artwork and process files used by the portfolio, early workbench components, training scripts, inference graphs and measurements. The running service, model weights, full-resolution training corpus and private conversations are excluded. The earlier static prototype remains in the repository for historical context. The [personal portfolio](https://jimengyang.com/#project/authorship) presents the current project.
