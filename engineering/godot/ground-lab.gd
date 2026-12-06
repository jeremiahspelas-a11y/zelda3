extends Node3D

const FRAMES := 120
const HEIGHT := 0.945
var actor: Node3D
var body := CharacterBody3D.new()
var camera := Camera3D.new()
var player: AnimationPlayer
var skeleton: Skeleton3D
var feet: Array[int] = []
var markers: Array[Vector3] = []
var ground := MeshInstance3D.new()
var speed := 0.0
var phase := 0
var duration := 1.0
var mode := "walk"
var running := true
var readout := Label.new()
var thresholds := []
var previous := []
var distances := [0.0, 0.0]
var grounded_ticks := 0
var clip: String
var previous_phase := -1
var sample_time := 0.0

func _ready() -> void:
    add_child(body)
    actor = (load("res://actor.glb") as PackedScene).instantiate()
    body.add_child(actor)
    skeleton = actor.find_children("*","Skeleton3D",true,false)[0]
    player = actor.find_children("*","AnimationPlayer",true,false)[0]
    player.callback_mode_process = AnimationMixer.ANIMATION_CALLBACK_MODE_PROCESS_MANUAL
    var mesh: MeshInstance3D = actor.find_children("*","MeshInstance3D",true,false)[0]
    player.play("gPlayerAnim_link_normal_wait_free")
    player.seek(0,true)
    for bone in skeleton.get_bone_count():
        if "foot" in str(skeleton.get_bone_name(bone)).to_lower():
            feet.append(bone)
            markers.append(sole(mesh,bone))
    # Neutral posed height measured from the actual skinned actor in CP028.
    actor.scale = Vector3.ONE * HEIGHT / 4.334323
    actor.position.y = -minf(point(0).y, point(1).y)
    var shape := CapsuleShape3D.new()
    shape.radius = 0.15
    shape.height = HEIGHT
    collider(body,shape,Vector3.UP*HEIGHT*0.5)
    var floor_body := StaticBody3D.new()
    add_child(floor_body)
    var plane := WorldBoundaryShape3D.new()
    collider(floor_body,plane,Vector3.ZERO)
    add_child(camera)
    var light := DirectionalLight3D.new()
    add_child(light)
    light.rotation_degrees = Vector3(-55, -35, 0)
    var env := Environment.new()
    env.background_mode = Environment.BG_COLOR
    env.background_color = Color("#384452")
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color.WHITE
    env.ambient_light_energy = 0.75
    get_world_3d().environment = env
    camera.far = 16.0
    ground.mesh = PlaneMesh.new()
    ground.mesh.size = Vector2(40,40)
    var shader := Shader.new()
    shader.code = "shader_type spatial; varying vec2 p; void vertex(){p=VERTEX.xz;} void fragment(){float v=mod(floor(p.x*4.0)+floor(p.y*4.0),2.0);v=mix(v,0.5,smoothstep(.03,.16,length(fwidth(p))));ALBEDO=mix(vec3(.13,.17,.20),vec3(.20,.24,.26),v);}"
    var material := ShaderMaterial.new()
    material.shader = shader
    ground.material_override = material
    add_child(ground)
    var ui := VBoxContainer.new()
    var layer := CanvasLayer.new()
    add_child(layer)
    layer.add_child(ui)
    ui.position = Vector2(8,8)
    var buttons := HBoxContainer.new()
    ui.add_child(buttons)
    for action in ["Walk","Run","Pause"]:
        var button := Button.new()
        button.text = action
        button.custom_minimum_size = Vector2(74,44)
        buttons.add_child(button)
        button.pressed.connect(func():
            if action == "Pause":
                running = not running
                button.text = "Pause" if running else "Resume"
            else:
                select(action.to_lower()))
    ui.add_child(readout)
    select("walk")

func collider(parent: Node3D, shape: Shape3D, pos: Vector3) -> void:
    var node := CollisionShape3D.new()
    node.shape = shape
    parent.add_child(node)
    node.position = pos

# Average the lowest rigidly bound vertices of each boot in the neutral idle pose.
func sole(mesh: MeshInstance3D, bone: int) -> Vector3:
    var points: Array[Vector3] = []
    for surface in mesh.mesh.get_surface_count():
        var arrays := mesh.mesh.surface_get_arrays(surface)
        var verts: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
        var weights: PackedFloat32Array = arrays[Mesh.ARRAY_WEIGHTS]
        var indices: PackedInt32Array = arrays[Mesh.ARRAY_BONES]
        var stride := int(indices.size()/verts.size())
        for v in verts.size():
            for j in stride:
                var k := v*stride+j
                if weights[k] > 0.99 and mesh.skin.get_bind_name(indices[k]) == skeleton.get_bone_name(bone):
                    points.append(mesh.skin.get_bind_pose(indices[k]) * verts[v])
    assert(not points.is_empty())
    var pose := skeleton.get_bone_global_pose(bone)
    points.sort_custom(func(a,b): return (pose*a).y < (pose*b).y)
    var sum := Vector3.ZERO
    var n := maxi(1, ceili(points.size()*0.1))
    for i in n:
        sum += points[i]
    return sum/n

func point(i: int) -> Vector3:
    return skeleton.to_global(skeleton.get_bone_global_pose(feet[i])*markers[i])

func select(action: String) -> void:
    mode = action
    clip = "gPlayerAnim_link_normal_%s_free" % mode
    player.play(clip,0)
    duration = player.get_animation(clip).length
    var dz := 0.0
    var count := 0
    thresholds.clear()
    for i in 2:
        var trace: Array[Vector3] = []
        var heights := []
        for k in FRAMES:
            player.seek(duration*k/FRAMES,true)
            var p := point(i)-body.global_position
            heights.append(p.y)
            trace.append(p)
        heights.sort()
        var cutoff: float = heights[FRAMES/4-1]
        thresholds.append(cutoff)
        for k in FRAMES:
            var next := trace[(k+1)%FRAMES]
            if maxf(trace[k].y,next.y) <= cutoff:
                dz += next.z-trace[k].z
                count += 1
    speed = -dz*FRAMES/(duration*count)
    previous.clear()
    distances = [0.0,0.0]
    phase = 0
    sample_time = 0
    grounded_ticks = 0
    previous_phase = -1
    player.seek(0,true)
    readout.text = "%s   %.2f m/s" % [mode.capitalize(),absf(speed)]

func _physics_process(delta: float) -> void:
    if running:
        sample_time += delta
        phase = floori(fmod(sample_time,duration)*FRAMES/duration)
        player.seek(fmod(sample_time,duration),true)
        body.velocity = Vector3(0,-1,speed)
        body.move_and_slide()
        if body.is_on_floor():
            grounded_ticks += 1
        if previous_phase >= 0 and phase < previous_phase:
            readout.text = "%s   %.2f m/s\nLow-sole travel   R %.1f / L %.1f cm" % [mode.capitalize(),absf(speed),distances[0]*100,distances[1]*100]
            print("GROUND_CYCLE ",mode," ",speed," ",distances," floor_ticks ",grounded_ticks)
            distances = [0.0,0.0]
            grounded_ticks = 0
        var current := [point(0),point(1)]
        if not previous.is_empty() and phase >= previous_phase:
            for i in 2:
                var a: Vector3 = previous[i]
                var b: Vector3 = current[i]
                if maxf(a.y,b.y)-body.position.y <= thresholds[i]:
                    distances[i] += Vector2(b.x-a.x,b.z-a.z).length()
        previous = current
        previous_phase = phase
    ground.position.z = floorf(body.position.z)
    var target := body.position + Vector3.UP*0.52
    camera.position = target + Vector3(1.5,0.32,0.85)
    camera.look_at(target)
