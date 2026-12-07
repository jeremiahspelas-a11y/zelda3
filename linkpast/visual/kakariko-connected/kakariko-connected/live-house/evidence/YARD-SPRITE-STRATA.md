# Link's House cliff: sprite strata
Private reference: unmodified Light World atlas, Link's House frame. The south face shows two rounded ochre courses, a dark rolling seam under the upper course, a narrow light rim, and a dark toe. Model the courses with inward rings instead of mapping the vertically projected face onto the mesh.
- Preserve the previous toe, crest, ramp, toe/crest contacts, rock and props. The seam wiggles only in the face's intermediate heights. The runtime one-way auto-drop is unchanged.
- Use palette ramp values, coarse weathering, filtered sediment and grain, shallow normal relief, and matte gloss. No new atlas, texture download, or ROM-derived binary in source.
- Rendered the prior and revised yard mesh with the actual terrain shader under headless GLES2. The new face shows two broad brown courses and a darker rolling contour. GLES2 compiled and linked both with and without derivatives.
- Verified 291,501 terrain samples against the earlier build, sampled collision parity around the rim, checked all 6,552 emitted local wall panels rise in the correct direction, and passed the existing one-way drop, geometric collision, and layered cliff tests.
