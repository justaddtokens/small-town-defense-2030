# Choose a starting point

The prompts in this directory are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit [Just Add Tokens](https://github.com/justaddtokens/small-town-defense-2030/tree/main/prompts), link to the license, and describe any changes. See [asset terms](../ASSETS.md) for the game files.

Each link opens one complete prompt. Copy the full file, including the checks. On GitHub, the Raw view gives you plain text. Use a coding agent with file and terminal access for the programming exercises. Only the two repository exercises need the existing project.

| I want to… | Prompt | Where to start |
| --- | --- | --- |
| Build my own version | [Build from zero](Build-From-Zero.md) | Empty folder, no game files or repository link |
| Understand how it works | [Explain the repository](Explain-This-Repo.md) | Read-only checkout or accessible GitHub link |
| Make my first change | [Repaint Alder Apartments](Remix-Alder-49.md) | Writable fork, Python and the build tools |
| Learn voxel destruction | [Apartment lab](Voxel-Apartment-Lab.md) | Empty folder, small desktop browser project |
| Model an early prototype | [Blender warehouse](Blender-Warehouse.md) | Blender or a coding assistant that writes bpy |
| Explore the art direction | [Title artwork](Title-Screen.md) | Image generator, wide framing |
| Compose an original alternative | [Game loop](Soundtrack.md) | Music generator, instrumentals enabled |

## What these prompts mean

These are new instructions reverse-engineered from the design, source and art direction. The original project evolved through repeated decisions and testing. These files are teaching recipes, separate from a verbatim prompt history. The music prompt is a creative alternative. Check tempo, trim the loop on a bar boundary and match playback settings to the actual audio. A generated track may not follow the suggested timing.

For an exact build, use a tagged source checkout and its locked dependencies. For the one-shot experiment, start a blank session and supply only [the full build prompt](Build-From-Zero.md). One prompt means one initial human message. The coding agent can run tests, iterate and fix its own work. A user's follow-up correction makes it an assisted run. Keep both results.

The [Alder exercise](Remix-Alder-49.md) has a verified reference edit. A maintainer ran that change on a scratch copy. The [comparison script](../tools/compare-alder.py) checks the data. The prompts themselves still need independent trials. No prompt is a promise of an exact copy.

## How to publish experiments

For each run, keep the exact input, date, prompt revision, model and tool versions, available assets, outcome and failures. Put the strongest screenshot beside the first failure, including any manual correction. Use [the experiment log](../experiments/RESULTS.md). A useful contribution is a smaller prompt that still passes the same checks.
