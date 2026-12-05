# V34 — localized repairs from V32
Preview candidate: https://rawcdn.githack.com/jeremiahspelas-a11y/zelda3/8325a8f1cdf288ac2cc3fa642cdf5807f90e929c/index.html
Base: V32 8d7146f4c813981bcad86188cee63a6e20e4038f. V33 global grade rejected; do not merge it.
- Only terrain parts 1319 (east slope, localized x 19.28205–21.30 / z -25.33333–-20.05 support patch beneath paving 11) and 1853 (west junction shoulder, x -18.666667–-15.692308 / z -18.25–-13.15) were changed relative to V32 runtime. Keep all V32 cliff/bank meshes, stairs, terrain elsewhere and original retained paving exceptions. 2097 parts retained.
- Raised the original four-tier masonry pedestal .55 units, with beveled edges. All metal parts translated .55 without stretching the spindle. Original foundation footprint remains.
- Both troughs have open cavities with water .085 below rims; procedural water and cobblestone shader refinements carried over selectively.
- Tests: JS syntax compiled; every mesh vertex finite and face index valid; 330 east support samples max gap <1e-12; sampled east terrain outside patch max delta <1e-12; west traversal 42 x .1 units completed; central cliff blocks walking; spawn valid; spindle bottom and pedestal top both 1.36. 
- Browser/GPU appearance and Android playback not verified; screenshots' exact positions inferred from previous V33 east/west probes. Do not generalize into a map-wide terrain redesign. Next: user visual check of these exact two areas and pedestal; make only local corrections as requested.
