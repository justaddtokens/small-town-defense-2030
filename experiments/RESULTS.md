# What we know and what we still need to run

## Reference checks on the existing game

The reference was the Foundry Heights build with three small rooftop rockets on its title screen. All experiments used disposable copies. Node 24.11.1, Python 3.12.10, NumPy 2.5.4, Numba 0.68.1, Three.js 0.174.0 and esbuild 0.25.12 were available locally. These are the versions used, not asserted minimums.

| Check | Result |
| --- | --- |
| Assemble a clean source tree | 52 retained files, 6,295,280 bytes. Source ZIP entries verified against the working tree. Bundled JS and HTML omitted from inputs. |
| Rebuild using existing assets and the supplied music | 8,684,669 bytes, byte-identical to the installed HTML on this machine |
| Music-free fallback | In a separate copy, make the score entry in build.py conditional on the file existing. The HTML built at 6,651,714 bytes and contained no embedded score. Skyline simulation passed. Original music retained in the main build. |
| Active defense | The scripted defender completed all five waves in 300 simulated seconds with 282 stops and 88.45% integrity. |
| Idle defense | Lost during wave four at about 200 seconds of simulated time. |
| Replay regression | Service failures, fire spread, repairs, daily scheduling and replay isolation passed. |
| First contribution | Only 429 of 2,403 quads on template 49 changed color. All other 54 meshes, occupancy, layout and face geometry were unchanged. The damage, collapse, street, replay and repair simulation passed. |

The simulations ran the game code with a Node worker adaptation and a stub graphics renderer. They do not establish real browser rendering, sound, performance, deployment, fresh dependency installation, or the quality of output from a new LLM. The test harness used locally is separate from the project. The source includes browser-oriented verify.js, verify-town.js and verify-skyline.js. Port or document a repeatable browser runner before promising automated CI.

## Reproduce the Alder exercise

1. Start with the reference source and the supplied baked assets. Copy the assets directory to a scratch directory called `before-assets` outside the project. For a full rebake, use the Python packages above.
2. In `foundry.py` under `Plot.highrise`, immediately after the three existing lines that set theme, stone and metal, insert the following with the surrounding indentation.

```python
  if self.id==49: stone,metal=0x247C80,0xD08B47
```

3. Run `python foundry.py`, then `python build.py`. The first command should report 55 sites, 206,700 quads and 27,614,560 occupied cells for this revision.
4. From the repo root with this kit's tools directory copied in, run `python tools/compare-alder.py ../before-assets assets`. It compares decompressed streams, avoiding false differences from gzip header timestamps.
5. Inspect the Impact demo. The five-storey block behind East depot is Alder Apartments. Template 49 is a stable identifier and can differ from position in an array. On a fresh game URL with `?test&manual`, run the project's `verify-skyline.js` from the developer console. Only run code from a checkout you have reviewed.

## One-shot benchmark

**Independent runs pending.** A successful rebuild of the reference code says nothing about whether a new model can recreate the game from a prompt alone.

Run at least two independent blank workspaces with the exact [master prompt](../prompts/Build-From-Zero.md). Use the same time and cost budget. Allow ordinary libraries and local package tooling. Disable prior project context and withhold the repo, game files, screenshots and previous conversation. Log all extra messages and edits. Compare a repository-assisted run in a separate row. Measure a usable result, not volume of generated code.

| Run | Model, version, tools | Prompt revision | Human messages | Minutes and cost if known | Score | Biggest miss | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Blank A | Pending | v0.1 | — | — | — | — | — |
| Blank B | Pending | v0.1 | — | — | — | — | — |
| Repo-assisted remix | Pending | v0.1 | — | — | — | — | — |

Award one point for each demonstrated check. Record an untested check separately from a failed check.

1. Boots from a clean build and restarts safely.
2. Rockets visibly crest the ridge and threaten distinct sites.
3. Click and hold launch working interceptors with independent reloads.
4. All five waves and refits fit the intended five-minute simulation.
5. Light impacts leave persistent, localized holes.
6. A heavier hit can bring down a building floor by floor.
7. Drones, splitters, armor and the carrier behave as described.
8. Fire, service failures and repairs alter play.
9. A wide replay reconstructs damage while leaving the live town and both clocks intact.
10. Works with sound and mute on desktop and has usable narrow-screen controls.

Publish the first attempt even if it fails. Keep any repaired version and its extra prompts alongside the original. Link an immutable commit for each trial.
