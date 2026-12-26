const health = [13, 10, 15, 11, 7, 8, 12, 10],
  capacity = [0, 0, 2, 3],
  stride = [4, 5, 4, 4, 5, 5, 4, 4];
const foe = (a, b) => a.i < 4 !== b.i < 4;
const living = (side) => people.filter((v) => v.hp > 0 && v.i < 4 === side);
const busy = () => !!motion || phase !== "player";
function propAt(x, y) {
  return props.find(
    (o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.d,
  );
}
// Adjacent solid objects protect only their own side of a target.
function cover(a, b) {
  let dx = a.x - b.x,
    dy = a.y - b.y,
    penalty = 0;
  for (let [x, y, d] of [
    [Math.sign(dx), 0, abs(dx)],
    [0, Math.sign(dy), abs(dy)],
  ]) {
    if (!d || d < max(abs(dx), abs(dy)) * 0.55) continue;
    let t = propAt(b.x + x, b.y + y)?.t;
    if (t && t !== 5) penalty = max(penalty, t <= 2 ? 40 : 22);
  }
  return penalty;
}
function lineBlocked(a, b) {
  let steps = Math.ceil(dist(a, b) * 6);
  for (let i = 1; i < steps; i++) {
    let x = round(a.x + ((b.x - a.x) * i) / steps),
      y = round(a.y + ((b.y - a.y) * i) / steps);
    if (propAt(x, y)?.t <= 2) return true;
  }
  return false;
}
function plan(u, b) {
  const target = b.i != null,
    gun = u.w >= 2,
    free = training;
  if (!u.hp || (target && (!b.hp || !foe(u, b))))
    return { error: "Kein gültiges Ziel" };
  if (target && gun && !free) {
    if (!u.ammo) return { error: "Magazin leer · Nachladen mit N" };
    if (dist(u, b) > (u.w === 2 ? 6 : 10)) return { error: "Außer Reichweite" };
    if (lineBlocked(u, b)) return { error: "Container versperrt die Sicht" };
  }
  let p = target && gun ? [] : path(u, b, target);
  if (!p || (!target && !p.length)) return { error: "Weg versperrt" };
  let cost = Math.ceil(p.length / stride[u.i]) + (target ? 1 : 0);
  if (!free && cost > u.ap)
    return { error: cost + " AP nötig · noch " + u.ap + " AP" };
  let q = { u, p, cost, target: target ? b : null };
  if (!target) return q;
  const d = dist(u, b),
    armor = gun ? cover(u, b) : 0,
    falloff = gun
      ? round(max(0, d - (u.w === 2 ? 2 : 4)) * (u.w === 2 ? 11 : 5))
      : 0;
  const chance =
    !gun || free ? 100 : clamp((u.i < 4 ? 96 : 86) - armor - falloff, 12, 98);
  let damage = [5, 3, d <= 3 ? 7 : 5, 2][u.w];
  if (u.i >= 4) damage = [4, 2, d <= 3 ? 5 : 4, 2][u.w];
  let hits = [1, 2, 1, 3][u.w];
  let f = p.at(-1) || u,
    push = u.w === 0 ? { x: b.x * 2 - f.x, y: b.y * 2 - f.y } : null;
  if (push && blocked(push.x, push.y)) push = null;
  return { ...q, damage, hits, chance, armor, falloff, push };
}
function describe(q) {
  if (q.error) return q.error;
  if (!q.target)
    return (q.cost > 1 ? "Sprint" : "Laufen") + " · " + q.cost + " AP";
  let { u, target: v, chance, damage, hits, armor } = q;
  return (
    names[v.i] +
    " · " +
    v.hp +
    " LP  |  " +
    (hits > 1 ? hits + " × " : "") +
    damage +
    " Schaden · " +
    chance +
    " %" +
    (hits > 1 ? " je Treffer" : "") +
    (armor ? " · Deckung −" + armor + " %" : "") +
    (u.w === 0 ? (q.push ? " · Rückstoß" : " · Blockiert") : "") +
    "  |  " +
    (u.w > 1 ? u.ap + " AP · Zug endet" : q.cost + " AP")
  );
}
function rangeFor(u, limit) {
  const list = [];
  for (let x = max(0, u.x - limit); x <= min(11, u.x + limit); x++)
    for (let y = max(0, u.y - limit); y <= min(11, u.y + limit); y++) {
      if (blocked(x, y)) continue;
      const p = path(u, { x, y });
      if (p && p.length <= limit)
        list.push({ x, y, p, cost: Math.ceil(p.length / stride[u.i]) });
    }
  return list;
}
function command(b) {
  if (busy() || !b) return;
  if (b.i < 4) return choose(b.i);
  if (marked && b.i == null) {
    marked = null;
    refreshActions();
    return;
  }
  const q = plan(people[selected], b);
  if (q.error) {
    if (!training) marked = null;
    refreshActions();
    return tip(q.error);
  }
  if (!training && q.target && marked !== b) {
    marked = b;
    until = 0;
    refreshActions();
    return;
  }
  perform(q);
}
function perform(q) {
  const { u, target: v } = q;
  if (!training) {
    u.ap -= q.cost;
    if (v && u.w > 1) {
      u.ammo--;
      u.ap = 0;
    }
  }
  motion = {
    ...q,
    push: null,
    t: 0,
    walk: 0,
    from: { x: u.x, y: u.y },
    hits: 0,
    total: 0,
  };
  marked = null;
  until = 0;
  cards();
  sfx(360, 0.08, 0.04);
}
function reloadGun(u) {
  if (
    training ||
    motion ||
    !u.hp ||
    !u.ap ||
    u.w < 2 ||
    u.ammo >= capacity[u.w]
  )
    return;
  u.ammo = capacity[u.w];
  u.ap--;
  marked = null;
  motion = { u, p: [], reload: true, t: 0 };
  cards();
  playSample(4);
  tip(names[u.i] + " lädt nach", 820);
}
