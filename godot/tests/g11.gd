extends SceneTree
const Roster=preload("res://scripts/roster.gd")
var checks=0
var failures=0
func check(ok:bool,msg:String):
	checks+=1
	if not ok:
		push_error(msg);failures+=1
func _initialize():call_deferred("run")
func run():
	seed(110)
	Engine.time_scale=5
	var app=load("res://scenes/strategy.tscn").instantiate()
	app.save_path="user://g11-test-"+str(OS.get_process_id())+".save"
	root.add_child(app)
	app.new_team(0)
	var b=app.board
	var m=b.model
	check(app.offers.filter(func(group):return group[0]>=182).size()>=2,"active draft")
	for i in 4:app.pick_perk(i,app.offers[i][0])
	app.advance();app.home();app.restore()
	check(app.crew.filter(func(agent):return agent.perks[0]==182+agent.kind).size()>=2,"saved skills")
	app.launch()
	for id in 17:
		var clip=b.voices.clip(id)
		check(clip.data.size()>6000 and clip.data.count(0)<clip.data.size()/2,"audible pcm")
	for k in 8:
		var team=[]
		for j in 4:
			var kind=(k+j)%8
			team.append({"kind":kind,"weapon":9 if j==0 else j,"kit":j,"perks":[182+kind]})
		b.deploy(0,team,0,false)
		var a=m.at(0)
		var free=[]
		for candidate in m.neighbors(a,0):
			if candidate.z==0 and m.dist(a,candidate)==1:free.append(candidate)
		var enemy=free[0]
		m.units[4].cell=m.xy(enemy)
		m.units[4].waiting=false
		m.units[4].hp=10
		b.refresh_all()
		var landing=a
		for tile in m.area_tiles(enemy):
			if tile!=a and m.walkable(tile) and m.obstruction(a,tile).is_empty():
				landing=tile;break
		check(landing!=a,"landing")
		for r in 4:
			b.rotate_view(1)
			check(b.actors[0].facing_world==Vector2(enemy.x-a.x,enemy.y-a.y),"turn preserves facing")
		b.toggle_mode("power")
		var aim=enemy if k in [1,3,5] else a if k in [2,7] else landing
		var p={"cell":aim,"target":m.occupant(aim),"prop":-1}
		b.command(p)
		check(not b.marked.is_empty(),"select "+str(k)+" "+str(b.plan_for(p)))
		await b.confirm_action()
		check(m.units[0].ap==1 and m.units[0].spent,"cost "+str(k))
		check(m.power_plan(0,aim,p.target).has("error"),"no repeat")
		match k:
			0,6:check(m.at(0)==landing and m.units[4].hp<10,"impact")
			1:check(m.units[4].bleed==2,"shark")
			2:check(m.units[0].barrier==4,"hippo")
			3:check(m.units[4].stun,"croc")
			4:check(m.smoke.has(a) and not b.overlay.clouds.is_empty(),"smoke")
			5:check(m.units[4].pin==1,"flash")
			7:check(m.units[4].marked,"howl")
		print("Power ",k," complete")
	b.reset()
	var a=m.at(0)
	var f=m.neighbors(a,0)[0]
	m.units[4].cell=m.xy(f);m.units[4].level=f.z
	b.refresh_all()
	b.command({"cell":f,"target":4,"prop":-1})
	await b.confirm_action()
	check(not m.fire.is_empty(),"fire")
	check(not b.overlay.clouds.is_empty(),"flames")
	b.reset()
	m.memory.clear()
	m.memory[4]={"pos":Vector3i(6,7,0),"round":m.round_no}
	for j in range(4,m.units.size()):m.units[j].cell=Vector2i(19,0)
	b.refresh_all()
	check(b.actors[0].facing_world==Vector2(6-a.x,7-a.y),"last contact only")
	DirAccess.remove_absolute(ProjectSettings.globalize_path(app.save_path))
	print("G11 checks ",checks," failures ",failures)
	quit(1 if failures else 0)
