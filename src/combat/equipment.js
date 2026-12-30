const capacity = [0, 0, 2, 3, 2, 2, 4, 1, 1, 3],
  ranges = [1, 1, 6, 10, 14, 9, 6, 9, 9, 4],
  power = [5, 3, 7, 2, 8, 2, 2, 5, 6, 5],
  times = [
    [0.42],
    [0.22, 0.43],
    [0.24],
    [0.22, 0.33, 0.44],
    [0.36],
    [0.2, 0.295, 0.39, 0.485, 0.58],
    [0.19, 0.28],
    [0.22],
    [0.28],
    [0.23],
  ],
  muzzle = [0, 0, 31, 31, 44, 37, 23, 30, 31, 35];
const ends = (w) => w > 1 && w !== 6,
  canWatch = (w) => w > 1 && w !== 7 && w !== 9;
const startingGear = () => [
  [0, 0],
  [1, 1],
  [2, 5],
  [3, 4],
];
let loadout = startingGear();
function equipment(i, override) {
  const [w, kit] = i < 4 ? loadout[i] : [override ?? enemyArms[i - 4]];
  return {
    w,
    kit,
    ammo: capacity[w],
    uses: extras[kit]?.[2] || 0,
    barrier: 0,
    tagged: false,
    stunned: false,
  };
}
function cone(u, b) {
  const tiles = [],
    damage = new Map(),
    objects = new Set(),
    centers = [];
  for (let x = max(0, u.x - 4); x <= min(size - 1, u.x + 4); x++)
    for (let y = max(0, u.y - 4); y <= min(size - 1, u.y + 4); y++) {
      const f = layerCell(x, y, u),
        d = dist(u, f);
      if (!d || d > 4 || high(f) !== high(u) || lineBlocked(u, f)) continue;
      if (
        ((x - u.x) * (b.x - u.x) + (y - u.y) * (b.y - u.y)) / (d * dist(u, b)) <
        0.89
      )
        continue;
      tiles.push(f);
      const o = f.deck ? null : propAt(x, y);
      if (destructible(o)) objects.add(o);
      const v = people.find((v) => v.hp && sameTile(v, f));
      if (v) damage.set(v, 5);
    }
  const affected = [...tiles];
  const exploding = new Set();
  for (const f of tiles) {
    const o = !f.deck && propAt(f.x, f.y);
    if (isCar(o) && o.damage && !o.wreck && !exploding.has(o)) {
      const chain = blast(f, "vehicle");
      for (const car of chain.exploding) exploding.add(car);
      centers.push(...chain.centers);
      for (const p of chain.objects) objects.add(p);
      for (const t of chain.tiles)
        if (!affected.some((a) => sameTile(a, t))) affected.push(t);
      for (const [v, n] of chain.damage)
        damage.set(v, max(n, damage.get(v) || 0));
    }
  }
  for (const o of objects) {
    if (o.t !== 4 || centers.includes(o)) continue;
    const chain = blast(o, "barrel");
    centers.push(...chain.centers);
    for (const car of chain.exploding) exploding.add(car);
    for (const p of chain.objects) objects.add(p);
    for (const f of chain.tiles)
      if (!affected.some((a) => sameTile(a, f))) affected.push(f);
    for (const [v, n] of chain.damage)
      damage.set(v, max(n, damage.get(v) || 0));
  }
  return { centers, damage, tiles: affected, cone: tiles, objects, exploding };
}
function plating(v){
  if(v?.i<4||v?.breached||destructible(v))return 0;
  return (v?.plating||0)+Number(traitIs(v,11)||traitIs(v,12));
}
const penetration=(u,primary=false)=>perk(u,"penetration")+(primary?perk(u,"piercing"):0);
function armouredDamage(v,n,u,primary){
  if(!u||n<=0)return n;
  return max(1,n-max(0,plating(v)-penetration(u,primary)));
}
function absorb(v, n,u=null,primary=false) {
  n=armouredDamage(v,n,u,primary);
  if (n > 0 && !v.breached && traitIs(v, 6) && v.chitinTurn !== turn) {
    v.chitinTurn = turn;
    n = max(0,n-max(0,2-max(0,penetration(u,primary)-plating(v))));
    skillSignal(v, "Chitinpanzer");
  }
  if (n > 0 && perk(v, "soak") && v.soaked !== turn) {
    v.soaked = turn;
    n = max(0, n - perk(v, "soak"));
  }
  const saved = min(v.barrier || 0, n);
  if (saved) {
    v.barrier -= saved;
    const [x, y] = pos(v);
    fx.push({
      type: 4,
      x: x - 18,
      y: y - 65,
      t: 0,
      life: 0.8,
      text: "Schild −" + saved,
      col: cyan,
    });
  }
  return n - saved;
}
function pullDestination(u, v) {
  if (traitIs(v, 10)) return null;
  const dx = v.x - u.x,
    dy = v.y - u.y;
  const to =
    abs(dx) >= abs(dy)
      ? { x: u.x + Math.sign(dx), y: u.y }
      : { x: u.x, y: u.y + Math.sign(dy) };
  if (u.deck) to.deck = true;
  if (wallTrace(u, v, true)) return null;
  if (sameTile(v, to) || high(to) !== high(u)) return null;
  const steps = Math.ceil(dist(v, to) * 5);
  for (let j = 1; j <= steps; j++) {
    const x = round(v.x + ((to.x - v.x) * j) / steps),
      y = round(v.y + ((to.y - v.y) * j) / steps);
    if (
      !sameTile(layerCell(x, y, u), v) &&
      (blocked(x, y, u.deck) || high(layerCell(x, y, u)) !== high(u))
    )
      return null;
  }
  return to;
}
function kitPlan(u, v) {
  const k = u.kit,
    [title, range, count] = kitStats(u);
  if (!u.hp || (!training && (!u.ap || (count && !u.uses))))
    return { error: "Keine AP oder Ladungen übrig" };
  const ally = v?.i < 4,
    enemy = v?.i >= 4 && !destructible(v);
  if (enemy && !exposed(v)) return { error: "Kein Sichtkontakt" };
  if (k === 4 && recon && v) {
    if (ally) return { error: "Ein Feld oder einen Feind zum Scannen wählen" };
  } else if (k === 6) {
    if (
      !v ||
      (!high(v) &&
        propAt(v.x, v.y) &&
        !destructible(propAt(v.x, v.y)) &&
        !isCar(propAt(v.x, v.y)) &&
        ![11, 12].includes(propAt(v.x, v.y).t))
    )
      return { error: "Wähle ein freies Feld oder ein Ziel" };
  } else if (k === 5 ? v !== u : k === 3 ? !ally : !enemy)
    return {
      error:
        k === 3
          ? "Verwundeten Agenten wählen"
          : k === 5
            ? "Eigenen Schild bestätigen"
            : "Gegner wählen",
    };
  const peek = k === 1 && lineBlocked(u, v) ? cornerShot(u, v) : null;
  const knifeCorner=k===2 && diagonalStrike(u,v);
  if (!knifeCorner && !(k === 4 && recon) && !peek && wallTrace(u, v, [2, 7].includes(k)))
    return { error: "Gebäude im Weg" };
  if (k===2 && abs(u.x-v.x)===1 && abs(u.y-v.y)===1 && !knifeCorner) return {error:"Ecke versperrt"};
  if (!knifeCorner && dist(u,v)>range)
    return { error: "Außer Reichweite · " + range + " Felder" };
  if ([0, 2, 7].includes(k) && high(u) !== high(v))
    return { error: "Nur auf gleicher Ebene" };
  if ([0, 1, 3, 7].includes(k) && !peek && lineBlocked(u, v))
    return { error: "Keine freie Sicht" };
  if (k === 3 && v.hp === v.maxHp && !v.bleed && !v.poison && !training)
    return { error: "Bereits bei vollen LP" };
  if (
    !training &&
    ((k === 4 && v.tagged) || (k === 5 && u.barrier) || (k === 7 && v.stunned))
  )
    return { error: "Bereits aktiv" };
  if (k === 0 && traitIs(v, 10))
    return { error: "Standfest · nicht heranziehbar" };
  const to = k === 0 ? pullDestination(u, v) : null;
  if (k === 0 && !to)
    return { error: "Zugbahn blockiert oder Ziel schon neben dir" };
  const area = k === 6 ? blast(v, "charge") : null;
  if (area) tuneBlast(area, perk(u, "charge"), perk(u, "chargeSafe"));
  const chance = training
    ? 100
    : clamp(
        85 +
          (v.vulnerable ? 20 : 0) +
          perk(u, "laser") - (u.blind?30:0) -
          (v.boss ? 15 : 0) +
          (v.tagged ? 15 : -cover(peek || u, v)) +
          (high(u) && !high(v) ? 15 : 0),
        10,
        98,
      );
  const detail = [
    "Heranziehen" + (to && burning(to) ? " · Feuer −2 LP" : ""),
    armouredDamage(v,3+perk(u,"impact"),u,false) + " Schaden · " + chance + " %",
    armouredDamage(v,4+perk(u,"impact"),u,false) + " Schaden · Blutung",
    "+" + min(5 + perk(u, "med"), v.maxHp - v.hp) + " LP",
    (recon ? "Scan · Radius " + scanRadius(u) + " Felder" : "") +
      (enemy ? " · Markierung +15 %" : ""),
    5 + perk(u, "wall") + " Schaden abfangen",
    area ? 7 + perk(u, "charge") + " Schaden" + warning(area) : "",
    armouredDamage(v,2+perk(u,"impact"),u,false) + " Schaden · Betäubung",
  ][k];
  return {
    u,
    peek,
    kit: k,
    v,
    to,
    area,
    chance,
    summary: title + " · " + detail + " · 1 AP",
  };
}
function selectKit() {
  const u = people[selected];
  if (busy() || (!training && (!u.ap || (extras[u.kit][2] && !u.uses)))) return;
  const off = mode === "kit";
  cancelAim();
  if (!off) {
    mode = "kit";
    if (u.kit === 5) aimTile = u;
  }
  until = 0;
  cards();
}
function useKit(v) {
  const u = people[selected],
    q = kitPlan(u, v);
  if (q.error) {
    aimTile = null;
    refreshActions();
    return tip(q.error);
  }
  until = 0;
  if (!sameTile(aimTile, v)) {
    aimTile = v;
    refreshActions();
    return;
  }
  if (!training) {
    u.ap--;
    if (extras[u.kit][2]) u.uses--;
  }
  faceToward(u, v);
  motion = {
    ...q,
    primed: u.kit === 1 && u.raise > 0.92,
    t: 0,
    p: [],
    from: cellOf(v),
  };
  cancelAim();
  cards();
}
const pistolTime = 0.36,
  droneScan = 1.48,
  droneEnd = 2.02;
function updateKit(m, dt) {
  const { u, v, kit: k, to, from } = m;
  const label = extras[k][0];
  if (!m.t) {
    if (k === 0) {
      playSample(11, 0.7, 1.35);
      setTimeout(() => playSample(4, 0.6, 1.35), 230);
    }

    if (k === 2) playSample(1, 0.87, 1.28);
    if (k === 3) {
      playSample(4, 0.5, 1.5);
      sfx(600, 0.27, 0.055, 0.1);
    }
    if (k === 4) playSample(17, 1.9, 1);
    if (k === 5) playSample(4, 1.2, 0.82);
    if (k === 6) playSample(13, 0.55, 1.28);
    if (k === 7)
      for (let i = 0; i < 5; i++)
        setTimeout(() => sfx(1320 - i * 140, 0.12, 0.1, 0.92), i * 65);
  }
  m.t += dt;
  if (k === 0) {
    const t = clamp((m.t - 0.23) / 0.44, 0, 1),
      p = t * t * (3 - 2 * t);
    v.x = from.x + (to.x - from.x) * p;
    v.y = from.y + (to.y - from.y) * p;
    v.lift = heightAt(from) + sin(t * PI) * 8;
    if (t === 1 && !m.report) {
      delete v.lift;
      m.report = label + " · " + names[v.i] + " herangezogen";
      if (perk(u, "barb")) wound(v, perk(u, "barb"));
      if (perk(u, "hookStun")) inflict(v, "stun");
      if (v.hp) ignite(v);
    }
  } else if (
    m.t >=
      (k === 1 ? pistolTime : k === 4 ? droneScan : k === 6 ? 0.58 : 0.32) &&
    !m.report
  ) {
    m.report = label + " · " + names[v.i];
    const miss = k === 1 && Math.random() * 100 >= m.chance;
    if (k === 1) {
      const [x, y] = pistolPose(u, { ...m, t: pistolTime }).tip,
        [a, b] = pos(v);
      noteNoise(u, true);
      playSample(16, 3.2);
      fx.push({
        type: 1,
        x,
        y,
        a: a + (miss ? 32 : 0),
        b: b - (miss ? 70 : 34 - v.duck * 12),
        t: 0,
        life: 0.095,
        col: yellow,
      });
      shake = 1.8;
    }
    if (k === 6) destroy(m, v, "charge");
    else if (k === 5) {
      u.barrier = 5 + perk(u, "wall");
      if (perk(u, "share"))
        for (const a of living(true))
          if (a !== u && dist(u, a) <= 2) a.barrier = max(5, a.barrier);
      m.report = label + " · " + u.barrier + " Schutzpunkte";
    } else if (k === 4) {
      const count = scout(u, v);
      m.report =
        label + " · " + count + (count === 1 ? " Kontakt" : " Kontakte");
    } else if (k === 3) {
      const n = min(5 + perk(u, "med"), v.maxHp - v.hp);
      cure(v);
      v.hp += n;
      m.report += " +" + n + " LP";
    } else if (miss) m.report += " · Verfehlt";
    else {
      if (perk(u, "drain")) u.hp = min(u.maxHp, u.hp + perk(u, "drain"));
      if (k === 7) v.stunned = true;
      if (k === 2) inflict(v, "bleed");
      if (perk(u, "kitPoison")) inflict(v, "poison");
      m.report +=
        " −" +
        wound(v, (k === 1 ? 3 : k === 2 ? 4 : 2) + perk(u, "impact"),u) +
        " LP" +
        (v.hp ? (k === 7 ? " · Betäubt" : "") : " · K. o.");
    }
  }
  if (m.t > (k === 4 ? droneEnd : 0.91)) resolve();
}
