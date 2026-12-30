# Artist feedback

[Project overview](../README.md)

I invited four artists to try the workbench with their own paintings. As we compared drafts, they identified decisions about subject, brushwork and scale that the generated images had overlooked. Their feedback led me to revise how artists can direct a single proposal and control where an edit applies.

## Four individual sessions

Each artist brought three paintings to an individual session between October and late November 2026. I explained the study, obtained written consent and demonstrated the software. Three artists reviewed new compositions. One session ended during generation in mid-October.

### Observation and discussion

| Typical sequence | Approximate time | What happened |
| --- | --- | --- |
| First trial | 60 minutes | The artist directed the edits. I operated the software and recorded their reasons before offering my own interpretation. |
| Discussion | 30 minutes | We compared drafts and discussed which changes to keep, revise or set aside. I noted where our readings differed. |
| Second trial | 60 minutes | I adjusted the settings and we assessed the new drafts against the artist’s goals. The artist then gave feedback on the process. |

The number of proposals varied with the artist’s pace and the model’s response time. I compared decisions within each session. The accounts below paraphrase my handwritten notes and decision records with the artists’ consent. Their photographs and signed forms remain private.

### Four accounts

I made the [visual comparisons in the portfolio](https://jimengyang.com/#project/authorship/study) after the sessions using anonymized versions of the artists’ work. The artists did not evaluate those later comparisons.

#### Artist 01

**Sculptor and painter**

The artist recognized the palette and the balance of geometric and organic forms. The draft lost the connection to everyday life that held the series together. The artist set the image aside and kept an idea from it for later work.

**Design implication.** Subject choice is part of an artist’s visual language. I added [prompt editing and instructions for individual proposals](../workbench/app.mjs) so artists can try different scenes within the same theme.

In a follow-up study I specified a bed beside a window, holding the reference and seed fixed. Neither object was distinct in the second image. Naming the objects alone gave little control over how the scene read.

#### Artist 02

**Painter**

The model reproduced the painter’s swirling marks but carried them across edges the artist would have kept sharp. Explaining a rejection helped the painter recognize how the subject guided an intuitive choice of stroke. The artist used that insight deliberately in later paintings.

**Design implication.** A technique can apply to one part of a painting and have an exception in another. I added [editable masks](../workbench/region.mjs) and [reusable instructions](../workbench/decisions.mjs) so artists can specify both the area and the conditions for an edit.

In my follow-up comparison I protected the window frame with a mask. Its edges stayed straight while the strokes in the curtain and hills curled.

#### Artist 03

**Printmaker and painter**

The artist recognized the translucent quality of overlapping washes. The draft contained too little detail to sustain a painting at the large scale the artist normally works at.

**Design implication.** The intended size and medium should inform the first sketch. I plan to test how the density and spacing of marks read at different viewing distances.

In a later study I introduced smaller shapes where two washes meet and compared the same passage at equal magnification. The canvas sizes shown in the portfolio are illustrative.

#### Artist 04

**Mixed media artist**

The artist adjusted color in the flat study to explore how it could suggest volume. Some requests for nude imagery triggered content warnings. Other attempts failed without explanation, even after changes to the prompt. The artist never received a new composition to review.

**Design implication.** I plan to distinguish explicit content restrictions from unexplained failures and test ways to resume work from the last completed study. A system interruption needs its own record so it cannot be mistaken for an artist’s rejection.

### What transfers

A draft can prompt a new idea even when the artist sets the image aside. An interrupted session can still reveal a considered choice about color. Capturing the reason for each edit made both contributions visible. The sessions also raised separate questions about what artists consent to process, store and share.

[Continue to the reflection](09-reflection.md)
