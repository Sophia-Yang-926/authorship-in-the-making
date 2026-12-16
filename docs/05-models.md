# 05 · Local rendering and personal LoRA

[Project overview](../README.md) · [Portfolio experiments](https://jimengyang.com/#project/authorship/models)

A reference image, a drawing and a trained adapter can each influence the result. I tested them separately because a recognizable surface can coexist with the loss of a compositional relationship.

## Separating the controls

| Component | Function in the experiment | Method |
| --- | --- | --- |
| Stable Diffusion 1.5 in ComfyUI | Sample a new image or a masked revision. | [Latent diffusion](https://arxiv.org/abs/2112.10752) and the [local graph builder](../technical/workbench/generation_engine.py). |
| IP-Adapter Plus | Condition generation on features of a reference image encoded by CLIP Vision. | [Ye et al., 2023](https://arxiv.org/abs/2308.06721). The image weight changes the influence of the whole reference. It cannot guarantee individual colors. |
| ControlNet | Condition generation on edges extracted from the proposed drawing. | [Zhang et al., 2023](https://arxiv.org/abs/2302.05543). I check the output against the actual drawing. |
| Personal LoRA | Test which recurring relationships an adapter can learn from my paintings and captions. | [Hu et al., 2021](https://arxiv.org/abs/2106.09685) and the [training implementation](../technical/train_lora.py). |
| Edit mask and composite | Constrain sampling and copy protected source pixels into the final image. | [Structure](../technical/workbench/structure.py) and [color](../technical/workbench/palette.py) take separate paths. |

## The effect of a guide

For each proposal I held the positive and negative text, reference image, seed and sampler settings fixed. I toggled edge guidance. This controls the initial noise within a pair. It does not remove sensitivity to the selected seed. Only one seed per proposal has the matched guide-off control.

| Work and proposal | Seed | Without guide | With guide |
| --- | ---: | ---: | ---: |
| Colored Stones R32 | 806423 | 0.26345 | 0.71115 |
| Fish R33 | 112916 | 0.18932 | 0.41963 |
| Colored Stones R34 | 806423 | 0.32485 | 0.56331 |
| Fish R35 | 112916 | 0.11979 | 0.54857 |

The [edge calculation](../technical/workbench/measure.py) uses a Sobel magnitude threshold of 0.15 and excludes a two-pixel boundary. Precision is the fraction of rendered edges near a guide edge. Recall is the fraction of guide edges recovered. F1 is their harmonic mean. The table uses four pixels of tolerance. [Two- and eight-pixel results](../technical/study-record.json) are preserved as sensitivity checks.

All four comparisons improved at four pixels. They concern two paintings with repeated seeds. This evidence supports spatial control for these inputs. It does not establish generalization, aesthetic quality or a change of artistic intention.

## Personal LoRA

I froze the base network and trained rank-4 adapters on the query, key, value and output projections of attention. The pilot updated **797,184 parameters**. Seven paintings were training examples, two supported development and one was held out. The [training record](../technical/training-record.json), [checkpoint comparison](../technical/checkpoint-comparison.json) and [weight conversion](../technical/convert_for_comfy.py) document distinct steps. Incomplete adapter loads were excluded after checking tensor names and scaling.

| Base | 40 updates | 80 updates | 120 updates |
| --- | --- | --- | --- |
| ![Base still life](../technical/fruit_base.png) | ![First checkpoint](../technical/fruit_step040.png) | ![Second checkpoint](../technical/fruit_step080.png) | ![Third checkpoint](../technical/fruit_step120.png) |

I rendered the same prompt at seed 806412. Changes in the length of the fruit show that the weights affected the output. They cannot establish which of my judgments the adapter learned.

### A separate five-stage training series

| Focus | Additional updates | Cumulative updates | Source |
| --- | ---: | ---: | --- |
| Whole paintings | 360 | 360 | [Initial trainer](../technical/train_lora.py) |
| Hatching and local line direction | 300 | 660 | [Line trainer](../technical/training/lines.py) |
| Local color relationships | 200 | 860 | [Color trainer](../technical/training/color.py) |
| Broader range of paintings | 200 | 1,060 | [Additional paintings](../technical/training/more-paintings.py) |
| Overlapping forms | 240 | 1,300 | [Overlap trainer](../technical/training/overlap.py) |

The [five-stage record](../technical/training/history.json) contains 17 distinct paintings and 44 distinct image and crop combinations. Crops share a source. The pilot and separate duration tests are excluded from the cumulative count. *Colored Stones* was available during development. It is unsuitable as an independent test of generalization even when excluded from gradient updates.

### Two paired follow-ups

I suspected a global prediction error gave a few crossing strokes little influence. I tested two related changes with [paired settings and checkpoint hashes](../technical/training/pairs.json).

- **Continuation.** Both arms started from update 1,300 with fresh optimizers. I ran 48 further updates on the same [12 training views](../technical/training/continuation-examples.json). The [alternative objective](../technical/training/continuation.py) used 50% global error, 30% error in a focus window and 20% scaled error after local averaging. The baseline used global error alone.
- **Fresh initialization.** I trained two new adapters for 112 updates each using [the same 14 views](../technical/training/fresh-examples.json) and [Min-SNR weighting](https://arxiv.org/abs/2303.09556) with gamma 5. For timesteps 60 through 560, one arm added line, color-field and tone errors on a decoded patch. [The code](../technical/training/fresh.py) implements my own patch loss, informed by [work on perceptual objectives](https://arxiv.org/abs/2411.04873).

I compare results within each pair. The training data, starting state and objectives differ between the two pairs.

## Review with settings hidden

In [twelve trials](../evidence/stones-screen.tsv) I singled out [image 09](../evidence/plates/studies/stones-09.png). The [saved graph](../evidence/graphs/stones-09.json) shows image weight 0.60, edge strength 0.40 and no personal LoRA. I adopted none of the twelve as a finished work.

At seed 806423 I also compared [edges alone](../evidence/plates/studies/stones-control.png), [reference alone](../evidence/plates/studies/stones-ip.png), and LoRA strengths [0.65](../evidence/plates/trials/stones-weight-low.png) and [1.85](../evidence/plates/trials/stones-weight-high.png). Stronger adaptation softened the diagonals I wanted to preserve. The result motivated a feedback record that identifies the specific region at issue.

[Next section · Feedback and revision](06-feedback.md)
