// Fixed addresses and mission geometry. Only mobile cover and guards change.
const enemyLabels = [
  "Fliege",
  "Wespe",
  "Panzerbiene",
  "Spinne",
  "Laufkäfer",
  "Hirschkäfer",
  "Panzerkäfer",
  "Kakerlake","Marienkäfer","Libellendrohne",
  "Barrakuda-Soldat","Barsch-Soldat","Rotfeuerfisch-Soldat","Krabbenwache",
];
const enemyArms = [3, 1, 2, 3, 6, 3, 2, 0, 0, 0,3,2,6,0];
const naturalArms={11:"Beißwerkzeuge",12:"Bandagierte Fäuste",13:"Impulsprojektor",17:"Panzerscheren"};
const newCode = () => 1 + Math.floor(Math.random() * 999999);
const baseMap = (stage) => [terminal, neonMap, glassMap][stage];
const cardinal = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
function variant(stage, code, custom = null, area = null) {
  const base = baseMap(stage);
  let state = (code + 7919 * stage) >>> 0;
  const draw = (n) => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * n);
  };
  const shuffle = (list) => {
    for (let j = list.length - 1; j > 0; j--) {
      const i = draw(j + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const count = stage === 2 ? 4 : base.units.length - 4;
  const kinds =
    stage === 2
      ? [8, 9, 10, 9]
      : Array.from({ length: count }, (_, i) => 4 + (i % 4));
  if (code) {
    if (stage === 2) kinds[3] = 8 + draw(3);
    else for (let j = 4; j < count; j++) kinds[j] = 4 + draw(4);
    shuffle(kinds);
  }
  // Sample without replacement, on an independent stream so layouts stay stable.
  if(code && stage!==2 && !custom){
    let state=(Math.imul(code,2654435761)+stage*97)>>>0;
    const bag=[4,5,6,7,8,9,10,11,12,13];
    for(let i=0;i<count;i++){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      kinds[i]=bag.splice(Math.floor(state/4294967296*bag.length),1)[0];
    }
  }
  // Separate stream keeps the map and its props stable for an existing code.
  const arsenal = [
    [3, 6, 3, 8],
    [1, 1, 6, 1],
    [2, 5, 2, 0],
    [3, 8, 4, 8],
    [6, 2, 6, 3],
    [3, 5, 3, 4],
    [2, 3, 2, 5],
  ];
  if(stage===0&&area==="ship"){
    // Four lightweight fish infantry and two heavy guards. Seeded selection
    // uses a separate stream; all existing map seeds and Green Venom stay stable.
    const crew=shuffle([14,15,16,14+draw(3),17,17]);
    const pool=[0,1,2,3,4,5,6,7,8,9];
    const maritime=crew.map((kind,i)=>custom?.[i]||{kind,w:kind===17?0:pool[draw(pool.length)]});
    return modularMap("ship",code||1,maritime);
  }
  const foes = kinds.map((kind, i) => {
    const roll = Math.imul(code + stage * 397 + i * 101, 0x9e3779b1) >>> 30;
    return (
      custom?.[i] || {
        kind,
        w: naturalArms[kind]?0:code ? arsenal[kind - 4][roll] : enemyArms[kind - 4],
      }
    );
  });
  if(area && stage<2)return modularMap(stage===1?"neon":area,code,foes);
  const fixed = () => ({ ...base, foes });
  if (!code) return fixed();
  const n = base.size,
    key = (x, y) => x * n + y;
  const room = (x, y) =>
    base.buildings.find(
      (r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.d,
    );
  const required = [
    ...missions[stage][2],
    ...base.ladders.map((l) => l.slice(2)),
  ];
  if (stage === 1)
    for (let x = 18; x <= 20; x++)
      for (let y = 15; y <= 17; y++) required.push([x, y]);
  if (stage === 1) required.push([consoleTile.x, consoleTile.y]);
  const doors = new Set();
  for (const r of base.buildings)
    for (const [x, y, dx, dy] of r.doors) {
      required.push([x, y], [x + dx, y + dy]);
      const a = key(x, y),
        b = key(x + dx, y + dy);
      doors.add(a * n * n + b);
      doors.add(b * n * n + a);
    }
  const reserve = new Set(
    [...required, ...base.units, ...base.lights].map(([x, y]) => key(x, y)),
  );
  const footprint = ([x, y, t, w = 1, d = 1], fn) => {
    for (let i = x; i < x + w; i++)
      for (let j = y; j < y + d; j++) fn(key(i, j));
  };
  // A conservative ground-only flood ensures objectives remain accessible even without climbing.
  function connected(units, blocked) {
    const queue = [units[0]],
      seen = new Set([key(...units[0])]);
    for (const [x, y] of queue)
      for (const [dx, dy] of cardinal) {
        const i = x + dx,
          j = y + dy,
          id = key(i, j);
        if (
          i < 0 ||
          j < 0 ||
          i >= n ||
          j >= n ||
          seen.has(id) ||
          blocked.has(id)
        )
          continue;
        if (room(x, y) !== room(i, j) && !doors.has(key(x, y) * n * n + id))
          continue;
        queue.push([i, j]);
        seen.add(id);
      }
    return [...units, ...required].every(([x, y]) => seen.has(key(x, y)));
  }
  for (let attempt = 0; attempt < 24; attempt++) {
    const units = base.units.map((a) => a.slice());
    const cargo = base.cargo.map((a) => a.slice());
    if (stage === 1) {
      // Parallel parking on either side of the crossing, leaving the four lanes clear.
      for (const a of cargo) {
        const [x, y, t] = a;
        if ((x !== 8 && x !== 14) || t < 6 || t > 8) continue;
        a[1] =
          y < 2
            ? draw(2)
            : y < 10
              ? 6 + draw(2)
              : y < 16
                ? 13 + draw(2)
                : 19 + draw(2);
        a[2] = 6 + draw(3);
        a[4] = a[2] === 8 ? 3 : 4;
        if (x === 8 && y === 14) {
          a[1] = 13;
          a[4] = 4;
        }
      }
    }
    const solid = new Set(base.lights.map(([x, y]) => key(x, y)));
    let overlap = false;
    for (const a of cargo)
      footprint(a, (k) => {
        if (solid.has(k)) overlap = true;
        solid.add(k);
      });
    if (overlap || units.some((p) => solid.has(key(...p)))) continue;
    const move = (p, prop) => {
      const [x, y] = p;
      for (const [dx, dy] of shuffle(cardinal.slice())) {
        const i = x + dx,
          j = y + dy,
          k = key(i, j);
        if (
          i < 0 ||
          j < 0 ||
          i >= n ||
          j >= n ||
          solid.has(k) ||
          reserve.has(k) ||
          room(i, j) !== room(x, y)
        )
          continue;
        if (stage === 1 && prop && i >= 8 && i <= 15) continue;
        if (
          stage === 2 &&
          prop &&
          p[2] === 4 &&
          units
            .slice(0, 4)
            .some(([a, b]) => Math.max(Math.abs(a - i), Math.abs(b - j)) < 2)
        )
          continue;
        if (prop) {
          solid.delete(key(x, y));
          solid.add(k);
        } else reserve.add(k);
        p[0] = i;
        p[1] = j;
        return;
      }
    };
    const mobile = shuffle(cargo.filter((a) => a[2] === 3 || a[2] === 4));
    for (const a of mobile.slice(0, Math.ceil(mobile.length * 0.4)))
      move(a, true);
    const before = new Set(reserve);
    for (const p of shuffle(units.slice(4, 4 + count)).slice(
      0,
      Math.ceil(count * 0.6),
    ))
      move(p, false);
    if (reserve.size > before.size && connected(units, solid))
      return { ...base, units, cargo, foes };
    reserve.clear();
    for (const id of before) reserve.add(id);
  }
  return fixed();
}
