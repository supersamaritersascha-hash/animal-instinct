extends Node2D
signal unit_selected(index:int)
signal route_changed(description:String)
signal moving_changed(active:bool)
signal view_changed(angle:int)
signal state_changed
signal preview_changed(plan:Dictionary)
signal dossier_requested(index:int)
signal team_requested
signal help_requested
signal result_changed(result:String)
const Depth=preload("res://scripts/depth.gd")
var solids:Array=[]
const Battle=preload("res://scripts/battle_model.gd")
const Iso=preload("res://scripts/iso.gd")
const Art=preload("res://scripts/visual_assets.gd")
const ACTOR=preload("res://scenes/actor.tscn")
const PROP=preload("res://scenes/prop.tscn")
const FONT=preload("res://assets/BarlowCondensed_700Bold.ttf")
const SHOT_TIMES=[[.42],[.22,.43],[.24],[.22,.33,.44],[.36],[.2,.295,.39,.485,.58],[.205,.335],[.22],[.28],[.23]]
var model=Battle.new()
var stage=0
var roster=[]
var code=0
var assist=false
signal menu_requested
var district="dock"
func deploy(mission:int,team:Array,variant:int,easy:bool,area:String="dock")->void:
	district=area
	stage=mission;roster=team.duplicate(true);code=variant;assist=easy
	working=false;press_active=false;dragged=false;model.fog_enabled=true
	reset()
var turn=0
var selected_index=0
var hover=Battle.INVALID
var hover_target=-1
var hover_prop=-1
var route:Array=[]
var reach:Dictionary={}
var working=false
var actors:Array=[]
var props:Array=[]
var mode=""
var marked:Dictionary={}
var aim_facing=Vector2.RIGHT
var ground_view=false
var sight_guide=false
var grid=false
var drag_start=Vector2.ZERO
var drag_camera=Vector2.ZERO
var press_active=false
var dragged=false
var messages:Array=[]
var effects:Array=[]
var last_preview:Dictionary={}
var rally=false
var music:AudioStreamPlayer
var music_on=true
const SOUND_NAMES=["bat","blade","shotgun","rifle","sniper","mg","mp","tube","bow","flame"]

@onready var camera:Camera2D=$Camera2D
@onready var props_root:Node2D=$Props
@onready var actors_root:Node2D=$Actors
@onready var overlay:Node2D=$Overlay

var guide=Node2D.new()
var clock=0.0
var shake=0.0
var cinematic=true
var manual_view=0
func toggle_cinema():
	cinematic=not cinematic
	shake=0.0
	clamp_camera()
	route_changed.emit("Kampfkamera an" if cinematic else "Kampfkamera aus")
	state_changed.emit()

# Keep both ends of a shot in the playable strip above the action bar.
func frame_action(i:int,goal:Vector3i):
	if not cinematic or not actors[i].visible or press_active:return
	var v=get_viewport_rect().size
	var start=actors[i].position-Vector2(0,45)
	var end=screen_pos(goal)-Vector2(0,34)
	var extent=(end-start).abs()+Vector2(185,158)
	var fit=minf((v.x-215)/extent.x,(v.y-305)/extent.y)
	var zoom=minf(camera.zoom.x*1.065,fit)
	if zoom<.25:return
	var midpoint=(start+end)*.5+Vector2(0,61/zoom)
	var cam=camera.position
	var scale0=camera.zoom
	var stamp=manual_view
	var tween=create_tween()
	tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tween.tween_method(func(t:float):
		if not cinematic or manual_view!=stamp or press_active:return
		camera.zoom=scale0.lerp(Vector2.ONE*zoom,t)
		camera.position=cam.lerp(midpoint,t)
		clamp_camera(),0.0,1.0,.22)
	await tween.finished

func restore_action(cam:Vector2,zoom:Vector2,stamp:int):
	if stamp!=manual_view or not cinematic or press_active:return
	var pos=camera.position;var z=camera.zoom
	if pos==cam and z==zoom:return
	var tween=create_tween()
	tween.set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN_OUT)
	tween.tween_method(func(t:float):
		if not cinematic or manual_view!=stamp or press_active:return
		camera.position=pos.lerp(cam,t)
		camera.zoom=z.lerp(zoom,t)
		clamp_camera(),0.0,1.0,.17)
	await tween.finished

var ground_shadow=Vector2.ZERO
var airborne=-1
var voices=preload("res://scripts/voices.gd").new()
func _ready()->void:
	preload("res://scripts/plume.gd").prepare()
	guide.z_index=1049
	add_child(guide)
	guide.draw.connect(draw_guide)
	model.hurt.connect(hit_response)
	music=AudioStreamPlayer.new();music.process_mode=Node.PROCESS_MODE_ALWAYS;add_child(music)
	var track=load("res://assets/audio/pier09.mp3") as AudioStreamMP3
	track.loop=true;music.stream=track;music.volume_db=-20
	music.play()
	reset()
	get_viewport().size_changed.connect(func():fit_map() if not working else null)

var click_stream:AudioStreamWAV
signal dry_fired
func dry_fire():
	dry_fired.emit()
	if not click_stream:
		# Two short mechanical impacts, a hammer followed by the spring return.
		var samples=PackedByteArray()
		samples.resize(4410*2)
		var noise=RandomNumberGenerator.new()
		noise.seed=109
		for i in 4410:
			var t=float(i)/44100.0
			var x=0.0
			for strike in [0.0,.023]:
				var age=t-strike
				if age<0:continue
				var ring=.48*sin(13400*age)+.27*sin(21120*age)+.25*sin(4230*age)
				x+=(1.0 if strike==0 else .44)*(.62*noise.randf_range(-1,1)*exp(-780*age)+.47*ring*exp(-198*age))
			samples.encode_s16(i*2,clampi(roundi(x*30200),-32767,32767))
		click_stream=AudioStreamWAV.new()
		click_stream.mix_rate=44100
		click_stream.format=AudioStreamWAV.FORMAT_16_BITS
		click_stream.data=samples
	if DisplayServer.get_name()!="headless":
		var player=AudioStreamPlayer.new()
		add_child(player)
		player.stream=click_stream
		player.finished.connect(player.queue_free)
		player.play()
	route_changed.emit("Magazin leer · N zum Nachladen")

var foley={}
func sample(key:String)->AudioStreamWAV:
	if not foley.has(key):
		var path="res://assets/foley/"+key+".wav.bin"
		foley[key]=AudioStreamWAV.load_from_buffer(FileAccess.get_file_as_bytes(path))
	return foley[key]

func sound(name:String,volume:float=-10.0,pitch:float=1.0)->void:
	if DisplayServer.get_name()=="headless":return
	var player=AudioStreamPlayer.new();add_child(player)
	player.stream=sample("compact" if name=="mp" else "magnum") if name in ["mp","magnum"] else load("res://assets/audio/"+name+".wav")
	player.volume_db=volume
	player.pitch_scale=pitch
	player.finished.connect(player.queue_free)
	player.play()

func toggle_music()->void:
	music_on=not music_on
	if music.stream!=null:
		music.stream_paused=not music_on
	route_changed.emit("Musik an" if music_on else "Musik aus")

func reset()->void:
	if working:return
	for node in props_root.get_children()+actors_root.get_children():
		node.get_parent().remove_child(node);node.queue_free()
	airborne=-1;shake=0;last_call.clear();overlay.reset_clouds();turn_ticket+=1;effects.clear();messages.clear();actors.clear();props.clear();model.load_terminal(stage,roster,code,assist,district)
	var indoor=model.area=="hall"
	get_node("../Weather").visible=not indoor
	get_node("../Backdrop/Harbor").visible=model.area not in ["hall","park"]
	get_node("../Backdrop/Shade").color=Color("#101725") if indoor else Color("#09252b") if model.area=="park" else Color(.009,.022,.048,.31)
	mode="";marked={};hover=Battle.INVALID;hover_target=-1;hover_prop=-1
	turn=0;ground_view=false;selected_index=0
	for p in model.props:
		var obj=PROP.instantiate()
		props_root.add_child(obj);obj.configure(p,model.size,turn);props.append(obj)
	install_rails()
	for u in model.units:
		var a=ACTOR.instantiate()
		actors_root.add_child(a);a.configure(u,model.size);actors.append(a)
	refresh_all()
	fit_map();view_changed.emit(0)
	unit_selected.emit(0);state_changed.emit()
	route_changed.emit("Wähle einen Agenten oder ein erreichbares Feld.")
	result_changed.emit("")

# Repaint the exact slanted strip from the atlas at the height of the roof edge.
# Back edges already appear behind actors as part of the original roof.
var rails=[]
func install_rails():
	rails.clear()
	for c in model.rails:
		for p in props:
			if not p.is_structure() or not Rect2i(p.item.cell,p.item.extent).has_point(model.xy(c)):continue
			for edge in model.rails[c]:
				var layer=Node2D.new()
				props_root.add_child(layer)
				var rail={"layer":layer,"roof":p,"cell":c,"dir":Vector2(edge.dir)}
				layer.draw.connect(draw_rail.bind(rail))
				rails.append(rail)
			break

func sync_rails():
	for r in rails:
		var d=Iso.direction(r.dir,turn)
		var layer=r.layer
		r.front=d.x+d.y>0 and r.roof.visible and not r.roof.interior and show_cell(r.cell)
		layer.visible=false
		if not r.front:continue
		layer.position=screen_pos(r.cell)+Vector2((d.x-d.y)*27,12)
		layer.z_index=clampi(roundi(layer.position.y+2*model.height(r.cell))+1700,1050,2499)
		layer.modulate=r.roof.modulate
		layer.queue_redraw()

func update_rail_overlap():
	# An empty roof already has its rail baked in. Only restore the face
	# where a unit on that roof could otherwise paint over the rail.
	for r in rails:
		if not r.front:continue
		var cell=Vector2(r.cell.x,r.cell.y)
		var overlap=false
		for a in actors:
			if not a.visible or absf(a.altitude-model.height(r.cell))>6:continue
			if a.world_cell.distance_squared_to(cell)<.81 and (a.world_cell-cell).dot(r.dir)<.5:
				overlap=true
				break
		r.layer.visible=overlap

func draw_rail(r:Dictionary):
	var layer=r.layer
	var frame=r.roof.visual
	if frame==null:return
	var d=Iso.direction(r.dir,turn)
	var poly=PackedVector2Array()
	var uv=PackedVector2Array()
	var tex=Art.texture(frame.page)
	var origin=Art.region(frame).position-Art.destination(frame).position+layer.position-r.roof.position
	for v in [Vector2(-24,-21),Vector2(24,-21),Vector2(24,1),Vector2(-24,1)]:
		var point=Vector2(v.x*(d.x-d.y),v.y-v.x*3.0/7)
		poly.append(point)
		uv.append((origin+point)/tex.get_size())
	layer.draw_colored_polygon(poly,Color.WHITE,uv,tex)

func screen_pos(c:Vector3i)->Vector2:
	return Iso.project(Vector2(c.x,c.y),model.size,turn)-Vector2(0,model.height(c))

func room_open(room:int)->bool:
	if room<0:return false
	if ground_view:return true
	if model.at(selected_index).z==2:return false
	for i in actors.size():
		var c=model.at(i)
		if c.z!=0 or model.units[i].hp<=0:continue
		if i>=4 and (not model.exposed(i) or not (actors[i].moving or marked.get("target",-1)==i)):continue
		if model.rooms.get(model.xy(c),-1)==room:return true
	return false

func show_cell(c:Vector3i)->bool:
	if ground_view:return c.z==0
	var room=model.rooms.get(model.xy(c),-1)
	if c.z>0:return c.z!=2 or not room_open(room)
	return room<0 or room_open(room)

func refresh_all()->void:
	model.refresh_visibility()
	solids.clear()
	# Collect all structural masks before testing smaller props, independent of map order.
	var order=props.filter(func(o):return o.is_structure())+props.filter(func(o):return not o.is_structure())
	for p in order:
		if p.zone.size():p.zone.clear();p.queue_redraw()
		var data=p.item
		if data.destroyed and p.visible and model.visible_cells.has(Vector3i(data.cell.x,data.cell.y,0)):
			add_effect(p.position,Vector2.ZERO,Color("#ffc976"),"spark",.42)
			if data.kind in [4,6,7,8,9,10]:
				add_effect(p.position,Vector2.ZERO,Color("#ff8133"),"explosion",.84)
				shake=4.5;sound("boom",-10)
		var room=model.rooms.get(data.cell,-1)
		var interior=room_open(room)
		p.set_interior(interior)
		p.visible=not data.destroyed and p.visual!=null and (room<0 or interior or not data.has("skin"))
		if p.visible:
			var known=model.seen.has(Vector3i(data.cell.x,data.cell.y,0))
			var current=model.visible_cells.has(Vector3i(data.cell.x,data.cell.y,0))
			p.modulate=Color.WHITE if not model.fog_enabled or current else Color(.54,.61,.72,1) if known else Color(.16,.21,.33,1)
			if p.is_structure():
				if data.kind<=2 and ground_view and model.roofs.has(data.cell):p.modulate.a=.16
				elif not interior:solids.append(Depth.solid(data,model.size,turn))
			else:
				var margin=float(data.extent.x+data.extent.y)*29
				p.masks=Depth.masks(solids,Iso.view_cell(Vector2(data.cell),model.size,turn),Iso.project(Vector2(data.cell),model.size,turn),margin)
				p.queue_redraw()
	sync_rails()
	update_zones()
	overlay.sync_clouds()
	for i in actors.size():
		var a=actors[i];var c=model.at(i);var u=model.units[i]
		a.world_cell=Vector2(c.x,c.y);a.altitude=model.height(c)
		if not a.moving and a.action.is_empty() and u.hp>0 and not u.stun and (marked.is_empty() or i!=selected_index):
			orient(i)
		a.selected=i==selected_index;a.update_projection();a.stance(model.edge_cover(c))
		a.other_floor=not show_cell(c)
		a.modulate.a=.27 if a.other_floor else 1.0
		if not u.ally and u.hp<=0:a.defeat()
		a.visible=model.exposed(i) and (u.hp>0 or u.ally or a.falling)
	if model.phase=="player" and model.units[selected_index].hp>0:
		reach=model.paths(selected_index,model.pace(selected_index)*int(model.units[selected_index].ap))
	else:reach={}
	update_rail_overlap()
	refresh_occlusion()
	state_changed.emit();queue_redraw();overlay.queue_redraw()

func select_unit(index:int)->void:
	if working or index<0 or index>=4 or model.units[index].hp<=0:return
	if model.phase!="player":return
	if model.units[index].ap<=0:
		route_changed.emit("Keine AP mehr");return
	cancel_aim();selected_index=index
	if model.at(index).z>0:ground_view=false
	refresh_all();unit_selected.emit(index);focus_selected()
	route_changed.emit("%s · %s"%[model.units[index].name,Battle.WEAPONS[model.units[index].weapon]])

func ui_scale()->float:
	var v=get_viewport_rect().size
	return minf(v.x/1250.0,v.y/755.0)

func clamp_camera()->void:
	var limit=Vector2(56,24)*model.size
	camera.position=camera.position.clamp(-limit,limit)
	camera.offset=Vector2(0,-get_viewport_rect().size.y*.015/camera.zoom.y)
	camera.force_update_scroll()

func fit_map()->void:
	var v=get_viewport_rect().size
	var k=minf((v.x-40)/(model.size*112.0),maxf(.32*ui_scale(),(v.y-208)/(model.size*48.0+65)))
	camera.zoom=Vector2.ONE*k
	camera.position=Vector2.ZERO
	clamp_camera()

func focus_actor(index:int)->void:
	if index<0 or index>=actors.size() or not model.exposed(index):return
	var v=get_viewport_rect().size
	camera.zoom=Vector2.ONE*maxf(ui_scale()*clampf(v.y/v.x,1.12,1.8),camera.zoom.x)
	camera.position=actors[index].position
	clamp_camera()

func focus_selected()->void:
	focus_actor(selected_index)

func follow_step(actor)->void:
	if not actor.visible or dragged:return
	var v=get_viewport_rect().size
	var p=get_canvas_transform()*actor.position
	var margin=minf(112*camera.zoom.x,v.x*.2)
	var safe=p.clamp(Vector2(margin,minf(v.y*.41,55+100*camera.zoom.x)),Vector2(v.x-margin,maxf(v.y*.57,v.y-156)))
	camera.position+=(p-safe)/camera.zoom
	clamp_camera()

func rotate_view(step:int)->void:
	if working or press_active or model.phase!="player":return
	var anchor=Iso.unproject(camera.position,model.size,turn)
	turn=posmod(turn+step,4)
	for p in props:p.view_turn=turn;p.update_projection()
	for a in actors:a.view_turn=turn;a.update_projection()
	camera.position=Iso.project(anchor,model.size,turn)
	effects.clear();messages.clear();clamp_camera()
	hover=Battle.INVALID;route.clear()
	refresh_all();view_changed.emit(turn*90)
	if not marked.is_empty():aim_at(marked)
	route_changed.emit("Ansicht %d°"%[turn*90])

func zoom_at(factor:float,point:Vector2)->void:
	manual_view+=1
	var before=get_canvas_transform().affine_inverse()*point
	var z=clampf(camera.zoom.x*factor,.32*ui_scale(),3.8*ui_scale())
	camera.zoom=Vector2.ONE*z;clamp_camera()
	var after=get_canvas_transform().affine_inverse()*point
	camera.position+=before-after;clamp_camera()

func pick(world:Vector2)->Dictionary:
	# Character hit region matches the original rather than the weapon's entire rectangle.
	var target=-1;var depth=-10000
	for i in actors.size():
		var a=actors[i]
		if not a.visible or a.other_floor or model.units[i].hp<=0:continue
		var p=world-a.position
		var h=112 if a.kind==11 else (82 if i<4 else 73)
		if a.cover_pose=="duck" and a.action.is_empty():h-=13
		if p.y< -25 and a.action.is_empty():p.x-=a.facing_sign()*(-3 if a.cover_pose=="left" else 3 if a.cover_pose=="right" else 0)
		if absf(p.x)<26 and p.y>=-h and p.y<=6 and a.position.y>depth:
			target=i;depth=a.position.y
	if target>=0:return {"cell":model.at(target),"target":target,"prop":-1}
	if not ground_view:
		var roof_candidates=[]
		for xy in model.roofs:
			var c=Vector3i(xy.x,xy.y,model.roofs[xy])
			if show_cell(c):roof_candidates.append(c)
		roof_candidates.sort_custom(func(a,b):return screen_pos(a).y>screen_pos(b).y)
		for c in roof_candidates:
			var d=world-screen_pos(c)
			if absf(d.x)/56+absf(d.y)/24<1:return {"cell":c,"target":-1,"prop":-1}
		# Click on a visible physical ladder as well as a roof tile.
		for top in model.ladders:
			if top.z==0 or not show_cell(top):continue
			for base in model.ladders[top]:
				var direction=Iso.direction(Vector2(base.x-top.x,base.y-top.y),turn)
				if direction.x+direction.y<=0:continue
				var a=screen_pos(top)
				var lx=a+Vector2(28*(direction.x-direction.y),12*(direction.x+direction.y))
				var slope=-(direction.x-direction.y)*(direction.x+direction.y)*3/7
				var diff=world-lx
				if absf(diff.x)<14 and diff.y-diff.x*slope>-8 and diff.y-diff.x*slope<model.height(top):
					return {"cell":base if model.at(selected_index).z>0 else top,"target":-1,"prop":-1}
	for i in props.size():
		var p=props[i];var data=model.props[i]
		if not p.visible or data.destroyed or data.kind not in [3,4,6,7,8,9,10]:continue
		var d=world-p.position
		if absf(d.x)<(24 if data.kind==3 else 17) and d.y>=-36 and d.y<=6:
			return {"cell":Vector3i(data.cell.x,data.cell.y,0),"target":-1,"prop":i}
	var f=Iso.unproject(world,model.size,turn);var c=Vector3i(roundi(f.x),roundi(f.y),0)
	if not model.in_bounds(c) or not show_cell(c):return {}
	var p=model.prop_at(c)
	if p>=0 and model.props[p].kind not in [3,4,6,7,8,9,10]:p=-1
	return {"cell":c,"target":-1,"prop":p}

func orient(i:int):
	var a=model.at(i)
	var unit=model.units[i]
	var goal=Battle.INVALID
	var best=INF
	if unit.ally:
		for j in range(4,model.units.size()):
			if not model.exposed(j) or model.units[j].hp<=0:continue
			var d=model.dist(a,model.at(j))
			if d<best:best=d;goal=model.at(j)
		if goal==Battle.INVALID:
			for contact in model.memory.values():
				if model.round_no-contact.round>2:continue
				var d=model.dist(a,contact.pos)
				if d<best and d>0:best=d;goal=contact.pos
	elif not unit.waiting:
		for j in enemy_targets(i):
			var d=model.dist(a,model.at(j))
			if d<best:best=d;goal=model.at(j)
		if goal==Battle.INVALID:goal=unit.last_contact
	if goal!=Battle.INVALID and goal!=a:actors[i].facing_world=Vector2(goal.x-a.x,goal.y-a.y)

func plan_for(p:Dictionary)->Dictionary:
	if p.is_empty():return {}
	var c:Vector3i=p.cell
	if mode=="power":return model.power_plan(selected_index,c,p.target)
	if mode in ["frag","smoke"]:
		var q=model.throw_plan(selected_index,c,mode)
		if not q.has("error"):q.title="Splittergranate" if mode=="frag" else "Rauchgranate";q.chance=100
		return q
	if mode=="kit":
		var q=model.kit_plan(selected_index,c,p.target)
		if not q.has("error"):q.title=Battle.KITS[model.units[selected_index].kit];q.chance=100
		return q
	if mode=="suppress":
		if p.target<4 or not model.automatic(selected_index):return model.error("Sichtbaren Gegner wählen")
		var q=model.attack_plan(selected_index,p.target)
		if not q.has("error"):q.title="Unterdrückungsfeuer";q.cost=1;q.chance=100;q.damage=0
		return q
	if p.target>=4 or p.prop>=0:
		var q=model.attack_plan(selected_index,p.target,p.prop)
		if not q.has("error"):q.title=model.units[p.target].name if p.target>=0 else "Kiste/Fass/Fahrzeug";q.weapon=Battle.WEAPONS[model.units[selected_index].weapon]
		return q
	if p.target>=0:return {"title":model.units[p.target].name}
	return model.move_plan(selected_index,c)

func update_preview(p:Dictionary)->void:
	if working:return
	if not marked.is_empty():return
	if p.is_empty():
		hover=Battle.INVALID;route.clear();preview_changed.emit({});queue_redraw();overlay.queue_redraw();return
	hover=p.cell;hover_target=p.target;hover_prop=p.prop
	if not marked.is_empty():return
	var q=plan_for(p);route=q.get("path",[])
	preview_changed.emit(q)
	var msg=q.get("error","")
	if q.has("path") and not q.has("chance"):msg=("Sprint" if q.cost>1 else "Laufen")+" · %d AP"%q.cost
	elif msg.is_empty() and q.has("chance"):msg="Klicken: Ziel auswählen · nochmals klicken / Leertaste: ausführen"
	route_changed.emit(msg)
	queue_redraw();overlay.queue_redraw()

func cancel_aim()->void:
	if not marked.is_empty():
		var a=actors[selected_index]
		a.action="";a.peek_offset=Vector2.ZERO;a.facing_world=aim_facing;a.update_projection()
	marked={};mode="";route.clear();preview_changed.emit({});state_changed.emit();queue_redraw();overlay.queue_redraw()

func aim_at(p:Dictionary)->void:
	var a=actors[selected_index]
	a.peek_offset=Vector2.ZERO
	var q=plan_for(p)
	if q.get("peek",Battle.INVALID)!=Battle.INVALID:
		a.peek_offset=(screen_pos(q.peek)-screen_pos(model.at(selected_index)))*.79
	a.turn_towards(Vector2(p.cell.x,p.cell.y),model.height(p.cell))
	refresh_occlusion()
	if mode=="kit" and model.units[selected_index].kit==1:
		a.action="pistol";a.action_progress=.34
	if mode not in ["frag","smoke","kit","power"] and model.units[selected_index].weapon>=2:
		a.action="aim";a.action_progress=0
	preview_changed.emit(plan_for(p))

func command(p:Dictionary)->void:
	if working or model.phase!="player" or p.is_empty():return
	if mode.is_empty() and p.target>=0 and p.target<4:
		select_unit(p.target);return
	if not marked.is_empty() and p.target<0 and p.prop<0 and mode.is_empty():
		cancel_aim();return
	var q=plan_for(p)
	if q.has("error"):
		if q.error.begins_with("Magazin leer"):dry_fire()
		else:route_changed.emit(q.error)
		return
	if q.has("chance") or not mode.is_empty():
		if marked==p:confirm_action();return
		if marked.is_empty():aim_facing=actors[selected_index].facing_world
		marked=p.duplicate(true);aim_at(p);route=q.get("path",[])
		route_changed.emit("Ziel erfasst · erneut klicken / Leertaste")
		queue_redraw();overlay.queue_redraw();return
	if q.has("path"):
		walk(q.path)

func target_or_confirm()->void:
	if working or model.phase!="player":return
	if not marked.is_empty():
		confirm_action()
		return
	if not mode.is_empty():return
	var nearest=-1
	var score=INF
	var u=model.units[selected_index]
	for i in range(4,model.units.size()):
		if not model.exposed(i) or not show_cell(model.at(i)):continue
		var q=model.attack_plan(selected_index,i)
		if q.has("error"):continue
		var distance=model.dist(model.at(selected_index),model.at(i)) if u.weapon>=2 else q.path.size()
		if distance<score:
			score=distance
			nearest=i
	if nearest>=0:
		command({"cell":model.at(nearest),"target":nearest,"prop":-1})
	else:
		if u.weapon>=2 and not u.ammo:dry_fire()
		else:route_changed.emit("Kein Ziel erreichbar")

func confirm_action()->void:
	if working or marked.is_empty() or model.phase!="player":return
	var p=marked.duplicate(true);var q=plan_for(p)
	if q.has("error"):
		cancel_aim()
		if q.error.begins_with("Magazin leer"):dry_fire()
		else:route_changed.emit(q.error)
		return
	var action_mode=mode
	marked={};mode=""
	preview_changed.emit({})
	actors[selected_index].action=""
	actors[selected_index].peek_offset=Vector2.ZERO;actors[selected_index].update_projection()
	if action_mode=="power":
		set_busy(true)
		await activate(selected_index,q)
		await finish_action()
	elif action_mode in ["frag","smoke"]:
		set_busy(true);actors[selected_index].turn_towards(Vector2(p.cell.x,p.cell.y),model.height(p.cell))
		var thrower=actors[selected_index]
		var launch=thrower.position+Vector2(15*thrower.facing_sign(),-43)
		add_effect(launch,screen_pos(p.cell),Color("#ffce45"),action_mode,.72)
		await get_tree().create_timer(.72).timeout
		model.throw_grenade(selected_index,p.cell,action_mode)
		if action_mode=="frag":
			detonate(screen_pos(p.cell))
			refresh_all()
			await get_tree().create_timer(.36).timeout
		else:
			sound("reload",-18)
		await finish_action()
	elif action_mode=="kit":
		set_busy(true)
		var a=actors[selected_index]
		var kit=model.units[selected_index].kit
		if q.has("peek"):a.peek_offset=(screen_pos(q.peek)-screen_pos(model.at(selected_index)))*.79
		var dest=screen_pos(p.cell)-Vector2(0,30)
		var start=a.position-Vector2(0,38)
		a.turn_towards(Vector2(p.cell.x,p.cell.y),model.height(p.cell))
		if kit==1:
			a.action="pistol";a.action_progress=0
			create_tween().tween_property(a,"action_progress",1.0,.88)
			await get_tree().create_timer(.36).timeout
			sound("pistol",-10);tracer(a,dest,Color("#ffe397"))
		elif kit==4:
			start+=Vector2(23*a.facing_sign(),-4)
			dest=screen_pos(p.cell)
			var flight=.85+start.distance_to(dest)/505.0
			sound("rotor",-12)
			add_effect(start,dest,Color("#5affeb"),"drone",flight+1.42)
			var scout=effects.back()
			scout.flight=flight
			scout.radius=model.scan_radius(selected_index)
			await get_tree().create_timer(flight+.55).timeout
			feedback("scan")
		else:
			sound(["reload","pistol","blade","reload","rotor","reload","boom","blade"][kit],-12)
			add_effect(start,dest,Color("#74ffee") if kit!=6 else Color("#ff905a"),"shot" if kit in [0,7] else "slash" if kit==2 else "blast",.42)
			await get_tree().create_timer(.23).timeout
		var e=model.use_kit(selected_index,p.cell,p.target)
		if kit==6:detonate(screen_pos(p.cell))
		if kit==4:
			refresh_all()
			for j in range(4,actors.size()):
				if model.units[j].hp>0 and model.exposed(j) and model.dist(model.at(j),p.cell)<=model.scan_radius(selected_index):
					add_text(actors[j].position-Vector2(0,89),"KONTAKT",Color("#71fff2"))
		await get_tree().create_timer(.90 if kit==4 else .52 if kit==1 else .15).timeout
		a.action="";a.peek_offset=Vector2.ZERO
		route_changed.emit(e if not e.is_empty() else "Ausrüstung eingesetzt")
		await finish_action()
	elif action_mode=="suppress":
		var e=model.suppress(selected_index,p.target)
		route_changed.emit(e if not e.is_empty() else "Unterdrückt")
		if e.is_empty():
			set_busy(true);await animate_attack(selected_index,p.cell,3,false,q);await finish_action()
		else:cancel_aim()
	else:
		set_busy(true);await execute_attack(selected_index,q);await finish_action()

func set_busy(on:bool)->void:
	working=on;moving_changed.emit(on);state_changed.emit()

func finish_action()->void:
	working=true
	if stage==2 and model.boss_hit:
		model.boss_hit=false
		var boss=model.units[8]
		if boss.hp>0 and not boss.stun and model.dodge_round!=model.round_no and model.outcome().is_empty():
			var cell=model.jump_cell(selected_index,true)
			if cell!=Battle.INVALID:
				model.dodge_round=model.round_no
				callout(8,"Reflexsprung")
				await boss_jump(cell,false)
	if model.phase=="player" and model.outcome().is_empty():
		model.refresh_visibility()
		var alerts=model.alarmed.duplicate()
		model.alarmed.clear()
		if alerts.size():
			set_busy(true);sound("reload",-7);sound("bat",-14)
			route_changed.emit("ALARM · Syndikat in Bewegung")
			for i in alerts:
				if model.exposed(i):add_text(actors[i].position-Vector2(0,96),"!",Color("#ff585a"))
			await get_tree().create_timer(.52).timeout
			for i in alerts:
				var targets=enemy_targets(i)
				if targets.is_empty() or model.units[i].stun or not model.units[i].hp:continue
				var path=ai_route(i,targets[0],model.pace(i))
				if path.size() and model.cover(model.at(targets[0]),path[-1])>model.cover(model.at(targets[0]),model.at(i)):await walk_unit(i,path,false)
	refresh_all()
	while actors.any(func(actor):return actor.falling):
		await get_tree().process_frame
	working=false;moving_changed.emit(false);hover=Battle.INVALID;marked={};mode="";route.clear()
	preview_changed.emit({})
	var result=model.outcome()
	if not result.is_empty():model.phase=result;result_changed.emit(result);state_changed.emit()
	else:
		route_changed.emit("Aktion abgeschlossen")
		advance_selection()

var turn_ticket=0
func advance_selection()->void:
	if working or model.phase!="player":return
	var u=model.units[selected_index]
	if u.hp>0 and u.ap>0:return
	for i in 4:
		if model.units[i].hp<=0 or model.units[i].ap<=0:continue
		selected_index=i
		if model.at(i).z>0:ground_view=false
		refresh_all();unit_selected.emit(i)
		follow_step(actors[i])
		return
	turn_ticket+=1
	var ticket=turn_ticket
	await get_tree().create_timer(.85).timeout
	if ticket==turn_ticket and not working and model.phase=="player" and not model.units.any(func(v):return v.ally and v.hp>0 and v.ap>0):
		end_turn()

func walk(path:Array)->void:
	if working or path.is_empty():return
	var i=selected_index;var cost=ceili(float(path.size())/model.pace(i))
	if cost>model.units[i].ap:return
	model.units[i].ap-=cost;set_busy(true)
	route=path.duplicate();await walk_unit(i,path,false)
	await finish_action()

func walk_unit(index:int,path:Array,enemy:bool)->void:
	var actor=actors[index];actor.moving=true;actor.walk_phase=0.0
	var steps=0
	for next in path:
		if model.units[index].hp<=0 or not model.can_step(model.at(index),next,index):break
		var start=model.at(index)
		var a=Vector2(start.x,start.y);var b=Vector2(next.x,next.y)
		var h1=model.height(start);var h2=model.height(next);var climb=h2>h1
		actor.turn_towards(b,h2)
		actor.action="climb" if climb else "leap" if h1>h2 else ""
		if h1>h2:airborne=index;ground_shadow=screen_pos(next)
		if climb:actor.pose_back=true
		if actor.visible:sound("step"+str(steps%4),-23)
		var duration=.72 if climb else .46 if h1>h2 else a.distance_to(b)*.185
		var tween=create_tween()
		tween.tween_method(func(t:float):
			actor.world_cell=a.lerp(b,t)
			actor.altitude=lerpf(h1,h2,t*t if h1>h2 else t)+(99*t*(1-t) if h1>h2 else 0)
			if not actor.ally and actor.kind==4:actor.altitude+=sin(t*PI)*(24 if climb else 10)
			actor.walk_phase=(steps+t*(3 if climb else 1))*PI
			actor.action_progress=t
			actor.update_projection()
			refresh_occlusion();follow_step(actor),0.0,1.0,duration)
		await tween.finished
		if h1>h2:
			airborne=-1
			if actor.visible:add_effect(screen_pos(next),Vector2.ZERO,Color("#cddcee"),"dust",.32)
		if not model.step(index,next):break
		steps+=1
		actor.action="";actor.altitude=h2;actor.world_cell=b;actor.update_projection()
		if index==selected_index and not route.is_empty():route.pop_front()
		refresh_all()
		if enemy:await reactions(index)
		if model.units[index].stun:break
		if model.units[index].hp<=0:break
		if model.units[index].ally and model.webs.has(next):break
	actor.action="";actor.moving=false;refresh_all()

func detonate(p:Vector2):
	add_effect(p,p,Color("#ffbb47"),"explosion",.87)
	shake=6
	sound("boom",-7)

func animate_attack(index:int,target:Vector3i,hits:int,apply:bool=true,plan:Dictionary={})->void:
	var a=actors[index]
	if plan.get("peek",Battle.INVALID)!=Battle.INVALID:
		a.peek_offset=(screen_pos(plan.peek)-screen_pos(model.at(index)))*.79
	a.turn_towards(Vector2(target.x,target.y),model.height(target))
	a.action="attack";a.action_progress=0
	var w:int=model.units[index].weapon
	var duration=.8
	var tween=create_tween()
	if w==0:
		tween.tween_property(a,"action_progress",.32,.30)
		tween.tween_property(a,"action_progress",.61,.12).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
		tween.tween_interval(.074)
		tween.tween_property(a,"action_progress",1.0,.306)
	elif w==1:
		tween.tween_property(a,"action_progress",.36,.22)
		tween.tween_interval(.046)
		tween.tween_property(a,"action_progress",.65,.164)
		tween.tween_interval(.042)
		tween.tween_property(a,"action_progress",1.0,.328)
	else:tween.tween_property(a,"action_progress",1.0,duration)
	var elapsed=0.0
	if w<2:
		var dir=a.position.direction_to(screen_pos(target))
		var windup=.27 if w==0 else .125
		a.recoil=-dir*(9 if w==0 else 5)
		await get_tree().create_timer(windup).timeout
		elapsed=windup
	for j in hits:
		var fire_time:float=SHOT_TIMES[w][mini(j,SHOT_TIMES[w].size()-1)]
		await get_tree().create_timer(maxf(.01,fire_time-elapsed)).timeout
		elapsed=fire_time
		if model.units[index].hp<=0:break
		if apply and plan.target>=0 and not model.units[plan.target].hp:break
		var target_pos=screen_pos(target)
		if a.visible:
			if w==6:
				sound("mp",-6,1.025 if j%2==0 else .965)
				a.recoil=-a.position.direction_to(target_pos)*4.0+Vector2.UP*1.6
				a.update_projection()
			else:sound(SOUND_NAMES[w],-13)
		if w<2 and a.visible:
			var dir=a.position.direction_to(target_pos)
			a.recoil=dir*(21 if w==0 else 15)
			a.update_projection()
		if w==9:
			if a.visible:
				add_effect(a.muzzle_location(),target_pos-Vector2(0,25),Color("#ffb236"),"jet",.54)
				effects.back().shooter=a
				await get_tree().create_timer(.14).timeout
				elapsed+=.14
		elif w>=2:
			if a.visible and w in [2,3,4,5,6]:
				add_effect(a.position-Vector2(0,40),Vector2(-a.last_dir,0),Color("#ffc877"),"case",.45)
			tracer(a,target_pos-Vector2(0,28),Color("#ffce45"))
		elif a.visible:
			add_effect(a.position-Vector2(0,31),target_pos-Vector2(0,31),Color("#ffd084") if w==0 else Color("#81ffef"),"swing" if w==0 else "cut" if j==0 else "reverse",.24 if w==0 else .165)
		if apply:
			var p=plan
			if p.target>=0 and model.units[p.target].hp<=0:break
			if p.prop>=0 and model.props[p.prop].destroyed:break
			p.hit_index=j
			var result=model.apply_hit(index,p)
			if w==7:detonate(target_pos)
			add_text(target_pos-Vector2(0,82),("KRIT −" if result.crit else "−")+str(result.loss) if result.hit else "Daneben",Color("#ffce45") if result.hit else Color.WHITE)
			if result.hit and p.target>=0 and actors[p.target].visible:
				add_effect(target_pos-Vector2(0,33),a.position,Color("#ffcf76"),"spark",.26)
			if result.hit and p.target>=0:
				if w<2:
					shake=5.8 if w==0 else 3.2
					var victim=actors[p.target]
					victim.recoil=a.position.direction_to(target_pos)*(13 if w==0 else 7)
					sound("bat",-13 if w==0 else -20)
				actors[p.target].flash=1.0
				actors[p.target].turn_towards(Vector2(model.at(index).x,model.at(index).y),model.height(model.at(index)))
			refresh_all()
	await get_tree().create_timer(maxf(.01,duration-elapsed)).timeout
	a.action="";a.peek_offset=Vector2.ZERO;a.action_progress=0;refresh_all()

func execute_attack(index:int,q:Dictionary,reaction:bool=false)->void:
	var u=model.units[index]
	if not reaction:u.ap=maxi(0,u.ap-int(q.cost))
	if u.weapon>=2:u.ammo=maxi(0,u.ammo-1)
	if not q.path.is_empty():await walk_unit(index,q.path,index>=4)
	if u.hp<=0 or u.stun:return
	if u.weapon<2 and model.dist(model.at(index),q.cell)>1:return
	var old_position=camera.position;var old_zoom=camera.zoom;var stamp=manual_view
	await frame_action(index,q.cell)
	await animate_attack(index,q.cell,int(q.hits),true,q)
	await restore_action(old_position,old_zoom,stamp)
	refresh_all()

func reactions(mover:int)->void:
	if model.units[mover].hp<=0:return
	for i in 4:
		var u=model.units[i]
		if u.hp<=0 or model.units[mover].hp<=0:continue
		if u.watch and u.ammo>0:
			var p=model.attack_plan(i,mover,-1,1)
			if not p.has("error"):
				p.chance=maxi(12,int(p.chance)-15);u.watch=false
				model.record("%s · Feuerschutz"%u.name)
				await execute_attack(i,p,true)
		elif u.weapon<2 and (u.counter_round!=model.round_no or u.counters<1+model.perk(i,"riposte")) and model.at(i).z==model.at(mover).z and model.dist(model.at(i),model.at(mover))==1:
			var p=model.attack_plan(i,mover,-1,1)
			if not p.has("error") and p.path.is_empty():
				if u.counter_round!=model.round_no:u.counters=0
				u.counter_round=model.round_no;u.counters+=1;p.hits=1;p.counter=true
				model.record("%s · Nahkampfkonter"%u.name)
				await execute_attack(i,p,true)

func target_score(i:int,j:int)->float:
	var score=model.dist(model.at(i),model.at(j))
	if model.units[i].kind==5:score+=model.units[j].hp*.65
	if model.units[j].designated:score-=4
	return score

func enemy_targets(index:int)->Array:
	var out=[]
	for i in 4:
		if model.units[i].hp>0 and model.sees(index,model.at(i)):out.append(i)
	return out

func ai_route(index:int,target:int,limit:int,retreat:bool=false)->Array:
	var a=model.at(index);var b=model.at(target);var u=model.units[index]
	var best=-99999.0;var chosen:Array=[]
	var routes=model.paths(index,limit)
	var threats=enemy_targets(index)
	var target_cover=model.cover(a,b)
	for c in routes:
		var path:Array=routes[c]
		if path.is_empty() or path.any(func(f):return model.fire.has(f)):continue
		var distance=model.dist(c,b)
		var clear=model.obstruction(c,b,true).is_empty()
		var protection=model.cover(b,c)
		var desired=1.0 if u.weapon<2 else 2.5 if u.weapon==2 else 6.0
		var score=-absf(distance-desired)*2.7+protection*.09+float(clear)*4+float(c.z>0)*1.5-path.size()*.23
		if retreat:score=distance*2+protection*.12+float(not clear)*3-path.size()*.15
		if u.weapon<2 and not retreat:score=-distance*5+protection*.025-path.size()*.3
		if c.z>0 and u.kind in [4,7]:score+=3
		if clear and target_cover>0 and model.cover(c,b)==0:score+=4 if u.kind in [8,4] else 2
		for j in threats:
			if model.units[j].watch and model.obstruction(model.at(j),c).is_empty():score-=5
		if score>best:best=score;chosen=path
	return chosen

func enemy_special(i:int,target:int)->bool:
	var u=model.units[i];var b=model.at(target);var a=model.at(i)
	if u.kind==5 and u.sting>=0 and u.sting_due<=model.round_no:
		var v:int=u.sting;u.sting=-1;u.ready=model.round_no+3
		var c=model.at(v)
		if model.units[v].hp>0 and model.dist(a,c)<=4 and model.obstruction(a,c).is_empty():
			var path=model.path_to(i,c,true,4)
			if not path.is_empty():await walk_unit(i,path,true)
			if u.hp>0 and not u.stun and model.dist(model.at(i),c)==1:
				await leap(i,model.at(i),false,c)
				model.wound(v,3,"Giftstachel");model.units[v].poison=3;u.vulnerable=true;u.ap=0;return true
		return false
	if u.ready>model.round_no or u.ap<=0 or u.pin:return false
	if u.kind==8 and model.dist(a,b)>2:
		var sprint=ai_route(i,target,u.pace)
		if sprint.size():
			u.ready=model.round_no+3
			callout(i,"Sprint")
			await walk_unit(i,sprint,true)
			return true
	if u.kind==9 and model.dist(a,b)<=8 and not model.units[target].designated:
		u.ap-=1;u.ready=model.round_no+3
		model.units[target].designated=true
		callout(i,"Zielzuweisung · "+model.units[target].name)
		await get_tree().create_timer(.5).timeout
		return true
	if u.kind==10:
		var axis=model.xy(b)-model.xy(a)
		var d=Vector2i(signi(axis.x),0) if abs(axis.x)>abs(axis.y) else Vector2i(0,signi(axis.y))
		if u.ap>1:
			var routes=model.paths(i,u.pace)
			for k in [8,4,5,6,7]:
				if k==i or not model.units[k].hp:continue
				var post=model.at(k)+Vector3i(d.x,d.y,0)
				if post==a:break
				if routes.has(post) and not model.fire.has(post):
					u.ap-=1
					await walk_unit(i,routes[post],true)
					return true
		if model.occupant(a-Vector3i(d.x,d.y,0))>=4 or u.hp*2<=u.max_hp:
			u.screen=d;u.ready=model.round_no+2;u.ap=0
			callout(i,"Schutzstellung")
			await get_tree().create_timer(.4).timeout
			return true
	if u.kind==5 and model.dist(a,b)>1 and a.z==b.z and model.dist(a,b)<=4 and model.obstruction(a,b).is_empty():
		u.sting=target;u.sting_due=model.round_no+1;u.ap=0
		model.record("Wespe · Giftstachel angekündigt");add_text(screen_pos(b)-Vector2(0,52),"STACHEL !",Color("#ffce45"));return true
	if u.kind==6 and a.z==b.z and model.dist(a,b)>=2 and model.dist(a,b)<=5 and (a.x==b.x or a.y==b.y):
		var path=[]
		var delta=Vector3i(signi(b.x-a.x),signi(b.y-a.y),0)
		var pos=a+delta
		while pos!=b:
			var p=model.prop_at(pos)
			if model.fire.has(pos) or model.occupant(pos)>=0 or not model.passage(pos-delta,pos) or not model.terrain_exists(pos) or (p>=0 and model.props[p].kind!=3):return false
			path.append(pos);pos+=delta
		if not path.is_empty() and model.passage(pos-delta,b):
			callout(i,"Sturmangriff")
			for c in path:
				var p=model.prop_at(c)
				if p>=0:model.destroy_prop(p);sound("bat",-13)
			refresh_all()
			u.ready=model.round_no+3;u.ap=0;await walk_unit(i,path,true)
			if u.hp>0 and model.dist(model.at(i),b)==1:model.wound(target,3,"Sturmangriff");model.push_away(i,target)
			return true
	if u.kind==7 and model.dist(a,b)<=7 and model.obstruction(a,b).is_empty():
		for c in model.area_tiles(b):model.webs[c]=model.round_no+2
		u.ready=model.round_no+3;u.ap-=1;model.record("Spinne · Netzwerfer");refresh_all();await get_tree().create_timer(.28).timeout;return true
	return false

func callout(i:int,msg:String)->void:
	if model.exposed(i):
		model.record(msg)
		add_text(actors[i].position-Vector2(0,90),msg,Color("#ffcb53"))
		route_changed.emit(msg)
		sound("reload",-16)

func investigate(i:int)->void:
	var u=model.units[i]
	var options=model.paths(i,mini(4,u.pace))
	var goal:Vector3i=u.last_contact
	if goal==Battle.INVALID and stage==1:goal=Battle.EXIT if model.hacked else Battle.TERMINAL
	if goal==Battle.INVALID and stage==2:goal=model.at(8)
	var best=-INF;var path=[]
	for c in options:
		if options[c].is_empty() or options[c].any(func(f):return model.fire.has(f)):continue
		var score=model.rng.randf()+model.edge_cover(c).size()*.3
		if goal!=Battle.INVALID:score-=model.dist(c,goal)
		if score>best:best=score;path=options[c]
	if goal!=Battle.INVALID and model.dist(model.at(i),goal)<2:u.last_contact=Battle.INVALID
	u.ap=0
	if not path.is_empty():await walk_unit(i,path,true)

func leap(i:int,cell:Vector3i,heavy:bool,prey:Vector3i=Battle.INVALID):
	var actor=actors[i]
	var origin=model.at(i)
	var start=actor.world_cell
	var end=Vector2(cell.x,cell.y)
	var at_target=cell if prey==Battle.INVALID else prey
	var facing=Vector2(at_target.x,at_target.y)
	actor.turn_towards(facing,model.height(at_target))
	actor.action="leap";actor.moving=true;actor.action_progress=0
	var peak=148.0 if heavy else 65.0 if prey==Battle.INVALID else 47.0
	var duration=.65 if heavy else .45
	var lift=actor.altitude
	var exposed=model.exposed(i) or model.visible_cells.has(cell)
	actor.visible=exposed
	airborne=i;ground_shadow=screen_pos(origin)
	if exposed:
		add_effect(ground_shadow,Vector2.ZERO,Color("#b0cede"),"dust",.36)
		sound("step1",-13)
	await get_tree().create_timer(.12).timeout
	var tween=create_tween()
	tween.tween_method(func(t:float):
		var arc=4*t*(1-t)
		actor.world_cell=start.lerp(end,t)
		if prey!=Battle.INVALID:actor.world_cell+=(facing-end)*arc*.51
		ground_shadow=screen_pos(origin).lerp(screen_pos(cell),t)
		actor.altitude=lerpf(lift,model.height(cell),t)+peak*arc
		actor.action_progress=.12+.83*t
		actor.update_projection()
		refresh_occlusion()
		if arc>.4:actor.masks=[]
		follow_step(actor),0.0,1.0,duration)
	await tween.finished
	airborne=-1
	actor.action_progress=1.0
	if exposed:
		add_effect(screen_pos(cell),Vector2.ZERO,Color("#ffd8a5"),"dust",.47)
		sound("bat",-10 if heavy else -16)
		shake=4 if heavy else 1.8
	await get_tree().create_timer(.11).timeout
	actor.action="";actor.moving=false

func activate(i:int,q:Dictionary):
	var k=model.units[i].kind
	var a=actors[i]
	var start=screen_pos(q.origin)
	var dest=screen_pos(q.cell)
	callout(i,q.title)
	if q.landing!=Battle.INVALID:
		await leap(i,q.landing,false,q.cell if k==1 else Battle.INVALID)
	else:
		a.turn_towards(Vector2(q.cell.x,q.cell.y),model.height(q.cell))
		a.action="duck";a.action_progress=0
		if k==5:add_effect(start-Vector2(0,34),dest,Color("#bfe9ff"),"arc",.32)
		await get_tree().create_timer(.32).timeout
		a.action=""
	model.use_power(i,q)
	match k:
		0,6:
			add_effect(dest,Vector2.ZERO,Color("#ffad50"),"shock",.56)
			shake=4;sound("boom",-14)
		1,3:
			add_effect(dest-Vector2(0,33),start,Color("#ff926a"),"fang",.45)
			sound("blade",-11)
		2:
			for tile in q.tiles:add_effect(screen_pos(tile),Vector2.ZERO,Color("#54ffd2"),"shield",.75)
			sound("reload",-11)
		4:add_effect(start,Vector2.ZERO,Color("#acbfcf"),"dust",.6)
		5:
			add_effect(dest,Vector2.ZERO,Color("#defaff"),"shock",.42)
			sound("pistol",-13)
		7:
			add_effect(start,Vector2.ZERO,Color("#79dbff"),"howl",.85)
			play_voice(i,true)
	refresh_all()
	await get_tree().create_timer(.38).timeout

func boss_jump(cell:Vector3i,slam:bool):
	await leap(8,cell,true)
	model.units[8].cell=model.xy(cell);model.units[8].level=cell.z
	if slam:
		add_effect(screen_pos(cell),screen_pos(cell),Color("#fb8359"),"blast",.45)
		for j in 4:
			if model.at(j) in model.area_tiles(cell):model.wound(j,3+int(model.units[8].hp<=15),"Sprung")
	refresh_all()

func boss_shot(actor,dest:Vector2,slot:int,cross:bool):
	if slot==0:sound("mp",-5,.87)
	else:sound("magnum",-6 if cross else -4,1.0 if cross else .89)
	actor.recoil=-actor.position.direction_to(dest)*5+Vector2.UP*2
	actor.update_projection()
	tracer(actor,dest,Color("#ffce78"),slot)
	shake=maxf(shake,1.5 if cross else 2.3)

func boss_action():
	var u=model.units[8]
	u.ap-=1
	if model.warning!=Battle.INVALID:
		var cell=model.warning;model.warning=Battle.INVALID
		if model.walkable(cell) and model.dist(model.at(8),cell)<=8:
			await boss_jump(cell,true)
			return
	var near=[];var seen=[]
	var a=model.at(8)
	for j in 4:
		if not model.units[j].hp:continue
		var b=model.at(j)
		if model.dist(a,b)<1.6 and a.z==b.z and not model.wall_trace(a,b,true):near.append(j)
		if model.dist(a,b)<=11 and model.obstruction(a,b).is_empty():seen.append(j)
	if near.is_empty() and seen.is_empty():
		var path=model.path_to(8,model.at(model.prey()),true)
		if path.is_empty():u.ap=0
		else:await walk_unit(8,path.slice(0,6),true)
		return
	seen.sort_custom(func(x,y):return model.units[x].hp<model.units[y].hp)
	var blade=not near.is_empty() and (u.hp<=30 or seen.is_empty() or model.pattern%2==1)
	var cross=not blade and model.pattern%2==0
	model.pattern+=1
	var targets=near if blade else seen.slice(0,2 if cross else 1)
	var msg="Klingensturm" if blade else "Kreuzfeuer" if cross else "Revolver"
	callout(8,msg)
	var actor=actors[8];var first=model.at(targets[0])
	await frame_action(8,first)
	actor.turn_towards(Vector2(first.x,first.y),model.height(first))
	actor.action="slash" if blade else "attack";actor.action_progress=0
	create_tween().tween_property(actor,"action_progress",1.0,.79)
	await get_tree().create_timer(.32).timeout
	if blade:sound("blade",-8)
	for j in targets:
		var b=model.at(j)
		if actor.visible:
			var dest=screen_pos(b)-Vector2(0,32)
			if blade:add_effect(actor.position-Vector2(0,55),dest,Color("#dbff72"),"slash",.24)
			else:
				if cross and j!=targets[0]:await get_tree().create_timer(.115).timeout
				boss_shot(actor,dest,targets.find(j) if cross else 1,cross)
				if cross and targets.size()==1:
					await get_tree().create_timer(.115).timeout
					boss_shot(actor,dest,1,true)
		if blade or model.rng.randi_range(1,100)<=88+model.command_bonus(8,j)-model.cover(a,b)-model.perk(j,"avoid")-30*int(u.pin>0):
			var loss=model.wound(j,(3 if cross else 4)+int(u.hp<=15),msg)
			actors[j].flash=1.0
			add_text(screen_pos(b)-Vector2(0,80),"−"+str(loss),Color("#ff9966"))
	await get_tree().create_timer(.48).timeout
	actor.action="";refresh_all()

func end_turn()->void:
	if working or model.phase!="player":return
	turn_ticket+=1;cancel_aim();set_busy(true);model.begin_enemy();refresh_all();route_changed.emit("Syndikat am Zug")
	var order=range(4,model.units.size())
	order.sort_custom(func(x,y):return model.units[x].kind==9 and model.units[y].kind!=9)
	for i in order:
		var u=model.units[i]
		if not model.outcome().is_empty():break
		if u.hp<=0:continue
		if not u.waiting:focus_actor(i)
		if u.waiting and not u.stun:
			var patrol_points=[[Vector2i(13,13),Vector2i(15,13),Vector2i(15,14),Vector2i(13,14)],[Vector2i(11,4),Vector2i(11,6),Vector2i(10,6),Vector2i(10,5)],[Vector2i(16,3),Vector2i(18,3),Vector2i(18,2),Vector2i(16,2)],[Vector2i(16,7),Vector2i(14,7),Vector2i(14,6),Vector2i(16,6)]]
			var points=patrol_points[(i-6)%4];u.patrol=(u.patrol+1)%points.size()
			var c=Vector3i(points[u.patrol].x,points[u.patrol].y,0);var path=model.path_to(i,c,false,4)
			if not path.is_empty():await walk_unit(i,path.slice(0,2),true)
			continue
		var loops=0
		while u.ap>0 and u.hp>0 and loops<3 and model.outcome().is_empty():
			loops+=1
			if u.kind==11:
				await boss_action()
				continue
			var enemies=enemy_targets(i)
			if enemies.is_empty():
				if u.sting>=0 and u.sting_due<=model.round_no:u.sting=-1;u.ready=model.round_no+3
				await investigate(i)
				continue
			enemies.sort_custom(func(x,y):return target_score(i,x)<target_score(i,y))
			var target=enemies[0];u.last_contact=model.at(target)
			for other in order:
				if not model.units[other].waiting and model.dist(model.at(other),model.at(i))<=8:model.units[other].last_contact=u.last_contact
			if await enemy_special(i,target):continue
			if u.weapon>=2 and u.ammo<=0:model.reload(i);continue
			var best={}
			for j in enemies:
				var p=model.attack_plan(i,j)
				if not p.has("error"):
					p.score=p.damage*p.hits*p.chance/100.0-target_score(i,j)*.3
					if best.is_empty() or p.score>best.score:best=p
			if u.weapon>=2 and u.ammo:
				for prop in model.props:
					if prop.destroyed or not (prop.kind==4 or (prop.kind in [6,7,8,9,10] and prop.damaged)):continue
					var c=Vector3i(prop.cell.x,prop.cell.y,0)
					if not model.sees(i,c):continue
					var tiles=model.area_tiles(c)
					var score=0
					for j in enemies:
						if model.at(j) in tiles:score+=6
					for k in order:
						if model.units[k].hp>0 and model.at(k) in tiles:score-=12
					if score>best.get("score",0):
						var shot=model.attack_plan(i,-1,prop.visual_id)
						if not shot.has("error"):shot.score=score;best=shot
			if not best.is_empty():
				await execute_attack(i,best)
				if u.kind==4 and u.ready<=model.round_no and u.hp>0 and not u.pin:
					var path=ai_route(i,target,3,true);u.ready=model.round_no+2
					if not path.is_empty():await walk_unit(i,path,true)
			else:
				var path=ai_route(i,target,model.pace(i))
				if path.is_empty():u.ap=0;break
				u.ap-=1;await walk_unit(i,path,true)
			refresh_all()
		if u.hp>0 and model.exposed(i):clamp_camera()
	if model.outcome().is_empty():
		model.begin_player();selected_index=0
		for i in 4:
			if model.units[i].hp>0 and model.units[i].ap>0:selected_index=i;break
		focus_selected()
	await finish_action();unit_selected.emit(selected_index)
	if model.phase=="player":route_changed.emit("Runde %d · Agenten am Zug"%model.round_no)

func toggle_mode(next:String)->void:
	if working or model.phase!="player":return
	var off=mode==next
	cancel_aim()
	if not off:
		if next=="power":
			var u=model.units[selected_index]
			if not model.perk(selected_index,"active") or u.spent or u.ap<=0:
				route_changed.emit("Kein aktiver Perk bereit")
				return
			mode=next
			route_changed.emit(Battle.Roster.SPECIAL[u.kind][1])
			state_changed.emit()
			return
		mode=next
		route_changed.emit({"frag":"Splittergranate · Zielfeld wählen","smoke":"Rauchgranate · Zielfeld wählen","kit":"%s · Ziel wählen"%Battle.KITS[model.units[selected_index].kit],"suppress":"Unterdrückungsfeuer · Gegner wählen"}.get(next,""))
	state_changed.emit()

func reload_action()->void:
	if working or model.phase!="player":return
	var e=model.reload(selected_index)
	if not e.is_empty():route_changed.emit(e);return
	cancel_aim();set_busy(true)
	sound("reload",-16)
	var a=actors[selected_index];a.action="reload";a.action_progress=0;a.pose_back=false
	var tween=create_tween();tween.tween_property(a,"action_progress",1.0,.85);await tween.finished;a.action=""
	await finish_action()

func watch_action()->void:
	if working or model.phase!="player":return
	var e=model.watch(selected_index);cancel_aim();refresh_all();route_changed.emit(e if not e.is_empty() else "Feuerschutz aktiv")
	if e.is_empty():advance_selection()

func breach_action()->void:
	if working:return
	var e=model.breach(selected_index);refresh_all();route_changed.emit(e if not e.is_empty() else "Tür aufgebrochen")
	if e.is_empty():advance_selection()

func revive_action()->void:
	if working:return
	var e=model.revive(selected_index);refresh_all();route_changed.emit(e if not e.is_empty() else "Agent wiederbelebt")
	if e.is_empty():advance_selection()

func set_level()->void:
	if working:return
	ground_view=not ground_view;refresh_all();route_changed.emit("Erdgeschoss" if ground_view else "Dachansicht")

func toggle_fog()->void:
	if working:return
	model.fog_enabled=not model.fog_enabled;refresh_all()

func show_goal()->void:
	if stage==1:
		camera.position=screen_pos(Battle.EXIT if model.hacked else Battle.TERMINAL);clamp_camera()
	elif stage==2 and model.exposed(8):focus_actor(8)
	else:fit_map()
	route_changed.emit(Battle.Roster.GOALS[stage])

func interact_action()->void:
	if working or model.phase!="player":return
	var c=model.interactable(selected_index)
	if c==Battle.INVALID:return
	cancel_aim()
	var msg=model.interact(selected_index);model.record(msg)
	sound("reload");await finish_action();route_changed.emit(msg)

func _unhandled_input(event:InputEvent)->void:
	if event is InputEventMouseButton:
		if event.button_index==MOUSE_BUTTON_LEFT:
			if event.pressed:
				press_active=true;dragged=false;drag_start=event.position;drag_camera=camera.position
			else:
				if press_active and not dragged:command(pick(get_global_mouse_position()))
				press_active=false;dragged=false
		elif event.pressed:
			match event.button_index:
				MOUSE_BUTTON_WHEEL_UP:zoom_at(1.13,event.position)
				MOUSE_BUTTON_WHEEL_DOWN:zoom_at(1.0/1.13,event.position)
				MOUSE_BUTTON_RIGHT:
					var p=pick(get_global_mouse_position())
					if p.get("target",-1)>=4:dossier_requested.emit(p.target)
		get_viewport().set_input_as_handled()
	if event is InputEventMouseMotion:
		if press_active and (dragged or event.position.distance_to(drag_start)>5):
			manual_view+=1;dragged=true;camera.position=drag_camera-(event.position-drag_start)/camera.zoom;clamp_camera()
		else:update_preview(pick(get_global_mouse_position()))
	if event is InputEventKey and event.pressed and not event.echo and not event.ctrl_pressed and not event.alt_pressed:
		var key=event.keycode if event.keycode else event.physical_keycode
		match key:
			KEY_A:rotate_view(-1)
			KEY_D:rotate_view(1)
			KEY_K:toggle_cinema()
			KEY_C:manual_view+=1;fit_map()
			KEY_G:grid=not grid;overlay.queue_redraw()
			KEY_V:sight_guide=not sight_guide;overlay.queue_redraw()
			KEY_H:set_level()
			KEY_W:team_requested.emit()
			KEY_M:toggle_music()
			KEY_T:toggle_mode("power")
			KEY_Q:toggle_mode("kit")
			KEY_F:toggle_mode("frag")
			KEY_S:toggle_mode("smoke")
			KEY_U:toggle_mode("suppress")
			KEY_O:watch_action()
			KEY_N:reload_action()
			KEY_E:end_turn()
			KEY_B:breach_action()
			KEY_J:revive_action()
			KEY_Z:show_goal()
			KEY_X:interact_action()
			KEY_I:
				var p=pick(get_global_mouse_position())
				var i=p.get("target",-1)
				if i>=4:dossier_requested.emit(i)
				elif marked.get("target",-1)>=4:dossier_requested.emit(marked.target)
				else:route_changed.emit("Kein sichtbarer Gegner ausgewählt")
			KEY_SPACE:target_or_confirm()
			KEY_ESCAPE:cancel_aim()
			KEY_R:reset()
			KEY_1,KEY_2,KEY_3,KEY_4:select_unit(key-KEY_1)
			KEY_PLUS,KEY_EQUAL,KEY_KP_ADD:zoom_at(1.22,get_viewport_rect().size/2)
			KEY_MINUS,KEY_KP_SUBTRACT:zoom_at(1.0/1.22,get_viewport_rect().size/2)
			KEY_QUESTION,KEY_SLASH:help_requested.emit()
		get_viewport().set_input_as_handled()

func refresh_occlusion()->void:
	for a in actors:
		if a.visible:
			a.masks=Depth.masks(solids,Iso.view_cell(a.world_cell,model.size,turn),a.position,34)
			a.queue_redraw()
	for p in props:
		if p.is_structure() or not p.visible:continue
		var alpha=1.0
		var span=float(p.item.extent.x+p.item.extent.y)*27.0
		for a in actors:
			if not a.visible or a.altitude>0 or a.data.hp<=0:continue
			var dy=p.position.y+(p.item.extent.x+p.item.extent.y-2)*12-a.position.y
			if dy>0 and dy<(208.0 if p.item.kind==14 else 112.0 if p.item.kind==5 else span*.5+44.0) and absf(a.position.x-p.position.x)<span:
				alpha=.26 if p.item.kind==5 else .6;break
		p.set_front_transparency(alpha)

func tracer(actor,dest:Vector2,color:Color,slot:int=0):
	add_effect(actor.muzzle_location(slot),dest,color,"shot",.105)
	effects.back().shooter=actor
	effects.back().slot=slot
	effects.back().behind=actor.kind==11 and actor.pose_back and slot==0

func add_effect(a:Vector2,b:Vector2,color:Color,kind:String,lifetime:float)->void:
	effects.append({"a":a,"b":b,"color":color,"kind":kind,"life":lifetime,"age":0.0})
func add_text(p:Vector2,value:String,color:Color)->void:
	messages.append({"pos":p,"text":value,"color":color,"age":0.0})
func _process(delta:float)->void:
	clock+=delta
	if working:update_rail_overlap()
	guide.queue_redraw()
	if shake>0 and cinematic:
		shake=move_toward(shake,0,delta*24)
		camera.offset=Vector2(sin(clock*87),cos(clock*103))*shake+Vector2(0,-get_viewport_rect().size.y*.015/camera.zoom.y)
	for e in effects:e.age+=delta
	for m in messages:m.age+=delta
	effects=effects.filter(func(e):return e.age<e.life)
	messages=messages.filter(func(m):return m.age<1.0)
	overlay.queue_redraw()

var floor_zone=[]
func update_zones():
	floor_zone.clear()
	var center=Battle.EXIT if stage==1 else model.warning if stage==2 else Battle.INVALID
	if center==Battle.INVALID:return
	for c in model.area_tiles(center):
		if not show_cell(c):continue
		var point={"pos":screen_pos(c),"danger":stage==2,"label":c==center}
		if c.z==0:
			if model.prop_at(c)<0:floor_zone.append(point)
		else:
			# Paint elevated tiles in the draw pass of their supporting roof.
			for p in props:
				if p.is_structure() and p.visible and model.has_footprint(p.item,model.xy(c)):
					point.pos-=p.position
					p.zone.append(point)
					p.queue_redraw()
					break

func _draw()->void:
	if model.size==0:return
	draw_district()
	for x in model.size:
		for y in model.size:
			var c=Vector3i(x,y,0)
			if model.fog_enabled and not model.visible_cells.has(c):
				draw_colored_polygon(Iso.diamond(screen_pos(c),.99),Color(.012,.025,.085,.42 if model.seen.has(c) else .83))

	for cell in floor_zone:preload("res://scripts/prop.gd").paint_zone(self,cell)

var last_call={}
func play_voice(i:int,howl:bool=false,loss:int=1):
	if DisplayServer.get_name()=="headless":return
	if not howl and clock-last_call.get(i,-1.0)<.30 and model.units[i].hp>0 and loss<5:return
	last_call[i]=clock
	var u=model.units[i]
	var player=AudioStreamPlayer.new()
	if howl:
		player.stream=voices.clip(16)
		player.volume_db=-10
	else:
		var tier=2 if loss>=5 or u.hp<=0 else 1 if loss>=3 else 0
		player.stream=sample(["light","medium","heavy"][tier])
		player.volume_db=[-15,-9,-11][tier]-(0 if u.ally else 2)
		player.pitch_scale=[.91,1.02,.87,.96,1.07,1.04,.92,.99][u.kind%8]+.035*sin(clock*7+i)
	add_child(player)
	player.finished.connect(player.queue_free)
	player.play()

func hit_response(i:int,loss:int):
	if i>=actors.size() or not model.exposed(i):return
	var a=actors[i]
	a.flash=1.0
	if not a.moving and a.data.hp>0:
		a.recoil=Vector2(-a.last_dir*minf(8,2+loss),-2)
		a.update_projection()
	play_voice(i,false,loss)
	if loss>=5:shake=maxf(shake,2.4)

func draw_guide():
	for e in effects:
		if e.get("behind",false):overlay.draw_shot(guide,e)
	if airborne>=0 and actors[airborne].visible:
		guide.draw_colored_polygon(actors[airborne].oval_shape(ground_shadow,Vector2(29,10)),Color("#060c1d83"))
	if marked.is_empty() or marked.target<0 or mode in ["frag","smoke","power"]:return
	var shooter=actors[selected_index]
	if mode.is_empty() and shooter.data.weapon in [7,9]:return
	var start=shooter.position-Vector2(0,32)
	if shooter.action in ["aim","pistol"]:start=shooter.muzzle_location()
	var end=actors[marked.target].position-Vector2(0,32)
	var dir=start.direction_to(end)
	if start.distance_to(end)>36:
		guide.draw_dashed_line(start+dir*6,end-dir*21,Color("#ffe69d82"),1.7,7,true)

var ui_clips={}
var last_hover=-1000
func feedback(kind:String):
	var now=Time.get_ticks_msec()
	if kind=="hover":
		if now-last_hover<82:return
		last_hover=now
	if not ui_clips.has(kind):
		var scan=kind=="scan"
		var count=9050 if scan else 1750 if kind=="click" else 860
		var bytes=PackedByteArray()
		bytes.resize(count*2)
		for n in count:
			var t=n/22050.0
			var x=float(n)/count
			var wave=sin(TAU*t*(1210-310*x))
			if scan:wave=sin(TAU*t*(530+975*x))*(.64+.34*cos(t*73))
			elif kind=="click":wave=.7*sin(TAU*t*(965-420*x))+.3*sin(TAU*t*1820)
			var env=sin(PI*x) if scan else minf(1,t*1200)*exp(-5*x)
			bytes.encode_s16(n*2,roundi(wave*env*26000))
		var stream=AudioStreamWAV.new()
		stream.mix_rate=22050;stream.format=AudioStreamWAV.FORMAT_16_BITS;stream.data=bytes
		ui_clips[kind]=stream
	if DisplayServer.get_name()=="headless":return
	var player=AudioStreamPlayer.new()
	player.process_mode=Node.PROCESS_MODE_ALWAYS
	player.stream=ui_clips[kind];player.volume_db=-24 if kind=="hover" else -16
	music.get_parent().add_child(player)
	player.finished.connect(player.queue_free)
	player.play()

func floor_sprite(key:String,variant:int,pos:Vector2):
	var f=Art.block(key,variant)
	var dest=Art.destination(f)
	dest.position+=pos
	draw_texture_rect_region(Art.texture(f.page),dest,Art.region(f))

func draw_district():
	var g=Art.ground_frame(turn)
	var modular=model.map_data.has("tiles")
	if model.area not in ["hall","park"]:
		var file="quay_%d.webp"%turn if modular and model.area=="dock" else g.file
		if modular and model.area=="neon":file="avenue_%d.webp"%turn
		draw_texture_rect(Art.texture(file),Rect2(float(g.dx),float(g.dy),float(g.w),float(g.h)),false)
	if not modular:return
	var n=model.size
	var tiles=model.map_data.tiles
	if model.area in ["hall","park"]:
		var garden=model.area=="park"
		for sign_value in [-1,1]:
			for i in n:
				var a=Vector2(sign_value*56*i,24*(n-i))
				var edge=Vector2(sign_value*56,-24)
				var rise=Vector2(0,30)
				draw_colored_polygon(PackedVector2Array([a,a+edge,a+edge+rise,a+rise]),Color("#172937" if not garden else "#122f36"))
				draw_line(a+Vector2(0,2),a+edge+Vector2(0,2),Color("#67865b" if garden else "#8497a7"),4)
				draw_line(a+Vector2(0,9),a+edge+Vector2(0,9),Color("#2b5043" if garden else "#324a60"),6)
				if i%3==0:draw_line(a+edge*.35+Vector2(0,13),a+edge*.7+Vector2(0,13),Color("#ffe397"),3)
	for x in n:
		for y in n:
			var p=Vector2i(x,y)
			var key=tiles.get(p,"concrete" if model.area=="hall" else "")
			if key=="":continue
			var pos=Iso.project(Vector2(p),n,turn)
			var alt=(x+y)%2 if key in ["club","violet","cafe","garage"] else (x*23+y*17+x*y+code)%4
			floor_sprite(key,alt,pos)
	# Dynamic contact shadows and door markings follow the current module.
	for o in model.props:
		if o.destroyed:continue
		if o.kind==20:continue
		var point=Iso.project(Vector2(o.cell)+Vector2(o.extent-Vector2i.ONE)*.5,n,turn)
		var rad=Vector2(27,10)
		if o.kind==5 or o.get("skin","")=="column":
			var lamp_color=Color("#ffcc640d") if o.kind==5 else Color("#5defff0d")
			for k in range(1,6):draw_colored_polygon(actors[0].oval_shape(point,Vector2(25,11)*k),lamp_color)
		if o.has("skin") or o.kind in [3,4,1,2]:
			var scale_x=1.45 if o.get("skin","")=="tree" else 1.0
			for i in o.extent.x:
				for j in o.extent.y:
					var v=Iso.project(Vector2(o.cell)+Vector2(i,j),n,turn)
					draw_colored_polygon(actors[0].oval_shape(v+Vector2(7,6),rad*scale_x),Color("#060f225f"))
	for house in model.map_data.buildings:
		for door in house.doors:
			var d=Iso.direction(Vector2(door[2],door[3]),turn)
			var pos=Iso.project(Vector2(door[0]+door[2]*.78,door[1]+door[3]*.78),n,turn)
			var color=Color.html(house.color)
			for k in range(1,5):draw_colored_polygon(actors[0].oval_shape(pos,Vector2(22,9)*k),Color(color,.064))
			draw_polyline(PackedVector2Array([pos+Vector2(-15,0),pos-Vector2(0,7*(d.x+d.y)),pos+Vector2(15,0)]),color,3)
	if model.area=="hall":
		for i in n:
			floor_sprite("wall",0,Iso.project(Vector2(i,-.5),n,0))
			floor_sprite("wall",3,Iso.project(Vector2(-.5,i),n,0))
