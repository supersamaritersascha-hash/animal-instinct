const health = [13, 10, 15, 11, 7, 8, 12, 10, 6, 8, 11, 8, 13, 6,7,7,7,15],
  stride = [4, 5, 4, 4, 5, 5, 4, 4, 6, 4, 3, 7, 4, 6,5,5,5,3];
const foe = (a, b) => a.i < 4 !== b.i < 4;
const living = (side) => people.filter((v) => v.hp > 0 && v.i < 4 === side);
const busy = () => !!motion || phase !== "player";
function propAt(x, y) {
  if (sightProps && x >= 0 && y >= 0 && x < size && y < size)
    return sightProps.get(x * size + y);
  return props.find(
    (o) => x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.d,
  );
}
// Geometric cover is directional. The HUD, AI and hit preview use the same edges.
function edges(b) {
  if (!Number.isInteger(b.x) || !Number.isInteger(b.y)) return [];
  if (high(b)) return roofEdges.get(b.x * size + b.y) || [];
  const out = [];
  for (const [dx, dy] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    if(pier.area==="ship"&&!playableDeck(b.x+dx,b.y+dy)){out.push({dx,dy,value:22});continue}
    const wall = partition(b, { x: b.x + dx, y: b.y + dy });
    if (wall && !wall.broken) {
      if (!wall.door) out.push({ dx, dy, value: wall.glass ? 22 : 40 });
      continue;
    }
    const obj = propAt(b.x + dx, b.y + dy),
      t = obj?.t;
    if (t >= 6 && t !== 13)
      out.push({
        dx,
        dy,
        value: (t === 7 && !obj.wreck) || t === 14 ? 40 : 22,
      });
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
  if (protectedByGuard(a, b)) return 40;
  return edges(b).find((e) => protects(e, a, b))?.value || 0;
}
function coverName(value) {
  return value === 40 ? "Volldeckung" : value === 22 ? "Halbdeckung" : "";
}
function coverInfo(f) {
  const kinds = [...new Set(edges(f).map((e) => coverName(e.value)))];
  return kinds.length ? " · " + kinds.join(" + ") : "";
}
function obstruction(a, b, terrain = false) {
  if (wallTrace(a, b)) return "Gebäude versperrt die Sicht";
  let steps = Math.ceil(dist(a, b) * 6);
  for (let i = 1; i < steps; i++) {
    let x = round(a.x + ((b.x - a.x) * i) / steps),
      y = round(a.y + ((b.y - a.y) * i) / steps);
    const h = heightAt(a) + ((heightAt(b) - heightAt(a)) * i) / steps;
    if (clouds.some((f) => f.x === x && f.y === y && abs(heightAt(f) - h) < 48))
      return "Rauch versperrt die Sicht";
    // The blocking surface itself is visible. The ray may not continue past it.
    if (terrain && x === b.x && y === b.y) continue;
    const obstacle = propAt(x, y);
    if (b.car && obstacle === b.car) continue;
    if(obstacle?.skin && obstacle.t===14 && h<50)return "Deckung versperrt die Sicht";
    if (obstacle?.t === 7 && !obstacle.wreck && h < 25)
      return "Transporter versperrt die Sicht";
    if (obstacle?.t <= 2 && h + 34 < 54) return "Container versperrt die Sicht";
  }
  return false;
}
function lineBlocked(a, b) {
  return !!obstruction(a, b);
}
// A corner shot needs a free shoulder tile, an open corner and an unobstructed ray.
function cornerShot(u, b) {
  if (high(u) || clouds.some((f) => sameTile(f, u))) return null;
  for (const e of edges(u)) {
    if (e.value !== 40 || (b.x - u.x) * e.dx + (b.y - u.y) * e.dy <= 0)
      continue;
    for (const sign of [-1, 1]) {
      const f = { x: u.x + sign * e.dy, y: u.y - sign * e.dx };
      const ahead = { x: f.x + e.dx, y: f.y + e.dy };
      if (
        blocked(f.x, f.y) ||
        high(f) ||
        roomAt(f) !== roomAt(u) ||
        !passage(u, f)
      )
        continue;
      if (high(ahead) || propAt(ahead.x, ahead.y)?.t <= 2 || !passage(f, ahead))
        continue;
      if (!obstruction(f, b)) return f;
    }
  }
  return null;
}
function rangedLine(u,b){
  if(dist(u,b)>ranges[u.w]+perk(u,"long"))return {error:"Außer Reichweite"};
  const error=u.w===7?wallTrace(u,b)&&"Gebäude versperrt die Sicht":obstruction(u,b);
  const peek=error&&u.w!==7&&u.w!==9?cornerShot(u,b):null;
  if(error&&!peek)return {error};
  if(u.w===9&&(dist(u,b)>4||high(u)!==high(b)||lineBlocked(u,b)))
    return {error:"Feuer nur bis 4 Felder auf gleicher Ebene"};
  return {peek};
}
function plan(u, b) {
  if(!playableDeck(b.x,b.y))return {error:"Außerhalb des Schiffsdecks"};
  let peek = null;
  const target = b.i != null,
    gun = u.w >= 2,
    free = training;
  if (!u.hp || (target && (!b.hp || (!foe(u, b) && !destructible(b)))))
    return { error: "Kein gültiges Ziel" };
  if (target && u.i < 4 && !exposed(b)) return { error: "Kein Sichtkontakt" };
  if (target && gun && !free) {
    if (!u.ammo) return { error: "Magazin leer · Nachladen mit N" };
    const lineCheck = rangedLine(u,b);
    if(lineCheck.error)return lineCheck;
    peek=lineCheck.peek;
  }
  let p = target && gun ? [] : path(u, b, target ? meleeReach : false);
  if (!p || (!target && !p.length)) return { error: "Weg versperrt" };
  if (target && !gun && !diagonalStrike(p.at(-1)||u,b) && wallTrace(p.at(-1) || u, b, true))
    return { error: "Tür versperrt den Angriff · mit B aufbrechen" };
  let cost = Math.ceil(p.length / movePace(u)) + (target ? 1 : 0);
  if (!free && cost > u.ap)
    return { error: cost + " AP nötig · noch " + u.ap + " AP" };
  let q = { u, p, cost, peek, target: target ? b : null };
  if (!target) return q;
  const d = dist(u, b);
  const instinct =
    team &&
    !destructible(b) &&
    u.i < 4 &&
    [
      d <= 3,
      b.hp < b.maxHp,
      u.hp < u.maxHp,
      edges(u).length > 0,
      high(u),
      !cover(u, b) || b.tagged || u.w === 8,
      u.ap >= 2,
      living(true).some((a) => a.i !== u.i && dist(a, u) <= 3),
      !!b.tagged || plating(b)>0,
      d<=4,
    ][u.kind];
  if (u.w === 7 || u.w === 9) {
    if (
      u.w === 9 &&
      (dist(u, b) > 4 || high(u) !== high(b) || lineBlocked(u, b))
    )
      return { error: "Feuer nur bis 4 Felder auf gleicher Ebene" };
    const area = u.w === 7 ? blast(b, "launcher") : cone(u, b);
    if (area.damage.has(b))
      area.damage.set(
        b,
        area.damage.get(b) + (instinct ? 1 : 0) + primaryBonus(u, b, d),
      );
    tuneBlast(area, perk(u, "blast"), perk(u, "safe"));
    area.source=u;area.primary=true;
    return {
      ...q,
      area,
      instinct,
      chance: 100,
      hits: 1,
      crit: area.damage.has(b) ? critOdds(u, b, cover(u, b)) : 0,
      damage: area.damage.get(b) ?? 5 + perk(u, "blast"),
    };
  }
  if (destructible(b))
    return { ...q, chance: 100, hits: 1, damage: 1, object: true };
  const bonus = gun && high(u) && !high(b) ? 15 : 0;
  const armor =
      gun && !perk(u, "pierce") && !b.tagged && u.w !== 8
        ? cover(peek || u, b)
        : 0,
    penalty = perk(u, "steady")
      ? 0
      : u.w === 4 && d < 4
        ? 30
        : u.w === 5 && u.ap < 2
          ? 20
          : 0,
    falloff = gun
      ? round(
          (perk(u, "long") ? 0.5 : 1) *
            max(0, d - [0, 0, 2, 4, 10, 4, 2, 0, 5][u.w]) *
            [0, 0, 11, 5, 2, 4, 8, 0, 4][u.w],
        )
      : 0;
  const chance =
    !gun || free
      ? 100
      : clamp(
          (u.i < 4 ? [0, 0, 96, 96, 98, 81, 90, 100, 94][u.w] : 86) +
            bonus +
            (b.vulnerable ? 20 : 0) +
            (b.designated ? 15 : 0) +
            commandBonus(u) +
            (traitIs(u, 8) && !armor && edges(b).length ? 10 : 0) +
            perk(u, "aim") - (u.blind?30:0) -
            perk(b, "avoid") -
            (u.pinned ? 30 : 0) -
            (b.boss ? 15 : 0) +
            (instinct ? 10 : 0) +
            (b.tagged ? 15 : 0) -
            armor -
            falloff -
            penalty,
          12,
          98,
        );
  let damage = u.w === 2 && d > 3 ? 5 : power[u.w];
  damage += primaryBonus(u, b, d);
  if (!gun && instinct) damage++;
  if (u.i >= 4) {
    damage = [4, 2, d <= 3 ? 5 : 4, 2, 6, 1, 1, 5, 5, 5][u.w];
    damage += huntBonus(u, b);
    if(traitIs(u,11))damage=3+(b.hp<b.maxHp?1:0);
    if(traitIs(u,12))damage=u.jabTurn===turn&&u.jabTarget===b.i?6:4;
    if(traitIs(u,17))damage=5;
    if (u.kind >= 8 && u.kind<=10 && (u.w === 2 || u.w === 3)) damage--;
  }
  let hits = times[u.w].length;
  let f = p.at(-1) || u,
    push =
      u.w === 0 && !traitIs(u,11) && (!traitIs(u,12)||damage===6) && !shieldGuard(b)
        ? layerCell(b.x * 2 - f.x, b.y * 2 - f.y, b)
        : null;
  if (
    push &&
    (blocked(push.x, push.y, push.deck) ||
      (push.x!==b.x && push.y!==b.y && !diagonalStrike(b,push)) ||
      (!high(b) && !passage(b, push)) ||
      (!high(b) && high(push)))
  )
    push = null;
  return {
    ...q,
    damage,
    hits,
    crit: critOdds(u, b, armor),
    chance,
    instinct,
    armor,
    falloff,
    push,
    bonus,
    penalty,
  };
}
function describe(q) {
  if (q.error) return q.error;
  if (!q.target)
    return (
      (q.p.some((f, i) => !high(f) && high(q.p[i - 1] || q.u))
        ? "Absprung"
        : high(q.p.at(-1))
          ? "Hochposition · Höhe +15 %"
          : q.cost > 1
            ? "Sprint"
            : "Laufen") +
      " · " +
      q.cost +
      " AP" +
      (q.p.some(webAt) ? " · Spinnennetz" : "") +
      (q.p.some(burning) ? " · ACHTUNG! Feuer −2 LP pro Feld" : "")
    );
  let { u, target: v, chance, damage, hits, armor } = q;
  if (q.area)
    return (
      weapons[u.w] +
      " · " +
      armouredDamage(v,damage,u,true) +
      (q.instinct ? " Schaden am Ziel · Instinkt +1" : " Schaden") +
      (q.crit ? " · Kritisch " + q.crit + " % am Ziel" : "") +
      warning(q.area) +
      " · Zug endet"
    );
  if (q.object && v.car)
    return (
      (v.car.damage
        ? "Explosion · 6 Schaden" + warning(blast(v, "vehicle"))
        : "Tank beschädigen · zweiter Treffer zündet") +
      " · " +
      (ends(u.w) ? "Zug endet" : "1 AP")
    );
  if (q.object)
    return (
      (v.t === 3
        ? "Kiste zerstören"
        : "Ölfass · 6 Schaden" + warning(blast(v, "barrel", q))) +
      "  |  " +
      (ends(u.w) ? "Zug endet" : q.cost + " AP")
    );
  return (
    names[v.i] +
    " · " +
    v.hp +
    " LP  |  " +
    (hits > 1 ? hits + " × " : "") +
    armouredDamage(v,damage,u,true) +
    " Schaden · " +
    chance +
    " %" +
    (hits > 1 ? " je Treffer" : "") +
    (q.crit ? " · Kritisch " + q.crit + " % (+2)" : "") +
    (q.crit && u.w === 1
      ? " · Blutung"
      : q.crit && u.w === 8
        ? " · Gift"
        : q.crit && u.w === 0
          ? " · Krit betäubt"
          : "") +
    (perk(u, "blade") ? " · Zweiter Hieb +2" : "") +
    (q.instinct
      ? u.w < 2
        ? " · Instinkt +1 Schaden"
        : " · Instinkt +10 %"
      : "") +
    (v.boss && u.w > 1 ? " · Ausweichen −15 %" : "") +
    (v.vulnerable ? " · Ungeschützt +20 %" : "") +
    (traitIs(v, 6) && !v.breached && v.chitinTurn !== turn && penetration(u,true)<2+plating(v)
      ? " · Chitin −"+(2-max(0,penetration(u,true)-plating(v)))+" beim ersten Treffer"
      : "") +
    (q.bonus ? " · Höhe +15 %" : "") +
    (q.penalty
      ? " · " +
        (u.w === 4 ? "Nahdistanz" : "Nur 1 AP") +
        " −" +
        q.penalty +
        " %"
      : "") +
    (v.tagged && u.w > 1
      ? " · Markiert +15 %"
      : u.w === 8 || perk(u, "pierce")
        ? " · Deckung ignoriert"
        : armor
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
    (ends(u.w) ? u.ap + " AP · Zug endet" : q.cost + " AP")
  );
}
function rangeFor(u, limit) {
  // One bounded flood fills the range, using the same rules as a single move.
  return travel(u, null, false, limit)
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .map((f) => ({ ...f, cost: Math.ceil(f.p.length / movePace(u)) }));
}
let tacticalOverlayCache=null;
function tacticalOverlay(u){
  const key=[u.i,u.ap,u.w,u.kit,u.ammo,u.uses,u.spent,cellId(u),mode,aimView,!!marked,recon?.revision,training].join("/");
  if(tacticalOverlayCache?.key===key)return tacticalOverlayCache;
  const cells=new Map(),targets=new Set();
  const valid=(f)=> {
    if(mode==="power")return !powerPlan(u,f).error;
    if(mode==="kit")return !kitPlan(u,f).error;
    if(mode==="suppress")return !suppressionPlan(u,f).error;
    if(mode)return !throwError(u,f);
    return f.i!=null&&!plan(u,f).error;
  };
  if(!busy()&&(training||u.ap>0)&&u.hp){
    const showRanged=u.w>=2&&(!mode)&&(training||u.ammo>0);
    const candidates=[...contacts(),...props.filter(o=>destructible(o)&&exposed(o))];
    if(mode)candidates.push(...living(true));
    if(showRanged)for(const o of props.filter(isCar))
      for(let x=o.x;x<o.x+o.w;x++)for(let y=o.y;y<o.y+o.d;y++){
        const fuel=fuelTarget(o,{x,y});
        if(fuel)candidates.push(fuel);
      }
    if(mode||showRanged||aimView||marked)
      for(const f of candidates)if(valid(f)){
        targets.add(f);cells.set(cellId(f),{...cellOf(f),target:true});
      }
    const gridMode=mode==="frag"||mode==="smoke"||
      (mode==="kit"&&((u.kit===4&&recon)||u.kit===6))||
      (mode==="power"&&[0,4,5,6].includes(u.kind));
    const showGunRange=showRanged&&!training&&(aimView||marked);
    if(gridMode||showGunRange){
      const radius=showGunRange?ranges[u.w]+perk(u,"long"):mode==="power"?[3,4,0,2,4,5,4,0,7,0][u.kind]:mode==="kit"?kitStats(u)[1]:6;
      sweep(u,radius,f=>{
        if(showGunRange){
          if(!inSight(f)||sameTile(u,f))return;
          if(!high(f)&&propAt(f.x,f.y))return;
          if(!rangedLine(u,f).error&&!cells.has(cellId(f)))cells.set(cellId(f),cellOf(f));
        }else if(!cells.has(cellId(f))&&discovered(f)&&(!(mode==="power"&&[0,4,6].includes(u.kind))||inSight(f))&&valid(f))cells.set(cellId(f),cellOf(f));
      });
    }
  }
  return tacticalOverlayCache={key,cells:[...cells.values()],targets};
}
function command(b) {
  if (busy() || !b) return;
  if(!playableDeck(b.x,b.y))return tip("Nur auf dem Schiffsdeck");
  if(mode==="power")return usePower(b);
  if (mode === "suppress") return suppress(b);
  if (mode === "kit") return useKit(b);
  if (mode) return aimGrenade(b);
  if (b.i < 4) return choose(b.i);
  if ((marked || aimView) && b.i == null) {
    cancelAim();
    refreshActions();
    return;
  }
  const q = plan(people[selected], b);
  if (q.error) {
    if(q.error.startsWith("Magazin leer"))dryFire();
    if (!training) cancelAim();
    refreshActions();
    return tip(q.error);
  }
  if (!training && q.target && marked !== b) {
    marked = b;
    aimView = people[selected].w >= 2;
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
      if (ends(u.w) && !q.suppress) u.ap = 0;
    }
  }
  motion = {
    ...q,
    primed: u.w >= 2 && v && v === marked && u.raise > 0.92,
    push: null,
    destination: q.push,
    t: 0,
    walk: 0,
    from: cellOf(u),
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
  if (training || motion || !u.hp || !u.ap || u.w < 2 || u.ammo >= maxClip(u))
    return;
  u.ammo = maxClip(u);
  u.ap--;
  cancelAim();
  motion = { u, p: [], reload: true, t: 0 };
  cards();
  playSample(4);
  if (exposed(u)) tip(names[u.i] + " lädt nach", 820);
}
