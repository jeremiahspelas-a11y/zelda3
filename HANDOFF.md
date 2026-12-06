# Resume CP028
Start on work/godot-web-toolchain-028. Read TEST_RESULTS.md and WORK_QUEUE.md before changing the project. Base CP027 a4da6bc. Dot's inspected GitHub head 77ec922 matches its release manifest for private source 82f8245. Recheck the remote before migration.

Install official Godot 4.7.2 and extract templates/web*.zip plus templates/version.txt from its matching export_templates.tpz to the Godot user data export_templates/4.7.2.stable directory. Run the following from engineering/godot, using new output directories.

    bash build-web.sh probe /tmp/probe-web
    python touch-probe.py /tmp/probe-web

The second command uses Playwright and its Chromium, or a browser selected via CHROMIUM_PATH. For private inspection, copy inspection into a private scratch project, add the matching actor as actor.glb, then run build-web.sh against that project. Never copy the actor or exported project into public GitHub. To inspect an imported GLB, run godot --headless --path PRIVATE_PROJECT --script ABSOLUTE_PATH_TO/audit-import.gd -- res://actor.glb after godot --headless --path PRIVATE_PROJECT --import.

For the static host, run python pack-wasm.py on a copy of the Web export before packaging. The helper compresses the runtime and enables browser-side streaming decompression. The owner-only inspection is https://godot-character-inspection.justjeremiah.chatgpt.site .

CP029 branch work/godot-gait-audit-029. Reproduce with godot --headless --main-pack /private/path/index.pck --script /absolute/path/to/engineering/godot/gait-audit.gd. Use the CP028 actor inspection PCK. The latest inspected Dot head is c736a01b93ef6ea492f46df6986f72a050b323fe, with private deployment source 7084f274610d22b91941bc970c6cdfaa9a965d7f. Its release records revised actor scale, sword state, sounds, tree forms and camera distance. These are upstream reference observations, not native implementations.

CP030 is work/godot-ground-contact-030. Latest inspected Dot reference 9eadc580ade6e135cf939330d5a77d48b6d91772. Private inspection Site uses /ground.html for the treadmill and / for orbit inspection. Rebuild its second PCK with godot --headless --main-pack PRIVATE/index.pck --script ABS/pack-ground-lab.gd -- ABS/engineering/godot PRIVATE/ground.pck. Set the separate HTML engine config mainPack to ground.pck, set the matching file size and keep args empty. Godot's Web release disables command-line scene overrides. Use the measurements and limitations in TEST_RESULTS.md.

Private deployment appgdep_6b14fb4b0d908191907399a6625a14e3 succeeded for Site source cee921f71c9e92326e727ead3803cbbf9ed7ccb8.
