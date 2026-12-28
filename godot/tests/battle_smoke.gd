extends SceneTree
const Battle=preload("res://scripts/battle_model.gd")
const Iso=preload("res://scripts/iso.gd")
const Art=preload("res://scripts/visual_assets.gd")
var checked=0
func check(condition:bool,description:String)->void:
	checked+=1
	if not condition:
		push_error("FAIL "+description)
		quit(1)
		assert(condition)
func _initialize()->void:
	call_deferred("run")
func run()->void:
	Engine.time_scale=10
	var m=Battle.new();m.load_terminal();m.fog_enabled=false;m.refresh_visibility()
	check(m.size==20,"20×20")
	check(m.units.size()==10,"10 units")
	check(m.roofs.size()>20 and m.ladders.size()>10,"original roofs and ladders")
	for i in 4:
		var u=m.units[i]
		var paths=m.paths(i,2*u.pace)
		check(paths.size()>10,"reachable paths")
		for c in paths:
			var prev=m.at(i)
			for step in paths[c]:
				check(m.can_step(prev,step,i),"valid world step");prev=step
	for t in 4:
		for x in 20:
			for y in 20:check(Iso.unproject(Iso.project(Vector2(x,y),20,t),20,t).is_equal_approx(Vector2(x,y)),"projection")
	for kind in 8:
		for back in [false,true]:
			for action in ["aim","attack","climb"]:
				var frame=Art.action_frame(kind,back,action,0)
				check(Art.texture(frame.page)!=null,"action loaded")
	var scene=load("res://scenes/terminal.tscn").instantiate();root.add_child(scene)
	await process_frame
	var board=scene.get_node("Board");check(board.actors.size()==10,"actors")
	board.model.fog_enabled=false;board.refresh_all()
	var state=board.model.units.duplicate(true)
	var cursor=Vector2(374,435)
	var anchor=board.get_canvas_transform().affine_inverse()*cursor
	board.zoom_at(1.3,cursor)
	check(anchor.distance_to(board.get_canvas_transform().affine_inverse()*cursor)<.01,"zoom anchor")
	var center=board.camera.position
	for i in 4:board.rotate_view(1)
	check(board.model.units==state,"camera preserves world")
	check(board.turn==0,"four rotations")
	check(center.is_equal_approx(board.camera.position),"four rotations preserve focus")
	var start=board.model.at(0)
	var choices=board.model.neighbors(start,0)
	check(not choices.is_empty(),"walk exists")
	var target=choices[0]
	check(board.model.move_plan(0,target).cost==1,"one AP")
	await board.walk([target])
	check(board.model.at(0)==target and board.model.units[0].ap==1,"real walk cost")
	check(board.actors[0].world_cell.is_equal_approx(Vector2(target.x,target.y)),"render position")
	check(board.actors[0].current_frame()==Art.actor_frame(0,false,false,floori(board.actors[0].idle_phase*4)),"original idle front")
	board.select_unit(2)
	# Install a close valid target for deterministic actual ranged attack.
	var gunner=board.model.at(2)
	var enemy=board.model.neighbors(gunner,2)[0]
	board.model.units[4].cell=Vector2i(enemy.x,enemy.y);board.model.units[4].level=enemy.z
	board.model.units[4].hp=7;board.model.units[4].waiting=false
	board.model.units[2].ap=2;board.model.units[2].ammo=2
	board.model.rng.seed=1234
	board.refresh_all()
	var q=board.model.attack_plan(2,4)
	check(not q.has("error") and q.chance>0 and q.cost==2,"ranged preview original AP")
	board.target_or_confirm()
	check(board.marked.get("target",-1)==4,"Space selects nearest legal target")
	check(not board.marked.is_empty(),"first click marks only")
	check(board.model.units[2].ammo==2,"mark doesn't fire")
	await board.confirm_action()
	check(board.model.units[2].ammo==1 and board.model.units[2].ap==0,"confirm consumes ammo and AP")
	check(board.marked.is_empty() and not board.working,"attack completes")
	check(board.selected_index==0,"auto-select after firing")
	board.model.units[2].ap=2;board.select_unit(2);await board.reload_action()
	check(board.model.units[2].ammo==2 and board.model.units[2].ap==1,"reload")
	board.watch_action();check(board.model.units[2].watch and board.model.units[2].ap==0,"watch uses remaining AP")
	board.select_unit(3)
	var before_frag=board.model.frag
	var c=board.model.at(3)
	board.toggle_mode("frag")
	board.command({"cell":c,"target":3,"prop":-1})
	check(not board.marked.is_empty(),"grenade first click")
	check(not scene.get_node("HUD").target_panel.visible,"grenade preview leaves field clear")
	await board.confirm_action()
	check(board.model.frag==before_frag-1,"grenade consumes shared stock")
	board.set_level();check(board.ground_view,"H ground view")
	board.set_level()
	var round_before=board.model.round_no
	await board.end_turn()
	check(board.model.phase in ["player","victory","defeat"],"enemy phase completes")
	check(board.model.round_no>round_before or board.model.phase!="player","next round")
	board.reset()
	check(board.model.units[0].ap==2 and board.model.frag==1,"reset clean")
	print("PASS: ",checked," assertions, including real actions & enemy phase.")
	quit()
