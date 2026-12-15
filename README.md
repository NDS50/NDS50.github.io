# Portfolio

The portfolio of Naushad Siddiqui. Five projects, each with its core algorithm running in the page.

| Section | Ported from | What you can do |
|:--|:--|:--|
| FitPoseAI | `feature_engineering.py`, `config.py` | Drag a joint and watch the form rules pass or fail |
| MOSIP Decode | `verification/engine.py` | Smudge an ID card and see each field scored |
| DNA Sequence Aligner | `needleman_wunsch.py` | Align two strands, or two names |
| Entanglement to VQE | `noise_comparison.py`, `chsh_experiment.py` | Add gate noise until entanglement can no longer be shown |
| PlantSense | `App.jsx` | Change soil and rain, and get a decision with its reason |

The look comes from colour-vision test plates: a figure hidden in dots, which you can only read once the
noise is low enough. Figures are also darker than the ground, so they read without colour vision.

## Run it

```bash
npm install
npm run dev
```

`npm test` compares every port with answers recorded from the original project code (`tests/fixtures.json`).
`npm run build` writes a static site to `dist/`, with the page text already in the HTML.

## Where things are

- `src/lib/` holds the algorithms and the dot engine (`dotfield.ts`). No animation library is used.
- `src/sections/` holds one file per part of the page, text included.
- `src/style.css` holds the colours and type at the top.

## Publish it

The build uses relative paths, so `dist/` works on any static host. For GitHub Pages, make the repository
public (or use a paid plan), then set Settings > Pages > Source to GitHub Actions. The workflow in
`.github/workflows/site.yml` tests and builds every push, and publishes once the repository is public.

## Credits

Type is [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/) by the Braille Institute, under
the SIL Open Font License (`src/fonts/LICENSE`).
