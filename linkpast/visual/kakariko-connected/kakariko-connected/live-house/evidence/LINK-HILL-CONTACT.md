# Contact at Link's House
Link's body radius is checked against the same two contours the hill mesh uses. On the upper ground, stop at the crest; from below, stop against the toe. The open dirt route retains its sampled slope. The movement sweep still substeps before each pose update, so a long movement request cannot skip the wall.

The five relocated rocks use circle-vs-polygon collision with the exact flat underside, including diagonal edges that the old four-point samples could miss. Collision vanishes when the stone is lifted and returns if the stone is restored. No rock, cliff or terrain geometry was moved in this pass. Only old projected cliff codes in the yard's immediate collar are replaced; nearby other props and native house, fence, water and map data remain intact.

Tests compare 65,025 Light World positions: all changed results occur in the immediate house hill. Tests also verify the exact crest and toe stops, the diagonal rock contact and lift/restore, and the house–road route in both directions.
