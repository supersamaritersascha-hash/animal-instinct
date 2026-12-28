extends Node2D
const Iso=preload("res://scripts/iso.gd")
const FONT=preload("res://assets/BarlowCondensed_700Bold.ttf")
@onready var board=get_parent()
func outline(c:Vector3i,col:Color,width:float=1.5)->void:
	var p=Iso.diamond(board.screen_pos(c),.94);p.append(p[0]);draw_polyline(p,col,width,true)
func _draw()->void:
	if not board or board.model.units.is_empty():return
	var m=board.model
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
	if not board.marked.is_empty():
		var c:Vector3i=board.marked.cell
		var color=Color("#ffce45")
		outline(c,color,2)
		if board.mode in ["frag","smoke"] or (board.mode=="kit" and m.units[board.selected_index].kit==6):
			for f in m.area_tiles(c):
				if board.show_cell(f):draw_colored_polygon(Iso.diamond(board.screen_pos(f),.94),Color(.9,.33,.14,.25) if board.mode!="smoke" else Color(.6,.7,.8,.25))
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
			"shot":draw_line(e.a,e.b,color,2,true)
			"slash":draw_arc(e.b,20,-.8,1.2,12,color,4,true)
			"blast":draw_circle(e.b,10+t*60,Color(color,.3*(1-t)))
			"arc":
				var p=e.a.lerp(e.b,t)-Vector2(0,100*sin(PI*t))
				draw_circle(p,5,color)
	for msg in board.messages:
		draw_string(FONT,msg.pos-Vector2(50,msg.age*32),msg.text,HORIZONTAL_ALIGNMENT_CENTER,100,20,Color(msg.color,1-msg.age))
