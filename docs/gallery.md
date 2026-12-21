# One pick, four perspectives

[Open the demo](https://pawpick.qzz.io/?demo=1) · [Watch the 2:52 film](https://pawpick.qzz.io/walkthrough) · [Read the decision study](modeling.md) · [Download Milo’s sample poster](screenshots/milo-poster.jpg)

![A supporter chooses between two portraits of Milo. The offer is ten simulated sen.](screenshots/home.png)

These are browser captures of the [production site](https://pawpick.qzz.io) on 21 December 2026. Desktop used 1440 pixels and mobile used a 390-pixel emulated viewport. Each run started signed out. Role changes share one isolated demo per run. All money is simulated. A new visitor may see the two pictures in the opposite order. The shelter always sees the grass portrait as upload B.

## Milo’s campaign

| Step | What the screen shows |
| --- | --- |
| [Choose a role](screenshots/demo.png) | A 24-hour demo with four roles and no email or payment step. |
| [See the credit](screenshots/receipt.png) | One accepted choice unlocks RM 0.10 for Happy Tails Haven. |
| [Browse campaigns](screenshots/campaigns.png) | Search by name or shelter and filter by species. |
| [Try monthly support](screenshots/donate.png) | A separate simulated RM 25 gift leaves the sponsor budget unchanged. |
| [Review personal impact](screenshots/impact.png) | The active plan, missions and history distinguish gifts from picks. |
| [See the actual observation](screenshots/insights.png) | One vote for B is insufficient evidence. The composition scores are optional. |
| [Wait at 3–7](screenshots/wait.png) | One recorded pick plus nine hypothetical picks. |
| [Try B at 2–8](screenshots/scenario.png) | Moving one hypothetical vote changes the suggestion. The ledger stays unchanged. |
| [Export the poster](screenshots/poster.png) | A shelter can manually choose an approved image even before there is a recommendation. |
| [See the new cover](screenshots/cover-applied.png) | The grass portrait appears on the demo campaign. |
| [Inspect the sponsor account](screenshots/sponsor.png) | GoodBowl can inspect spending, remaining funds and the CSV export. |
| [Review suspicious activity](screenshots/review.png) | An administrator sees a fictional example of twelve retries and zero credit. |
| [Reconcile the funding report](screenshots/report.png) | Opening RM 724 plus RM 0.10 plus RM 25 gives RM 749.10. |
| [Explore a monthly projection](screenshots/projection.png) | A separate calculator changes assumptions without creating transactions. |

## Two new photos of Pippa

The [upload test](../tests/storage.spec.ts) starts with [two generated photos](../tests/fixtures). The shelter enters a new kitten and a story. The private photos stay unreadable from another session.

| Step | What to verify |
| --- | --- |
| [Administrator review](screenshots/desktop-pippa-review.png) | Both uploads and the submitted facts are visible to the reviewer. |
| [Sponsor cap](screenshots/desktop-pippa-budget.png) | RM 0.25 at RM 0.25 per pick funds one comparison. |
| [Supporter choice](screenshots/desktop-pippa-choice.png) | A new comparison uses the uploaded pair. |
| [Credit after retry](screenshots/desktop-pippa-credit.png) | A simulated network failure followed by a successful retry creates one credit. |
| [Exhausted allocation](screenshots/desktop-pippa-report.png) | The report shows the correct beneficiary and RM 0.00 remaining. |
| [Campaign after a gift](screenshots/desktop-pippa-campaign.png) | One pick and a separate RM 25 gift total RM 25.25. |
| [Private poster on mobile](screenshots/mobile-pippa-poster.png) | Its QR points to the homepage. New private profiles have no public campaign page. |

## Language, playback and small screens

- Compare [English](screenshots/mobile-home.png), [Brazilian Portuguese](screenshots/mobile-pt.png) and [Bahasa Melayu](screenshots/mobile-ms.png).
- Inspect the [mobile decision example](screenshots/mobile-scenario.png) and [monthly estimate](screenshots/mobile-projection.png).
- Open the film page on [desktop](screenshots/walkthrough.png) or [mobile](screenshots/mobile-walkthrough.png). Playback begins only after a user action.

The [capture script](../scripts/showcase.mjs) and [verification guide](verification.md) describe the flows. The screenshots document software behavior. The modeled results and the willingness of real donors or sponsors to pay are separate questions.
