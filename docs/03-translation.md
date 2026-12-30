# Defining a visual language

[Project overview](../README.md)<br>
[Annotated portfolio comparisons](https://jimengyang.com/#project/authorship/reading)

I translate the photographed painting into a flat color study before asking for a new composition. I want to vary the organization of the picture without requiring the generator to imitate incidental ridges of pigment or lighting. A line that crosses separate washes can be structurally important even when it is faint. I test it against the photograph before accepting the translation. A failed translation can remove the relationship under investigation, so the source stays available throughout the process.

The [instruction sets](../technical/skills/) below document the original experiments. The browser application uses a [composition brief](../workbench/brief.mjs) and [image analysis](../workbench/guide-analysis.mjs) to connect these criteria to a particular painting.

## Instruction development

I wrote and tested the first three instructions as I simplified the paintings. The fourth asks Gemini to interpret the result and propose compositions. The [portfolio viewer](https://jimengyang.com/#project/authorship/directions) pairs the original texts with English readings. The [earlier English excerpt](../technical/collaboration-skill.en.md) documents version 0.30.

| Document | Purpose | Evidence |
| --- | --- | --- |
| [Painting protocol 0.33](../technical/skills/painting-cocreation-0.33.md) | Preserve placement, gaps and occlusion while simplifying surface marks. Return one study for review. | Eight paintings in the initial test cohort and a separate retry on a ninth work. |
| [Line and texture test](../technical/skills/line-and-texture-test.md) | Treat a mark that travels independently across fields differently from texture within one field. | Focused retests of *Swan Lake*, *Cliff Face* and *Red and Orange Lilies*. One attempt returned only text. It is retained in the [trial index](../evidence/translation/trials.tsv). |
| [Layer and color instructions](../technical/skills/artwork-layer-chroma.txt) | Separate thick from translucent passages. Retain changes in the color underneath a thin wash and avoid replacing a field with its brightest mark. | [Ten adopted flat translations](../evidence/translation/adopted.tsv) from a later series. |
| [Visual reading brief](../technical/skills/visual-reading.txt) | Ask for visible evidence, inference, uncertainty and alternate compositions. | [Structured reading and proposal format](../technical/workbench/lib/reading-brief.ts). The later two-step web exchange is recorded [separately](../technical/workbench/lib/web-composition.ts). |

The first three source files are in Chinese. The fourth is an English template. This work changed instructions. The [adapter experiments](05-models.md) changed weights in a different model.

| Photograph | First translation | Focused line test | Adopted study |
| --- | --- | --- | --- |
| ![Hatching across a wash](../evidence/plates/trials/stones-original.jpg) | ![Hatching mostly lost](../evidence/plates/reading/stones-first.jpg) | ![Lines return over a flatter ground](../evidence/plates/reading/stones-retest.jpg) | ![Lines and underlying color variation](../results/artworks/stone-c.jpg) |

The diagonals crossing the upper violet area of *Cliff Face* returned in the line test, while much of the variation underneath disappeared. That failure led me to evaluate **line continuity and overlap color separately**. These are studio iterations with evolving instructions. The effect of an individual sentence has not been isolated.

## Two samples in Swan Lake

I traced direction, length, spacing and breaks in the contours. At the eye, short strokes intersect. At the neck, paper continues a broken line. In two 40 × 40 windows on a 1,200 × 1,191 review grid, 45.79% and 5.03% of the corresponding source pixels had CIELAB lightness below 25. I selected the windows after inspecting the painting. Pigment and overlapping washes can also account for dark pixels.

The [native sample rectangles](../evidence/readings.json) use an upper-left origin, excluding right and bottom edges. [Two RGB arrays](../evidence/measurements/) preserve the original sampled values. The [published photograph](../evidence/plates/reading/swan-paper.jpg) is a display copy.

## Checking the correction in a render

I used [the preflight measurements](../technical/workbench/preflight.py) and tested a [piecewise lightness correction](../technical/workbench/calibrate.cjs) on *Withered Lotus*. The correction adjusts neutral passages differently from saturated teal and pale celadon. Its control points were chosen for this painting. They are unsuitable as universal defaults.

| Check | Source | Flat study | Adjusted study |
| --- | ---: | ---: | ---: |
| Full-resolution midtones, 35 ≤ L* < 75 | 63.2246% | 15.3941% | 65.0679% |
| Teal in the resulting render | — | 4.3495% | 0.3052% |

Both renders used seed 461204, the same prompt, guide and reference strength. I compared the [first graph](../evidence/graphs/lotus-flat.json) with the [corrected-reference graph](../evidence/graphs/lotus-calibrated.json). I kept the first result because the repeated teal marks were still legible. Matching the overall lightness distribution was insufficient to preserve this rhythm.

The midtone calculation uses the entire image. For teal, I sampled the center pixel of each cell on a 512 × 512 grid and counted CIELAB hue from 155° inclusive to 230° exclusive with chroma at least 12. The [measurement record](../evidence/readings.json) separates the two methods. These thresholds describe digital colors in these files. They do not recover pigment composition or layer order.

[From observation to prompt](04-composition.md)
