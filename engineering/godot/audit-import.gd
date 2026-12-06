extends SceneTree

# godot --headless --path PROJECT --script /absolute/path/audit-import.gd -- res://model.glb
func _initialize() -> void:
    var args := OS.get_cmdline_user_args()
    if args.size() != 1:
        push_error("Expected one scene resource path")
        quit(2)
        return
    var scene := load(args[0]) as PackedScene
    if scene == null:
        quit(2)
        return
    var instance := scene.instantiate()
    var skeletons := instance.find_children("*", "Skeleton3D", true, false)
    var players := instance.find_children("*", "AnimationPlayer", true, false)
    var meshes := instance.find_children("*", "MeshInstance3D", true, false)
    var bones: Array[int] = []
    var clip_counts: Array[int] = []
    for skeleton: Skeleton3D in skeletons:
        bones.append(skeleton.get_bone_count())
    for player: AnimationPlayer in players:
        clip_counts.append(player.get_animation_list().size())
    print(JSON.stringify({"resource": args[0], "mesh_instances": meshes.size(),
        "skeleton_bone_counts": bones, "animation_player_clip_counts": clip_counts}))
    instance.free()
    quit(0 if meshes.size() and bones.size() and clip_counts.size() else 1)
