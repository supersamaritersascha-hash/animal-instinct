function point(x, y) {
  let a = (x - ox) / (sc * mag),
    b = (y - oy) / (sc * mag),
    u = people
      .filter((v) => v.hp > 0 && exposed(v) && onDisplay(v))
      .sort((a, b) => pos(b)[1] - pos(a)[1])
      .find((v) => {
        let [i, j] = pos(v);
        return (
          abs(a - i - (j - b > 25 ? v.lean * 12 : 0)) < 26 &&
          b > j - (v.boss ? 112 : v.i < 4 ? 82 : v.kind===11?47:v.kind===12||v.kind===17?94:v.kind>=14?82:73) + v.duck * 13 &&
          b < j + 6
        );
      });
  if (u) return u;
  if (!groundView)
    for (const f of [...roofs.values()].sort((a, b) => pos(b)[1] - pos(a)[1])) {
      if (!onDisplay(f)) continue;
      const [i, j] = pos(f);
      if (abs(a - i) / 56 + abs(b - j) / 24 < 1) return f;
    }
  if (!groundView)
    for (const [x, y, i, j] of pier.ladders) {
      const { lx, ly, slope, visible } = ladderScreen(x, y, i, j);
      if (!visible) continue;
      if (
        abs(a - lx) < 14 &&
        b - ly - (a - lx) * slope > -8 &&
        b - ly - (a - lx) * slope < (roomAt({ x, y }) ? 92 : 55)
      )
        return high(people[selected])
          ? { x: i, y: j }
          : roofs.get(x * size + y);
    }
  for (const o of props)
    if (
      onDisplay(o) &&
      exposed(o) &&
      destructible(o) &&
      abs(a - o.a) < (o.t === 3 ? 24 : 17) &&
      b >= o.b - 36 &&
      b <= o.b + 6
    )
      return o;
  const world = groundWorld(a, b);
  let f = { x: round(world.x), y: round(world.y) };
  if (!onDisplay(f)) return null;
  const o = propAt(f.x, f.y);
  if (destructible(o) && exposed(o)) return o;
  const tank = fuelTarget(o, f);
  if (tank) return tank;
  return f.x >= 0 && f.x < size && f.y >= 0 && f.y < size ? f : null;
}
let holdTimer;
V.oncontextmenu = (e) => {
  e.preventDefault();
  inspectGuard(point(e.clientX, e.clientY));
};
V.onpointerdown = (e) => {
  if (e.button !== 0 || !e.isPrimary) return;
  clearTimeout(holdTimer);
  if (e.pointerType === "touch") {
    const v = point(e.clientX, e.clientY);
    if (v?.hp && v.i >= 4 && !destructible(v) && fieldCombat() && !busy())
      holdTimer = setTimeout(() => {
        if (!drag || drag.done) return;
        drag = null;
        mouse = null;
        inspectGuard(v);
      }, 500);
  }
  drag = { x: e.clientX, y: e.clientY, a: panX, b: panY };
  if (e.isTrusted) V.setPointerCapture(e.pointerId);
};
V.onpointermove = (e) => {
  mouse = [e.clientX, e.clientY];
  if (!drag) return;
  let x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  if (hypot(x, y) > 5 || drag.done) {
    clearTimeout(holdTimer);
    drag.done = true;
    panX = drag.a + x;
    panY = drag.b + y;
    camera();
  }
};
V.onpointerup = (e) => {
  if (e.button !== 0 || !e.isPrimary) return;
  clearTimeout(holdTimer);
  if (drag && !drag.done) command(point(e.clientX, e.clientY));
  drag = null;
  if (e.pointerType === "touch") mouse = null;
};
V.onpointercancel = () => {
  clearTimeout(holdTimer);
  drag = null;
};
V.onpointerleave = () => (mouse = null);
V.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * 0.0012), e.clientX, e.clientY);
};
onkeydown = (e) => {
  if (dlg.open || e.altKey || e.ctrlKey || e.metaKey) return;
  let k = e.key.toLowerCase(),
    id = {
      g: "grid",
      v: "sight",
      m: "music",
      h: "level",
      w: "arsenal",
      q: "kit",
      t: "power",
      x: "interact",
      z: "goal",
      o: "watch",
      u: "suppress",
      b: "breach",
      j: "revive",
      f: "frag",
      s: "smoke",
      n: training ? null : "weapon",
      e: "end",
      r: "reset",
      c: "center",
      a: "rotLeft",
      d: "rotRight",
      " ": "hit",
      "+": "plus",
      "-": "minus",
      "?": "help",
    }[k];
  if (k === "i" && !busy() && fieldCombat()) {
    const v = [hot, marked, ...contacts()].find(
      (v) => v?.hp && v.i >= 4 && !destructible(v) && onDisplay(v),
    );
    return v ? inspectGuard(v) : tip("Kein sichtbarer Gegner");
  }
  if (k === "n" && !busy()) {
    const u = people[selected];
    if (training) return tip("Training · Unbegrenzte Munition");
    if (u.w < 2) return tip("Nahkampfwaffen haben kein Magazin");
    if (u.ammo === maxClip(u))
      return tip("Magazin voll · " + u.ammo + "/" + maxClip(u));
  }
  if (k === "escape") {
    cancelAim();
    until = 0;
    cards();
    return;
  }
  if (id) {
    e.preventDefault();
    if (!e.repeat) $(id).click();
  } else if ("1234".includes(k)) choose(+k - 1);
};
onresize = resize;
