extends RefCounted
## Camera-space silhouettes matching solidBounds / masksFor in the browser.
const Iso = preload("res://scripts/iso.gd")

static func solid(item:Dictionary, size:int, turn:int) -> Dictionary:
	var a=Iso.view_cell(Vector2(item.cell),size,turn)
	var b=Iso.view_cell(Vector2(item.cell+item.extent-Vector2i.ONE),size,turn)
	var lo=a.min(b)-Vector2.ONE*.5
	var hi=a.max(b)+Vector2.ONE*.5
	var rise=Vector2(0,92 if item.kind==20 else 54)
	var right=Iso.project(Vector2(hi.x,lo.y),size,0)
	var left=Iso.project(Vector2(lo.x,hi.y),size,0)
	var top=Iso.project(lo,size,0)-rise
	var bottom=Iso.project(hi,size,0)
	return {"lo":lo,"hi":hi,"outline":PackedVector2Array([top,right-rise,right,bottom,left,left-rise]),
		"bounds":Rect2(left.x,top.y,right.x-left.x,bottom.y-top.y)}

static func masks(solids:Array, view:Vector2, origin:Vector2, margin:float) -> Array:
	var result=[]
	for s in solids:
		if view.x>=s.hi.x or view.y>=s.hi.y or (view.x>=s.lo.x and view.y>=s.lo.y):continue
		var b:Rect2=s.bounds
		if origin.x<=b.position.x-margin or origin.x>=b.end.x+margin:continue
		if origin.y<=b.position.y-margin*.43 or origin.y>=b.end.y+90:continue
		result.append(s.outline)
	return result

# Split a convex texture patch at a silhouette edge. Keeping both sides
# avoids holes, also for intersecting buildings and a sprite spanning two roofs.
static func split(poly:PackedVector2Array, a:Vector2, b:Vector2) -> Array:
	var inside=PackedVector2Array()
	var outside=PackedVector2Array()
	var prev=poly[-1]
	var d=(b-a).cross(prev-a)
	for point in poly:
		var e=(b-a).cross(point-a)
		if (d<0 and e>0) or (d>0 and e<0):
			var cut=prev.lerp(point,d/(d-e))
			inside.append(cut)
			outside.append(cut)
		if e>=0:inside.append(point)
		if e<=0:outside.append(point)
		prev=point
		d=e
	return [inside,outside]

static func partition(box:Rect2, masks_in_view:Array) -> Array:
	var visible=[PackedVector2Array([box.position,Vector2(box.end.x,box.position.y),box.end,Vector2(box.position.x,box.end.y)])]
	var hidden=[]
	for mask in masks_in_view:
		var remaining=[]
		for patch in visible:
			var part=patch
			for i in mask.size():
				var halves=split(part,mask[i-1],mask[i])
				if halves[1].size()>=3:remaining.append(halves[1])
				part=halves[0]
				if part.size()<3:break
			if part.size()>=3:hidden.append(part)
		visible=remaining
	return [visible,hidden]

static func draw(item:Node2D, tex:Texture2D, region:Rect2, dest:Rect2, flip:float, masks_in_view:Array, tint:Color, ghost:Color) -> void:
	var box=Rect2(item.position+Vector2(dest.position.x if flip>0 else -dest.end.x,dest.position.y),dest.size)
	var parts=partition(box,masks_in_view)
	for layer in 2:
		var color=tint if layer==0 else ghost
		if color.a<=0:continue
		for patch in parts[layer]:
			var points=PackedVector2Array()
			var uv=PackedVector2Array()
			for world in patch:
				var p=world-item.position
				points.append(p)
				var fraction=(Vector2(p.x*flip,p.y)-dest.position)/dest.size
				uv.append((region.position+fraction*region.size)/tex.get_size())
			if not Geometry2D.triangulate_polygon(points).is_empty():
				item.draw_colored_polygon(points,color,uv,tex)
