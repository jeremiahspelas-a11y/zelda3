# Focused Light World streaming

The outdoor renderer previously required all 64 sectors and textures before
drawing on the full-world route; the normal opening instead built multiple
nearby chunks as a side effect of drawing them and cut the horizon around Link.

- Gameplay and collision still use the same fully loaded ROM field and route meshes.
- Schedule one detailed sector per animation frame. Closest physical sectors win
  first, then the visible direction of travel, then the remaining world.
- Pending visible sectors render coarse relief with a shared world-height lattice
  and approximate surface colors. Detailed terrain replaces each proxy once;
  no detail is unloaded when Link turns or backtracks.
- A story opening still waits for its own house art, actor and floorboards, plus
  the local detailed sector, not all 64. The physical portal stencil retains
  immediate local detail, and nearby prop changes invalidate immediately.
- Existing draw-call/terrain counters additionally report how many background sectors are pending.

From the Site checkout, execute `python checkpoints/route-near-first/apply.py`
and then `node checkpoints/route-near-first/test.mjs`. For an isolated review,
pass the same copy of `index.html` to each command. The test exercises startup,
a focus shift from Link's house to the castle bush, proxy seams, and eventual
residency. The bed-to-Uncle route also passed on the staged build; these tests
do not constitute a manual Android playthrough or measured phone load speed.
