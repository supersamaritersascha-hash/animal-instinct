extends RefCounted
## Keep the draw order and unsigned 32-bit stream of src/variants.js.
const Roster=preload("res://scripts/roster.gd")
const DIRECTIONS=[Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]
var state:int
var n:int
var rooms={}
var doors={}
var reserved={}
var solid={}
var required=[]
var stage:int
var guards=[]
var weapons=[]
var starts=[]

func draw(count:int)->int:
	state=(1664525*state+1013904223)&0xffffffff
	return (state*count)>>32

func shuffle(list:Array)->Array:
	for j in range(list.size()-1,0,-1):
		var i=draw(j+1)
		var tmp=list[j];list[j]=list[i];list[i]=tmp
	return list

func pt(pair:Array)->Vector2i:return Vector2i(pair[0],pair[1])
func inside(p:Vector2i)->bool:return p.x>=0 and p.y>=0 and p.x<n and p.y<n

func connected()->bool:
	var queue=[pt(starts[0])]
	var seen={queue[0]:true}
	var i=0
	while i<queue.size():
		var a=queue[i];i+=1
		for d in DIRECTIONS:
			var p=a+d
			if not inside(p) or seen.has(p) or solid.has(p):continue
			if rooms.get(a)!=rooms.get(p) and not doors.has(a*n+p):continue
			queue.append(p);seen[p]=true
	for point in required:
		if not seen.has(point):return false
	for pair in starts:
		if not seen.has(pt(pair)):return false
	return true

func move(entry:Array,prop:bool):
	var a=pt(entry)
	for d in shuffle(DIRECTIONS.duplicate()):
		var p=a+d
		if not inside(p) or solid.has(p) or reserved.has(p) or rooms.get(a)!=rooms.get(p):continue
		if prop:
			if stage==1 and p.x>=8 and p.x<=15:continue
			if stage==2 and entry[2]==4 and starts.slice(0,4).any(func(s):return Vector2(pt(s)-p).length()<2):continue
			solid.erase(a);solid[p]=true
		else:reserved[p]=true
		entry[0]=p.x;entry[1]=p.y
		return

func lineup(base:Dictionary,mission:int,code:int):
	stage=mission;n=int(base.size);state=code+7919*stage
	var count=4 if stage==2 else base.units.size()-4
	guards=[8,9,10,9] if stage==2 else [4,5,6,7,4,5,6,7].slice(0,count)
	if code:
		if stage==2:guards[3]=8+draw(3)
		else:
			for i in range(4,count):guards[i]=4+draw(4)
		shuffle(guards)
	for i in count:
		var roll=(((code+stage*397+i*101)*0x9e3779b1)&0xffffffff)>>30
		weapons.append(Roster.ARMS[guards[i]-4][roll] if code else [3,1,2,3,6,3,2][guards[i]-4])
	if stage==2:guards.append(11);weapons.append(6)

func create(base:Dictionary,mission:int,code:int,caches:Array)->Dictionary:
	lineup(base,mission,code)
	var count=4 if stage==2 else base.units.size()-4
	if not code:return base
	for c in caches:required.append(Vector2i(c.x,c.y))
	for l in base.ladders:required.append(Vector2i(l[2],l[3]))
	if stage==1:
		required.append(Vector2i(16,9))
		for x in range(18,21):
			for y in range(15,18):required.append(Vector2i(x,y))
	for r in base.buildings:
		for x in range(r.x,r.x+r.w):
			for y in range(r.y,r.y+r.d):rooms[Vector2i(x,y)]=r.title
		for l in r.doors:
			var a=pt(l);var p=a+Vector2i(l[2],l[3])
			required.append(a);required.append(p);doors[a*n+p]=true;doors[p*n+a]=true
	for p in required:reserved[p]=true
	for pair in base.units+base.lights:reserved[pt(pair)]=true
	var initial=reserved.duplicate()
	for attempt in 24:
		reserved=initial.duplicate()
		starts=base.units.duplicate(true)
		var cargo=base.cargo.duplicate(true)
		solid.clear()
		for p in base.lights:solid[pt(p)]=true
		var overlap=false
		for item in cargo:
			var x=int(item[0]);var y=int(item[1])
			if stage==1 and x in [8,14] and int(item[2]) in [6,7,8]:
				item[1]=(0 if y<2 else 6 if y<10 else 13 if y<16 else 19)+draw(2)
				item[2]=6+draw(3);item[4]=3 if item[2]==8 else 4
				if x==8 and y==14:item[1]=13;item[4]=4
			for i in (int(item[3]) if item.size()>3 else 1):
				for j in (int(item[4]) if item.size()>4 else 1):
					var p=pt(item)+Vector2i(i,j)
					if solid.has(p):overlap=true
					solid[p]=true
		if overlap or starts.any(func(s):return solid.has(pt(s))):continue
		var mobile=shuffle(cargo.filter(func(o):return int(o[2]) in [3,4]))
		for item in mobile.slice(0,ceili(mobile.size()*.4)):move(item,true)
		var foes=shuffle(starts.slice(4,4+count))
		for f in foes.slice(0,ceili(count*.6)):move(f,false)
		if reserved.size()>initial.size() and connected():
			var result=base.duplicate()
			result.cargo=cargo;result.units=starts
			return result
	return base
