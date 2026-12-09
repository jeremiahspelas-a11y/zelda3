# Title and sword reveal

Continue the previously released 7.6-second Triforce motion without changing
its picture or public preview. Start the new tail from the exact assembled PNG.
Trace the original BG1 lettering as isolated bevel paths, animate an independent
sword overlay, and uncover the new castle and lake plate behind them. Only the
water reflection ripples; the castle remains stable through a subtle camera
drift. Keep the original title music uninterrupted into the new tail. There is
no hard white flash. The final full-HD still is rendered from this sequence.

Private inputs: the original BG1 capture, existing 03 PNG and 7.6s preview,
the owner-provided title cue, and generated background land.png. No media
belongs in the public source branch. For reproduction, use the following
with PIL, NumPy, SciPy, ContourPy, Inkscape, and ffmpeg:
1. Trace BG1: `python checkpoints/title-reveal/trace.py dist/title-rom-reference/main-title/bg1.png "$layers/logo.svg"`.
2. Render the two SVGs on transparent backgrounds with Inkscape to
   `"$layers/logo.png"` and `"$layers/sword.png"`.
3. Copy assets/title-reveal/land.png from the private site source to `"$layers/land.png"` and run
   `python checkpoints/title-reveal/reveal.py dist/title-art "$layers"`.
4. Run `sh checkpoints/title-reveal/join.sh dist/title-art "$layers"`.
5. Copy viewer.html to dist/title-art/reveal/index.html.

This is a title preview. The start link opens the existing 3D prologue with
its existing save behavior; there is no additional file-select implementation.
