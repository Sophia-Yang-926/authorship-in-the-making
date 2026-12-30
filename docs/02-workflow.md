# The co-creation workflow

[Project overview](../README.md)<br>
[Illustrated workflow](https://jimengyang.com/#project/authorship/directions)

In the [web application](../README.md#inside-the-workbench), a proposal opens directly in the drawing editor. Each draft retains the prompt, reference and rendering settings so the artist can revisit a decision. The [technical guide](../technical/README.md) follows these inputs through the code.

## Original studio process

I developed this workflow across several tools. The table describes the manual handoffs in the original experiments.

The workflow separates the interpretation of a painting, the generation of alternatives and the evaluation of a specific revision. An artist can return to a previous version whenever a proposed change erases a relationship they want to keep.

| Stage | Artist’s input and decision | Technical operation | Result available for review |
| --- | --- | --- | --- |
| [Photograph and translate](https://jimengyang.com/#project/authorship/reading) | Supply a painting and approve, revise or reject the translation. | Gemini receives a photograph and written instructions in the web interface. | [Original previews and adopted flat studies](../evidence/translation/adopted.tsv) |
| [Analyze](https://jimengyang.com/#project/authorship/line-color) | Locate a mark and decide whether it is structurally important. | Compare its endpoints, spacing, lightness, overlap and neighboring colors. Look for another occurrence or exception. | [Image analysis](../technical/workbench/lib/visual-reading.ts) and [recorded samples](../evidence/readings.json) |
| [Compose](https://jimengyang.com/#project/authorship/tools) | Set the scope of change and review a proposal before rendering. | Gemini proposes the arrangement. I transferred its text and coordinates manually. The workbench validates them. | [Web instructions](../technical/workbench/lib/web-composition.ts), [path validation](../technical/workbench/lib/spatial-plan.mjs) and [proposals](../evidence/proposals/) |
| [Render](https://jimengyang.com/#project/authorship/models) | Choose the reference, review the guide and set the edit boundary. | Python builds a ComfyUI graph for Stable Diffusion 1.5, with optional image, edge and mask inputs. | [Graph builder](../technical/workbench/generation_engine.py), [recipes](../evidence/recipes.json) and [saved outputs](../evidence/runs.tsv) |
| [Revise](https://jimengyang.com/#project/authorship/workbench) | Describe a choice before inspecting measurements. Decide how far the observation should carry. | The review tool associates a file fingerprint, region, comment and measurements. A selected observation can inform a new brief. | [Decision logic](../technical/workbench/ledger.mjs), [revision instructions](../technical/workbench/revision-brief.mjs) and [comparison tool](../technical/workbench/review.html) |
| [Repaint and fire](https://jimengyang.com/#project/authorship/clay) | Recompose by hand, mix colors and choose when to fire. | Photograph underglaze and the fired surface separately. | [Paired photographs](07-ceramics.md) |

## Inside the review tool

In [Cliff Face](https://jimengyang.com/#project/authorship/stones) I compared two proposals and wrote down my first impression. I then enlarged corresponding regions and asked whether edge contrast explained my choice. The English portfolio presents this saved review using the original painting and the three studies. The images below document the Chinese interface I used in the studio.

| [Compare](../evidence/plates/workbench/observe.jpg) | [Inspect](../evidence/plates/workbench/compare.jpg) | [Revise](../evidence/plates/workbench/respond.jpg) |
| --- | --- | --- |
| ![Original, selected R32 and rejected R34](../evidence/plates/workbench/observe.jpg) | ![Registered details from the same area](../evidence/plates/workbench/compare.jpg) | ![Reference, R34 and the technical revision R39](../evidence/plates/workbench/respond.jpg) |
| I preferred how the planes and diagonals held together in R32. | The share of adjacent pairs differing by at least 12 lightness units was higher in R34. | I tested the criticism on R34. R39 remained unrated. |

The images in the third view have different roles from those in the first two. [The measurements](06-feedback.md#counterexamples) distinguish my selection from the subsequent technical test.

## Development sequence

**Early studies.** I used web-based translations and explored compositions with programming assistance. For *Study for a Floral Diptych*, the [flat study](../results/artworks/new_right-c1.jpg) and the reference actually used in the graph have different roles. ComfyUI received the original painting and a separately scripted guide. An early street study also relied on a separate script to position its umbrellas. I subsequently incorporated editable layout proposals into the workbench.

**Layout control.** Text alone left positions underspecified. I revised the instructions so the model could propose its own shapes and positions. The workbench saves the returned proposal and accepts editable geometry. [The interface](../technical/workbench/app/web-composition.tsx) and [path serializer](../technical/workbench/vector.mjs) show how those inputs become a drawing. A manual transfer can be checked against a saved file. It cannot authenticate the provider independently.

**Feedback.** Whole-image approval obscured local disagreement. In *Koi*, I wanted to keep the water while changing the bodies. I separated [color targets](../technical/workbench/palette.py) from [structural edits](../technical/workbench/structure.py) and tested the output against the selected parent.

**Material work.** I repainted the available digital studies while the software was developing. Later revisions illustrate improvements to the method. They were not retroactively used as sources for the earlier tiles.

[Defining a visual language](03-translation.md)
