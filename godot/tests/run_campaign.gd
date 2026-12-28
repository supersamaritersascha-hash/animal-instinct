extends SceneTree
# Select legal actions via the actual battle controller. The pilot knows
# enemy positions for navigation only. No injected damage or teleportation.
func _initialize():call_deferred("run")
func run():
	seed(737)
	root.size=Vector2i(1280,800)
	Engine.time_scale=24
	var app=load("res://scenes/strategy.tscn").instantiate()
	app.save_path="user://pilot-"+str(OS.get_process_id())+".save"
	root.add_child(app)
	await process_frame
	app.new_team(0)
	app.toggle_assist()
	for i in 4:
		app.crew[i]={"kind":[6,2,0,3][i],"weapon":[3,5,4,8][i],"kit":i,"perks":[]}
	app.roll()
	var b=app.board
	var m=b.model
	for s in 3:
		if s:app.promote()
		app.code=712+s
		while app.flow in ["draft","promote"]:
			for i in 4:app.pick_perk(i,app.offers[i][1])
			app.advance()
		app.launch()
		m.rng.seed=123
		var actions=0
		while app.flow=="battle" and actions<180:
			if b.working:
				await process_frame
				continue
			actions+=1
			var i=-1
			for k in 4:
				if m.units[k].hp>0 and m.units[k].ap>0:
					i=k;break
			if i<0:
				print("Stage ",s," round ",m.round_no," HP ",m.units.map(func(u):return u.hp)," hack ",m.hacked)
				await b.end_turn()
				continue
			b.select_unit(i)
			var u=m.units[i]
			if s==1 and m.interactable(i)==m.TERMINAL:
				await b.interact_action()
				continue
			var best=-1
			var score=-1
			var near=-1
			var d=INF
			for j in range(4,m.units.size()):
				if m.units[j].hp<=0:continue
				var distance=m.dist(m.at(i),m.at(j))
				if distance<d:
					d=distance;near=j
				var q=m.attack_plan(i,j)
				if q.has("error"):continue
				var value=q.chance+100*int(s==2 and j==8)
				if value>score:
					best=j;score=value
			if best>=0:
				b.command({"cell":m.at(best),"target":best,"prop":-1})
				await b.confirm_action()
				continue
			if not u.ammo:
				await b.reload_action()
				continue
			var route=[]
			if s==1:route=m.path_to(i,m.EXIT if m.hacked else m.TERMINAL,true)
			if route.is_empty() and near>=0:route=m.path_to(i,m.at(near),true)
			if route.is_empty():
				await b.watch_action()
			else:
				await b.walk(route.slice(0,mini(m.pace(i),route.size())))
		print("Mission ",s+1," ",app.last_result," after ",actions," actions")
		if app.flow!="report" or app.last_result!="victory":
			quit(1);return
	DirAccess.remove_absolute(ProjectSettings.globalize_path(app.save_path))
	quit()
