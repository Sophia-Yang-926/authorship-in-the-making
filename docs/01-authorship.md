# 01 · Authorship in AI-assisted painting

[Project overview](../README.md) · [Portfolio chapter](https://jimengyang.com/#project/authorship/language)

I investigate how artists might use AI to develop unfamiliar compositions while recognizing their own visual language. My unit of analysis is a **revision**. A model can introduce an idea I did not anticipate. I may reject it, develop one part, or adopt the relationship it suggests while changing the subject. I document both the source of the proposal and the consequences of my response.

I distinguish three claims. **Authorship** concerns a contribution to the expression of the work. **Creative agency** concerns my ability to challenge a suggestion and act on that challenge. **Copyright** is a separate legal determination. The U.S. Copyright Office’s [report on copyrightability](https://www.copyright.gov/ai/Copyright-and-Artificial-Intelligence-Part-2-Copyrightability-Report.pdf) (2025) discusses the degree of human control over expressive elements. A workbench log cannot settle the legal status of an image.

## Theoretical framework

| Source | Principle | Consequence for the study |
| --- | --- | --- |
| Henri Matisse, *Notes of a Painter*, La Grande Revue, 1908. [English text](https://assets.moma.org/documents/moma_catalogue_1903_300086892.pdf#page=33) | The positions, relative sizes and intervals of forms contribute to expression. | I trace where a line crosses a wash and compare the spacing between marks. Those relationships give me something specific to preserve or change. |
| Margaret A. Boden, [Creativity and Artificial Intelligence](https://www.sciencedirect.com/science/article/pii/S0004370298000551), Artificial Intelligence 103, 1998 | Exploring possibilities within constraints differs from transforming the constraints. | I request a rearrangement within a subject and a change in what a form does. I call these vertical and horizontal exploration. |
| Lucy A. Suchman, [Plans and Situated Actions](https://assets.cambridge.org/97805213/37397/frontmatter/9780521337397_frontmatter.pdf), Cambridge University Press, 1987 | People revise their actions in response to situated events. | I keep my first request, the image, my response and its revision together. I can compare the direction requested with the direction I saw. |
| Nono Martínez Alonso, [Suggestive Drawing](https://nono.ma/suggestive-drawing), Harvard GSD, 2017 | A computational tool can respond to an artist’s mark with a suggestion. | I trace the artist’s next intervention and compare its intended and observed effects. |

## How the research shaped the workbench

[Shneiderman’s work on creativity support tools](https://doi.org/10.1145/1323688.1323689) informed my decision to keep the painting, proposals, revisions and fired surfaces together. I wanted to revisit choices made at different stages. [Lubart’s account of the computer as a coach](https://doi.org/10.1016/j.ijhcs.2005.04.002) helped me define the role of feedback. A recurring choice can become a suggestion. I decide whether to carry it into the next brief.

I drew on [Deterding and colleagues’ mixed-initiative interfaces](https://doi.org/10.1145/3027063.3027072) to let either participant propose a change. I could redraw a guide, ask for another interpretation or stop. Following [Zimmerman, Forlizzi and Evenson’s research through design](https://doi.org/10.1145/1240624.1240704), I used the prototype to examine how a painter’s decisions could be documented as the work changed.

## An example of shared initiative

| Painting | Generated abstraction | Landscape proposal |
| --- | --- | --- |
| ![Painted flowers on blue-gray](../evidence/plates/decisions/painting.jpg) | ![Petals separated into arcs](../evidence/plates/decisions/abstract.png) | ![The arcs organize overlapping ridges](../evidence/plates/decisions/landscape.png) |

I asked to retain the curves and pink against blue-gray. The fragmented petals suggested another scale to me. **I proposed the landscape.** The model supplied a particular arrangement of ridges. Recording the order of these events prevents a later reading of the landscape from being mistaken for my starting intention.

The [decision index](../evidence/decisions.tsv) contains editorial summaries of artist judgments and engineering tests. A technical pass does not imply that I selected the image. A translation accepted for further study does not become a finished work by default.

[Next section · The co-creation workflow](02-workflow.md)
