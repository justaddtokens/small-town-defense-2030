# Small Town Defense 2030 | Foundry Heights

[Play in your browser](https://small-town-defense-2030.x-games.workers.dev/) · [Remix guide](ASSETS.md) · [MIT code license](LICENSE)

Defend a miniature industrial town over five waves. Learn how it works with the [prompt collection](prompts/README.md), [standalone build prompt](prompts/Build-From-Zero.md) and [first building remix](prompts/Remix-Alder-49.md).

## Build from a checkout

Use Node.js 24, npm and Python 3.12. Run these commands from the repository root.

~~~sh
npm ci
npm run build
npm start
~~~

Open the local address printed by the server. For a quick look at the damage system, choose **Impact demo**. The 55-site town is built from the three baked data files in assets. Blender is optional for exploring the older prototypes.

## Share a change

1. Fork the repository and create a branch for one change. The [Alder Apartments exercise](prompts/Remix-Alder-49.md) is a good first project.
2. Build and play your version. For a visual change, capture a before and after view. For a gameplay change, describe how to reproduce it. See [Rebuild and verify](#rebuild-and-verify) for the test scripts.
3. Open a pull request against **main**. Include the change, your test results, and the source and license of any new asset. Keep generated HTML, local databases, environment files and credentials out of commits.

### Reuse and licensing

The game code, voxel generator and baked town data use the [MIT license](LICENSE). The [teaching prompts](prompts/README.md) use [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The sound effects are CC0. The original soundtrack, artwork and branding have separate [asset terms](ASSETS.md).

For a separate release, use your own branding, title art and sky. **python build.py --site --no-music** creates a static site without the song, retaining all 12 sound effects. Keep the license notices in the generated file.

## Cloudflare Workers

Run **npm run check** for a static build and Wrangler dry run. **npm run preview** starts a local Workers preview. The site stores scores on the player's device. The Worker serves only dist/index.html, including the music by default. The local Node scoreboard and its database stay out of the deployment.

### Official releases

After merging changes, pull the latest **main** and run **npm run deploy** or **Publish-2030.cmd**. The release script checks the local branch, origin, GitHub CLI identity, admin permission and exact GitHub commit. It checks for an existing Worker in the selected Cloudflare account, deploys the game and compares the served page with the local build. It never pushes commits or changes repository visibility. Use **node tools/publish.mjs --check** to test the build offline.

### Hosting your own version

Choose your own Worker name in **wrangler.jsonc**, make the [asset changes](ASSETS.md), and build your version. Run **npx wrangler deploy --dry-run** and inspect dist/index.html before using **npx wrangler deploy** with your own Cloudflare account. The official release script is for the upstream project only.

## Windows quick start

After building, double-click **Play-2030.cmd**, keep the small window open and choose **Start defense** in your browser. If your browser stays closed, paste the address printed in the window into Edge or Chrome. This launcher uses Node.js 24 or newer, checks that the complete game is being served, and listens only on this computer. It normally uses port 2030 and chooses a free port if needed. Browser records are separate for each address and the offline file. Close the launcher window when finished.

Open **Small-Town-Defense-2030.html** in an up-to-date desktop browser with WebGL 2. All game code, geometry, artwork and sounds are bundled. No server or network connection is needed. Use the original file offline so the browser can retain a personal best when local storage is available.

## The night watch

By 2030, even a small town needs rocket launchers. When the alarm sounds in Foundry Heights, the person on night watch has five minutes to keep the lights on.

| Mode | Rules |
| --- | --- |
| Casual | The original launch schedule and voxel-based integrity. Services tolerate extra hits and fire spreads less often. |
| Normal | Standard five-wave campaign. Direct damage adds a repairable integrity penalty. |
| Hard | Shorter flight times and larger penalties. Fire crews and refit repairs share three repairs for the match. |
| Daily | Normal damage with a schedule generated from the UTC date. The date locks at the start of a run. Scores reset by UTC date. |
| Survival | Finish any five-wave campaign to unlock. After wave five, each extra round lasts 70 seconds. The pace increases with a bounded number of additional threats. Upgrades have caps. |

Daily patterns specify the same initial approaches and timing for everyone. Reactive choices, surviving targets and screen proportions can change actual play.

## Play

**Start defense** begins a five-minute defense of the valley. Keep at least 75% city integrity through five waves. The timer includes four six-second refits. Click an incoming threat or fire ahead of it. Hold and drag to sweep a group. Interceptors reload one tube at a time in parallel. The first wave introduces basic rockets, then heavy rockets, two-shot drones, armor and splitting rockets appear. The carrier crosses the valley late in wave five.

| Control | Action |
| --- | --- |
| Click, tap or hold | Fire. Aim near a threat to lead it automatically. |
| E or Overdrive | Spend a full charge to refill all tubes and boost reload speed and blast size for five seconds. |
| F or Fire crews | Spend a full charge to rebuild the most damaged burning structure. Only available while a fire is active. |
| Space | Start, pause or resume. |
| M | Mute or unmute all audio. |
| Inspect damage | While paused, inspect a site, orbit by dragging and zoom with the wheel. |

**Carrier drill** starts a short practice fight with full power. Hit the carrier six times and keep the radar tower from taking a direct hit. Each airburst can hurt the carrier only once. The carrier releases three pairs of rockets if left alone. Shots already released keep flying when the carrier falls. Practice cannot change your personal best.

**Impact demo** takes you down to East depot for three strikes. Watch the apartment blocks behind the depot, the cars parked by the tracks and the people on the sidewalk. The counter shows how many voxels were lost. Select **Run again** to repeat the sequence or **Back** to restore the town.

## Town services

A heavy hit or repeated lighter hits can disable services even if the building is still standing. The field display reports outages. Repairing a site also clears that site's penalty and restores its service.

| Building | Effect of an outage |
| --- | --- |
| Power station | Reloads advance at 68% of normal speed. |
| Radar tower | No gold approach paths, projected impact marks or automatic lead line. Click targeting still assists shots. |
| Factory | The last two tubes are out of service. |
| Fire station | Flames can reach another lot after 1.6 seconds and spread a second time. |

## Wave replays

Every wave with damage ends with one aerial replay of the whole town. It starts with the town as it looked at the beginning of the wave and shows strikes, fires, collapses and repairs in order. The camera stays wide even if only one site took damage. The orange marks represent impacts. The green marks show repairs. Totals count all voxels lost, even if the crews rebuilt the site later.

Select **Restart replay** to watch the wave again from the beginning. Press **Space** to pause the replay or **Escape** to skip it. Use **Replay wave** from the refit or results screen to see it again. Both the match clock and refit countdown wait for the replay to finish. A perfect wave skips it entirely. With reduced motion enabled the replay stays available on demand.

Only the latest wave is kept. A separate copy of the affected buildings replays compact changes to their voxel masks and exposed surfaces. The explosions, incoming streaks and camera angles are visual effects staged around recorded damage. They do not affect scores, repairs or the next wave.

Drag the divider on the after-action aerial photograph to compare your town with the intact model. Inspect damage to explore in 3D. Earn Bronze by reaching wave three with an interception, Silver by finishing, Gold with at least 90% integrity, or Platinum with at least 97.5% and four protected objectives. In Survival, Bronze, Silver, Gold and Platinum begin at waves 3, 5, 7 and 10.

## Scores and hosting

Open the HTML directly for device-only high scores. The game keeps a top ten by mode, including the last 14 daily boards with results, and remembers the Survival unlock when local storage is available. Private browsing or changing the origin can reset records.

For a shared scoreboard, use **Node 24** and run **node server.mjs** from this folder, or run **Play-with-scores.cmd** on Windows. Open http://127.0.0.1:2030/ on the same computer. The server needs no npm dependencies. The browser checks for a compatible scores endpoint on the same origin. A player must choose to post a result using a randomized callsign. Server records include the run ID, category, score, wave, medal and callsign.

To share a board across devices, serve the game and API from one host with a persistent writable volume for SQLite. Environment variables HOST, PORT and DATABASE override the loopback address, port and database path. A static game upload only provides device records. No public endpoint is configured here. The included service is suitable for friendly playtests. The scores come from the client and cannot establish competitive rankings independently. Before a public deployment add HTTPS, request limits at the proxy and server-side replay verification for ranked events.

## Audio

Sound starts when you enter a game. Pause with Space to adjust music and effects independently. The speaker button and M toggle both. The browser remembers your settings when local storage is available.

The supplied track loops every 100 beats and continues through refits. The music dips slightly under launches and explosions. Listen for a distant ignition when rockets clear the ridge and a descending rush just before a city strike.

## What to watch for

- Gold diamonds mark the priority building and flights aimed there. Protect East depot, Power station, the factory, the fire station and the radar tower in order. If a building already collapsed, another site takes its place. Each wave with no direct hit to a surviving priority site awards 1,500 points and up to 50 percentage points of power. Repairs save integrity but cannot undo a hit for this award.
- Stop threats within 3.25 seconds of one another to build a streak. Every four stops add a multiplier level, up to 4×. A city hit breaks the streak. Multiple catches with one airburst earn additional points.
- Each interception grants 12% power, with extra charge for a priority interception or a multi-catch. Store up to one full charge. Charge carries across waves and cannot increase during Overdrive.
- On a refit, select one repair, an extra launch tube, a reload boost after seven tubes, or a wider blast. The highlighted choice applies at the end of the countdown. Pause countdown allows unlimited planning time.

## Construction

The 55 destructible structures have 27,614,560 occupied cells. Their 206,700 merged surface quads are generated directly from voxel occupancy and color. A worker carves away impacted cells, finds unsupported sections and exposes cut faces. A fire follows nearby exposed cells for up to 4.9 seconds on regular hits and 6.6 seconds on heavy hits. Nearby roofs can catch fire. Fires stop at wave end. The crane and silos are destructible props. The other 53 sites contribute equally to the base integrity score. Casual uses that score alone. The other modes also account for localized impact penalties.

A single alpine panorama sits directly behind the city. A depth silhouette tracks the skyline so the launches disappear behind it. The foreground is modeled in 3D. The skyline includes 27 apartment blocks with four to nine floors, 11 office towers with eight to fourteen floors and three taller landmark towers. Roads, landscaping, street traffic, the train and the player launcher are outside the destruction grid.

Each office tower and apartment block checks how much of each supporting storey survives a hit. Lower floors carry more weight. When a floor fails, the upper floors fall as separate sections and crush the floors below. This is a simplified structural model. A partial hit can leave a hole that lasts until the building is repaired.

The streets have 60 cars and 121 pedestrians. Nearby blasts apply impulses to rotating box bodies with different masses and moments of inertia. Gravity, drag, friction and bounces run in small time steps with accelerated playback. Walls and roofs use simplified collision bounds. People and cars do not affect scoring. Traffic resets for each wave. The replay uses a separate copy of the street simulation and the recorded impulses.

## Rebuild and verify

Run from this directory with Python 3, Node and npm.

```sh
npm ci
npm run build
```

The optional TOOL_DIR environment variable can point to an existing dependency installation. To rebake the buildings, run **python -m pip install -r requirements-models.txt**, then **python foundry.py** and then rebuild. The baker validates the count of exposed faces for each packed volume. Changing a model can change the expected triangle counts and thresholds in the tests.

Open the built HTML with **?test&manual** appended to its address, wait for the city and run **verify.js** in the developer console. It checks the launcher, mountain occlusion, intercept timing, damage, paused fires, inspection, refits, abilities, carrier drill and win and loss paths. Run **verify-town.js** in the same way to check daily schedules, service outages, repairs, spreading, town damage totals, voxel mask reconstruction, replay controls and timer isolation. Run **verify-skyline.js** on a fresh test page to compare light and armored hits on the same apartment block and check the collapse, street reactions, replay and refit. Reload without the query to play. **?lite** skips the extra depth shading pass.

| Source | Responsibility |
| --- | --- |
| src/town.js, src/presentation.js, src/title.css | Town services, difficulty, replay controls, aerial photos and the title screen |
| src/records.js, server.mjs | Device records and optional shared leaderboard |
| foundry.py | City lots, occupancy, materials and mesh generation |
| src/district.js, src/world.js | Scene, streets, skyline, vehicles, lighting and camera |
| src/cityvoxels.js, src/solids.js, src/destruction.js | Voxel geometry, damage worker and cut surfaces |
| src/street.js, src/collapse.js | Traffic, blast impulses, rigid body motion, falling floors and concrete dust |
| src/fire.js, src/replay.js, src/recap.js | Fire, inspection, damage recording and whole-town wave replays |
| src/mission.js, src/operations.js, src/defense.js | Waves, scoring, upgrades and simulation |
| src/flight.js, src/ordnance.js, src/effects.js | Flight animation, models and particle effects |
| src/display.js, src/shell.html, src/audio.js | Controls, interface and sound |
| assets/sounds/CREDITS.md, vendor/THREE-LICENSE.txt | Credits and licenses |
