extends Node2D
const Iso=preload("res://scripts/iso.gd")
const FONT=preload("res://assets/BarlowCondensed_700Bold.ttf")
@onready var board=get_parent()
func outline(c:Vector3i,col:Color,width:float=1.5)->void:
	var p=Iso.diamond(board.screen_pos(c),.94);p.append(p[0]);draw_polyline(p,col,width,true)
func _draw()->void:
	if not board or board.model.units.is_empty():return
	var m=board.model
	for c in m.caches:
		if board.show_cell(c) and m.seen.has(c):pin(c,"VORRAT",Color("#ffce45"))
	if m.stage==1 and not m.hacked:pin(m.TERMINAL,"RELAY   /   X",Color("#ff69c5"))
	for i in m.units.size():
		var u=m.units[i]
		var a=board.actors[i]
		if not a.visible or not u.hp:continue
		if u.sting>=0 and not u.stun and m.units[u.sting].hp:
			outline(m.at(u.sting),Color("#ffe252"),3.5)
			pin(m.at(u.sting),"STACHEL !",Color("#ffdc58"))
		if u.screen!=Vector2i.ZERO and not u.stun:
			var d=Iso.direction(Vector2(u.screen),board.turn)
			var g=a.position+Vector2(32*(d.x-d.y),14*(d.x+d.y))
			var v=Vector2(26*(d.x+d.y),-11*(d.x-d.y))
			draw_colored_polygon(PackedVector2Array([g-v,g+v,g+v-Vector2(0,40),g-v-Vector2(0,40)]),Color("#ab98ff99"))
		var info=[]
		if u.waiting:info.append("Zzz")
		if u.stun:info.append("Betäubt")
		if u.designated:info.append("Ziel")
		if u.poison:info.append("Gift "+str(u.poison))
		if u.bleed:info.append("Blutung "+str(u.bleed))
		if u.pin:info.append("Druck")
		if u.barrier:info.append("Schild "+str(u.barrier))
		if u.vulnerable:info.append("Offen")
		if info.size() and not a.other_floor:
			draw_string(FONT,a.position-Vector2(95,124)," · ".join(info),HORIZONTAL_ALIGNMENT_CENTER,190,15,Color("#ffd564"))
	if board.grid:
		for x in m.size:
			for y in m.size:
				var c=Vector3i(x,y,m.roofs.get(Vector2i(x,y),0) if not board.ground_view else 0)
				if board.show_cell(c):outline(c,Color("#8af5ff38"),1)
	for c in board.reach:
		if not board.show_cell(c) or not m.seen.has(c):continue
		var path=board.reach[c]
		if path.is_empty():continue
		var cost=ceili(float(path.size())/m.pace(board.selected_index))
		var p=board.screen_pos(c)
		draw_circle(p,2,Color("#53e6dc93") if cost==1 else Color("#ffce4593"))
	for c in board.route:
		if board.show_cell(c):
			draw_colored_polygon(Iso.diamond(board.screen_pos(c),.94),Color(.18,.92,.79,.19));outline(c,Color("#58fbd8aa"))
	if m.in_bounds(board.hover) and board.marked.is_empty() and board.show_cell(board.hover):
		outline(board.hover,Color("#ffce45ab"))
	if board.mode=="power":
		var p=board.marked if not board.marked.is_empty() else {"cell":board.hover,"target":board.hover_target}
		if m.in_bounds(p.cell):
			var q=m.power_plan(board.selected_index,p.cell,p.target)
			for tile in q.get("tiles",[]):
				if board.show_cell(tile):outline(tile,Color("#84ffe2b8"),2)
			if q.get("landing",m.INVALID)!=m.INVALID:outline(q.landing,Color("#ffe296"),3)
	if board.mode in ["frag","smoke"] and board.marked.is_empty() and m.in_bounds(board.hover):
		var q=m.throw_plan(board.selected_index,board.hover,board.mode)
		for c in q.get("tiles",[]):
			if board.show_cell(c):outline(c,Color("#ff8862") if board.mode=="frag" else Color("#bcdeff"),2.4)
	if not board.marked.is_empty():
		var c:Vector3i=board.marked.cell
		var color=Color("#ffce45")
		outline(c,color,2)
		if board.mode in ["frag","smoke"] or (board.mode=="kit" and m.units[board.selected_index].kit==6):
			for f in m.area_tiles(c):
				if board.show_cell(f):draw_colored_polygon(Iso.diamond(board.screen_pos(f),.94),Color(.9,.33,.14,.25) if board.mode!="smoke" else Color(.6,.7,.8,.25))
		elif board.mode.is_empty() and m.units[board.selected_index].weapon in [7,9]:
			var cells=m.area_tiles(c) if m.units[board.selected_index].weapon==7 else m.flame_cells(board.selected_index,c)
			for tile in cells:outline(tile,Color("#ff8862"),2.4)
	for c in m.webs:
		if board.show_cell(c) and m.seen.has(c):
			draw_colored_polygon(Iso.diamond(board.screen_pos(c),.9),Color(.67,.83,.88,.17));outline(c,Color("#d0eff19c"))
			var p=Iso.diamond(board.screen_pos(c),.8);draw_line(p[0],p[2],Color("#aacee6ad"),1);draw_line(p[1],p[3],Color("#aacee6ad"),1)
	if board.sight_guide:
		for c in m.visible_cells:
			if board.show_cell(c) and m.sees(board.selected_index,c):draw_circle(board.screen_pos(c),2,Color("#5fffe9ac"))
	for i in m.memory:
		var mem=m.memory[i]
		if not m.exposed(i) and m.round_no-int(mem.round)<=2 and board.show_cell(mem.pos):
			var p=board.screen_pos(mem.pos);draw_string(FONT,p-Vector2(20,25),"? R%d"%mem.round,HORIZONTAL_ALIGNMENT_CENTER,40,18,Color("#a3b2cc"))
	for e in board.effects:
		var t=e.age/e.life;var color=Color(e.color,1.0-t)
		match e.kind:
			"frag","smoke":grenade(e,t)
			"explosion":detonation(e.b,t)
			"swing","cut","reverse":strike(e,t)
			"jet":draw_jet(e,t)
			"case":
				var p=e.a+Vector2(e.b.x*39*t,23*t-26*sin(PI*t))
				var r=Vector2.from_angle(13*t)*3.3
				draw_line(p-r,p+r,color,2.4)
			"shock","dust","howl","spark","shield","fang":burst(e,t,color)
			"shot":
				if not e.get("behind",false):draw_shot(self,e)
			"drone":draw_scout(e)
			"slash":
				var start=(e.a-e.b).angle()-1.65+t*2.35
				for j in 10:
					var f=j*.14
					draw_arc(e.b,29-5*t,start+f,start+f+.16,3,Color(color,(1-t)*(j+1)*.1),1+j*.41,true)
			"blast":draw_circle(e.b,10+t*60,Color(color,.3*(1-t)))
			"arc":
				var p=e.a.lerp(e.b,t)-Vector2(0,100*sin(PI*t))
				draw_circle(p,5,color)
	for msg in board.messages:
		draw_string(FONT,msg.pos-Vector2(50,msg.age*32),msg.text,HORIZONTAL_ALIGNMENT_CENTER,100,20,Color(msg.color,1-msg.age))

func pin(c:Vector3i,title:String,color:Color):
	var p=board.screen_pos(c)
	var w=FONT.get_string_size(title,HORIZONTAL_ALIGNMENT_CENTER,-1,16).x+14
	draw_line(p,p-Vector2(0,22),color,2)
	draw_rect(Rect2(p-Vector2(w*.5,42),Vector2(w,22)),Color("#051327e8"))
	draw_string(FONT,p-Vector2(w*.5,26),title,HORIZONTAL_ALIGNMENT_CENTER,w,16,color)

const Plume=preload("res://scripts/plume.gd")
var clouds={}
func reset_clouds():
	for node in clouds.values():node.queue_free()
	clouds.clear()

func sync_clouds():
	var active={}
	for group in [board.model.fire,board.model.smoke]:
		var burning=is_same(group,board.model.fire)
		for cell in group:
			if not board.show_cell(cell):continue
			var key=Vector4i(cell.x,cell.y,cell.z,int(burning))
			active[key]=true
			if not clouds.has(key):
				clouds[key]=Plume.new()
				board.add_child(clouds[key])
			clouds[key].configure(board,cell,burning)
	for key in clouds.keys():
		if not active.has(key):
			var node=clouds[key]
			if board.show_cell(Vector3i(key.x,key.y,key.z)):node.fading=true
			else:node.queue_free()
			clouds.erase(key)

func draw_jet(e,t:float):
	var a=e.a
	if e.shooter.action=="attack" and t<.69:a=e.shooter.muzzle_location()
	var axis=e.b-a
	var normal=axis.normalized().orthogonal()
	var head=minf(t*3.7,1.0)
	var tail=clampf((t-.62)*2.65,0,1)
	var span=1-.6*tail
	for j in 32:
		var f=lerpf(tail,head,(31-j)/31.0)
		var wave=t*27-f*12
		var r=(3+22*f)*span*(1+.18*sin(wave*2.4))
		var p=a+axis*f+normal*(sin(wave)*r*.35)-Vector2(0,f*f*8)
		draw_texture_rect(Plume.glow,Rect2(p-Vector2.ONE*r*2,Vector2.ONE*r*4),false,Color(1,.25,.02,.22))
		draw_circle(p,r,Color(1,.25+.33*(1-f),.04,.8*(1-tail)))
		draw_circle(p,r*.58,Color(1,.84,.21,.9*(1-tail)))
		if f<.65:draw_circle(p,r*.26,Color(1,1,.84,1-tail))
	for j in 25:
		var f=fposmod(t*1.9+.618*j,1.0)
		if f>head or f<tail:continue
		var p=a+axis*f+normal*f*31*sin(j*83.1)-Vector2(0,17*f*f)
		draw_line(p,p+axis.normalized()*5,Color("#ffe589"),2)

func burst(e,t:float,col:Color):
	var p=e.a
	match e.kind:
		"shield":
			for j in 3:
				var f=fposmod(t+j/3.0,1)
				draw_polyline(board.actors[0].oval_shape(p-Vector2(0,f*77),Vector2(35,13)),col,2,true)
			for j in 6:
				var v=p+Vector2(28*sin(j*5),-58*t-10*cos(j*3))
				draw_line(v-Vector2(0,4),v+Vector2(0,4),col,2)
				draw_line(v-Vector2(4,0),v+Vector2(4,0),col,2)
		"howl","shock":
			var radius=300 if e.kind=="howl" else 105
			for j in 3:
				var r=radius*clampf((t-.12*j)*1.3,0,1)
				if r>0:draw_polyline(board.actors[0].oval_shape(p,Vector2(r,r*.43)),col,3,true)
			if e.kind=="shock":draw_circle(p,50*(1-t),Color(1,.97,.84,.48*(1-t)))
		"fang":
			for j in [-1,1]:
				var y=j*28*absf(1-2*t)
				draw_arc(p+Vector2(0,y),24,-PI if j<0 else 0,0 if j<0 else PI,16,col,3)
				for x in [-12,12]:
					var v=p+Vector2(x,y)
					draw_line(v,v-Vector2(0,j*15),col,4)
		"dust","spark":
			for j in 15:
				var v=Vector2.from_angle(j*2.4)*(.55+.45*absf(sin(j*9.1)))
				if e.kind=="dust":
					var c=p+v*Vector2(53,21)*sqrt(t)-Vector2(0,16*t)
					draw_texture_rect(Plume.clouds[j%3],Rect2(c-Vector2.ONE*15,Vector2.ONE*30),false,Color(col,col.a*.62))
				else:
					var b=p+v*54*t+Vector2(0,28*t*t)
					draw_line(b,b+v*10,col,2)

func draw_scout(e:Dictionary):
	var t:float=e.age
	var f=clampf(t/e.flight,0,1)
	var travel=smoothstep(.10,1.0,f)
	var elapsed=t-e.flight
	var exit_phase=smoothstep(1.09,1.42,elapsed)
	var opacity=minf(1,t*9)*(1-exit_phase)
	var p=e.a.lerp(e.b-Vector2(0,115),travel)
	p.y-=42*smoothstep(0,.32,t)*(1-travel)+28*sin(PI*travel)+42*exit_phase+sin(t*11)*2
	var cyan=Color("#62ffed")
	if elapsed>-.05:
		var q=smoothstep(-.05,.64,elapsed)
		var center=e.b-Vector2(0,75*(1-q))
		var width=21+34*q
		var strength=opacity*(1-smoothstep(.65,.97,elapsed))
		draw_colored_polygon(PackedVector2Array([p,center-Vector2(width,0),center+Vector2(width,0)]),Color(cyan,.18*strength))
		for s in [-1,1]:
			draw_line(p,center+Vector2(s*width,0),Color(cyan,.59*strength),1.2,true)
		draw_line(center-Vector2(width,0),center+Vector2(width,0),Color(cyan,strength),2.6,true)
		draw_texture_rect(Plume.glow,Rect2(center-Vector2(width,10),Vector2(width*2,20)),false,Color(cyan,.82*strength))
		for j in 2:
			var progress=clampf((elapsed-.24-j*.19)/.88,0,1)
			if progress<=0 or progress>=1:continue
			var radius=Vector2(56,24)*sqrt(2.0)*e.radius*progress
			var ring=board.actors[0].oval_shape(e.b,radius)
			ring.append(ring[0])
			draw_polyline(ring,Color(cyan,.85*sin(PI*progress)),2.5,true)
			if not j:draw_colored_polygon(ring.slice(0,32),Color(cyan,.095*sin(PI*progress)))
	draw_set_transform(p,signf(e.b.x-e.a.x)*sin(f*TAU)*.17,Vector2.ONE*1.25)
	var ink=Color(Color("#071322"),opacity)
	var steel=Color(Color("#aecadb"),opacity)
	for side in [-1,1]:
		var hub=Vector2(side*14,-7)
		var arm=PackedVector2Array([Vector2(0,2),Vector2(side*14,-2),hub])
		draw_polyline(arm,ink,6)
		draw_polyline(arm,steel,3)
		draw_colored_polygon(board.actors[0].oval_shape(hub,Vector2(12,3)),Color(cyan,.28*opacity))
		var blade=Vector2(11*cos(t*111),2*sin(t*111))
		draw_line(hub-blade,hub+blade,Color(Color.WHITE,opacity),1.7)
		draw_rect(Rect2(hub-Vector2(2,2),Vector2(4,6)),ink)
		draw_rect(Rect2(hub-Vector2(1,2),Vector2(2,2)),Color(cyan if side<0 else Color("#ff5064"),opacity))
	draw_rect(Rect2(-9,-5,18,14),ink)
	draw_rect(Rect2(-7,-4,14,5),steel)
	draw_rect(Rect2(-6,1,12,6),Color(Color("#385272"),opacity))
	draw_circle(Vector2(0,4),4,ink)
	draw_circle(Vector2(0,4),2.8,Color(cyan,opacity))
	draw_texture_rect(Plume.glow,Rect2(-11,-7,22,22),false,Color(cyan,.62*opacity))
	draw_circle(Vector2(-1,3),1,Color(Color.WHITE,opacity))
	draw_set_transform(Vector2.ZERO)

func grenade(e,t:float):
	var f=minf(1,t/.85)
	var h=420*f*(1-f) if t<.85 else 7*sin((t-.85)/.15*PI)
	var base=e.a.lerp(e.b,f)
	var p=base-Vector2(0,h+6)
	var smoke=e.kind=="smoke"
	var ink=Color("#101725")
	draw_colored_polygon(board.actors[0].oval_shape(base,Vector2(9,4)),Color(0,0,0,.32*f))
	draw_set_transform(p,signf(e.b.x-e.a.x)*TAU*f,Vector2.ONE*1.17)
	draw_arc(Vector2(5,-9),3.2,0,TAU,12,Color("#d4dadd"),1.5)
	draw_rect(Rect2(-4,-11,8,7),ink)
	if smoke:
		draw_rect(Rect2(-7,-7,14,17),ink)
		draw_rect(Rect2(-5,-6,10,14),Color("#adc9df"))
		draw_rect(Rect2(-5,-1,10,6),Color("#287695"))
		draw_rect(Rect2(-4,-6,2,13),Color("#efffffaa"))
	else:
		draw_colored_polygon(board.actors[0].oval_shape(Vector2(0,1),Vector2(8,9)),ink)
		for j in 3:
			for i in 3:
				var pos=Vector2((i-1)*4,(j-1)*5)-Vector2(1,1)
				draw_rect(Rect2(pos,Vector2(3,4)),[Color("#c1c584"),Color("#7f9050"),Color("#566936")][i])
		draw_rect(Rect2(-5,-7,10,2),Color("#ffb32f"))
	draw_polyline(PackedVector2Array([Vector2(-3,-10),Vector2(5,-10),Vector2(9,1)]),Color("#dce1db"),2)
	draw_set_transform(Vector2.ZERO)

func detonation(p:Vector2,t:float):
	var f=1-pow(1-t,4)
	var center=p-Vector2(0,12+29*t)
	var ring=board.actors[0].oval_shape(p,Vector2(127,54)*f)
	ring.append(ring[0])
	draw_polyline(ring,Color(1,.79,.43,pow(1-t,3)),5*(1-t)+1,true)
	for j in 13:
		var dir=Vector2.from_angle(2.4*j)
		var v=center+dir*Vector2(55,37)*f-Vector2(0,t*39)
		var size=32+f*(46+20*sin(j*91))
		draw_texture_rect(Plume.clouds[j%3],Rect2(v-Vector2.ONE*size*.5,Vector2.ONE*size),false,Color(.55,.45,.44,.74*sin(t*PI)))
	for j in 12:
		var v=center+Vector2.from_angle(2.4*j)*Vector2(49,31)*f
		var r=(40+13*sin(j*77.1))*(1-t)
		draw_texture_rect(Plume.glow,Rect2(v-Vector2.ONE*r*2,Vector2.ONE*r*4),false,Color(1,.22,.025,1-t))
		draw_circle(v,r*.64,Color(1,.64,.09,pow(1-t,3)))
	var flash=clampf(1-t*3,0,1)
	draw_texture_rect(Plume.glow,Rect2(center-Vector2.ONE*112,Vector2.ONE*224),false,Color(1,1,.84,flash))
	for j in 30:
		var d=Vector2.from_angle(j*2.4)*(.55+.45*absf(sin(j*8.6)))
		var v=p+d*Vector2(130,88)*f+Vector2(0,100*t*t-136*t)
		draw_line(v,v+d*13,Color(1,.81,.24,1-t),2.3)
		if j%3==0:draw_line(v,v+Vector2.from_angle(t*22+j)*6,Color(.14,.08,.04,1-t),4)

func strike(e,t:float):
	var heavy=e.kind=="swing"
	var dir=(e.b-e.a).normalized()
	var length=e.a.distance_to(e.b)
	var side=dir.orthogonal()*(-1 if e.kind=="reverse" else 1)
	for j in 17:
		var f=j/16.0
		var angle=(t*1.8+f*.9-1.42)
		var a=e.a+dir*length*cos(angle)+side*44*sin(angle)
		var b=e.a+dir*length*cos(angle+.064)+side*44*sin(angle+.064)
		draw_line(a,b,Color(e.color,(1-t)*f*.66),1+f*(14 if heavy else 7),true)
		draw_line(a,b,Color(1,.98,.85,(1-t)*f),1+f*2,true)
	if heavy:
		draw_arc(e.b,9+32*t,0,TAU,28,Color(1,.69,.34,1-t),3,true)
	else:
		var slash=(side+dir*.52).normalized()*43
		draw_line(e.b-slash*(1-t),e.b+slash,Color(.84,1,1,1-t),3,true)

func draw_shot(layer:Node2D,e:Dictionary):
	var t=e.age/e.life
	var color=Color(e.color,1.0-t)
	var start=e.a
	if e.has("shooter") and e.shooter.action in ["attack","pistol"]:
		start=e.shooter.muzzle_location(e.slot)
	var dir=start.direction_to(e.b)
	var side=dir.orthogonal()
	var tip=start.lerp(e.b,minf(1,.52+t*1.9))
	layer.draw_line(start.lerp(tip,maxf(0,(t-.36)*1.56)),tip,color,1.6,true)
	var size=(1-t)*(24 if e.has("shooter") and e.shooter.kind==11 else 17)
	if size>1:
		layer.draw_colored_polygon(PackedVector2Array([start,start+side*size*.35+dir*size*.28,start+dir*size,start-side*size*.28+dir*size*.3]),Color(1,.54,.11,.82*(1-t)))
		layer.draw_line(start,start+dir*size*.65,Color("#fff9d1"),3)
		layer.draw_circle(start,3.8*(1-t),Color("#fff5bf"))
