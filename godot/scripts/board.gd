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
const SHOT_TIMES=[[.42],[.22,.43],[.24],[.22,.33,.44],[.36],[.2,.295,.39,.485,.58],[.19,.28],[.22],[.28],[.23]]
var model=Battle.new()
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

func _ready()->void:
	music=AudioStreamPlayer.new();add_child(music)
	if DisplayServer.get_name()!="headless":
		var track=load("res://assets/audio/pier09.mp3") as AudioStreamMP3
		track.loop=true;music.stream=track;music.volume_db=-20
		music.play()
	reset()
	get_viewport().size_changed.connect(func():fit_map() if not working else null)

func sound(name:String,volume:float=-10.0)->void:
	if DisplayServer.get_name()=="headless":return
	var player=AudioStreamPlayer.new();add_child(player)
	player.stream=load("res://assets/audio/"+name+".wav");player.volume_db=volume
	player.finished.connect(player.queue_free)
	player.play()

func toggle_music()->void:
	music_on=not music_on
	if music.stream!=null:
		if music_on:music.play()
		else:music.stop()
	route_changed.emit("Musik an" if music_on else "Musik aus")

func reset()->void:
	if working:return
	for node in props_root.get_children()+actors_root.get_children():
		node.get_parent().remove_child(node);node.queue_free()
	turn_ticket+=1;effects.clear();messages.clear();actors.clear();props.clear();model.load_terminal()
	mode="";marked={};hover=Battle.INVALID;hover_target=-1;hover_prop=-1
	turn=0;ground_view=false;selected_index=0
	for p in model.props:
		var obj=PROP.instantiate()
		props_root.add_child(obj);obj.configure(p,model.size,turn);props.append(obj)
	for u in model.units:
		var a=ACTOR.instantiate()
		actors_root.add_child(a);a.configure(u,model.size);actors.append(a)
	refresh_all()
	fit_map();view_changed.emit(0)
	unit_selected.emit(0);state_changed.emit()
	route_changed.emit("Wähle einen Agenten oder ein erreichbares Feld.")
	result_changed.emit("")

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
		var data=p.item;var room=model.rooms.get(data.cell,-1)
		var interior=room_open(room)
		p.set_interior(interior)
		p.visible=not data.destroyed and p.visual!=null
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
	for i in actors.size():
		var a=actors[i];var c=model.at(i);var u=model.units[i]
		a.world_cell=Vector2(c.x,c.y);a.altitude=model.height(c)
		a.selected=i==selected_index;a.update_projection()
		a.other_floor=not show_cell(c)
		a.modulate.a=.27 if a.other_floor else 1.0
		a.visible=model.exposed(i) and (u.hp>0 or u.ally)
	if model.phase=="player" and model.units[selected_index].hp>0:
		reach=model.paths(selected_index,model.pace(selected_index)*int(model.units[selected_index].ap))
	else:reach={}
	refresh_occlusion()
	state_changed.emit();queue_redraw();overlay.queue_redraw()

func select_unit(index:int)->void:
	if working or index<0 or index>=4 or model.units[index].hp<=0:return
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
		var h=82 if i<4 else 73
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

func plan_for(p:Dictionary)->Dictionary:
	if p.is_empty():return {}
	var c:Vector3i=p.cell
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
		a.action="";a.facing_world=aim_facing;a.update_projection()
	marked={};mode="";route.clear();preview_changed.emit({});state_changed.emit();queue_redraw();overlay.queue_redraw()

func aim_at(p:Dictionary)->void:
	var a=actors[selected_index]
	a.turn_towards(Vector2(p.cell.x,p.cell.y),model.height(p.cell))
	if mode not in ["frag","smoke","kit"] and model.units[selected_index].weapon>=2:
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
		route_changed.emit(q.error);return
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
		route_changed.emit("Magazin leer · N zum Nachladen" if u.weapon>=2 and not u.ammo else "Kein Ziel erreichbar")

func confirm_action()->void:
	if working or marked.is_empty() or model.phase!="player":return
	var p=marked.duplicate(true);var q=plan_for(p)
	if q.has("error"):route_changed.emit(q.error);cancel_aim();return
	var action_mode=mode
	marked={};mode=""
	actors[selected_index].action=""
	if action_mode in ["frag","smoke"]:
		set_busy(true);actors[selected_index].turn_towards(Vector2(p.cell.x,p.cell.y),model.height(p.cell))
		add_effect(screen_pos(model.at(selected_index))-Vector2(0,32),screen_pos(p.cell),Color("#ffce45"),"arc",.6)
		await get_tree().create_timer(.6).timeout
		model.throw_grenade(selected_index,p.cell,action_mode)
		if action_mode=="frag":sound("boom",-7)
		add_effect(screen_pos(p.cell),screen_pos(p.cell),Color("#ff8e4d") if action_mode=="frag" else Color("#abbccc"),"blast",.5)
		finish_action()
	elif action_mode=="kit":
		var e=model.use_kit(selected_index,p.cell,p.target)
		route_changed.emit(e if not e.is_empty() else "Ausrüstung eingesetzt")
		finish_action()
	elif action_mode=="suppress":
		var e=model.suppress(selected_index,p.target)
		route_changed.emit(e if not e.is_empty() else "Unterdrückt")
		if e.is_empty():
			set_busy(true);await animate_attack(selected_index,p.cell,3,false);finish_action()
		else:cancel_aim()
	else:
		set_busy(true);await execute_attack(selected_index,q);finish_action()

func set_busy(on:bool)->void:
	working=on;moving_changed.emit(on);state_changed.emit()

func finish_action()->void:
	working=false;moving_changed.emit(false);hover=Battle.INVALID;marked={};mode="";route.clear()
	preview_changed.emit({});refresh_all()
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
	finish_action()

func walk_unit(index:int,path:Array,enemy:bool)->void:
	var actor=actors[index];actor.moving=true;actor.walk_phase=0.0
	var steps=0
	for next in path:
		if model.units[index].hp<=0 or not model.can_step(model.at(index),next,index):break
		var start=model.at(index)
		var a=Vector2(start.x,start.y);var b=Vector2(next.x,next.y)
		var h1=model.height(start);var h2=model.height(next);var climb=h2>h1
		actor.turn_towards(b,h2)
		actor.action="climb" if climb else ""
		actor.pose_back=climb
		if actor.visible:sound("step"+str(steps%4),-23)
		var duration=.72 if climb else .46 if h1>h2 else a.distance_to(b)*.185
		var tween=create_tween()
		tween.tween_method(func(t:float):
			actor.world_cell=a.lerp(b,t)
			actor.altitude=lerpf(h1,h2,t)+(55*t*(1-t) if h1>h2 else 0)
			actor.walk_phase=(steps+t*(3 if climb else 1))*PI
			actor.action_progress=t
			actor.update_projection()
			refresh_occlusion();follow_step(actor),0.0,1.0,duration)
		await tween.finished
		if not model.step(index,next):break
		steps+=1
		actor.action="";actor.altitude=h2;actor.world_cell=b;actor.update_projection()
		if index==selected_index and not route.is_empty():route.pop_front()
		refresh_all()
		if enemy:await reactions(index)
		if model.units[index].hp<=0:break
		if model.units[index].ally and model.webs.has(next):break
	actor.action="";actor.moving=false;refresh_all()

func animate_attack(index:int,target:Vector3i,hits:int,apply:bool=true,plan:Dictionary={})->void:
	var a=actors[index];a.turn_towards(Vector2(target.x,target.y),model.height(target))
	a.action="attack";a.action_progress=0
	var w:int=model.units[index].weapon
	var duration=.8
	var tween=create_tween()
	tween.tween_property(a,"action_progress",1.0,duration)
	var elapsed=0.0
	for j in hits:
		var fire_time:float=SHOT_TIMES[w][mini(j,SHOT_TIMES[w].size()-1)]
		await get_tree().create_timer(maxf(.01,fire_time-elapsed)).timeout
		elapsed=fire_time
		if model.units[index].hp<=0:break
		var target_pos=screen_pos(target)
		if a.visible:sound(SOUND_NAMES[w],-13)
		if w>=2:
			add_effect(a.position+Vector2(a.facing_sign()*25,-34),target_pos-Vector2(0,28),Color("#ffce45"),"shot",.12)
		else:add_effect(a.position-Vector2(0,28),target_pos-Vector2(0,28),Color("#51ffeb"),"slash",.23)
		if apply:
			var p=plan
			if p.target>=0 and model.units[p.target].hp<=0:break
			if p.prop>=0 and model.props[p.prop].destroyed:break
			var result=model.apply_hit(index,p)
			add_text(target_pos-Vector2(0,82),("KRIT −" if result.crit else "−")+str(result.loss) if result.hit else "Daneben",Color("#ffce45") if result.hit else Color.WHITE)
			if result.hit and p.target>=0:
				actors[p.target].turn_towards(Vector2(model.at(index).x,model.at(index).y),model.height(model.at(index)))
			refresh_all()
	await get_tree().create_timer(maxf(.01,duration-elapsed)).timeout
	a.action="";a.action_progress=0;refresh_all()

func execute_attack(index:int,q:Dictionary,reaction:bool=false)->void:
	var u=model.units[index]
	if not reaction:u.ap=maxi(0,u.ap-int(q.cost))
	if u.weapon>=2:u.ammo=maxi(0,u.ammo-1)
	if not q.path.is_empty():await walk_unit(index,q.path,index>=4)
	if u.hp<=0:return
	await animate_attack(index,q.cell,int(q.hits),true,q)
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
		elif u.weapon<2 and u.counter_round!=model.round_no and model.at(i).z==model.at(mover).z and model.dist(model.at(i),model.at(mover))==1:
			var p=model.attack_plan(i,mover,-1,1)
			if not p.has("error") and p.path.is_empty():
				u.counter_round=model.round_no;p.hits=1
				model.record("%s · Nahkampfkonter"%u.name)
				await execute_attack(i,p,true)

func closest_agent(index:int)->int:
	var best=-1;var score=99999.0
	for i in 4:
		if model.units[i].hp<=0:continue
		var s=model.dist(model.at(index),model.at(i))
		if model.units[index].kind==5:s+=model.units[i].hp*.65
		if s<score:score=s;best=i
	return best

func enemy_targets(index:int)->Array:
	var out=[]
	for i in 4:
		if model.units[i].hp>0 and model.sees(index,model.at(i)):out.append(i)
	return out

func ai_route(index:int,target:int,limit:int,retreat:bool=false)->Array:
	var a=model.at(index);var b=model.at(target);var u=model.units[index]
	var best=-99999.0;var chosen:Array=[]
	var routes=model.paths(index,limit)
	for c in routes:
		var path:Array=routes[c]
		if path.is_empty() or model.fire.has(c):continue
		var distance=model.dist(c,b)
		var clear=model.obstruction(c,b,true).is_empty()
		var protection=model.cover(b,c)
		var desired=1.0 if u.weapon<2 else 2.5 if u.weapon==2 else 6.0
		var score=-absf(distance-desired)*2.7+protection*.09+float(clear)*4+float(c.z>0)*1.5-path.size()*.23
		if retreat:score=distance*2+protection*.12+float(not clear)*3-path.size()*.15
		if u.weapon<2 and not retreat:score=-distance*5+protection*.025-path.size()*.3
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
			if u.hp>0 and model.dist(model.at(i),c)==1:
				model.wound(v,3,"Giftstachel");model.units[v].poison=3;u.vulnerable=true;u.ap=0;return true
		return false
	if u.ready>model.round_no or u.ap<=0:return false
	if u.kind==5 and model.dist(a,b)<=4 and model.obstruction(a,b).is_empty():
		u.sting=target;u.sting_due=model.round_no+1;u.ap=0
		model.record("Wespe · Giftstachel angekündigt");add_text(screen_pos(b)-Vector2(0,52),"STACHEL !",Color("#ffce45"));return true
	if u.kind==6 and a.z==b.z and model.dist(a,b)>=2 and model.dist(a,b)<=5 and (a.x==b.x or a.y==b.y):
		var path=model.path_to(i,b,true,4)
		if not path.is_empty() and path.all(func(c):return c.x==a.x if a.x==b.x else c.y==a.y):
			u.ready=model.round_no+3;u.ap=0;await walk_unit(i,path,true)
			if u.hp>0 and model.dist(model.at(i),b)==1:model.wound(target,3,"Sturmangriff");model.push_away(i,target)
			return true
	if u.kind==7 and model.dist(a,b)<=7 and model.obstruction(a,b).is_empty():
		for c in model.area_tiles(b):model.webs[c]=model.round_no+2
		u.ready=model.round_no+3;u.ap-=1;model.record("Spinne · Netzwerfer");refresh_all();await get_tree().create_timer(.28).timeout;return true
	return false

func end_turn()->void:
	if working or model.phase!="player":return
	turn_ticket+=1;cancel_aim();set_busy(true);model.begin_enemy();refresh_all();route_changed.emit("Syndikat am Zug")
	for i in range(4,model.units.size()):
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
			var enemies=enemy_targets(i);var target=closest_agent(i)
			if target<0:break
			if not enemies.is_empty():target=enemies[0];u.last_contact=model.at(target)
			if await enemy_special(i,target):continue
			if u.weapon>=2 and u.ammo<=0:model.reload(i);continue
			var best={}
			for j in enemies:
				var p=model.attack_plan(i,j)
				if not p.has("error"):
					p.score=p.damage*p.hits*p.chance/100.0
					if best.is_empty() or p.score>best.score:best=p
			if not best.is_empty():
				await execute_attack(i,best)
				if u.kind==4 and u.ready<=model.round_no and u.hp>0:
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
	finish_action();unit_selected.emit(selected_index)
	if model.phase=="player":route_changed.emit("Runde %d · Agenten am Zug"%model.round_no)

func toggle_mode(next:String)->void:
	if working or model.phase!="player":return
	var off=mode==next
	cancel_aim()
	if not off:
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
	finish_action()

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
	fit_map();route_changed.emit("Nachtschicht · Alle sechs Wachen ausschalten.")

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
			dragged=true;camera.position=drag_camera-(event.position-drag_start)/camera.zoom;clamp_camera()
		else:update_preview(pick(get_global_mouse_position()))
	if event is InputEventKey and event.pressed and not event.echo and not event.ctrl_pressed and not event.alt_pressed:
		var key=event.keycode if event.keycode else event.physical_keycode
		match key:
			KEY_A:rotate_view(-1)
			KEY_D:rotate_view(1)
			KEY_C:fit_map()
			KEY_G:grid=not grid;overlay.queue_redraw()
			KEY_V:sight_guide=not sight_guide;overlay.queue_redraw()
			KEY_H:set_level()
			KEY_W:team_requested.emit()
			KEY_M:toggle_music()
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
			KEY_X:route_changed.emit("Kein interaktives Missionsziel am Terminal")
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

func add_effect(a:Vector2,b:Vector2,color:Color,kind:String,lifetime:float)->void:
	effects.append({"a":a,"b":b,"color":color,"kind":kind,"life":lifetime,"age":0.0})
func add_text(p:Vector2,value:String,color:Color)->void:
	messages.append({"pos":p,"text":value,"color":color,"age":0.0})
func _process(delta:float)->void:
	for e in effects:e.age+=delta
	for m in messages:m.age+=delta
	effects=effects.filter(func(e):return e.age<e.life)
	messages=messages.filter(func(m):return m.age<1.0)
	overlay.queue_redraw()

func _draw()->void:
	if model.size==0:return
	var g=Art.ground_frame(turn)
	draw_texture_rect(Art.texture(g.file),Rect2(float(g.dx),float(g.dy),float(g.w),float(g.h)),false)
	for x in model.size:
		for y in model.size:
			var c=Vector3i(x,y,0)
			if model.fog_enabled and not model.visible_cells.has(c):
				draw_colored_polygon(Iso.diamond(screen_pos(c),.99),Color(.012,.025,.085,.42 if model.seen.has(c) else .83))
