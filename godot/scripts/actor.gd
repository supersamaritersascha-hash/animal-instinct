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
var rig:Array
var cover_pose=""
var aim_angle=0.0
var peek_offset=Vector2.ZERO
var flash=0.0
var recoil=Vector2.ZERO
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
	var base = "mammal_%d" % kind if ally else ("insect_%d" % (kind-4) if kind<8 else "beetle_%d" % (kind-8))
	front = load("res://assets/actors/%s_front.png" % base)
	rear = load("res://assets/actors/%s_rear.png" % base)
	rig=Art.rig(kind,ally,data.weapon)
	weapon_name = preload("res://scripts/battle_model.gd").WEAPONS[data.weapon]
	accent = Color("#51ffeb") if ally else Color("#ff5164")
	if not ally:
		facing_world = Vector2.LEFT
	update_projection()

func update_projection() -> void:
	var base=Iso.project(world_cell,map_size,view_turn)
	position=base-Vector2(0,altitude)+peek_offset+recoil
	z_index=clampi(roundi(base.y+altitude)+1700,1050,2499)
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
	aim_angle=atan2(aim.y,absf(aim.x))
	pose_back=aim_angle<-.18

func stance(edges:Array)->void:
	cover_pose=""
	if edges.is_empty() or kind==11:return
	var edge=edges[0]
	# At corners pick the strongest side facing the threat in world space.
	for side in edges:
		if side.value>edge.value or (side.value==edge.value and Vector2(side.dir).dot(facing_world)>Vector2(edge.dir).dot(facing_world)):
			edge=side
	var d=Iso.direction(Vector2(edge.dir),view_turn)
	cover_pose="duck" if edge.value==22 else "left" if (d.x-d.y)*last_dir<0 else "right"

func current_frame() -> Dictionary:
	if action=="leap" and not falling:return rig[int(pose_back)].leap[clampi(roundi(action_progress*4),0,4)]
	if falling:return rig[0].fall[mini(9,int(fall_progress*10))]
	var key=action
	var back=pose_back
	var progress=action_progress
	if action.is_empty():
		key="walk" if moving else "idle" if cover_pose.is_empty() else cover_pose
		back=view_facing().dot(Vector2.ONE)<-.01
		progress=fposmod(walk_phase/TAU,1.0) if moving else fposmod(idle_phase,1.0)
	elif action=="climb":back=true
	elif action in ["aim","attack"] and data.weapon>=2 and kind!=11 and absf(aim_angle)>.95:
		key="high" if back else "steep"
		if action=="aim":progress=.26
	var row=rig[1 if back else 0]
	var poses=row.get(key,row.idle)
	return poses[clampi(floori(progress*poses.size()),0,poses.size()-1)]

func muzzle_location(slot:int=0)->Vector2:
	var tips=current_frame().get("tips",[])
	if tips.is_empty() and action=="aim":tips=rig[int(pose_back)].attack[3].get("tips",[])
	if tips.is_empty():return position-Vector2(0,34)
	var tip=tips[clampi(slot,0,tips.size()-1)]
	return position+Vector2(tip[0]*facing_sign(),tip[1])

var defeated=false
var falling=false
var fall_progress=0.0
func defeat():
	if defeated or ally:return
	defeated=true
	if not visible:return
	falling=true
	flash=1.0
	var tween=create_tween()
	tween.tween_property(self,"fall_progress",1.0,.83 if kind==11 else .54)
	await tween.finished
	falling=false
	hide()

func _process(delta: float) -> void:
	idle_phase += delta*0.50
	if not recoil.is_zero_approx():
		recoil=recoil.move_toward(Vector2.ZERO,delta*70)
		update_projection()
	flash=maxf(0,flash-delta*5)
	self_modulate=Color.WHITE.lerp(Color("#ff8974"),flash)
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
	if falling:
		var frame=current_frame()
		var box=Art.destination(frame,SCALE)
		draw_colored_polygon(oval_shape(Vector2.ZERO,Vector2(28,10)),Color(.02,.04,.12,.65*(1-fall_progress)))
		Depth.draw(self,Art.texture(frame.page),Art.region(frame),box,facing_sign(),masks,Color.WHITE,Color.TRANSPARENT)
		return
	if hp<=0:
		if ally:
			draw_rect(Rect2(-16,-11,32,14),Color("#260f1b"))
			draw_rect(Rect2(-3,-13,6,16),Color("#ff7791"))
			draw_rect(Rect2(-8,-8,16,6),Color("#ff7791"))
		return
	if action!="leap":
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
	var y = minf(-81.0,box.position.y-5)
	if not cover_pose.is_empty() and not moving and action.is_empty():
		var color=Color("#73e5f5") if ally else Color("#ff8b76")
		var points=PackedVector2Array([Vector2(27,y-4),Vector2(41,y-4),Vector2(41,y+5),Vector2(34,y+11),Vector2(27,y+5)])
		draw_colored_polygon(points,INK)
		if cover_pose=="duck":
			draw_colored_polygon(PackedVector2Array([points[0],Vector2(34,y-4),points[3],points[4]]),color)
		else:draw_colored_polygon(points,color)
		points.append(points[0]);draw_polyline(points,color,1.4)
	draw_rect(Rect2(-24,y,48,6),INK)
	draw_rect(Rect2(-22,y+1,44*float(hp)/max_hp,4),accent)
	if ally:
		for j in ap:draw_rect(Rect2(-21+j*11,y+8,9,2),Color("#fff6cb"))
	if data.watch:draw_string(FONT,Vector2(-30,y-5),"WACHE",HORIZONTAL_ALIGNMENT_CENTER,60,13,Color("#ffce45"))
	if selected:
		draw_string(FONT,Vector2(-45,y-5),unit_name,HORIZONTAL_ALIGNMENT_CENTER,90,16,Color("#ffe09a"))
