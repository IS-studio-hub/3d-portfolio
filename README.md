# Arbitrium, by hovercraft

The marketing site for Arbitrium, a life simulation set in Tel Aviv from 1956 to 1976. The game is laid out as a group of islands you explore by hovercraft. Built with Three.js, Rapier physics and Vite.

Live site: https://is-studio-hub.github.io/3d-portfolio/

## Run it

```bash
npm install
npm run dev
```

## Change the content

The main text, links and pictures are set in `src/content.js`. Image files go in `public/projects`. The facts and pictures come from the Arbitrium Game Design Document, build of 24 December 2026.

Other wording sits next to what it describes: island names and signs in `src/world.js` and `src/terrain.js`, things to collect and their notes in `src/rewards.js`, activities in `src/activities.js`, tune names in `src/audio.js`.

## Publish changes

```bash
npm run deploy
```

This builds the site and pushes it to the `gh-pages` branch.

## Controls

| | Keyboard | Controller |
|---|---|---|
| Drive | W A S D or arrow keys | Left stick |
| Boost, brake | Shift, B | Right and left triggers |
| Hop | Space | A / Cross |
| Pick up, open, use | E or Enter | X / Square |
| Horn, reset, map | H, R, M | Shown in the menu |
| Menu | Esc | Start / Options |

On a phone, use the on-screen stick and tap the prompts. Every key can be changed in Menu, Controls.

## How it fits together

- `src/rewards.js`: the five challenges, where all 65 objects are hidden, and the saved game. A finished challenge is recorded once; the building and the boat upgrade both follow from that record.
- `src/collectibles.js`, `src/landmarks.js`, `src/boat.js`: the objects, the five buildings and the boat upgrades.
- `src/islands.js`, `src/activities.js`: what is on each island and what you can do there.
- `src/settings.js`, `src/input.js`, `src/menu.js`: settings, controls and the menu.

Progress and settings are saved in the browser, so they stay on one device.

## Checks

`scripts/checks` holds scripts to run in the browser console on the dev site. They test that every object can be reached, play a whole challenge, try the controls, do each activity and measure speed. They write to the saved game, so use them in a private window.
