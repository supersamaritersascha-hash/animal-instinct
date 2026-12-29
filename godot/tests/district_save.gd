extends SceneTree
func _initialize():call_deferred("run")
func run():
	var app=load("res://scenes/strategy.tscn").instantiate()
	app.save_path="user://district-test-%d.save"%OS.get_process_id()
	root.add_child(app)
	var b=app.board
	await process_frame
	for area in ["hall","park","dock","neon"]:
		app.new_team(int(area=="neon"),area if area!="neon" else "dock")
		app.code=481902
		await process_frame
		await process_frame
		assert(root.get_visible_rect().encloses(app.body.get_global_rect()))
		for i in 4:app.pick_perk(i,app.offers[i][0])
		app.advance()
		app.launch()
		var original=b.model.map_data.duplicate(true)
		assert(b.model.area==area)
		for j in 4:
			b.rotate_view(1)
			await process_frame
			for p in b.props:
				if p.item.kind!=11:assert(p.visual!=null)
				else:assert(p.Art.interior_frame(p.item.art_id,b.turn)!=null)
		b.reset()
		assert(original==b.model.map_data)
		app.home()
		await process_frame
		app.restore()
		assert(app.code==481902 and app.flow=="brief")
		app.launch()
		assert(b.model.area==area and original==b.model.map_data)
		print(area," rotations, restart and checkpoint OK")
		app.home()
	DirAccess.remove_absolute(ProjectSettings.globalize_path(app.save_path))
	b.music.stop()
	app.queue_free()
	for k in 6:await process_frame
	quit()
