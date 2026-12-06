# CP028 verification
Godot 4.7.2.stable.official.ed1daf0bf ran on Linux. Installed matching official Web templates. Original private GLB hash matched CP027's original. Clean Godot import and instantiated scene inventory returned one MeshInstance3D, one 21-bone Skeleton3D and one AnimationPlayer with 573 clips. The converted CP027 lab archive was not recovered. Native headless launch and single-threaded Web release export passed.

Inspected actual exported bytes using Chromium 158 with SwiftShader WebGL2, mobile touch emulation, 800 by 450. Verified visible textured actor, native idle selection, touch pause and camera rotation to a side view. A separate probe confirmed native screen-touch events in a Web export. The managed preview browser itself lacked WebGL2. Pinch and three-finger pan are implemented, not verified on hardware. No claim of full clip fidelity, equipment operation, foot locking, 3DS retargeting or device frame rate.

The separate owner-only Site successfully deployed 2c2e866105c3ecf2efd17aff6a5b2a55e9bd05d3, deployment appgdep_6b14f131bf648191974f131ca4205087. Verified packaged build before deployment. Owner-session end-to-end retrieval on the Galaxy remains pending.

## CP029 native gait baseline
Godot 4.7.2 instantiated the actual CP028 exported PCK. The inventory again reported one mesh, 21 bones and 573 clips. Sampled each foot 120 times per cycle with AnimationPlayer.seek and native skeleton transforms. Each foot yielded 29 adjacent low-height sample intervals. Both endpoints of each interval were within that foot's lowest quartile. Total horizontal foot-joint path in stationary actor space, in source units:

| Clip | Cycle | Right | Left |
|---|---:|---:|---:|
| Walk | 1.12 s | 0.341 | 0.367 |
| Run | 0.76 s | 0.954 | 0.936 |

These are joint paths, not sole contact or gameplay slip distances. Measure against a ground plane with controller displacement, calibrated scale and animation time before accepting foot locking. The exported preview was unchanged.

## CP030 ground-contact lab
Ran the CP028 packed character with a Godot CharacterBody3D and collision plane. Boot markers use the mean of the lowest 10% of near-rigid foot-weighted vertices at the neutral pose. Height uses 0.945 m and the measured neutral extent. Calibrate forward speed from both feet's backward motion in their lowest height quartile (120 samples). At 60 Hz, integrate horizontal path length in world coordinates over adjacent low intervals, excluding the wrap interval. Height is a stance proxy; this does not identify exact sole contact.

| Clip | Calibrated lab speed | Right / left low-sole path, first measured cycle |
|---|---:|---:|
| Walk | 0.280 m/s | 5.55 / 2.31 cm |
| Run | 1.204 m/s | 8.21 / 7.02 cm |

The Web build reproduced the first-cycle measurements in Chromium 158 with SwiftShader, 800 × 450 touch emulation, and HTTP delivery. Tested touch Run and Pause, inspected the rendered frame. Physical A53 and world gameplay untested. Finite sampling produces slightly different totals on subsequent cycles. Lab speeds are diagnostic values.
