extends Node2D
const Depth=preload("res://scripts/depth.gd")
var masks:Array=[]
## Individual scenery pieces from the original render, not flat substitute cubes.
## Art includes facade, roofs, container ribs, ladders, rails, crane and lamp glow.
const Iso = preload("res://scripts/iso.gd")
const Art = preload("res://scripts/visual_assets.gd")
var item: Dictionary
var map_size = 20
var view_turn = 0
var visual: Variant
var interior=false
var _pixel_mask: Image
var _front_transparency = 1.0

func configure(p: Dictionary, size: int, turn: int) -> void:
	item=p
	map_size=size
	view_turn=turn
	update_projection()

func update_projection() -> void:
	var cell=Vector2(item.cell)
	var extent=Vector2(item.extent)
	var v=Iso.view_cell(cell+(extent-Vector2.ONE)*0.5,map_size,view_turn)
	position=Iso.project(cell+(extent-Vector2.ONE)*0.5,map_size,view_turn)
	var depth=(v.x+v.y-(map_size-1))*Iso.HALF_H+(extent.x+extent.y-2)*Iso.HALF_H*0.5
	z_index=clampi(roundi(depth)+520,1,1049) if is_structure() else clampi(roundi(depth)+1700,1050,2499)
	if item.has("skin"):visual=Art.block(item.skin,view_turn)
	else:visual=Art.interior_frame(int(item.get("art_id",item.visual_id)),view_turn) if interior else Art.prop_frame(int(item.get("art_id",item.visual_id)),view_turn)
	if interior and visual==null and int(item.kind)!=11:visual=Art.prop_frame(int(item.get("art_id",item.visual_id)),view_turn)
	visible=visual!=null and not item.get("destroyed",false)
	_pixel_mask=null
	queue_redraw()

func set_interior(open:bool)->void:
	if open==interior:return
	interior=open
	update_projection()

func is_structure() -> bool:
	return int(item.kind)<=2 or int(item.kind)==20

func covers_screen_point(p: Vector2) -> bool:
	if not visible or visual==null:
		return false
	var local=p-position
	var dest=Art.destination(visual)
	if not dest.has_point(local):
		return false
	# Alpha-test the actual atlas image, so transparent spaces by crane arms,
	# windows and roof corners do not intercept a click.
	if _pixel_mask==null:
		_pixel_mask=Art.texture(visual.page).get_image()
	var uv=Art.region(visual).position+local-dest.position
	if uv.x<0 or uv.y<0 or uv.x>=_pixel_mask.get_width() or uv.y>=_pixel_mask.get_height():
		return false
	return _pixel_mask.get_pixelv(Vector2i(uv)).a>0.6

func set_front_transparency(a: float) -> void:
	if absf(a-_front_transparency)<0.01:
		return
	_front_transparency=a
	queue_redraw()

var zone=[]
static func paint_zone(layer:Node2D,cell:Dictionary):
	var tint=Color("#ff5a53") if cell.danger else Color("#4affde")
	var p=Iso.diamond(cell.pos,.94)
	layer.draw_colored_polygon(p,Color(tint,.38 if cell.danger else .22))
	p.append(p[0])
	layer.draw_polyline(p,tint,1.8,true)
	if cell.label:
		var label="SPRUNG !" if cell.danger else "FLUCHT"
		layer.draw_rect(Rect2(cell.pos-Vector2(36,8),Vector2(72,16)),Color("#051327e8"))
		layer.draw_string(preload("res://assets/BarlowCondensed_700Bold.ttf"),cell.pos+Vector2(-36,5),label,HORIZONTAL_ALIGNMENT_CENTER,72,14,tint)

func _draw() -> void:
	if visual!=null:
		var tint=Color(1,1,1,_front_transparency)
		if item.get("damaged",false):tint=Color(.74,.58,.5,_front_transparency)
		if masks.is_empty():
			Art.draw_frame(self,visual,1.0,tint)
		else:
			Depth.draw(self,Art.texture(visual.page),Art.region(visual),Art.destination(visual),1.0,masks,tint,Color.TRANSPARENT)

		if item.get("damaged",false) and masks.is_empty():
			for j in 6:
				var p=Vector2((j-2.5)*5,-23+sin(j*3.71)*6)
				draw_circle(p,3,Color("#985134"))
				draw_circle(p,2,Color("#150e17"))
			draw_string(preload("res://assets/BarlowCondensed_700Bold.ttf"),Vector2(-42,-53),"LECK",HORIZONTAL_ALIGNMENT_CENTER,84,15,Color("#ffb655"))
		for cell in zone:paint_zone(self,cell)
