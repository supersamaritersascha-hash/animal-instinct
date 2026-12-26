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
// Geometric cover is directional. The HUD, AI and hit preview use the same edges.
function edges(b) {
  if (high(b) || !Number.isInteger(b.x) || !Number.isInteger(b.y)) return [];
  const out = [];
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const t = propAt(b.x + dx, b.y + dy)?.t;
    if (t >= 1 && t <= 4) out.push({ dx, dy, value: t <= 2 ? 40 : 22 });
  }
  return out.sort((a, b) => b.value - a.value);
}
function protects(e, a, b) {
  const x = a.x - b.x,
    y = a.y - b.y;
  return (x || y) && x * e.dx + y * e.dy >= max(abs(x), abs(y)) * 0.55;
}
function cover(a, b) {
  return edges(b).find((e) => protects(e, a, b))?.value || 0;
}
function coverName(value) {
  return value === 40 ? "Volldeckung" : value === 22 ? "Halbdeckung" : "";
}
function coverInfo(f) {
  const kinds = [...new Set(edges(f).map((e) => coverName(e.value)))];
  return kinds.length ? " · " + kinds.join(" + ") : "";
}
function obstruction(a, b) {
  let steps = Math.ceil(dist(a, b) * 6);
  for (let i = 1; i < steps; i++) {
    let x = round(a.x + ((b.x - a.x) * i) / steps),
      y = round(a.y + ((b.y - a.y) * i) / steps);
    const h = heightAt(a) + ((heightAt(b) - heightAt(a)) * i) / steps;
    if (clouds.some((f) => f.x === x && f.y === y && abs(heightAt(f) - h) < 48))
      return "Rauch versperrt die Sicht";
    if (propAt(x, y)?.t <= 2 && h + 34 < 54)
      return "Container versperrt die Sicht";
  }
  return false;
}
function lineBlocked(a, b) {
  return !!obstruction(a, b);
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
    const error = obstruction(u, b);
    if (error) return { error };
  }
  let p = target && gun ? [] : path(u, b, target);
  if (!p || (!target && !p.length)) return { error: "Weg versperrt" };
  let cost = Math.ceil(p.length / stride[u.i]) + (target ? 1 : 0);
  if (!free && cost > u.ap)
    return { error: cost + " AP nötig · noch " + u.ap + " AP" };
  let q = { u, p, cost, target: target ? b : null };
  if (!target) return q;
  if (destructible(b))
    return { ...q, chance: 100, hits: 1, damage: 1, object: true };
  const bonus = gun && high(u) && !high(b) ? 15 : 0;
  const d = dist(u, b),
    armor = gun ? cover(u, b) : 0,
    falloff = gun
      ? round(max(0, d - (u.w === 2 ? 2 : 4)) * (u.w === 2 ? 11 : 5))
      : 0;
  const chance =
    !gun || free
      ? 100
      : clamp((u.i < 4 ? 96 : 86) + bonus - armor - falloff, 12, 98);
  let damage = [5, 3, d <= 3 ? 7 : 5, 2][u.w];
  if (u.i >= 4) damage = [4, 2, d <= 3 ? 5 : 4, 2][u.w];
  let hits = [1, 2, 1, 3][u.w];
  let f = p.at(-1) || u,
    push = u.w === 0 ? { x: b.x * 2 - f.x, y: b.y * 2 - f.y } : null;
  if (push && (blocked(push.x, push.y) || (!high(b) && high(push))))
    push = null;
  return { ...q, damage, hits, chance, armor, falloff, push, bonus };
}
function describe(q) {
  if (q.error) return q.error;
  if (!q.target)
    return (
      (high(q.p.at(-1))
        ? "Containerdach · Höhe +15 %"
        : q.cost > 1
          ? "Sprint"
          : "Laufen") +
      " · " +
      q.cost +
      " AP" +
      (q.p.some(burning) ? " · ACHTUNG! Feuer −2 LP pro Feld" : "")
    );
  let { u, target: v, chance, damage, hits, armor } = q;
  if (q.object)
    return (
      (v.t === 3
        ? "Kiste zerstören"
        : "Ölfass · 6 Schaden" + warning(blast(v, "barrel", q))) +
      "  |  " +
      (u.w > 1 ? "Zug endet" : q.cost + " AP")
    );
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
    (q.bonus ? " · Höhe +15 %" : "") +
    (armor
      ? " · " + coverName(armor) + " −" + armor + " %"
      : u.w >= 2 && edges(v).length
        ? " · Flanke offen"
        : "") +
    (u.w === 0
      ? q.push
        ? high(v) && !high(q.push)
          ? " · Sturz −3 LP"
          : burning(q.push)
            ? " · Feuer −2 LP"
            : " · Rückstoß"
        : " · Blockiert"
      : "") +
    "  |  " +
    (u.w > 1 ? u.ap + " AP · Zug endet" : q.cost + " AP")
  );
}
function rangeFor(u, limit) {
  // One bounded flood fills the range, using the same rules as a single move.
  return route(u, null, false, blocked, canStep, limit)
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .map((f) => ({ ...f, cost: Math.ceil(f.p.length / stride[u.i]) }));
}
function command(b) {
  if (busy() || !b) return;
  if (mode) return aimGrenade(b);
  if (b.i < 4) return choose(b.i);
  if (marked && b.i == null) {
    cancelAim();
    refreshActions();
    return;
  }
  const q = plan(people[selected], b);
  if (q.error) {
    if (!training) cancelAim();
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
    primed: u.w >= 2 && v && v === marked && u.raise > 0.92,
    push: null,
    destination: q.push,
    t: 0,
    walk: 0,
    from: { x: u.x, y: u.y },
    hitsPlanned: q.hits,
    hits: 0,
    total: 0,
  };
  cancelAim();
  until = 0;
  cards();
  if (!q.p.length) sfx(360, 0.08, 0.04);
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
  cancelAim();
  motion = { u, p: [], reload: true, t: 0 };
  cards();
  playSample(4);
  tip(names[u.i] + " lädt nach", 820);
}
