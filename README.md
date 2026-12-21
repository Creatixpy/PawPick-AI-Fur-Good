# PawPick — Every Choice Helps

[![PawPick. Two photos of Milo and a question about which cover to use.](docs/cover.jpg)](https://pawpick.qzz.io)

[Open the four-role demo](https://pawpick.qzz.io/?demo=1) · [Watch the 2:52 film](https://pawpick.qzz.io/walkthrough) · [Run the Kaggle notebook](https://www.kaggle.com/code/creatixpy/pawpick-when-to-switch-a-rescue-cover) · [Read the writeup](docs/writeup.md) · [Português](docs/guia-pt-BR.md)

**Which photo would you choose for Milo?** A shelter wants a campaign cover. A sponsor has pledged ten sen each time someone makes a qualifying choice. Pick a picture and see what the shelter learns, who gets the credit and how much remains in the sponsor’s budget.

PawPick is a digital fundraising prototype for [PetFinder.my – AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good). **All contributions are simulated.** The sample stories, organizations and amounts are fictional. The [rescue portraits](docs/imagery.md) are generated illustrations. The live demo needs no account, email, payment details or AI credentials.

## Follow ten sen through the product

You can vote immediately on the [homepage](https://pawpick.qzz.io). For a reproducible example choose **Explore demo → Supporter** first. This creates a private 24-hour space for the four roles. Keep the same browser and use **Switch role** to follow the same event. No sign-in or API key is required.

| Role | What to try | What to check |
| --- | --- | --- |
| Supporter | Pick Milo in the grass. Open **See the credit → Shelter view**. | GoodBowl spends RM 0.10 of RM 500. Happy Tails Haven gets RM 0.10. The remainder is RM 499.90. |
| Shelter | Try nine extra votes. Move A from three to two. Choose **Use cover B → Create poster**. | At 3–7, wait. At 2–8, try B. Only your original pick is recorded. The manual change updates the campaign and downloadable JPG. |
| Sponsor | Inspect GoodBowl's spending. Download the CSV, pause the campaign or edit the future rate. | One pick used ten sen of RM 500. Changing the rate leaves this debit intact. |
| Administrator | Review pending profiles, verify a sample organization and inspect flagged activity under **Safety**. | Moderation and the audit trail stay inside your demo. Open **Transparency** to reconcile each beneficiary's credits. |

To try **new inputs**, add a fictional animal and two photos under Shelter. Use [Pippa’s two generated photos](tests/fixtures) or two non-sensitive images you own. Approve as Administrator. As Sponsor, allocate RM 0.25 at RM 0.25 per pick. Choose **Try as supporter** and pick a photo. The balance should reach zero. Compare the new row in the sponsor CSV with the funding report. A new demo animal has no public campaign URL. Public links for the eight built-in animals always show the shared version to outside visitors.

Try a one-time or monthly simulated gift. **My impact** tracks contributions, levels, achievements and daily goals. Cancel a plan or share a revocable summary that omits gifts and identity. Direct gifts leave sponsor budgets untouched. [Funding mechanics and costs](docs/impact-and-costs.md) explain the assumptions behind a projected RM 900 per 1,000 monthly users.

English, Brazilian Portuguese and Bahasa Melayu are available. Use Tab and Enter, or A and B to pick and N to advance. Disable single-key shortcuts in **How it works**. The [walkthrough](docs/demo-script.md) includes English narration, chapter controls, three caption tracks and transcripts. It can play even when the database is unavailable.

## Why the votes matter

The [executed notebook](notebooks/pawpick.ipynb) evaluates twelve human-annotated composition tags on 9,912 rows of authorized Kaggle starter metadata. A ridge model and the constant mean both score **20.81 held-out RMSE**. Pawpularity measures historical engagement. It cannot establish donation conversion or tell us which photo of the same animal will win.

**Analyze composition on device** is an optional diagnostic. Decisions start from a neutral Beta(1,1) prior. A [least-voted queue](src/lib/model.ts) gives eligible pairs equal turns under fixed availability. At a planned review with at least eight picks, try the leader only when its posterior mean clears 50% by more than 1.96 posterior standard deviations. Keep the incumbent if it leads. Otherwise wait. A shelter always controls publication.

Across 1,024 synthetic pools, each with 240 votes for 24 pairs, switching from the previous uncertainty queue to equal turns increased recommendation coverage from **30.16% to 40.50%**. Wrong calls among recommendations rose from **2.52% to 2.78%**. Other budgets favored the previous queue. The [decision study](docs/modeling.md) describes uncertainty, exposure, the negative proxy result and failure cases.

## Run locally

Use Node 24 and pnpm 11.25.0. For a first look, the tests, build and video page can run without account credentials. To run all four roles, provision a dedicated Supabase project, apply the ordered migrations and fill the four required variables as described in [Setup and deployment](docs/operations.md). The browser demo at the link above already has this backend.

```bash
git clone https://github.com/Creatixpy/PawPick-AI-Fur-Good.git
cd PawPick-AI-Fur-Good
pnpm install --frozen-lockfile
pnpm film
pnpm test
pnpm check
pnpm lint
pnpm build
pnpm start -H 127.0.0.1 -p 3036
```

Open `http://127.0.0.1:3036/walkthrough` for the film or `http://127.0.0.1:3036/?demo=1` with the backend configured. The large MP4 stays out of the code snapshot. `pnpm film` retrieves the approved file from the live site and checks its size and SHA-256. For a local copy, use `pnpm film /path/to/PawPick-1080p60.mp4`. The script refuses to overwrite an existing file. For development use `pnpm dev`.

The [architecture](docs/architecture.md) follows a vote through Next.js, the PostgreSQL transaction and the client-side recommendation. The [verification guide](docs/verification.md) documents browser, accessibility, database and model checks, with separate instructions for tests that need an isolated backend. The [modeling guide](docs/modeling.md) explains how to reproduce the historical baseline, synthetic comparisons and ONNX export using the official competition input.

## Project files

| Area | Start here |
| --- | --- |
| Web and authorization | [App Router](src/app) · [Components](src/components) · [Server](src/lib/server.ts) · [Security review](docs/security.md) |
| Funding integrity | [Ordered schema](supabase/README.md) · [Concurrency tests](tests/ledger.py) · [Planning case](tests/planning.sql) |
| Data science | [Notebook](notebooks/pawpick.ipynb) · [Reproduction](notebooks/verify.py) · [Results](public/models/report.json) · [Protocol](notebooks/protocol.md) · [Decisions](docs/decision-study.json) |
| Evaluation | [Screenshot gallery](docs/gallery.md) · [Sample poster](docs/screenshots/milo-poster.jpg) · [MP4](https://pawpick.qzz.io/tour/PawPick.mp4) · [Film and captions](docs/demo-script.md) |

## Attribution and scope

Creatixpy releases the original project code and scientific notebook under [Apache 2.0](LICENSE) and the original written documentation under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [NOTICE](NOTICE), [data and asset provenance](docs/provenance.md) and [third-party notices](public/notices.txt). The film, timed text, brands, portraits, screenshots, competition records and third-party assets remain outside those grants. This source snapshot contains no competition rows or live PetFinder.my content.
