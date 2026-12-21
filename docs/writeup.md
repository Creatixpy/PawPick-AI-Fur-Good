# PawPick — Every Choice Helps

[Try all four roles](https://pawpick.qzz.io/?demo=1) · [Watch the 2:52 film](https://pawpick.qzz.io/walkthrough) · [Notebook](https://www.kaggle.com/code/creatixpy/pawpick-when-to-switch-a-rescue-cover) · [GitHub](https://github.com/Creatixpy/PawPick-AI-Fur-Good)

## Which photo should lead Milo’s campaign?

Milo needs physiotherapy. Should his shelter use the portrait where he faces the camera, or the one where he lies in the grass? How many people should agree before the shelter changes anything?

PawPick lets a supporter help for free. Each eligible choice between two photos of one animal releases a fixed amount from a sponsor’s simulated budget. The shelter learns which cover people prefer.

**No money moves.** The animals, organizations and balances are fictional. Sample portraits are AI-generated. We used authorized Kaggle metadata and synthetic events, without contacting live listings.

## Follow ten sen

In **Explore demo**, select **Supporter**. Pick Milo in the grass. The pictures can swap sides. Open **See the credit**. GoodBowl’s RM 500 budget drops to RM 499.90. Happy Tails Haven gains ten sen toward Milo’s care, separate from his RM 724 opening balance.

Open **Shelter view**. The grass photo is B in upload order. One pick is insufficient. Under **What if**, add nine votes. Set A to three, then two. At 3–7, wait. At 2–8, try B. The slider changes no records or spending. The film shows a manual cover change with one recorded pick. The downloadable poster links to [Milo’s public sample](https://pawpick.qzz.io/campaigns/milo).

Try fresh inputs in the same browser. As **Shelter**, add a fictional animal with two permitted photos or the [Pippa pair](https://github.com/Creatixpy/PawPick-AI-Fur-Good/tree/main/tests/fixtures). Approve it as **Administrator**. As **Sponsor**, allocate RM 0.25 with a rate of RM 0.25 per pick. Select **Try as supporter**, pick a photo and simulate an RM 25 gift. The report shows RM 25.25 for that animal. The sponsor CSV shows one participant, one pick and zero balance. No account, email, AI key or card is required.

## Why a sponsor might pay

A pet-care brand could cap its commitment, name a beneficiary and pay per eligible decision. It gets a campaign association and auditable spending. The CSV cannot prove unique humans, brand lift or sales. Shelters get feedback and a reusable digital poster. Supporters can follow their credits, complete daily missions and share a revocable snapshot that omits gifts.

In a pilot, a sponsor would reserve funds under a capped agreement. After fraud review, a payment partner would reconcile approved credits and transfer the amount directly to each verified shelter. We would publish aggregate confirmations with consent. One-time gifts and cancellable monthly pledges are simulated. Deposits, contracts, settlement, refunds and tax receipts remain future work. PawPick takes no fee.

## We tested a tempting shortcut

Could photo composition tell the shelter which cover would win before anyone voted? We used the official starter’s metadata for 9,912 photos with twelve binary annotations and Pawpularity, an engagement proxy. It has no donation labels or controlled comparisons for the same rescue.

We split deterministically by image ID into 7,019 training, 1,442 validation and 1,451 test rows. Validation selected the largest of seven Ridge penalties. Ridge scored 20.81078 test RMSE versus 20.81067 for the mean. Both round to **20.81**. Agreement on unrelated image pairs was 50.47%.

The 8,461 development records contained only 259 annotation patterns. Within patterns, 96.75% of squared variation remained unexplained. Predicted standard deviation was 0.093 against 20.81 for observed scores. A more flexible lookup also failed to beat the cross-fitted mean. We had previously inspected this split. Manual tags power an optional on-device ONNX diagnostic with a JavaScript fallback. It never decides the cover or funding.

## Where should the next vote go?

The app learns from votes on each photo-pair revision. From a neutral Beta(1,1) prior, choices update the probability of preferring A. At a planned review, require at least eight picks and a posterior mean more than 1.96 posterior standard deviations from 0.5. Keep a clear incumbent, suggest a reversible trial for a clear challenger, otherwise wait.

We compared schedules on identical synthetic vote streams. Each pool had 24 pairs and 240 accepted votes. True A preferences came from Beta(2,2), independent of the photo proxy. Coverage is the fraction of pairs receiving a recommendation. Error is the fraction of recommendations pointing against the underlying simulated majority.

On 256 development pools, delaying pairs with a recommendation gained at most 1.68 coverage points over equal turns. It missed our predefined two-point hurdle. We fixed the simpler policy before testing 1,024 separate pools. This notebook reproduces that experiment. The app shows the least-voted eligible pair next, unless a supporter requests a specific campaign.

| Confirmation policy | Coverage | Wrong among recommendations | Average minimum–maximum votes |
| --- | ---: | ---: | ---: |
| Previous uncertainty queue | 30.16% | 187 / 7,411 (2.52%) | 8–15.68 |
| Same queue, neutral prior | 30.16% | 188 / 7,411 (2.54%) | 8–15.67 |
| Equal turns, neutral prior | 40.50% | 277 / 9,954 (2.78%) | 10–10 |

The previous queue spent 93.8% of its last 48 votes on 4–4 and 5–3 races. A pair at 6–2 needed two more wins but got only 0.49 extra votes on average. Equal turns gave it both chances. The paired 95% bootstrap interval for the coverage gain was +9.92 to +10.81 points. The error difference ranged from −0.05 to +0.57 points. Using the proxy with equal turns produced identical calls here. Average posterior uncertainty stayed near 12.33 percentage points under both schedules. With A as incumbent, 2.73% of the 4,912 proposed cover changes pointed the wrong way.

The gain depends on budget. Equal turns lost on coverage at 216 and 288 votes. In a separate close-race stress test, error reached **9.18%**. Even a perfectly divided audience produces 8–2 or stronger by chance 10.94% of the time. Acting at the first signal raised error to 3.14% on the main simulation. Choose a review time in advance. Real skips, financial eligibility and changing audiences may alter results. We need a prospective randomized cover trial measuring inquiries and donations separately. There is no evidence of fundraising uplift.

## Protecting the budget

The server signs the pair, revision, actor and rate. PostgreSQL locks the relevant rows, checks ownership and remaining funds, and records the debit and credit atomically. It rejects repeats, stale offers and community self-funding. In an isolated race for 30 sen, 16 requests produced three ten-sen credits. Ten simultaneous retries of one choice produced one debit. Private media, row-level security, rate limits, moderation and review logs constrain misuse. Guests can still change browsers. Real settlement needs stronger identity checks.

In 16 signed-out desktop and mobile browser tests, we exercised the four roles, private photo access, moderation, checkout and CSV export. A failed pick followed by a retry produced one credit. These checks used simulated funds.

## Monthly economics for 1,000 active users

These projections assume ten sen per qualified pick and RM 20 per gift. They require fresh pairs and usable commitments. Opening balances, demo actions and future renewals count for zero.

| Scenario | Sponsored | Direct gifts | Projected total |
| --- | ---: | ---: | ---: |
| No sponsor | RM 0 | 5 × RM 20 | RM 100 |
| 300 people × 2 picks | RM 60 | 5 × RM 20 | RM 160 |
| Five each, matching capped | RM 150 | 20 × RM 20 | RM 550 |
| Five each, full matching | RM 500 | 20 × RM 20 | RM 900 |
| 800 people × 7 picks | RM 560 | 30 × RM 20 | RM 1,160 |

No sponsor and no gifts means zero. A rolled-back database test reconciled all 5,000 choices and 20 gifts in the RM 900 case.

For the full plan, incremental hosting and browser inference could cost **US$0** within available noncommercial [Vercel](https://vercel.com/docs/plans/hobby) and [Supabase](https://supabase.com/pricing) allowances. Assume 3 MB per visitor, 50 cold model loads, 50 full plays at 74 MB, 4,000 private image reads, 20,000 requests and 20% headroom. That gives 10.74 GB delivery, 6.24 GB origin traffic and 1.80 GB backend egress.

Heavy use could reach 45.96 GB delivery, 25.68 GB origin and 11.52 GB backend egress. Reduce intake before exceeding quotas. Illustrative US$20 and US$25 subscriptions at RM 4.50 per dollar cost RM 202.50, exceeding the low case and leaving RM 697.50 in the full plan before labor, payment fees and compliance.

**Disclosure.** Codex assisted with implementation, analysis and writing. The film uses generated portraits, synthetic English narration and shortened waits.
