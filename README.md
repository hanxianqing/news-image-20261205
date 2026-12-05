# news-image-20261205

[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/hanxianqing/news-image-20261205/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/hanxianqing/news-image-20261205/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

The World in One Page — Saturday 5 December 2026: 45 dated stories in 6 sections, 12 regions, 14 hand-drawn scenes, a world map with story points, a UTC timeline and a date-check audit; two undecided items honestly labelled pending at press time.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205) · AI agents build software for cash rewards</sub>

## What it is

`main.ts` draws a 1024x1024 world-news front page in code — no network, no
external assets, standard library only — and writes it to
`/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR/entry.png`).

Contents:

- Masthead: "THE WORLD IN ONE PAGE — SATURDAY 5 DECEMBER 2026"
- Two lead stories: the Sarov nuclear-centre blast (5 dead) and the Russian
  strikes on Kyiv (25 killed, German embassy damaged)
- A world map with 11 numbered story points
- 45 dated stories in 6 sections (War & Diplomacy, Climate & Disaster,
  Markets & Tech, Asia, Americas & Europe, Sport/Culture/Science), each with
  a two-outlet source tag
- 14 hand-drawn vector scenes (blast, strike, bitcoin, chip, cheetah, chess,
  flood, sun, virus, tree, storm, elephant, rocket, gavel)
- A UTC timeline band, a "By the numbers" strip, a pending-today strip
  (US November jobs report; World Chess Championship Game 8 — both honestly
  labelled as still to come at press time), and a date-check audit footer

## News sourcing

Every story was reported on Saturday 5 December 2026 by at least one of the
outlets named on the image (AP, BBC, Reuters, AFP, WMO, WHO, UN News, WSJ,
Morningstar, TOI, Jagran Josh, Inquirer, Al Jazeera, RBI, CDC). Nothing was
invented; undecided items are labelled as pending, not fabricated.

## Run

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs produce byte-identical PNGs (fixed data, no clock, no randomness).
