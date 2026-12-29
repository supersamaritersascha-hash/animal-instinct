extends SceneTree

var out=OS.get_environment("REVIEW_OUT")
var rendered=DisplayServer.get_name()!="headless"
var frame=0
var marks=[]

func _initialize():
	call_deferred("run")

func wait_frames(n):
	for k in n:
		await process_frame
		frame+=1

func snap(label):
	if rendered:
		await RenderingServer.frame_post_draw
		var img=root.get_texture().get_image()
		if img==null or img.save_png(out.path_join(label+".png"))!=OK:
			push_error("Missing image "+label)
			quit(1)

func run():
	seed(112)
	var scene=load("res://scenes/terminal.tscn").instantiate()
	root.add_child(scene)
	var b=scene.get_node("Board")
	await wait_frames(12)
	b.focus_selected()
	for turn in 4:
		await wait_frames(12)
		await snap("view-%03d"%(90*turn))
		b.rotate_view(1)
	b.music.stop()
	await wait_frames(12)
	var labels=["bat","katana","frag","smoke","shot","drone"]
	var expected=[["swing"],["cut","reverse"],["frag","explosion"],["smoke"],["shot"],["drone"]]
	for i in labels.size():
		b.reset()
		var agent=[0,1,2,3,2,0][i]
		b.select_unit(agent)
		var m=b.model
		m.rng.seed=1234
		var c=m.neighbors(m.at(agent),agent)[0]
		var enemy=-1
		if i<2 or i==4:
			enemy=4
			m.units[agent].weapon=agent
			m.units[4].cell=m.xy(c)
			m.units[4].level=c.z
			m.units[4].hp=40
			m.units[4].waiting=false
			b.refresh_all()
		elif i==5:
			m.units[agent].kit=4
			m.units[agent].uses=2
			b.toggle_mode("kit")
		else:
			b.toggle_mode(labels[i])
		b.focus_selected()
		b.command({"cell":c,"target":enemy,"prop":-1})
		await wait_frames(10)
		var start=frame
		var seen={}
		b.confirm_action()
		while b.working and frame-start<300:
			for e in b.effects:
				var delay={"frag":.32,"smoke":.32,"drone":1.1,"explosion":.14,"shot":.01}.get(e.kind,.06)
				if e.kind in expected[i] and not seen.has(e.kind) and e.age>=delay:
					seen[e.kind]=true
					await snap(e.kind)
			await wait_frames(1)
		await wait_frames(21)
		print(labels[i]," ",start," ",frame," ",seen)
		if b.working or seen.size()!=expected[i].size():
			push_error("Incomplete attack "+labels[i])
			quit(1)
			return
		marks.append([labels[i],start,frame])
	var squad=[]
	for j in 4:squad.append({"kind":j,"weapon":6,"kit":j,"perks":[182+j]})
	b.deploy(2,squad,0,false)
	var m=b.model
	var hud=scene.get_node("HUD")
	for key in ["compact","magnum","light","medium","heavy"]:
		assert(b.sample(key).get_length()>.25)
	var rail=b.rails.filter(func(r):return r.cell.x==7 and r.cell.y==13)[0]
	m.units[0].cell=m.xy(rail.cell)
	m.units[0].level=rail.cell.z
	b.refresh_all()
	assert(hud.buttons.power.visible and hud.captions.power.text=="Beben")
	hud.buttons.power.pressed.emit()
	assert(b.mode=="power")
	b.cancel_aim()
	for angle in 4:
		b.focus_selected()
		b.camera.zoom=Vector2.ONE*2.15
		await wait_frames(11)
		print("Rail ",angle," ",rail.layer.visible," ",rail.cell)
		assert(rail.layer.visible==(angle<2))
		if rail.layer.visible:assert(rail.layer.z_index>b.actors[0].z_index)
		await snap("rail-%03d"%(90*angle))
		b.rotate_view(1)
	b.deploy(2,squad,0,false)
	m.rng.seed=1234
	var enemy=m.at(8)
	var aim=m.at(0)
	for x in m.size:
		for y in m.size:
			var spot=Vector3i(x,y,0)
			if not m.walkable(spot,0) or m.dist(spot,enemy)<3 or m.dist(spot,enemy)>5:continue
			if not m.obstruction(spot,enemy).is_empty() or not m.obstruction(enemy,spot).is_empty():continue
			if abs(b.screen_pos(spot).x-b.screen_pos(enemy).x)<160:continue
			aim=spot
			break
		if aim!=m.at(0):break
	m.units[0].cell=m.xy(aim)
	b.refresh_all()
	b.focus_selected()
	b.camera.zoom=Vector2.ONE*1.65
	b.camera.position=(b.screen_pos(aim)+b.screen_pos(enemy))*.5
	await wait_frames(10)
	m.dodge_round=m.round_no # Keep Mantis in the same sight line for the return shots.
	assert(not b.rails.any(func(r):return r.layer.visible))
	var burst_start=frame
	var shots=0
	b.command({"cell":enemy,"target":8,"prop":-1})
	b.confirm_action()
	while b.working and frame-burst_start<200:
		for e in b.effects:
			if e.kind=="shot" and not e.has("recorded"):
				e.recorded=true
				shots+=1
				await snap("compact-%d"%shots)
		await wait_frames(1)
	print("MP shots ",shots," from ",aim," to ",enemy)
	assert(shots==2)
	await wait_frames(18)
	marks.append(["smg",burst_start,frame])
	m.warning=preload("res://scripts/battle_model.gd").INVALID
	for pattern in 2:
		m.pattern=pattern
		var mark=frame
		b.boss_action()
		var captured=false
		for k in 54:
			if not captured and b.effects.any(func(e):return e.kind=="shot"):
				captured=true
				await snap("mantis-%d"%pattern)
			await wait_frames(1)
		print("Boss ",pattern," ",captured)
		assert(captured)
		marks.append(["crossfire" if pattern==0 else "revolver",mark,frame])
	for damage in [1,3,5]:
		var mark=frame
		m.wound(2,damage,"Probe")
		await wait_frames(20)
		marks.append(["hurt-%d"%damage,mark,frame])
	# Map plates use the live board with fog disabled for inspection only.
	for area in ["dock","neon","hall","park"]:
		for code in [207711,481902]:
			b.deploy(1 if area=="neon" else 0,squad,code,false,area)
			m.fog_enabled=false
			b.refresh_all()
			hud.hide()
			b.camera.position=Vector2.ZERO
			b.camera.zoom=Vector2.ONE*(1220.0/(112*m.size))
			await wait_frames(8)
			await snap("%s-%d"%[area,code])
			if code==207711:
				var point=Vector2(9,9)
				if area=="neon":point=Vector2(8,10)
				for block in m.map_data.blocks:
					if block[0] in ["loading","packing","slide","swing","plaza"]:
						point=Vector2(block[1]+2,block[2]+2)
				b.camera.position=preload("res://scripts/iso.gd").project(point,m.size,0)
				b.camera.zoom=Vector2.ONE*1.27
				await wait_frames(10)
				await snap(area+"-detail")
			hud.show()
	if rendered:
		var file=FileAccess.open(out.path_join("frames.json"),FileAccess.WRITE)
		file.store_string(JSON.stringify(marks))
		file.close()
	scene.queue_free()
	await wait_frames(4)
	print("REVIEW_COMPLETE")
	quit()
