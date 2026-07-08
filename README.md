# AntiPlagueInc

Plague Inc., mirrored. Instead of engineering a pathogen to end humanity, you
run the global response: research a cure, contain outbreaks, and keep
civilization alive while an adaptive pathogen mutates against whatever you
throw at it.

## Run it

No build step. Open `index.html` in a browser, or serve the folder over
any static HTTP server (recommended, some browsers restrict local scripts
opened via `file://`):

```
npx serve .
```

## How it plays

- **World map** — 26 abstracted regions connected by travel routes. Click a
  node to inspect and manage it.
- **Response actions** (per region, cost Budget): Quarantine (slows
  cross-border spread), Sanitation (slows local spread), Medical Deployment
  (cuts lethality once treatment tech is researched), Lab Funding (boosts
  global Research Points), and — once unlocked — Vaccination campaigns.
- **Cure Research** (global, cost Research Points): a tech tree from Genome
  Sequencing up through Antiviral Therapy, Vaccine Research, and finally
  Global Cure.
- **The pathogen** adapts: it watches your tech investments and reactively
  spends mutation points on Transmission, Lethality, Drug Resistance, or
  Visibility — e.g. heavy treatment research pushes it toward resistance;
  heavy quarantine/sanitation pushes it toward transmission.
- **Win** by researching and fully rolling out the Global Cure.
- **Lose** if humanity is wiped out.

## Project structure

```
index.html
css/style.css
js/
  data/regions.js    world map nodes + travel routes
  data/techtree.js   cure research tree
  disease.js         pathogen traits + adaptive mutation AI
  world.js           per-region SIR-style spread/death/recovery simulation
  player.js          research points, budget, region upgrades
  ui.js              DOM/SVG rendering
  main.js            game loop, win/lose conditions
```

Built as a test of agentic (Claude Code) end-to-end project development.
