extends Node2D
# Smoke and fire share the world's depth ordering. Only the denser, lower
# smoke follows the feet. The wisps rise and disperse independently.
const Depth=preload("res://scripts/depth.gd")
const Iso=preload("res://scripts/iso.gd")
static var clouds=[]
static var glow:Texture2D
var masks=[]
var age=0.0
var drift=0.0
var burning=false
var expiry=0.0
var fading=false

static func prepare():
	if glow:return
	var noise=FastNoiseLite.new()
	noise.frequency=.066
	noise.fractal_octaves=4
	for j in 4:
		noise.seed=359+j*3571
		var img=Image.create(64,64,false,Image.FORMAT_RGBA8)
		for y in 64:
			for x in 64:
				var p=Vector2(x-31.5,y-31.5)/31.5
				var n=noise.get_noise_2d(x,y)
				var density=clampf((1-p.length()+.21*n)*1.8,0,1)
				var light=clampf(.55-.36*p.y+n*.46,0,1)
				var col=Color("#35445c").lerp(Color("#e1eef6"),floor(light*9)/9.0)
				col.a=density*density*(3-2*density)
				if j==3:col=Color(1,1,1,pow(maxf(0,1-p.length_squared()),3))
				img.set_pixel(x,y,col)
		var tex=ImageTexture.create_from_image(img)
		if j==3:glow=tex
		else:clouds.append(tex)

func configure(board,cell:Vector3i,flames:bool):
	prepare()
	burning=flames
	var base=Iso.project(Vector2(cell.x,cell.y),board.model.size,board.turn)
	position=board.screen_pos(cell)
	drift=cell.x*7.324+cell.y*3.395
	z_index=clampi(roundi(base.y+board.model.height(cell))+1704,1050,2499)
	masks=Depth.masks(board.solids,Iso.view_cell(Vector2(cell.x,cell.y),board.model.size,board.turn),position,64)
	fading=false;expiry=0

func _process(delta):
	age+=delta
	if fading:
		expiry+=delta
		if expiry>.48:queue_free();return
	modulate.a=clampf(minf(age/.32,1-expiry/.48),0,1)
	queue_redraw()

func paint(tex:Texture2D,p:Vector2,s:Vector2,col:Color):
	var box=Rect2(p-s*.5,s)
	if masks.is_empty():draw_texture_rect(tex,box,false,col)
	else:Depth.draw(self,tex,Rect2(Vector2.ZERO,tex.get_size()),box,1,masks,col,Color.TRANSPARENT)

func _draw():
	if burning:
		fire()
		return
	var growth=clampf(age*2,0,1)
	for j in 12:
		var seed_value=drift+j*31.49
		var lift=fposmod(age*(.23+.03*sin(seed_value))+j*.38197,1)
		var radius=36+lift*17+6*sin(seed_value+age)
		var p=Vector2(26*sin(seed_value+age*.64)+lift*13,-10-lift*84+5*cos(3*lift+seed_value))
		var opacity=sin(lift*PI)*.74
		paint(clouds[j%3],p*growth,Vector2(radius*2.35,radius*1.72)*growth,Color(1,1,1,opacity))

func fire():
	var t=age+drift
	paint(glow,Vector2(0,-11),Vector2(128,85),Color(1,.23,.015,.48+.11*sin(t*16)))
	for j in 9:
		var phase=t*2.2+j*1.75
		var v=fposmod(phase,1)
		var height=20+22*absf(sin(j*11.54+drift))
		var base=Vector2(30*sin(j*77.1+drift),6*cos(j*22.3))
		for k in 6:
			var f=k/5.0
			var p=base+Vector2(f*7*sin(phase*4.1-4*f),-f*height*(.73+.27*cos(phase*3.6)))
			var r=(1-.84*f)*(8+2*sin(phase*7))
			var col=Color("#ff5214").lerp(Color("#ffcd40"),1-f)
			col.a=.88-.48*f
			if masks.is_empty():draw_circle(p,r,col)
			else:paint(glow,p,Vector2.ONE*r*3.8,col)
		var ember=base+Vector2(10*sin(v*4+phase),-12-52*v)
		paint(glow,ember,Vector2(5,10),Color(1,.85,.25,1-v))
