extends SceneTree
const Model = preload("res://scripts/grid_model.gd")
const Iso = preload("res://scripts/iso.gd")

var checked = 0
func check(condition: bool, message: String) -> void:
	checked += 1
	if not condition:
		push_error("TEST FAILED: " + message)
		quit(1)
		assert(condition,message)

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	var model = Model.new()
	model.load_terminal()
	check(model.size==20,"20×20 map")
	check(model.units.size()==10,"4 agents + 6 enemies")
	check(model.props.size()==model.map_data.cargo.size()+model.map_data.lights.size()+model.map_data.buildings.size(),"all props")
	for i in model.units.size():
		var unit = model.units[i]
		check(model.in_bounds(unit.cell),"unit in bounds")
	for turn in 4:
		for x in 20:
			for y in 20:
				var p=Vector2(x,y)
				check(Iso.unproject(Iso.project(p,20,turn),20,turn).is_equal_approx(p),"round trip")
	for agent in 4:
		var starts: Vector2i=model.units[agent].cell
		var reached=0
		for x in 20:
			for y in 20:
				var target=Vector2i(x,y)
				var path=model.path_to(agent,target)
				if not path.is_empty():
					reached+=1
					check(path.back()==target,"path reaches target")
					var previous=starts
					for entry in path:
						check(model.walkable(entry,agent),"no blocked tile")
						check(abs(entry.x-previous.x)+abs(entry.y-previous.y)==1,"one orthogonal step")
						previous=entry
		check(reached>100,"map has usable routes")
		check(model.path_to(agent,model.units[4].cell).is_empty(),"enemy is obstacle")
	var scene=load("res://scenes/terminal.tscn").instantiate()
	root.add_child(scene)
	await process_frame
	var board=scene.get_node("Board")
	check(board.actors.size()==10,"actors instantiated")
	check(board.props.size()==model.props.size(),"props instantiated")
	var cells=board.model.units.duplicate(true)
	for i in 4:
		board.rotate_view(1)
		check(board.model.units==cells,"rotation doesn't mutate world")
		for a in board.actors:
			check(a.position.is_equal_approx(Iso.project(a.world_cell,20,board.turn)),"actor reprojected")
	check(board.turn==0,"four rotations restore")
	board.select_unit(1)
	check(board.selected_index==1,"select other agent")
	board.select_unit(4)
	check(board.selected_index==1,"enemy inspection doesn't change actor")
	board.select_unit(0)
	var from: Vector2i=board.model.units[0].cell
	var target=from+Vector2i.RIGHT
	if not board.model.walkable(target):
		target=from+Vector2i.DOWN
	var path=board.model.path_to(0,target)
	check(path.size()==1,"adjacent move valid")
	await board.walk(path)
	check(board.model.units[0].cell==target,"actual animation updates model")
	check(board.actors[0].world_cell.is_equal_approx(Vector2(target)),"actual animation updates render")
	board.reset()
	check(board.model.units[0].cell==from,"reset restores map")
	print("PASS: ",checked," assertions; projection, BFS, live scene, selection, movement, reset.")
	quit()
