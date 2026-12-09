# Rounded house-to-castle shores

Apply to the complete private site HTML, after the authored moat and roads. Does
not edit the ROM atlas, native map binary, old Quarry or route logic.

- Eligible broad dirt lips in the developed moat footprint (world X 86–132,
  Z −27–53) are now 0.38 units wide instead of 0.23. They keep their 0.29 high
  profile and form a rounded land-side barrier, not a ramp.
- At exposed convex wet corners with both adjoining dry edges and the diagonal
  tile verified as eligible land, a five-span quadratic replaces the square
  corner. Water, wall, and earth wedge share the same points. The retaining wall
  beneath the lip stays vertical.
- The existing width-and-player-radius collision probe now evaluates the very
  same fitted segments. Native wet cells remain non-walkable, including the
  corner wedges below the physical lip. Cells under crossings, protected
  path/fence contacts, and ambiguous concave corners retain their original layout.

`python apply.py PATH/index.html`  
`node test.mjs PATH`  
`node ../opening-storm/route-regression.mjs PATH`  

Against the 77065bd production shell, 21 wet corners, 105 welded curved spans,
and 324 cells with widened edges passed. The production runtime's bed-to-uncle
route passed from the real opening state. This was an executable JS route/geometry
test, not an Android rendering check.
