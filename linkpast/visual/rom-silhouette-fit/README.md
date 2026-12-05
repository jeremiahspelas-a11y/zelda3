# ROM silhouette fit (visual prototype)

This is an editable mesh fit for one idle pose, not a second production compiler or rig. No ROM, source pixels, derivative model, or private file links are committed here. LP-007 is not promoted; shared schemas and the production rig are pending.

On a private computer, extract the authorized source with the Kakariko reference tools and pass the composed transparent sheet to the fitter:
1. With Python 3.12, Pillow 13.0, NumPy 2.3.5 and SciPy 1.17, run `python fit.py /private/Link-body-frames.png build --size 40 --column 0 --rows north south west east`.
2. With Blender 4.3.2, run `blender -b -t 5 --python-exit-code 1 --python bake.py -- build dist`. This saves packed camera references and the editable mesh, exports GLB and renders five views.
3. Run `python audit.py` to compare matched alpha masks. GLB was checked for version/length, one mesh, and COLOR_0; 31,200 triangles. Mesh has zero nonmanifold edges in Blender. Browser successfully loaded GLB and exercised view controls.

Method: back-project four alpha silhouettes into a common voxel grid, soften opposing constraints (source poses disagree slightly), retain the largest connected volume, generate its external mesh and project visible source colors. Camera height and depth are assumptions; concavities and unseen details cannot be recovered. The fit and Blender rendering agree at 97.07% mean intersection-over-union on the training frames, not a novel view or animation benchmark. The leave-one-view scores are only diagnostics because the filter settings were selected on all four views. No quantitative depth validation. No game integration.

Next: use these four reference cameras on a clean, single humanoid mesh; fit the same skeleton and skin through all walking poses and check independent frames. Hand off the shape/cameras and source-provenance evidence to the established production owner. Buildings follow a separate path: original interior tile footprint and door links first, then independently authored wall/ceiling heights.
