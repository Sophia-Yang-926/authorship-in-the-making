# How I built the workbench

[Project overview](../README.md) and [studio research](../docs/README.md)

I needed to change the placement of a form without rewriting the entire proposal. I built the editor around **a text description, a set of coordinates and an image reference**. These travel together as a proposal, but each can change independently before rendering.

The [web application](../workbench/) runs image analysis, path editing and comparison in JavaScript. It calls a hosted service for Gemini and ComfyUI. The [earlier studio tools](workbench/README.md) show the Python and TypeScript experiments that led to this design. I transferred prompts and coordinates by hand in those experiments.

## From a sketch to a render

```mermaid
flowchart LR
    A[Painting] --> B[Color study]
    A --> C[Gemini proposal]
    B --> C
    B --> D[Region analysis]
    D --> E[Editable drawing]
    C --> E
    C -->|Prompt| F[ComfyUI]
    B -->|Reference| G[IP-Adapter]
    G --> F
    E -->|Edge map| H[ControlNet]
    H --> F
    L[Personal LoRA] -. Optional weights .-> G
    F --> I[Draft]
    I --> J[Local revision]
    I --> K[Comparison]
    J --> M[Process record]
    K --> M
```

| Component | What the code does | Inspect the implementation |
| --- | --- | --- |
| Image sampling | The browser clusters a reduced copy of the study into 14 RGB groups. It ranks them by pixel count and filters similar swatches. | [Input preparation](../workbench/api.mjs#L22-L40) and [color clustering](../workbench/features.mjs#L11-L46) |
| Gemini instructions | My brief separates retained features, proposed changes and the previous and new roles of forms. The client checks proposal directions and rejects coordinates outside the canvas. | [Brief](../workbench/brief.mjs) and [validation](../workbench/features.mjs#L62-L75) |
| Region analysis | Adjacent colors form connected regions. Area, perimeter, span and fill ratio help estimate the drawing complexity. | [Region measurements](../workbench/guide-analysis.mjs#L77-L132) and [path estimate](../workbench/guide-analysis.mjs#L323-L339) |
| Path editing | The same normalized coordinates produce an editable SVG and a raster guide for ComfyUI. | [Path parser](../workbench/guide-paths.mjs#L164) and [drawing functions](../workbench/path-editor.mjs#L32-L87) |
| Style training | I add low-rank weights to the attention layers of Stable Diffusion 1.5 and export them for optional use during rendering. | [Training stages](#five-stages-of-training) and [weight conversion](convert_for_comfy.py) |
| Rendering | The service receives the prompt, drawing, color reference, seed and guidance settings. IP-Adapter conditions the model on the reference. ControlNet uses a Canny edge map. | [Browser request](../workbench/api.mjs#L229-L249) and [archived Python graph builder](workbench/generation_engine.py) |
| Masked revision | The browser restores protected pixels and checks the encoded PNG against the source before saving. | [Compositing](../workbench/region.mjs#L98-L146) and [mask experiments](../docs/06-feedback.md#revising-a-silhouette) |
| Verification | The client checks the returned settings for unintended differences. A separate routine computes contrast at three spatial scales. | [Parameter checks](../workbench/controlled-render.mjs#L65-L94) and [contrast calculation](../workbench/contrast.mjs#L64-L80) |
| Version history | Each draft has an ID. Local edits reference their parent. Comparisons retain the source draft and the parameter under test. | [Draft state](../workbench/app.mjs), [decision rules](../workbench/decisions.mjs) and [record export](../workbench/records.mjs#L237-L319) |

### Trace a comparison in the archive

The [*Cliff Face* example](../README.md#how-a-drawing-changes-a-render) began with [proposal R32](../evidence/proposals/r32.json). Compare the graphs [without line guidance](../evidence/graphs/r32-plain-806423.json) and [with line guidance](../evidence/graphs/r32-layout-806423.json). Both used seed 806423, reference weight 0.60 and no personal LoRA. I checked where edges fell using [the measurement script](workbench/measure.py). The [four paired studies](../docs/05-models.md#the-effect-of-a-guide) show how consistently guidance changed alignment.

## Five stages of training

I trained a **rank-4 LoRA** on my own paintings. Full images describe the arrangement of forms. Close-ups give fine hatching and overlapping washes more pixels in the training sample. I captioned the relationships visible at each scale.

| Whole paintings | Hatching | Local color | Additional paintings | Overlapping forms |
| :---: | :---: | :---: | :---: | :---: |
| <img src="../evidence/plates/training/training-1.webp" height="106" alt="White flowers interrupt a dark grid"> | <img src="../evidence/plates/training/training-2.webp" height="106" alt="Short strokes curve along a swan’s neck"> | <img src="../evidence/plates/training/training-3.webp" height="106" alt="Vermilion and olive against pink"> | <img src="../evidence/plates/training/training-4.webp" height="106" alt="A red line winds through a field of marks"> | <img src="../evidence/plates/training/training-5.webp" height="106" alt="A dark leaf crosses pink fruit"> |
| [360 updates](train_lora.py) | [300 updates](training/lines.py) | [200 updates](training/color.py) | [200 updates](training/more-paintings.py) | [240 updates](training/overlap.py) |

The [preprocessing script](training/lines.py#L171-L238) caches VAE image distributions and CLIP text embeddings. The [training setup](training/lines.py#L287-L328) freezes the base U-Net and adds **797,184 trainable parameters** to its attention layers. At each update, the [optimization loop](training/lines.py#L383-L400) samples an encoded image, adds noise and measures the mean squared error of the model’s prediction. Only the adapter receives updates.

| Stage and script | Training focus | Paintings in stage | Views in stage | Updates added | Total updates |
| --- | --- | ---: | ---: | ---: | ---: |
| [Whole paintings](train_lora.py) | Large shapes and their placement | 7 | 7 | 360 | 360 |
| [Line direction](training/lines.py) | Intersections and spacing in hatching | 7 | 17 | 300 | 660 |
| [Local color](training/color.py) | How adjacent colors meet | 7 | 15 | 200 | 860 |
| [More paintings](training/more-paintings.py) | A wider range of subjects | 15 | 23 | 200 | 1,060 |
| [Overlapping forms](training/overlap.py) | Interrupted edges and overlapping color | 8 | 17 | 240 | 1,300 |

Some views recur across stages. Counting each painting and crop combination once gives **44 views from 17 paintings**. The [training log](training/history.json) records each painting ID, crop, caption, input size and checkpoint digest. The [illustrated examples](../docs/05-models.md#matching-the-displayed-examples-to-the-training-data) show one source per stage.

The [conversion script](convert_for_comfy.py) maps the saved adapter weights to ComfyUI’s naming convention. Training steps count updates to those weights. At render time the artist chooses the checkpoint and how strongly to apply it.

### Separate experiments

- **Pilot.** I trained on seven paintings for [120 updates](training-record.json), with two more paintings for development and one held out. I compared [the same still life every 40 steps](checkpoint-comparison.json). The five-stage experiment started its own count at zero.
- **Follow-up tests.** I compared [two continuations from update 1,300](training/continuation.py) and [two runs from fresh weights](training/fresh.py). Each pair tested whether giving local details more weight changed the result. The [paired records](training/pairs.json) identify the inputs and settings.

## What can be verified

The [offline audit](../docs/verification.md) checks the published training records, reconstructs 70 workflow graphs and recomputes image measurements from archived files. The [evidence index](../evidence/README.md) maps images to their inputs and outputs.

The training scripts are historical source files. Running them requires the private high-resolution paintings, local input manifests and model files. The public repository includes selected images, captions, crop coordinates and measurements. The hosted generation service, private artwork and trained weights remain outside it.
