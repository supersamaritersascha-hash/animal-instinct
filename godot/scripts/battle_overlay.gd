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
	if m.stage==1:
		if not m.hacked:pin(m.TERMINAL,"RELAY   /   X",Color("#ff69c5"))
		for c in m.area_tiles(m.EXIT):
			draw_colored_polygon(Iso.diamond(board.screen_pos(c),.96),Color(.15,1,.87,.22))
			outline(c,Color("#4affde"))
		pin(m.EXIT,"FLUCHT",Color("#4affde"))
	if m.stage==2 and m.warning!=m.INVALID:
		for c in m.area_tiles(m.warning):
			draw_colored_polygon(Iso.diamond(board.screen_pos(c),.94),Color(.98,.15,.21,.38))
			outline(c,Color("#ff5a53"))
		pin(m.warning,"SPRUNG !",Color("#ff857d"))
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
		elif board.marked.target>=0:
			draw_dashed_line(board.actors[board.selected_index].position-Vector2(0,34),board.screen_pos(c)-Vector2(0,28),color,2,6)
	for c in m.smoke:
		if not board.show_cell(c):continue
		var p=board.screen_pos(c)
		draw_colored_polygon(Iso.diamond(p,.95),Color(.58,.68,.78,.28))
		for j in 4:draw_circle(p+Vector2(-14+j*9,-12-j*6),12,Color(.7,.82,.9,.13))
	for c in m.fire:
		if board.show_cell(c):
			var p=board.screen_pos(c);draw_colored_polygon(Iso.diamond(p,.9),Color(.96,.24,.05,.27))
			for j in 4:draw_colored_polygon(PackedVector2Array([p+Vector2(j*8-14,0),p+Vector2(j*8-8,-22),p+Vector2(j*8-2,0)]),Color("#ff914d"))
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
			"shot":
				draw_line(e.a,e.b,color,2,true)
				draw_circle(e.a,7*(1-t),Color("#fff5bf"))
			"drone":
				var p=e.a.lerp(e.b,t)-Vector2(0,75*sin(t*PI))
				draw_line(p-Vector2(15,0),p+Vector2(15,0),Color("#adc7d8"),4)
				for side in [-1,1]:
					var r=p+Vector2(side*14,-4)
					var w=Vector2(11*cos(t*200),2*sin(t*200))
					draw_line(r-w,r+w,Color("#c8fff7"),2)
				draw_rect(Rect2(p-Vector2(7,5),Vector2(14,11)),Color("#215364"))
				draw_circle(p,3,Color("#5dffea"))
				if t>.75:draw_arc(e.b,120*(t-.75),0,TAU,28,color,3)
			"slash":draw_arc(e.b,20,-.8,1.2,12,color,4,true)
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
