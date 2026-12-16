# Authorship in the Making

**Sophia Yang** · Painting, custom software and ceramics · 2026–present

When I create with AI, which of my decisions shape the work? I built a workbench to compare what I asked for with what changed in an image. In the studio, I followed selected proposals through hand painting and firing.

## How I work with AI

I begin with a relationship in one of my paintings. I can ask the model to develop it within the same subject or let it take on another role. A petal’s edge, for example, can become the ridge of a hill. I record the proposal, my response and the effect of my next action. The [flower studies](https://jimengyang.com/#project/authorship/tools) show both a revision I kept and a change the model never made.

[Follow the illustrated workflow](https://jimengyang.com/#project/authorship/directions)

## From a photograph to a proposal

1. **Translate the painting.** I tested the [full painting Skill, version 0.33, in Chinese](technical/skills/painting-cocreation-0.33.md) in the Gemini web interface. Its last section documents a decision specific to one painting.
2. **Check line and color separately.** An [independent test of line and texture, in Chinese](technical/skills/line-and-texture-test.md) helped me see why smoothing a surface could also erase hatching. The [studio comparisons](https://jimengyang.com/#project/authorship/reading) show the trade-off.
3. **Propose compositions.** In a later version of the workbench, my [English reading brief](technical/skills/visual-reading.txt) asked for observations tied to visible evidence and two directions for developing them. Bracketed fields stand in for measurements, a session reference and optional feedback. I later separated observation and revision into two exchanges.

These documents show how I revised instructions for Gemini. I trained a separate LoRA with Stable Diffusion 1.5. For an English overview of the original collaboration rules, see the [studio protocol](technical/collaboration-skill.en.md).

## What you can inspect

| Study | Files | What to look for |
| --- | --- | --- |
| Reading a painting | [Studio protocol](technical/collaboration-skill.en.md) | How I describe visual relationships, develop two directions and record my response. |
| Training on my paintings | [Python training script](technical/train_lora.py) · [Run record](technical/training-record.json) | Seven training paintings, two development works and one held-out painting. The base model stayed frozen. |
| Using the adapter in ComfyUI | [Weight conversion script](technical/convert_for_comfy.py) · [Source checksums](technical/source-manifest.json) | How I mapped attention weights and preserved their scaling when moving between tools. |
| Testing local revisions | [Selected study data](technical/study-record.json) | The five-stage training run, layout tests, local color measurements and protected pixels. |

## What changed with training?

| Base model | 40 updates | 80 updates | 120 updates |
| --- | --- | --- | --- |
| ![Rounded yellow fruit on a table](technical/fruit_base.png) | ![Fruit after 40 updates](technical/fruit_step040.png) | ![Fruit after 80 updates](technical/fruit_step080.png) | ![Fruit after 120 updates](technical/fruit_step120.png) |

I rendered the same still-life prompt independently at each checkpoint with seed 806412. The fruits lengthen and touch while the edge of the table stays level. I used no image reference or edge guide in this test. The [comparison record](technical/checkpoint-comparison.json) lists the prompt and sampling settings.

## From a painting to a tile

| Pink and Violet Flowers | Selected bowl study | Underglaze | Glaze firing |
| --- | --- | --- | --- |
| <img src="results/artworks/new_right-o.jpg" alt="The original flower painting" height="155"> | <img src="results/artworks/new_right-s1.jpg" alt="A shallow green bowl on a pink ground" height="155"> | <img src="results/ceramics/painted-05.webp" alt="Tile 05 before clear glaze" height="155"> | <img src="results/ceramics/fired-05.webp" alt="Tile 05 after firing" height="155"> |

Compare the ComfyUI workflows at [reference weight 0.20](technical/reference-020-workflow.json) and [reference weight 0.35](technical/reference-035-workflow.json). In node 9, the image reference changes strength. The prompt, layout guide, LoRA strength and seed stay fixed. I chose 0.35 and redrew the composition for a round tile.

## Scope of the release

This repository contains selected source files, recorded experiments and a static web prototype. In the later feedback studies, I transferred proposals from Gemini’s web interface by hand and rendered them locally with ComfyUI. The [local revision study for *Fish*](https://jimengyang.com/#project/authorship/fish) shows what the mask protected and why I asked for another revision.

The local generation service, trained weights and complete training dataset are outside this release. The scripts and workflow files require those local inputs to reproduce the runs. The observations here come from my own studio practice.
