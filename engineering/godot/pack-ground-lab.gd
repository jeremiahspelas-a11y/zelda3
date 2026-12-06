extends SceneTree
var pack := PCKPacker.new()
func _initialize() -> void:
    var args := OS.get_cmdline_user_args()
    if args.size()!=2 or pack.pck_start(args[1]) != OK:
        quit(1)
        return
    if not copy_folder("res://"):
        quit(1)
        return
    for name in ["ground-lab.gd","ground-lab.tscn"]:
        var target: String = "res://main.tscn" if name == "ground-lab.tscn" else "res://"+name
        if pack.add_file(target,args[0].path_join(name)) != OK:
            quit(1)
            return
    quit(pack.flush())

func copy_folder(path: String) -> bool:
    var dir := DirAccess.open(path)
    dir.include_hidden = true
    for file in dir.get_files():
        var target := path.path_join(file)
        if target == "res://main.tscn.remap":
            continue
        if pack.add_file(target,target)!=OK:
            return false
    for sub in dir.get_directories():
        if not copy_folder(path.path_join(sub)):
            return false
    return true
