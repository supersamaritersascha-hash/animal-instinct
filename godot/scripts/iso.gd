extends RefCounted
## Same projection as HTML v0.8.1. Rotation changes only view coordinates.
const HALF_W = 56.0
const HALF_H = 24.0

static func view_cell(cell: Vector2, size: int, turn: int) -> Vector2:
	var n: float = size - 1
	match posmod(turn, 4):
		1: return Vector2(n-cell.y, cell.x)
		2: return Vector2(n-cell.x, n-cell.y)
		3: return Vector2(cell.y, n-cell.x)
		_: return cell

static func project(cell: Vector2, size: int, turn: int) -> Vector2:
	var v = view_cell(cell, size, turn)
	return Vector2((v.x-v.y)*HALF_W, (v.x+v.y-(size-1))*HALF_H)

static func unproject(screen: Vector2, size: int, turn: int) -> Vector2:
	var a = screen.x/HALF_W
	var b = screen.y/HALF_H + size-1
	return view_cell(Vector2((b+a)/2, (b-a)/2), size, -turn)

static func direction(delta: Vector2, turn: int) -> Vector2:
	match posmod(turn, 4):
		1: return Vector2(-delta.y, delta.x)
		2: return -delta
		3: return Vector2(delta.y, -delta.x)
		_: return delta

static func diamond(p: Vector2, scale: float = 1.0) -> PackedVector2Array:
	return PackedVector2Array([p+Vector2(0,-HALF_H)*scale,p+Vector2(HALF_W,0)*scale,p+Vector2(0,HALF_H)*scale,p+Vector2(-HALF_W,0)*scale])
