extends SceneTree

const SAMPLES := 120

func _initialize() -> void:
    call_deferred("measure")

func measure() -> void:
    var actor := (load("res://actor.glb") as PackedScene).instantiate()
    root.add_child(actor)
    var skeleton: Skeleton3D = actor.find_children("*", "Skeleton3D", true, false)[0]
    var player: AnimationPlayer = actor.find_children("*", "AnimationPlayer", true, false)[0]
    var feet := []
    for index in skeleton.get_bone_count():
        if "foot" in str(skeleton.get_bone_name(index)).to_lower():
            feet.append(index)
    if feet.size() != 2:
        push_error("Expected two foot bones")
        quit(1)
        return
    for action in ["walk", "run"]:
        var clip := "gPlayerAnim_link_normal_%s_free" % action
        if not player.has_animation(clip):
            quit(1)
            return
        player.play(clip)
        var duration := player.get_animation(clip).length
        for foot: int in feet:
            var positions: Array[Vector3] = []
            for frame in SAMPLES:
                player.seek(frame * duration / SAMPLES, true)
                positions.append(skeleton.to_global(skeleton.get_bone_global_pose(foot).origin))
            summarize(action, skeleton.get_bone_name(foot), duration, positions)
    quit()

func summarize(action: String, foot: StringName, duration: float, positions: Array[Vector3]) -> void:
    var heights := []
    for point in positions:
        heights.append(point.y)
    heights.sort()
    var threshold: float = heights[SAMPLES / 4 - 1]
    var length_xz := 0.0
    var intervals := 0
    for i in SAMPLES:
        var a := positions[i]
        var b := positions[(i + 1) % SAMPLES]
        if maxf(a.y, b.y) <= threshold:
            length_xz += Vector2(b.x - a.x, b.z - a.z).length()
            intervals += 1
    print(JSON.stringify({"action": action, "foot": foot, "cycle_s": duration,
        "low_intervals": intervals, "low_foot_path_source_units": length_xz}))
