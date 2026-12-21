# Release verification

These are checks of the [public application](https://pawpick.qzz.io) and its source on 21 December 2026. The browser tests used signed-out contexts and isolated demo data. The account checks used a synthetic user. The measurements describe the tested environments. They cannot establish conversion, commercial viability, perfect fraud detection or universal accessibility.

## Live product and media

| Check | Observed result |
| --- | --- |
| Production promotion | The Vercel alias resolved to the checked production deployment. HTTP redirected to HTTPS. The homepage, role chooser, film, captions and [Milo campaign](https://pawpick.qzz.io/campaigns/milo) returned successfully. |
| Four roles | All 16 Playwright journeys passed on production across a 1440 × 960 Chrome viewport and an emulated 390 × 844 mobile viewport. Coverage included the sponsor CSV, a last funded pick, separate direct and monthly gifts, cancellation, cover publication, review, report reconciliation and revocable impact links. |
| New inputs | Two Pippa uploads went through private Storage, moderation, a new capped campaign, supporter choice and a gift. Another browser received 404 for the private photo. A retry after an interrupted request resulted in one RM 0.25 credit. One RM 25 gift took Pippa to RM 25.25. |
| Layout and accessibility | 405 viewport checks passed across nine routes, three languages and fifteen widths from 320 to 1920 px. [Automated accessibility checks](../tests/ui.ts) used axe WCAG A/AA and best-practice rules on selected screens, plus keyboard, focus, dialog, loading and shortcut checks. Physical-device and assistive-technology testing remain separate. |
| Media delivery | The downloaded film and six external tracks matched the approved delivery byte for byte. The MP4 served byte ranges with HTTP 206. Video and audio start at zero, decode to the end and match the [master reference](demo-script.md). Audio measured −15.04 LUFS integrated and −2.15 dBTP. |
| Captions and QR | 43 cues per language in embedded text, WebVTT and SRT aligned. The in-film QR at 85 seconds decoded at full size and after reduction to 640 pixels. Its exact HTTPS destination opened Milo’s page in fresh desktop and mobile contexts over TLS 1.3. |
| Cross-engine playback | WebKit 27.2, Firefox 162.0.1 and Chrome 159 at 390 px passed on the public player. No MP4 body was preloaded. Tests selected Portuguese before playback, sought by chapter, verified active Portuguese, Malay and English cues, turned captions off and sought by transcript. These are Playwright engines on Linux. |
| Recovery | The video page and a localized fallback remained usable without the database service key. A failed player offers the MP4, caption downloads and transcript. |

The first mobile WebKit run exposed a caption-selection problem while the browser registered embedded tracks. The release now preserves the choice during metadata loading. The cross-engine check and the two viewport regressions passed with that fix. No transcoding was needed.

The final full-duration Chrome play at normal speed reached all 13 chapters and 43 English cues, with decoded audio in every cue. The browser reported no stalls and seven dropped frames out of 10,320. Earlier runs dropped zero, four and 31 frames under different loads. The in-browser audio check detects signal activity. It cannot evaluate pronunciation or prove semantic alignment. The [media test](../tests/media.mjs) separately checks the exact approved bytes and timings.

The hosting service originally supplied short file names that overrode the names on the download buttons. The release sets a shared `PawPick-1080p60` stem in each inline response. All seven downloads in the emulated mobile Chrome browser matched the approved names and bytes. Embedded playback and byte ranges still worked. A separate WebKit check caught low contrast as the role dialog faded in. It now opens at full opacity and keeps its small vertical movement unless reduced motion is requested.

## Implementation and backend

- TypeScript, ESLint, formatting, the Next.js production build and 23 unit tests passed. The dependency audit reported no known advisories at test time. Browser checks covered both the ONNX Runtime WASM path and a forced JavaScript fallback.
- The [PostgreSQL suite](../tests/ledger.py) ran eleven migrations in an isolated PostgreSQL 17 container with stub Auth and Storage schemas. Sixteen contenders for a 30-sen balance produced three credits. Ten concurrent retries produced one debit. Ownership, stale edits, revised pairs, revocation, moderator access, plans, role verification and budget changes were exercised.
- The [planning transaction](../tests/planning.sql) constructed 1,000 synthetic identities, 5,000 eligible picks and 20 gifts. Five allocations exhausted exactly. RM 500 in sponsor funds plus RM 400 in gifts reconciled to RM 900. The transaction was rolled back.
- Read-only hosted checks found eleven migrations, RLS enabled on all twelve tables, zero direct anonymous grants, zero authenticated mutations, seven service-executable public PawPick RPCs, zero client-executable PawPick RPCs and a private image bucket. The media check rejected an invented object. The service key remains privileged. See [trust boundaries](security.md).
- The release smoke test checked private values against tracked files, compiled assets, HTML and entry scripts. It checked different nonces and signed guest cookies across sessions, the no-store policy, framing restrictions, anonymous access and private Storage. These checks have a narrower scope than a penetration test.
- The separate Auth test rejected an unconfirmed address, verified an OTP, exercised signed-in RLS, login, logout, recovery and password change and removed its synthetic account. It requested no outbound email. Inbox delivery and external OAuth were outside the test.

## Model and notebook

[Version 3 on Kaggle](https://www.kaggle.com/code/creatixpy/pawpick-when-to-switch-a-rescue-cover) completed on CPU with the official competition input and internet disabled. The public page displayed the competition, version, license and results to a fresh browser. A separate unauthenticated download matched all 32 source cells. The [executed repository copy](../notebooks/pawpick.ipynb) contains fifteen sequentially executed code cells.

The four JSON exports agreed with the project at absolute and relative tolerance 1e−7. The ONNX graph and monthly plans were byte-identical. Chart pixels vary with the rendering environment. Local ONNX Runtime and browser tests covered all 4,096 combinations of the twelve binary flags. The largest absolute difference from the published JSON formula in Chrome was 0.000003762 for WASM and zero for the JavaScript fallback. [Methodology and reproduction](modeling.md) explain the historical tie and the synthetic comparison separately.

## Browser lab measurements

Three cold runs per profile on the production homepage with Lighthouse 13.9.1 and Chrome 159 gave the following medians. The [sanitized measurements](browser-results.json) include all six runs and an independent browser navigation probe. Scores are lab observations from a single environment, with no field-user percentiles.

| Preset | Performance | Accessibility | Best practices | LCP | CLS | Total blocking time |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile | 99 | 100 | 100 | 1,353 ms | 0 | 116 ms |
| Desktop | 100 | 100 | 100 | 306 ms | 0 | 2 ms |

The separate navigation probe saw two pet images, about 171 KB encoded JavaScript, no model downloads and no CSP violations on entry. The 73 MB film and the 15 MB WASM runtime are loaded only on demand.

## Reproduce the checks

Start with the [installation and environment instructions](operations.md). The standalone checks below use the restored MP4, Node 24, Python 3.12, FFmpeg, ffprobe and a Chrome executable with H.264/AAC support. Supply the executable path for your system. The isolated ledger check needs Docker access and the PostgreSQL image specified in the script.

```bash
pnpm film
pnpm check
pnpm lint
pnpm test
pnpm build
python3 tests/submission.py
node tests/media.mjs
export PAWPICK_CHROMIUM=/usr/bin/google-chrome
node tests/browser-model.mjs
node tests/tour-smoke.mjs
python3 tests/ledger.py --planning-case
```

With an isolated backend configured, run `pnpm e2e` after a build. The suite starts the optimized local server unless `PAWPICK_TEST_URL` is supplied. For the following standalone checks, start `pnpm start -H 127.0.0.1 -p 3036` in another terminal. Browser installation is optional if you only need Chrome. WebKit on Linux needs GStreamer with H.264, AAC and subtitle support, including the subtitle encoder plugin.

```bash
export PAWPICK_TEST_URL=http://127.0.0.1:3036
export PAWPICK_CHROMIUM=/usr/bin/google-chrome
node scripts/responsive.mjs
node scripts/measure.mjs
node tests/playback.mjs
pnpm exec playwright install webkit firefox
node tests/players.mjs
```

Use `node tests/players.mjs chromium` for a Chrome-only check. The [showcase script](../scripts/showcase.mjs) creates two demos and saves UI captures. Set `PAWPICK_SCREENSHOTS` to a new directory and `PAWPICK_EVIDENCE_DIR` to a new directory for the Pippa test. Use non-sensitive test photos. Avoid repeated runs on shared IPs because rate limits also apply to testers.

The [release smoke test](../tests/release-smoke.mjs) and [Auth test](../tests/auth-smoke.mjs) are operator checks for a dedicated, trusted environment. Review the selected project and the [target checks](../scripts/check-target.mjs) first. Never run tests that create accounts, upload media or change a budget against an unrelated host. Keep raw traces, temporary links and environment files private.
