# Authorship in the Making

**Sophia Yang**<br>
2026–present

I built an interactive painting workbench to study **how artists exercise authorship when they develop a painting with AI**. A model can propose an unexpected composition. The artist can redraw a contour, keep a relationship between colors or carry one idea from a discarded draft into the next painting. The workbench links those decisions to the images they changed.

[Open the workbench](https://jimengyang.com/workbench/)<br>
[Watch the walkthrough](https://jimengyang.com/#project/authorship/film)<br>
[Explore the interactive system diagram](https://jimengyang.com/#project/authorship/technology)<br>
[Explore the illustrated portfolio](https://jimengyang.com/#project/authorship)

## How a drawing changes a render

In *Cliff Face*, I wanted diagonal strokes to cross the boundary between two planes of color. I kept the reference, prompt and starting noise fixed and changed the influence of the drawing.

| Color reference | Drawing | Guidance off | Guidance at 0.50 |
| :---: | :---: | :---: | :---: |
| ![Flat color study](evidence/inputs/ab6813508e1de3b4.png) | ![Grayscale guide with short diagonal strokes](evidence/inputs/a89b14b6e4e44887.png) | ![Pale folds replace the diagonals](evidence/outputs/r32-plain-806423.png) | ![Diagonal strokes cross adjacent planes](evidence/plates/trials/stones-a.png) |

With guidance enabled, the diagonals linked the two planes. The [edge alignment score](docs/05-models.md#the-effect-of-a-guide) rose from 0.263 to 0.711. It measured how closely the render followed the drawing. I judged whether the strokes held the composition together.

## Inside the workbench

I built the browser tools in JavaScript and trained the optional style adapter in Python. The browser analyzes the painting, checks proposals and stores editable paths. A separate service connects Gemini and ComfyUI. The [implementation guide](technical/README.md) pairs each component with a working demonstration and its source code.

| Stage | Design decision | Source code |
| --- | --- | --- |
| Study | Separate the painting from its flat color study so the artist can check what simplification removes. | [Color sampling](workbench/features.mjs#L11-L46) and [region analysis](workbench/guide-analysis.mjs#L251-L266) |
| Explore | A vertical proposal rearranges forms within the subject. A horizontal proposal gives them a new role, as when lotus leaves become islands. | [Gemini instructions](workbench/brief.mjs) and [proposal validation](workbench/features.mjs#L62-L75) |
| Compose | Store the drawing as editable paths. Send the revised guide, color reference and text to the renderer separately. | [Path editor](workbench/path-editor.mjs#L53-L87) and [render request](workbench/api.mjs#L229-L249) |
| Review | Restrict a change to a mask and check which rendering settings actually differed between drafts. | [Local edits](workbench/region.mjs#L98-L146) and [controlled comparisons](workbench/controlled-render.mjs#L65-L94) |
| Process record | Link a draft to its source, settings and the artist’s reasons for accepting, revising or rejecting it. | [Decision notes](workbench/decisions.mjs) and [illustrated history](workbench/records.mjs#L237-L319) |

## Training data and scripts

I developed the workflow from my own painting practice. I wrote [instructions for Gemini](docs/03-translation.md#instruction-development) to interpret relationships between marks, colors and forms. Separately, I trained a **personal LoRA exclusively on my own paintings**. This optional adapter lets me vary how strongly learned patterns of color and brushwork affect a render.

The five-stage run used **44 distinct views of 17 paintings** over **1,300 updates**. I kept Stable Diffusion 1.5 fixed and trained the adapter on captioned full images and details. The [training guide](technical/README.md#five-stages-of-training) links each stage to its Python script, [captions and crop coordinates](technical/training/history.json), and [visual examples](docs/05-models.md#matching-the-displayed-examples-to-the-training-data).

## From studio experiments to artist feedback

I [repainted selected drafts on clay](docs/07-ceramics.md) to introduce the uncertainty of firing. In [four guided trials](docs/08-limits.md), other artists worked with their own paintings. Their feedback led me to add per-proposal instructions, prompt editing, editable masks and reusable instructions for local changes. Their work on subject, scale and material also informs the [next research questions](docs/09-reflection.md#tests-i-would-run-next).

The [research chapters](docs/README.md) connect each study to its images and code. The [evidence index](evidence/README.md) covers the 117 archived graph and output pairs, including repeated trials and controls.

## Running the browser tools locally

Run this command from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open the [local workbench](http://127.0.0.1:8000/workbench/). In **Settings**, choose **Browser only** and apply the change. This mode prepares a flat study, generates rule-based layouts and supports editing and comparison. The [hosted workbench](https://jimengyang.com/workbench/) runs Gemini and ComfyUI through a separate service.

The [browser source](workbench/) is the December 27, 2026 snapshot. Keep the accompanying `assets/` directory alongside it. The [earlier studio tools](technical/workbench/README.md) and [offline verification guide](docs/verification.md) document the experiments. The hosted backend, model weights, full-resolution training corpus and private session materials are excluded.
