extends RefCounted
## Pure world-state model: no camera or render coordinates. 4-neighbour BFS
## is intentionally limited to the ground plane for this first port milestone.
const DIRS = [Vector2i.RIGHT, Vector2i.DOWN, Vector2i.LEFT, Vector2i.UP]
const INVALID = Vector2i(-1, -1)

var size: int = 0
var map_data: Dictionary
var props: Array[Dictionary] = []
var fixed_blocked: Dictionary = {}
var units: Array[Dictionary] = []

func load_terminal() -> void:
	map_data = JSON.parse_string(FileAccess.get_file_as_string("res://assets/maps/terminal.json"))
	size = int(map_data.size)
	props.clear()
	fixed_blocked.clear()
	units.clear()
	for cargo in map_data.cargo:
		var at = Vector2i(int(cargo[0]), int(cargo[1]))
		var extent = Vector2i(int(cargo[3]) if cargo.size() > 3 else 1, int(cargo[4]) if cargo.size() > 4 else 1)
		var item = {"cell": at, "extent": extent, "kind": int(cargo[2])}
		props.append(item)
		reserve(at, extent)
	for light in map_data.lights:
		var at = Vector2i(int(light[0]), int(light[1]))
		props.append({"cell": at, "extent": Vector2i.ONE, "kind": 5})
		reserve(at, Vector2i.ONE)
	for building in map_data.buildings:
		var at = Vector2i(int(building.x), int(building.y))
		var extent = Vector2i(int(building.w), int(building.d))
		props.append({"cell": at, "extent": extent, "kind": 20, "title": building.title, "color": Color.html(building.color)})
		reserve(at, extent)
	for i in props.size():
		props[i].visual_id = i
	var labels = ["Rocco", "Finn", "Bruno", "Viktor", "Fliege", "Wespe", "Panzerbiene", "Spinne", "Fliege", "Wespe"]
	for i in map_data.units.size():
		var pair = map_data.units[i]
		var at = Vector2i(int(pair[0]), int(pair[1]))
		units.append({"cell": at, "name": labels[i], "kind": i if i < 4 else 4 + (i-4)%4, "ally": i < 4})

func reserve(at: Vector2i, extent: Vector2i) -> void:
	for x in range(at.x, at.x + extent.x):
		for y in range(at.y, at.y + extent.y):
			fixed_blocked[Vector2i(x, y)] = true

func in_bounds(cell: Vector2i) -> bool:
	return cell.x >= 0 and cell.y >= 0 and cell.x < size and cell.y < size

func occupant(cell: Vector2i) -> int:
	for i in units.size():
		if units[i].cell == cell:
			return i
	return -1

func walkable(cell: Vector2i, moving: int = -1) -> bool:
	if not in_bounds(cell) or fixed_blocked.has(cell):
		return false
	var who = occupant(cell)
	return who == -1 or who == moving

func path_to(index: int, target: Vector2i) -> Array[Vector2i]:
	var empty: Array[Vector2i] = []
	if index < 0 or index >= units.size() or not units[index].ally:
		return empty
	var start: Vector2i = units[index].cell
	if start == target or not walkable(target, index):
		return empty
	var came_from: Dictionary = {start: start}
	var frontier: Array[Vector2i] = [start]
	var cursor = 0
	while cursor < frontier.size():
		var cell = frontier[cursor]
		cursor += 1
		if cell == target:
			var route: Array[Vector2i] = []
			while cell != start:
				route.push_front(cell)
				cell = came_from[cell]
			return route
		for delta in DIRS:
			var next: Vector2i = cell + delta
			if not came_from.has(next) and walkable(next, index):
				came_from[next] = cell
				frontier.append(next)
	return empty

func step(index: int, cell: Vector2i) -> bool:
	var start: Vector2i = units[index].cell
	if abs(cell.x-start.x) + abs(cell.y-start.y) != 1 or not walkable(cell, index):
		return false
	units[index].cell = cell
	return true
