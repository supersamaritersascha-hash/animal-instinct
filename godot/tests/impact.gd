extends SceneTree

func _initialize():
	call_deferred("run")

func run():
	var scene=load("res://scenes/terminal.tscn").instantiate()
	root.add_child(scene)
	await process_frame
	var b=scene.get_node("Board")
	for i in 4:
		b.reset()
		b.select_unit(i)
		var m=b.model
		var c=m.neighbors(m.at(i),i)[0]
		var expected=[["swing"],["cut","reverse"],["frag","explosion"],["smoke"]][i]
		if i<2:
			m.units[i].weapon=i
			m.units[4].cell=m.xy(c)
			m.units[4].level=c.z
			m.units[4].hp=40
			m.units[4].waiting=false
			b.refresh_all()
		else:
			b.toggle_mode(expected[0])
		b.command({"cell":c,"target":4 if i<2 else -1,"prop":-1})
		assert(not b.marked.is_empty())
		b.confirm_action()
		var observed={}
		while b.working:
			for e in b.effects:observed[e.kind]=true
			await process_frame
		print("Attack ",i," ",observed)
		for kind in expected:assert(observed.has(kind))
	quit()
