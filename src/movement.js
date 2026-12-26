function pos({ x, y }) {
  return [(x - y) * 56, (x + y - 11) * 24];
}
function dist(a, b) {
  return hypot(a.x - b.x, a.y - b.y);
}
const blocked = (x, y) =>
  x < 0 ||
  y < 0 ||
  x > 11 ||
  y > 11 ||
  props.some((o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.d) ||
  people.some((u) => u.hp > 0 && u.x === x && u.y === y);
function path(a, b, adj = false) {
  return route(a, b, adj, blocked);
}
