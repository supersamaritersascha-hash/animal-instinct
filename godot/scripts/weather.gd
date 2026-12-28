extends Node2D
## The HTML scene used subtle rain streaks and puddle ripples in screen space.
var elapsed = 0.0
func _process(delta: float) -> void:
	elapsed+=delta
	queue_redraw()
func _draw() -> void:
	var size=get_viewport_rect().size
	if size.x<=0 or size.y<=0: return
	for i in 110:
		var x=fposmod(i*991.0-elapsed*76.0,size.x)
		var y=fposmod(i*311.0+elapsed*470.0,size.y)
		draw_line(Vector2(x,y),Vector2(x-2,y+9),Color("#9dd6ff30"),1)
	for i in 65:
		var x=fposmod(i*157.0,size.x)
		var y=fposmod(i*839.0,size.y)*0.69+size.y*0.27
		var t=fposmod(elapsed*1.28+i*0.623,1.0)
		var points=PackedVector2Array()
		for j in 17:
			var a=j*TAU/16
			points.append(Vector2(x+cos(a)*t*11,y+sin(a)*t*3))
		draw_polyline(points,Color(0.62,0.77,0.87,(1.0-t)*0.16),1,true)
