extends Node2D
## Render-only prop scene. footprint stays in GridModel in world coordinates.
const Iso = preload("res://scripts/iso.gd")
const FONT = preload("res://assets/BarlowCondensed_700Bold.ttf")
var item: Dictionary
var map_size = 20
var view_turn = 0

func configure(p: Dictionary, size: int, turn: int) -> void:
	item = p
	map_size = size
	view_turn = turn
	update_projection()

func update_projection() -> void:
	var cell = Vector2(item.cell)
	var extent = Vector2(item.extent)
	var v = Iso.view_cell(cell+(extent-Vector2.ONE)*0.5,map_size,view_turn)
	position = Iso.project(cell+(extent-Vector2.ONE)*0.5,map_size,view_turn)
	var depth = (v.x+v.y-(map_size-1))*Iso.HALF_H+(extent.x+extent.y-2)*Iso.HALF_H*0.5
	z_index = clampi(roundi(depth)+600,1,2000)
	queue_redraw()

func fill_face(points: Array, col: Color) -> void:
	var f = PackedVector2Array(points)
	draw_colored_polygon(f,col)
	f.append(f[0])
	draw_polyline(f,Color("#0c1728"),2,true)

func cuboid(ext: Vector2, height: float, col: Color, margin: float = 0.90) -> PackedVector2Array:
	var a = Vector2(-(ext.x-ext.y)*Iso.HALF_W*0.5,-(ext.x+ext.y)*Iso.HALF_H*0.5)*margin
	var b = Vector2((ext.x+ext.y)*Iso.HALF_W*0.5,(ext.x-ext.y)*Iso.HALF_H*0.5)*margin
	var c = -a
	var d = -b
	# a must have the back-most x-coordinate.
	a.x = -(ext.x-ext.y)*Iso.HALF_W*0.5*margin
	# Compute corners by projecting (-w/2,-d/2), (+w/2,-d/2), (+w/2,+d/2), (-w/2,+d/2).
	a.x = (ext.y-ext.x)*Iso.HALF_W*0.5*margin
	c.x = -a.x
	var z = Vector2(0,-height)
	fill_face([a+Vector2(12,9),b+Vector2(12,9),c+Vector2(12,9),d+Vector2(12,9)],Color(0.015,0.035,0.07,0.5))
	fill_face([d,c,c+z,d+z],col.darkened(0.43))
	fill_face([b,c,c+z,b+z],col.darkened(0.25))
	fill_face([a+z,b+z,c+z,d+z],col.lightened(0.15))
	return PackedVector2Array([a,b,c,d])

func _draw() -> void:
	if item.is_empty():
		return
	var kind: int = item.kind
	var extent = Vector2(item.extent)
	if view_turn%2:
		extent = Vector2(extent.y,extent.x)
	match kind:
		1,2:
			var color = Color("#287a93") if kind==1 else Color("#b14c46")
			var corners = cuboid(extent,54,color)
			for k in range(1, max(2,roundi(extent.x*8))):
				var t = float(k)/maxf(2,extent.x*8)
				var p = corners[3].lerp(corners[2],t)
				draw_line(p-Vector2(0,3),p-Vector2(0,52),color.darkened(0.35),2)
			for k in range(1,max(2,roundi(extent.y*8))):
				var t = float(k)/maxf(2,extent.y*8)
				var p = corners[1].lerp(corners[2],t)
				draw_line(p-Vector2(0,3),p-Vector2(0,52),color.darkened(0.35),2)
			draw_line(corners[3]-Vector2(0,53),corners[2]-Vector2(0,53),color.lightened(.55),2)
			draw_line(corners[1]-Vector2(0,53),corners[2]-Vector2(0,53),color.lightened(.55),2)
		3:
			var p = cuboid(Vector2(.48,.48),25,Color("#9a6e3c"))
			draw_line(p[3]-Vector2(0,25),p[2],Color("#e4b66f"),3)
			draw_line(p[2]-Vector2(0,25),p[3],Color("#d6aa67"),3)
		4:
			var height = 28.0
			draw_rect(Rect2(-12,-height,24,height),Color("#7f253b"))
			draw_rect(Rect2(-11,-18,22,4),Color("#f16c59"))
			draw_ellipse_local(Vector2(0,-height),Vector2(12,5),Color("#c04c53"))
			draw_ellipse_local(Vector2(0,0),Vector2(12,4),Color("#541e32"))
			draw_line(Vector2(-11,-26),Vector2(-11,0),Color("#ed896f"),2)
		5:
			draw_ellipse_local(Vector2.ZERO,Vector2(45,19),Color(1.0,.62,.22,.11))
			draw_ellipse_local(Vector2.ZERO,Vector2(26,11),Color(1.0,.7,.25,.13))
			draw_line(Vector2(0,0),Vector2(0,-93),Color("#0c1522"),7)
			draw_line(Vector2(-1,0),Vector2(-1,-93),Color("#8393a2"),2)
			draw_rect(Rect2(-17,-98,33,8),Color("#1c2b40"))
			draw_rect(Rect2(-14,-94,27,4),Color("#ffdb84"))
		11:
			cuboid(Vector2(.55,.55),20,Color("#6c7478"))
		14:
			cuboid(Vector2(.65,.65),28,Color("#b07931"))
			draw_line(Vector2.ZERO,Vector2(0,-105),Color("#bd893c"),12)
			draw_line(Vector2(0,-100),Vector2(52,-90),Color("#e0aa53"),8)
			draw_line(Vector2(49,-90),Vector2(49,-26),Color("#4a5e77"),2)
		20:
			var color = Color("#445d73")
			var p = cuboid(extent,92,color,0.98)
			var roof = PackedVector2Array([p[0]-Vector2(0,92),p[1]-Vector2(0,92),p[2]-Vector2(0,92),p[3]-Vector2(0,92),p[0]-Vector2(0,92)])
			draw_polyline(roof,item.color,3,true)
			for i in range(1,roundi(extent.x*2)):
				var t = float(i)/maxf(1,extent.x*2)
				var a = p[3].lerp(p[2],t)
				draw_line(a-Vector2(0,12),a-Vector2(0,80),Color("#233448"),4)
			draw_string(FONT,Vector2(-80,-85),str(item.title),HORIZONTAL_ALIGNMENT_CENTER,160,20,item.color)
		_:
			cuboid(extent,27,Color("#63707c"))

func draw_ellipse_local(center: Vector2,radius: Vector2,col: Color) -> void:
	var a = PackedVector2Array()
	for i in 30:
		var q = TAU*i/30
		a.append(center+Vector2(cos(q),sin(q))*radius)
	draw_colored_polygon(a,col)
