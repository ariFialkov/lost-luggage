# Lost Luggage

A 3D, physics-driven "pick a bag" betting game set at an airport baggage carousel. Bags ride down a feeder
conveyor, tumble down a steel chute and thud onto the carousel. Tap one to place your bet and pop it open.

Runs on desktop and mobile browsers and installs as a PWA (offline-capable, fullscreen).

> Demo build: play credits only, no real money. Outcomes are drawn client-side.

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/ (includes service worker + manifest)
npm run preview  # serve the production build
```

`dist/` is fully static (relative paths), so it can be hosted from any static host or sub-folder.
PWA install requires HTTPS (or localhost).

## How the bet works

- Every bag type is its own bet with the **same 96% RTP**; only volatility differs.
- The result is drawn in `src/outcome.js` the moment the stake is placed, *before* any animation. The 3D reveal
  is presentation only. For real-money use, that module is the part to move server-side.
- Paytables live in `src/config.js`. Each is a list of `[multiplier, weight]`; the hit rate is solved so the
  expected return is exactly `RTP`.

| Bag | Risk | Win chance | Max win |
| --- | --- | --- | --- |
| Economy Duffel | Low | 87.3% | 5× |
| Weekender | Medium | 44.7% | 10× |
| Explorer Trunk | High | 19.4% | 30× |
| First Class | Very high | 7.8% | 100× |
| Gold Case | Extreme | 3.3% | 500× |
| Mystery Case | Jackpot | 0.8% | 2,500× |

```bash
npm run rtp      # exact + Monte Carlo RTP check for every bag
npm run physics  # 3-minute headless conveyor stress test (no stuck or lost bags)
```

## Code map

| File | What it does |
| --- | --- |
| `src/config.js`, `src/outcome.js` | Game maths: stakes, paytables, RNG draw |
| `src/layout.js` | Shared geometry of the hall (conveyor, chute, carousel) |
| `src/physics.js` | Rapier rigid-body world, conveyor surface velocities, impact detection |
| `src/scene.js` | three.js renderer, lighting, the baggage hall, responsive camera framing |
| `src/bags.js`, `src/prizes.js` | Procedural 3D models for the six bags and their contents |
| `src/reveal.js` | Bet reveal sequence: fly-in, suspense, pop, prize, confetti |
| `src/audio.js` | All sound effects, synthesised with WebAudio (no audio files) |
| `src/ui.js`, `src/style.css`, `index.html` | Menu, HUD, result banner, bag info sheet |
| `src/main.js` | Boot, spawn loop, picking, game flow |
