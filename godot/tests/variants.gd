extends SceneTree
const Art=preload("res://scripts/visual_assets.gd")
func _initialize():
	var all=[]
	for s in 3:
		Art.location(s)
		var base=JSON.parse_string(FileAccess.get_file_as_string("res://assets/maps/terminal.json")) if s==0 else Art.district().data
		for k in 40:
			var code=(37+7919*k)%999999
			var layout=preload("res://scripts/variants.gd").new()
			var caches=[[Vector3i(5,12,0),Vector3i(12,8,0)],[Vector3i(7,13,0),Vector3i(3,10,0)],[Vector3i(9,16,0),Vector3i(15,8,0)]][s]
			var data=layout.create(base,s,code,caches)
			all.append([s,code,data.units,data.cargo,layout.guards,layout.weapons])
	var file=FileAccess.open(OS.get_cmdline_user_args()[0],FileAccess.WRITE)
	file.store_string(JSON.stringify(all));file.close()
	quit()
