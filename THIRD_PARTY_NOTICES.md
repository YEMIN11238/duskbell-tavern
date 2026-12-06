# Third-party notices

The project-authored game code, project-generated AI artwork, documentation, screenshots and project icon are distributed under the repository's [MIT License](LICENSE). Third-party audio remains available under the CC0 dedication stated by its authors. The listings below identify the original authors and source pages; no commercial game's soundtrack is bundled.

## Music — RandomMind

All four bundled tracks were published by **RandomMind** under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).

| In-game use | Original work | Author's source page | Bundled file |
| --- | --- | --- | --- |
| Tavern | *Medieval: King's Feast* | [OpenGameArt](https://opengameart.org/content/medieval-kings-feast) | `game/audio/music/tavern.m4a` |
| Kitchen | *Medieval: Market Day* | [OpenGameArt](https://opengameart.org/content/medieval-market-day) | `game/audio/music/kitchen.m4a` |
| Wilderness exploration | *Fantasy: Rising Moon* | [OpenGameArt](https://opengameart.org/content/fantasy-rising-moon) | `game/audio/music/exploration.m4a` |
| Combat | *Medieval: Battle* | [OpenGameArt](https://opengameart.org/content/medieval-battle) | `game/audio/music/battle.m4a` |

The author-supplied loop versions are used for *King's Feast* and *Market Day*. The files are transcoded to AAC-LC at a target 160 kbps, with linear gain adjustments to approximately −19 LUFS. Pure leading/trailing silence is trimmed from the exploration/combat versions; runtime fades handle transitions. The arrangement, tempo and musical content are preserved.

Detailed source URLs, original hashes, processing notes, duration and level measurements are retained in [`game/audio/music/credits.json`](game/audio/music/credits.json).

## Sound effects — Kenney

The included physical samples come from **Kenney / Kenney Vleugels** and are distributed under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/).

| Pack | Author's source | Use |
| --- | --- | --- |
| *RPG Audio* | [kenney.nl/assets/rpg-audio](https://kenney.nl/assets/rpg-audio) | Knife movement and chopping, doors, page turns, coins, cloth and pots |
| *Impact Sounds* | [kenney.nl/assets/impact-sounds](https://kenney.nl/assets/impact-sounds) | Physical impacts, metal contact, wood/stone footsteps, plates and bell |

Twenty-nine selected samples are decoded to 32 kHz mono PCM16 WAV. Processing includes silence trimming with a small attack/tail margin, short edge fades, and linear peak adjustment. The game layers these recordings with procedural transients, ambient textures and per-event mixing.

- [Per-file source and processing records](game/audio/sfx/credits.json)
- [Runtime sample manifest](game/audio/sfx/manifest.json)
- [Original RPG Audio license notice](game/audio/sfx/rpg-audio-License.txt)
- [Original Impact Sounds license notice](game/audio/sfx/impact-sounds-License.txt)

CC0 does not require attribution; the project retains these acknowledgments and provenance records voluntarily.

## Project artwork and screenshots

The geometric illustrated scenery, characters, dishes, equipment and project icon were produced for this project with AI image generation and project-local rendering/editing work. Runtime animation, scene composition, UI and effects are implemented in the game source. Generation prompts and selected asset metadata are included with the art where available.

These project-generated assets, including `docs/icon.png` and `docs/favicon.png`, are provided for reuse under the same MIT License as the project-authored code. The separate CC0 notices above continue to apply to third-party audio.

The screenshots in `docs/screenshots/` are captures of this project's running build. They are not reference screenshots from *Dave the Diver*, *Helltaker* or other commercial games. Those games' names may be mentioned to explain design influences; their commercial art, characters, music and source code are not licensed or redistributed by this project.

System fonts are selected through CSS fallbacks. Font files are not bundled.
