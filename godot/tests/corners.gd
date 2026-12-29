extends SceneTree
const Model=preload("res://scripts/battle_model.gd")
func _initialize():
	var m=Model.new()
	for stage in [0,1]:
		m.load_terminal(stage)
		for j in [1,2,3]:m.units[j].hp=0
		var found=false
		for x in m.size:
			if found:break
			for y in m.size:
				var a=Vector3i(x,y,0)
				if not m.walkable(a,0):continue
				for e in m.edge_cover(a):
					if e.value!=40:continue
					var d=Vector3i(e.dir.x,e.dir.y,0)
					var wall=m.wall_between(a,a+d)
					if stage==1 and wall.is_empty():continue
					if stage==0 and not m.roofs.has(m.xy(a+d)):continue
					m.units[0].cell=m.xy(a)
					m.units[0].weapon=3;m.units[0].ammo=3;m.units[0].kit=1
					for sign_value in [-1,1]:
						var target=a+3*d+Vector3i(d.y,-d.x,0)*sign_value*2
						if not m.walkable(target,6) or m.obstruction(a,target,true).is_empty():continue
						if m.corner_shot(0,target)==m.INVALID:continue
						m.units[6].cell=m.xy(target)
						m.units[6].waiting=true
						m.refresh_visibility()
						var shot=m.attack_plan(0,6)
						assert(shot.get("peek",m.INVALID)!=m.INVALID and m.exposed(6))
						assert(m.kit_plan(0,target,6).has("peek"))
						assert(not m.units[6].waiting)
						m.smoke[shot.peek]=1
						m.refresh_visibility()
						assert(m.attack_plan(0,6).has("error"))
						print("Corner ",stage," ",a," -> ",target," via ",shot.peek)
						found=true;break
					if found:break
				if found:break
		assert(found)
	m.load_terminal(0)
	for j in 4:m.units[j].hp=0
	var c=m.at(7)
	m.units[7].waiting=true
	m.scans[c]=2;m.silent_scans[c]=true;m.refresh_visibility()
	assert(m.units[7].waiting)
	m.silent_scans.clear();m.refresh_visibility()
	assert(not m.units[7].waiting)
	print("Silent and normal remote sight OK")
	quit()
