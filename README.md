# Portfolio

The portfolio of Naushad Siddiqui. Six projects, each with its core algorithm running in the page.

Each project is a figure that stays put while you scroll. Scrolling plays it one step at a time, forwards or
backwards. You can take hold of it at any point, and at the end it is yours, with something to solve.

| Section | Ported from | Scrolling plays | You can |
|:--|:--|:--|:--|
| FitPoseAI | `feature_engineering.py`, `config.py`, `form_labeller.py` | A push-up being found, measured and judged | Drag a joint until every rule passes |
| MOSIP Decode | `verification/engine.py` | An ID card being turned, read, compared and scored | Rub a smudge off and see that letter read correctly |
| DNA Sequence Aligner | `needleman_wunsch.py` | The score matrix filling, then being walked back | Ask any dot where its score came from, or align your name |
| Entanglement to VQE | `noise_comparison.py`, `chsh_experiment.py` | Entangled pairs being tied, measured and snapped by noise | Pluck the strings, or drag the score past the classical limit |
| PlantSense | `App.jsx` | One week of weather for one plant | Move the soil and the rain, and get a decision with its reason |
| Inventory Manager | `lib/utils.ts` | A day of sales at a counter | Sell and restock, and see what to reorder. Made with a teammate |

At the end of each story the page shows the lines from the project's repository that made the decision, with
the values of that moment beside them.

The look comes from colour-vision test plates: a figure hidden in dots, which you can only read once the
noise is low enough. Figures are also darker than the ground, so they read without colour vision.

## Run it

```bash
npm install
npm run dev
```

`npm test` compares every port with answers recorded from the original project code (`tests/fixtures.json`),
checks that every "what would change this?" sentence is true, and checks that each story ends where it says it does.
`npm run build` writes a static site to `dist/`, with the page text already in the HTML.

## Where things are

- `src/lib/` holds the algorithms and the dot engine (`dotfield.ts`). Figures are drawn without an animation
  library. [Lenis](https://github.com/darkroomengineering/lenis) smooths the mouse wheel.
- `src/components/Story.tsx` turns scroll position into one number per project, `t`, and every figure is drawn
  from it. With reduced motion, `t` moves in whole steps.
- `src/figures/` holds the figures that explain each project.
- `src/sections/` holds one file per part of the page, text included.
- `src/style.css` holds the colours and type at the top.

## Publish it

Live at <https://nds50.github.io/>. Every push to `main` is tested, built and published by
`.github/workflows/site.yml`. The version before this one is tagged `fallback` and stays online at
<https://nds50.github.io/previous/>. The build uses relative paths, so `dist/` also works on any other static host.

## Credits

Type is [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) by the Braille Institute, under
the SIL Open Font License (`src/fonts/LICENSE`).
