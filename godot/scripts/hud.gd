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
var actor_text:Label
var weapon_text:Label
var stats:Label
var inventory:Label
var portrait:TextureRect
var target_panel:PanelContainer
var title_label:Label
var target_detail:Label
var target_chance:Label
var target_ap:Label
var dossier:AcceptDialog
var log_label:Label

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
	var g=Control.new();g.size_flags_horizontal=Control.SIZE_EXPAND_FILL;h.add_child(g)

func action(h:HBoxContainer,key:String,title:String,fn:Callable,w:float=75)->void:
	var b=button(title,fn,w);h.add_child(b);buttons[key]=b

func _ready()->void:
	board=get_parent().get_node("Board")
	root=Control.new();add_child(root);root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);root.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var header=panel();root.add_child(header);header.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE);header.offset_left=14;header.offset_right=-14;header.offset_top=10;header.offset_bottom=76
	var h=HBoxContainer.new();h.add_theme_constant_override("separation",7);header.add_child(h)
	var brand=VBoxContainer.new();h.add_child(brand);brand.add_child(label("ANIMAL INSTINCT",28,ACCENT));brand.add_child(label("GODOT · NACHTSCHICHT",14,Color("#91aec4")))
	spacer(h);turn_label=label("RUNDE 1 · AGENTEN",21,GOLD);h.add_child(turn_label);spacer(h)
	angle_label=label("0°",19,ACCENT);h.add_child(angle_label)
	h.add_child(button("A −90°",func():board.rotate_view(-1),75));h.add_child(button("D +90°",func():board.rotate_view(1),75))
	h.add_child(button("C Übersicht",board.fit_map,94));h.add_child(button("H Ebene",board.set_level,80))
	h.add_child(button("M Musik",board.toggle_music,76))
	h.add_child(button("?",board.help_requested.emit,40))

	var info=panel();root.add_child(info);info.position=Vector2(14,86);info.custom_minimum_size=Vector2(220,0)
	var stack=VBoxContainer.new();info.add_child(stack)
	var id_row=HBoxContainer.new();stack.add_child(id_row)
	portrait=TextureRect.new();portrait.custom_minimum_size=Vector2(75,75);portrait.expand_mode=TextureRect.EXPAND_IGNORE_SIZE;portrait.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED;id_row.add_child(portrait)
	var text_rows=VBoxContainer.new();id_row.add_child(text_rows)
	actor_text=label("ROCCO",22,ACCENT);text_rows.add_child(actor_text);weapon_text=label("Schläger",18,GOLD);text_rows.add_child(weapon_text);stats=label("13 LP · 2 AP",17);text_rows.add_child(stats)
	inventory=label("",15,Color("#a1bad0"));stack.add_child(inventory)
	var goal=label("ZIEL · ALLE WACHEN AUSSCHALTEN",15,GOLD);stack.add_child(goal)
	var log_panel=panel();root.add_child(log_panel);log_panel.set_anchors_and_offsets_preset(Control.PRESET_TOP_RIGHT);log_panel.offset_left=-290;log_panel.offset_right=-14;log_panel.offset_top=86;log_panel.offset_bottom=167
	log_label=label("Einsatzprotokoll",13,Color("#acc0d2"));log_label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;log_label.custom_minimum_size=Vector2(252,60);log_panel.add_child(log_label)

	target_panel=panel();root.add_child(target_panel);target_panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER_TOP);target_panel.offset_left=-180;target_panel.offset_right=180;target_panel.offset_top=89;target_panel.offset_bottom=190
	var t=VBoxContainer.new();target_panel.add_child(t)
	title_label=label("ZIELVORSCHAU",21,GOLD);t.add_child(title_label)
	var trow=HBoxContainer.new();t.add_child(trow)
	target_chance=label("— %",28,ACCENT);trow.add_child(target_chance);spacer(trow);target_ap=label("— AP",27,GOLD);trow.add_child(target_ap)
	target_detail=label("",15);target_detail.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART;t.add_child(target_detail)
	# Overlay doesn't intercept world clicks.
	target_panel.mouse_filter=Control.MOUSE_FILTER_IGNORE
	for n in [t,trow,title_label,target_chance,target_ap,target_detail]:n.mouse_filter=Control.MOUSE_FILTER_IGNORE
	target_panel.hide()
	var bottom=panel();root.add_child(bottom);bottom.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE);bottom.offset_left=14;bottom.offset_right=-14;bottom.offset_top=-166;bottom.offset_bottom=-12
	var rows=VBoxContainer.new();bottom.add_child(rows)
	var team=HBoxContainer.new();team.add_theme_constant_override("separation",6);rows.add_child(team)
	for i in 4:
		var j=i;var b=button(str(i+1),func():board.select_unit(j),145);b.icon=board.actors[i].front;b.expand_icon=true;b.add_theme_constant_override("icon_max_width",42);team.add_child(b);agent_buttons.append(b)
	spacer(team);team.add_child(button("W Team",board.team_requested.emit,84));team.add_child(button("V Sicht",func():board.sight_guide=not board.sight_guide,76));team.add_child(button("G Raster",func():board.grid=not board.grid,76));team.add_child(button("Nebel",board.toggle_fog,70))
	var action_row=HBoxContainer.new();action_row.add_theme_constant_override("separation",5);rows.add_child(action_row)
	action(action_row,"hit","▶ Angriff [␣]",board.confirm_action,106)
	action(action_row,"kit","◇ Ausrüstung [Q]",func():board.toggle_mode("kit"),123)
	action(action_row,"reload","↻ Laden [N]",board.reload_action,89)
	action(action_row,"watch","◎ Feuerschutz [O]",board.watch_action,119)
	action(action_row,"frag","✹ Splitter [F]",func():board.toggle_mode("frag"),99)
	action(action_row,"smoke","☁ Rauch [S]",func():board.toggle_mode("smoke"),91)
	action(action_row,"suppress","U Druck",func():board.toggle_mode("suppress"),80)
	action(action_row,"breach","B Tür",board.breach_action,62)
	action(action_row,"revive","J Hilfe",board.revive_action,62)
	spacer(action_row);action(action_row,"end","ZUG BEENDEN [E]",board.end_turn,142)
	status_label=label("Wähle ein freies Feld.",17,ACCENT);rows.add_child(status_label)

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

func refresh()->void:
	if not is_instance_valid(stats):return
	var m=board.model;var u=m.units[board.selected_index]
	turn_label.text="RUNDE %d · %s"%[m.round_no,"AGENTEN" if m.phase=="player" else "SYNDIKAT" if m.phase=="enemy" else "SIEG" if m.phase=="victory" else "NIEDERLAGE"]
	portrait.texture=board.actors[board.selected_index].front;actor_text.text=str(u.name).to_upper();weapon_text.text=Battle.WEAPONS[u.weapon]
	stats.text="%d/%d LP   ·   %d AP"%[u.hp,u.max_hp,u.ap]
	inventory.text=("%s · %d Ladungen"%[Battle.KITS[u.kit],u.uses]) if u.kit>=0 else ""
	if u.weapon>=2:inventory.text+="\nMagazin %d/%d"%[u.ammo,u.clip]
	if u.barrier:inventory.text+="\nSchild %d"%u.barrier
	if u.poison:inventory.text+=" · Gift"
	if u.bleed:inventory.text+=" · Blutung"
	log_label.text="EINSATZPROTOKOLL\n"+"\n".join(m.log.slice(0,3))
	for i in 4:
		var v=m.units[i];var b=agent_buttons[i];b.text="%d %s\n%d LP · %d AP"%[i+1,v.name,v.hp,v.ap]
		b.disabled=board.working or v.hp<=0 or v.ap<=0
		b.add_theme_stylebox_override("normal",style(Color("#17463f") if i==board.selected_index else BG,ACCENT if i==board.selected_index else EDGE,2 if i==board.selected_index else 1))
	var off=board.working or m.phase!="player" or u.hp<=0 or u.ap<=0
	for key in buttons:buttons[key].disabled=off
	buttons.end.disabled=board.working or m.phase!="player"
	buttons.reload.disabled=off or u.weapon<2 or u.ammo>=u.clip
	buttons.watch.disabled=off or u.weapon<2 or u.ammo<=0 or u.weapon in [7,9]
	buttons.suppress.disabled=off or not m.automatic(board.selected_index) or u.ammo<=0
	buttons.frag.disabled=off or m.frag<=0;buttons.frag.text="✹ Splitter [F] %d"%m.frag
	buttons.smoke.disabled=off or m.smoke_count<=0;buttons.smoke.text="☁ Rauch [S] %d"%m.smoke_count
	buttons.kit.disabled=off or (Battle.KIT_USES[u.kit]>0 and u.uses<=0)
	buttons.hit.disabled=off or board.marked.is_empty()
	for k in ["frag","smoke","kit","suppress"]:
		buttons[k].add_theme_stylebox_override("normal",style(Color("#655230") if board.mode==k else BG,GOLD if board.mode==k else EDGE))
	if board.marked.is_empty():buttons.hit.disabled=true

func show_preview(q:Dictionary)->void:
	if q.is_empty() or not q.has("chance"):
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
	var abilities=["Schwebeflug · weicht nach dem Schuss zurück","Jagdinstinkt · warnt vor Giftstachel","Chitinpanzer · erster Treffer −2 · gerader Sturmangriff","Klettert · Gift · Netzwerfer"]
	popup("GEGNERPROFIL · "+str(u.name),"%s\n%s\n%d / %d LP\nAbklingzeit: %d Runden"%[Battle.WEAPONS[u.weapon],abilities[(u.kind-4)%4],u.hp,u.max_hp,maxi(0,u.ready-board.model.round_no)])
func show_team()->void:
	var lines=[]
	for i in 4:
		var u=board.model.units[i];lines.append("%s · %s / %s · %d LP, %d AP"%[u.name,Battle.WEAPONS[u.weapon],Battle.KITS[u.kit],u.hp,u.ap])
	popup("TEAM · AUSRÜSTUNG", "\n".join(lines)+"\n\nRekrutierung und Perk-Auswahl folgen.")
func show_help()->void:
	popup("STEUERUNG 0.8.1","Linksklick: auswählen, laufen, Ziel erfassen und bestätigen.\nLinke Maustaste ziehen: Kamera verschieben. Rechtsklick/I: Feindprofil.\nA/D: drehen · C: Übersicht · Mausrad: Zoom · H: Ebene\n1–4: Agenten · W: Team · V: Sicht · G: Raster · M: Musik\nF/S: Granaten · Q: Ausrüstung · O: Feuerschutz · U: Unterdrücken\nN: Nachladen · B: Tür · J: Wiederbeleben · E: Zug beenden · R: Reset\nLeertaste: bestätigen · Esc: abbrechen.")
func show_result(result:String)->void:
	if result.is_empty():return
	popup("MISSION "+("GESCHAFFT" if result=="victory" else "GESCHEITERT"),"Alle Wachen ausgeschaltet." if result=="victory" else "Die Agenten sind ausgefallen. R startet erneut.")
