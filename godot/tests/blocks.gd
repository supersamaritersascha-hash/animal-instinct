extends SceneTree
const Battle=preload("res://scripts/battle_model.gd")
const Blocks=preload("res://scripts/blocks.gd")
func _initialize():call_deferred("run")
func run():
	var b=Battle.new()
	for area in ["dock","neon","hall","park"]:
		var stage=int(area=="neon")
		var fingerprints={}
		for i in 100:
			var code=(207711+i*6731)%999999
			b.load_terminal(stage,[],code,false,area)
			assert(b.area==area and b.map_data.has("blocks"))
			var fingerprint=hash([b.map_data.cargo,b.map_data.buildings])
			fingerprints[fingerprint]=1
			var occupied={}
			for j in b.units.size():
				var c=b.at(j)
				assert(b.walkable(c,j) and not occupied.has(c) and not b.ladders.has(c))
				occupied[c]=true
			for c in b.caches:assert(b.walkable(c))
			for c in b.ladders:
				assert(b.walkable(c))
				for other in b.ladders[c]:assert(b.ladders[other].has(c))
			if stage:
				assert(b.rooms.has(b.xy(Battle.TERMINAL)) and b.walkable(Battle.TERMINAL))
				for x in range(18,21):
					for y in range(15,18):assert(b.walkable(Vector3i(x,y,0)))
			var q=[b.at(0)]
			var seen={q[0]:true}
			var idx=0
			var covers={}
			while idx<q.size():
				var a=q[idx];idx+=1
				for e in b.edge_cover(a):covers[e.value]=true
				for d in Blocks.D:
					var f=a+Vector3i(d.x,d.y,0)
					if not seen.has(f) and b.walkable(f,-1,true) and b.passage(a,f):
						q.append(f);seen[f]=true
				for f in b.ladders.get(a,[]):
					if not seen.has(f):q.append(f);seen[f]=true
			assert(covers.has(22) and covers.has(40))
			assert(seen.size()==b.size*b.size-b.prop_cells.size()+b.roofs.size())
			if i==0:
				var state=b.map_data.duplicate(true)
				b.load_terminal(stage,[],code,false,area)
				assert(state==b.map_data)
		print(area," 100 layouts checked, ",fingerprints.size()," different footprints")
		assert(fingerprints.size()>90)
	quit()
