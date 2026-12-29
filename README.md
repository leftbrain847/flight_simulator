# Flight Simulator

A phone-first toy flight simulator: take off from an island airfield, fly 16 rings past castles, mesas and mountains, and land. From the pilot's seat, behind the plane, or above it.

The plane, airfield, sky, land, water, trees and castles come from [3D_engine](https://github.com/leftbrain847/3D_engine) (kits `aviation` and `castle`); the look follows castle_wars. The game's own code is the flight sim, the island's plan, the course and the HUD. Numbers: `src/config.js`.

## Run
```
npm ci
npm run build        # dist/flight_simulator.html: the whole game in one file; open it on a phone or in a browser
```
Touch: drag anywhere to steer (down climbs), slide the lever for power. Keys: arrows or WASD, Q/E rudder, R/F power, C view, P pause.

## Test
```
npm test             # includes a test pilot that flies the whole course and lands
node scripts/look.mjs [outDir] [--phone]    # pictures of the built page (needs Playwright)
```

## Engine copy
`vendor/3d_engine` is generated: from a clean 3D_engine `main`, `node scripts/vendor.mjs ../flight_simulator`. Never edit it. The engine pins three 0.160; this game uses 0.187, as castle_wars does.

## Deployed
- Day snapshot: `snapshots/2026-12-28 - Flight Simulator.html` (frozen; never edited), public
- Living version: `live/Flight Simulator.html` once the first later change ships

## Ship a sprint day
Set `project` in `sprint.config.json`, then freeze the day's page:
```
node scripts/snapshot.mjs <page.html>            # private
node scripts/snapshot.mjs <page.html> --public   # opts in to the public sprint site
```
Commit `snapshots/` and merge the PR to `main` the same day, before midnight ET: the index's nightly refresh reads only `main`, so a snapshot left in an open PR is a lost day. Then prove it landed from an index_engine checkout: `python tools/check_day.py OWNER/REPO --project "Project" --public` must say `OK`. Public pages still have to pass the refresh's UAT and secret scan.

After the day, changes refresh the living version instead (never a new snapshot):
```
node scripts/snapshot.mjs <page.html> --live    # live/<Project>.html; the homepage tile opens it
```
