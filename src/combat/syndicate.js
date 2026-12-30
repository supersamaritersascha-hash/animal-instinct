// Species and weapon are independent. Preferred distances are adjusted for the weapon.
const doctrines = [
  {
    role: "Plänkler",
    passive: "Schwebeflug",
    trait: "Erreicht Dächer und Container ohne Leiter.",
    skill: "Ausweichmanöver",
    rule: "Zieht sich nach dem Schuss bis zu 3 Felder zurück.",
    counter: "Feuerschutz deckt den Rückweg ab.",
    cd: 2,
    range: 3,
    safety: 1.2,
    flank: 2.6,
    height: 1.6,
    retreat: 2.5,
  },
  {
    role: "Assassinin",
    passive: "Jagdinstinkt",
    trait: "+2 Schaden gegen Ziele unter halben LP.",
    skill: "Giftstachel",
    rule: "Warnt eine Runde vorher. Bis 4 Felder, 3 Schaden und Gift. Danach +20 Prozentpunkte Trefferchance gegen die Wespe.",
    counter: "Entferne dich, unterbrich die Sicht oder betäube die Wespe.",
    cd: 3,
    range: 4,
    safety: 1,
    flank: 1.8,
    height: 0.4,
    retreat: 0.2,
  },
  {
    role: "Frontkämpferin",
    passive: "Chitinpanzer",
    trait: "Der erste Treffer jeder Runde verursacht 2 Schaden weniger.",
    skill: "Sturmangriff",
    rule: "Stürmt gerade bis zu 5 Felder zum Ziel, zerbricht Holzkisten und stößt es für 3 Schaden zurück.",
    counter: "Versetzt stehen und mit Feuerschutz abfangen.",
    cd: 3,
    range: 5,
    safety: 0.4,
    flank: 0.25,
    height: 0.1,
    retreat: 0,
  },
  {
    role: "Gebietskontrolleurin",
    passive: "Kletterkünstlerin",
    trait: "Klettert ohne Leiter. Treffer vergiften.",
    skill: "Netzwerfer",
    rule: "Legt auf bis zu 7 Felder Entfernung ein 3 × 3 großes Netz. Es stoppt beim Betreten und halbiert das Bewegungstempo für einen Spielerzug.",
    counter: "Feuer verbrennt Netze. Nicht eng zusammenstehen.",
    cd: 3,
    range: 7,
    safety: 1.7,
    flank: 0.5,
    height: 2.7,
    retreat: 2,
  },
  {
    role: "Verfolger",
    passive: "Seitentreffer",
    trait: "+10 Prozentpunkte Präzision gegen flankierte Ziele.",
    skill: "Sprint",
    rule: "Eine zusätzliche Bewegung ohne AP-Kosten. Kann dabei Feuerschutz auslösen.",
    counter: "Flanken sichern und Fluchtwege freihalten.",
    cd: 3,
    range: 0,
    safety: 0.75,
    flank: 2.9,
    height: 0.6,
    retreat: 0.6,
  },
  {
    role: "Kommandant",
    passive: "Feuerleitung",
    trait: "Verbündete in 3 Feldern erhalten +5 Prozentpunkte Präzision.",
    skill: "Zielzuweisung",
    rule: "Markiert einen Agenten bis zum Ende der Gegnerphase. Das Syndikat erhält +15 Prozentpunkte Präzision gegen ihn.",
    counter: "Sicht unterbrechen. Die Markierung hebt Deckung nicht auf.",
    cd: 3,
    range: 8,
    safety: 1.6,
    flank: 0.7,
    height: 1.1,
    retreat: 1.5,
  },
  {
    role: "Leibwächter",
    passive: "Standfest",
    trait: "Kann weder zurückgestoßen noch herangezogen werden.",
    skill: "Schutzstellung",
    rule: "Gibt sich und einem Verbündeten direkt hinter ihm bis zum nächsten Gegnerzug Volldeckung nach vorne.",
    counter: "Umgehen, betäuben oder mit einer Granate angreifen.",
    cd: 2,
    range: 0,
    safety: 0.6,
    flank: 0.2,
    height: 0.2,
    retreat: 0,
  },
  {role:"Hetzer",passive:"Panzerplatten",trait:"1 Rüstung. Schneller Bodenjäger auf sechs Beinen.",
    skill:"Festbeißen",rule:"3 Schaden, gegen Verwundete 4. Ein Biss senkt das Bewegungstempo im nächsten Spielerzug um 2 Felder pro AP.",
    counter:"Auf erhöhte Positionen ausweichen oder mit Durchdringung abfangen.",cd:0,range:1,safety:.15,flank:0,height:0,retreat:0},
  {role:"Kneipenschläger",passive:"Harte Schale",trait:"1 Rüstung. Greift ausschließlich mit den Fäusten an.",
    skill:"Eins-zwei",rule:"Die erste Faust trifft für 4. Der zweite Schlag auf dasselbe Ziel im selben Zug trifft für 6 und stößt zurück.",
    counter:"Abstand halten oder unterdrücken, damit nur ein Schlag bleibt.",cd:0,range:1,safety:.3,flank:0,height:0,retreat:0},
  {role:"Luftunterstützung",passive:"Schwebeflug",trait:"Überwindet Höhen ohne Leiter und koordiniert ihre Gruppe vor deren Angriff.",
    skill:"Multispektrum",rule:"Markiert für +15 Trefferchance, gibt einem Verbündeten 4 Schild oder blendet auf 5 Felder für einen Spielerzug (Sicht 3, −30 Präzision). Wechselt die Funktion. Impuls verursacht 2 Schaden.",
    counter:"Sicht unterbrechen. Polarfilter und Rauchpause helfen gegen Blendung.",cd:0,range:7,safety:2,flank:0,height:2,retreat:2},
  ...Array.from({length:3},()=>({role:"Marinesoldat",passive:"Leichte Ausrüstung",trait:"7 LP, 5 Felder pro AP. Keine natürliche Panzerung.",
    skill:"Feuer & Bewegung",rule:"Nutzt reguläre Primärwaffen, sucht Deckung, flankiert und lädt nach. Keine Sonderfähigkeit.",
    counter:"Aufdecken und aus der Deckung drängen.",cd:0,range:5,safety:1.55,flank:1.4,height:.7,retreat:2})),
  {role:"Schiffswache",passive:"Massiver Panzer",trait:"2 Rüstung, 15 LP. Kann weder zurückgestoßen noch herangezogen werden.",
    skill:"Schutzstellung",rule:"Gibt sich und einem Verbündeten direkt hinter ihm Volldeckung nach vorne. Scherenangriff: 5 Schaden.",
    counter:"Flankieren, unterdrücken oder Durchdringung einsetzen.",cd:2,range:0,safety:.55,flank:.2,height:.1,retreat:0},
];
const insectAI = (u) =>
  !!(
    team &&
    !training &&
    u?.i >= 4 &&
    !u.boss &&
    doctrines[u.kind - 4] &&
    !destructible(u)
  );
const traitIs = (u, k) => u?.kind === k && insectAI(u);
const shieldGuard = u=>traitIs(u,10)||traitIs(u,17);
const climber = (u) => traitIs(u, 4) || traitIs(u, 7) || traitIs(u,13);
const readyIn = (u) => max(0, (u.readyAt || 0) - turn);
let webs = [];
function webAt(f) {
  return webs.some((w) => sameTile(w, f)) && !burning(f);
}
function movePace(u) {
  const pace=max(1,u.pace-(u.bit?2:0));
  return u.i < 4 && webAt(u) ? max(1, Math.floor(pace / 2)) : pace;
}
function webTiles(v) {
  const tiles = [];
  for (let x = max(0, v.x - 1); x <= min(size - 1, v.x + 1); x++)
    for (let y = max(0, v.y - 1); y <= min(size - 1, v.y + 1); y++) {
      const f = layerCell(x, y, v);
      if (high(f) === high(v) && !wallTrace(v, f, true) && !burning(f))
        tiles.push(f);
    }
  return tiles;
}
function protectedByGuard(a, b) {
  if (b.i < 4 || b.i == null || destructible(b) || (high(a) && !high(b)))
    return false;
  return people.some((g) => {
    if (
      !g.hp ||
      !g.screen ||
      g.stunned ||
      !shieldGuard(g) ||
      high(g) !== high(b)
    )
      return false;
    const e = g.screen;
    return (
      (g.i === b.i ||
        (g.x - e.dx === b.x && g.y - e.dy === b.y && passage(g, b))) &&
      protects(e, a, g)
    );
  });
}
function commandBonus(u) {
  return u.i >= 4 &&
    people.some(
      (g) =>
        g !== u &&
        g.i !== u.i &&
        g.hp &&
        !g.waiting &&
        !g.stunned &&
        traitIs(g, 9) &&
        dist(g, u) <= 3,
    )
    ? 5
    : 0;
}
function huntBonus(u, v) {
  return traitIs(u, 5) && v.hp * 2 < v.maxHp ? 2 : 0;
}
function incomingSting(v) {
  return people.some(
    (w) =>
      w.hp &&
      !w.stunned &&
      w.sting &&
      w.sting.id === v.i &&
      w.sting.due >= turn,
  );
}
function guardDirection(u, v) {
  const dx = v.x - u.x,
    dy = v.y - u.y;
  return abs(dx) > abs(dy)
    ? { dx: Math.sign(dx), dy: 0 }
    : { dx: 0, dy: Math.sign(dy) };
}
function shieldAlly(u, v, allies) {
  const e = guardDirection(u, v);
  return allies.find(
    (a) =>
      !a.waiting &&
      a.x === u.x - e.dx &&
      a.y === u.y - e.dy &&
      high(u) === high(a) &&
      passage(u, a),
  );
}
function rushPath(u, v) {
  if (
    !v ||
    high(v) !== high(u) ||
    dist(u, v) > 5 ||
    dist(u, v) < 2 ||
    (u.x !== v.x && u.y !== v.y) ||
    wallTrace(u, v, true)
  )
    return null;
  const { dx, dy } = guardDirection(u, v),
    p = [];
  for (let i = 1; i < dist(u, v); i++) {
    const f = layerCell(u.x + i * dx, u.y + i * dy, u);
    if (
      high(f) !== high(u) ||
      burning(f) ||
      (blocked(f.x, f.y, f.deck) && (f.deck || propAt(f.x, f.y)?.t !== 3))
    )
      return null;
    p.push(f);
  }
  return p;
}
function stingPath(u, v) {
  if (
    !v ||
    high(v) !== high(u) ||
    dist(u, v) > 4 ||
    lineBlocked(u, v) ||
    wallTrace(u, v, true)
  )
    return null;
  const p = path(u, v, true);
  return p &&
    p.length <= 4 &&
    p.every((f) => high(f) === high(u) && !burning(f) && !wallTrace(u, f, true))
    ? p
    : null;
}
function skillSignal(u, text) {
  if (!exposed(u)) return;
  const [x, y] = pos(u);
  fx.push({ type: 4, x, y: y - 100, t: 0, life: 1.15, text, col: yellow });
  if(u.i<4||u.kind>=11){sfx(u.kind===13?970:390,.14,.08,.54);return}
  playSample(
    [17, 1, 0, 11, 6, 4, 4][u.kind - 4],
    0.85,
    [1.45, 1.35, 0.78, 0.85, 1.5, 1.08, 0.72][u.kind - 4],
  );
}
function specialMove(u, action, v, p = []) {
  const spec = doctrines[u.kind - 4];
  if (action !== "warn") u.readyAt = turn + spec.cd;
  if (
    action === "warn" ||
    action === "rush" ||
    action === "sting" ||
    action === "guard"
  )
    u.ap = 0;
  else if (action !== "evade" && action !== "sprint") u.ap--;
  faceToward(u, v);
  const title = ({warn:"Giftstachel vorbereitet",flash:"Blendimpuls",ward:"Schutzfeld",lock:"Ziel erfasst",pulse:"Impuls"})[action]||spec.skill;
  skillSignal(u, title);
  motion = {
    u,
    tech: action,
    victim: v,
    p,
    from: cellOf(u),
    t: 0,
    walk: 0,
    report: title,
  };
  cards();
}
function updateTechnique(m, dt) {
  const { u, tech: k, victim: v } = m;
  m.t += dt;
  if (!m.applied && m.t >= 0.34) {
    m.applied = true;
    if(traitIs(u,13)){
      if(k==="lock"){v.designated=true;v.locked=true}
      if(k==="ward"){v.barrier=max(v.barrier||0,4);v.ward=true}
      if(k==="flash"&&!perk(v,"filter"))v.blind=true;
      if(k==="pulse")m.report+=" −"+wound(v,2)+" LP";
      m.report+=" · "+names[v.i];
      refreshRecon();
    }
    if (k === "warn") {
      u.sting = { id: v.i, due: turn + 1 };
      m.report += " · " + names[v.i];
    }
    if (k === "mark") {
      v.designated = true;
      m.report += " · " + names[v.i];
    }
    if (k === "guard") u.screen = guardDirection(u, v);
    if (k === "web") {
      for (const f of webTiles(v)) {
        webs = webs.filter((w) => !sameTile(w, f));
        webs.push({ ...f, expires: turn + 2 });
      }
    }
    if (k === "rush" || k === "sting") {
      if (k === "sting") u.vulnerable = true;
      if (
        v.hp &&
        dist(u, v) === 1 &&
        high(u) === high(v) &&
        !wallTrace(u, v, true)
      ) {
        const loss = wound(v, 3 + huntBonus(u, v));
        if (k === "sting") inflict(v, "poison");
        m.report += " · " + names[v.i] + " −" + loss + " LP";
        const [x, y] = pos(v);
        fx.push({
          type: 2,
          x,
          y: y - 30,
          theta: 0,
          t: 0,
          life: 0.27,
          col: k === "sting" ? "#caff41" : yellow,
        });
        playSample(k === "sting" ? 1 : 0, 1.5);
        shake = 4;
        if (k === "rush" && v.hp) {
          const f = layerCell(2 * v.x - u.x, 2 * v.y - u.y, v);
          if (
            !blocked(f.x, f.y, f.deck) &&
            high(f) === high(v) &&
            passage(v, f) &&
            !wallTrace(v, f, true)
          ) {
            m.knock = { from: cellOf(v), to: f };
          }
        }
      }
    }
  }
  if (m.knock) {
    const { from, to } = m.knock,
      t = min(1, (m.t - 0.34) / 0.23);
    v.x = from.x + (to.x - from.x) * t;
    v.y = from.y + (to.y - from.y) * t;
    v.lift = heightAt(from) + 9 * sin(PI * t);
    if (t === 1) {
      delete v.lift;
      delete m.knock;
      ignite(v);
    }
  }
  if (m.t > 0.73) resolve();
}
function tryEvade(m) {
  const { u, target: v } = m;
  if (
    phase !== "enemy" ||
    !traitIs(u, 4) ||
    u.w < 2 ||
    !v ||
    !u.hp ||
    u.stunned ||
    u.pinned ||
    readyIn(u) ||
    missionWon() ||
    !living(true).length
  )
    return false;
  const threats = watchTargets(u);
  if (!threats.length) return false;
  const score = (f) =>
    min(
      ...threats.map(
        (a) => dist(a, f) + cover(a, f) / 18 + (lineBlocked(a, f) ? 2 : 0),
      ),
    ) + (high(f) ? 1 : 0);
  const routes = rangeFor(u, 3).filter(
    (f) => !f.p.some(burning) && !knownFire(f.p, threats),
  );
  let best = score(u),
    to;
  for (const f of routes) {
    const value = score(f) - f.p.length * 0.1;
    if (value > best) {
      best = value;
      to = f;
    }
  }
  if (!to) return false;
  specialMove(u, "evade", to, to.p);
  return true;
}

// Decisions see contacts, nearby allies and recent reports. A marker alone
// never grants a firing solution. The actual damage pass still hits bystanders.
function knownFire(p, targets) {
  return targets.some(
    (a) =>
      a.watch &&
      a.ammo &&
      p.some(
        (f) =>
          dist(a, f) <= ranges[a.w] + perk(a, "long") && !lineBlocked(a, f),
      ),
  );
}
function objectivePost(u) {
  if (run?.stage === 1) return hacked ? exitTile : consoleTile;
  if (run?.stage === 2 && people[8]?.hp) return people[8];
  return null;
}
function searchSector(u) {
  const goal = objectivePost(u);
  if (u.trail && turn - u.trail.turn <= 2 && dist(u, u.trail) > 1) {
    const route = path(u, u.trail) || path(u, u.trail, true);
    if (route?.length && !route.slice(0, u.pace).some(burning))
      return searchLastContact(u);
  }
  u.trail = null;
  if (u.w >= 2 && u.ammo < maxClip(u)) return reloadGun(u);
  const recent = (u.surveyed ??= []);
  const cells = rangeFor(u, min(4, u.pace)).filter((f) => !f.p.some(burning));
  let best = -Infinity,
    choice;
  for (const f of cells) {
    const score =
      (recent.includes(cellId(f)) ? -6 : 0) +
      edges(f).length * 0.4 +
      (high(f) ? 1 : 0) +
      Math.random() +
      (goal ? -abs(dist(goal, f) - 3) : dist(f, u) * 0.5);
    if (score > best) {
      best = score;
      choice = f;
    }
  }
  u.ap = 0;
  if (choice) {
    recent.push(cellId(choice));
    if (recent.length > 8) recent.shift();
    guardWalk(u, choice.p, "search");
  }
}
function explosiveShot(u, targets, consider) {
  if (u.w < 2 || !u.ammo) return;
  for (const o of props) {
    if (o.t !== 4 && !(isCar(o) && o.damage && !o.wreck)) continue;
    const f =
      o.t === 4 ? o : { x: o.x, y: o.y, car: o, t: 3, duck: 0, hp: 1, i: 8 };
    if (
      !sees(u, f) &&
      !(f.car && dist(u, f) <= sightRange(u) && !obstruction(u, f))
    )
      continue;
    const q = plan(u, f);
    if (q.error) continue;
    const area = blast(f, f.car ? "vehicle" : "barrel");
    let value = 0;
    for (const [v, n] of area.damage) {
      if (v.i >= 4) value -= n * 2;
      else if (targets.includes(v)) value += min(v.hp, n) + (v.hp <= n ? 3 : 0);
    }
    if (value > 0) consider(2 + value, () => perform(q));
  }
}
// One support action per turn. Prefer an unspent function and a clear line.
function droneTurn(u,targets){
  const friends=living(false).filter(a=>a!==u&&!a.waiting&&dist(u,a)<=6&&!lineBlocked(u,a)&&!a.ward)
    .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp);
  const seen=targets.filter(v=>dist(v,u)<=7&&!lineBlocked(u,v));
  const options=[
    ["lock",seen.find(v=>!v.designated)],
    ["ward",friends[0]],
    ["flash",seen.find(v=>dist(v,u)<=5&&!v.blind&&!perk(v,"filter"))]
  ];
  if(u.supportTurn!==turn && !u.pinned){
    for(let i=0;i<3;i++){
      const index=((u.cycle??(u.i%3))+i)%3;
      const [action,v]=options[index];
      if(!v || (action==="lock"&&!living(false).some(w=>w!==u&&w.ap&&w.w>=2)))continue;
      u.supportTurn=turn;u.cycle=(index+1)%3;
      return specialMove(u,action,v);
    }
  }
  if(seen.length){u.ap=1;return specialMove(u,"pulse",seen[0])}
  return searchSector(u);
}
function decideGuard(u, targets) {
  if(traitIs(u,13))return droneTurn(u,targets);
  if(traitIs(u,11)||traitIs(u,12)){
    const bites=targets.map(v=>plan(u,v)).filter(q=>!q.error&&!q.p.some(burning));
    bites.sort((a,b)=> (b.damage-a.damage)*10 + a.target.hp-b.target.hp + a.p.length-b.p.length);
    if(bites.length)return perform(bites[0]);
  }
  const spec = doctrines[u.kind - 4];
  if (u.sting && u.sting.due <= turn) {
    const target = targets.find((a) => a.i === u.sting.id);
    delete u.sting;
    const p = stingPath(u, target);
    if (p) return specialMove(u, "sting", target, p);
    u.readyAt = turn + spec.cd;
    u.ap--;
    if (exposed(u)) tip("Giftstachel vereitelt", 1050);
    return;
  }
  if (!targets.length) return searchSector(u);
  // Only a narrow score band is randomized. A poor shot cannot beat a sound one by chance.
  let best = -Infinity,
    act;
  function consider(score, doIt) {
    const value = score + Math.random() * 0.42;
    if (value > best) {
      best = value;
      act = doIt;
    }
  }
  const close = targets[0],
    gun = u.w >= 2,
    weak = u.hp * 2 <= u.maxHp;
  const allies = living(false).filter((a) => a !== u);
  const goal = objectivePost(u),
    ready = !readyIn(u) && !u.pinned;
  const vulnerable = allies.find((a) => a.hp * 2 < a.maxHp && dist(u, a) < 6);
  function priority(v) {
    const hurt = 1 - v.hp / v.maxHp;
    return (
      (v.designated ? 1.8 : 0) +
      hurt * (u.kind === 5 ? 4 : 1.6) +
      (u.kind === 5 && !targets.some((a) => a !== v && dist(v, a) <= 3)
        ? 1.5
        : 0) +
      (goal && dist(goal, v) <= 3 ? 1 : 0)
    );
  }
  function attackValue(q) {
    const v = q.target,
      n = (q.damage * q.hits * q.chance) / 100;
    return min(n, v.hp) + priority(v) + (n >= v.hp ? 2.3 : 0) + 1.4;
  }
  if (gun && u.ammo < maxClip(u)) consider(!u.ammo ? 6 : 1, () => reloadGun(u));
  for (const v of targets) {
    const d = dist(u, v),
      q = plan(u, v);
    if (
      !q.error &&
      !q.p.some(burning) &&
      (gun || diagonalStrike(q.p.at(-1)||u,v) || !wallTrace(q.p.at(-1) || u, v, true))
    )
      consider(attackValue(q) - (knownFire(q.p, targets) ? 4 : 0), () =>
        perform(q),
      );
    if (!ready) continue;
    if (u.kind === 5 && d > 1 && stingPath(u, v))
      consider(10 + priority(v), () => specialMove(u, "warn", v));
    if (u.kind === 6) {
      const p = rushPath(u, v);
      if (p && !knownFire(p, targets))
        consider(9 + priority(v), () => specialMove(u, "rush", v, p));
    }
    if (
      u.kind === 7 &&
      d <= 7 &&
      !lineBlocked(u, v) &&
      !webAt(v) &&
      !burning(v)
    ) {
      const tiles = webTiles(v),
        count = targets.filter((t) => tiles.some((f) => sameTile(f, t))).length;
      consider(6 + count * 2 + (goal && dist(goal, v) < 4 ? 2 : 0), () =>
        specialMove(u, "web", v),
      );
    }
    if (u.kind === 9 && d <= 8 && !v.designated) {
      const support = allies.filter(
        (a) =>
          a.ap &&
          !a.stunned &&
          dist(a, v) <= sightRange(a) &&
          !lineBlocked(a, v),
      ).length;
      if (support)
        consider(7 + support + priority(v), () => specialMove(u, "mark", v));
    }
    if (shieldGuard(u) && !u.screen) {
      const behind = shieldAlly(u, v, allies);
      consider((behind ? 12 : weak ? 8 : 6.8) + priority(v) * 0.3, () =>
        specialMove(u, "guard", v),
      );
    }
  }
  explosiveShot(u, targets, consider);
  const sprint = ready && u.kind === 8 && dist(u, close) > 2;
  const ideal = gun
    ? min([4, 5, 2, 7, 5, 5, 2,1,1,4,5,5,5,1][u.kind - 4], [0, 0, 2, 6, 9, 6, 3, 7, 7,4][u.w])
    : 1;
  // Score positioning independently from attacks. Simulate the remaining AP
  // and the gun's real falloff at the destination, not at the origin.
  const points = rangeFor(u, u.pace);
  for (const f of points) {
    if (f.p.some(burning)) continue;
    const actor = {
      ...u,
      ...cellOf(f),
      deck: f.deck,
      ap: u.ap - (sprint ? 0 : 1),
    };
    const hazard = knownFire(f.p, targets) ? 5 : 0;
    let support = 0;
    if (goal)
      support = clamp((dist(u, goal) - dist(f, goal)) * 0.26, -1.2, 1.2);
    if (vulnerable && dist(f, vulnerable) <= 2)
      support += shieldGuard(u) || u.kind === 6 ? 1.7 : 0.6;
    if (shieldGuard(u) && goal && dist(f, goal) === 1) support += 1;
    for (const v of targets) {
      const d = dist(f, v),
        old = dist(u, v);
      const concealed = lineBlocked(v, f);
      const retreat = weak && gun ? spec.retreat : 0;
      let score =
        support -
        hazard +
        (spec.safety * cover(v, f)) / 22 +
        spec.height * Number(high(f)) +
        (abs(old - ideal) - abs(d - ideal)) * 0.58 -
        0.12 * f.p.length +
        retreat * (concealed ? 1.8 : clamp((d - old) * 0.5, -1, 1));
      if (!gun) score += (old - d) * 0.75;
      if (u.ap > 1 || sprint) {
        // Leave one action for the shield and set it facing a real threat.
        if (ready && shieldGuard(u) && !concealed && d <= sightRange(actor)) {
          const ward = shieldAlly(actor, v, allies);
          if (ward) score += ward.boss || ward.hp * 2 <= ward.maxHp ? 8 : 5;
        }
        if (gun && u.ammo && d <= sightRange(actor)) {
          const q = plan(actor, v);
          if (!q.error) {
            score += attackValue(q) * 0.77;
            if (cover(u, v) && !q.armor) score += spec.flank;
          }
        } else if (!gun && (diagonalStrike(f,v) || (d === 1 && canStep(f, v) && !wallTrace(f, v, true))))
          score += 5 + priority(v);
      }
      if (sprint && d <= old) score += 1.2;
      if (u.lastOrigin === cellId(f)) score -= 3;
      consider(score, () => {
        u.lastOrigin = cellId(u);
        if (sprint) return specialMove(u, "sprint", f, f.p);
        perform({ u, p: f.p, cost: 1 });
      });
    }
  }
  if (act) return act();
  u.ap = 0;
  delay = 0.15;
}
