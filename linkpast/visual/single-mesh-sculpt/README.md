# Link single-mesh sculpt experiment

This is an idle visual-development pass, not a production rig, a shipped replacement or promotion of LP-007. It works on the corrected, privately generated ROM silhouette Blender file. No ROM, pixel references, or derivative model files are committed here.

1. Reproduce the oriented private base using the prior ROM silhouette-fit checkpoint. Keep its local folder under the name `link-rom-fit` for the comparison script.
2. Run `blender -b -t 5 --python-exit-code 1 --python sculpt.py -- ../link-rom-fit/dist/Link-ROM-Idle-Fit.blend dist` with Blender 4.3.2.
3. Run `python compare.py` with NumPy and Pillow in the sculpt folder. It audits the GLB, slices the original alpha, and writes a matched before/after board and metrics.

The script evaluates the earlier smoothing, uses a volume-preserving Laplacian pass, then applies localized coordinate strokes to round cheeks, recess the eye sockets, draw the cap back into a taper, define shoulder sleeves and the two boots. No additional body meshes or welded parts. A second corner color layer makes the palette coherent at new angles; the projected ROM colors remain in SpritePalette for comparison. Geometry and both color layers are editable in Blender. Camera alignment stays identical to the oriented base.

Observed: one connected component, zero non-manifold edges, all 15,602 vertices and 15,600 faces in the same topology. Average Blender silhouette overlap with the four original fitting views: 94.32% (the original unsmoothed projection path was 97.07%). Front 95.41%, rear 94.33%, both profiles 93.78%. This is a useful shape tradeoff, not hidden depth validation. Browser loaded the GLB and changed views. No physical Android or animation test. Next: production owner should add deformation-friendly loops and fit one skeleton to the existing walk references while keeping one connected skin. Do not overwrite the playable build.
