extends CanvasLayer
## Godot UI controls are separate from the board and gameplay model.
const FONT = preload("res://assets/BarlowCondensed_700Bold.ttf")
const BG = Color("#101d2d")
const EDGE = Color("#35516b")
const ACCENT = Color("#56f9db")
const TEXT = Color("#dcecf4")
var board
var root: Control
var agent_buttons: Array[Button] = []
var status_label: Label
var angle_label: Label
var active_label: Label
var actor_text: Label
var weapon_text: Label
var portrait: TextureRect
var rotate_left: Button
var rotate_right: Button

func style(fill: Color, edge: Color = EDGE, border: int = 1) -> StyleBoxFlat:
	var s = StyleBoxFlat.new()
	s.bg_color = fill
	s.border_color = edge
	s.set_border_width_all(border)
	s.set_corner_radius_all(7)
	s.content_margin_left=12
	s.content_margin_right=12
	s.content_margin_top=7
	s.content_margin_bottom=7
	return s

func label(value: String, size: int = 18, color: Color = TEXT) -> Label:
	var l = Label.new()
	l.text = value
	l.add_theme_font_override("font",FONT)
	l.add_theme_font_size_override("font_size",size)
	l.add_theme_color_override("font_color",color)
	return l

func button(title: String, fn: Callable, width: float = 86) -> Button:
	var b = Button.new()
	b.text = title
	b.custom_minimum_size = Vector2(width,42)
	b.focus_mode=Control.FOCUS_NONE
	b.add_theme_font_override("font",FONT)
	b.add_theme_font_size_override("font_size",19)
	for k in ["font_color","font_hover_color","font_pressed_color"]:
		b.add_theme_color_override(k,TEXT)
	b.add_theme_stylebox_override("normal",style(BG))
	b.add_theme_stylebox_override("hover",style(Color("#25445b"),ACCENT))
	b.add_theme_stylebox_override("pressed",style(Color("#285652"),ACCENT))
	b.add_theme_stylebox_override("disabled",style(Color("#0b1421"),Color("#243548")))
	b.pressed.connect(fn)
	return b

func panel() -> PanelContainer:
	var p = PanelContainer.new()
	p.add_theme_stylebox_override("panel",style(Color(0.035,0.069,0.12,.96)))
	return p

func _ready() -> void:
	board = get_parent().get_node("Board")
	root = Control.new()
	add_child(root)
	root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var header = panel()
	root.add_child(header)
	header.set_anchors_and_offsets_preset(Control.PRESET_TOP_WIDE)
	header.offset_left=14
	header.offset_right=-14
	header.offset_top=10
	header.offset_bottom=76
	var h = HBoxContainer.new()
	h.add_theme_constant_override("separation",10)
	header.add_child(h)
	var brand = VBoxContainer.new()
	h.add_child(brand)
	brand.add_child(label("ANIMAL INSTINCT",28,ACCENT))
	brand.add_child(label("GODOT · VISUAL PORT 02",14,Color("#91aec4")))
	var gap = Control.new()
	gap.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	h.add_child(gap)
	h.add_child(label("TERMINAL OST   /   20 × 20",22))
	var gap2 = Control.new()
	gap2.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	h.add_child(gap2)
	angle_label = label("0°",22,ACCENT)
	h.add_child(angle_label)
	rotate_left = button("A  −90°",func(): board.rotate_view(-1); update_angle(),80)
	rotate_right = button("D  +90°",func(): board.rotate_view(1); update_angle(),80)
	h.add_child(rotate_left)
	h.add_child(rotate_right)
	h.add_child(button("Übersicht",board.fit_map,104))
	# Active agent strip at bottom. Native control buttons handle input
	# before the board sees it.
	var bottom = panel()
	root.add_child(bottom)
	bottom.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_WIDE)
	bottom.offset_left=14
	bottom.offset_right=-14
	bottom.offset_top=-128
	bottom.offset_bottom=-12
	var stack = VBoxContainer.new()
	bottom.add_child(stack)
	var top = HBoxContainer.new()
	stack.add_child(top)
	active_label = label("ROCCO",22,ACCENT)
	active_label.custom_minimum_size.x=125
	top.add_child(active_label)
	status_label = label("Wähle ein freies Feld.",18)
	status_label.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	top.add_child(status_label)
	top.add_child(label("Mausrad: Zoom · Rechts/Mittel: Verschieben",14,Color("#9ab5cc")))
	var buttons = HBoxContainer.new()
	buttons.add_theme_constant_override("separation",7)
	stack.add_child(buttons)
	for i in 4:
		var index=i
		var b=button("%d  %s" % [i+1,board.model.units[i].name],func(): board.select_unit(index),128)
		buttons.add_child(b)
		agent_buttons.append(b)
	var spacer = Control.new()
	spacer.size_flags_horizontal=Control.SIZE_EXPAND_FILL
	buttons.add_child(spacer)
	buttons.add_child(button("−",func(): board.zoom_at(1.0/1.22,get_viewport().get_visible_rect().size/2),45))
	buttons.add_child(button("+",func(): board.zoom_at(1.22,get_viewport().get_visible_rect().size/2),45))
	buttons.add_child(button("Fokus [F]",board.focus_selected,96))
	buttons.add_child(button("Reset [R]",func(): board.reset(); update_angle(),98))
	var info = panel()
	root.add_child(info)
	info.position=Vector2(14,86)
	info.custom_minimum_size=Vector2(200,0)
	var info_rows = VBoxContainer.new()
	info.add_child(info_rows)
	var id_row = HBoxContainer.new()
	info_rows.add_child(id_row)
	portrait=TextureRect.new()
	portrait.custom_minimum_size=Vector2(64,64)
	portrait.expand_mode=TextureRect.EXPAND_IGNORE_SIZE
	portrait.stretch_mode=TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	id_row.add_child(portrait)
	var text_rows=VBoxContainer.new()
	id_row.add_child(text_rows)
	actor_text = label("ROCCO",21,ACCENT)
	text_rows.add_child(actor_text)
	weapon_text=label("Schläger",17,Color("#ffce45"))
	text_rows.add_child(weapon_text)
	text_rows.add_child(label("FREIE BEWEGUNG",13,Color("#8da9bf")))
	info_rows.add_child(label("Boden · kein Kampf",15,Color("#adc2d4")))
	info_rows.add_child(label("Originalgrafik · Hafen 0.8.1",13,Color("#7f9db5")))
	board.unit_selected.connect(show_unit)
	board.view_changed.connect(func(angle): angle_label.text="%d°" % angle)
	board.route_changed.connect(func(msg): status_label.text=msg)
	board.moving_changed.connect(func(active):
		rotate_left.disabled=active
		rotate_right.disabled=active
		for b in agent_buttons: b.disabled=active)
	show_unit(0)

func update_angle() -> void:
	angle_label.text = "%d°" % (board.turn*90)

func show_unit(index: int) -> void:
	var a=board.actors[index]
	var data=board.model.units[index]
	portrait.texture=a.front
	weapon_text.text=a.weapon_name
	actor_text.text=str(data.name).to_upper()
	actor_text.add_theme_color_override("font_color",ACCENT if data.ally else Color("#ff6b85"))
	active_label.text="%s · %s" % [str(board.model.units[board.selected_index].name).to_upper(),str(board.model.units[board.selected_index].cell)]
	for i in agent_buttons.size():
		agent_buttons[i].add_theme_stylebox_override("normal",style(Color("#17463f") if i==board.selected_index else BG,ACCENT if i==board.selected_index else EDGE,2 if i==board.selected_index else 1))
