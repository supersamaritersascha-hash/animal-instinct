extends Node2D
## Weapon, torso, shoulder pads, hands and legs are composed by the original
## HTML renderer into actual animation frames. Godot selects and draws them.
const Iso = preload("res://scripts/iso.gd")
const Art = preload("res://scripts/visual_assets.gd")
const FONT = preload("res://assets/BarlowCondensed_700Bold.ttf")
const INK = Color("#070e20")
const WEAPONS = ["Schläger","Katana","Schrotflinte","Sturmgewehr","Sturmgewehr","Katana","Schrotflinte","Sturmgewehr"]
const MAX_HP = [13,10,15,11,7,8,12,10]
const SCALE = 2.0
var world_cell: Vector2
var facing_world = Vector2.RIGHT
var kind = 0
var unit_name = ""
var ally = true
var selected = false
var moving = false
var view_turn = 0
var map_size = 20
var idle_phase = 0.0
var walk_phase = 0.0
var front: Texture2D
var rear: Texture2D
var weapon_name = ""
var accent: Color

func configure(data: Dictionary, size: int) -> void:
	world_cell = Vector2(data.cell)
	kind = data.kind
	ally = data.ally
	unit_name = data.name
	map_size = size
	var base = "mammal_%d" % kind if ally else "insect_%d" % (kind-4)
	front = load("res://assets/actors/%s_front.png" % base)
	rear = load("res://assets/actors/%s_rear.png" % base)
	weapon_name = WEAPONS[kind]
	accent = Color("#51ffeb") if ally else Color("#ff5164")
	if not ally:
		facing_world = Vector2.LEFT
	update_projection()

func update_projection() -> void:
	position = Iso.project(world_cell, map_size, view_turn)
	z_index = clampi(roundi(position.y)+600, 1, 2000)
	queue_redraw()

func view_facing() -> Vector2:
	return Iso.direction(facing_world, view_turn)

func facing_sign() -> float:
	var d = view_facing()
	return -1.0 if d.x-d.y<0 else 1.0

func current_frame() -> Dictionary:
	var d = view_facing()
	var index = floori(fposmod(walk_phase,TAU)/TAU*12) if moving else floori(idle_phase*4)
	return Art.actor_frame(kind,d.x+d.y<0,moving,index)

func _process(delta: float) -> void:
	idle_phase += delta*0.50
	queue_redraw()

func hit_test(p: Vector2) -> bool:
	var local = p-position
	local.x *= facing_sign()
	return Art.destination(current_frame(),SCALE).grow(2).has_point(local)

func oval_shape(center: Vector2,radius: Vector2) -> PackedVector2Array:
	var polygon=PackedVector2Array()
	for i in 32:
		var angle=TAU*i/32
		polygon.append(center+Vector2(cos(angle)*radius.x,sin(angle)*radius.y))
	return polygon

func _draw() -> void:
	if not front:
		return
	draw_colored_polygon(oval_shape(Vector2(0,1),Vector2(29,11)),Color("#040d1cb3"))
	draw_colored_polygon(oval_shape(Vector2(0,1),Vector2(20,7)),Color("#030a18b0"))
	if selected:
		var ring=Iso.diamond(Vector2.ZERO,0.78)
		draw_polyline(PackedVector2Array([ring[0],ring[1],ring[2],ring[3],ring[0]]),Color("#ffce45"),3,true)
	else:
		var ring=oval_shape(Vector2.ZERO,Vector2(25,10))
		ring.append(ring[0])
		draw_polyline(ring,Color(accent,0.72),2,true)
	var frame=current_frame()
	var box=Art.destination(frame,SCALE)
	draw_set_transform(Vector2.ZERO,0,Vector2(facing_sign(),1))
	Art.draw_frame(self,frame,SCALE)
	draw_set_transform(Vector2.ZERO)
	# Same full-HP presentation, not yet a playable combat system.
	var y = minf(-81.0,box.position.y-5)
	draw_rect(Rect2(-24,y,48,6),INK)
	draw_rect(Rect2(-22,y+1,44,4),accent)
	if selected:
		draw_string(FONT,Vector2(-45,y-5),unit_name,HORIZONTAL_ALIGNMENT_CENTER,90,16,Color("#ffe09a"))
