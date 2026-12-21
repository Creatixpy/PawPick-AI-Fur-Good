# Data, creative assets and attribution

PawPick is an independent entry by **Creatixpy** for [PetFinder.my – AI Fur Good](https://www.kaggle.com/competitions/petfinder-ai-fur-good). The project and its fictional sponsors do not represent PetFinder.my or Kaggle. Contest and platform names identify the competition and tooling.

## Rights by material

| Material | Terms and source |
| --- | --- |
| Original project software, SQL, tests, scripts and scientific notebook | Creatixpy, 2026. [Apache License 2.0](../LICENSE). The public [Kaggle notebook](https://www.kaggle.com/code/creatixpy/pawpick-when-to-switch-a-rescue-cover) carries the same license. |
| Original written documentation | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit “PawPick by Creatixpy”, link to the [project](https://github.com/Creatixpy/PawPick-AI-Fur-Good) and the license, and indicate changes. |
| Historical starter records | Governed by the [competition rules](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules). Obtain them directly from the competition after accepting the rules. No records or source photographs are redistributed. |
| Film, music, narration, captions, poster, portraits, screenshots, illustrations and marks | Excluded from the software and documentation grants. Public viewing and access do not grant a separate reuse license. Obtain permission for redistribution. Retain third-party rights. |
| Dependencies, fonts, icons and developer tools | Their respective upstream terms apply. See [notices](../public/notices.txt), the [dependency inventory](dependencies.json) and the [lockfile](../pnpm-lock.yaml). |

See [NOTICE](../NOTICE) for the exact scope. No public-domain dedication applies to the original work.

## Where the evidence comes from

- **Historical metadata.** The [official starter](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) contains a copy of the [Pawpularity data](https://www.kaggle.com/competitions/petfinder-pawpularity-score/data). The notebook reads only `petfinder-pawpularity-score/train.csv` from the competition input. Its SHA-256 is `e4abd43ce55f42388d3bcb9cfcb97168c6a3387aa8dd694da1d3bf1bfac65d0c`. Image IDs define deterministic splits. Twelve binary annotations are the features. Pawpularity is a historical engagement proxy. No live listing, image content, donation amount, adoption outcome or user record enters training.
- **Generated results.** The repo contains fitted coefficients, a 228-byte ONNX graph, aggregate diagnostic statistics, plots and simulated examples. The supplied [decision protocol](../notebooks/protocol.md) and [analysis](modeling.md) separate historical inspection, policy selection, confirmation and stress cases. The confirmation run is reproducible. Rerunning it does not create independent observations.
- **Financial assumptions.** Sponsor caps, rates, gifts and usage are scenarios. The [database exercise](../tests/planning.sql) constructs synthetic activity and rolls it back. No payment is processed. The [cost model](impact-and-costs.md) identifies assumptions and provider references.
- **Demonstration.** All seeded animals, supporters, organizations, budgets and histories are fictional. Application captures document actual interactions with those fixtures. Test uploads use the generated Pippa pair. The demo offers no evidence of donor conversion or incremental funds raised.

## Production credits and AI disclosure

The [image record](imagery.md) describes the OpenAI ImageGen portraits and how the diptychs were cropped. The cover and application poster use the same two Milo portraits. No starter photo or live PetFinder.my page appears in the product.

The [film](demo-script.md) follows a single isolated demonstration. Editing shortens network waits and omits third-party interface icons. The English voice was designed from text with [Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) and [Base](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base) on Google Colab. The conditioning sample was synthetic. No human voice recording or named speaker was supplied. The model weights and embeddings are absent from this release.

The tabletop, printed portraits, vote counters and medallion were animated in Blender Cycles on Colab. Picture editing, synthesis of the original score *Little Steps* and effects, mixing, subtitles and assembly ran on Kaggle. The music and effects use no sample recordings. The film uses DM Sans and Fraunces. Codex assisted with programming, analysis, testing, writing, graphics, translation and production. These tools are separate from the in-app statistical model. Reproducing that analysis requires no generative model credentials.

## Third-party components

The client uses React and Next.js, Lucide icons, Fontsource distributions of DM Sans and Fraunces, `uqr` and optional ONNX Runtime Web. Keep the shipped notices with redistributed builds. See Microsoft’s [runtime license](https://github.com/microsoft/onnxruntime/blob/v1.31.1/LICENSE) and [third-party notices](https://github.com/microsoft/onnxruntime/blob/v1.31.1/ThirdPartyNotices.txt). The application loads the matching WASM from its own origin.

Sharp and its platform-dependent libvips packages operate on the server. The development inventory includes tools such as axe-core and Lightning CSS. The inventory reports upstream declarations for one Linux ARM64 installation. It is separate from the software grant for PawPick. No installed packages, server binaries, Python wheels or font archives are committed. Check the actual target packages, including libvips and any bundled codecs, before redistributing a deployment image.

The rules limit competition data use. Separately reassess data rights and hosting terms before commercial use. An operator can run the vote learner without sending images to the diagnostic, and should obtain suitable rights for any additional portraits, branding or stories.
