# Light World modular map editor

This stand-alone private workbench crops the 4096×4096 sprite atlas and the registered 2048×2048 collision overlay. The 512×512 raw collision field decides placement checks, not the tinted overlay.

From the workspace root, run:
    site=kakariko-reference/private-site/dist/connected-village
    src=kakariko-connected/live-house/map-editor
    node "$src/test.mjs" "$site"
    install -d "$site/map-editor"
    install -m 644 "$src/"{index.html,style.css,editor.mjs,model.mjs} "$site/map-editor/"

Open /connected-village/map-editor/?screen=27 (castle) or use the screen picker. It reads the same sibling world and asset-studio assets already available on the private site. Placement shows a 2D footprint from the current studio model bounds. The catalog links each actual 3D model. Rosehedges are fixed native scenery here, not a freely paintable asset: switch on Collision or follow Inspect this screen in the game. Door and arch drafts warn that wall/opening fit still needs a 3D test.

Pick a piece, tap the map, then Place here. To change a draft piece, select its footprint or list entry, tap Move selected, and choose a new pivot/facing before Save move. Drafts stay in the current browser; export JSON for handoff. Open draft checks the file and asks before replacing a nonempty draft.

Schema kakariko.layout-draft v1 is add-only-review. Coordinates X/Z are relative to the game's Light World origin [-32,-128], eight 32-unit screens per axis, 16 sprite pixels per unit and two collision cells per unit. A placement has id, approved catalog asset/variant, x,z, y:null, ground:terrain, rotation, and containing screen. Rotation is clockwise in the north-up plan. For a +Y right-handed engine, convert it to negative radians. The ground pivot is the asset X/Z origin, and a build must sample actual terrain Y there. The editor never assumes zero elevation. Full bounding envelopes are conservatively checked; they are not replacement live colliders.

To deliver a build: validate the exported file again with readDraft against the intended atlas and approved kit; resolve IDs in the existing builder, sample terrain, test wall slots and walk required routes in staging, then apply the usual GitHub/private build review. Preserve native claims and collisions unless a separate reviewed change supports replacing them. There is no live auto-import, route/grade simulation, ROM write, or Android hardware sign-off in this slice.

For an exported draft, use `node kakariko-connected/live-house/map-editor/validate-draft.mjs layout.json` with the matching private build present. It checks placement and prints the affected screens without changing anything.
