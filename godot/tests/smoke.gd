extends SceneTree
const Model = preload("res://scripts/grid_model.gd")
const Iso = preload("res://scripts/iso.gd")
const Art = preload("res://scripts/visual_assets.gd")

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
	var visual = Art.manifest()
	check(visual.source=="HTML 0.8.1","source rendering provenance")
	check(visual.ground.size()==4 and visual.props.size()==4,"four original angles")
	for t in 4:
		var g=Art.ground_frame(t)
		check(Art.texture(g.file).get_size()==Vector2(float(g.w),float(g.h)),"ground texture present")
		check(visual.props[t].size()==model.props.size(),"scenery mapping")
		for f in visual.props[t]:
			if f==null: continue
			check(Rect2(Vector2.ZERO,Art.texture(f.page).get_size()).encloses(Art.region(f)),"prop region within atlas")
	for kind in 8:
		for back in [false,true]:
			for moving in [false,true]:
				var count=12 if moving else 4
				for frame in count:
					var f=Art.actor_frame(kind,back,moving,frame)
					check(Rect2(Vector2.ZERO,Art.texture(f.page).get_size()).encloses(Art.region(f)),"actor frame within atlas")
					check(Art.destination(f,2).size.x>0 and Art.destination(f,2).size.y>0,"actor frame geometry")
	print("PASS: ",checked," assertions; original map, projection and visual atlas integrity.")
	quit()
