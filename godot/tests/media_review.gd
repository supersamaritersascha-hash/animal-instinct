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
	if rendered:
		var file=FileAccess.open(out.path_join("frames.json"),FileAccess.WRITE)
		file.store_string(JSON.stringify(marks))
		file.close()
	scene.queue_free()
	await wait_frames(4)
	print("REVIEW_COMPLETE")
	quit()
