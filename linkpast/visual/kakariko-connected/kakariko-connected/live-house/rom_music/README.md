# Owner-only original SNES music
Extract with your own clean USA ROM. From the private working-copy root:
```sh
python kakariko-connected/live-house/rom_music/extract.py /path/to/owned-us-rom.sfc kak-source work-rom-audio-final
bash kakariko-connected/live-house/check-module.sh
```
Requires Python+NumPy, a C compiler, FFmpeg with libopus, and the Zelda3 source checkout used by the rest of this project. The extractor uses the original SPC700 music program in a local APU/DSP emulator, not a reconstruction. The native track IDs include a cue alias; 34 numbered cues are available, not 34 necessarily distinct compositions. Capabilities include native loop markers, volume commands, and browser crossfades without restarting on adjacent screens using the same track. The exploration route uses the USA ROM's post-rescue Light World playback table. Household rooms with the ROM's “lower volume” command keep the same outdoor track alive.
Never push the ROM, APU RAM captures, music manifest with ROM tables, Opus clips, or the generated private deployment to public GitHub. Only source, tests and README belong there. The published playtest remains owner-only. Android audio requires an initial trusted gesture.

## Authentic practice effects

Run `python kakariko-connected/live-house/rom_music/extract-sfx.py OWNED_USA_ROM ZELDA3_ENGINE_CHECKOUT work-rom-effects` before the web build. The same SPC driver renders original APU port 2 command 1 (standard sword swing) and command 6 (shield repulse). Their triggers are the slash animation and a confirmed block. The effects can be muted separately in Soundtrack. PCM, ROM, and encoded sounds remain out of public Git.

## Ocarina gear handling

The audio bus adds original short N64 cues for sword draw/stow and shield posture/retract. These are WAVs from [Dayjo's Ocarina sound capture catalog](https://noproblo.dayjo.org/zeldasounds/oot/) (one neutral shield raise variant), matched to [the documented Ocarina item bank](https://github.com/zeldaret/oot/blob/main/include/tables/sfx/itembank_table.h) and pinned by SHA-256. The game keeps the SNES swish and actual shield block. Nothing is synthesized or ported from the GLB; the N64 WAVs are catalog-based, not an extraction independently reproduced by this project.

    python kakariko-connected/live-house/rom_music/prepare_oot_gear.py work-oot-gear-audio

For an offline build supply those four WAVs with --local-catalog-wavs /path/to/catalog-files. Generated work-oot-gear-audio/, private distribution, and clips are not committed to public Git. Cue events: sword.draw (0x1803), sword.stow (0x1802), shield.raise (0x181f), shield.lower (0x1826).
