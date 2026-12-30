# Reflection

[Project overview](../README.md)

I built the workbench to make the judgments behind a painting easier to examine. I translated my criteria for line, color and composition into instructions for Gemini, then gave artists ways to revise a proposal and compare its consequences. **Authorship became visible in deciding which relationships to preserve and which unexpected changes to pursue.**

## What the record revealed

**Adopting an unexpected direction.** In [*Swan Lake*](https://jimengyang.com/#project/authorship/swan), the curved necks of the swans reappeared as rows of theater seats. I chose the new subject because I recognized the rhythm of the original painting in a different arrangement.

**Weighing two criteria.** In *Withered Lotus*, an [adjusted study](03-translation.md#checking-the-correction-in-a-render) matched the original more closely in value. I kept the earlier study because its teal connected scattered leaves. Later, a small yellow accent on the right echoed a dense cluster on the left. I chose that [distribution of accents](06-feedback.md#withered-lotus-and-the-placement-of-accents) even though it changed less of the image.

**Revising part of a draft.** In *Koi*, I kept the water in R35 while revising the fish. When I [repeated the comparison with different seeds](06-feedback.md#counterexamples), the order of the two drafts reversed on a measure of color variation. That result limited what I could infer from a single pair.

**Moving between media.** On clay I enlarged the white blossoms in [*Mondrian’s Garden*](07-ceramics.md#mondrians-garden) to connect two bands of color. In [*Study for a Floral Diptych*](07-ceramics.md#study-for-a-floral-diptych), the blue leaves fired almost black. The focal point survived through a change in the kind of contrast that sustained it.

## Whose criteria should the workbench learn?

The [four guided sessions](08-limits.md#four-individual-sessions) showed how closely a choice can depend on a subject, a series or the intended scale of a painting. One painter recognized that the same sweeping stroke belonged on a curtain but could distort a window frame. I designed the workbench so artists can specify a condition and an exception before carrying a judgment into another work.

### Limits of the artist sessions

I operated the software. My interpretation during discussion may have shaped the second trial, and a change after discussion cannot establish that the model learned a preference. Everyone who participated had agreed to try AI. Their accounts cannot speak for artists who declined. I would seek separate permissions for generation, training and publication.

We reviewed drafts together. Independent recall of who proposed a change, how the artist responded and what survived remains untested. The artists did not evaluate my follow-up experiments. Simulating a missing result can test how the software records an interruption, but cannot explain a failure in an earlier session.

## Limits of the present evidence

| Observation | What I could establish | What remains open |
| --- | --- | --- |
| Restoring hatching changed the color beneath it. | Stroke geometry and surrounding color need separate checks. | I revised several instructions in succession, so the effect of each clause is unclear. |
| My reading of a draft sometimes differed from the requested direction. | Recording both preserved the difference. | I have yet to test agreement across artists. |
| Stronger edge alignment did not consistently predict my choice. | I could measure how closely a draft followed its guide. | The score cannot explain why I preferred a composition. |
| The LoRA changed the image but sometimes lost a line crossing a wash. | I could verify weight updates and compare controlled renders. | The training data, captions and schedule changed together across stages. |
| Color shifted between photographs of the painted and fired tile. | I could identify when the change first became visible. | I could not isolate the effects of pigment, glaze, firing and lighting. |

## Continuity across transformations

Across [seven transformations](04-composition.md#revising-the-direction-during-review), successive vertical explorations gradually altered the visual structure. A later horizontal exploration brought back the original clustering and spacing of the flowers. The direction of an individual change told me little about how closely the series would resemble its starting point.

I began by asking how artists sustain their visual language while working with AI. The sequence suggests a longer-term possibility. As an artist revisits and refines a chance arrangement across paintings, it may become a deliberate part of their evolving visual language.

## Tests I would run next

| Research direction | Proposed test |
| --- | --- |
| Creative intent | Let artists update the theme, goals and visual priorities of a series. Compare proposals with and without an [artist-approved instruction](06-feedback.md#trying-one-judgment-on-a-new-work) on a new painting, holding reference, direction and rendering settings fixed across matched seeds. |
| Style in context | Ask artists where a particular treatment belongs. Test how well a model locates those regions. In a separate trial, hold the palette and number of edited pixels fixed while varying the placement of accents. |
| Scale and materials | Specify the size, medium and surface before generation. Compare the distribution of detail across formats, then ask which intervals and marks artists would reinterpret for each surface. |
| Creative freedom | Test how clearly the workbench explains content restrictions and distinguishes them from unexplained errors. Examine whether artists can resume from the last completed study with their earlier decisions intact. |
| Personal LoRA | Refine my adapter and simplify training for artists who want to use their own paintings. Hold out entire paintings before choosing crops. With each guide and reference fixed, compare results with and without the adapter across several seeds. |

For independent trials, I would give artists written instructions and note when they need technical assistance. I would randomize presentation order and collect private judgments before revealing the settings. To test recall, I would ask artists to reconstruct a revision before and after seeing the process record, then compare both accounts with dated drafts. I would retain disagreements and uncertain attributions within each artist’s account.

The [evidence index](../evidence/README.md) links the archived images and records to the [verification procedure](verification.md).
