extends CanvasLayer
const FONT=preload("res://assets/BarlowCondensed_700Bold.ttf")
const BG=Color("#101d2d")
const EDGE=Color("#35516b")
const ACCENT=Color("#51ffeb")
const GOLD=Color("#ffce45")
const TEXT=Color("#dcecf4")
const Battle=preload("res://scripts/battle_model.gd")
var board
var root:Control
var agent_buttons:Array[Button]=[]
var buttons:Dictionary={}
var status_label:Label
var angle_label:Label
var turn_label:Label
var goal:Button
var menu:Button
var details={}
var captions={}
var counters=[]
var icon_nodes={}
var status_panels=[]
var mission_label:Label
var help_panel:PanelContainer
var log_panel:PanelContainer
var target_panel:PanelContainer
var title_label:Label
var target_detail:Label
var target_chance:Label
var target_ap:Label
var dossier:AcceptDialog
var log_label:Label
var power:Button
var cinema:Button

func style(fill:Color,edge:Color=EDGE,border:int=1)->StyleBoxFlat:
	var s=StyleBoxFlat.new();s.bg_color=fill;s.border_color=edge;s.set_border_width_all(border);s.set_corner_radius_all(7)
	s.content_margin_left=10;s.content_margin_right=10;s.content_margin_top=6;s.content_margin_bottom=6;return s

func label(value:String,size:int=18,color:Color=TEXT)->Label:
	var l=Label.new();l.text=value;l.add_theme_font_override("font",FONT);l.add_theme_font_size_override("font_size",size);l.add_theme_color_override("font_color",color);return l

func button(title:String,fn:Callable,width:float=80)->Button:
	var b=Button.new();b.text=title;b.custom_minimum_size=Vector2(width,42);b.focus_mode=Control.FOCUS_NONE
	b.add_theme_font_override("font",FONT);b.add_theme_font_size_override("font_size",17)
	for k in ["font_color","font_hover_color","font_pressed_color"]:b.add_theme_color_override(k,TEXT)
	b.add_theme_stylebox_override("normal",style(BG));b.add_theme_stylebox_override("hover",style(Color("#25445b"),ACCENT));b.add_theme_stylebox_override("pressed",style(Color("#285652"),ACCENT))
	b.add_theme_stylebox_override("disabled",style(Color("#0b1421"),Color("#243548")))
	b.pressed.connect(fn);return b

func panel()->PanelContainer:
	var p=PanelContainer.new();p.add_theme_stylebox_override("panel",style(Color(.035,.069,.12,.95)));return p
func spacer(h:HBoxContainer)->void:
	var g=Control.new();g.mouse_filter=Control.MOUSE_FILTER_IGNORE;g.size_flags_horizontal=Control.SIZE_EXPAND_FILL;h.add_child(g)

const KIT_ICONS=["hook","pistol","knife","kit","drone","shield","charge","bolt"]
const POWER_ICONS=["quake","blood","fort","jaws","mist","flare","rush","howl"]
var icon_cache={}
const ICONS={
 "hook":"M4 20Q1 14 7 15T12 9L17 4M9 4Q13 1 17 4Q21 8 18 13M8 7L9 4L12 5M16 11L18 13L21 11M11 7L15 11",
 "pistol":"M2 5H22V10H11L8 19H3L6 10H2ZM11 10V14H15L16 10M5 6V8M8 6V8",
 "knife":"M3 21L9 15M6 12L12 18M8 13L15 6L22 2L19 10L11 16",
 "drone":"M8 11H16V15H8ZM3 6H8L10 11M21 6H16L14 11M2 9H6M18 9H22M12 16V18M6 21L8 18M18 21L16 18",
 "charge":"M4 8H20V21H4ZM8 8V21M16 8V21M12 8V4H16M17 2L19 4L17 6",
 "bolt":"M14 2L4 14H11L9 22L20 9H13Z",
 "power":"M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9Z",
 "quake":"M12 2V13M7 8L12 13L17 8M2 16H10L8 21M22 16H14L16 21",
 "blood":"M4 14L18 3L15 10M18 3L10 4M4 20L11 14M17 12Q10 22 17 22Q24 22 17 12Z",
 "fort":"M3 4H21V13L12 22L3 13ZM8 5V13L12 17L16 13V5",
 "jaws":"M2 6L21 3L17 9L14 5L10 10L7 6M2 7V17L21 21L17 15L14 19L10 14L7 18",
 "mist":"M2 17H13M4 21H10M5 12Q4 7 9 8Q11 2 15 6M13 14L22 5M15 5H22V12",
 "flare":"M12 2V6M12 18V22M2 12H6M18 12H22M5 5L8 8M16 16L19 19M5 19L8 16M16 8L19 5M12 9L15 12L12 15L9 12Z",
 "rush":"M2 9H10L8 5L21 12L8 19L10 15H2M4 12H13",
 "howl":"M2 10H6L12 4V20L6 14H2ZM15 8Q20 12 15 16M18 4Q26 12 18 20",
 "move":"M4 20L9 15L13 19L20 12M14 12H20V18M4 4H11V11H4Z",
 "hit":"M12 4A8 8 0 1 0 12.01 4M12 1V7M12 17V23M1 12H7M17 12H23M12 12H12.1",
 "kit":"M4 6H20V21H4ZM9 6V3H15V6M8 13H16M12 9V17",
 "reload":"M4 10A8 8 0 1 1 5 17M4 4V10H10",
 "watch":"M2 12Q12 -3 22 12Q12 27 2 12ZM8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12",
 "frag":"M9 6V3H15L20 9M9 6H15V8A7 7 0 1 1 9 8ZM6 13H18M6 17H18M12 9V21",
 "smoke":"M4 18H20M8 14Q1 12 6 8Q6 2 12 5Q17 2 18 8Q24 12 16 14ZM7 21H17",
 "suppress":"M3 5L8 10L13 5M3 12L8 17L13 12M16 5H22M16 12H22M16 19H22",
 "breach":"M5 22V2H19V22M2 12H15M10 7L15 12L10 17",
 "revive":"M9 2H15V9H22V15H15V22H9V15H2V9H9Z",
 "end":"M3 12H19M13 6L19 12L13 18M22 4V20",
 "use":"M4 6H20V20H4ZM4 10H20M9 10V14H15V10",
 "shield":"M12 2L21 6V12Q21 18 12 22Q3 18 3 12V6Z"
}
func vector_icon(key:String)->Texture2D:
	if icon_cache.has(key):return icon_cache[key]
	var im=Image.new()
	var svg='<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24"><path stroke="white" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="'+ICONS[key]+'"/></svg>'
	im.load_svg_from_string(svg)
	icon_cache[key]=ImageTexture.create_from_image(im)
	return icon_cache[key]

func centered(value:String,sz:int,color:Color)->Label:
	var t=label(value,sz,color)
	t.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	t.clip_text=true
	t.mouse_filter=Control.MOUSE_FILTER_IGNORE
	return t

func action(h:HBoxContainer,key:String,title:String,shortcut:String,detail:String,fn:Callable)->void:
	var b=button("",fn,0)
	b.custom_minimum_size=Vector2(82,82)
	b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	b.tooltip_text=title+"  ["+shortcut+"]"
	h.add_child(b);buttons[key]=b
	var box=VBoxContainer.new()
	box.mouse_filter=Control.MOUSE_FILTER_IGNORE
	b.add_child(box);box.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT,Control.PRESET_MODE_MINSIZE,4)
	box.add_theme_constant_override("separation",0)
	box.alignment=BoxContainer.ALIGNMENT_CENTER
	var icon=TextureRect.new();icon.texture=vector_icon(key)
	icon.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	icon.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	icon.custom_minimum_size.y=30;icon.mouse_filter=Control.MOUSE_FILTER_IGNORE
	box.add_child(icon);icon_nodes[key]=icon
	var name_label=centered(title,16,TEXT)
	box.add_child(name_label);captions[key]=name_label
	var note=centered(detail,13,Color("#91acc9"))
	box.add_child(note);details[key]=note
	var badge=centered(shortcut,13,Color("#bed5ee"))
	b.add_child(badge);badge.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT)
	badge.offset_left=-31;badge.offset_right=-4;badge.offset_top=3;badge.offset_bottom=21

func _ready()->void:
	board=get_parent().get_node("Board")
	root=Control.new();add_child(root);root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);root.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var header=HBoxContainer.new();root.add_child(header)
	header.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	header.offset_left=22;header.offset_right=-22;header.offset_top=12;header.offset_bottom=55
	header.mouse_filter=Control.MOUSE_FILTER_IGNORE
	header.add_theme_constant_override("separation",7)
	header.add_child(label("///",32,GOLD));header.add_child(label("ANIMAL",30));header.add_child(label("INSTINCT",30,GOLD))
	mission_label=label("   01   /   NACHTSCHICHT",17,Color("#a1bad0"));header.add_child(mission_label)
	spacer(header)
	menu=button("Menü",board.menu_requested.emit,64);header.add_child(menu)
	for pair in [["TEAM  W",board.team_requested.emit],["Raster  G",toggle_grid],["Musik  M",board.toggle_music],["Log",toggle_log],["?",board.help_requested.emit]]:
		header.add_child(button(pair[0],pair[1],42))
	var info=VBoxContainer.new();root.add_child(info);info.position=Vector2(22,67)
	info.mouse_filter=Control.MOUSE_FILTER_IGNORE
	turn_label=label("",19,ACCENT);info.add_child(turn_label)
	goal=button("Nachtschicht",board.show_goal,245);info.add_child(goal)
	var tools=VBoxContainer.new();root.add_child(tools)
	tools.set_anchors_and_offsets_preset(Control.PRESET_CENTER_RIGHT);tools.offset_left=-94;tools.offset_right=-16;tools.offset_top=-190;tools.offset_bottom=165
	for item in [["+",func():board.zoom_at(1.22,root.size*.5)],["Mitte C",board.fit_map],["Ebene H",board.set_level],["Sicht V",toggle_sight],["−",func():board.zoom_at(1/1.22,root.size*.5)],["−90° A",func():board.rotate_view(-1)],["+90° D",func():board.rotate_view(1)]]:
		tools.add_child(button(item[0],item[1],70))
	angle_label=centered("0°",16,GOLD);tools.add_child(angle_label)
	cinema=button("Film K",board.toggle_cinema,70)
	cinema.tooltip_text="Kampfkamera und Erschütterungen umschalten"
	tools.add_child(cinema)
	log_panel=panel();root.add_child(log_panel);log_panel.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT);log_panel.offset_left=-420;log_panel.offset_right=-112;log_panel.offset_top=72;log_panel.offset_bottom=220
	log_label=label("",16,Color("#acc0d2"));log_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;log_label.custom_minimum_size=Vector2(268,130);log_panel.add_child(log_label)
	log_panel.hide()

	target_panel=panel();root.add_child(target_panel);target_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP);target_panel.offset_left=-180;target_panel.offset_right=180;target_panel.offset_top=89;target_panel.offset_bottom=190
	var t=VBoxContainer.new();target_panel.add_child(t)
	title_label=label("ZIELVORSCHAU",21,GOLD);t.add_child(title_label)
	var trow=HBoxContainer.new();t.add_child(trow)
	target_chance=label("— %",28,ACCENT);trow.add_child(target_chance);spacer(trow);target_ap=label("— AP",27,GOLD);trow.add_child(target_ap)
	target_detail=label("",15);target_detail.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;t.add_child(target_detail)
	# Overlay doesn't intercept world clicks.
	target_panel.mouse_filter=Control.MOUSE_FILTER_IGNORE;trow.mouse_filter=Control.MOUSE_FILTER_IGNORE
	for n in [t,trow,title_label,target_chance,target_ap,target_detail]:n.mouse_filter=Control.MOUSE_FILTER_IGNORE
	target_panel.hide()
	var bottom=VBoxContainer.new();root.add_child(bottom)
	bottom.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	bottom.offset_left=22;bottom.offset_right=-22;bottom.offset_top=-202;bottom.offset_bottom=-6
	bottom.mouse_filter=Control.MOUSE_FILTER_IGNORE
	bottom.add_theme_constant_override("separation",6)
	var team=HBoxContainer.new();team.mouse_filter=Control.MOUSE_FILTER_IGNORE;team.alignment=BoxContainer.ALIGNMENT_CENTER
	team.add_theme_constant_override("separation",8);bottom.add_child(team)
	for i in 4:
		var j=i
		var b=button("",func():board.select_unit(j),213)
		b.custom_minimum_size.y=75
		b.icon=board.actors[i].front;b.expand_icon=true;b.add_theme_constant_override("icon_max_width",58)
		b.alignment=HORIZONTAL_ALIGNMENT_LEFT
		b.add_theme_font_size_override("font_size",15)
		team.add_child(b);agent_buttons.append(b)
	var row=HBoxContainer.new();row.add_theme_constant_override("separation",5);bottom.add_child(row)
	action(row,"move","Bewegen","Esc","Feld wählen",board.cancel_aim)
	action(row,"hit","ZIELEN","Space","Ziel wählen",board.target_or_confirm)
	action(row,"kit","Ausrüstung","Q","",func():board.toggle_mode("kit"))
	action(row,"power","Spezial","T","1 AP",func():board.toggle_mode("power"))
	power=buttons.power
	action(row,"reload","Nachladen","N","1 AP",board.reload_action)
	action(row,"suppress","Unterdrücken","U","1 AP · 1 Mun.",func():board.toggle_mode("suppress"))
	action(row,"watch","Feuerschutz","O","Zug endet",board.watch_action)
	action(row,"frag","Splittergranate","F","",func():board.toggle_mode("frag"))
	action(row,"smoke","Rauchgranate","S","",func():board.toggle_mode("smoke"))
	action(row,"breach","Aufbrechen","B","1 AP",board.breach_action)
	action(row,"revive","Helfen","J","1 AP",board.revive_action)
	action(row,"use","Aufnehmen","X","1 AP",board.interact_action)
	action(row,"end","Zug beenden","E","Nächste Runde",board.end_turn)
	status_label=centered("1–4   Agent wählen       Feld   Bewegen       Rechtsklick   Gegnerprofil       A/D   Drehen       Mausrad   Zoom",15,Color("#c1d9ee"))
	bottom.add_child(status_label)

	dossier=AcceptDialog.new();dossier.title="Syndikat";dossier.min_size=Vector2i(430,220);add_child(dossier)
	board.unit_selected.connect(show_unit);board.state_changed.connect(refresh);board.view_changed.connect(func(angle):angle_label.text="%d°"%angle)
	board.route_changed.connect(func(msg):status_label.text=msg)
	board.preview_changed.connect(show_preview)
	board.dossier_requested.connect(inspect)
	board.help_requested.connect(show_help)
	board.team_requested.connect(show_team)
	board.result_changed.connect(show_result)
	show_unit(0);refresh()

func show_unit(_index:int)->void:
	refresh()

func toggle_sight():
	board.sight_guide=not board.sight_guide
func toggle_grid():
	board.grid=not board.grid
func toggle_log():
	log_panel.visible=not log_panel.visible

func refresh()->void:
	if not is_instance_valid(turn_label) or board.model.units.is_empty():return
	var m=board.model;var u=m.units[board.selected_index]
	var contacts=0
	var left=0
	for i in range(4,m.units.size()):
		if m.units[i].hp>0:
			left+=1
			if m.exposed(i):contacts+=1
	turn_label.text="RUNDE %d    /    %s      ·      %d IN SICHT"%[m.round_no,"DEIN ZUG" if m.phase=="player" else "SYNDIKAT" if m.phase=="enemy" else "SIEG" if m.phase=="victory" else "NIEDERLAGE",contacts]
	menu.disabled=board.working
	cinema.text="Film K" if board.cinematic else "Ruhig K"
	power.visible=m.perk(board.selected_index,"active")>0
	if power.visible:
		var skill=Battle.Roster.SPECIAL[u.kind]
		captions.power.text=skill[0]
		icon_nodes.power.texture=vector_icon(POWER_ICONS[u.kind])
		details.power.text="Verbraucht" if u.spent else "1 AP · einmal"
		power.tooltip_text=skill[0]+"  [T]\n"+skill[1]+" Einmal pro Einsatz."
		power.disabled=board.working or m.phase!="player" or u.hp<=0 or u.ap<=0 or u.spent
	mission_label.text="   0%d   /   %s"%[m.stage+1,Battle.Roster.MISSIONS[m.stage].to_upper()]
	goal.text="01   /   Hafen sichern   ·   %d Wachen"%left
	if m.stage==1:goal.text="02   /   "+("Fluchtzone erreichen" if m.hacked else "RELAY hacken   ·   X")
	if m.stage==2:
		var hp=m.units[8].hp
		goal.text="03   /   Mantis   ·   %d LP   ·   %s"%[hp,"Jagd" if hp>30 else "Duell" if hp>15 else "Raserei"]
	log_label.text="EINSATZPROTOKOLL\n"+"\n".join(m.log.slice(0,6))
	for i in 4:
		var v=m.units[i];var b=agent_buttons[i]
		var ammo="    %d/%d"%[v.ammo,v.clip] if v.weapon>1 else ""
		var flags=("   +%d"%v.barrier if v.barrier else "")+("   Gift" if v.poison else "")+("   Blutung" if v.bleed else "")
		b.icon=board.actors[i].front
		b.text="%d   %s%s\n%s\n%d LP     %d AP%s"%[i+1,v.name.to_upper(),flags,Battle.WEAPONS[v.weapon],v.hp,v.ap,ammo]
		b.tooltip_text=Battle.KITS[v.kit]+" · "+str(v.uses)+" Ladungen"
		b.disabled=board.working or v.hp<=0 or v.ap<=0
		b.add_theme_stylebox_override("normal",style(Color("#353124") if i==board.selected_index else BG,GOLD if i==board.selected_index else EDGE,2 if i==board.selected_index else 1))
	var off=board.working or m.phase!="player" or u.hp<=0 or u.ap<=0
	for key in buttons:buttons[key].disabled=off
	buttons.end.disabled=board.working or m.phase!="player"
	buttons.reload.disabled=off or u.weapon<2 or u.ammo>=u.clip
	buttons.watch.disabled=off or u.weapon<2 or u.ammo<=0 or u.weapon in [7,9]
	buttons.suppress.disabled=off or not m.automatic(board.selected_index) or u.ammo<=0
	buttons.frag.disabled=off or m.frag<=0
	buttons.smoke.disabled=off or m.smoke_count<=0
	buttons.kit.disabled=off or (Battle.KIT_USES[u.kit]>0 and u.uses<=0)
	buttons.hit.disabled=off or (not board.mode.is_empty() and board.marked.is_empty())
	captions.hit.text="ZIELEN" if board.marked.is_empty() else "AUSFÜHREN"
	details.hit.text="Ziel wählen" if board.marked.is_empty() else "Bestätigen"
	icon_nodes.kit.texture=vector_icon(KIT_ICONS[u.kit])
	buttons.kit.tooltip_text=Battle.KITS[u.kit]+"  [Q]"
	captions.kit.text=Battle.KITS[u.kit]
	buttons.suppress.visible=m.automatic(board.selected_index)
	buttons.reload.visible=u.weapon>=2
	buttons.watch.visible=u.weapon>=2 and u.weapon not in [7,9]
	details.kit.text="1 AP · "+(str(u.uses)+" übrig" if Battle.KIT_USES[u.kit]>0 else "frei")
	details.frag.text="1 AP · %d übrig"%m.frag
	details.smoke.text="1 AP · %d übrig"%m.smoke_count
	details.reload.text="%d/%d · 1 AP"%[u.ammo,u.clip] if u.weapon>1 else "Nahkampf"
	var at=m.interactable(board.selected_index)
	buttons.use.visible=at!=Battle.INVALID
	captions.use.text="Hacken" if at==Battle.TERMINAL else "Vorrat"
	details.use.text="0 AP" if at!=Battle.TERMINAL and m.perk(board.selected_index,"loot") else "1 AP"
	buttons.breach.visible=false;buttons.revive.visible=false
	var a=m.at(board.selected_index)
	for d in Battle.DIRS.slice(0,4):
		var adj=a+Vector3i(d.x,d.y,0)
		var door=m.wall_between(a,adj)
		if a.z==0 and door.get("door",false) and not door.open and not door.broken:buttons.breach.visible=true
		var who=m.occupant(adj,true)
		if who>=0 and who<4 and not m.units[who].revived:buttons.revive.visible=true
	for k in buttons:
		var active=k==board.mode or (k=="hit" and not board.marked.is_empty())
		var tint=GOLD if active or k=="hit" else Color("#ff9d88") if k=="frag" else ACCENT
		var bg=Color("#554225") if active or k=="hit" else Color("#125153") if k=="end" else BG
		buttons[k].add_theme_stylebox_override("normal",style(bg,tint if active or k in ["end","hit"] else EDGE))
		icon_nodes[k].modulate=tint
		buttons[k].modulate=Color(.49,.54,.62) if buttons[k].disabled else Color.WHITE

func show_preview(q:Dictionary)->void:
	if board.mode in ["frag","smoke","power"] or board.marked.is_empty() or q.is_empty() or not q.has("chance"):
		target_panel.hide();refresh();return
	target_panel.show()
	title_label.text=q.get("title","ZIELVORSCHAU").to_upper()
	target_chance.text="%d %% %s"%[q.chance,"/ Treffer" if q.get("hits",1)>1 else ""]
	target_ap.text="%d AP"%q.get("cost",1)
	target_detail.text=q.get("weapon","") + (" · %d × %d Schaden · Krit %d %%"%[q.get("hits",1),q.get("damage",0),q.get("crit",0)] if q.has("damage") else "")
	if q.get("armor",0)>0:target_detail.text+=" · Deckung −%d %%"%q.armor
	if q.get("peek",Battle.INVALID)!=Battle.INVALID:target_detail.text+=" · Aus der Deckung"
	refresh()

func popup(title:String,value:String)->void:
	dossier.title=title;dossier.dialog_text=value;dossier.popup_centered()
func inspect(index:int)->void:
	if index<4 or not board.model.exposed(index):return
	var u=board.model.units[index]
	var detail="Sprung · Reflexsprung · Kreuzfeuer · Klingensturm\nDie rote Zone vor dem nächsten Zug verlassen."
	if u.kind!=11:
		var profile=Battle.Roster.library().profiles[u.kind-4]
		detail="%s   /   %s\n%s\n\n%s\n%s\n\nTipp   /   %s"%[profile.role,profile.passive,profile.trait,profile.skill,profile.rule,profile.counter]
	popup("GEGNERPROFIL · "+str(u.name),"%s   /   %d von %d LP   /   Abklingzeit %d\n\n%s"%[Battle.WEAPONS[u.weapon],u.hp,u.max_hp,maxi(0,u.ready-board.model.round_no),detail])
func show_team()->void:
	var lines=[]
	for i in 4:
		var u=board.model.units[i];lines.append("%s · %s / %s · %d LP, %d AP"%[u.name,Battle.WEAPONS[u.weapon],Battle.KITS[u.kit],u.hp,u.ap])
		if board.roster.size()==4:
			var titles=[]
			for id in board.roster[i].perks:titles.append(Battle.Roster.library().rules[id][0])
			lines.append("   "+" · ".join(titles))
	popup("TEAM · AUSRÜSTUNG", "\n".join(lines))
func show_help()->void:
	popup("STEUERUNG 0.8.1","Linksklick: auswählen, laufen, Ziel erfassen und bestätigen.\nLinke Maustaste ziehen: Kamera verschieben. Rechtsklick/I: Feindprofil.\nA/D: drehen · C: Übersicht · Mausrad: Zoom · H: Ebene · K: Kampfkamera\n1–4: Agenten · W: Team · V: Sicht · G: Raster · M: Musik\nF/S: Granaten · Q: Ausrüstung · T: Aktiver Perk · O: Feuerschutz · U: Unterdrücken\nN: Nachladen · B: Tür · J: Wiederbeleben · E: Zug beenden · R: Reset\nLeertaste: Ziel wählen / bestätigen · Esc: abbrechen.")
func show_result(result:String)->void:
	if result.is_empty() or board.roster.size()==4:return
	popup("MISSION "+("GESCHAFFT" if result=="victory" else "GESCHEITERT"),"Alle Wachen ausgeschaltet." if result=="victory" else "Die Agenten sind ausgefallen. R startet erneut.")
