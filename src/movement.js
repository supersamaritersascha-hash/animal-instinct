const roofs = new Map(),
  roofEdges = new Map();
let size = 12,
  viewTurn = 0;
// Only the projection rotates: all rules and saved games use world coordinates.
function viewCoords({ x, y }, turn = viewTurn) {
  const n = size - 1;
  switch (turn) {
    case 1:
      return { x: n - y, y: x };
    case 2:
      return { x: n - x, y: n - y };
    case 3:
      return { x: y, y: n - x };
    default:
      return { x, y };
  }
}
function worldCoords(f) {
  return viewCoords(f, (4 - viewTurn) % 4);
}
function viewDelta(dx, dy) {
  switch (viewTurn) {
    case 1:
      return [-dy, dx];
    case 2:
      return [-dx, -dy];
    case 3:
      return [dy, -dx];
    default:
      return [dx, dy];
  }
}
function groundWorld(a, b) {
  return worldCoords({
    x: (b / 24 + size - 1 + a / 56) / 2,
    y: (b / 24 + size - 1 - a / 56) / 2,
  });
}
function faceToward(u, v, from = u) {
  const dx = v.x - from.x,
    dy = v.y - from.y;
  if (dx || dy) u.facing = [dx, dy];
  faceView(u);
}
function faceView(u) {
  const [dx, dy] = viewDelta(...(u.facing || [u.i < 4 ? 1 : -1, 0]));
  u.dir = Math.sign(dx - dy) || u.dir || 1;
}
function ladderScreen(x, y, i, j) {
  const [a, b] = pos(roofs.get(x * size + y) || { x, y }),
    [dx, dy] = viewDelta(i - x, j - y);
  return {
    a,
    b,
    visible: dx + dy > 0 && onDisplay(roofs.get(x * size + y)),
    lx: a + 28 * (dx - dy),
    ly: b + 12 * (dx + dy),
    slope: (-(dx - dy) * 3 * (dx + dy)) / 7,
  };
}
function projectProp(o) {
  [o.a, o.b] = groundPos({ x: o.x + (o.w - 1) / 2, y: o.y + (o.d - 1) / 2 });
  o.z = o.b + (o.w + o.d - 2) * 12;
  return o;
}
const propDepth = (o) => (viewTurn % 2 ? o.w : o.d);
function renderBays(o){
  if(!["rack","shelf"].includes(o.skin))return [o];
  const alongX=o.w>=o.d, count=alongX?o.w:o.d;
  return Array.from({length:count},(_,i)=>projectProp({
    ...o,x:o.x+(alongX?i:0),y:o.y+(alongX?0:i),w:1,d:1,
    skin:i===Math.floor(count/2)?"rackBayMiddle":"rackBayEnd",
    renderTurn:(viewTurn+(alongX?0:1))%4,renderParent:o
  }));
}
// A building has two independent walkable surfaces above the same grid cells.
// Containers and catwalks still occupy their full ground footprint.
const rooms = new Map(),
  boundaries = new Map();
const roomAt = ({ x, y }) => rooms.get(round(x) * size + round(y));
const cellId = (f) => f.x * size + f.y + (f.deck ? size * size : 0);
const cellOf = ({ x, y, deck }) => (deck ? { x, y, deck: true } : { x, y });
const boundaryId = (x, y, i, j) =>
  ((x + 1) * (size + 2) + y + 1) * (size + 2) ** 2 +
  (i + 1) * (size + 2) +
  j +
  1;
function makeRooms() {
  rooms.clear();
  boundaries.clear();
  for (const r of pier.buildings || []) {
    r.walls = [];
    for (let x = r.x; x < r.x + r.w; x++)
      for (let y = r.y; y < r.y + r.d; y++) {
        rooms.set(x * size + y, r);
        roofs.set(x * size + y, { x, y, deck: true });
        for (const [dx, dy] of [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ]) {
          const i = x + dx,
            j = y + dy;
          if (i >= r.x && i < r.x + r.w && j >= r.y && j < r.y + r.d) continue;
          const n = dx ? y - r.y : x - r.x,
            len = dx ? r.d : r.w;
          const door = r.doors.some(
            ([a, b, h, k]) => x === a && y === b && dx === h && dy === k,
          );
          const glass =
            !door && (r.kind==="bridge" ? dy===-1 || n>0&&n<len-1 : n > 0 && n < len - 1 && (n % 3 !== 0 || r.kind === "lab"));
          const wall = { x, y, dx, dy, n, len, door, glass };
          Object.defineProperty(wall, "r", { value: r });
          r.walls.push(wall);
          boundaries.set(boundaryId(x, y, i, j), wall);
          boundaries.set(boundaryId(i, j, x, y), wall);
        }
      }
  }
}
function partition(a, b) {
  return boundaries.get(boundaryId(a.x, a.y, b.x, b.y));
}
function passage(a, b) {
  if(!playableDeck(a.x,a.y)||!playableDeck(b.x,b.y))return false;
  if (a.deck || b.deck) return !!a.deck === !!b.deck && roomAt(a) === roomAt(b);
  if (!rooms.size || roomAt(a) === roomAt(b)) return true;
  const edge = partition(a, b);
  return !!(edge?.door || edge?.broken);
}
function layerCell(x, y, from) {
  return from.deck && roomAt({ x, y }) === roomAt(from)
    ? { x, y, deck: true }
    : { x, y };
}
function wallTrace(a, b, solid = false) {
  if (!rooms.size) return false;
  const ra = roomAt(a),
    rb = roomAt(b);
  if (ra && ra === rb) return !!a.deck !== !!b.deck;
  const count = Math.ceil(dist(a, b) * 5);
  let last = a;
  for (let k = 1; k <= count; k++) {
    const t = k / count,
      x = round(a.x + (b.x - a.x) * t),
      y = round(a.y + (b.y - a.y) * t);
    if (last.x === x && last.y === y) continue;
    const here = { x, y },
      r = roomAt(here),
      prior = roomAt(last);
    const h = 34 + heightAt(a) * (1 - t) + heightAt(b) * t;
    if (r !== prior) {
      const wall = partition(last, here);
      if (
        h <= 90 &&
        (!wall ||
          (!wall.broken && !wall.door && (!wall.glass || solid || h > 64)))
      )
        return true;
      if (h <= 90 && wall?.door && !wall.open && !wall.broken) return true;
    }
    if (r && r !== ra && r !== rb && h < 90) return true;
    if (r && ((r === ra && a.deck) || (r === rb && b.deck)) && h < 90)
      return true;
    last = here;
  }
  return false;
}
function travel(a, b, adj = false, limit = Infinity) {
  if (!rooms.size && !climber(a) && !webs.length && !insectAI(a)) {
    const obstacle =
      recon && a.i < 4 ? (x, y) => blocked(x, y, false, true) : blocked;
    return route(a, b, adj, obstacle, canStep, limit);
  }
  if (b && (b.x < 0 || b.y < 0 || b.x >= size || b.y >= size)) return null;
  const q = [{ ...cellOf(a), p: [] }],
    seen = new Set([cellId(a)]);
  const taken = new Set(
    people
      .filter(
        (v) =>
          v.hp &&
          (a.i >= 4
            ? v.i >= 4 ||
              !insectAI(a) ||
              sees(a, v) ||
              (dist(a, v) <= sightRange(a) && cornerShot(a, v))
            : exposed(v)),
      )
      .map(cellId),
  );
  const stopAtNet = a.i < 4 && webs.length && !webAt(a);
  const solid = new Set();
  for (const o of props)
    for (let i = o.x; i < o.x + o.w; i++)
      for (let j = o.y; j < o.y + o.d; j++)
        if (!(o.t <= 2 && high({ x: i, y: j }))) solid.add(i * size + j);
  const occupied = (f) => !playableDeck(f.x,f.y)||taken.has(cellId(f)) || solid.has(cellId(f));
  for (const f of q) {
    if (
      b &&
      (adj
        ? typeof adj==="function" ? adj(f,b) : dist(f, b) <= 1 && canStep(f, b) && !!b.deck === !!f.deck
        : cellId(f) === cellId(b))
    )
      return f.p;
    if (f.p.length >= limit || (stopAtNet && webAt(f))) continue;
    function add(to, scale = false) {
      const key = cellId(to);
      if (seen.has(key) || occupied(to) || (!scale && !canStep(f, to))) return;
      seen.add(key);
      q.push({ ...to, p: f.p.concat(to) });
    }
    for (const [dx, dy] of [
      [1, 0],
      [0, -1],
      [-1, 0],
      [0, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
    ]) {
      const x = f.x + dx,
        y = f.y + dy;
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const to = layerCell(x, y, f);
      if (climber(a) && !(dx && dy) && !high(f) && !roomAt(f)) {
        const top = roofs.get(x * size + y);
        if (top) add(top, true);
      }
      if (seen.has(cellId(to))) continue;
      if (dx && dy) {
        const u = layerCell(x, f.y, f),
          v = layerCell(f.x, y, f);
        if (
          occupied(u) ||
          occupied(v) ||
          !canStep(f, u) ||
          !canStep(f, v) ||
          !canStep(u, to) ||
          !canStep(v, to)
        )
          continue;
      }
      add(to);
    }
    if (!f.deck)
      for (const [x, y, i, j] of pier.ladders)
        if (i === f.x && j === f.y && roomAt({ x, y }))
          add({ x, y, deck: true });
  }
  return b ? null : q.slice(1);
}
let forceRoof = false;
function openRoom(r) {
  return (
    groundView ||
    (!forceRoof &&
      !people[selected]?.deck &&
      people.some(
        (v) =>
          v.hp &&
          (v.i < 4 || (v === activeAI && exposed(v)) || v === marked) &&
          !v.deck &&
          roomAt(v) === r,
      ))
  );
}
function playableDeck(x,y){
  if(pier.area!=="ship"||!pier.deckCells)return true;
  x=round(x);y=round(y);
  return x>=0&&x<size&&y>=0&&y<size&&!!pier.deckCells[x*size+y];
}
function onDisplay(f) {
  if(!playableDeck(f.x,f.y))return false;
  if (high(f)) return !groundView && (!f.deck || !openRoom(roomAt(f)));
  const r = roomAt(f);
  return !r || openRoom(r);
}

function rebuildRoofs() {
  roofs.clear();
  roofEdges.clear();
  size = pier.size || 12;
  makeRooms();
  for (const [x, y, t, w = 1, d = 1] of pier.cargo) {
    if (
      t > 2 ||
      !pier.ladders.some(([i, j]) => i >= x && i < x + w && j >= y && j < y + d)
    )
      continue;
    for (let a = x; a < x + w; a++)
      for (let b = y; b < y + d; b++) roofs.set(a * size + b, { x: a, y: b });
  }
  for (const [x, y, dx, dy] of pier.rails || []) {
    const key = x * size + y;
    if (!roofs.has(key)) continue;
    if (!roofEdges.has(key)) roofEdges.set(key, []);
    roofEdges.get(key).push({ dx, dy, value: 22 });
  }
}
rebuildRoofs();
const high = ({ x, y, deck }) =>
  Number.isInteger(x) &&
  Number.isInteger(y) &&
  y >= 0 &&
  y < size &&
  roofs.has(x * size + y) &&
  (!rooms.has(x * size + y) || !!deck);
const heightAt = (f) => (high(f) ? (f.deck ? 92 : 54) : 0);
function canStep(a, b) {
  if(!playableDeck(a.x,a.y)||!playableDeck(b.x,b.y))return false;
  if (high(a) === high(b)) return passage(a, b);
  const [top, base] = high(a) ? [a, b] : [b, a];
  if (high(a) && !roomAt(b) && dist(a, b) === 1) return true;
  return pier.ladders.some(
    ([x, y, i, j]) =>
      top.x === x && top.y === y && base.x === i && base.y === j,
  );
}
function pos(f) {
  const [x, y] = groundPos(f);
  return [x, y - (f.lift ?? heightAt(f))];
}
function groundPos(f) {
  const { x, y } = viewCoords(f);
  return [(x - y) * 56, (x + y - (size - 1)) * 24];
}
function dist(a, b) {
  return hypot(a.x - b.x, a.y - b.y);
}
const blocked = (x, y, deck = false, knownOnly = false) =>
  !playableDeck(x,y) ||
  x < 0 ||
  y < 0 ||
  x >= size ||
  y >= size ||
  (!deck &&
    props.some(
      (o) =>
        !(o.t <= 2 && high({ x, y })) &&
        x >= o.x &&
        x < o.x + o.w &&
        y >= o.y &&
        y < o.y + o.d,
    )) ||
  people.some(
    (u) =>
      u.hp > 0 &&
      u.x === x &&
      u.y === y &&
      !!u.deck === !!deck &&
      (!knownOnly || exposed(u)),
  );
// A swing can pass around either side of a corner. Walking still needs both.
function diagonalStrike(a,b){
  if(abs(a.x-b.x)!==1 || abs(a.y-b.y)!==1 || heightAt(a)!==heightAt(b))return false;
  return [layerCell(a.x,b.y,a),layerCell(b.x,a.y,a)].some(f=>{
    if(heightAt(f)!==heightAt(a))return false;
    const o=propAt(f.x,f.y);
    if(o&&!high(f))return false;
    return passage(a,f)&&passage(f,b)&&!wallTrace(a,f,true)&&!wallTrace(f,b,true);
  });
}
function meleeReach(a,b){
  return diagonalStrike(a,b)||(dist(a,b)===1 && !!a.deck===!!b.deck && canStep(a,b));
}
function path(a, b, adj = false) {
  const result=travel(a,b,adj);
  // On equal approaches keep the straight knockback direction when possible.
  if(adj===meleeReach && a.w===0 && result?.length && diagonalStrike(result.at(-1),b)){
    const straight=travel(a,b,true,result.length);
    if(straight && !wallTrace(straight.at(-1)||a,b,true))return straight;
  }
  return result;
}
