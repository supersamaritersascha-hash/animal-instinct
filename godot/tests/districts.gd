extends SceneTree
const Roster=preload("res://scripts/roster.gd")
func _initialize():call_deferred("run")
func run():
	Engine.time_scale=20
	var t=load("res://scenes/terminal.tscn").instantiate();root.add_child(t)
	await process_frame
	var b=t.get_node("Board");var m=b.model
	seed(771)
	for s in 3:
		var crew=Roster.recruit()
		for a in crew:
			for level in 1+2*s:a.perks.append(Roster.offers(a).pick_random())
		b.deploy(s,crew,159207,true)
		await process_frame
		assert(m.units.size()==[10,12,9][s])
		for i in m.units.size():
			assert(m.walkable(m.at(i),i))
			var actor=b.actors[i]
			var row=actor.rig[int(actor.view_facing().dot(Vector2.ONE)<-.01)]
			assert(actor.current_frame() in row.get(actor.cover_pose,row.idle))
		for j in 4:
			b.rotate_view(1)
			await process_frame
		if s==1:
			m.units[0].cell=Vector2i(16,10)
			assert(m.interactable(0)==m.TERMINAL)
			assert(m.interact(0).begins_with("Daten"))
			m.units[0].cell=m.xy(m.EXIT)
			assert(m.outcome()=="victory")
			b.reset()
		if s==2:
			assert(m.warning!=m.INVALID and m.units[8].hp==45)
			assert(m.units.all(func(u):return not u.waiting))
		await b.end_turn()
		assert(m.phase=="player" and m.round_no==2)
		if s==2:
			m.wound(8,100)
			assert(m.outcome()=="victory")
		print("Map ",s," enemy turn and objective OK")
	quit()
