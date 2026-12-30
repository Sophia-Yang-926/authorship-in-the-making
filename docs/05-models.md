# Controlling image generation

[Project overview](../README.md)<br>
[Portfolio experiments](https://jimengyang.com/#project/authorship/models)

A reference image, a drawing and a trained adapter can each influence the result. I tested them separately because a recognizable surface can coexist with the loss of a compositional relationship.

The [implementation guide](../technical/README.md#five-stages-of-training) links each stage of the personal LoRA study to its source code, training data and checkpoints.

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
| Cliff Face R32 | 806423 | 0.26345 | 0.71115 |
| Koi R33 | 112916 | 0.18932 | 0.41963 |
| Cliff Face R34 | 806423 | 0.32485 | 0.56331 |
| Koi R35 | 112916 | 0.11979 | 0.54857 |

The [edge calculation](../technical/workbench/measure.py) uses a Sobel magnitude threshold of 0.15 and excludes a two-pixel boundary. Precision is the fraction of rendered edges near a guide edge. Recall is the fraction of guide edges recovered. F1 is their harmonic mean. The table uses four pixels of tolerance. [Two- and eight-pixel results](../technical/study-record.json) are preserved as sensitivity checks.

The guide improved alignment at a four-pixel tolerance in all four comparisons. For *Cliff Face*, I chose [R32](../evidence/plates/trials/stones-a.png) over [R34](../evidence/plates/trials/stones-b.png) before scoring. I wanted the diagonals to connect neighboring color planes. The scores tell me how closely each render follows its own drawing. My preference concerns the relationship between the planes.

## Personal LoRA

For each new subject I had to choose references and describe recurring relationships again. I trained a LoRA, a small set of adjustable weights for a frozen base model, to see which of those relationships I could reuse across compositions. One test concerned the continuity of a line across a translucent wash. My [two bowl studies](07-ceramics.md#study-for-a-floral-diptych) both used the early LoRA at strength 0.60. I changed the reference influence between the two studies. The retained *Withered Lotus* studies R17 and R31 and *Koi* R42 used no personal LoRA.

**During training**, I add noise to an encoded painting and measure the model’s prediction error. One update is a single adjustment to the LoRA using that error. The same example can contribute to many updates. **During generation**, strength determines how strongly those learned adjustments influence a new image. It has a separate control from the influence of the reference painting. **During review**, I hide those settings until after recording a preference.

I kept the original network unchanged and trained rank-4 adapters on the query, key, value and output projections of attention. The first experiment updated **797,184 parameters**. Seven paintings were training examples, two supported development and one was held out. The [training record](../technical/training-record.json), [checkpoint comparison](../technical/checkpoint-comparison.json) and [weight conversion](../technical/convert_for_comfy.py) document distinct steps. Incomplete adapter loads were excluded after checking tensor names and scaling.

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

The [five-stage record](../technical/training/history.json) contains 17 distinct paintings and 44 distinct image and crop combinations. Crops share a source. The first experiment and separate duration tests are excluded from the cumulative count. *Cliff Face* was available during development. It is unsuitable as an independent test of generalization even when excluded from gradient updates.

### Matching the displayed examples to the training data

The portfolio shows a window from each training stage. The archive contains display copies of the five source works. The [plate records](../evidence/study-plates.json) give the normalized left, top, right and bottom coordinates for each window. The first view spans the whole painting. The [audit](../verify.py) matches the source digest, artwork ID and window to a row in the training history. These are training inputs. The paired renders below test the learned weights.

| Stage | Painting | Window | Source preview |
| --- | --- | --- | --- |
| 1 | P3-ORIG-05 | 0, 0, 1, 1 | <img src="../evidence/plates/training/training-1.webp" height="92" alt="White flowers break the seams of a dark grid."> |
| 2 | P3-ORIG-06 | 0.28, 0.02, 0.98, 0.68 | <img src="../evidence/plates/training/training-2.webp" height="92" alt="Short strokes turn with the curve of a neck."> |
| 3 | P3-ORIG-08 | 0, 0.06, 0.99, 0.58 | <img src="../evidence/plates/training/training-3.webp" height="92" alt="Vermilion touches olive through a pink gap."> |
| 4 | P3-WEB-16 | 0.03, 0.03, 0.96, 0.96 | <img src="../evidence/plates/training/training-4.webp" height="92" alt="A ribbed red line threads through scattered shapes."> |
| 5 | P3-WEB-19 | 0.113, 0.1, 0.883, 0.88 | <img src="../evidence/plates/training/training-5.webp" height="92" alt="A dark leaf cuts across two pink fruits."> |

### Two paired follow-ups

I suspected a global prediction error gave a few crossing strokes little influence. I tested two related changes with [paired settings and checkpoint hashes](../technical/training/pairs.json).

- **Continuation.** Both arms started from update 1,300 with fresh optimizers. I ran 48 further updates on the same [12 training views](../technical/training/continuation-examples.json). The [alternative objective](../technical/training/continuation.py) used 50% global error, 30% error in a focus window and 20% scaled error after local averaging. The baseline used global error alone.
- **Fresh initialization.** I trained two new adapters for 112 updates each using [the same 14 views](../technical/training/fresh-examples.json) and [Min-SNR weighting](https://arxiv.org/abs/2303.09556) with gamma 5. For timesteps 60 through 560, one arm added line, color-field and tone errors on a decoded patch. [The code](../technical/training/fresh.py) implements my own patch loss, informed by [work on perceptual objectives](https://arxiv.org/abs/2411.04873).

I compare results within each pair. The training data, starting state and objectives differ between the two pairs.

## Review with settings hidden

In [twelve trials](../evidence/stones-screen.tsv) I singled out [image 09](../evidence/plates/studies/stones-09.png). The [saved graph](../evidence/graphs/stones-09.json) shows image weight 0.60, edge strength 0.40 and no personal LoRA. I adopted none of the twelve as a finished work.

At seed 806423 I also compared [edges alone](../evidence/plates/studies/stones-control.png), [reference alone](../evidence/plates/studies/stones-ip.png), and LoRA strengths [0.65](../evidence/plates/trials/stones-weight-low.png) and [1.85](../evidence/plates/trials/stones-weight-high.png). Stronger adaptation softened the diagonals I wanted to preserve. The result motivated a feedback record that identifies the specific region at issue.

[Judgment and revision](06-feedback.md)
