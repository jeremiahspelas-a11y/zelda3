# Resolve the early stop on Link’s ledge approach
The previous test started beyond the problem. The actual play entry and outdoor movement path reproduced a stop at z 53.322: a leftover strip of source cliff tiles more than two world units before the modeled lip. The old terrain mask had been disabled within a thin geometric collar, but it reappeared on the approach farther inside the plateau.

The entire inside of the traced yard, bounded by its physical foot, now takes that approach out of the old tile collision. The small outside collar still ends before the next landform. The house shell, fence, bushes, and five modeled rocks remain blocked as before. At each ramp notch, check all nearby steep segments so a nearer, non-blocking ramp edge does not override the real wall. Normal dirt access is preserved.

The same sustained movement, from the real default spawn through the real outdoor walk and house-shell routing, now reaches z 55.590 and is stopped by the visible crest at about 55.77. Also verified the opposite approach from the road, the rock and cottage stops, four other paths along the hill, independence from the erased terrain map, and unchanged collision outside the yard.
