extends Node
func _ready():
    print("GODOT_PROBE_READY")
func _input(event):
    if event is InputEventScreenTouch and event.pressed:
        print("GODOT_PROBE_TOUCH")
