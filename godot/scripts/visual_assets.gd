extends RefCounted
## Reads an atlas manifest from the exact Canvas artwork in HTML 0.8.1.
## Godot keeps game state, projection, draw order and motion native; no webview.
static var _manifest: Dictionary = {}
static var _textures: Dictionary = {}

const EXTRA="res://assets/campaign/"
static var _rigs={}
static var _blocks={}
static func block(key:String,turn:int)->Dictionary:
	if _blocks.is_empty():_blocks=read_data("blocks")
	return _blocks[key][posmod(turn,4)]
static var stage=0
static var _district={}

static func read_data(key:String):
	return JSON.parse_string(FileAccess.get_file_as_string(EXTRA+key+".json"))

static func location(index:int)->void:
	if index==stage:return
	stage=index
	_textures.clear()
	_district={} if index==0 else read_data("neon" if index==1 else "glass")

static func rig(kind:int,ally:bool,weapon:int)->Array:
	var id=kind+8 if ally and kind>=4 else kind
	if not _rigs.has(id):_rigs[id]=read_data("rig_"+str(id))
	return _rigs[id][str(weapon)]

static func district()->Dictionary:
	return manifest() if stage==0 else _district

static func manifest() -> Dictionary:
	if _manifest.is_empty():
		_manifest = JSON.parse_string(FileAccess.get_file_as_string("res://assets/visual/manifest.json"))
	return _manifest

static func texture(file: String) -> Texture2D:
	if not _textures.has(file):
		if FileAccess.file_exists(EXTRA+file+".bin"):
			var img=Image.new()
			var err=img.load_webp_from_buffer(FileAccess.get_file_as_bytes(EXTRA+file+".bin"))
			assert(err==OK,file)
			_textures[file]=ImageTexture.create_from_image(img)
		else:_textures[file] = load("res://assets/visual/"+file)
	return _textures[file]

static func region(frame: Dictionary) -> Rect2:
	var r = frame.rect
	return Rect2(float(r[0]),float(r[1]),float(r[2]),float(r[3]))

static func destination(frame: Dictionary, scale: float = 1.0) -> Rect2:
	var src = region(frame)
	return Rect2(Vector2(float(frame.dx),float(frame.dy))/scale,src.size/scale)

static func draw_frame(item: CanvasItem, frame: Dictionary, scale: float = 1.0, tint: Color = Color.WHITE) -> void:
	item.draw_texture_rect_region(texture(frame.page),destination(frame,scale),region(frame),tint,false,true)

static func actor_frame(kind: int, from_back: bool, moving: bool, index: int) -> Dictionary:
	var f: Dictionary = manifest().actors[kind][1 if from_back else 0]
	var frames: Array = f.walk if moving else f.idle
	return frames[posmod(index,frames.size())]

static func prop_frame(index: int, view_turn: int) -> Variant:
	return district().props[posmod(view_turn,4)][index]

static func ground_frame(view_turn: int) -> Dictionary:
	return district().ground[posmod(view_turn,4)]

static func action_frame(kind:int,back:bool,action:String,index:int)->Dictionary:
	var actions:Dictionary=manifest().actions[kind][1 if back else 0]
	var frames:Array=actions.get(action,[])
	if frames.is_empty():return actor_frame(kind,false,false,0)
	return frames[clampi(index,0,frames.size()-1)]

static func interior_frame(index:int,view_turn:int)->Variant:
	return district().interiors[posmod(view_turn,4)][index]
