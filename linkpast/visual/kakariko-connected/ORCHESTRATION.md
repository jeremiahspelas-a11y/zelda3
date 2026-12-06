# Zelda3 development coordination

## Scope and branches

**Current scope: Light World only.** The Dark World atlas remains reference-only. The playable browser build and Godot migration share the original map, movement rules, placement/proportion data, and test cases. Do not restart or reimplement an existing system because it lives on another branch.

Use `agent/dot/kakariko-playable-rom-link` in `jeremiahspelas-a11y/zelda3` as the browser integration and shared handoff branch. The default branch and Godot production work are not implicitly approved for merges. Start from the confirmed remote head; do not push another agent's unpublished changes, force-push, or create an independent competing character controller. Native Godot work is owned separately and uses these contracts as handoff inputs.

## Release checklist

Use the [Light World work plan and progress ledger](LIGHT-WORLD-WORKPLAN.md) as the reusable screen checklist and resume point.

1. Read the latest branch checkpoint and verify its release/source linkage. Check scope and working branches before changing shared systems.
2. Implement one connected slice. Keep native area/room keys, shared terrain/materials, anchored scene scale, one canonical Link, and versioned save flags.
3. Run the full automated gate. Compare both sides of changed boundaries, visual shape, player reach/collision, character state/gear, and save behavior. Record browser versus Android hardware coverage separately.
4. Keep immutable private playtest releases and their rollback points. Compare candidates against the last known good build. Use title, exact source version, and a concrete playable URL in each handoff. Keep source-only updates on GitHub, and never upload a ROM, extracted sprites/tiles, binary character assets, music captures, rendered game build, secrets, or private ROM-generated lockfile.
5. Verify the remote ref after updating it. Use the authoring branch as the record; mark unresolved items explicitly. Do not change sharing, repository visibility, or the default branch without direction.

## Current playtest lanes

- Stable Kakariko: room 47 and original east stair exit; native 20-rupee rewards and unchanged save format. Running drop and two-thumb roll landed in the preceding checkpoint. Keep the default village launch independent of the broader terrain preview.
- Opt-in whole Light World: one global collision field, 64 rendered terrain chunks, bounded cache, shared floor coordinates and water components. Death Mountain Express is the first physical two-mouth passage proof, with both native endpoint IDs and native connecting door evidence. The interior in this pass is a reconstruction, not the final two native room layouts. No change to Dark World playability.

## Next verification and content

Test movement, camera occlusion, and frame pacing on Android before promoting the wider terrain preview. Keep original solid/ledge/water restrictions; add the actual connector mechanic rather than erasing the obstruction. Put each room on the same site coordinates as its exterior mouth, document fitted height/footprint, and test both directions with no camera, inventory, heading, or movement reset. Next: flesh out Death Mountain Express from rooms 240/241, then use the same method for a Sanctuary passage and other verified connectors. Keep reconstructed and source-proven geometry distinct.

## Sprite underlay and terrain evidence

Use the same registered full atlas for placement and for the in-game **Sprite underlay**. The ground material can switch while walls, foliage, architecture, Link and camera stay continuous. For the next district, start with a source review across every touching screen; match native movement semantics (ledge, stair, water, ordinary hard border) before assigning any grade. Record which elevations were inferred. Keep plans and reviewed 3D details separate from the entire 64-screen terrain blockout, and use Kakariko as the detail and continuity baseline. Sanctuary has its first exterior authored pass and an interactive source-evidence page; it is not a full native interior.

## Whole-map terrain and original trees

Inspect any Light World cell from the original atlas via **Inspect selected screen in 3D**, with the underlay on. The review start is an inspection shortcut, not a gameplay route; it finds safe floor using the active collision rules. The opt-in wider terrain now shares original-sprite surface classification and adds connected masonry and courtyard planting on Castle cells 27/28/35/36. The terrain remains one registered lattice. This is a castle exterior pass, not a full interior or a claim of Kakariko-level detail everywhere.

Use the native tile words for foliage placement. Fit each visible root contour from its matching bark pixels, not the bounds of the crown or a guessed circular collider. Match the leaf palette separately from geometry. Original collision remains authoritative; when overlapping canopies hide a root, keep its visual footprint provisional. Do not change authored village placements as part of a wider-world pass. Keep building the terrain and passages before the final prop placement pass.

## One-chunk prop placement gate

Start each prop pass with one ROM screen, with the atlas and collision registered. The west castle courtyard is screen 27. The native prop audit (see `live-house/overworld/ROM-PROPS.md`) identifies anchors and behavior. Ground-fit models from common families, group multi-tile native objects, and apply only render masks to the original blocker cells. A post line must not become a railing across an unverified opening. Check neighboring borders, the unchanged collision bytes, view from the source projection, and an actual playtest start before rolling the method out to the next screen.

## Area evidence before height or placement changes

Run the area evidence builder after the private game build. It joins the original SNES atlas and collision metrics for all 64 physical screens, then adds chapter-level Zelda Wiki reading leads separately from reviewed records. Do one screen at a time: pin each claim to the specific game, original pixels, native behavior or portal, and an explicit inferred 3D decision. A chapter link is not a completed review. The first Castle review separates the dry interior teal from the moat and preserves the story-state tower barrier and distinct exits. Establish landings before changing terrace height. Sanctuary and the Western Well are the other reviewed case studies. The evidence-only release does not move geometry, collision, or story state.

### Required one-screen release workflow

1. Choose a single screen and the change being attempted. Write or update its record in `live-house/evidence/claims.json`: SNES wiki context, what the sprite shows, what original collision/portal data proves, the explicit 3D decision, and an actual test reference. Keep uncertain claims labeled `interpreted` or `open`. Do not model an `open` claim as if it were verified.
2. Build against the last accepted private Site commit. Run `bash kakariko-connected/live-house/check-module.sh --screen ID --claim CLAIM_ID --base-site SITE_COMMIT` before a scoped preview (repeat `--claim` for additional changes within that same screen). The gate rejects unreviewed claims, altered original collision, field changes in any other screen, or a field-format mismatch. This is a guardrail, not proof of geometry: also compare rendered visual geometry in the same registration and walk neighboring joins.
3. Pass the existing movement, shader, and authored-area checks. Report the difference between offline, browser and actual Android verification. Add `--final` only once no open claims remain and the per-screen Android evidence is recorded. Keep review data and tests on the same integration branch as the code.
4. Advance the next screen only after the previous slice has an inspectable release, rollback point, and notes identifying any remaining holds. Current hold: west Castle terrace rise requires the door landings matched to the terrace. The already verified courtyard props can ship independently. Do not reopen the moat or collision as part of that fit.

`verify_claims` verifies that evidence and test references are present, not that a human review actually happened. The private field comparison does not cover all JS-driven geometry or scripts; use the existing runtime and visual gates for those.

### Structure spanning more than one render screen

The default stays one physical screen. If the ROM and sprite register establish a single indivisible structure, record the owner and named claim in the evidence registry and pass `--structure NAME`. The check derives its member screens from the native atlas owner, restricts edits to the exact reviewed material conversion and count, and keeps original collision, water and other terrain data unchanged. This is not permission to work on unrelated neighbor content. Test the shared surface and movement across every internal seam.

The first structure is native Castle owner 27. Its connected teal terrace overlaps screens 27/28/35/36. The 3D deck has a single fitted height and anchored upper door faces. The isolated dark lower entrance patch, courtyard and moat stay at their prior levels. The west/east interior staircase route and tower story behavior remain open and must not be promoted as playable.

The `castle-walls` named scope is geometry-only: it verifies that the complete private field stays byte-identical. The stone kit keeps the native wall footprint, a world-aligned masonry material, and separately anchored south grille and main hall entrance surrounds. The visible closed gate does not implement its original story transitions; keep that development separate.

### Modular boundary roles

Use `live-house/environment/MODULES.md` as the placement record for future pieces. First distinguish walkable deck, low parapet, tall wall, doorway and water; a shared pale stone palette is not a shared height. The Castle bridge uses a reusable straight kit with independent axis, bank anchors, rail height and water span. The native grille and its collision stay separate. Evidence for new versions should retain the known-use module, parameters and the tests proving both directions stay passable and the sides stay blocked.

### Fence reuse

The verified Castle moat fence runs use the existing Kakariko wood-fence kit, not a copy of the geometry. The two exact tile words for a post and the two for a horizontal rail are checked independently. Geometry takes its base from the current terrain and leaves the native blockers unchanged. **Matched fences** in the area evidence viewer distinguishes post anchors, full spans and verified terminal pieces before an asset is reused elsewhere.

### Annotation before placement

Use the screen's **Asset marks** view first. Ground contacts, native behavior and asset reuse decisions are captured in the annotation record before the renderer consumes it. Castle West is the first example: 17 confirmed decorative blooms, 13 preserved bushes, two oak anchors, fitted rocks, gold markers, and marked fence parts. The west courtyard's known ordinary wooden pieces now use the preferred Kakariko kit. The remaining style migration is queued per footprint; never bulk-replace bridge parapets, iron gates, or unmatched fence gaps.
