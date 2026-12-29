extends SceneTree
var checks=0
var failures=0
var clicks=0
func check(ok:bool,msg:String):
	checks+=1
	if not ok:
		push_error(msg)
		failures+=1
func _initialize():call_deferred("run")
func hover(point:Vector2):
	var event=InputEventMouseMotion.new()
	event.position=point
	event.global_position=point
	root.push_input(event,true)
	await process_frame
func run():
	seed(35)
	root.size=Vector2i(1280,800)
	var app=load("res://scenes/strategy.tscn").instantiate()
	app.save_path="user://presentation-"+str(OS.get_process_id())+".save"
	root.add_child(app)
	app.new_team(0)
	await process_frame
	await process_frame
	for i in 4:
		var card=app.body.find_child("Agent%d"%i,true,false)
		var portrait=card.get_node("Portrait").get_global_rect()
		for j in 3:
			var btn=card.get_node("Perk%d"%j)
			var box=btn.get_global_rect()
			check(not portrait.intersects(box),"portrait clear")
			check(card.get_global_rect().encloses(box),"perk fits")
			await hover(box.get_center())
			check(btn.is_hovered(),"hover")
			check(card.get_node("Effect").text==app.Roster.library().rules[app.offers[i][j]][1],"hover text")
			await hover(Vector2(10,10))
			check(card.get_node("Effect").text=="","exit")
	for i in 4:
		app.body.find_child("Agent%d"%i,true,false).get_node("Perk0").pressed.emit()
	check(not app.confirm.disabled,"four picks")
	var b=app.board
	var m=b.model
	app.advance()
	app.launch()
	b.dry_fired.connect(func():clicks+=1)
	m.units[0].weapon=3;m.units[0].ammo=0;m.fog_enabled=false
	b.refresh_all()
	var p={"cell":m.at(4),"target":4,"prop":-1}
	b.update_preview(p)
	check(clicks==0,"no sound on hover")
	b.command(p)
	b.target_or_confirm()
	check(clicks==2 and b.click_stream.data.size()==8820,"two attempts")
	check(m.units[0].ap==2 and m.units[0].ammo==0,"empty trigger is free")
	var enemy=b.actors[4]
	m.wound(4,100);b.refresh_all()
	check(enemy.falling and enemy.visible,"visible fall")
	await b.finish_action()
	check(not enemy.visible and not enemy.falling,"fall complete")
	for stage in [1,2]:
		b.deploy(stage,app.crew,13,false)
		if stage==2:
			var boss=b.actors[8]
			boss.idle_phase=0
			var start=boss.current_frame()
			boss.idle_phase=.25
			check(boss.current_frame()!=start,"idle changes")
			boss.action="attack";boss.action_progress=.45
			check(boss.muzzle_location(0).distance_to(boss.muzzle_location(1))>30,"independent firearms")
			boss.action=""
			m.warning=Vector3i(10,10,0)
		for direction in 4:
			b.rotate_view(1)
			check(b.floor_zone.size()>0,"ground zone")
			for tile in b.floor_zone:
				check(tile.danger==(stage==2),"zone color")
		if stage==2:
			var xy=m.roofs.keys()[0]
			m.warning=Vector3i(xy.x,xy.y,m.roofs[xy])
			b.refresh_all()
			check(b.floor_zone.is_empty(),"no roof painted on ground")
			check(b.props.any(func(prop):return prop.zone.size()>0),"roof supports zone")
			m.warning=m.INVALID
			b.refresh_all()
			check(b.props.all(func(prop):return prop.zone.is_empty()),"warning gone")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(app.save_path))
	print("Presentation checks ",checks," failures ",failures)
	quit(1 if failures else 0)
