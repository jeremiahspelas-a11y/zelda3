# Kakariko V23 — CC0 materials comparison lab
Parent checkpoint: e44b1302ebb245c5af4c7e0e8d7e1d3967fe9346 (V22 handoff). Implementation: ac4a9a56acde758dbf569a15549e08e7785cbc23.
Separate branch: kakariko-v23-material-lab. Canonical branch and master unchanged.
## Actual changes
Opt-in CC0 materials button loads diffuse JPGs via Poly Haven's public API (credit displayed), uploads 512×512 power-of-two textures with repeat wrapping and mipmaps; three RGBA mip chains total approximately 4 MiB. Original procedural materials remain the default, and each failed download keeps its procedural equivalent. Local diffuse-file selection available for offline comparison after files have been obtained (filename starts with asset ID and includes diff, albedo or color). No normal, roughness or displacement maps integrated. No persistent asset storage.
## Assets and provisional mapping
- https://polyhaven.com/a/cobblestone_floor_001 — CC0, 2.4 m width, world XZ / 2.4
- https://polyhaven.com/a/wood_planks — CC0, 1.5 m width, world projection / 1.5; orientation not yet beam-specific
- https://polyhaven.com/a/plastered_wall — CC0, 2 m width, world projection / 2
API source and terms: https://github.com/Poly-Haven/Public-API. 1 map unit ≈ 1 meter is provisional; original dataset uses arbitrary map units and inferred heights. These are comparison scales, not verified physical measurements.
## Verification
Full JavaScript parsed successfully. Six anchored edits reversed to recover byte-identical V22 source; parsed geometry retains all 2,097 scene parts. GitHub re-fetch confirmed implementation blob. No new collision changes. No actual WebGL, remote asset CORS/download, visual comparison, deployment, or Android runtime test executed. Do not claim imported images rendered.
## Next
Run on Android and verify 3/3 loaded, compare material toggle at the same zoom, inspect seam alignment/wood orientation and benchmark real frame times; calibrate map units before finalizing scale; consider normal/roughness maps only after measured budget. Keep V22 canonical until the lab passes.
