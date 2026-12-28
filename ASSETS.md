# What you can reuse

The [MIT license](LICENSE) covers the original game code, build and test tools, voxel generator, and generated town data in assets/layout.json, assets/city-faces.gz and assets/solids.gz. Keep the license notice with your copies. Third-party code retains its own license, including [Three.js](vendor/THREE-LICENSE.txt).

| Material | Terms |
| --- | --- |
| Teaching prompts in prompts/ | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit Just Add Tokens, link to the [original prompts](https://github.com/justaddtokens/small-town-defense-2030/tree/main/prompts) and the license, and indicate changes. |
| Sound effects in assets/sounds/*.wav | [CC0 1.0](https://creativecommons.org/publicdomain/zero/). See the [sound credits](assets/sounds/CREDITS.md) for sources. |
| Soundtrack in assets/sounds/score.mp3 | Supplied for this game. No separate music license or commercial reuse permission is granted here. See the [music notice](assets/sounds/CREDITS.md#music). |
| Title art in assets/keyart.webp, scenery in assets/sky.png, game logo and branding | All rights reserved to the extent applicable. No license to use these in a separate release or imply endorsement is granted here. |

## Publishing a fork

You can inspect and test changes to the game in a GitHub fork. Before distributing a separate game, use your own title and art and replace the music with a track you have permission to distribute, or build without it. The HTML includes the actual images and audio. Rebuild after replacing files, even if you only share the HTML.

Run **python build.py --no-music** for an offline build without the original song. Add **--site** for a static site. Both options keep sound effects. If you replace the music, check the loop timing in **src/audio.js**. Try the [music prompt](prompts/Soundtrack.md) and [art prompt](prompts/Title-Screen.md) to design replacements.
