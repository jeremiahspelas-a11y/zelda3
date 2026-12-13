extends Node3D
# A synthetic, asset-free test level. Do not modify the canonical map or actor.
var noise := FastNoiseLite.new()
var body: RigidBody3D
var region: NavigationRegion3D
var camera: Camera3D
var hud: Label
var elapsed := 0.0
var path_checked := false
var path_ok := false
var physics_ok := false
var path_count := 0
var yaw := 0.0
var dragging := false

func _ready() -> void:
    noise.seed = 31031
    noise.frequency = 0.1
    var mesh := SurfaceTool.new()
    mesh.begin(Mesh.PRIMITIVE_TRIANGLES)
    for x in range(-10, 10):
        for z in range(-10, 10):
            var a := point(x, z)
            var b := point(x+1, z)
            var c := point(x, z+1)
            var d := point(x+1, z+1)
            for v in [a,b,c,b,d,c]:
                mesh.add_vertex(v)
    mesh.generate_normals()
    var ground_mesh := mesh.commit()
    var ground := MeshInstance3D.new()
    ground.mesh = ground_mesh
    var mat := StandardMaterial3D.new()
    mat.albedo_color = Color(0.26, 0.48, 0.25)
    ground.material_override = mat
    region = NavigationRegion3D.new()
    var nav := NavigationMesh.new()
    nav.agent_radius = 0.5
    nav.agent_height = 1.0
    nav.cell_size = 0.25
    nav.cell_height = 0.25
    nav.agent_max_climb = 0.25
    region.navigation_mesh = nav
    add_child(region)
    region.add_child(ground)
    ground.create_trimesh_collision()
    var geometry := NavigationMeshSourceGeometryData3D.new()
    geometry.add_faces(ground_mesh.get_faces(), Transform3D.IDENTITY)
    NavigationServer3D.bake_from_source_geometry_data(nav, geometry)
    region.navigation_mesh = nav
    body = RigidBody3D.new()
    var sphere := SphereMesh.new()
    sphere.radius = 0.4
    sphere.height = 0.8
    var view := MeshInstance3D.new()
    view.mesh = sphere
    var orange := StandardMaterial3D.new()
    orange.albedo_color = Color(0.95, 0.6, 0.15)
    view.material_override = orange
    body.add_child(view)
    var collision := CollisionShape3D.new()
    var shape := SphereShape3D.new()
    shape.radius = 0.4
    collision.shape = shape
    body.add_child(collision)
    body.position = Vector3(0,3,0)
    add_child(body)
    var light := DirectionalLight3D.new()
    light.rotation_degrees = Vector3(-55, -25, 0)
    add_child(light)
    camera = Camera3D.new()
    camera.current = true
    add_child(camera)
    update_camera()
    var layer := CanvasLayer.new()
    add_child(layer)
    hud = Label.new()
    layer.add_child(hud)
    hud.position = Vector2(12,12)
    hud.text = "CP031 · drag to orbit · testing"

func point(x: int, z: int) -> Vector3:
    return Vector3(x, noise.get_noise_2d(x,z)*0.35, z)

func update_camera() -> void:
    camera.position = Vector3(sin(yaw)*15.0, 13, cos(yaw)*15.0)
    camera.look_at(Vector3.ZERO)

func _input(event: InputEvent) -> void:
    if event is InputEventScreenDrag:
        yaw -= event.relative.x * 0.012
        update_camera()
    elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
        dragging = event.pressed
    elif event is InputEventMouseMotion and dragging:
        yaw -= event.relative.x * 0.012
        update_camera()

func _physics_process(delta: float) -> void:
    elapsed += delta
    if not path_checked and elapsed > 0.5:
        var map := region.get_navigation_map()
        var start := NavigationServer3D.map_get_closest_point(map, Vector3(-6,0,-6))
        var finish := NavigationServer3D.map_get_closest_point(map, Vector3(6,0,6))
        var route := NavigationServer3D.map_get_path(map,start,finish,true)
        path_count = route.size()
        path_ok = path_count >= 2 and start.distance_to(finish) > 10.0
        path_checked = true
        if path_ok:
            for p in route:
                var marker := MeshInstance3D.new()
                var ball := SphereMesh.new()
                ball.radius = 0.14
                ball.height = 0.28
                marker.mesh = ball
                marker.position = p + Vector3.UP * 0.2
                add_child(marker)
    if elapsed > 2.0 and not physics_ok:
        physics_ok = body.position.y > -0.2 and body.position.y < 1.2 and abs(body.linear_velocity.y) < 0.5
    if elapsed > 3.0:
        set_physics_process(false)
        hud.text = "CP031 · drag to orbit\nNoise seed: 31031\nNavigation path points: %d\nCollision: %s\nPhysics engine: %s" % [path_count, str(physics_ok), PhysicsServer3D.get_class()]
        print("CP031_RESULT navigation=%s collision=%s path_points=%d physics=%s" % [str(path_ok),str(physics_ok),path_count,PhysicsServer3D.get_class()])
        if DisplayServer.get_name() == "headless":
            get_tree().quit(0 if path_ok and physics_ok else 1)
