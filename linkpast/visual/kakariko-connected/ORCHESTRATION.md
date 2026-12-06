# Zelda3 development coordination

## Scope and branches

**Current scope: Light World only.** The Dark World atlas remains reference-only. The playable browser build and Godot migration share the original map, movement rules, placement/proportion data, and test cases. Do not restart or reimplement an existing system because it lives on another branch.

Use `agent/dot/kakariko-playable-rom-link` in `jeremiahspelas-a11y/zelda3` as the browser integration and shared handoff branch. The default branch and Godot production work are not implicitly approved for merges. Start from the confirmed remote head; do not push another agent's unpublished changes, force-push, or create an independent competing character controller. Native Godot work is owned separately and uses these contracts as handoff inputs.

## Release checklist

1. Read the latest branch checkpoint and verify its release/source linkage. Check scope and working branches before changing shared systems.
2. Implement one connected slice. Keep native area/room keys, shared terrain/materials, anchored scene scale, one canonical Link, and versioned save flags.
3. Run the full automated gate. Compare both sides of changed boundaries, visual shape, player reach/collision, character state/gear, and save behavior. Record browser versus Android hardware coverage separately.
4. Keep immutable private playtest releases and their rollback points. Compare candidates against the last known good build. Use title, exact source version, and a concrete playable URL in each handoff. Keep source-only updates on GitHub, and never upload a ROM, extracted sprites/tiles, binary character assets, music captures, rendered game build, secrets, or private ROM-generated lockfile.
5. Verify the remote ref after updating it. Use the authoring branch as the record; mark unresolved items explicitly. Do not change sharing, repository visibility, or the default branch without direction.

## This slice

Room 47, Western Well: authentic two-plane collision and native chest locations; shared proportional Young Link. Three native 20-rupee chests support persistent, idempotent rewards. Western drop-in and east stair exit are separate true entrances. Bomb/heart-piece progression, full inventory systems, and Android hardware profiling are not part of this slice.
