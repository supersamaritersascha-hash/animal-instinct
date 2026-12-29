extends RefCounted
const Art=preload("res://scripts/visual_assets.gd")
const NAMES=["Rocco","Finn","Bruno","Viktor","Pip","Jinx","Boris","Lupo"]
const ANIMALS=["Nashorn","Hai","Nilpferd","Krokodil","Ratte","Wiesel","Keiler","Wolf"]
const HP=[13,10,15,11,8,9,14,11]
const SPEED=[4,5,4,4,6,5,4,5]
const MISSIONS=["Nachtschicht","Neon Alley","The Greenhouse"]
const GOALS=["Schalte alle sechs Wachen aus.","Kopiere mit X die Daten im RELAY-Büro und erreiche die türkise Fluchtzone.","Besiege Mantis. Verlasse die rote Sprungzone vor Zugende."]
const ENEMIES=["Fliege","Wespe","Panzerbiene","Spinne","Laufkäfer","Hirschkäfer","Panzerkäfer","Mantis"]
const ARMS=[[3,6,3,8],[1,1,6,1],[2,5,2,0],[3,8,4,8],[6,2,6,3],[3,5,3,4],[2,3,2,5],[6]]
const FIRST_ACTIVE=182
const SPECIAL=[
	["Beben","Springe 3 Felder. Nachbarn erleiden 3 Schaden und Rückstoß."],
	["Blutsprung","Springe zu einem Feind in 4 Feldern. 4 Schaden und Blutung."],
	["Bollwerk","Eigenes Feld · Team im Umkreis 3 erhält 4 Schild bis zum Zugbeginn."],
	["Kiefergriff","Feind in 2 Feldern · 4 Schaden und Betäubung."],
	["Nebelsatz","Springe bis zu 4 Felder. Am Absprungort entsteht Rauch."],
	["Blitzkapsel","Ziel in 5 Feldern · Feinde im Bereich verlieren 1 AP und Präzision."],
	["Keilerstoß","Springe 4 Felder. 3 Schaden im Umkreis 1 und zerstöre Kisten."],
	["Rudelruf","Eigenes Feld · Feinde im Radius 6 bis Zugende aufdecken und markieren."]
]
static var catalog={}
static func library()->Dictionary:
	if catalog.is_empty():
		catalog=Art.read_data("rules")
		catalog.rules[168][1]="+3 Scanradius · reine Drohnensicht bleibt lautlos"
		for power in SPECIAL:catalog.rules.append([power[0],power[1],"active",1])
	return catalog

static func recruit(locked:Array=[])->Array:
	var pools=[range(8),range(10),range(8)]
	for u in locked:
		if u:
			pools[0].erase(u.kind);pools[1].erase(u.weapon);pools[2].erase(u.kit)
	for pool in pools:pool.shuffle()
	var squad=[]
	for i in 4:
		if i<locked.size() and locked[i]:
			squad.append(locked[i])
			continue
		var agent={"kind":pools[0].pop_back(),"weapon":pools[1].pop_back(),"kit":pools[2].pop_back(),"perks":[]}
		squad.append(agent)
	return squad

static func offers(agent:Dictionary,exclude:Array=[])->Array:
	var level=agent.perks.size()+1
	var options=[]
	for k in [agent.kind,8+agent.weapon,18+agent.kit]:
		var a=78+4*k
		var ids=[k*3,k*3+1,k*3+2,a,a+1].slice(0,mini(5,level+2)) if level<5 else [a+2,a+3]
		if k==agent.kind and level<5:ids.append(FIRST_ACTIVE+k)
		ids=ids.filter(func(id):return not agent.perks.has(id))
		var fresh=ids.filter(func(id):return not exclude.has(id))
		options.append((ids if fresh.is_empty() else fresh).pick_random())
	return options

static func modifiers(agent:Dictionary)->Dictionary:
	var mods={}
	for id in agent.perks:
		var skill=library().rules[id]
		mods[skill[2]]=int(mods.get(skill[2],0))+int(skill[3])
	return mods

static func valid(team:Array)->bool:
	if team.size()!=4:return false
	for u in team:
		if not u is Dictionary or not u.get("kind") in range(8) or not u.get("weapon") in range(10) or not u.get("kit") in range(8):return false
		if not u.get("perks") is Array or u.perks.size()>5:return false
		for id in u.perks:
			if id not in range(FIRST_ACTIVE) and id!=FIRST_ACTIVE+u.kind:return false
	return true
