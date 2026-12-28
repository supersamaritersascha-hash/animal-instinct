extends SceneTree
const Roster=preload("res://scripts/roster.gd")
var checks=0
var failures=0
func check(ok:bool,what:String):
	checks+=1
	if not ok:
		failures+=1
		push_error(what)
func _initialize():call_deferred("run")
func run():
	seed(737)
	root.size=Vector2i(1280,800)
	Engine.time_scale=12
	var app=load("res://scenes/strategy.tscn").instantiate()
	app.save_path="user://test-operation-"+str(OS.get_process_id())+".save"
	root.add_child(app)
	await process_frame
	var b=app.board
	var m=b.model
	check(app.flow=="home","starts in recruitment menu")
	app.new_team(0)
	app.toggle_lock(0)
	var kept=app.crew[0].duplicate(true)
	app.reroll()
	check(kept==app.crew[0],"locked agent")
	app.toggle_assist()
	for mission in 3:
		if mission:app.promote()
		while app.flow in ["draft","promote"]:
			await process_frame
			await process_frame
			var rect=app.body.get_global_rect()
			print("Layout ",mission," ",rect," viewport ",root.get_visible_rect())
			check(rect.position.x>=0 and rect.position.y>=0 and rect.end.x<=1280 and rect.end.y<=800,"recruitment fits 1280x800")
			check(app.confirm.disabled,"missing picks")
			for i in 4:
				var chosen=app.offers[i][(mission+i)%3]
				check(not app.crew[i].perks.has(chosen),"new option")
				app.pick_perk(i,chosen)
				if app.flow=="promote" and i==1:
					var state=app.picks.duplicate()
					var available=app.offers.duplicate(true)
					app.home();app.restore()
					check(app.picks==state and app.offers==available,"mid-promotion resume")
			check(not app.confirm.disabled,"ready")
			app.advance()
		check(app.flow=="brief","story before battle")
		app.reveal()
		check(app.lines.size()==3,"all chat lines")
		check(not app.save_error,"checkpoint written")
		app.home();app.restore()
		check(app.stage==mission and app.crew.all(func(u):return u.perks.size()==1+2*mission),"correct promotion count")
		app.launch()
		await process_frame
		await process_frame
		check(b.stage==mission and m.stage==mission and app.flow=="battle","launch")
		check(m.units.slice(0,4).all(func(u):return u.hp==u.max_hp and u.ap>=3),"healed squad")
		for btn in app.hud.buttons.values():
			if btn.visible:check(btn.get_global_rect().end.x<=1280 and btn.get_global_rect().end.y<=800,"visible action "+btn.tooltip_text)
		app.pause_menu();app.resume_battle()
		check(app.hud.visible and b.can_process(),"resume")
		if mission==0:
			m.units[0].cell=m.xy(m.caches[0]);await b.interact_action()
			check(m.frag==2 and m.caches.size()==1,"loot")
			for j in range(4,m.units.size()):m.wound(j,100)
		elif mission==1:
			m.units[0].cell=Vector2i(16,10)
			await b.interact_action()
			check(m.hacked,"hack")
			m.units[0].cell=m.xy(m.EXIT)
		else:m.wound(8,100)
		await b.finish_action()
		await process_frame
		check(app.flow=="report" and app.last_result=="victory","mission complete")
	for s in [1,2]:
		app.new_team(s)
		for i in 4:app.pick_perk(i,app.offers[i][0])
		app.advance()
		check(app.crew.all(func(u):return u.perks.size()==1+2*s),"direct entry")
		app.launch()
		for i in 4:m.wound(i,100)
		await b.finish_action()
		check(app.last_result=="defeat","failure")
		app.brief();app.launch()
		check(m.outcome().is_empty(),"retry")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(app.save_path))
	print("Operation checks: ",checks," failures: ",failures)
	quit(1 if failures else 0)
