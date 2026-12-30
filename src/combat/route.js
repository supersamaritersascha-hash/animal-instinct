export function route(a, b, adj, blocked, step = () => true, limit = Infinity) {
  let q = [{ x: a.x, y: a.y, p: [] }],
    seen = new Set([a.x + "," + a.y]);
  for (let f of q) {
    if (
      b &&
      (typeof adj === "function" ? adj(f,b) :
        (!adj || step(f, b)) && Math.hypot(f.x - b.x, f.y - b.y) < (adj ? 1.1 : 0.1))
    )
      return f.p;
    if (f.p.length >= limit) continue;
    for (let [dx, dy] of [
      [1, 0],
      [0, -1],
      [-1, 0],
      [0, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ]) {
      let x = f.x + dx,
        y = f.y + dy,
        key = x + "," + y;
      if (
        seen.has(key) ||
        blocked(x, y) ||
        !step(f, { x, y }) ||
        (dx * dy &&
          (blocked(f.x, y) ||
            blocked(x, f.y) ||
            !step(f, { x: f.x, y }) ||
            !step(f, { x, y: f.y })))
      )
        continue;
      seen.add(key);
      q.push({ x, y, p: f.p.concat({ x, y }) });
    }
  }
  return b ? null : q.slice(1);
}
