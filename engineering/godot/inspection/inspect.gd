extends Node3D

var camera := Camera3D.new()
var player: AnimationPlayer
var clips: PackedStringArray
var center := Vector3.ZERO
var distance := 7.0
var yaw := 0.2
var pitch := 0.06
var fingers := {}
var menu := OptionButton.new()

func _ready() -> void:
    var scene := load("res://actor.glb") as PackedScene
    var actor := scene.instantiate()
    add_child(actor)
    player = actor.find_children("*", "AnimationPlayer", true, false)[0]
    clips = player.get_animation_list()
    var environment := Environment.new()
    environment.background_mode = Environment.BG_COLOR
    environment.background_color = Color("#323b48")
    environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    environment.ambient_light_color = Color.WHITE
    environment.ambient_light_energy = 0.8
    get_world_3d().environment = environment
    var key := DirectionalLight3D.new()
    add_child(key)
    key.rotation_degrees = Vector3(-42, -28, 0)
    add_child(camera)
    var bar := HBoxContainer.new()
    var overlay := CanvasLayer.new()
    add_child(overlay)
    overlay.add_child(bar)
    bar.position = Vector2(8, 8)
    menu.custom_minimum_size = Vector2(240, 44)
    menu.fit_to_longest_item = false
    bar.add_child(menu)
    for clip in clips:
        menu.add_item(clip.trim_prefix("gPlayerAnim_link_"))
    menu.item_selected.connect(play_clip)
    var pause := Button.new()
    pause.text = "Pause"
    bar.add_child(pause)
    pause.pressed.connect(func():
        if player.is_playing():
            player.pause()
            pause.text = "Play"
        else:
            player.play()
            pause.text = "Pause")
    menu.item_selected.connect(func(_i): pause.text = "Pause")
    var idle := clips.find("gPlayerAnim_link_normal_wait_free")
    menu.select(maxi(idle, 0))
    play_clip(menu.selected)
    player.advance(0)
    # A skinned model's bind-pose bounds can differ substantially from the displayed pose.
    await get_tree().process_frame
    var mesh: MeshInstance3D = actor.find_children("*", "MeshInstance3D", true, false)[0]
    var baked := mesh.bake_mesh_from_current_skeleton_pose() if DisplayServer.get_name() != "headless" else null
    var bounds := mesh.global_transform * (baked.get_aabb() if baked else mesh.get_aabb())
    center = bounds.get_center()
    distance = maxf(bounds.size.length() * 1.15, 0.1)
    update_view()
    print("INSPECTION_READY ", clips.size(), " ", bounds)

func play_clip(index: int) -> void:
    player.play(clips[index], 0.12)
    print("INSPECTION_CLIP ", clips[index])

func update_view() -> void:
    camera.position = center + distance * Vector3(sin(yaw)*cos(pitch), sin(pitch), cos(yaw)*cos(pitch))
    camera.look_at(center)

func _unhandled_input(event: InputEvent) -> void:
    if event is InputEventScreenTouch:
        if event.pressed:
            fingers[event.index] = event.position
        else:
            fingers.erase(event.index)
    elif event is InputEventScreenDrag and fingers.has(event.index):
        var previous: Vector2 = fingers[event.index]
        var before := fingers.values()
        fingers[event.index] = event.position
        var after := fingers.values()
        if after.size() == 1:
            yaw -= event.relative.x * 0.008
            pitch = clampf(pitch + event.relative.y * 0.008, -1.45, 1.45)
        elif after.size() == 2:
            var span: float = after[0].distance_to(after[1])
            if span > 1:
                distance = clampf(distance * before[0].distance_to(before[1]) / span, 0.1, 100)
        elif after.size() == 3:
            var delta: Vector2 = (event.position - previous) * distance / (3 * get_viewport().size.y)
            center += -camera.transform.basis.x * delta.x + camera.transform.basis.y * delta.y
        update_view()
