const roofs = new Map();
for (const [x, y, t, w = 1, d = 1] of pier.cargo) {
  if (
    t > 2 ||
    !pier.ladders.some(([i, j]) => i >= x && i < x + w && j >= y && j < y + d)
  )
    continue;
  for (let a = x; a < x + w; a++)
    for (let b = y; b < y + d; b++) roofs.set(a * 20 + b, { x: a, y: b });
}
const high = ({ x, y }) =>
  Number.isInteger(x) && Number.isInteger(y) && roofs.has(x * 20 + y);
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
function groundPos({ x, y }) {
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
