extends SceneTree
# Native registration gate only. No rendering, no claim of Web compatibility.
func _initialize() -> void:
    var required := []
    for arg in OS.get_cmdline_user_args():
        required.append(arg)
    if required.is_empty():
        required = ["Terrain3D", "Terrain3DData", "EffekseerEmitter3D", "EffekseerEffect", "VoxelTerrain", "VoxelGeneratorFlat", "VoxelBuffer"]
    var missing := []
    for type in required:
        if not ClassDB.class_exists(type):
            missing.append(type)
    print("CP032_CLASSES missing=", missing)
    quit(0 if missing.is_empty() else 1)
