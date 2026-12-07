# Hyrule Castle: whole-building assembly plan

**Status: playable Central entry hall preview, not a completed 3D Castle.** The exterior is already a
single registered Castle set. The Central entrance and the Secret Cellar's stair
entrance load original room layouts and return through their respective portals.
Those standard-route rooms are isolated interior scenes with sprite-derived floors and
collision, not seamless modeled rooms. Fighting, treasure, and Castle story
progression inside them are not complete.

## First playable slice
The private `?play=light-world&start=castle-vestibule` variant replaces the
dark rear wall of the Central gatehouse with a real walkable entry hall. The
source south alcove contributes a 144-pixel (9-unit) width and the slate palette.
Its depth is fit to the 4.5 units available south of the upper rampart, rather
than treating the full projected room image as physical depth. The far stone
wall deliberately closes off the unbuilt wings. The normal `castle-front-entry`
launch still opens the separate native room 97 with A. The East cellar remains
on its original route. Run `castle-vestibule-test.mjs` and `edge-test.mjs` to
check the fitted roof, locked future routes, and continuous round trip.

## Upper gallery and unified exterior preview
`?play=light-world&start=castle-upper` starts at the West door. The East
and Tower approaches can also be opened directly with `castle-upper-east`
or `castle-upper-tower`. All three are real stone openings at the original
raised terrace. They join a common passage that crosses X=96 inside the
castle without changing floor height or scene. This is a fitted 3D gallery,
not a claim that full native rooms 96, 98, and 224 fit here or that their
story doors have been unlocked in the original mode.
The four native buffers share one exterior style with castle-supported
high masonry, capped turrets and a central crest. No geometry is placed
across either lower gate. The gatehouse entry-hall preview is preserved
and is not yet connected to the upper gallery by an interior stair.

## Footprint-first review
`?play=light-world&start=castle-footprints` starts in the courtyard with the
original registered atlas drawn directly onto the ground of all four Castle
chunks. The nearest matching textures outside the Castle and the separate
3D terrain toggle are unchanged. Raw source silhouettes in this view are
reference marks, not extra props or collision. The companion
`castle-footprints-ramparts` start shows the wider parapet coping.

Measure the lowest dark stone row along each front plinth (32 px wide), not
the rounded upper medallion. Its front boundary is row 288, z=-14. The
front column relief and rectangular plinth now sit on that edge. The three
upper entrances use the centers of the 48-pixel cobalt openings at the
base of the doorway graphics, whose contacts are x=83,109,96; the actual
arch openings are still narrower than their flanking paving mouths.
The front stair toe, south bridge span, five native timber footings and
four reconstructed oak root anchors retain their registered locations.
The rampart coping uses a measured 8:12 base-to-crown ratio and widens
toward the drop, not the walkway. The native collision source is unchanged. Keep the toe on the traced contour
on both the outside and the courtyard side. A single half-unit stone edge
course replaces the broad projected shoulder; the reclaimed strip reads as
the same-height terrace floor. Leave the wall runs, gate structures, and
wider coping intact. Both edges and cross-chunk joins use one outline.

## Verified source register

- Castle owner 27 spans exterior render screens **27, 28, 35, 36**. At 16 source
  pixels per world unit, its registered local bounds in
  this project's east-positive X, south-positive Z frame are
  **X [64,128), Z [-32,32)**. The render-buffer cuts are X=96 and Z=0,
  not passage or collision boundaries. Use the same compiled original field,
  atlas and owner; no second scaled castle map.
- Door register comes from local ROM-derived `overworld-27.yaml` entrance,
  hole, and exit records cross-checked with the numbered dungeon YAMLs. The
  table lists **source tile centers**, not modeled foot placements. In this
  case the approach onto the arched Main door is physically fit at X=96, not
  X=95.5. Do not snap the finished approach back onto a sprite-center proxy.
- `castle-assembly-audit.py` checks the entrance list, actual linked portals
  in the local build, destination spawn records, matching door slots and the
  one verified hall stair pair. It reads local source evidence and writes
  nothing. This does not replace traversal/play testing.

| Exterior entrance | Source tile (x,y) / world reference (X,Z) | Native room / entry floor / spawn pixels | Existing browser status and first spatial decision |
| --- | --- | --- | --- |
| #3 West | (18,2) / (82.5,-29.5) | 96 / 0 / (376,472) | Stone facade and upper cobalt landing exist; interior not linked. First above-grade candidate, conditional on usable-room-footprint fit. |
| #4 Central | (31,15) / (95.5,-16.5) | 97 / 0 / (248,448) | Linked, with four ascending approach treads and arched gatehouse. Current local return is near (96,-14.53); first shell fit. |
| #5 East | (44,2) / (108.5,-29.5) | 98 / 0 / (120,472) | Stone facade and upper cobalt landing exist; interior not linked. Above-grade candidate tied to the reciprocal Central crossing. |
| #36 Tower | (31,5) / (95.5,-26.5) | 224 / +1 / (120,472) | Native tower landing is known. Reserve separate upper vertical volume; no completed door or story barrier bypass. |
| #50 Secret Cellar stairs | (44,13) / (108.5,-18.5) | 85 / -1 / (120,472) | Linked: clear the registered bush; walk down six steps; room return climbs out. Undercroft, not an above-grade wing room. |
| #125 Secret Cellar drop | (56,10) / (120.5,-21.5) | 85 / -1 / (415,150) | Separate native hole and spawn, not a second copy of the room. Not implemented. Preserve gravity/one-way behavior until return/state is verified. |

Mapped Castle return records for #3/#4/#5/#36/#50 are, respectively, exit IDs
2/3/4/37/51. They are not inferred return points from a room's bounding box.

### Source-backed topology and what remains unknown

- Rooms **96 → 97 → 98** are numbered west to east and have reciprocal east
  slot 10 and west slot 4 door records (the game's inter-room door mirror
  pairs E10/W4). For 96→97 the raw type lists are [22,64] / [2,22]; for
  97→98 [2,22] / [22,64]. This proves which passage interfaces to fit, not
  that every door is open in every story state. Keep the reciprocal collision
  surfaces matched while testing the actual shutter/key state.
- Room **97 → 81** has an explicit north stair asset and native destination
  [81,2]; room 81 has the corresponding down-stair asset and destination 97.
  Room 81 is the Throne Room. Its debug/alternate entrance #116 is recorded
  at floor -1, while Castle starting point #4 in that same room declares
  floor +1. This is a reason to preserve the **specific entrance, layer
  plane, and stair direction**, not to choose a global elevation from the room
  ID or from a single floor label. Fit its visible vertical rise only after
  measuring the floor and envelope on both sides.
- Room **128** is native Hyrule Castle Prison (#115, floor -1; an alternate
  starting point has another floor). Reserve it in undercroft scope, not as
  an externally visible top-floor chamber. Do not join it directly to the
  cellar or invent a cut through the foundation from these records.
- **Sanctuary** room 18 has exterior entrance #2 on overworld owner 19,
  outside the Castle footprint. The Sewers Goodies room 17 has independent
  exterior drop #129 on owner 20. Treat the escape/sewers as a separate
  undercroft route with off-site endpoint registration; do not build the
  Sanctuary beneath the Castle. Their intervening door/stair layers and
  quest conditions require their own audit before connecting the route.
- Stair header slots in other rooms can be populated without a live stair at
  that slot. Do not auto-link the Castle by room arithmetic, by bare header
  values, or by projected overlaps in a sprite montage. Archive each
  confirmed route as `source room/floor/plane → physical doorway/stair →
  target room/floor/plane`, with bidirectional test or a justified one-way
  traversal.

## Assembly and release sequence

1. **Closed shell and seam lock.** Pin the four original exterior buffers
   against the native atlas. Keep the front ground-level approach, dry cobalt
   upper rampart, round support plinths, outer moat and low bridge rails
   distinct. The south bridge grille is **not** room #97's portcullis. It
   retains the original 24 blocked tiles and must remain closed in the
   baseline. Label only source-evidenced openings and colliders.
2. **First model milestone: continuous Central vestibule.** From the existing
   #4 gatehouse, fit the first visible portion of room 97 behind the actual
   threshold, at the current stair-landing height. Replace the visual black
   panel only when an enclosed, correctly lit stone vestibule is in place.
   Register its original floor footprint and jamb locations from the room's
   walkable cells, then put the authored volume on the shared X/Z grid. Keep
   the current functional room 97 endpoint as fallback while the new volume
   is gated behind a debug or private preview flag. Do not wire room 96/98
   early: reserve their two matched interface openings, cap them as real
   doors and confirm clear seams before exposing either route. The first
   playtest must make the front treads, transverse vault, raised portcullis,
   full-width clear passage, first interior volume and reverse exit legible
   from both sides.
3. **Fit three connected wings with source-determined clearance.** Start with
   the existing room bounds and passable masks, then fit only actual
   traversable polygons, support thickness and door offsets. A room raster
   is 512×512 pixels (=32 units per side at exterior sampling); three full
   rasters side by side would be 96 units, larger than the entire 64-unit
   Castle exterior. Blank quadrants, parallel corridors, overlap between
   levels and camera-only space are not physical footprint. Do not uniformly
   scale down Link or quietly overlap an above-grade room with the moat.
   If measured playable space cannot fit, preserve the original route behind
   an explicit portal rather than claiming a true seamless fit.
4. **Undercroft and upper volumes.** Build the Secret Cellar beneath its
   real north-side approach with the known stairs/retreat and model the
   separately audited #125 drop into the same volume. Later validate the
   prison/sewer chain and off-site returns. For the royal hall and tower
   above, fit floor heights from explicit stair endpoints with consistent
   risers, headroom and bearings. Attach tower stories only after real door
   and barrier conditions pass; never punch a walkable hole through the roof
   or put all the rooms on the terrace plane.
5. **Policies for mechanics.** Original room-door locks/shutters and the
   south gate stay closed unless their verified ROM trigger fires. A moving
   portcullis must share one displayed state, collision envelope and sound
   event; no passable visibly closed gate or invisible blocker when raised.
   Match stairs to geometry with equal risers, no high/low floor snapping,
   and intentional one-way drop behavior only where original. Each cave
   mouth needs a supported vertical hillside/stone cut, independent entrance
   and return points, safe roof, correct floor and separate pit collision;
   identify real cave entrances before building them. Check exterior water
   and cliff collision separately from interior walk planes.

### Gate before a chunk is marked done

- Share one X/Z transform, one geometry height function per walking plane,
  and explicit validated connectors between planes. For each route run from
  both directions (except source-backed drops) with Link's radius. Include
  running into corners, walking across the actual thresholds, catching the
  stair nose, returning after a reload, and preserving wrong-door / blocked
  state. Check cinematic camera floor/ceiling occlusion from both sides.
- Keep all original field bytes unchanged as evidence; use a separately
  reviewed runtime overlay for 3D adaptations. Record exact changed cells,
  owner screen, source IDs, topology confidence, and automated tests.
  Assert no offsets, thin collision strips, duplicated roof surfaces or
  material breaks at X=96 or Z=0; do not reintroduce counterfeit water onto dry
  cobalt paving. Reuse the stone/rampart palette, ashlar material family,
  local shaft shade and warm interior light rather than widening the
  geometric threshold just to hide a render seam.
- Pass local `python kakariko-connected/live-house/overworld/castle-assembly-audit.py`,
  `.../overworld/castle-rooms-test.mjs`, `.../overworld/masonry-test.mjs`,
  `.../overworld/terrace-test.mjs`, and `.../overworld/bridge-test.mjs`
  (run the `.mjs` files with Node). Then use the normal scoped release checks.
  Inspect the new vestibule in the actual private build and record mobile
  play separately from CPU mesh previews. Only mark a route seamless after
  it can be traversed in and out without a load/reset.
