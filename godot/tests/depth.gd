extends SceneTree
const Depth=preload("res://scripts/depth.gd")
const Iso=preload("res://scripts/iso.gd")
var failures=0
var count=0
func check(ok:bool,what:String):
	count+=1
	if not ok:
		failures+=1
		if failures<=5:push_error(what)

func area(patches:Array)->float:
	var sum=0.0
	for p in patches:
		for i in range(2,p.size()):
			sum+=absf((p[i-1]-p[0]).cross(p[i]-p[0]))*.5
	return sum

func _initialize():
	call_deferred("run")

func run():
	var scene=load("res://scenes/terminal.tscn").instantiate()
	root.add_child(scene)
	await process_frame
	var board=scene.get_node("Board")
	var model=board.model
	model.fog_enabled=false
	board.refresh_all()
	var output=[]
	for turn in 4:
		for x in 20:
			for y in 20:
				var ground=Vector3i(x,y,0)
				var level=model.roofs.get(Vector2i(x,y),0)
				var cells=[ground] if level==0 else [Vector3i(x,y,level)]
				if level==2:cells.append(ground)
				for c in cells:
					var pt=board.screen_pos(c)
					var masks=Depth.masks(board.solids,Iso.view_cell(Vector2(x,y),20,turn),pt,34)
					var box=Rect2(pt-Vector2(34,80),Vector2(68,80))
					var pieces=Depth.partition(box,masks)
					check(absf(area(pieces[0])+area(pieces[1])-5440)<.1,"Conservation of area "+str(c))
					var outlines=[]
					for m in masks:
						var poly=[]
						for point in m:poly.append([int(point.x),int(point.y)])
						outlines.append(poly)
					output.append([turn,x,y,c.z,pt.x,pt.y,outlines])
		board.rotate_view(1)
		await process_frame
	if OS.get_cmdline_user_args().size():
		var out=FileAccess.open(OS.get_cmdline_user_args()[0],FileAccess.WRITE)
		out.store_string(JSON.stringify(output))
		out.close()
	var unit=model.units[0]
	unit.cell=Vector2i(5,9)
	board.refresh_all()
	var a=board.actors[0]
	var parts=Depth.partition(Rect2(a.position-Vector2(34,80),Vector2(68,80)),a.masks)
	check(area(parts[1])>0 and area(parts[0])>0,"Partial silhouette behind cargo")
	board.rotate_view(2)
	parts=Depth.partition(Rect2(a.position-Vector2(34,80),Vector2(68,80)),a.masks)
	check(area(parts[1])<.01,"Reversed view faces the actor")
	board.rotate_view(2)
	unit.cell=Vector2i(5,10);unit.level=1
	board.refresh_all()
	check(a.masks.is_empty() and not a.other_floor,"Container top")
	board.set_level()
	check(a.other_floor and a.visible and is_equal_approx(a.modulate.a,.27),"Ghost on other floor")
	check(board.pick(a.position-Vector2(0,20)).get("target",-1)!=0,"No selection through other floor")
	board.set_level()
	unit.cell=Vector2i(3,3);unit.level=0
	board.selected_index=1
	board.refresh_all()
	check(board.room_open(model.rooms[unit.cell]) and not a.other_floor,"Unselected ally keeps room open")
	model.units[1].cell=Vector2i(4,3);model.units[1].level=2
	board.refresh_all()
	check(a.other_floor and not board.actors[1].other_floor,"Selected roof overrides interior")
	board.reset()
	await process_frame
	print("Depth checks: ",count," failures: ",failures)
	quit(1 if failures else 0)
