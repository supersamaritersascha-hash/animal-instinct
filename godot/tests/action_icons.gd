extends SceneTree
func _initialize():call_deferred("run")
func run():
	var scene=load("res://scenes/terminal.tscn").instantiate()
	root.add_child(scene)
	var b=scene.get_node("Board")
	var h=scene.get_node("HUD")
	await process_frame
	var textures=[]
	assert(not h.buttons.power.visible)
	for start in [0,4]:
		var squad=[]
		for j in 4:
			var k=start+j
			squad.append({"kind":k,"weapon":6,"kit":k,"perks":[182+k]})
		b.deploy(2,squad,0,false)
		print("Rail count ",b.rails.size()," total ",b.model.rails.size())
		for j in 4:
			b.select_unit(j)
			await process_frame
			assert(h.buttons.power.visible and not h.buttons.power.disabled)
			for key in ["power","kit"]:
				var img=h.icon_nodes[key].texture.get_image()
				var bytes=img.get_data()
				assert(img.get_used_rect().size.x>12 and bytes not in textures)
				textures.append(bytes)
			assert(h.buttons.end.get_global_rect().end.x<=1280)
			b.model.units[j].spent=true
			b.refresh_all()
			assert(h.buttons.power.disabled)
	print("Verified ",textures.size()," distinct icons and ready/spent state")
	quit()
