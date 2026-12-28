extends Node
## A checkpoint is a deployable squad or a pending set of choices.
## The mission itself is restarted from the last briefing.
const Roster=preload("res://scripts/roster.gd")
const Battle=preload("res://scripts/battle_model.gd")
const Art=preload("res://scripts/visual_assets.gd")
const TEAL=Color("#62fae2")
const GOLD=Color("#ffce57")
const WHITE=Color("#eef7ff")
const BLUE=Color("#9dbbd2")
const PATH="user://green-venom.save"
@onready var board=$Terminal/Board
@onready var hud=$Terminal/HUD
@onready var comms=$Comms
var screen:Control
var body:VBoxContainer
var stage=0
var crew=[]
var offers=[]
var picks=[]
var locks=[false,false,false,false]
var assist=false
var code=1
var flow="home"
var resume_game=false
var confirm:Button
var typewriter:Tween
var lines=[]
var save_path=PATH
var last_result=""
var step_goal=1
var save_error=false

func _ready():
	board.menu_requested.connect(pause_menu)
	board.result_changed.connect(result)
	home()

func text(parent:Node,value:String,size:int=18,color:Color=WHITE,wrap:bool=false)->Label:
	var t=hud.label(value,size,color)
	if wrap:t.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
	parent.add_child(t)
	return t

func row(parent:Node)->HBoxContainer:
	var h=HBoxContainer.new()
	h.add_theme_constant_override("separation",10)
	parent.add_child(h)
	return h

func button(parent:Node,title:String,handler:Callable,width:int=130,primary:bool=false)->Button:
	var b=hud.button(title,handler,width)
	if primary:
		b.add_theme_stylebox_override("normal",hud.style(Color("#164945"),TEAL,2))
		b.add_theme_color_override("font_color",TEAL)
	parent.add_child(b)
	return b

func picture(parent:Node,texture:Texture2D,w:int,h:int)->TextureRect:
	var img=TextureRect.new()
	img.texture=texture
	img.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	img.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	img.custom_minimum_size=Vector2(w,h)
	parent.add_child(img)
	return img

func portrait(id:int)->Texture2D:
	return load("res://assets/actors/mammal_%d_front.png"%id)

func clear():
	if typewriter and typewriter.is_valid():typewriter.kill()
	if is_instance_valid(screen):
		comms.remove_child(screen)
		screen.queue_free()
	screen=null
	lines=[]

func panel(title:String,subtitle:String,width:int=1100):
	clear()
	board.process_mode=Node.PROCESS_MODE_DISABLED
	board.press_active=false;board.dragged=false
	hud.visible=false
	screen=ColorRect.new();screen.color=Color("#040c1bce")
	comms.add_child(screen);screen.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var center=CenterContainer.new();screen.add_child(center)
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var frame=hud.panel()
	center.add_child(frame)
	var skin=hud.style(Color("#09182bf9"),Color("#486884"))
	skin.content_margin_left=22;skin.content_margin_right=22;skin.content_margin_top=20;skin.content_margin_bottom=20
	skin.border_width_top=3;skin.border_color=Color("#3ba6a2")
	frame.add_theme_stylebox_override("panel",skin)
	body=VBoxContainer.new();body.custom_minimum_size.x=width
	frame.add_child(body);body.add_theme_constant_override("separation",10)
	var h=row(body)
	text(h,"///  ANIMAL",21,WHITE);text(h,"INSTINCT",21,GOLD)
	hud.spacer(h);text(h,"OPERATION   /   GREEN VENOM      +      0%d   /   03"%(stage+1),16,TEAL)
	text(body,title,35)
	text(body,subtitle,18,BLUE,true)
	body.add_child(HSeparator.new())

func home():
	flow="home";resume_game=false;stage=0
	panel("GREEN VENOM","Drei Einsätze. Vier Agenten. Ein Anruf aus dem Hafen.",820)
	var h=row(body)
	picture(h,Art.texture("pibbles.webp"),305,310)
	var col=VBoxContainer.new();col.size_flags_horizontal=Control.SIZE_EXPAND_FILL;h.add_child(col)
	col.add_theme_constant_override("separation",10)
	text(col,"EINSATZZENTRALE",17,GOLD)
	button(col,"Kampagne starten",new_team.bind(0),210,true)
	var old=read_save()
	if not old.is_empty():
		button(col,"Fortsetzen   /   "+Roster.MISSIONS[old.stage],restore)
	text(col,"DIREKTEINSTIEG",16,BLUE)
	for i in 3:button(col,"0%d    %s"%( [i+1,Roster.MISSIONS[i]] ),new_team.bind(i))
	text(body,"Ein neuer Durchlauf ersetzt den Kontrollpunkt erst beim Bestätigen des Teams.",15,BLUE,true)

func new_team(mission:int):
	stage=mission;step_goal=1+2*stage
	assist=false;locks=[false,false,false,false]
	code=randi_range(1,999999)
	crew=Roster.recruit()
	roll()
	flow="draft"
	draft()

func roll():
	offers=[];picks=[]
	for u in crew:
		offers.append(Roster.offers(u))
		picks.append(-1)

func reroll():
	var old=offers.duplicate(true);var before=picks.duplicate()
	var kept=[]
	for i in 4:kept.append(crew[i] if locks[i] else null)
	crew=Roster.recruit(kept)
	roll()
	for i in 4:
		if locks[i]:offers[i]=old[i];picks[i]=before[i]
	draft()

func toggle_lock(i:int):
	locks[i]=not locks[i];draft()

func pick_perk(i:int,id:int):
	if id not in offers[i]:return
	picks[i]=id
	if flow=="promote":save()
	draft()

func toggle_assist():
	assist=not assist;draft()

func draft():
	var level=crew[0].perks.size()+1
	var initial=flow=="draft"
	panel("REKRUTIERUNG" if initial else "IM VAN   /   STUFE %d"%level,
		"Wähle pro Agent einen Perk. Fixierte Agenten behalten beim Würfeln ihre Ausrüstung und ihre Auswahl." if initial else "Das Team wird vor dem nächsten Einsatz vollständig geheilt. Wähle je einen neuen Perk.",1150)
	var head=row(body)
	text(head,"AGENT   /   STUFE %d"%level,16,BLUE).custom_minimum_size.x=248
	for title in ["SPEZIES","PRIMÄRWAFFE","SEKUNDÄRAUSRÜSTUNG"]:
		text(head,title,16,TEAL).custom_minimum_size.x=280
	for i in 4:
		var u=crew[i];var r=row(body)
		var info=row(r);info.custom_minimum_size.x=248
		picture(info,portrait(u.kind),66,75)
		var col=VBoxContainer.new();info.add_child(col)
		text(col,Roster.NAMES[u.kind]+"  /  "+Roster.ANIMALS[u.kind],17,GOLD)
		text(col,Battle.WEAPONS[u.weapon],15)
		text(col,Battle.KITS[u.kit],15,BLUE)
		if initial:
			var lock=button(col,"Fixiert" if locks[i] else "Fixieren",toggle_lock.bind(i),108,locks[i])
			lock.custom_minimum_size.y=26;lock.add_theme_font_size_override("font_size",13)
		else:
			var names=[]
			for id in u.perks:names.append(Roster.library().rules[id][0])
			var history=text(col,"%d erlernt"%u.perks.size(),14,TEAL)
			history.mouse_filter=Control.MOUSE_FILTER_STOP;history.tooltip_text=" · ".join(names)
		for id in offers[i]:
			var skill=Roster.library().rules[id]
			var b=button(r,"",pick_perk.bind(i,id),280,picks[i]==id)
			b.custom_minimum_size.y=91
			b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
			var fields=VBoxContainer.new()
			b.add_child(fields);fields.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT,Control.PRESET_MODE_MINSIZE,10)
			fields.mouse_filter=Control.MOUSE_FILTER_IGNORE
			text(fields,("✓   " if picks[i]==id else "")+skill[0],18,TEAL if picks[i]==id else GOLD)
			text(fields,skill[1],16,WHITE,true)
	var footer=row(body)
	if initial:
		button(footer,"Zurück",home)
		button(footer,"Neu würfeln",reroll)
		button(footer,"Probelauf   "+("AN" if assist else "AUS"),toggle_assist,144,assist).tooltip_text="3 AP pro Runde und 3 zusätzliche Schildpunkte zum Start"
		text(footer,"0%d  /  %s"%[stage+1,Roster.MISSIONS[stage]],16,BLUE)
		text(footer,"Karte",16,BLUE)
		var field=LineEdit.new()
		field.name="Kartencode"
		field.max_length=6
		field.custom_minimum_size.x=96
		field.text="%06d"%code
		field.tooltip_text="1 bis 999999 · Gleicher Code erzeugt dieselbe Karte und Gegneraufstellung."
		field.text_changed.connect(func(value):
			var valid=value.is_valid_int() and int(value)>0
			if valid:code=int(value)
			field.add_theme_color_override("font_color",WHITE if valid else Color("#ff7068"))
			confirm.disabled=not valid or -1 in picks)
		footer.add_child(field)
	else:
		text(footer,"Nächster Einsatz   /   "+Roster.MISSIONS[stage],17,BLUE)
	hud.spacer(footer)
	confirm=button(footer,"Weiter   /   %d von 4"%(4-picks.count(-1)),advance,192,true)
	confirm.disabled=-1 in picks
	if initial and stage>0:text(body,"Die übersprungenen Stufen nach Stufe 1 werden zufällig ergänzt.",15,BLUE)

func advance():
	if -1 in picks:return
	for i in 4:
		if picks[i] not in offers[i]:return
	for i in 4:
		var u=crew[i]
		u.perks.append(picks[i])
		if flow=="draft":
			while u.perks.size()<step_goal:u.perks.append(Roster.offers(u).pick_random())
	if crew[0].perks.size()<step_goal:
		var previous=offers
		roll()
		for i in 4:offers[i]=Roster.offers(crew[i],previous[i])
		save();draft()
	else:
		flow="brief";offers=[];picks=[];save();brief()

func brief():
	flow="brief"
	panel("0%d   /   %s"%[stage+1,Roster.MISSIONS[stage].to_upper()],"VERSCHLÜSSELTE VERBINDUNG     •     MR. PIBBLES",883)
	var h=row(body)
	picture(h,Art.texture("pibbles.webp"),270,270)
	var feed=VBoxContainer.new();feed.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	feed.add_theme_constant_override("separation",12);h.add_child(feed)
	typewriter=create_tween()
	for line in Roster.library().messages[stage]:
		var l=text(feed,line,20,WHITE,true);l.visible_characters=0;lines.append(l)
		typewriter.tween_property(l,"visible_characters",line.length(),line.length()*.023)
		typewriter.tween_interval(.18)
	text(body,Roster.GOALS[stage],20,TEAL,true)
	var footer=row(body)
	button(footer,"Alles anzeigen",reveal)
	text(footer,"Kartencode   %06d   /   %s"%[code,"Probelauf" if assist else "Standard"],16,BLUE)
	hud.spacer(footer)
	button(footer,"Einsatz beginnen",launch,196,true)
	if save_error:text(body,"Kontrollpunkt konnte nicht gespeichert werden.",17,GOLD)

func reveal():
	if typewriter:typewriter.kill()
	for l in lines:l.visible_characters=-1

func launch():
	clear();flow="battle";last_result=""
	board.process_mode=Node.PROCESS_MODE_INHERIT
	hud.visible=true
	board.deploy(stage,crew,code,assist)
	board.focus_selected()

func pause_menu():
	if flow!="battle" or board.working:return
	flow="pause"
	panel("EINSATZ PAUSIERT","Der Kontrollpunkt lädt den Missionsbeginn mit deinem Team. Ein laufender Zug wird nicht gespeichert.",695)
	button(body,"Zurück ins Gefecht",resume_battle,180,true)
	button(body,"Einsatz neu starten",brief)
	button(body,"Einsatzzentrale",home)

func resume_battle():
	flow="battle";clear();board.process_mode=Node.PROCESS_MODE_INHERIT;hud.visible=true

func result(value:String):
	if value.is_empty() or flow!="battle":return
	last_result=value;flow="report"
	var win=value=="victory"
	var m=board.model
	var alive=m.units.slice(0,4).filter(func(u):return u.hp>0).size()
	panel("GREEN VENOM   /   SIEG" if win and stage==2 else "EINSATZ GESICHERT" if win else "TEAM AUSGEFALLEN",
		"%s   /   Runde %d   /   %d von 4 einsatzbereit   /   %d Vorräte geborgen"%[Roster.MISSIONS[stage],m.round_no,alive,2-m.caches.size()],780)
	for line in m.log.slice(0,6):text(body,line,17,BLUE)
	if win and stage<2:
		button(body,"Zum Van   /   Stufenaufstieg",promote,205,true)
	elif not win:button(body,"Erneut versuchen",brief,205,true)
	else:text(body,"Mantis ist ausgeschaltet. Die Verbindung zu Mr. Pibbles bricht ab.",20,GOLD,true)
	button(body,"Einsatzzentrale",home)

func promote():
	if last_result!="victory" or stage>=2:return
	stage+=1;code=randi_range(1,999999)
	flow="promote";step_goal=1+2*stage
	roll();save();draft()

func save():
	save_error=true
	var tmp=save_path+".tmp"
	var file=FileAccess.open(tmp,FileAccess.WRITE)
	if not file:return
	file.store_var({"version":1,"crew":crew,"stage":stage,"code":code,"assist":assist,"flow":flow,"offers":offers,"picks":picks})
	file.flush()
	if file.get_error()!=OK:return
	file.close()
	save_error=DirAccess.rename_absolute(ProjectSettings.globalize_path(tmp),ProjectSettings.globalize_path(save_path))!=OK

func read_save()->Dictionary:
	if not FileAccess.file_exists(save_path):return {}
	var file=FileAccess.open(save_path,FileAccess.READ)
	if not file or file.get_length()>100000:return {}
	var data=file.get_var(false)
	if not data is Dictionary or data.get("version")!=1 or not data.get("crew") is Array or not Roster.valid(data.crew):return {}
	if not data.get("stage") in range(3) or data.get("flow") not in ["brief","promote"]:return {}
	if not data.get("code") is int or not data.get("assist") is bool:return {}
	if not data.get("offers") is Array or not data.get("picks") is Array:return {}
	if data.flow=="promote":
		if data.offers.size()!=4 or data.picks.size()!=4:return {}
		for i in 4:
			if not data.offers[i] is Array or data.offers[i].size()!=3:return {}
			for id in data.offers[i]:
				if id not in range(182):return {}
			if data.picks[i]!=-1 and data.picks[i] not in data.offers[i]:return {}
	return data

func restore():
	var data=read_save()
	if data.is_empty():return
	crew=data.crew;stage=data.stage;assist=data.assist;code=data.code
	offers=data.offers;picks=data.picks;flow=data.flow;step_goal=1+2*stage
	if flow=="brief":brief()
	else:draft()

func _unhandled_key_input(event):
	if not event.pressed or event.echo:return
	if event.keycode==KEY_ESCAPE:
		if flow=="pause":resume_battle()
		elif flow=="draft":home()
	elif flow=="brief" and event.keycode==KEY_SPACE:reveal()
