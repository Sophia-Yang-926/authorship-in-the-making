# Research sources and image credits

[Project overview](../README.md)<br>
[Evidence index](../evidence/README.md)<br>
[Portfolio](https://jimengyang.com/#project/authorship)

## Authorship and artistic judgment

- Henri Matisse, *Notes of a Painter*, *La Grande Revue*, 25 December 1908. His discussion of the placement, relative scale and intervals of forms informed the way I read a painting. [English translation in the MoMA catalogue](https://assets.moma.org/documents/moma_catalogue_1903_300086892.pdf#page=33)
- Margaret A. Boden, [Creativity and Artificial Intelligence](https://www.sciencedirect.com/science/article/pii/S0004370298000551), *Artificial Intelligence* 103, 1998, pp. 347–356. I adapted her distinction between exploring and transforming constraints. The names of the two directions are my own.
- Lucy A. Suchman, [Plans and Situated Actions](https://assets.cambridge.org/97805213/37397/frontmatter/9780521337397_frontmatter.pdf), Cambridge University Press, 1987, and [Located Accountabilities in Technology Production](https://aisel.aisnet.org/sjis/vol14/iss2/7/), 2002. These works informed how I distinguish an original plan, a situated response and the contributions of different participants.
- John Dewey, [Art as Experience](https://www.marxists.org/reference/subject/philosophy/works/us/an-experience.htm), 1934, and Roland Barthes, [The Death of the Author](https://catalogue.bnf.fr/ark%3A/12148/cb17827770q), first published in English in *Aspen*, 1967. The actions I can document in the studio leave room for other interpretations of the finished work.

## Interaction design and policy

- Nono Martínez Alonso, [Suggestive Drawing Along Human and Artificial Intelligences](https://nono.ma/suggestive-drawing), Harvard Graduate School of Design, 2017. I followed an artist’s response to a computational suggestion through to the next version of a painting.
- U.S. Copyright Office, [Copyright and Artificial Intelligence, Part 2](https://www.copyright.gov/ai/Copyright-and-Artificial-Intelligence-Part-2-Copyrightability-Report.pdf), January 2025. This report provides U.S. policy context. The project examines artistic decisions and makes no determination of copyrightability.

## Technical references

| Role in the research | Sources |
| --- | --- |
| Model and conditioning methods used in the local graphs | [Latent diffusion](https://arxiv.org/abs/2112.10752), [IP-Adapter](https://arxiv.org/abs/2308.06721), [ControlNet](https://arxiv.org/abs/2302.05543) |
| Adapter training and loss weighting | [LoRA](https://arxiv.org/abs/2106.09685), [Min-SNR](https://arxiv.org/abs/2303.09556) |
| Precedent for testing a separate objective on decoded patches | [Boosting Latent Diffusion with Perceptual Objectives](https://arxiv.org/abs/2411.04873) |
| Separating subject, color and mark in my evaluation | [Co-Painter](https://openaccess.thecvf.com/content/ICCV2025/papers/Fu_Co-Painter_Fine-Grained_Controllable_Image_Stylization_via_Implicit_Decoupling_and_Adaptive_ICCV_2025_paper.pdf), [UnZipLoRA](https://arxiv.org/abs/2412.04465) |
| Comparing the effects of alternative conditioning inputs | [Pair Customization](https://paircustomization.github.io/), [T2I-Adapter](https://arxiv.org/abs/2302.08453) |
| Limits of interpreting layers from a flat image and the use of feedback | [DiffDecompose](https://arxiv.org/abs/2505.21541), [StyleDrop](https://styledrop.github.io/) |

The published [graphs](../evidence/graphs/) and [training sources](../technical/training/) identify which operations I ran. I used the comparative literature to design the tests. I did not run every method listed here.

## Ceramic materials

I used [Mayco Fundamentals underglaze](https://www.maycocolors.com/color/fired/fundamentals-underglazes/) and a clear glaze prepared in the studio. [Orton’s guide to cones](https://www.ortonceramic.com/pyrometric-cones-faq) explains heatwork. [Clear Glaze Clarity](https://ceramicartsnetwork.org/ceramics-monthly/ceramics-monthly-article/techno-file-clear-glaze-clarity) describes factors affecting transparency. The [studio photographs](07-ceramics.md) document changes in appearance under these particular conditions.

## Images and assistance

Sophia Yang made the original paintings, selected and revised the compositions, and painted the ceramic surfaces. The project used Gemini for digital translation and later composition proposals. AI-assisted programming contributed to the code and to early layout studies, including the bowl outline. The [workflow record](02-workflow.md) distinguishes these contributions from local rendering in ComfyUI.

The [portfolio index](../evidence/portfolio-files.tsv) links to three portraits and seven tool and material symbols on the portfolio host. It also identifies two works reused from my project layout and eight strips of my handwriting originally used in *NOT MINE*. I used an image generation and editing tool to illustrate the [studio sequence](07-ceramics.md) from my sketches and a photograph. That reconstruction has its own label, separate from the photographs of the ceramics.

- [Henri Matisse](https://commons.wikimedia.org/wiki/File:Henri_Matisse,_1913,_photograph_by_Alvin_Langdon_Coburn.jpg), photographed by Alvin Langdon Coburn, 1913. New York Public Library, public domain.
- [Margaret Boden](https://commons.wikimedia.org/wiki/File:Margaret_Boden_01.JPG), photographed by Bengt Oberger, 2015. The circular monochrome rendition is credited under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- Lucy Suchman, monochrome detail from her Lancaster University profile, as credited in the portfolio.
- The cover identifies Gemini, Stability AI, ComfyUI, Python and TypeScript by their marks. The paint and clay symbols identify studio materials.
