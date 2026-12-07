# Geometry owns Link's ledge and rocks
The cliff and five rocks use only the physically modeled crest, toe, and rock shapes as colliders. The player's footprint is checked against those contours. No generic tile collision fallback is used for the replaced ledge terrain or a relocated rock's footprint. The separate house, bushes, trees and fence retain their existing collision, as does the rest of the world.

Geometry defines the affected area. The old five sprite stamps identify the original art and placement, not physics or the rocks' availability. Successful lifting disables that rock's runtime shape, and restoration restores it. The original ROM bytes remain intact for reference and unaffected gameplay.

The verification replaces the native terrain flags beneath the replacement area with both blank and solid values, and removes all five original rock stamps from a test copy. Contact against the modeled ledge and the rock lift/restore behavior stay identical. The house and dirt path still pass their regression checks.
