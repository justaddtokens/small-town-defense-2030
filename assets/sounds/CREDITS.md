# Audio sources

## Music

The project owner created the soundtrack with Suno and supplied the recording for Small Town Defense 2030. The game bundles the original file as score.mp3 and loops it at 62.5 seconds. The code, prompt and sound effect licenses exclude this recording. No permission to separately distribute, sample, sublicense or commercially reuse the track is granted by this repository.

For a separate release, replace the music or use **python build.py --no-music**. See [asset terms](../../ASSETS.md) for details.

## Effects

Small Town Defense 2030 mixes the existing launch, exhaust, explosion and impact recordings at runtime with position, filtering, pitch changes and short echoes. The effects source files were released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## SFXMint

The following existing stock effects were downmixed to mono, trimmed, resampled at 32 kHz and level matched for camera-relative stereo playback.

| Local cue | Sound |
| --- | --- |
| launch | [Bazooka Rocket Launcher 01](https://sfxmint.com/sounds/rocket-launcher-01) |
| flyby | Filtered and faded exhaust excerpt from Bazooka Rocket Launcher 01 |
| blast | [Blast Explosion Boom 40](https://sfxmint.com/sounds/impact-explosion-40) |
| reaction | [Male Hit Pain Grunt 09](https://sfxmint.com/sounds/pain-grunt-09) |

## Kenney

Additional effects are from Kenney's [Impact Sounds](https://cc0-sounds.exi.software/download/kenney_impactsounds/) collection. The selected OGGs were converted to mono WAV, trimmed and level matched.

| Local cue | Original file |
| --- | --- |
| thud | impactPunch_heavy_000.ogg |
| plate | impactPlate_light_002.ogg |
| timber | impactPlank_medium_002.ogg |
| glass | impactGlass_heavy_002.ogg |
| metal | impactMetal_heavy_000.ogg |
| stone | impactMining_002.ogg |
| clunk | impactWood_heavy_002.ogg |
| tap | impactMetal_light_002.ogg |
