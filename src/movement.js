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
  people.some((u) => u.x === x && u.y === y);
function path(a, b, adj = false) {
  return route(a, b, adj, blocked);
}
function command(b) {
  if (motion || !b) return;
  if (b.i < 4) return choose(b.i);
  let u = people[selected],
    enemy = b.i >= 4,
    p = enemy && u.w > 1 ? [] : path(u, b, enemy);
  if (!p) return tip("Weg versperrt");
  if (!p.length && !enemy) return;
  motion = {
    u,
    p,
    target: enemy ? b : null,
    t: 0,
    walk: 0,
    from: { x: u.x, y: u.y },
    hits: 0,
  };
  sfx(360, 0.08, 0.04);
  until = 0;
}
