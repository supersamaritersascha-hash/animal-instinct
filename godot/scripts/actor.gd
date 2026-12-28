extends Node2D
## Uses the source sprite portraits, with a separate articulated lower body.
## The torso retains its painted shoulder pads; arms remain behind the torso.
const Iso = preload("res://scripts/iso.gd")
const FONT = preload("res://assets/BarlowCondensed_700Bold.ttf")
const INK = Color("#071221")
var world_cell: Vector2
var facing_world = Vector2.RIGHT
var kind = 0
var unit_name = ""
var ally = true
var selected = false
var moving = false
var view_turn = 0
var map_size = 20
var phase = 0.0
var front: Texture2D
var rear: Texture2D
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
	accent = [Color("#ff9137"),Color("#28ebda"),Color("#ffd45b"),Color("#97e467")][kind] if ally else Color("#f55272")
	if not ally:
		facing_world = Vector2.LEFT
	update_projection()

func update_projection() -> void:
	position = Iso.project(world_cell, map_size, view_turn)
	z_index = clampi(roundi(position.y)+600, 1, 2000)
	queue_redraw()

func _process(delta: float) -> void:
	phase += delta * (16.0 if moving else 2.4)
	queue_redraw()

func segment(a: Vector2, b: Vector2, width: float, color: Color) -> void:
	draw_line(a,b,INK,width+3,true)
	draw_line(a,b,color,width,true)
	draw_circle(b,width*0.49,color)

func _draw() -> void:
	if not front:
		return
	var shadow = PackedVector2Array()
	for i in 28:
		var angle = TAU*i/28.0
		shadow.append(Vector2(cos(angle)*27,sin(angle)*10))
	draw_colored_polygon(shadow,Color(0.01,0.02,0.04,0.7))
	if selected:
		var ring = Iso.diamond(Vector2.ZERO,0.88)
		draw_polyline(PackedVector2Array([ring[0],ring[1],ring[2],ring[3],ring[0]]),Color("#5cffe3"),3,true)
	var direction = Iso.direction(facing_world, view_turn)
	var left = -1.0 if direction.x-direction.y < 0 else 1.0
	var from_back = direction.x+direction.y < 0
	var gait = sin(phase) if moving else 0.0
	var bob = abs(gait)*3 if moving else sin(phase)*0.8
	for side in [-1,1]:
		var hip = Vector2(side*8,-23+bob)
		var knee = Vector2(side*8+gait*side*6, -12)
		var foot = Vector2(side*11+gait*side*9, -maxf(0,gait*side)*5)
		segment(hip,knee,11,Color("#415771"))
		segment(knee,foot,8,Color("#263749"))
		draw_rect(Rect2(foot-Vector2(6,4),Vector2(14,7)),INK)
		draw_rect(Rect2(foot-Vector2(4,4),Vector2(11,4)),Color("#586a80"))
	# Relaxed arms and gloves sit below, not on top of, the shoulder plates.
	for side in [-1,1]:
		var shoulder = Vector2(side*19,-34+bob)
		var elbow = Vector2(side*23+gait*side*2,-25+bob)
		var hand = Vector2(side*18+gait*side*4,-15+bob)
		segment(shoulder,elbow,7,Color("#46577a"))
		segment(elbow,hand,6,Color("#27394d"))
		draw_circle(hand,4,INK)
		draw_circle(hand,2.7,Color("#566c83"))
	var w = [59,57,62,56,52,53,60,55][kind]
	var tex = rear if from_back else front
	# Existing source portraits face right. Flip only the presentation.
	draw_set_transform(Vector2(0,bob),0,Vector2(left,1))
	draw_texture_rect(tex,Rect2(-w*0.51,-75,w,59),false)
	draw_set_transform(Vector2.ZERO)
	var y = -82.0 + bob
	var bar = Rect2(-20,y,40,4)
	draw_rect(bar,INK)
	draw_rect(Rect2(-18,y+1,36,2),accent)
	if selected:
		draw_string(FONT,Vector2(-40,y-5),unit_name,HORIZONTAL_ALIGNMENT_CENTER,80,14,Color("#a1fff1"))
