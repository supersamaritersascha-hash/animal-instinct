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
var district="dock"
func location_title():
	if stage==2:return "The Greenhouse"
	if stage==1:return "Vergnügungsviertel"
	return Battle.Blocks.NAMES.get(district,"Hafen")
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
	get_window().title="Animal Instinct — Godot Tactical Port 13"
	# Menu stays active while the battlefield is disabled.
	board.music.reparent(self)
	if not board.music.playing:board.music.play()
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
	b.mouse_entered.connect(func():
		if not b.disabled:board.feedback("hover"))
	b.pressed.connect(func():board.feedback("click"))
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
	music_control=button(h,music_title(),menu_music,102)
	music_control.add_theme_font_size_override("font_size",15)
	music_control.custom_minimum_size.y=30
	text(body,title,35)
	text(body,subtitle,18,BLUE,true)
	body.add_child(HSeparator.new())

func home():
	flow="home";resume_game=false;stage=0
	panel("GREEN VENOM","Drei Einsätze. Vier Agenten. Wechselnde Einsatzorte.",820)
	var h=row(body)
	picture(h,Art.texture("pibbles.webp"),305,310)
	var col=VBoxContainer.new();col.size_flags_horizontal=Control.SIZE_EXPAND_FILL;h.add_child(col)
	col.add_theme_constant_override("separation",10)
	text(col,"EINSATZZENTRALE",17,GOLD)
	button(col,"Kampagne starten   /   Zufallsort",new_team.bind(0,"random"),210,true)
	var old=read_save()
	if not old.is_empty():
		button(col,"Fortsetzen   /   "+(Battle.Blocks.NAMES.get(old.get("district","dock"),"Hafen") if old.stage==0 else Roster.MISSIONS[old.stage]),restore)
	text(col,"DIREKTEINSTIEG",16,BLUE)
	var first=row(col)
	for key in ["dock","hall","park"]:
		button(first,Battle.Blocks.NAMES[key],new_team.bind(0,key),116)
	button(col,"02    Vergnügungsviertel",new_team.bind(1))
	button(col,"03    The Greenhouse  /  Mantis",new_team.bind(2))
	text(body,"Ein neuer Durchlauf ersetzt den Kontrollpunkt erst beim Bestätigen des Teams.",15,BLUE,true)

func new_team(mission:int,place:String="dock"):
	district=["dock","hall","park"].pick_random() if place=="random" else place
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

	# Preserve locked choices and keep an active option in the opening draft.
	if crew[0].perks.is_empty():
		var order=range(4)
		order.shuffle()
		var count=0
		for i in order:
			if locks[i]:continue
			if offers[i][0]>=Roster.FIRST_ACTIVE:count+=1
		for i in order:
			if count>=2:break
			if not locks[i] and offers[i][0]<Roster.FIRST_ACTIVE:
				offers[i][0]=Roster.FIRST_ACTIVE+crew[i].kind
				count+=1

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

const PATH_COLORS=[Color("#70eadc"),Color("#ffcb68"),Color("#aeb6ff")]
const BRANCH=["SPEZIES","PRIMÄR","SEKUNDÄR"]

func medallion(card:Control,tex:Texture2D,chosen:int):
	var disk=Control.new()
	card.add_child(disk)
	disk.name="Portrait"
	disk.mouse_filter=Control.MOUSE_FILTER_IGNORE
	disk.position=Vector2(70,132)
	disk.size=Vector2(140,140)
	disk.draw.connect(func():
		var center=Vector2(70,70)
		var points=PackedVector2Array()
		var uv=PackedVector2Array()
		for j in 80:
			var dir=Vector2.from_angle(j*TAU/80)
			points.append(center+dir*62)
			uv.append(Vector2(.5,.41)+dir*.403)
		disk.draw_circle(center,66,Color("#162e43"))
		disk.draw_colored_polygon(points,Color.WHITE,uv,tex)
		for j in 3:
			var a=[-PI/2,PI*.79,PI*.21][j]
			var col=PATH_COLORS[j]
			disk.draw_arc(center,68,a-.88,a+.88,36,Color(col,1.0 if chosen==j else .52),4 if chosen==j else 2,true)
			disk.draw_line(center+Vector2.from_angle(a)*69,center+Vector2.from_angle(a)*(79 if j==0 else 109),col,2,true)
	)

func agent_card(parent:HBoxContainer,i:int,initial:bool):
	var u=crew[i]
	var card=Panel.new()
	card.name="Agent%d"%i
	card.custom_minimum_size=Vector2(280,421)
	card.add_theme_stylebox_override("panel",hud.style(Color("#0c2032"),TEAL if picks[i]>=0 else Color("#294560")))
	parent.add_child(card)
	var nameplate=text(card,Roster.NAMES[u.kind]+"   /   "+Roster.ANIMALS[u.kind],20,WHITE)
	nameplate.position=Vector2(12,9)
	var lock
	if initial:
		lock=button(card,"Fixiert" if locks[i] else "Fixieren",toggle_lock.bind(i),76,locks[i])
		lock.custom_minimum_size.y=30
		lock.add_theme_font_size_override("font_size",14)
	else:
		var names=[]
		for id in u.perks:names.append(Roster.library().rules[id][0])
		lock=text(card,"%d erlernt"%u.perks.size(),15,TEAL)
		lock.mouse_filter=Control.MOUSE_FILTER_STOP
		lock.tooltip_text=" · ".join(names)
	lock.position=Vector2(193,7)
	var equipment=text(card,Battle.WEAPONS[u.weapon]+"   ·   "+Battle.KITS[u.kit],16,BLUE)
	equipment.position=Vector2(12,37)
	var chosen=offers[i].find(picks[i])
	medallion(card,portrait(u.kind),chosen)
	var detail=text(card,"",17,WHITE,true)
	detail.name="Effect"
	detail.position=Vector2(12,352)
	detail.size=Vector2(256,59)
	detail.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	detail.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
	var rest=Roster.library().rules[picks[i]][1] if chosen>=0 else ""
	detail.text=rest
	for j in 3:
		var id=offers[i][j]
		var skill=Roster.library().rules[id]
		var active=chosen==j
		var col=PATH_COLORS[j]
		var b=button(card,"",pick_perk.bind(i,id),168 if j==0 else 130)
		b.name="Perk%d"%j
		b.custom_minimum_size.y=57 if j==0 else 67
		b.size=b.custom_minimum_size
		b.position=[Vector2(56,65),Vector2(7,279),Vector2(143,279)][j]
		b.add_theme_stylebox_override("normal",hud.style(Color("#102235").lerp(col,.16 if active else .025),col if active else Color("#3d566e"),2 if active else 1))
		b.add_theme_stylebox_override("hover",hud.style(Color("#142940").lerp(col,.22),col,2))
		var tag=text(b,("✓  " if active else "")+("AKTIV   /   1 AP   ·   1×" if id>=Roster.FIRST_ACTIVE else BRANCH[j]),13,col)
		tag.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
		tag.position=Vector2(0,4)
		tag.size.x=b.size.x
		var title=text(b,skill[0],17,WHITE)
		while title.get_combined_minimum_size().x>b.size.x-6 and title.get_theme_font_size("font_size")>12:
			title.add_theme_font_size_override("font_size",title.get_theme_font_size("font_size")-1)
		title.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
		title.position=Vector2(0,22)
		title.size=Vector2(b.size.x,b.size.y-26)
		title.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
		for label in [tag,title]:label.mouse_filter=Control.MOUSE_FILTER_IGNORE
		b.mouse_entered.connect(func():detail.text=skill[1];detail.add_theme_color_override("font_color",col))
		b.mouse_exited.connect(func():detail.text=rest;detail.add_theme_color_override("font_color",WHITE))

func draft():
	var level=crew[0].perks.size()+1
	var initial=flow=="draft"
	panel("REKRUTIERUNG" if initial else "IM VAN   /   STUFE %d"%level,
		"Wähle je einen Perk. Fahre für Details mit der Maus darüber. Fixierte Agenten behalten Ausrüstung und Auswahl." if initial else "Das Team wird vor dem nächsten Einsatz vollständig geheilt. Wähle je einen neuen Perk.",1150)
	var lineup=row(body)
	lineup.add_theme_constant_override("separation",10)
	for i in 4:agent_card(lineup,i,initial)
	var footer=row(body)
	if initial:
		button(footer,"Zurück",home)
		button(footer,"Neu würfeln",reroll)
		button(footer,"Probelauf   "+("AN" if assist else "AUS"),toggle_assist,144,assist).tooltip_text="3 AP pro Runde und 3 zusätzliche Schildpunkte zum Start"
		text(footer,"0%d  /  %s"%[stage+1,location_title()],16,BLUE)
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
		text(footer,"Nächster Einsatz   /   "+location_title(),17,BLUE)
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
	panel("0%d   /   %s"%[stage+1,location_title().to_upper()],"VERSCHLÜSSELTE VERBINDUNG     •     MR. PIBBLES",883)
	var h=row(body)
	picture(h,Art.texture("pibbles.webp"),270,270)
	var feed=VBoxContainer.new();feed.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	feed.add_theme_constant_override("separation",12);h.add_child(feed)
	typewriter=create_tween()
	var script_lines=Roster.library().messages[stage]
	if stage==0 and district=="hall":script_lines=["Die Nachtschicht ist abgemeldet. Trotzdem läuft die Sortieranlage.","Sechs Wachen sichern die Fracht. Zwischen den Regalen haben sie lange Schussbahnen.","Säubert die Halle. Die Lieferlisten führen uns mitten ins Vergnügungsviertel."]
	if stage==0 and district=="park":script_lines=["Der Park ist seit Mitternacht geschlossen. Nur unsere sechs Freunde halten sich nicht daran.","Sie nutzen die Wege als Übergabepunkt. Bleibt zwischen den Bäumen und achtet auf die Flanken.","Schaltet die Wachen aus. Ich will wissen, wer die Ware im Viertel abholt."]
	for line in script_lines:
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
	board.deploy(stage,crew,code,assist,district)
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
		"%s   /   Runde %d   /   %d von 4 einsatzbereit   /   %d Vorräte geborgen"%[location_title(),m.round_no,alive,2-m.caches.size()],780)
	for line in m.log.slice(0,6):text(body,line,17,BLUE)
	if win and stage<2:
		button(body,"Zum Van   /   Stufenaufstieg",promote,205,true)
	elif not win:button(body,"Erneut versuchen",brief,205,true)
	else:text(body,"Mantis ist ausgeschaltet. Die Verbindung zu Mr. Pibbles bricht ab.",20,GOLD,true)
	button(body,"Einsatzzentrale",home)

func promote():
	if last_result!="victory" or stage>=2:return
	stage+=1;district="dock";code=randi_range(1,999999)
	flow="promote";step_goal=1+2*stage
	roll();save();draft()

func save():
	save_error=true
	var tmp=save_path+".tmp"
	var file=FileAccess.open(tmp,FileAccess.WRITE)
	if not file:return
	file.store_var({"version":1,"district":district,"crew":crew,"stage":stage,"code":code,"assist":assist,"flow":flow,"offers":offers,"picks":picks})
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
	if data.get("district","classic") not in ["classic","dock","hall","park"]:return {}
	if not data.get("stage") in range(3) or data.get("flow") not in ["brief","promote"]:return {}
	if not data.get("code") is int or not data.get("assist") is bool:return {}
	if not data.get("offers") is Array or not data.get("picks") is Array:return {}
	if data.flow=="promote":
		if data.offers.size()!=4 or data.picks.size()!=4:return {}
		for i in 4:
			if not data.offers[i] is Array or data.offers[i].size()!=3:return {}
			for id in data.offers[i]:
				if id not in range(Roster.FIRST_ACTIVE) and id!=Roster.FIRST_ACTIVE+data.crew[i].kind:return {}
			if data.picks[i]!=-1 and data.picks[i] not in data.offers[i]:return {}
	return data

func restore():
	var data=read_save()
	if data.is_empty():return
	district=data.get("district","classic")
	crew=data.crew;stage=data.stage;assist=data.assist;code=data.code
	offers=data.offers;picks=data.picks;flow=data.flow;step_goal=1+2*stage
	if flow=="brief":brief()
	else:draft()

var music_control:Button
func music_title()->String:
	return "Musik "+("an" if board.music_on else "aus")+"  M"
func menu_music():
	board.toggle_music()
	if is_instance_valid(music_control):music_control.text=music_title()

func _unhandled_key_input(event):
	if not event.pressed or event.echo:return
	if flow!="battle" and event.keycode==KEY_M:
		menu_music()
		get_viewport().set_input_as_handled()
		return
	if event.keycode==KEY_ESCAPE:
		if flow=="pause":resume_battle()
		elif flow=="draft":home()
	elif flow=="brief" and event.keycode==KEY_SPACE:reveal()
