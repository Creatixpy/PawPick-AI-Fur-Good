# Where a pick goes

The shared community and Explore demo both simulate the entire transaction. Checkout and its confirmation are simulations. There is no bank integration, card collection, payout, invoice or tax receipt. PawPick credits **zero real ringgit**. All opening balances, animal profiles, organizations and campaign commitments are fictional.

## A worked example

GoodBowl reserves RM 500 for Milo at Happy Tails Haven and sets a rate of RM 0.10 per accepted photo comparison. The theoretical capacity is 5,000 different eligible decisions. With no previous spending, the first accepted pick changes spending from 0 to 10 sen, leaves 49,990 sen available and creates one ledger entry. Milo’s displayed RM 724 fictional starting balance becomes RM 724.10. The direct gift button is optional. An additional simulated RM 25 gift would make that RM 749.10 and would leave the sponsor balance unchanged.

- **Supporters** contribute a preference at no personal cost. They can skip without creating a record. Each person can vote once per animal and photo-pair revision within a space. Experiences are separate for each guest browser, confirmed account and demo.
- **Shelters** specify an intended use, a target and two photos. The fundraising goal is informational. The hard cap is the sponsor's budget. A shelter can pause the profile and promote either approved cover. The winner of a preference test has no automatic claim to more money.
- **Sponsors** buy a measurable unit in the proposed arrangement. The simulated report includes the beneficiary, counts of distinct participant identities, eligible decisions, allocated amount, spend and balance. It makes no claim about brand lift or unique humans. A sponsor can pause, adjust the future rate and download a CSV in integer sen. Rate changes cannot retroactively change spending.
- **Administrators** review organizations, profiles and suspicious activity. Rejected comparisons spend nothing. Moderation retains prior records. The public funding report is scoped to active profiles. An inactive animal can still have historical credits.

A monthly plan creates an immediate simulated installment. Once due, the next visit settles eligible installments under row locks. It handles up to 100 due plans per opening, catches up missed installments and skips blocked actors, paused animals or suspended shelters. Cancellation stops subsequent installments. There is no background billing service.

## Proposed pilot outside the hackathon

A sponsor would sign a capped agreement with a verified shelter, earmark funds through a suitable payment partner and agree on valid interactions, disputed activity and unused funds. The platform would reconcile accepted campaign events against sponsor reports. After independent review, the partner would transfer the approved amount directly to each shelter and issue a reconciliation statement. A pilot would publish aggregate receipts with permission, investigate disputed credits before settlement and reconcile cancellations separately. No custody, fees, contracts or KYC process are implemented.

Before a pilot, secure funding, review applicable charitable fundraising and privacy obligations, verify beneficiary accounts and rights to photographs, and test payment and refund controls separately. The hackathon prototype takes no platform fee. The [Vercel Hobby terms](https://vercel.com/docs/plans/hobby) restrict use to personal or non-commercial projects. Reassess hosting and the starter-data license before any commercial or paid sponsorship use.

## Monthly sensitivity for 1,000 active users

These scenarios are illustrative. There is no observed donation probability. Use **Transparency → What could 1,000 people fund?** to change the assumptions without writing a transaction. The component reads [plans.json](../public/models/plans.json) exported by the [notebook](../notebooks/pawpick.ipynb). All numbers in the ledger and projections are integer sen until formatted. RM 1 equals 100 sen.

For each allocation, take the smaller of available qualified choices and the whole number of picks its remaining budget can buy. Multiply by the rate, then sum across allocations. Count one credit per eligible actor and pair revision. A remaining balance below the rate cannot fund another vote. The table assumes the listed caps are usable by the intended animals and that there are enough fresh, approved pairs for distinct votes. Gifts are separate RM 20 one-offs. A donor may also vote. Demo votes, opening balances, repeats, skips and later monthly renewals add zero to this projection.

| Scenario | People × desired picks | Cap | Accepted × RM 0.10 | Gifts | Projected support |
| --- | ---: | ---: | ---: | ---: | ---: |
| No sponsor | 0 funded opportunities | RM 0 | 0 → RM 0 | 5 × RM 20 | **RM 100** |
| Lower participation | 300 × 2 | RM 150 | 600 → RM 60 | 5 × RM 20 | **RM 160** |
| Limited matching | 1,000 × 5 | RM 150 | 1,500 → RM 150 | 20 × RM 20 | **RM 550** |
| Five picks each | 1,000 × 5 | RM 500 | 5,000 → RM 500 | 20 × RM 20 | **RM 900** |
| High traffic | 800 × 7 | RM 600 | 5,600 → RM 560 | 30 × RM 20 | **RM 1,160** |

With no sponsor and no gifts the floor is **RM 0**. With full participation and no gifts the planning case falls to RM 500. A high amount of isolated demo traffic alone would yield zero qualifying public support.

### Arithmetic under the real database rules

The [monthly fixture](../tests/planning.sql) uses 1,000 synthetic identities and five animals with a RM 100 cap each. Every identity chooses once on each pair. The first 20 also give RM 20. The ledger reached 5,000 accepted picks, 20 gifts, 50,000 sponsor sen and 40,000 direct sen. All five allocations exhausted exactly. The transaction was rolled back. This tests arithmetic and enforcement, without establishing audience interest or willingness to pay.

In the local PostgreSQL 17 check, ledger plus indexes grew about 1.6 MB, excluding user, storage, rate and review tables. Response JSON averaged 9,089 bytes with a 9,510-byte peak before the application added tickets. These values will grow with inventory and histories. Database size and application traffic require separate monitoring.

## Monthly hosting and inference

Estimate **US$0 incremental** only when the prototype is eligible for both free tiers and the account has capacity. At the planning volume, US$0 against RM 900 simulated support implies zero incremental hosting deduction. A real pilot could have material processing, tax, legal, reporting, human moderation, domain and operating costs. These are excluded, as are developer hardware and internet. There is no observed margin or real payout.

| Load | MB per visitor | Cold analyses / full plays | Private reads / requests | Web GB | Origin GB | Supabase GB | Active CPU h / GB-h | Incremental estimate |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| No sponsor or low | 2 | 10 / 20 | 1,000 / 10,000 | 4.90 | 3.72 | 0.54 | 0.56 / 8.89 | US$0 if eligible |
| Plan or limited | 3 | 50 / 50 | 4,000 / 20,000 | 10.74 | 6.24 | 1.80 | 1.11 / 17.78 | US$0 if eligible |
| High traffic | 5 | 100 / 300 | 30,000 / 40,000 | 45.96 | 25.68 | 11.52 | 2.22 / 35.56 | Outside free assumptions |

Use decimal GB. Budget 15 MB per cold analysis (14,848,852-byte WASM and a 228-byte graph), 74 MB per film play for the 73,211,233-byte master, 300 KB per private photo read and 15 KB per server response. Add 20% transport headroom. In the planning case, backend egress is `1.2 × (1.2 + 0.30) = 1.80 GB`. Web delivery including these same images and responses is `1.2 × (3 + 0.75 + 3.70 + 1.2 + 0.30) = 10.74 GB`. If every user streams the complete film once, delivery rises to 95.10 GB before any replays or other projects. The player requests video only on demand.

Model [origin traffic](https://vercel.com/docs/manage-cdn-usage) separately. Static files bypass our application proxy. For dynamic traffic, allow the unpadded backend volume, 0.5 GB for HTML and other responses and 200 uploads at the 3 MB input limit. Double the sum as a two-way allowance and add headroom. The estimate is `1.2 × 2 × (1.50 + 0.50 + 0.60) = 6.24 GB`. These overlapping provider meters must not be added together. CDN behavior, cache misses, retries and request patterns can change the bill. Check actual usage before expanding access.

- For each logical request, budget two function invocations, 100 ms active CPU per invocation and 2 GB for 0.8 s. The planning case uses 40,000 invocations. Compare to [Vercel Hobby](https://vercel.com/docs/plans/hobby) and [Vercel pricing](https://vercel.com/pricing), including 100 GB delivery, 10 GB origin, 4 active CPU hours, 360 GB-hours and one million invocations. This is a planning envelope for personal noncommercial use. Recheck eligibility before an actual sponsorship.
- [Supabase Free](https://supabase.com/pricing) lists 5 GB uncached egress, 500 MB database, 1 GB file storage and 50,000 monthly active users. A project may pause after a week of inactivity. Assuming 200 uploads per month at 300 KB, storage can grow 60 MB monthly before cleanup. At that rate an empty 1 GB allowance runs out during month 17. Sandbox expiry does not delete Storage objects. Monitor leftover inventory, backups, platform-wide use, bots and rejected requests.
- ONNX and the fallback compute locally. No GPU, live AI provider, SMTP request, OAuth flow or processor is needed for the demo. The effective hosted inference charge is US$0 in every scenario. The model diagnostic is optional. The vote learner is simple browser arithmetic.

### What happens if traffic exceeds free quotas?

The stress case exceeds the Supabase allowance even before other projects. Its origin estimate exceeds Hobby. Free service may throttle or pause, so RM 1,160 is conditional on capacity. Set usage alerts, compress and cache only public assets, direct video traffic to the uploaded cut, page histories and pause new intake before limits. Never publicly cache private photos or personalized responses. Reduce scope or obtain an approved new budget. No paid service is enabled.

For comparison only, [Vercel Pro](https://vercel.com/pricing) starts at US$20 per month for one seat and [Supabase Pro](https://supabase.com/pricing) at US$25 before extras. An illustrative conversion of RM 4.50 per dollar puts both base plans at RM 202.50. That is 22.5% of the planning scenario, 17.5% of the stress scenario and more than the low and no-sponsor projections. It is neither a currency forecast nor an automatic overage charge. If donors or partners do not cover infrastructure separately, the planning illustration would leave RM 697.50 before other costs. All quota and pricing references were checked on 21 December 2026.
