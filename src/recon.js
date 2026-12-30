// Floor-specific visibility and last observations are independent of camera position.
let recon = null,
  sightGuide = false,
  sightProps = null;
function resetRecon() {
  sightGuide = false;
  recon =
    team && !training && pier.foes && run?.lab?.fog !== false
      ? {
          seen: new Set(),
          visible: new Set(),
          personal: new Map(),
          memory: new Map(),
          sounds: new Map(),
          scans: [],
          revision: 0,
          stamp: "",
        }
      : null;
  refreshRecon();
}
function sightRange(a) {
  if(a.blind)return 3;
  return (a.boss || a.w === 4 ? 11 : 8) + (high(a) ? 2 : 0) + perk(a, "vision");
}
function sees(a, f) {
  if (dist(a, f) > sightRange(a)) return false;
  if ((a.w<2 || a.kit===2) && diagonalStrike(a,f) && !clouds.some(v=>sameTile(v,a)||sameTile(v,f))) return true;
  if (
    dist(a, f) <= 1 &&
    high(a) === high(f) &&
    passage(a, f) &&
    !wallTrace(a, f)
  )
    return true;
  return !obstruction(a, f, f.i == null && !high(f));
}
function radarCell(v) {
  return { x: round(v.x), y: round(v.y), deck: !!v.deck };
}
function inSight(f) {
  return !recon || recon.visible.has(cellId(radarCell(f)));
}
function discovered(f) {
  return !recon || recon.seen.has(cellId(radarCell(f)));
}
function exposed(v) {
  return (
    !recon ||
    v.i == null ||
    v.i < 4 ||
    (destructible(v) ? discovered(v) : v.tagged || inSight(v) || !!v.spotted)
  );
}
function contacts() {
  return living(false).filter(exposed);
}
function scanRadius(a) {
  return (perk(a, "scan") ? 5 : 3) + perk(a, "radar");
}
function sweep(center, radius, callback) {
  for (
    let x = max(0, center.x - radius);
    x <= min(size - 1, center.x + radius);
    x++
  )
    for (
      let y = max(0, center.y - radius);
      y <= min(size - 1, center.y + radius);
      y++
    ) {
      const f = { x, y };
      if (dist(center, f) > radius||!playableDeck(x,y)) continue;
      callback(f);
      const roof = roofs.get(x * size + y);
      if (roof?.deck) callback(roof);
    }
}
function scout(u, v) {
  const radius = scanRadius(u);
  if (recon) {
    recon.scans.push({ ...cellOf(v), radius });
    recon.stamp = "";
  }
  if (v.i >= 4 && !destructible(v)) v.tagged = true;
  if (perk(u, "scan"))
    for (const enemy of living(false))
      if (dist(v, enemy) <= 3) enemy.tagged = true;
  refreshRecon();
  return living(false).filter((a) => dist(a, v) <= radius).length;
}
function refreshRecon() {
  if (!recon) return;
  const r = recon,
    alive = living(true);
  const stamp = [
    ...alive.map((a) => a.i + "." + cellId(a) + "." + a.w+"."+sightRange(a)),

    props.length,
    ...clouds.map(cellId),
    ...props.filter((o) => o.wreck).map(cellId),
    ...Array.from(boundaries.values())
      .filter((w) => w.open || w.broken)
      .map(cellId),
  ].join("/");
  if (r.stamp !== stamp) {
    r.stamp = stamp;
    r.visible.clear();
    r.personal.clear();
    r.revision++;
    // Reuse a tile index while tracing many rays through the same scenery.
    sightProps = new Map();
    for (const o of props)
      for (let x = o.x; x < o.x + o.w; x++)
        for (let y = o.y; y < o.y + o.d; y++) sightProps.set(x * size + y, o);
    try {
      for (const a of alive) {
        const tiles = new Set();
        r.personal.set(a.i, tiles);
        sweep(a, sightRange(a), (f) => {
          if (!sees(a, f)) return;
          tiles.add(cellId(f));
          r.visible.add(cellId(f));
        });
      }
      for (const scan of r.scans)
        sweep(scan, scan.radius, (f) => r.visible.add(cellId(f)));
    } finally {
      sightProps = null;
    }
    for (const id of r.visible) r.seen.add(id);
  }
  for (const v of people.slice(4)) {
    if (!v.hp) {
      r.memory.delete(v.i);
      r.sounds.delete(v.i);
      continue;
    }
    v.spotted =
      !inSight(v) &&
      alive.some((a) => dist(a, v) <= sightRange(a) && !!cornerShot(a, v));
    if (exposed(v)) {
      const cell = radarCell(v);
      r.seen.add(cellId(cell));
      r.memory.set(v.i, { ...cell, kind: v.kind, boss: v.boss, turn });
      r.sounds.delete(v.i);
    } else {
      const old = r.memory.get(v.i);
      if (old && (turn - old.turn > 2 || inSight(old))) r.memory.delete(v.i);
    }
  }
  for (const [id, p] of r.sounds) if (turn > p.turn + 1) r.sounds.delete(id);
  if (marked && !exposed(marked)) marked = null;
  // Face only confirmed contacts or their last known world position.
  for(const u of alive){
    const visible=living(false).filter(exposed);
    const candidates=visible.length?visible:[...r.memory.values()];
    const nearest=candidates.sort((a,b)=>dist(a,u)-dist(b,u))[0];
    if(nearest)faceToward(u,nearest);
  }
}
function noteNoise(u, loud = false) {
  if (!recon && !team) return;
  if (u.i < 4) {
    if (loud)
      for (const e of living(false))
        if (!e.waiting && dist(e, u) <= 11)
          e.trail = {
            x: min(size - 1, Math.floor(u.x / 3) * 3 + 1),
            y: min(size - 1, Math.floor(u.y / 3) * 3 + 1),
            turn,
          };
    return;
  }
  if (exposed(u) || !living(true).some((a) => dist(a, u) <= (loud ? 14 : 8)))
    return;
  // Quantize to a sector. A sound is never a target or a tracking beacon.
  const sector = (n) => clamp(Math.floor(n / 4) * 4 + 1.5, 0, size - 1);
  recon.sounds.set(u.i, { x: sector(u.x), y: sector(u.y), turn, loud });
}
function intelTurn() {
  if (!recon) return;
  recon.scans = [];
  recon.stamp = "";
  refreshRecon();
}
function faceIdleGuards(){
  if(training||motion)return;
  const allies=living(true);
  for(const u of living(false)){
    if(u.waiting||u.stunned||u.down||!u.hp)continue;
    // Use the enemy's own sight and corner rules, not the player's knowledge.
    const candidates=allies.filter(a=>!recon&&!insectAI(u)||sees(u,a)||(dist(u,a)<=sightRange(u)&&cornerShot(u,a)));
    const nearest=candidates.sort((a,b)=>dist(u,a)-dist(u,b)||a.i-b.i)[0];
    if(nearest)faceToward(u,nearest);
    else if(u.trail&&turn-u.trail.turn<=2)faceToward(u,u.trail);
  }
}
function watchTargets(u) {
  if (!recon && !insectAI(u)) return living(true);
  const targets = living(true).filter(
    (a) => sees(u, a) || (dist(u, a) <= sightRange(u) && cornerShot(u, a)),
  );
  if (targets.length) {
    targets.sort((a, b) => dist(a, u) - dist(b, u));
    u.trail = { ...cellOf(targets[0]), turn };
    for (const buddy of living(false))
      if (!buddy.waiting && dist(u, buddy) <= 8) buddy.trail = { ...u.trail };
  }
  return targets;
}
function searchLastContact(u) {
  const goal = u.trail;
  if (goal && turn - goal.turn <= 2 && dist(u, goal) > 1) {
    const route = path(u, goal) || path(u, goal, true);
    if (route?.length) {
      const q = plan(u, route[min(route.length, u.pace) - 1]);
      if (!q.error) return perform(q);
    }
  }
  u.trail = null;
  u.ap = 0;
  const spots = rangeFor(u, Math.min(3, u.pace)).filter(
    (f) => !f.p.some(burning),
  );
  if (spots.length) {
    const f = spots[(turn * 37 + u.i * 19) % spots.length];
    guardWalk(u, f.p, "patrol");
  }
}
