extends Node2D
const Depth=preload("res://scripts/depth.gd")
var masks:Array=[]
## Weapon, torso, shoulder pads, hands and legs are composed by the original
## HTML renderer into actual animation frames. Godot selects and draws them.
const Iso = preload("res://scripts/iso.gd")
const Art = preload("res://scripts/visual_assets.gd")
const FONT = preload("res://assets/BarlowCondensed_700Bold.ttf")
const INK = Color("#070e20")
const WEAPONS = ["Schläger","Katana","Schrotflinte","Sturmgewehr","Sturmgewehr","Katana","Schrotflinte","Sturmgewehr"]
const MAX_HP = [13,10,15,11,7,8,12,10]
const SCALE = 2.0
var other_floor=false
var world_cell: Vector2
var altitude=0.0
var action=""
var action_progress=0.0
var pose_back=false
var hp=10
var max_hp=10
var ap=0
var last_dir=1.0
var data:Dictionary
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
	self.data=data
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
	var base=Iso.project(world_cell,map_size,view_turn)
	position=base-Vector2(0,altitude)
	z_index=clampi(roundi(base.y+altitude)+1600,1050,2399)
	var v=view_facing()
	if not is_zero_approx(v.x-v.y):last_dir=signf(v.x-v.y)
	queue_redraw()

func view_facing() -> Vector2:
	return Iso.direction(facing_world, view_turn)

func facing_sign() -> float:
	return last_dir

func turn_towards(target:Vector2, elevation:float=0.0) -> void:
	var direction=target-world_cell
	if direction.length()>0.001:facing_world=direction
	update_projection()
	var aim=Iso.project(target,map_size,view_turn)-Vector2(0,elevation)-position
	pose_back=atan2(aim.y,absf(aim.x))<-.18

func current_frame() -> Dictionary:
	# Original faceView mirrors the last horizontal direction; ordinary
	# walking and standing use the front pose, even when moving 'away'.
	if not action.is_empty():
		var count=12 if action in ["attack","climb"] else 10 if action=="reload" else 1
		return Art.action_frame(kind,pose_back or action=="climb",action,mini(count-1,floori(action_progress*count)))
	var index=floori(fposmod(walk_phase,TAU)/TAU*12) if moving else floori(idle_phase*4)
	return Art.actor_frame(kind,false,moving,index)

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
	if not front or data.is_empty():
		return
	hp=int(data.hp);max_hp=int(data.max_hp);ap=int(data.ap)
	if hp<=0:
		if ally:
			draw_rect(Rect2(-16,-11,32,14),Color("#260f1b"))
			draw_rect(Rect2(-3,-13,6,16),Color("#ff7791"))
			draw_rect(Rect2(-8,-8,16,6),Color("#ff7791"))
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
	if masks.is_empty() or other_floor:
		draw_set_transform(Vector2.ZERO,0,Vector2(facing_sign(),1))
		Art.draw_frame(self,frame,SCALE)
		draw_set_transform(Vector2.ZERO)
	else:
		var ghost=Color.WHITE.lerp(accent,.24)
		ghost.a=.32
		Depth.draw(self,Art.texture(frame.page),Art.region(frame),box,facing_sign(),masks,Color.WHITE,ghost)
	if other_floor:return
	# Same full-HP presentation, not yet a playable combat system.
	var y = minf(-81.0,box.position.y-5)
	draw_rect(Rect2(-24,y,48,6),INK)
	draw_rect(Rect2(-22,y+1,44*float(hp)/max_hp,4),accent)
	if ally:
		for j in ap:draw_rect(Rect2(-21+j*11,y+8,9,2),Color("#fff6cb"))
	if data.watch:draw_string(FONT,Vector2(-30,y-5),"WACHE",HORIZONTAL_ALIGNMENT_CENTER,60,13,Color("#ffce45"))
	if selected:
		draw_string(FONT,Vector2(-45,y-5),unit_name,HORIZONTAL_ALIGNMENT_CENTER,90,16,Color("#ffe09a"))
