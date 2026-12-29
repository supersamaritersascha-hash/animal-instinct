extends RefCounted
## Native turn model. World coordinates include an elevation index:
## 0 ground, 1 container roof, 2 building roof.
const DIRS = [Vector2i.RIGHT,Vector2i.UP,Vector2i.LEFT,Vector2i.DOWN,Vector2i(1,1),Vector2i(-1,-1),Vector2i(1,-1),Vector2i(-1,1)]
const HEALTH = [13,10,15,11,7,8,12,10,6,8,11]
const STRIDE = [4,5,4,4,5,5,4,4,6,4,3]
const CAPACITY = [0,0,2,3,2,2,4,1,1,3]
const RANGES = [1,1,6,10,14,9,6,9,9,4]
const POWER = [5,3,7,2,8,2,2,5,6,5]
const TIMES = [1,2,1,3,1,5,2,1,1,1]
const WEAPONS = ["Schläger","Katana","Schrotflinte","Sturmgewehr","Scharfschützengewehr","Maschinengewehr","Maschinenpistole","Granatwerfer","Armbrust","Flammenwerfer"]
const KITS = ["Enterhaken","Pistole","Messer","Sanitätsset","Drohne","Schild","Sprengladung","Elektroschocker"]
const KIT_RANGE = [6,6,1,2,10,0,3,2]
const KIT_USES = [2,3,0,2,2,2,1,1]
const INVALID=Vector3i(-1,-1,-1)
var size=20
var map_data: Dictionary
var props: Array[Dictionary]=[]
var units: Array[Dictionary]=[]
var roofs: Dictionary={}
var rooms: Dictionary={}
var boundaries: Dictionary={}
var ladders: Dictionary={}
var rails: Dictionary={}
var prop_cells: Dictionary={}
var visible_cells: Dictionary={}
var seen: Dictionary={}
var memory: Dictionary={}
var smoke: Dictionary={}
var fire: Dictionary={}
var webs: Dictionary={}
var scans: Dictionary={}
var round_no=1
var phase="player"
var frag=1
var smoke_count=1
var fog_enabled=true
var training=false
var log: Array[String]=[]
var rng=RandomNumberGenerator.new()

const Roster=preload("res://scripts/roster.gd")
const Art=preload("res://scripts/visual_assets.gd")
const TERMINAL=Vector3i(16,9,0)
const EXIT=Vector3i(19,16,0)
var stage=0
var caches=[]
var hacked=false
var assist=false
var warning=INVALID
var dodge_round=0
var boss_hit=false
var pattern=0
var alarmed=[]
var silent_scans={}
var direct_contacts={}
func perk(i:int,key:String)->int:
	return units[i].mods.get(key,0) if i>=0 else 0

const Blocks=preload("res://scripts/blocks.gd")
var area="dock"
func load_terminal(mission:int=0,squad:Array=[],code:int=0,easy:bool=false,district:String="dock") -> void:
	views.clear()
	stage=mission;assist=easy;hacked=false;warning=INVALID;dodge_round=0;pattern=0;boss_hit=false;alarmed.clear();silent_scans.clear();direct_contacts.clear()
	caches=[[Vector3i(5,12,0),Vector3i(12,8,0)],[Vector3i(7,13,0),Vector3i(3,10,0)],[Vector3i(9,16,0),Vector3i(15,8,0)]][stage].duplicate()
	Art.location(stage)
	map_data=JSON.parse_string(FileAccess.get_file_as_string("res://assets/maps/terminal.json")) if stage==0 else Art.district().data
	var original_map=map_data
	var layout=preload("res://scripts/variants.gd").new()
	area=["dock","neon","glass"][stage]
	var modular=code>0 and stage<2 and district!="classic"
	if modular:
		if stage==0 and district in ["park","hall"]:area=district
		layout.lineup(original_map,stage,code)
		var generator=Blocks.new()
		map_data=generator.create(original_map,area,code)
		if map_data.is_empty():
			area=["dock","neon"][stage]
			map_data=original_map
			modular=false
		else:caches=generator.caches.duplicate()
	else:map_data=layout.create(original_map,stage,code,caches)
	size=int(map_data.size)
	props.clear();units.clear();roofs.clear();rooms.clear();boundaries.clear();ladders.clear();rails.clear();prop_cells.clear()
	visible_cells.clear();seen.clear();memory.clear();smoke.clear();fire.clear();webs.clear();scans.clear();log.clear()
	round_no=1;phase="player";frag=1;smoke_count=1
	rng.randomize()
	for c in map_data.cargo:
		var at=Vector2i(int(c[0]),int(c[1]))
		var ext=Vector2i(int(c[3]) if c.size()>3 else 1,int(c[4]) if c.size()>4 else 1)
		add_prop(at,ext,int(c[2]))
		var item=props.back()
		item.art_id=item.visual_id
		if modular:
			item.art_id=c[5]
			if c[6]!="":item.skin=c[6]
		elif stage==1 and item.kind in [6,7,8] and at.x in [8,14]:
			for j in original_map.cargo.size():
				var ref=original_map.cargo[j]
				if int(ref[2])==item.kind and int(ref[0]) in [8,14]:
					item.art_id=j
					break
	for l in map_data.lights:
		add_prop(Vector2i(int(l[0]),int(l[1])),Vector2i.ONE,5)
	for b in map_data.buildings:
		var at=Vector2i(int(b.x),int(b.y))
		var ext=Vector2i(int(b.w),int(b.d))
		var idx=props.size()
		add_prop(at,ext,20)
		props[idx].art_id=b.get("art_id",idx)
		props[idx].title=b.title;props[idx].color=Color.html(b.color)
		for x in range(at.x,at.x+ext.x):
			for y in range(at.y,at.y+ext.y):
				var p=Vector2i(x,y)
				rooms[p]=idx
				roofs[p]=2
				for d in DIRS.slice(0,4):
					var q=p+d
					if q.x>=at.x and q.x<at.x+ext.x and q.y>=at.y and q.y<at.y+ext.y:continue
					var door=false
					for entry in b.doors:
						if Vector2i(int(entry[0]),int(entry[1]))==p and Vector2i(int(entry[2]),int(entry[3]))==d:door=true
					var n=y-at.y if d.x else x-at.x
					var length=ext.y if d.x else ext.x
					var wall={"a":p,"b":q,"door":door,"glass":not door and n>0 and n<length-1 and n%3!=0,"open":false,"broken":false}
					boundaries[wall_key(p,q)]=wall
	for p in props:
		if p.kind>2:continue
		var access=false
		for l in map_data.ladders:
			var top=Vector2i(int(l[0]),int(l[1]))
			if has_footprint(p,top):access=true
		if access:
			for x in range(p.cell.x,p.cell.x+p.extent.x):
				for y in range(p.cell.y,p.cell.y+p.extent.y):roofs[Vector2i(x,y)]=1
	for entry in map_data.ladders:
		var top=Vector2i(int(entry[0]),int(entry[1]))
		var base=Vector2i(int(entry[2]),int(entry[3]))
		if roofs.has(top):
			var a=Vector3i(top.x,top.y,roofs[top]);var b=Vector3i(base.x,base.y,0)
			if not ladders.has(a):ladders[a]=[]
			if not ladders.has(b):ladders[b]=[]
			ladders[a].append(b);ladders[b].append(a)
	for entry in map_data.rails:
		var p=Vector2i(int(entry[0]),int(entry[1]))
		if roofs.has(p):
			var c=Vector3i(p.x,p.y,roofs[p])
			if not rails.has(c):rails[c]=[]
			rails[c].append({"dir":Vector2i(int(entry[2]),int(entry[3])),"value":22})
	var guards=layout.guards
	var weapons=[0,1,2,3,3,1,2,3,3,1]
	for i in map_data.units.size():
		var pair=map_data.units[i]
		var kind=i if i<4 else guards[i-4]
		var w=weapons[i] if i<4 else layout.weapons[i-4]
		var k=[0,1,5,4][i] if i<4 else -1
		var at=Vector2i(int(pair[0]),int(pair[1]))
		var mods={}
		if i<4 and not squad.is_empty():
			var agent=squad[i]
			kind=agent.kind;w=agent.weapon;k=agent.kit;mods=Roster.modifiers(agent)
		var hp=Roster.HP[kind]+mods.get("hp",0) if i<4 else (45 if kind==11 else HEALTH[kind])
		var speed=Roster.SPEED[kind]+mods.get("pace",0) if i<4 else (6 if kind==11 else STRIDE[kind])
		var clip=CAPACITY[w]+mods.get("mag",0)
		var alarm=1 if stage==2 or i<6 else 3 if i<8 else 5 if i<10 else 7
		var title=Roster.NAMES[kind] if i<4 else Roster.ENEMIES[kind-4]+(" "+str(i-3) if kind!=11 else "")
		units.append({"cell":at,"level":0,"kind":kind,"name":title,"mods":mods,"soaked":0,"rushed":0,"designated":false,"screen":Vector2i.ZERO,"venom":1,"counters":0,"ally":i<4,"hp":hp,"max_hp":hp,"pace":speed,"ap":2+int(assist)+mods.get("first",0) if i<4 else 0,"weapon":w,"ammo":clip,"clip":clip,"kit":k,"uses":KIT_USES[k]+mods.get("uses",0) if k>=0 else 0,"barrier":mods.get("guard",0)+(3 if assist and i<4 else 0),"watch":false,"stun":false,"pin":0,"poison":0,"bleed":0,"marked":false,"revived":false,"counter_round":0,"spent":false,"ready":0,"chitin":0,"waiting":alarm>1,"alarm":alarm,"last_contact":INVALID,"sting":-1,"sting_due":0,"vulnerable":false,"patrol":0})
	refresh_visibility()
	prepare_leap()

func add_prop(at:Vector2i,ext:Vector2i,kind:int)->void:
	var i=props.size()
	props.append({"cell":at,"extent":ext,"kind":kind,"visual_id":i,"destroyed":false,"damaged":false})
	if kind!=20:
		for x in range(at.x,at.x+ext.x):
			for y in range(at.y,at.y+ext.y):prop_cells[Vector2i(x,y)]=i

func has_footprint(p:Dictionary,xy:Vector2i)->bool:
	return xy.x>=p.cell.x and xy.y>=p.cell.y and xy.x<p.cell.x+p.extent.x and xy.y<p.cell.y+p.extent.y

func wall_key(a:Vector2i,b:Vector2i)->String:
	var i=a.x*100+a.y
	var j=b.x*100+b.y
	return "%d:%d"%[mini(i,j),maxi(i,j)]

func wall_between(a:Vector3i,b:Vector3i)->Dictionary:
	return boundaries.get(wall_key(Vector2i(a.x,a.y),Vector2i(b.x,b.y)),{})

func at(index:int)->Vector3i:
	var u=units[index];return Vector3i(u.cell.x,u.cell.y,u.level)

func xy(c:Vector3i)->Vector2i:
	return Vector2i(c.x,c.y)

func in_bounds(c:Vector3i)->bool:
	return c.x>=0 and c.y>=0 and c.x<size and c.y<size and c.z>=0 and c.z<=2

func height(c:Vector3i)->float:
	return [0.0,54.0,92.0][c.z]

func dist(a:Vector3i,b:Vector3i)->float:
	return Vector2(a.x-b.x,a.y-b.y).length()

func prop_at(c:Vector3i)->int:
	if c.z!=0:return -1
	var id:int=prop_cells.get(xy(c),-1)
	if id<0 or props[id].destroyed:return -1
	return id

func occupant(c:Vector3i,dead:bool=false)->int:
	for i in units.size():
		if at(i)==c and ((units[i].hp<=0) if dead else (units[i].hp>0)):return i
	return -1

func terrain_exists(c:Vector3i)->bool:
	return in_bounds(c) and (c.z==0 or roofs.get(xy(c),-1)==c.z)

func walkable(c:Vector3i,index:int=-1,ignore_unit:bool=false)->bool:
	if not terrain_exists(c):return false
	if c.z==0 and prop_at(c)>=0:return false
	if ignore_unit:return true
	var who=occupant(c)
	return who<0 or who==index

func passage(a:Vector3i,b:Vector3i)->bool:
	if a.z!=b.z:return false
	if a.z==2:return rooms.get(xy(a),-1)==rooms.get(xy(b),-2)
	if a.z==1:return true
	if rooms.get(xy(a),-1)==rooms.get(xy(b),-1):return true
	var wall=wall_between(a,b)
	return not wall.is_empty() and (wall.door or wall.broken)

func can_step(a:Vector3i,b:Vector3i,index:int)->bool:
	if not walkable(b,index):return false
	var dx=abs(a.x-b.x);var dy=abs(a.y-b.y)
	if dx>1 or dy>1 or dx+dy==0:return false
	if a.z==b.z:
		if dx and dy:
			var u=Vector3i(a.x,b.y,a.z);var v=Vector3i(b.x,a.y,a.z)
			return walkable(u,index) and walkable(v,index) and passage(a,u) and passage(a,v) and passage(u,b) and passage(v,b)
		return passage(a,b)
	if dx+dy!=1:return false
	if ladders.has(a) and b in ladders[a]:return true
	if a.z>0 and b.z==0 and not rooms.has(xy(b)):return true
	return a.z==0 and b.z>0 and not rooms.has(xy(a)) and index>=4 and units[index].kind in [4,7]

func neighbors(c:Vector3i,index:int)->Array[Vector3i]:
	var out:Array[Vector3i]=[]
	for d in DIRS:
		var n=Vector3i(c.x+d.x,c.y+d.y,c.z)
		if can_step(c,n,index):out.append(n)
		if abs(d.x)+abs(d.y)==1:
			var r=roofs.get(xy(n),0)
			for z in [0,r]:
				if z==c.z:continue
				n.z=z
				if n not in out and can_step(c,n,index):out.append(n)
	return out

func pace(index:int)->int:
	return maxi(1,int(units[index].pace/2)) if units[index].ally and webs.has(at(index)) else int(units[index].pace)

func paths(index:int,limit:int=999)->Dictionary:
	var start=at(index);var routes={start:[]};var queue:Array[Vector3i]=[start];var cursor=0
	while cursor<queue.size():
		var c=queue[cursor];cursor+=1
		var path:Array=routes[c]
		if path.size()>=limit or (c!=start and units[index].ally and not webs.has(start) and webs.has(c) and not fire.has(c)):continue
		for n in neighbors(c,index):
			if routes.has(n):continue
			routes[n]=path+[n];queue.append(n)
	return routes

func path_to(index:int,target:Vector3i,adjacent:bool=false,limit:int=999)->Array:
	var r=paths(index,limit)
	if not adjacent:return r.get(target,[])
	var best:Array=[];var found=false
	for c in r:
		if c.z==target.z and dist(c,target)==1 and passage(c,target):
			if not found or r[c].size()<best.size():best=r[c];found=true
	return best if found else []

func move_plan(index:int,target:Vector3i)->Dictionary:
	var u=units[index]
	if u.hp<=0 or u.ap<=0:return error("Keine Aktionspunkte mehr")
	var path=path_to(index,target,false,pace(index)*int(u.ap))
	if path.is_empty():return error("Weg versperrt oder zu weit")
	return {"path":path,"cost":ceili(float(path.size())/pace(index)),"target":target}

func step(index:int,c:Vector3i)->bool:
	var a=at(index)
	if not can_step(a,c,index):return false
	if c.z==0 and a.z==0:
		var wall=wall_between(a,c)
		if wall.get("door",false):wall.open=true
	units[index].cell=xy(c);units[index].level=c.z
	if fire.has(c) and not perk(index,"fire"):wound(index,2,"Feuer")
	return true

func edge_cover(c:Vector3i)->Array:
	if c.z>0:return rails.get(c,[])
	var out=[]
	for d in DIRS.slice(0,4):
		var n=Vector3i(c.x+d.x,c.y+d.y,c.z)
		var wall=wall_between(c,n)
		if not wall.is_empty() and not wall.broken:
			if not wall.door:out.append({"dir":d,"value":22 if wall.glass else 40})
			continue
		var p=prop_at(n)
		if p<0:continue
		var k=props[p].kind
		if k in [1,2,7,14]:out.append({"dir":d,"value":40})
		elif k in [3,4,6,8,9,10,11,12]:out.append({"dir":d,"value":22})
	out.sort_custom(func(a,b):return a.value>b.value)
	return out

func cover(a:Vector3i,b:Vector3i)->int:
	if guard_cover(a,b):return 40
	var delta=Vector2(a.x-b.x,a.y-b.y)
	for e in edge_cover(b):
		if delta.dot(Vector2(e.dir))>=maxf(absf(delta.x),absf(delta.y))*.55:return e.value
	return 0

func wall_trace(a:Vector3i,b:Vector3i,solid:bool=false)->bool:
	var count=maxi(1,ceili(dist(a,b)*6));var prev=a
	var ra=rooms.get(xy(a),-1);var rb=rooms.get(xy(b),-1)
	if ra>=0 and ra==rb and a.z!=b.z:return true
	for k in range(1,count+1):
		var t=float(k)/count
		var here=Vector3i(roundi(lerpf(a.x,b.x,t)),roundi(lerpf(a.y,b.y,t)),0)
		if xy(here)==xy(prev):continue
		var h=34+lerpf(height(a),height(b),t)
		var r=rooms.get(xy(here),-1);var prior=rooms.get(xy(prev),-1)
		if r!=prior and h<=90:
			var w=wall_between(prev,here)
			if w.is_empty() or (not w.broken and ((w.door and not w.open) or (not w.door and (not w.glass or solid or h>64)))):return true
		if r>=0 and r!=ra and r!=rb and h<90:return true
		prev=here
	return false

func obstruction(a:Vector3i,b:Vector3i,terrain:bool=false)->String:
	if wall_trace(a,b):return "Gebäude versperrt die Sicht"
	var count=maxi(1,ceili(dist(a,b)*6))
	for i in range(1,count):
		var s=float(i)/count
		var c=Vector3i(roundi(lerpf(a.x,b.x,s)),roundi(lerpf(a.y,b.y,s)),0)
		var h=lerpf(height(a),height(b),s)
		for z in 3:
			c.z=z
			if smoke.has(c) and absf(height(c)-h)<48:return "Rauch versperrt die Sicht"
		c.z=0
		if terrain and xy(c)==xy(b):continue
		if xy(c)==xy(a):continue
		var p=prop_at(c)
		if p>=0:
			var k=props[p].kind
			if k in [1,2] and h+34<54:return "Container versperrt die Sicht"
			if k==14 and props[p].has("skin") and h<45:return "Volle Deckung versperrt die Sicht"
			if k==7 and h<25:return "Transporter versperrt die Sicht"
	return ""

func corner_shot(index:int,b:Vector3i)->Vector3i:
	var a=at(index)
	if a.z>0 or smoke.has(a):return INVALID
	for e in edge_cover(a):
		if e.value!=40 or Vector2(b.x-a.x,b.y-a.y).dot(Vector2(e.dir))<=0:continue
		for sign_value in [-1,1]:
			var f=Vector3i(a.x+sign_value*e.dir.y,a.y-sign_value*e.dir.x,a.z)
			if not walkable(f,index) or not passage(a,f) or wall_trace(a,f,true) or smoke.has(f):continue
			var ahead=f+Vector3i(e.dir.x,e.dir.y,0)
			if roofs.has(xy(ahead)) or not passage(f,ahead):continue
			if obstruction(f,b,true).is_empty():return f
	return INVALID

func sees(index:int,c:Vector3i,allow_peek:bool=true)->bool:
	var a=at(index);var range_value=11 if units[index].weapon==4 else 8
	range_value+=perk(index,"vision")
	if a.z>0:range_value+=2
	if dist(a,c)>range_value:return false
	return obstruction(a,c,true).is_empty() or (allow_peek and corner_shot(index,c)!=INVALID)

# Per-agent views depend on origin, sight radius and world blockers only.
# Keep scans, enemy memory, casualties and shared vision outside this cache.
var views={}
var blockers=[]
func refresh_visibility()->void:
	var now=[smoke.keys()]
	for wall in boundaries:
		var w=boundaries[wall]
		if w.open or w.broken:now.append(wall)
	for p in props:
		if p.destroyed:now.append(p.visual_id)
	if now!=blockers:
		views.clear()
		blockers=now
	visible_cells.clear()
	direct_contacts.clear()
	if not fog_enabled:
		for x in size:
			for y in size:
				for z in 3:
					var f=Vector3i(x,y,z)
					if terrain_exists(f):visible_cells[f]=true
	else:
		for i in range(4):
			if units[i].hp<=0:continue
			var a=at(i)
			var radius=11 if units[i].weapon==4 else 8
			radius+=perk(i,"vision")
			if a.z>0:radius+=2
			if not views.has(i) or views[i].origin!=a or views[i].radius!=radius:
				var cells={}
				for x in range(maxi(0,a.x-radius),mini(size,a.x+radius+1)):
					for y in range(maxi(0,a.y-radius),mini(size,a.y+radius+1)):
						var c=Vector3i(x,y,0)
						if sees(i,c,false):cells[c]=true
						c.z=roofs.get(Vector2i(x,y),0)
						if c.z and sees(i,c,false):cells[c]=true
				views[i]={"origin":a,"radius":radius,"cells":cells}
			visible_cells.merge(views[i].cells)
		# A peek can be occupied or freed during a move. Never cache these rays.
		for j in range(4,units.size()):
			var c=at(j)
			if not units[j].hp:continue
			for i in 4:
				if visible_cells.has(c):break
				if units[i].hp and sees(i,c):visible_cells[c]=true
			if visible_cells.has(c):direct_contacts[j]=true
		for f in scans:visible_cells[f]=true
	for f in visible_cells:seen[f]=true
	for i in range(4,units.size()):
		if units[i].hp<=0:memory.erase(i)
		elif visible_cells.has(at(i)) or units[i].marked:memory[i]={"pos":at(i),"round":round_no}

	if fog_enabled:alarmed.append_array(detect())

func exposed(index:int)->bool:
	return units[index].ally or not fog_enabled or units[index].marked or visible_cells.has(at(index))

func error(message:String)->Dictionary:
	return {"error":message}

func ends(w:int)->bool:return w>1 and w!=6

func attack_plan(index:int,target:int,prop_id:int=-1,ap_override:int=-1)->Dictionary:
	var u=units[index];var a=at(index)
	var b=at(target) if target>=0 else Vector3i(props[prop_id].cell.x,props[prop_id].cell.y,0)
	var ap=int(u.ap) if ap_override<0 else ap_override
	var w:int=u.weapon;var gun=w>1;var d=dist(a,b)
	if u.hp<=0 or ap<=0:return error("Keine AP mehr")
	if target>=0 and (units[target].hp<=0 or units[target].ally==u.ally):return error("Kein gültiges Ziel")
	if u.ally and target>=0 and not exposed(target):return error("Kein Sichtkontakt")
	if prop_id>=0 and (props[prop_id].destroyed or props[prop_id].kind not in [3,4,6,7,8,9,10]):return error("Kein gültiges Ziel")
	var peek=INVALID
	var path:Array=[]
	if gun:
		if u.ammo<=0:return error("Magazin leer · N")
		if d>RANGES[w]+perk(index,"long"):return error("Außer Reichweite")
		var blocked=obstruction(a,b,true) if w!=7 else ("Gebäude versperrt die Sicht" if wall_trace(a,b) else "")
		if not blocked.is_empty():
			if w not in [7,9]:peek=corner_shot(index,b)
			if peek==INVALID:return error(blocked)
	else:
		if not (a.z==b.z and d==1 and passage(a,b)):
			path=path_to(index,b,true,pace(index)*maxi(0,ap-1))
			if path.is_empty():return error("Kein Nahkampfweg")
	var cost=ceili(float(path.size())/pace(index))+1
	if cost>ap:return error("%d AP nötig · noch %d AP"%[cost,ap])
	var instinct=false
	if u.ally and target>=0:
		match int(u.kind):
			0:instinct=d<=3
			1:instinct=units[target].hp<units[target].max_hp
			2:instinct=u.hp<u.max_hp
			3:instinct=not edge_cover(a).is_empty()
			4:instinct=a.z>0
			5:instinct=cover(a,b)==0 or units[target].marked or w==8
			6:instinct=ap>=2
			7:instinct=buddy(index,3)
	var armor=cover(peek if peek!=INVALID else a,b) if gun and w!=8 and not perk(index,"pierce") and (target<0 or not units[target].marked) else 0
	var bonus=15 if gun and a.z>0 and b.z==0 else 0
	var penalty=30 if w==4 and d<4 else 20 if w==5 and ap<2 else 0
	var falloff=roundi(maxf(0,d-[0,0,2,4,10,4,2,0,5,0][w])*[0,0,11,5,2,4,8,0,4,0][w]) if gun else 0
	if perk(index,"steady"):penalty=0
	if perk(index,"long"):falloff=roundi(falloff*.5)
	var chance=100
	if gun and prop_id<0:
		chance=clampi(([0,0,96,96,98,81,90,100,94,100][w] if u.ally else 86)+bonus+perk(index,"aim")-perk(target,"avoid")+command_bonus(index,target)+(10 if instinct else 0)+(15 if units[target].marked else 0)+(20 if units[target].vulnerable else 0)-armor-falloff-penalty-(30 if u.pin else 0),12,98)
	var damage=5 if w==2 and d>3 else POWER[w]
	if not u.ally:
		damage=[4,2,5 if d<=3 else 4,2,6,1,1,5,5,5][w]
		if u.kind==5 and target>=0 and units[target].hp*2<units[target].max_hp:damage+=2
	elif not gun and instinct:damage+=1
	if target>=0:
		if units[target].kind==11 and gun:chance=maxi(12,chance-15)
		if u.kind==8 and not armor and not edge_cover(b).is_empty() and gun:chance=mini(98,chance+10)
		if not u.ally and u.kind>=8 and w in [2,3]:damage-=1
		damage+=perk(index,"dmg")
		if d<=2:damage+=perk(index,"close")
		if d<=3:damage+=perk(index,"near")
		if d>=8:damage+=perk(index,"far")
		if units[target].hp<units[target].max_hp:damage+=perk(index,"hunt")
		if u.hp*2<u.max_hp:damage+=perk(index,"rage")
		if not edge_cover(a).is_empty():damage+=perk(index,"ambush")
		if buddy(index,3):damage+=perk(index,"pack")
	if w in [7,9]:
		if w==9 and a.z!=b.z:return error("Andere Ebene")
		chance=100;damage=5+perk(index,"blast")
	var crit=perk(index,"crit")+(10 if u.ally else 4)+(10 if target>=0 and units[target].marked else 0)+(10 if bonus else 0)+(10 if armor==0 and not edge_cover(b).is_empty() else 0)
	return {"target":target,"prop":prop_id,"cell":b,"path":path,"cost":ap if ends(w) else cost,"chance":100 if prop_id>=0 else chance,"damage":1 if prop_id>=0 else damage,"hits":1 if prop_id>=0 else TIMES[w],"crit":0 if prop_id>=0 else crit,"armor":armor,"peek":peek}

signal hurt(index:int,loss:int)
func wound(index:int,amount:int,reason:String="")->int:
	var u=units[index]
	if u.hp<=0:return 0
	if u.soaked!=round_no and amount>0 and perk(index,"soak"):
		u.soaked=round_no;amount=maxi(0,amount-perk(index,"soak"))
	if not u.ally and u.kind==6 and u.chitin!=round_no and amount>0:
		u.chitin=round_no;amount=maxi(0,amount-2)
	var absorbed=mini(int(u.barrier),amount);u.barrier-=absorbed;amount-=absorbed
	var loss=mini(int(u.hp),amount)
	u.hp-=loss
	if loss: hurt.emit(index,loss)
	if loss and index==8 and stage==2 and phase=="player":boss_hit=true
	if u.hp<=0:u.ap=0;u.watch=false
	if not reason.is_empty():record("%s · %s −%d LP"%[u.name,reason,loss])
	return loss

func apply_hit(index:int,plan:Dictionary,forced:int=-1)->Dictionary:
	var u=units[index];var target:int=plan.target;var p:int=plan.prop
	if u.weapon in [7,9]:
		var before=units[target].hp if target>=0 else 0
		if u.weapon==7:explode(plan.cell,"launcher",index)
		else:flame(index,plan.cell)
		return {"hit":true,"loss":before-units[target].hp if target>=0 else 0,"crit":false}
	var landed=forced==1 or (forced<0 and rng.randi_range(1,100)<=int(plan.chance))
	if not landed:return {"hit":false,"loss":0,"crit":false}
	if p>=0:
		hit_prop(p)
		return {"hit":true,"loss":1,"crit":false}
	var critical=rng.randi_range(1,100)<=int(plan.crit)
	var loss=wound(target,int(plan.damage)+(2 if critical else 0)+(perk(index,"blade") if plan.get("hit_index",0)==1 else 0))
	if units[target].hp==0 and u.ally:
		u.hp=mini(u.max_hp,u.hp+perk(index,"feast"))
		if u.rushed!=round_no:
			u.ap+=perk(index,"rush");u.rushed=round_no
	if loss>0 and units[target].hp>0:
		if u.weapon==1:units[target].bleed=2
		if u.weapon==8 or (not u.ally and u.kind==7):units[target].poison=3;units[target].venom=1+perk(index,"toxin")
		if u.weapon==0 and critical and u.ally:units[target].stun=true;units[target].ap=0
	if u.weapon==0 and units[target].hp>0 and not plan.get("counter",false):push_away(index,target)
	if not units[target].ally:units[target].last_contact=at(index)
	record("%s · %s −%d LP%s"%[u.name,units[target].name,loss," · KRIT" if critical else ""])
	return {"hit":true,"loss":loss,"crit":critical}

func push_away(source:int,target:int)->void:
	if units[target].kind==10:return
	var a=at(source);var b=at(target)
	var dest=Vector3i(2*b.x-a.x,2*b.y-a.y,b.z)
	if not terrain_exists(dest):dest.z=0
	if walkable(dest,target) and can_step(b,dest,target):step(target,dest)

func destroy_prop(index:int)->void:
	props[index].destroyed=true

func hit_prop(p:int)->void:
	var o=props[p]
	if o.destroyed:return
	if o.kind==3:destroy_prop(p)
	elif o.kind==4:explode(Vector3i(o.cell.x,o.cell.y,0),"barrel")
	elif o.kind in [6,7,8,9,10]:
		if o.damaged:explode(Vector3i(o.cell.x,o.cell.y,0),"vehicle");destroy_prop(p)
		else:o.damaged=true;record("Fahrzeugtank beschädigt")

func area_tiles(center:Vector3i)->Array:
	var cells=[]
	for x in range(center.x-1,center.x+2):
		for y in range(center.y-1,center.y+2):
			var c=Vector3i(x,y,center.z)
			if terrain_exists(c) and not wall_trace(center,c):cells.append(c)
	return cells

func explode(center:Vector3i,kind:String,source:int=-1)->Array:
	var waves=[{"cell":center,"damage":{"frag":4,"launcher":5,"charge":7,"barrel":6,"vehicle":6}.get(kind,6)}]
	var visited={};var damages={};var touched={}
	var cursor=0
	while cursor<waves.size():
		var wave=waves[cursor];cursor+=1
		for c in area_tiles(wave.cell):
			touched[c]=true
			var who=occupant(c)
			if who>=0:damages[who]=maxi(int(damages.get(who,0)),int(wave.damage))
			var p=prop_at(c)
			if p<0 or visited.has(p):continue
			visited[p]=true
			var o=props[p]
			if o.kind in [3,4,11,12]:
				destroy_prop(p)
				if o.kind==4:
					waves.append({"cell":Vector3i(o.cell.x,o.cell.y,0),"damage":6})
					fire[Vector3i(o.cell.x,o.cell.y,0)]=round_no+1
			elif o.kind in [6,7,8,9,10] and o.damaged:
				destroy_prop(p)
				for x in range(o.cell.x,o.cell.x+o.extent.x):
					for y in range(o.cell.y,o.cell.y+o.extent.y):waves.append({"cell":Vector3i(x,y,0),"damage":6})
			elif o.kind in [6,7,8,9,10]:o.damaged=true
	for i in damages:
		if kind in ["charge","launcher"]:
			if i<4 and perk(source,"chargeSafe" if kind=="charge" else "safe"):continue
			if i>=4:
				damages[i]+=perk(source,"charge" if kind=="charge" else "blast")
				if kind=="launcher" and perk(source,"shrapnel"):units[i].bleed=2
		wound(i,damages[i],"Explosion")
	return touched.keys()

func throw_plan(index:int,c:Vector3i,kind:String)->Dictionary:
	if units[index].ap<=0 or (frag<=0 if kind=="frag" else smoke_count<=0):return error("Keine AP oder Granaten")
	if not terrain_exists(c) or dist(at(index),c)>6:return error("Wurfweite maximal 6 Felder")
	if wall_trace(at(index),c):return error("Gebäude versperrt den Wurf")
	var p=prop_at(c)
	if p>=0 and props[p].kind in [1,2,5,14]:return error("Kein freies Wurfziel")
	return {"cost":1,"tiles":area_tiles(c)}

func throw_grenade(index:int,c:Vector3i,kind:String)->void:
	units[index].ap-=1
	if kind=="smoke":
		smoke_count-=1
		for f in area_tiles(c):smoke[f]=round_no+1
	else:
		frag-=1;explode(c,"frag")
	record("%s · %s"%[units[index].name,"Rauchgranate" if kind=="smoke" else "Splittergranate"])
	refresh_visibility()

func automatic(index:int)->bool:return units[index].weapon in [3,5,6]

func reload(index:int)->String:
	var u=units[index]
	if u.ap<=0 or u.weapon<2 or u.ammo>=u.clip:return "Nachladen nicht möglich"
	u.ap-=1;u.ammo=u.clip;record("%s · Nachgeladen"%u.name);return ""

func watch(index:int)->String:
	var u=units[index]
	if u.ap<=0 or u.weapon<2 or u.weapon in [7,9] or u.ammo<=0:return "Feuerschutz nicht möglich"
	u.watch=true;u.ap=0;record("%s · Feuerschutz"%u.name);return ""

func suppress(index:int,target:int)->String:
	var u=units[index]
	if not automatic(index) or u.ap<=0 or u.ammo<=0 or target<4:return "Unterdrückung nicht möglich"
	var p=attack_plan(index,target)
	if p.has("error"):return p.error
	if units[target].pin or units[target].stun:return "Bereits unterdrückt"
	u.ap-=1;u.ammo-=1;units[target].pin=1+perk(index,"pin")
	record("%s · %s unterdrückt"%[u.name,units[target].name]);return ""

func breach(index:int)->String:
	var u=units[index]
	if u.ap<=0 or u.level!=0:return "Keine AP oder Tür"
	var a=at(index)
	for d in DIRS.slice(0,4):
		var b=a+Vector3i(d.x,d.y,0)
		var w=wall_between(a,b)
		if w.get("door",false) and not w.open and not w.broken:
			w.open=true;w.broken=true;u.ap-=1
			var target=occupant(b)
			if target>=4:units[target].stun=true;units[target].ap=0
			record("%s · Tür aufgebrochen"%u.name);refresh_visibility();return ""
	return "Keine geschlossene Tür in Reichweite"

func revive(index:int)->String:
	var u=units[index]
	if u.ap<=0:return "Keine AP"
	for j in 4:
		var v=units[j]
		if v.hp<=0 and not v.revived and at(index).z==at(j).z and dist(at(index),at(j))==1 and occupant(at(j))<0:
			v.hp=mini(v.max_hp,4+perk(index,"rescue"));v.ap=0;v.revived=true;v.bleed=0;v.poison=0;v.stun=false;u.ap-=1;record("%s wiederbelebt"%v.name);return ""
	return "Kein ausgefallener Agent direkt daneben"

func kit_plan(index:int,c:Vector3i,target:int)->Dictionary:
	var u=units[index];var k=int(u.kit)
	if k<0 or u.ap<=0 or (KIT_USES[k]>0 and u.uses<=0):return error("Keine AP oder Ladungen")
	if dist(at(index),c)>KIT_RANGE[k]+perk(index,"reach"):return error("Außer Reichweite")
	if k==0 and target>=4 and units[target].kind==10:return error("Panzerkäfer ist standfest")
	if k==5 and target!=index:return error("Eigenen Schild bestätigen")
	if k in [0,1,2,7] and (target<4 or not exposed(target)):return error("Sichtbaren Gegner wählen")
	if k==3 and (target<0 or target>=4 or units[target].hp<=0):return error("Agent wählen")
	if k in [0,2,7] and c.z!=u.level:return error("Nur gleiche Ebene")
	if k not in [4,5,6] and not obstruction(at(index),c,true).is_empty():
		var peek=corner_shot(index,c) if k==1 else INVALID
		if peek==INVALID:return error("Sicht versperrt")
		return {"cost":1,"kit":k,"peek":peek}
	return {"cost":1,"kit":k}

func scan_radius(index:int)->int:
	return (5 if perk(index,"scan") else 3)+perk(index,"radar")

func use_kit(index:int,c:Vector3i,target:int)->String:
	var p=kit_plan(index,c,target)
	if p.has("error"):return p.error
	var u=units[index];var k=int(u.kit)
	match k:
		0:
			var a=at(index);var best=INVALID
			for d in DIRS.slice(0,4):
				var n=a+Vector3i(d.x,d.y,0)
				if walkable(n,target) and (best==INVALID or dist(n,c)<dist(best,c)):best=n
			if best==INVALID:return "Zugbahn blockiert"
			units[target].cell=xy(best);units[target].level=best.z
			if perk(index,"barb"):wound(target,perk(index,"barb"),"Haken")
			if perk(index,"hookStun"):units[target].stun=true
		1:
			var chance=clampi(85+perk(index,"laser")-cover(p.get("peek",at(index)),c)+(15 if units[target].marked else 0),10,98)
			if rng.randi_range(1,100)<=chance:
				wound(target,3+perk(index,"impact"),"Pistole")
				if perk(index,"kitPoison"):units[target].poison=3
		2:
			wound(target,4+perk(index,"impact"),"Messer");units[target].bleed=2
			u.hp=mini(u.max_hp,u.hp+perk(index,"drain"))
			if perk(index,"kitPoison"):units[target].poison=3
		3:
			var v=units[target];v.hp=mini(v.max_hp,v.hp+5+perk(index,"med"));v.bleed=0;v.poison=0
		4:
			var r=scan_radius(index)
			for x in range(maxi(0,c.x-r),mini(size,c.x+r+1)):
				for y in range(maxi(0,c.y-r),mini(size,c.y+r+1)):
					for z in [0,roofs.get(Vector2i(x,y),0)]:
						var f=Vector3i(x,y,z)
						if dist(c,f)<=r:
							scans[f]=round_no+1
							if perk(index,"radar"):silent_scans[f]=true
							else:silent_scans.erase(f)
			if target>=4:units[target].marked=true
			if perk(index,"scan"):
				for j in range(4,units.size()):
					if dist(c,at(j))<=3:units[j].marked=true
		5:
			u.barrier=5+perk(index,"wall")
			for j in 4:
				if j!=index and dist(at(index),at(j))<=2:units[j].barrier+=perk(index,"share")
		6:explode(c,"charge",index)
		7:
			wound(target,2+perk(index,"impact"),"Elektroschocker");units[target].stun=true;units[target].ap=0
			if perk(index,"kitPoison"):units[target].poison=3
	u.ap-=1
	if KIT_USES[k]>0:u.uses-=1
	record("%s · %s"%[u.name,KITS[k]]);refresh_visibility();return ""

func tick_status(ally:bool)->void:
	for i in units.size():
		var u=units[i]
		if u.ally!=ally or u.hp<=0:continue
		var damage=int(u.bleed>0)+int(u.poison>0)*u.venom
		u.bleed=maxi(0,u.bleed-1);u.poison=maxi(0,u.poison-1)
		if damage:wound(i,damage,"Blutung/Gift")

func begin_enemy()->void:
	phase="enemy"
	tick_status(false)
	for i in range(4,units.size()):
		var u=units[i]
		u.vulnerable=false;u.screen=Vector2i.ZERO
		if u.stun and u.sting>=0:u.sting=-1;u.ready=round_no+3
		var near=false
		for j in 4:
			if units[j].hp>0 and dist(at(i),at(j))<=6 and sees(i,at(j)):near=true
		if near or round_no>=u.alarm:u.waiting=false
		u.ap=maxi(0,(3 if u.kind==11 else 2)-u.pin) if u.hp>0 and not u.stun and not u.waiting else 0

func begin_player()->void:
	round_no+=1
	phase="player"
	for f in smoke.keys():
		if smoke[f]<round_no:smoke.erase(f)
	for f in fire.keys():
		if fire[f]<round_no:fire.erase(f)
	for f in webs.keys():
		if webs[f]<=round_no or fire.has(f):webs.erase(f)
	for f in scans.keys():
		if scans[f]<=round_no:scans.erase(f);silent_scans.erase(f)
	for i in units.size():
		var u=units[i]
		if u.ally:
			u.ap=2+int(assist) if u.hp>0 and not u.stun else 0;u.watch=false;u.barrier=perk(i,"guard");u.designated=false
			if u.hp>0:
				u.hp=mini(u.max_hp,u.hp+perk(i,"regen"))
				for j in 4:
					if i!=j and units[j].hp>0 and dist(at(i),at(j))<1.5:u.hp=mini(u.max_hp,u.hp+perk(j,"aura"))
		else:u.pin=0;u.marked=false
		u.stun=false
	tick_status(true);refresh_visibility();prepare_leap()
	record("Runde %d · Agenten am Zug"%round_no)

func outcome()->String:
	var allies=0;var enemies=0
	for u in units:
		if u.hp>0:
			if u.ally:allies+=1
			else:enemies+=1
	if allies==0:return "defeat"
	if stage==2:return "victory" if units[8].hp<=0 else ""
	if stage==1:
		for i in 4:
			if hacked and units[i].hp>0 and at(i).z==0 and dist(at(i),EXIT)<1.5:return "victory"
		return ""
	return "victory" if enemies==0 else ""

func record(message:String)->void:
	log.push_front("R%d · %s"%[round_no,message])
	if log.size()>40:log.resize(40)

func buddy(i:int,radius:float)->bool:
	for j in 4:
		if i!=j and units[j].hp>0 and dist(at(i),at(j))<=radius:return true
	return false

func command_bonus(i:int,j:int)->int:
	if i<4 or j<0:return 0
	var bonus=15 if units[j].designated else 0
	for k in range(4,units.size()):
		var g=units[k]
		if k!=i and g.kind==9 and g.hp>0 and not g.stun and dist(at(i),at(k))<=3:return bonus+5
	return bonus

func guard_cover(a:Vector3i,b:Vector3i)->bool:
	if stage!=2 or a.z>b.z or occupant(b)<4:return false
	for i in range(4,8):
		var g=units[i]
		var d:Vector2i=g.screen
		if g.hp<=0 or g.stun or d==Vector2i.ZERO or at(i).z!=b.z:continue
		if at(i)!=b and (xy(b)!=xy(at(i))-d or not passage(at(i),b)):continue
		var offset=xy(a)-xy(at(i))
		if Vector2(offset).dot(Vector2(d))>=maxi(abs(offset.x),abs(offset.y))*.55:return true
	return false

func flame_cells(index:int,target:Vector3i)->Array:
	var start=at(index)
	var axis=Vector2(xy(target)-xy(start)).normalized()
	var out=[]
	for x in range(start.x-4,start.x+5):
		for y in range(start.y-4,start.y+5):
			var c=Vector3i(x,y,start.z)
			if not terrain_exists(c) or dist(start,c)>4 or not obstruction(start,c).is_empty():continue
			if Vector2(xy(c)-xy(start)).normalized().dot(axis)>=.89:out.append(c)
	return out

func flame(index:int,target:Vector3i)->void:
	for c in flame_cells(index,target):
		webs.erase(c);fire[c]=round_no+2
		var id=occupant(c)
		if id>=0 and not (id<4 and perk(index,"safe")):
			wound(id,5+(perk(index,"blast") if id>=4 else 0),"Flammen")
			if id>=4 and perk(index,"gas"):units[id].poison=3
		var p=prop_at(c)
		if p>=0 and props[p].kind in [3,4,6,7,8,9,10]:hit_prop(p)

func interactable(i:int)->Vector3i:
	var a=at(i)
	if a.z>0 or not units[i].hp:return INVALID
	if stage==1 and not hacked and dist(a,TERMINAL)<=1 and passage(a,TERMINAL):return TERMINAL
	for c in caches:
		if dist(a,c)<=1 and passage(a,c):return c
	return INVALID

func interact(i:int)->String:
	var c=interactable(i)
	var u=units[i]
	if c==INVALID or not u.ap:return "Gehe direkt neben ein Ziel."
	if c==TERMINAL:
		hacked=true;u.ap-=1
		return "Daten kopiert · Fluchtzone erreichen"
	caches.erase(c)
	if perk(i,"loot"):u.hp=mini(u.hp+3,u.max_hp)
	else:u.ap-=1
	u.ammo=u.clip;frag+=1
	if KIT_USES[u.kit]>0:u.uses+=1
	return "Vorrat · Magazin voll, Splittergranate und Gerät aufgefüllt"

func prey()->int:
	var who=-1
	var best=INF
	for i in 4:
		if units[i].hp<=0:continue
		var score=units[i].hp+dist(at(i),at(8))*.55-(0 if buddy(i,3.99) else 6)
		if score<best:who=i;best=score
	return who

func jump_cell(target:int,retreat:bool=false)->Vector3i:
	if target<0:return INVALID
	var origin=at(8)
	var best=INF
	var choice=INVALID
	var ideal=5 if retreat else 4 if units[8].hp>30 else 1
	for x in range(maxi(0,origin.x-8),mini(size,origin.x+9)):
		for y in range(maxi(0,origin.y-8),mini(size,origin.y+9)):
			var c=Vector3i(x,y,roofs.get(Vector2i(x,y),0))
			if rooms.has(xy(c)) or dist(origin,c)>8 or not walkable(c) or fire.has(c):continue
			var score=absf(dist(c,at(target))-ideal)+dist(c,origin)*.015
			if c.z>0:score+=2 if ideal==1 else -.7
			if score<best:best=score;choice=c
	return choice

func prepare_leap()->void:
	warning=INVALID
	if stage==2 and units[8].hp>0 and (round_no%2==1 or units[8].hp<=30):
		warning=jump_cell(prey())

func detect()->Array:
	var groups=[]
	for i in range(4,units.size()):
		var u=units[i]
		if not u.waiting:continue
		var remote=exposed(i) and not silent_scans.has(at(i))
		var alert=u.hp<u.max_hp or direct_contacts.has(i) or (fog_enabled and remote)
		for j in 4:
			if units[j].hp and dist(at(j),at(i))<=6 and sees(i,at(j)):alert=true
		if alert and not groups.has(u.alarm):groups.append(u.alarm)
	var out=[]
	for i in range(4,units.size()):
		var u=units[i]
		if u.waiting and groups.has(u.alarm):
			u.waiting=false
			if u.hp:out.append(i)
	return out

func power_plan(i:int,c:Vector3i,target:int)->Dictionary:
	var u=units[i]
	var a=at(i)
	var k:int=u.kind
	if not u.ally or not perk(i,"active") or u.spent or u.hp<=0 or u.ap<=0 or phase!="player":return error("Fähigkeit nicht bereit")
	if not terrain_exists(c) or dist(a,c)>[3,4,0,2,4,5,4,0][k]:return error("Außer Reichweite")
	if k in [2,7] and c!=a:return error("Auf eigenen Agenten klicken")
	if k in [1,3] and (target<4 or units[target].hp<=0 or at(target)!=c or not exposed(target)):return error("Sichtbaren Feind wählen")
	if c!=a and (c.z!=a.z or wall_trace(a,c,true) or not obstruction(a,c,true).is_empty()):return error("Freie Sicht auf gleicher Ebene nötig")
	var landing=INVALID
	if k in [0,4,6]:
		if not walkable(c) or fire.has(c):return error("Freies Landefeld wählen")
		landing=c
	if k==1:
		var best=INF
		for d in DIRS.slice(0,4):
			var f=c+Vector3i(d.x,d.y,0)
			if not walkable(f,i) or fire.has(f) or not passage(f,c) or wall_trace(f,c,true) or wall_trace(a,f,true) or not obstruction(a,f).is_empty():continue
			if dist(a,f)<=4 and dist(a,f)<best:best=dist(a,f);landing=f
		if landing==INVALID:return error("Kein freier Platz am Gegner")
	var tiles=[c]
	if k in [0,5,6]:tiles=area_tiles(c)
	if k==4:tiles=area_tiles(a)
	if k in [2,7]:
		tiles=[]
		for j in units.size():
			if units[j].hp>0 and units[j].ally==(k==2) and dist(a,at(j))<=(3 if k==2 else 6) and (k==2 or exposed(j)):tiles.append(at(j))
	return {"title":Roster.SPECIAL[k][0],"landing":landing,"origin":a,"cell":c,"target":target,"tiles":tiles,"chance":100,"cost":1}

func use_power(i:int,q:Dictionary)->void:
	var u=units[i]
	var k=u.kind
	u.ap-=1;u.spent=true
	if q.landing!=INVALID:
		u.cell=xy(q.landing);u.level=q.landing.z
	if k==4:
		for f in q.tiles:smoke[f]=round_no+1
	if k==6:
		for f in q.tiles:
			var p=prop_at(f)
			if p>=0 and props[p].kind==3:destroy_prop(p)
	for j in units.size():
		var v=units[j]
		if v.hp<=0:continue
		if k==2 and v.ally and dist(at(i),at(j))<=3:v.barrier+=4
		if v.ally:continue
		if k==7 and dist(at(i),at(j))<=6:v.marked=true;silent_scans.erase(at(j))
		if at(j) not in q.tiles:continue
		match k:
			0,6:
				wound(j,3)
				if k==0 and v.hp>0:push_away(i,j)
			1,3:
				wound(j,4)
				if k==1:v.bleed=2
				else:v.stun=true;v.ap=0
			5:v.pin=maxi(1,v.pin)
	record(u.name+" · "+q.title)
