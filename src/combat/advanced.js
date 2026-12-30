// Reactions, status timers and contextual actions share the normal turn resolver.
const fieldCombat = () => !!team && !training;
const automatic = (u) => [3, 5, 6].includes(u.w);
function critOdds(u, v, armor) {
  if (!fieldCombat() || destructible(v)) return 0;
  return min(
    90,
    (u.i < 4 ? 10 : 4) +
      perk(u, "crit") +
      (v.tagged ? 10 : 0) +
      (high(u) && !high(v) ? 10 : 0) +
      (!armor && edges(v).length ? 10 : 0),
  );
}
function inflict(v, type, strength = 1) {
  if (!fieldCombat() || !v.hp) return;
  if (type === "stun") {
    v.stunned = true;
    v.ap = 0;
    v.scatter = false;
  }
  if (type === "bleed") v.bleed = 2;
  if (type === "poison") {
    v.poison = 3;
    v.venom = max(v.venom || 0, strength);
  }
}
function statusText(v) {
  return [
    v.blind && "GEBLENDET",
    v.bit && "BISS",
    v.breached && "RÜSTUNG OFFEN",
    v.designated && "Ziel",
    incomingSting(v) && "STACHEL !",
    v.vulnerable && "Offen",
    v.screen && !v.stunned && "Schutz",
    v.i < 4 && webAt(v) && "Netz",
    v.bleed && "Blutung " + v.bleed,
    v.poison && "Gift " + v.poison,
    v.pinned && "Druck −" + v.pinned + " AP",
  ]
    .filter(Boolean)
    .join(" · ");
}
function cure(v) {
  v.poison = v.bleed = v.venom = 0;
}
function tickEffects(side) {
  for (const v of living(side)) {
    if (!v.poison && !v.bleed) continue;
    const text = statusText(v),
      n = (v.poison ? v.venom : 0) + (v.bleed ? 1 : 0);
    if (v.poison && !--v.poison) v.venom = 0;
    if (v.bleed) v.bleed--;
    const loss = wound(v, n);
    if (exposed(v))
      historyLog.unshift(
        "R" + turn + "   " + names[v.i] + " · " + text + " −" + loss + " LP",
      );
  }
  refreshRecon();
  if (living(true).length && !missionWon()) return false;
  phase = living(true).length ? "victory" : "defeat";
  delay = 0.8;
  cards();
  return true;
}
function suppressionPlan(u, v) {
  if (
    !fieldCombat() ||
    !automatic(u) ||
    !v?.hp ||
    v.i < 4 ||
    destructible(v) ||
    !exposed(v)
  )
    return { error: "Sichtbaren Gegner wählen" };
  if (v.pinned || v.stunned)
    return { error: "Ziel bereits unterdrückt oder betäubt" };
  const q = plan(u, v);
  if (q.error) return q;
  return { ...q, suppress: true, chance: 100, damage: 0, crit: 0, cost: 1 };
}
function toggleSuppression() {
  const u = people[selected];
  if (busy() || !fieldCombat() || !automatic(u) || !u.ap || !u.ammo) return;
  const off = mode === "suppress";
  cancelAim();
  if (!off) mode = "suppress";
  until = 0;
  cards();
}
function suppress(v) {
  const u = people[selected],
    q = suppressionPlan(u, v);
  if (q.error) {
    aimTile = null;
    refreshActions();
    return tip(q.error);
  }
  if (aimTile !== v) {
    aimTile = v;
    until = 0;
    refreshActions();
    return;
  }
  perform(q);
}
// Interrupt only after a completed step. A counter never pushes the mover
// off its route, spends AP, or rolls a second katana hit.
function counter(move) {
  const v = move.u;
  if (!fieldCombat() || v.stunned || !exposed(v)) return false;
  for (const u of living(true)) {
    if (
      u.w >= 2 ||
      !meleeReach(u,v) ||
      (!diagonalStrike(u,v) && wallTrace(u, v, true)) ||
      high(u) !== high(v)
    )
      continue;
    if (u.counterTurn !== turn) {
      u.counters = 0;
      u.counterTurn = turn;
    }
    if (u.counters >= 1 + perk(u, "riposte") || move.countered?.includes(u.i))
      continue;
    const q = plan({ ...u, ap: 1 }, v);
    if (q.error || q.p.length) continue;
    (move.countered ??= []).push(u.i);
    u.counters++;
    perform({
      ...q,
      u,
      cost: 0,
      hits: 1,
      push: null,
      resume: move,
      counter: true,
    });
    tip(names[u.i] + " · Nahkampfkonter", 850);
    return true;
  }
  return false;
}
function breachAt(u) {
  if (!fieldCombat() || !u.hp || high(u)) return null;
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    const to = { x: u.x + dx, y: u.y + dy },
      w = partition(u, to);
    if (w?.door && !w.open && !w.broken) return { w, to };
  }
}
function breach() {
  const u = people[selected],
    entry = breachAt(u);
  if (busy() || !u.ap || !entry) return;
  const { w, to } = entry;
  u.ap--;
  cancelAim();
  w.broken = true;
  w.open = true;
  forceRoof = false;
  shake = 5;
  playSample(0, 1.3);
  noteNoise(u, true);
  const v = living(false).find((e) => sameTile(e, to));
  if (v) inflict(v, "stun");
  refreshRecon();
  motion = {
    u,
    p: [],
    target: v,
    report: "Tür aufgebrochen" + (v ? " · Gegner betäubt" : ""),
  };
  resolve();
}
function rescueTarget(u) {
  if (!fieldCombat() || !u.hp) return;
  return people
    .slice(0, 4)
    .find(
      (v) =>
        !v.hp &&
        !v.revived &&
        dist(u, v) === 1 &&
        high(u) === high(v) &&
        passage(u, v) &&
        !wallTrace(u, v, true) &&
        !blocked(v.x, v.y, v.deck),
    );
}
function revive() {
  const u = people[selected],
    v = rescueTarget(u);
  if (busy() || !u.ap || !v) return;
  cancelAim();
  u.ap--;
  cure(v);
  if(run?.op)u.fieldXP=(u.fieldXP||0)+15;
  Object.assign(v, {
    hp: min(v.maxHp, 4 + perk(u, "rescue")),
    revived: true,
    down: 0,
    hurt: 0,
    ap: 0,
    watch: false,
    stunned: false,
  });
  const [x, y] = pos(v);
  fx.push({
    type: 4,
    x,
    y: y - 80,
    t: 0,
    life: 1.2,
    col: cyan,
    text: "+" + v.hp + " LP",
  });
  sfx(600, 0.27, 0.055, 0.1);
  motion = {
    u,
    p: [],
    report: names[v.i] + " wiederbelebt · ab nächster Runde aktiv"+(run?.op?" · nächster Einsatz Pause":""),
  };
  resolve();
}
const isCar = (o) => o?.t >= 6 && o.t <= 10;
const fuelTargets = new WeakMap();
function fuelTarget(o, f) {
  if (
    !isCar(o) ||
    o.wreck ||
    !inSight(f) ||
    !fieldCombat() ||
    mode ||
    people[selected].w < 2
  )
    return null;
  if (!fuelTargets.has(o)) fuelTargets.set(o, new Map());
  const cache = fuelTargets.get(o),
    key = cellId(f);
  if (!cache.has(key))
    cache.set(key, { ...f, car: o, i: 8, t: 3, duck: 0, hp: 1 });
  return cache.get(key);
}
function shootTank(m, v) {
  if (!v.car.damage) {
    v.car.damage = 1;
    m.report = "Tank beschädigt · nächster Treffer zündet";
    playSample(4);
  } else destroy(m, v, "vehicle");
}
