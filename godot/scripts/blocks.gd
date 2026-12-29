extends RefCounted
## Local rooms include their own furniture, doors, ladders and parapets.
## Coordinates below are module-local. Clear streets between them are the sockets.
const NAMES={"dock":"Hafen","neon":"Vergnügungsviertel","hall":"Lagerhalle","park":"Park","glass":"The Greenhouse"}
const D=[Vector2i.RIGHT,Vector2i.DOWN,Vector2i.LEFT,Vector2i.UP]
var rng=RandomNumberGenerator.new()
var original:Dictionary
var theme:String
var n:int
var data:Dictionary
var busy={}
var buildings={}
var links={}
var keep={}
var offset=Vector2i.ZERO
var invalid=false
var caches=[]
var attempts=0

func pick(list:Array):return list[rng.randi_range(0,list.size()-1)]
func mix(list:Array):
	var a=list.duplicate()
	for i in range(a.size()-1,0,-1):
		var j=rng.randi_range(0,i)
		var tmp=a[i];a[i]=a[j];a[j]=tmp
	return a
func pt(a):return Vector2i(a[0],a[1])
func ground(p):return Vector3i(p.x,p.y,0)
func inside(p):return p.x>=0 and p.y>=0 and p.x<n and p.y<n
func clear(p):return inside(p) and not busy.has(p) and not keep.has(p)
func fill(x,y,w,h,tile):
	for i in w:
		for j in h:data.tiles[offset+Vector2i(x+i,y+j)]=tile
func reserve(p):
	if not inside(p) or busy.has(p):invalid=true
	keep[p]=true
func cargo(x,y,k,w,h,id,skin=""):
	var a=offset+Vector2i(x,y)
	for i in w:
		for j in h:
			var p=a+Vector2i(i,j)
			if not clear(p):invalid=true
			busy[p]=true
	data.cargo.append([a.x,a.y,k,w,h,id,skin])

func transfer(box:Rect2i,delta:Vector2i):
	for entry in original.ladders:
		if not box.has_point(pt(entry)):continue
		var a=pt(entry)+delta
		var b=Vector2i(entry[2],entry[3])+delta
		reserve(b)
		data.ladders.append([a.x,a.y,b.x,b.y])
	for entry in original.rails:
		if box.has_point(pt(entry)):
			var p=pt(entry)+delta
			data.rails.append([p.x,p.y,entry[2],entry[3]])

func asset(id,x,y):
	var ref=original.cargo[id]
	var w=int(ref[3]) if ref.size()>3 else 1
	var h=int(ref[4]) if ref.size()>4 else 1
	cargo(x,y,int(ref[2]),w,h,id)
	if ref[2]<=2:transfer(Rect2i(pt(ref),Vector2i(w,h)),offset+Vector2i(x,y)-pt(ref))

func room(id,x,y):
	var b=original.buildings[id].duplicate(true)
	var old=Rect2i(int(b.x),int(b.y),int(b.w),int(b.d))
	var delta=offset+Vector2i(x,y)-old.position
	b.x=int(b.x)+delta.x;b.y=int(b.y)+delta.y
	b.art_id=original.cargo.size()+original.lights.size()+id
	for i in old.size.x:
		for j in old.size.y:
			var p=old.position+delta+Vector2i(i,j)
			if buildings.has(p) or busy.has(p) or not inside(p):invalid=true
			buildings[p]=id
			if theme=="neon":data.tiles[p]=["club","violet","cafe","violet","club","garage"][id]
	for e in b.doors:
		var a=pt(e)+delta;var q=a+Vector2i(e[2],e[3])
		e[0]=a.x;e[1]=a.y
		reserve(a);reserve(q)
		links[a*n+q]=true;links[q*n+a]=true
	transfer(old,delta)
	data.buildings.append(b)
	for j in original.cargo.size():
		var entry=original.cargo[j]
		if entry[2]>2 and old.has_point(pt(entry)):
			var local=pt(entry)+delta-offset
			# The old 2x2 car inside AUTO had no interior atlas frame.
			if theme=="neon" and j==39:
				for dx in 2:
					art("locker",local.x+dx,local.y)
					pallet(local.x+dx,local.y+1)
			else:asset(j,local.x,local.y)

func crate(x,y):asset(40 if theme=="neon" else 15,x,y)
func drum(x,y):asset(41 if theme=="neon" else 19,x,y)
func art(name,x,y,k=14,w=1,h=1):cargo(x,y,k,w,h,0,name)
func shrub(x,y):art("shrub",x,y,12)
func bench(x,y):art("bench",x,y,12,2,1)
func pallet(x,y):art("pallet",x,y,3)
func block(label:String):
	data.blocks.append([label,offset.x,offset.y])
	match label:
		"quay":
			asset(1,1,1);asset(13,1,2);crate(0,3);drum(4,1)
		"gantry":
			asset(0,1,1);asset(8,2,1);crate(4,3);crate(0,4)
		"berth":
			asset(12,1,1);asset(53,3,1);drum(4,4);crate(0,0)
		"loading":
			asset(10,1,1);art("fork",1,3,7,2,1);pallet(4,3)
		"fuel":
			asset(5,1,1);drum(3,3);drum(4,3);crate(2,0);pallet(0,4)
		"customs":
			room(1,1,1);crate(0,1);asset(52,4,3)
		"freight":
			asset(1,1,2);pallet(0,1);crate(4,3);crate(3,3)
		"depot":
			art("rack",1,1,14,3,1);art("rack",1,3,14,3,1);pallet(0,2);crate(4,4)
		"dispatch":
			art("belt",0,2,12,3,1);art("locker",4,1);pallet(3,4);crate(0,0)
		"aisle":
			art("shelf",1,1,14,1,3);art("shelf",3,1,14,1,3);pallet(2,4);crate(0,0)
		"packing":
			art("rack",1,0,14,3,1);art("fork",2,3,7,2,1);pallet(1,2);pallet(1,3);crate(4,0)
		"service":
			art("locker",0,0);art("locker",0,1);drum(0,3);drum(1,3);art("belt",2,1,12,3,1)
		"bulk":
			art("rack",1,2,14,3,1);pallet(3,3);pallet(1,1);pallet(0,1);crate(4,4)
		"slide":
			fill(0,0,5,5,"rubber");art("slide",1,1,14,3,1);bench(2,4);shrub(0,3);art("tree",4,0)
		"swing":
			fill(1,0,3,4,"rubber");art("swing",1,1,12,3,1);bench(1,4);art("tree",0,0);shrub(4,3)
		"wc":
			fill(0,1,5,3,"pave");art("wc",1,1,14,2,2);art("tree",4,1);shrub(0,3);bench(3,4)
		"fountain":
			fill(0,0,5,5,"pave");art("fountain",1,1,12,2,2);art("tree",4,0);bench(1,4);shrub(4,3)
		"orchard":
			art("tree",0,1);art("tree",3,1);art("tree",2,4);shrub(1,1);shrub(3,3);shrub(4,3)
		"maze":
			for p in [[0,1],[1,1],[2,1],[2,2],[4,2],[4,3],[1,4]]:shrub(p[0],p[1])
			art("tree",0,3);art("tree",4,0)
		"picnic":
			art("tree",1,1);bench(2,1);bench(1,3);art("tree",4,3);shrub(0,4)
		"garden":
			fill(2,0,1,5,"path");art("tree",0,0);art("tree",4,4)
			for y in [1,2,3]:shrub(1,y);shrub(3,y)
		"square":
			fill(0,0,5,5,"pave");art("kiosk",1,1,14,2,2);bench(1,4);art("tree",4,2);shrub(4,3)
		"stage":
			fill(0,0,5,5,"pave");art("bandstand",1,1,1,3,2)
			var p=offset+Vector2i(1,2)
			data.ladders.append([p.x,p.y,p.x,p.y+1]);reserve(p+Vector2i.DOWN)
			data.rails.append([p.x+1,p.y,0,1]);data.rails.append([p.x+1,p.y-1,0,-1])
			art("tree",4,1);shrub(0,3)
		"walk":
			asset(7,1,2);pallet(0,0);pallet(4,4);art("locker",3,0)

func districts():
	var xs=[1,pick([7,8]),14];var ys=[1,pick([7,8]),14]
	var names=[]
	if theme=="dock":
		room(0,1,1)
		names=["gantry","quay","customs","loading","berth","freight","fuel",pick(["gantry","quay","loading","fuel"])]
	elif theme=="hall":
		names=["depot","dispatch","aisle","packing","bulk","service","walk",pick(["loading","walk","bulk"]),pick(["packing","aisle","depot"])]
	else:
		names=["stage","orchard","maze","garden","picnic","fountain",pick(["slide","swing"]),pick(["wc","square"]),pick(["orchard","picnic","square"])]
		fill(0,0,n,n,"grass")
	for pos in [xs[1]-1,13]:
		fill(pos,0,1,n,"path" if theme=="park" else "lane")
	for pos in [ys[1]-1,13]:
		fill(0,pos,n,1,"path" if theme=="park" else "lane")
	names=mix(names)
	for y in ys:
		for x in xs:
			if theme=="dock" and x==1 and y==1:continue
			offset=Vector2i(x,y)
			block(names.pop_back())
	offset=Vector2i.ZERO
	# Staggered gate pieces break up long firing lanes while leaving bypasses.
	for x in [xs[1]-1,13]:
		for y in [pick([3,4]),pick([9,10,11]),pick([15,16])]:
			if not clear(Vector2i(x,y)) or rng.randi_range(0,4)==0:continue
			if theme=="park":shrub(x,y)
			elif theme=="hall":pallet(x,y)
			else:crate(x,y)
	if theme=="dock":
		for i in [0,1,4,5,6,7,9]:
			var p=pt(original.lights[i])
			if clear(p):cargo(p.x,p.y,5,1,1,original.cargo.size()+i)
	if theme=="hall":
		for x in [0,19]:
			for y in [3,10,16]:art("column",x,y)
	if theme=="park":
		for x in [0,19]:
			for y in [2,8,15]:art("lamp",x,y,5)

func avenue():
	for x in n:
		if x<7 or x>16:fill(x,0,1,n,"sidewalk")
	# The relay and exit are objectives. Other venues travel with all interiors.
	room(4,16,8)
	var left=mix([0,1,2])
	var y=1
	for slot in 3:
		var id=left[slot]
		var depth=int(original.buildings[id].d)
		if slot==2:y=23-depth
		if slot==1 and pick([true,false]):
			fill(1,y,6,depth,"violet")
			data.blocks.append(["plaza",1,y])
			art("neon",2,y+1,14,2,2);art("sign",5,y+1)
			bench(2,y+4);shrub(5,y+3);shrub(1,y+1)
		else:room(id,1,y)
		y+=depth+pick([1,2])
	var right=mix([3,5])
	room(right[0],17,1)
	if pick([true,false]):room(right[1],17,18)
	else:
		data.blocks.append(["nightmarket",17,18])
		art("neon",17,19,14,2,2);art("sign",21,19);bench(19,22);shrub(22,21);crate(18,22)
	for i in original.lights.size():
		var p=pt(original.lights[i])
		if clear(p):cargo(p.x,p.y,5,1,1,original.cargo.size()+i)
	for x in [8,14]:
		var gap=pick([0,1,2,3])
		for j in 4:
			var start=[0,5,13,19][j]
			if j==gap:
				if pick([true,false]):asset(38,x,start+1)
				continue
			asset(pick([30,31,32]),x,start+pick([0,1]))
	for p in mix([Vector2i(7,2),Vector2i(7,7),Vector2i(7,13),Vector2i(7,18),Vector2i(16,3),Vector2i(16,19),Vector2i(16,22),Vector2i(5,16)]):
		if not clear(p) or buildings.has(p):continue
		var skin=pick(["sign","shrub","box","box"])
		if skin=="box":crate(p.x,p.y)
		else:art(skin,p.x,p.y,12 if skin=="shrub" else 14)

func connected():
	var queue=[Vector2i.ZERO]
	var seen={Vector2i.ZERO:true}
	var j=0
	while j<queue.size():
		var a=queue[j];j+=1
		for d in D:
			var p=a+d
			if not inside(p) or seen.has(p) or busy.has(p):continue
			if buildings.get(a)!=buildings.get(p) and not links.has(a*n+p):continue
			seen[p]=true;queue.append(p)
	return seen.size()+busy.size()==n*n

func place(anchor:Vector2i,foe=false):
	var choices=[]
	for radius in range(1,6):
		for x in range(anchor.x-radius,anchor.x+radius+1):
			for y in range(anchor.y-radius,anchor.y+radius+1):
				var p=Vector2i(x,y)
				if not clear(p) or buildings.has(p):continue
				if foe and data.units.slice(0,4).any(func(a):return pt(a).distance_to(p)<6):continue
				if D.any(func(d):return busy.has(p+d) or buildings.has(p+d)):choices.append(p)
		if choices.size():break
	if choices.is_empty():
		invalid=true
		return anchor
	var p=pick(choices)
	reserve(p)
	return p

func create(base:Dictionary,area:String,code:int):
	theme=area;original=base;n=int(base.size)
	rng.seed=code*104729+NAMES.keys().find(area)*7919
	for attempt in 100:
		attempts=attempt+1
		data={"size":n,"cargo":[],"buildings":[],"lights":[],"ladders":[],"rails":[],"units":[],"tiles":{},"blocks":[],"area":area}
		invalid=false;busy.clear();buildings.clear();keep.clear();links.clear();caches.clear();offset=Vector2i.ZERO
		if area=="neon":
			for x in range(18,21):
				for y in range(15,18):reserve(Vector2i(x,y))
			reserve(Vector2i(16,9));reserve(Vector2i(16,10))
			avenue()
		else:districts()
		if invalid or not connected():continue
		for a in [Vector2i(4,n-8),Vector2i(n-7,7)]:caches.append(ground(place(a)))
		var anchors=[[2,15],[4,16],[2,17],[5,18],[5,8],[10,12],[15,15],[11,4],[16,3],[16,8]]
		if area=="neon":anchors=[[2,16],[4,16],[6,17],[7,20],[7,8],[10,11],[15,18],[13,6],[17,7],[20,5],[21,12],[5,4]]
		for a in anchors:
			var p=place(pt(a),data.units.size()>=4)
			data.units.append([p.x,p.y])
		if not invalid:return data
	push_error("No connected layout for "+area+" "+str(code))
	return {}
