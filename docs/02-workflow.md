# 02 · Co-creation workflow

[Project overview](../README.md) · [Six-stage visual guide](https://jimengyang.com/#project/authorship/directions)

The workflow separates the interpretation of a painting, the generation of alternatives and the evaluation of a specific revision. An artist can return to a previous version whenever a proposed change erases a relationship they want to keep.

| Stage | Artist’s input and decision | Technical operation | Result available for review |
| --- | --- | --- | --- |
| 1. Photograph and translate | Supply a painting and approve, revise or reject the translation. | Gemini receives a photograph and written instructions in the web interface. | [Original previews and adopted flat studies](../evidence/translation/adopted.tsv) |
| 2. Read line and color | Locate a mark and decide whether it is structurally important. | Compare its endpoints, spacing, lightness, overlap and neighboring colors. Look for another occurrence or exception. | [Image analysis](../technical/workbench/lib/visual-reading.ts) and [recorded samples](../evidence/readings.json) |
| 3. Propose a composition | Set the scope of change and review a proposal before rendering. | Gemini proposes the arrangement. I manually transfer its words and coordinates. The workbench validates them. | [Web instructions](../technical/workbench/lib/web-composition.ts), [path validation](../technical/workbench/lib/spatial-plan.mjs) and [proposals](../evidence/proposals/) |
| 4. Render locally | Choose the reference, review the guide and set the edit boundary. | Python builds a ComfyUI graph for Stable Diffusion 1.5, with optional image, edge and mask inputs. | [Graph builder](../technical/workbench/generation_engine.py), [recipes](../evidence/recipes.json) and [saved outputs](../evidence/runs.tsv) |
| 5. Compare and revise | Describe a choice before inspecting measurements. Decide how far the observation should carry. | The review tool associates a file fingerprint, region, comment and measurements. A selected observation can inform a new brief. | [Decision logic](../technical/workbench/ledger.mjs), [revision instructions](../technical/workbench/revision-brief.mjs) and [comparison tool](../technical/workbench/review.html) |
| 6. Repaint on clay | Recompose by hand, mix colors and choose when to fire. | Photograph underglaze and the fired surface separately. | [Paired photographs](07-ceramics.md) |

## Development sequence

**Early studies.** I used web-based translations and explored compositions with programming assistance. For *Flowers and a Vessel*, the [flat study](../results/artworks/new_right-c1.jpg) and the reference actually used in the graph have different roles. ComfyUI received the original painting and a separately scripted guide. An early street study also relied on a separate script to position its umbrellas. I subsequently incorporated editable layout proposals into the workbench.

**Layout control.** Text alone left positions underspecified. I revised the instructions so the model could propose its own shapes and positions. The workbench saves the returned proposal and accepts editable geometry. [The interface](../technical/workbench/app/web-composition.tsx) and [path serializer](../technical/workbench/vector.mjs) show how those inputs become a drawing. A manual transfer can be checked against a saved file. It cannot authenticate the provider independently.

**Feedback.** Whole-image approval obscured local disagreement. In *Fish*, I wanted to keep the water while changing the bodies. I separated [color targets](../technical/workbench/palette.py) from [structural edits](../technical/workbench/structure.py) and tested the output against the selected parent.

**Material work.** I repainted the available digital studies while the software was developing. Later revisions illustrate improvements to the method. They were not retroactively used as sources for the earlier tiles.

[Next section · Photograph and translate](03-translation.md)
