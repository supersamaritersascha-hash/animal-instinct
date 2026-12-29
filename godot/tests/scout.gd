extends SceneTree
func _initialize():call_deferred("run")
func run():
	var app=load("res://scenes/strategy.tscn").instantiate()
	app.save_path="user://scout-check-"+str(OS.get_process_id())+".save"
	root.add_child(app)
	await process_frame
	var b=app.board
	var m=b.model
	assert(b.music.get_parent()==app and b.music.can_process() and b.music.playing and not b.music.stream_paused)
	app.music_control.pressed.emit()
	assert(not b.music_on and b.music.stream_paused and b.ui_clips.has("click"))
	app.menu_music()
	assert(b.music_on)
	app.new_team(0)
	for i in 4:app.pick_perk(i,app.offers[i][1])
	app.crew[0].kit=4
	app.advance()
	app.launch()
	var c=m.at(0)
	var n=m.neighbors(c,0)[0]
	b.toggle_mode("kit")
	b.command({"cell":n,"target":-1,"prop":-1})
	var charges=m.units[0].uses
	b.confirm_action()
	await process_frame
	assert(b.effects.back().kind=="drone" and b.effects.back().radius==m.scan_radius(0))
	while b.working:await process_frame
	assert(m.scans.has(n) and b.ui_clips.has("scan"))
	assert(m.units[0].uses==charges-1)
	for cell in m.scans:assert(m.dist(n,cell)<=m.scan_radius(0))
	for turn in 4:
		b.rotate_view(1)
		b.actors[0].stance([{"dir":Vector2i.RIGHT,"value":22},{"dir":Vector2i.UP,"value":40}])
		assert(b.actors[0].cover_pose in ["left","right"])
	app.pause_menu()
	assert(b.music.can_process() and b.music.playing and not b.music.stream_paused)
	DirAccess.remove_absolute(ProjectSettings.globalize_path(app.save_path))
	print("Menu, scout flight, radius, charges and four cover views OK")
	quit()
