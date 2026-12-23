# Portfolio

The portfolio of Naushad Siddiqui. Six projects, each with its core algorithm running in the page.

| Section | Ported from | What you can do |
|:--|:--|:--|
| FitPoseAI | `feature_engineering.py`, `config.py` | Drag a joint and watch the form rules pass or fail |
| MOSIP Decode | `verification/engine.py` | Smudge an ID card and see each field scored |
| DNA Sequence Aligner | `needleman_wunsch.py` | Align two strands, or two names |
| Entanglement to VQE | `noise_comparison.py`, `chsh_experiment.py` | Add gate noise until entanglement can no longer be shown |
| PlantSense | `App.jsx` | Change soil and rain, and get a decision with its reason |
| Inventory Manager | `lib/utils.ts` | Sell and restock a shelf, and see what to reorder. Made with a teammate |

Each project also has ready-made examples, a sentence saying what would change its answer, and a figure
that explains one idea: how a camera angle distorts a joint, where a score comes from, why a matrix cell
has its value, why entangled pairs can't have agreed beforehand, and what a whole decision rule looks like.

The same six projects are also a 3D marble run: <https://nds50.github.io/marble-run/>
([code](https://github.com/NDS50/marble-run)).

The look comes from colour-vision test plates: a figure hidden in dots, which you can only read once the
noise is low enough. Figures are also darker than the ground, so they read without colour vision.

## Run it

```bash
npm install
npm run dev
```

`npm test` compares every port with answers recorded from the original project code (`tests/fixtures.json`),
and checks that every "what would change this?" sentence is true.
`npm run build` writes a static site to `dist/`, with the page text already in the HTML.

## Where things are

- `src/lib/` holds the algorithms and the dot engine (`dotfield.ts`). Figures are drawn without an animation
  library. [Lenis](https://github.com/darkroomengineering/lenis) smooths the mouse wheel.
- `src/figures/` holds the figures that explain each project.
- `src/sections/` holds one file per part of the page, text included.
- `src/style.css` holds the colours and type at the top.

## Publish it

Live at <https://nds50.github.io/>. Every push to `main` is tested, built and published by
`.github/workflows/site.yml`. The first version is tagged `v1` and stays online at
<https://nds50.github.io/v1/>. The build uses relative paths, so `dist/` also works on any other static host.

## Credits

Type is [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) by the Braille Institute, under
the SIL Open Font License (`src/fonts/LICENSE`).
