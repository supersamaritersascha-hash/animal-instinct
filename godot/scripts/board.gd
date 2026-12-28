extends Node2D
signal unit_selected(index: int)
signal route_changed(description: String)
signal moving_changed(active: bool)
signal view_changed(angle: int)
const Grid = preload("res://scripts/grid_model.gd")
const Iso = preload("res://scripts/iso.gd")
const ACTOR = preload("res://scenes/actor.tscn")
const PROP = preload("res://scenes/prop.tscn")
const FONT = preload("res://assets/BarlowCondensed_700Bold.ttf")
const Art = preload("res://scripts/visual_assets.gd")
var model = Grid.new()
var turn = 0
var selected_index = 0
var inspect_index = -1
var hover = Vector2i(-1,-1)
var route: Array[Vector2i] = []
var working = false
var actors: Array = []
var props: Array = []
var zoom_tween: Tween

@onready var camera: Camera2D = $Camera2D
@onready var props_root: Node2D = $Props
@onready var actors_root: Node2D = $Actors

func _ready() -> void:
	reset()
	get_viewport().size_changed.connect(func(): fit_map() if not working else null)

func reset() -> void:
	if working:
		return
	for p in props_root.get_children():
		props_root.remove_child(p)
		p.queue_free()
	for a in actors_root.get_children():
		actors_root.remove_child(a)
		a.queue_free()
	actors.clear()
	props.clear()
	model.load_terminal()
	turn = 0
	view_changed.emit(0)
	hover = Vector2i(-1,-1)
	route.clear()
	for p in model.props:
		var item = PROP.instantiate()
		props_root.add_child(item)
		item.configure(p,model.size,turn)
		props.append(item)
	for data in model.units:
		var actor = ACTOR.instantiate()
		actors_root.add_child(actor)
		actor.configure(data,model.size)
		actors.append(actor)
	select_unit(0)
	fit_map()
	queue_redraw()

func select_unit(index: int) -> void:
	if working or index<0 or index>=actors.size():
		return
	inspect_index = index
	if model.units[index].ally:
		selected_index = index
		for i in actors.size():
			actors[i].selected = i==index
		unit_selected.emit(index)
		route_changed.emit("Feld wählen, um einen Weg anzuzeigen.")
	else:
		unit_selected.emit(index)
		route_changed.emit("Syndikat · Gegner stehen in dieser Testszene noch still.")
	route.clear()
	queue_redraw()

func fit_map() -> void:
	var vp = get_viewport_rect().size
	var k = clampf(minf((vp.x-48)/(model.size*112.0),(vp.y-190)/(model.size*48.0+110)),0.24,1.3)
	camera.zoom = Vector2.ONE*k
	camera.position = Vector2(0,-45)
	refresh_occlusion()
	queue_redraw()

func focus_selected() -> void:
	camera.zoom = Vector2.ONE*maxf(0.90,camera.zoom.x)
	camera.position = actors[selected_index].position-Vector2(0,55)
	queue_redraw()

func rotate_view(step: int) -> void:
	if working:
		return
	# Preserve the ground point at the centre of the screen when rotating.
	var world_anchor = Iso.unproject(camera.position, model.size,turn)
	turn = posmod(turn+step,4)
	view_changed.emit(turn*90)
	for p in props:
		p.view_turn = turn
		p.update_projection()
	for actor in actors:
		actor.view_turn = turn
		actor.update_projection()
	camera.position = Iso.project(world_anchor,model.size,turn)
	refresh_occlusion()
	hover = Vector2i(-1,-1)
	route.clear()
	route_changed.emit("Ansicht %d° · Weltkoordinaten unverändert." % (turn*90))
	queue_redraw()

func zoom_at(factor: float, point: Vector2) -> void:
	var before: Vector2 = get_canvas_transform().affine_inverse()*point
	var z = clampf(camera.zoom.x*factor,0.26,2.1)
	camera.zoom = Vector2.ONE*z
	camera.force_update_scroll()
	var after: Vector2 = get_canvas_transform().affine_inverse()*point
	camera.position += before-after
	queue_redraw()

func cell_at(world: Vector2) -> Vector2i:
	var f = Iso.unproject(world,model.size,turn)
	return Vector2i(roundi(f.x),roundi(f.y))

func preview(cell: Vector2i) -> void:
	if working or cell==hover:
		return
	hover = cell
	route = model.path_to(selected_index,cell)
	if not model.in_bounds(cell):
		route_changed.emit("Feld wählen.")
	elif not route.is_empty():
		route_changed.emit("%d Schritte · klicken zum Laufen" % route.size())
	elif model.occupant(cell)>=0:
		route_changed.emit("Figur · klicken zum Auswählen")
	elif model.fixed_blocked.has(cell):
		route_changed.emit("Hindernis · nur Bodenbewegung im Prototyp")
	else:
		route_changed.emit("Kein erreichbarer Weg")
	queue_redraw()

func actor_at(world: Vector2) -> int:
	# A click on a portrait or legs selects the visibly frontmost actor.
	var best = -1
	var depth = -10000
	for i in actors.size():
		var a = actors[i]
		var local = world-a.position
		if a.hit_test(world) and a.z_index>depth:
			var hidden=false
			for prop in props:
				if prop.is_structure() and prop.z_index>a.z_index and prop.covers_screen_point(world):
					hidden=true
					break
			if hidden: continue
			best = i
			depth = a.z_index
	return best

func click_world(world: Vector2) -> void:
	if working:
		return
	var actor_index = actor_at(world)
	if actor_index>=0:
		select_unit(actor_index)
		return
	var cell = cell_at(world)
	var target = model.occupant(cell)
	if target>=0:
		select_unit(target)
		return
	var path = model.path_to(selected_index,cell)
	if not path.is_empty():
		walk(path)

func walk(path: Array[Vector2i]) -> void:
	if working or path.is_empty():
		return
	working = true
	moving_changed.emit(true)
	var actor = actors[selected_index]
	actor.moving = true
	actor.walk_phase = 0.0
	var steps_done = 0
	route = path.duplicate()
	route_changed.emit("Bewegung läuft …")
	for cell in path:
		var start: Vector2 = Vector2(model.units[selected_index].cell)
		if not model.step(selected_index,cell):
			break
		actor.facing_world = Vector2(cell)-start
		var tween = create_tween().set_trans(Tween.TRANS_LINEAR)
		tween.tween_method(func(p: Vector2):
			actor.world_cell = p
			actor.walk_phase = (steps_done+start.distance_to(p))*PI
			actor.update_projection()
			refresh_occlusion(),start,Vector2(cell),0.185)
		await tween.finished
		steps_done+=1
		route.pop_front()
		queue_redraw()
	actor.moving = false
	refresh_occlusion()
	working = false
	hover = Vector2i(-1,-1)
	moving_changed.emit(false)
	unit_selected.emit(selected_index)
	route_changed.emit("Position erreicht · weitere Bewegung möglich")
	queue_redraw()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		if Input.is_mouse_button_pressed(MOUSE_BUTTON_MIDDLE) or Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
			camera.position -= event.relative/camera.zoom
			hover=Vector2i(-1,-1)
			route.clear()
			queue_redraw()
		else:
			preview(cell_at(get_global_mouse_position()))
	if event is InputEventMouseButton and event.pressed:
		if event.button_index==MOUSE_BUTTON_WHEEL_UP:
			zoom_at(1.13,event.position)
			get_viewport().set_input_as_handled()
		elif event.button_index==MOUSE_BUTTON_WHEEL_DOWN:
			zoom_at(1.0/1.13,event.position)
			get_viewport().set_input_as_handled()
		elif event.button_index==MOUSE_BUTTON_LEFT:
			click_world(get_global_mouse_position())
			get_viewport().set_input_as_handled()
	if event is InputEventKey and event.pressed and not event.echo:
		match event.physical_keycode:
			KEY_A: rotate_view(-1)
			KEY_D: rotate_view(1)
			KEY_HOME: fit_map()
			KEY_F: focus_selected()
			KEY_1,KEY_2,KEY_3,KEY_4: select_unit(event.physical_keycode-KEY_1)
			KEY_R: reset()
		get_viewport().set_input_as_handled()

func refresh_occlusion() -> void:
	for prop in props:
		if prop.is_structure() or not prop.visible:
			continue
		var opacity = 1.0
		var extent: Vector2i = prop.item.extent
		var span = float(extent.x+extent.y)*27.0
		for actor in actors:
			var distance_y = prop.position.y-actor.position.y
			if distance_y>0 and distance_y<(208.0 if prop.item.kind==14 else 112.0 if prop.item.kind==5 else span*.5+44.0) and absf(actor.position.x-prop.position.x)<span:
				opacity=0.26 if prop.item.kind==5 else 0.6
				break
		prop.set_front_transparency(opacity)

func outline(p: PackedVector2Array, col: Color,width: float=1.0) -> void:
	p.append(p[0])
	draw_polyline(p,col,width,true)

func _draw() -> void:
	if model.size==0:
		return
	# Exact original ground rendering including hazard stripes, asphalt wear,
	# light pools and map markings. Routes remain a live Godot overlay.
	var g=Art.ground_frame(turn)
	draw_texture_rect(Art.texture(g.file),Rect2(float(g.dx),float(g.dy),float(g.w),float(g.h)),false)
	if model.in_bounds(hover):
		var p = Iso.project(Vector2(hover),model.size,turn)
		var good = not route.is_empty()
		var tint = Color("#58fbd8") if good else Color("#ffb75a")
		draw_colored_polygon(Iso.diamond(p,.92),Color(tint.r,tint.g,tint.b,.2))
		outline(Iso.diamond(p,.92),tint,2)
	for cell in route:
		var p = Iso.project(Vector2(cell),model.size,turn)
		draw_colored_polygon(Iso.diamond(p,.95),Color(.14,.92,.79,.22))
		outline(Iso.diamond(p,.91),Color(.38,1,.87,.7),1.3)
		draw_circle(p,3,Color("#b2fff0"))
