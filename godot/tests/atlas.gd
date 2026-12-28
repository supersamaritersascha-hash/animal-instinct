extends SceneTree
const Art=preload("res://scripts/visual_assets.gd")
var pages={}
var frames=0
var failures=0
func inspect(node):
	if node is Array:
		for item in node:inspect(item)
	elif node is Dictionary:
		if node.has("page") or node.has("file"):
			var id=node.get("page",node.get("file"))
			if not pages.has(id):
				var tex=Art.texture(id)
				pages[id]=Rect2(Vector2.ZERO,tex.get_size())
				Art._textures.erase(id)
			if node.has("rect") and not pages[id].encloses(Art.region(node)):
				push_error(id+" sprite outside atlas");failures+=1
			frames+=1
		else:
			for value in node.values():inspect(value)
func _initialize():
	for i in 16:
		var rigs=Art.read_data("rig_"+str(i))
		for pair in rigs.values():
			assert(pair.size()==2)
			for side in pair:assert(not side.idle.is_empty() and not side.walk.is_empty())
		inspect(rigs)
	for id in ["glass","neon"]:
		var district=Art.read_data(id)
		for category in ["ground","props","interiors"]:inspect(district[category])
	assert(Art.texture("pibbles.webp")!=null)
	print("Atlas pages ",pages.size()," frames ",frames," errors ",failures)
	quit(1 if failures else 0)
