const gear = { frag: "Splittergranate", smoke: "Rauchgranate" };
const sameTile = (a, b) =>
  a && b && a.x === b.x && a.y === b.y && !!a.deck === !!b.deck;
const burning = (f) => fires.some((v) => sameTile(v, f));
const destructible = (o) => o?.t === 3 || o?.t === 4;
function cancelAim() {
  mode = null;
  aimTile = null;
  marked = null;
}
function selectGrenade(kind) {
  const u = people[selected];
  if (busy() || training || !stock[kind] || !u.ap) return;
  const toggle = mode === kind;
  cancelAim();
  if (!toggle) mode = kind;
  until = 0;
  cards();
}
function throwError(u, f) {
  if (!u.ap || !stock[mode]) return "Keine Granate oder AP übrig";
  if (dist(u, f) > 6) return "Wurfweite überschritten · maximal 6 Felder";
  if (wallTrace(u, f)) return "Gebäude versperrt den Wurf";
  const obj = propAt(f.x, f.y);
  if (
    obj &&
    !high(f) &&
    !destructible(obj) &&
    !isCar(obj) &&
    ![11, 12].includes(obj.t)
  )
    return "Kein freies Wurfziel";
}
function aimGrenade(f) {
  const u = people[selected],
    error = throwError(u, f);
  if (error) {
    aimTile = null;
    refreshActions();
    return tip(error);
  }
  until = 0;
  if (!sameTile(aimTile, f)) {
    aimTile = cellOf(f);
    refreshActions();
    return;
  }
  u.ap--;
  stock[mode]--;
  faceToward(u, f);
  motion = { u, p: [], t: 0, grenade: mode, to: aimTile };
  cancelAim();
  cards();
  sfx(240, 0.12, 0.04);
}
// All fields affected by the blast, including any secondary barrels.
// A unit takes the strongest hit once, including in overlapping explosions.
function blast(f, kind, attack = null) {
  const centers = [f],
    waves = [f],
    exploding = new Set(),
    tiles = new Map(),
    objects = new Set(),
    damage = new Map();
  // Enqueue every square of the fuelled vehicle once, even in a chain reaction.
  for (const center of waves) {
    for (let x = max(0, center.x - 1); x <= min(size - 1, center.x + 1); x++)
      for (
        let y = max(0, center.y - 1);
        y <= min(size - 1, center.y + 1);
        y++
      ) {
        const here = layerCell(x, y, center),
          o = here.deck ? null : propAt(x, y);
        if (wallTrace(center, here)) continue;
        if (high(center) !== high(here) || (!high(here) && o?.t <= 2)) continue;
        const key = x * size + y;
        tiles.set(key, here);
        if (kind === "smoke") continue;
        if (isCar(o) && !o.wreck && o.damage && !exploding.has(o)) {
          exploding.add(o);
          centers.push({ x: o.x + (o.w - 1) / 2, y: o.y + (o.d - 1) / 2 });
          for (let i = o.x; i < o.x + o.w; i++)
            for (let j = o.y; j < o.y + o.d; j++) waves.push({ x: i, y: j });
        }
        if (
          (destructible(o) || o?.t === 11 || o?.t === 12) &&
          !objects.has(o)
        ) {
          objects.add(o);
          if (o.t === 4 && (kind !== "barrel" || !sameTile(o, f))) {
            centers.push(o);
            waves.push(o);
          }
        }
        const v = people.find(
          (v) =>
            v.hp &&
            sameTile(attack?.u === v ? (attack.p.at(-1) ?? v) : v, here),
        );
        if (v)
          damage.set(
            v,
            max(
              damage.get(v) || 0,
              center === f
                ? ({ frag: 4, launcher: 5, charge: 7 }[kind] ?? 6)
                : 6,
            ),
          );
      }
  }
  return { centers, tiles: [...tiles.values()], objects, damage, exploding };
}
function warning(area) {
  const allies = [],
    enemies = [];
  for (const [v, n] of area.damage)
    if (exposed(v))
      (v.i < 4 ? allies : enemies).push(
        names[v.i] + " −" + min(max(0, armouredDamage(v,n,area.source||people[selected],area.primary)-(v.barrier||0)),v.hp),
      );
  return (
    (area.exploding?.size
      ? " · FAHRZEUGEXPLOSION"
      : area.centers.length > 1
        ? " · Kettenreaktion"
        : "") +
    (enemies.length ? " · " + enemies.join(", ") : "") +
    (allies.length ? " · ACHTUNG! " + allies.join(", ") : "")
  );
}
function wound(v,n,u=null,primary=false) {
  const loss = min(v.hp, absorb(v,n,u,primary));
  v.hurt = 1;
  if (training) return 0;
  v.hp -= loss;
  if(loss)hurtVoice(v,loss);
  if (v.boss && loss && phase === "player") v.recoilPending = true;
  if (!v.hp) {
    v.down = 0.001;
    v.ap = 0;
    v.watch = false;
  }
  if (!exposed(v)) return loss;
  const [x, y] = pos(v);
  fx.push({
    type: 4,
    x,
    y: y - 83,
    t: 0,
    life: 1.15,
    text: "−" + loss,
    col: v.i < 4 ? red : yellow,
  });
  return loss;
}
function ignite(v) {
  if (!burning(v) || training || perk(v, "fire")) return;
  const n = wound(v, 2);
  if (!exposed(v)) return;
  historyLog.unshift(
    "R" + turn + "   Feuer · " + names[v.i] + " −" + n + " LP",
  );
  tip(names[v.i] + " · Feuer −" + n + " LP", 950);
}
function destroy(m, f, kind) {
  if (kind !== "smoke") noteNoise(m.u || people[selected], true);
  if (kind === "crate") {
    props = props.filter((o) => o !== f);
    f.hp = 0;
    m.report = "Holzkiste zerstört";
    return;
  }
  const area = m.area ?? blast(f, kind);
  if (kind === "smoke") {
    clouds.push(...area.tiles.filter(f=>!clouds.some(p=>sameTile(p,f))));
    m.report = "Rauch schützt bis zur nächsten Runde";
    sfx(75, 0.75, 0.14, 1);
    return;
  }
  m.report =
    ({
      frag: gear.frag,
      launcher: weapons[7],
      charge: extras[6][0],
      fire: weapons[9],
      vehicle: "Fahrzeug",
    }[kind] ?? "Ölfass") +
    (m.critical ? " · KRIT" : "") +
    warning(area);
  const vehicles = new Set();
  for (const tile of area.tiles) {
    if (!high(tile) && kind !== "fire")
      for (const [dx, dy] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const w = partition(tile, { x: tile.x + dx, y: tile.y + dy });
        if (w?.glass || w?.door) w.broken = true;
      }
    const car = !tile.deck && propAt(tile.x, tile.y);
    if (isCar(car) && !car.wreck) vehicles.add(car);
  }
  for (const car of vehicles) {
    car.damage = (car.damage || 0) + 1;
    car.wreck = area.exploding?.has(car) || false;
    if (car.wreck) fires.push({ x: car.x, y: car.y, expires: turn + 2 });
  }
  for (const o of area.objects) {
    o.hp = 0;
    if (o.t === 4) fires.push({ x: o.x, y: o.y, expires: turn + 2 });
  }
  props = props.filter((o) => !area.objects.has(o));
  for (const [v, n] of area.damage) {
    const loss = wound(v,n,m.u,kind==="launcher"||kind==="fire");
    if (loss && v.i >= 4) {
      if (kind === "launcher" && perk(m.u, "shrapnel")) inflict(v, "bleed");
      if (kind === "fire" && perk(m.u, "gas")) inflict(v, "poison");
    }
  }
  for (const center of area.centers) {
    const [x, y] = pos(center);
    fx.push({ type: 5, x, y, t: 0, life: 0.67 });
    for (let j = 0; j < 36; j++)
      fx.push({
        type: 3,
        x,
        y: y - 8,
        vx: (Math.random() - 0.5) * 410,
        vy: Math.random() * 245 - 255,
        t: 0,
        life: 0.38 + Math.random() * 0.49,
        col: [yellow, "#ff6337", "#ffecbd", ink][j % 4],
      });
  }
  webs = webs.filter((w) => !burning(w));
  if (!area.centers.length) return;
  shake = 10;
  playSample(9, 3.8);
}
function overwatch() {
  const u = people[selected];
  if (busy() || training || !canWatch(u.w) || !u.ap || !u.ammo) return;
  cancelAim();
  u.watchAP = u.ap;
  u.ap = 0;
  u.watch = true;
  motion = { u, p: [], report: "Feuerüberwachung aktiv" };
  resolve();
}
// Suspend the enemy's route rather than issuing another move or charging AP twice.
function interrupt(move) {
  if (phase !== "enemy" || move.u.i < 4 || !move.u.hp) return false;
  if (move.u.stunned) return false;
  if (counter(move)) return true;
  for (const u of living(true)) {
    if (!u.watch) continue;
    const q = plan({ ...u, ap: u.watchAP }, move.u);
    if (q.error) continue;
    u.watch = false;
    perform({ ...q, u, cost: 0, chance: max(1, q.chance - 15), resume: move });
    tip(names[u.i] + " · Reaktionsfeuer", 850);
    return true;
  }
  return false;
}
