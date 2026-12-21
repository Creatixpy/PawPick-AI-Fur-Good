# Competition checklist and evidence

Checked on 21 December 2026 against the [AI Fur Good overview, submission requirements and evaluation](https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview), [official rules](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules) and [data description](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data). The organizer can update the timeline. A public notebook and website are separate from a submitted Writeup.

## Required attachments

| Kaggle field | Prepared item | Check before submission |
| --- | --- | --- |
| Writeup | [English text](writeup.md) | Maximum 1,500 words. Check the editor’s count and both tables after pasting. Only one Writeup per team. |
| Media Gallery | [Cover](cover.jpg), [product captures](gallery.md) and [approved film](https://pawpick.qzz.io/walkthrough) | Add the owner’s YouTube URL. The 172-second cut is below the 180-second cap. Review the uploaded picture, sound and all three caption tracks. |
| Project Files | [Public notebook, version 3](https://www.kaggle.com/code/creatixpy/pawpick-when-to-switch-a-rescue-cover) | Attach the Kaggle notebook itself. Do not attach a CSV, dataset archive, local credentials or private materials. |
| Public Project Link | [Working site](https://pawpick.qzz.io) and [source repository](https://github.com/Creatixpy/PawPick-AI-Fur-Good) | Keep both reachable without signing in. The [role chooser](https://pawpick.qzz.io/?demo=1) starts a private workspace after a role is selected. |
| Cost and funding | [Scenario assumptions](impact-and-costs.md) | Check the per-1,000-user estimate and the simulated nature of money and sponsor integrations. |

The [projects page](https://www.kaggle.com/competitions/petfinder-ai-fur-good/projects) is the entry point. Only the owner submits. A draft is unjudged. As published on the review date the deadline is **28 February 2027, 23:59 UTC** and the anticipated winners announcement is **30 April 2027**. Keep every link available through the actual end of judging. Do not attach private notebooks or data on the assumption they will remain private.

## What each criterion can verify

| Criterion | Weight | Evidence and limit |
| --- | ---: | --- |
| Data science and modeling | 30% | [Methods](modeling.md), [study protocol](../notebooks/protocol.md) and [implementation](../src/lib/model.ts). The historical baseline ties after rounding. The vote rule and exposure experiments are separate. The stress case reports worse error. |
| Impact and viability | 30% | [Who pays and who receives funds](impact-and-costs.md), [abuse controls](security.md) and [sponsor account](screenshots/sponsor.png). A real pilot requires commitments, beneficiary verification, a payment partner and reconciliation. Demand remains untested. |
| Functionality and user experience | 20% | [New Pippa inputs](gallery.md), [production checks](verification.md) and the [working demo](https://pawpick.qzz.io/?demo=1). All four roles work without credentials. Only use permitted, non-sensitive images. |
| Operating cost and margin | 10% | [Monthly estimates](impact-and-costs.md) include site bandwidth, video, uploads, browser inference and capped sponsor funds. Free capacity is conditional. The paid comparison excludes staffing, fees and compliance. |
| Writeup and demo video | 10% | [Writeup](writeup.md), [film transcript](demo-script.md) and [YouTube copy](video/youtube.md). The film shows the funding mechanism, new inputs, decision trade-off and limitations. Video screening precedes the technical shortlist. |

## Rights and safeguards

- Use one account per participant, a maximum of five people per team and one team entry. Verify eligibility, membership and authority to grant rights before submitting. Keep private competition code within the team. Use the sanitized public snapshot for public sharing.
- The application demonstrates digital support only. Sponsor credits, checkout and recurring gifts are simulations. No physical fulfillment, live processor or live PetFinder.my query is involved.
- The notebook uses the permitted starter input and synthetic experiments. Restricted records are accessible only through the competition. [Data and tooling disclosures](provenance.md) describe the optional AI, generated portraits and film production. The [public code license](../LICENSE) is Apache 2.0. The original written documentation is CC BY 4.0. Read the [scope notice](../NOTICE) and rules B.4–B.7 and C.6 before any downstream reuse or winner delivery.
- Retain the training and inference code, environment specifications, source rights records and reproduction steps. A selected winner may have to provide additional technical and eligibility documents directly to the organizers.
