const roofs = new Map(),
  roofEdges = new Map();
let size = 12,
  viewTurn = 0;
// Only the projection rotates: all rules and saved games use world coordinates.
function viewCoords({ x, y }, turn = viewTurn) {
  const n = size - 1;
  switch (turn) {
    case 1:
      return { x: n - y, y: x };
    case 2:
      return { x: n - x, y: n - y };
    case 3:
      return { x: y, y: n - x };
    default:
      return { x, y };
  }
}
function worldCoords(f) {
  return viewCoords(f, (4 - viewTurn) % 4);
}
function viewDelta(dx, dy) {
  switch (viewTurn) {
    case 1:
      return [-dy, dx];
    case 2:
      return [-dx, -dy];
    case 3:
      return [dy, -dx];
    default:
      return [dx, dy];
  }
}
function groundWorld(a, b) {
  return worldCoords({
    x: (b / 24 + size - 1 + a / 56) / 2,
    y: (b / 24 + size - 1 - a / 56) / 2,
  });
}
function faceToward(u, v, from = u) {
  const dx = v.x - from.x,
    dy = v.y - from.y;
  if (dx || dy) u.facing = [dx, dy];
  faceView(u);
}
function faceView(u) {
  const [dx, dy] = viewDelta(...(u.facing || [u.i < 4 ? 1 : -1, 0]));
  u.dir = Math.sign(dx - dy) || u.dir || 1;
}
function ladderScreen(x, y, i, j) {
  const [a, b] = pos({ x, y }),
    [dx, dy] = viewDelta(i - x, j - y);
  return {
    a,
    b,
    lx: a + 28 * (dx - dy),
    ly: b + 12 * (dx + dy),
    slope: (-(dx - dy) * 3 * (dx + dy)) / 7,
  };
}
function projectProp(o) {
  [o.a, o.b] = groundPos({ x: o.x + (o.w - 1) / 2, y: o.y + (o.d - 1) / 2 });
  o.z = o.b + (o.w + o.d - 2) * 12;
  return o;
}
const propDepth = (o) => (viewTurn % 2 ? o.w : o.d);
function rebuildRoofs() {
  roofs.clear();
  roofEdges.clear();
  size = pier.size || 12;
  for (const [x, y, t, w = 1, d = 1] of pier.cargo) {
    if (
      t > 2 ||
      !pier.ladders.some(([i, j]) => i >= x && i < x + w && j >= y && j < y + d)
    )
      continue;
    for (let a = x; a < x + w; a++)
      for (let b = y; b < y + d; b++) roofs.set(a * size + b, { x: a, y: b });
  }
  for (const [x, y, dx, dy] of pier.rails || []) {
    const key = x * size + y;
    if (!roofs.has(key)) continue;
    if (!roofEdges.has(key)) roofEdges.set(key, []);
    roofEdges.get(key).push({ dx, dy, value: 22 });
  }
}
rebuildRoofs();
const high = ({ x, y }) =>
  Number.isInteger(x) &&
  Number.isInteger(y) &&
  y >= 0 &&
  y < size &&
  roofs.has(x * size + y);
const heightAt = (f) => (high(f) ? 54 : 0);
function canStep(a, b) {
  if (high(a) === high(b)) return true;
  const [top, base] = high(a) ? [a, b] : [b, a];
  return pier.ladders.some(
    ([x, y, i, j]) =>
      top.x === x && top.y === y && base.x === i && base.y === j,
  );
}
function pos(f) {
  const [x, y] = groundPos(f);
  return [x, y - (f.lift ?? heightAt(f))];
}
function groundPos(f) {
  const { x, y } = viewCoords(f);
  return [(x - y) * 56, (x + y - (size - 1)) * 24];
}
function dist(a, b) {
  return hypot(a.x - b.x, a.y - b.y);
}
const blocked = (x, y) =>
  x < 0 ||
  y < 0 ||
  x >= size ||
  y >= size ||
  props.some(
    (o) =>
      !(o.t <= 2 && high({ x, y })) &&
      x >= o.x &&
      x < o.x + o.w &&
      y >= o.y &&
      y < o.y + o.d,
  ) ||
  people.some((u) => u.hp > 0 && u.x === x && u.y === y);
function path(a, b, adj = false) {
  return route(a, b, adj, blocked, canStep);
}
