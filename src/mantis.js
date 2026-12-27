const bossPhase = (b) => (b.hp > 30 ? "Jagd" : b.hp > 15 ? "Duell" : "Raserei");
function prey(b) {
  const score = (v) =>
    v.hp +
    dist(v, b) * 0.55 -
    (living(true).some((a) => a !== v && dist(v, a) < 4) ? 0 : 6);
  return living(true).sort((a, c) => score(a) - score(c))[0];
}
function jumpTile(b, target, retreat = false) {
  const options = [];
  for (let x = max(0, b.x - 8); x <= min(size - 1, b.x + 8); x++)
    for (let y = max(0, b.y - 8); y <= min(size - 1, b.y + 8); y++) {
      const f = { x, y };
      if (roomAt(f) || dist(f, b) > 8 || blocked(x, y) || burning(f)) continue;
      const ideal = retreat ? 5 : b.hp > 30 ? 4 : 1;
      options.push({
        ...f,
        value:
          abs(dist(f, target) - ideal) +
          (high(f) ? (ideal === 1 ? 2 : -0.7) : 0) +
          dist(f, b) * 0.015,
      });
    }
  return options.sort((a, c) => a.value - c.value)[0];
}
function prepareLeap() {
  if (run?.stage !== 2) return;
  const b = people[8];
  b.warning =
    b.hp && !b.stunned && (b.hp <= 30 || turn % 2 === 1)
      ? jumpTile(b, prey(b))
      : null;
}
function bossMove(u, special, tiles, to = null) {
  const [x, y] = pos(u);
  const v = tiles[0] || to;
  if (v) faceToward(u, v);
  motion = {
    u,
    special,
    p: [],
    t: 0,
    tiles,
    to,
    from: cellOf(u),
    originHeight: heightAt(u),
  };
  if (to) {
    playSample(1, 0.54, 1.34);
    u.warning = null;
  }
  if (special !== "Reflexsprung") tip("Mantis · " + special, 980);
  cards();
}
function bossTurn(b) {
  if (b.warning) {
    const to = b.warning;
    b.warning = null;
    if (!blocked(to.x, to.y) && dist(b, to) <= 8) {
      b.ap--;
      return bossMove(b, "Sprung", [], to);
    }
  }
  const near = living(true).filter(
    (a) => high(a) === high(b) && dist(a, b) < 1.6 && !wallTrace(a, b, true),
  );
  const visible = living(true)
    .filter((a) => dist(a, b) <= 11 && !lineBlocked(b, a))
    .sort((a, c) => a.hp - c.hp);
  if (near.length && (b.hp <= 30 || !visible.length || b.pattern % 2)) {
    b.ap--;
    b.pattern++;
    return bossMove(b, "Klingensturm", near);
  }
  if (visible.length) {
    b.ap--;
    const cross = b.pattern++ % 2 === 0;
    return bossMove(
      b,
      cross ? "Kreuzfeuer" : "Revolver",
      visible.slice(0, cross ? 2 : 1),
    );
  }
  const track = path(b, prey(b), true);
  if (track?.length)
    return perform(plan(b, track[min(b.pace, track.length) - 1]));
  b.ap = 0;
}
function bossAnimation(m, dt) {
  const { u: b, special: key, to, from } = m;
  const t = (m.t += dt);
  if (to) {
    const k = min(1, t / 0.64);
    b.x = from.x + (to.x - from.x) * k;
    b.y = from.y + (to.y - from.y) * k;
    b.lift = m.originHeight * (1 - k) + heightAt(to) * k + sin(PI * k) * 137;
    if (k === 1 && !m.landed) {
      b.deck = to.deck;
      b.x = to.x;
      b.y = to.y;
      delete b.lift;
      m.landed = true;
      shake = 6;
      playSample(5, 1.7, 0.67);
      m.tiles =
        key === "Sprung"
          ? living(true).filter(
              (a) =>
                dist(a, b) < 1.6 &&
                !wallTrace(a, b, true) &&
                high(a) === high(b),
            )
          : [];
      ignite(b);
      if (!b.hp) {
        m.report = "Im Feuer ausgeschaltet";
        return resolve();
      }
    }
  }
  if (!m.fired && t >= (to ? 0.64 : 0.32)) {
    m.fired = true;
    const blade = key === "Klingensturm",
      cross = key === "Kreuzfeuer";
    if (!to) playSample(blade ? 1 : cross ? 15 : 16, 1.7, cross ? 1 : 0.8);
    const hits = [];
    m.tiles.forEach((v, j) => {
      const [x, y] = pos(b),
        [a, h] = pos(v);
      const gun = !to && !blade;
      if (gun) {
        const start = bossGun(b, cross && j === 0 ? -1 : 1, v);
        fx.push({
          type: 1,
          x: start[0],
          y: start[1],
          a,
          b: h - 32,
          t: 0,
          life: 0.17,
          col: yellow,
        });
      } else
        fx.push({
          type: 2,
          x: a,
          y: h - 30,
          theta: Math.atan2(h - y, a - x),
          t: 0,
          life: 0.3,
          col: "#bfff61",
        });
      const hit =
        !gun || Math.random() * 100 < 88 - cover(b, v) - perk(v, "avoid");
      const loss = hit
        ? wound(v, (to ? 3 : blade ? 4 : cross ? 3 : 4) + (b.hp <= 15 ? 1 : 0))
        : 0;
      hits.push(names[v.i] + (hit ? " −" + loss : " verfehlt"));
    });
    m.report = key + " · " + hits.join(" / ");
  }
  if (t > (to ? 0.88 : 0.75)) resolve();
}
function bossGun(u, side, v) {
  const [x, y] = pos(u),
    [a, h] = pos(v);
  const gx = x + side * 35,
    gy = y - 72;
  const angle = Math.atan2(h - 32 - gy, a - gx);
  return [gx + cos(angle) * 28, gy + sin(angle) * 28, angle];
}
function drawMantis(u) {
  const [x, y] = pos(u),
    m = motion?.u === u ? motion : null;
  const airborne = m?.to && !m.landed;
  const cut =
    m?.special === "Klingensturm"
      ? sin(PI * clamp((m.t - 0.1) / 0.48, 0, 1))
      : 0;
  const jade = "#48ca7b",
    lime = "#c5fa6c",
    shade = "#176852";
  function joint(x, y, a, b, w, col) {
    line(ink, w + 4, x, y, a, b);
    line(col, w, x, y, a, b);
    line("#aaffbc", 2, x, y - 2, a, b - 2);
  }
  c.save();
  c.translate(x, y);
  if (!u.hp) c.rotate(min(1, u.down) * 1.5);
  for (const d of [-1, 1]) {
    const stride = m?.p?.length ? sin(m.walk) * d : 0;
    joint(d * 6, -34, d * 25, -49 + stride * 9, 11, shade);
    joint(
      d * 25,
      -49 + stride * 9,
      d * (17 + stride * 9),
      airborne ? -15 : -5,
      6,
      jade,
    );
    line(ink, 6, d * 15, -4, d * 26, -2);
  }
  const bob = sin(time * 4) * 2;
  c.translate(0, bob);
  poly(ink, -20, -78, 20, -78, 13, -41, 0, -28, -14, -42);
  poly(shade, -17, -76, 17, -76, 9, -44, 0, -37, -11, -44);
  for (let i = 0; i < 4; i++)
    poly(
      i % 2 ? "#263549" : "#3c5664",
      -15 + i * 2,
      -70 + i * 7,
      0,
      -65 + i * 7,
      15 - i * 2,
      -70 + i * 7,
      10 - i,
      -64 + i * 7,
      0,
      -60 + i * 7,
      -10 + i,
      -64 + i * 7,
    );
  for (const d of [-1, 1]) {
    const v =
      m?.special === "Kreuzfeuer"
        ? m.tiles[d === -1 ? 0 : 1]
        : m?.special === "Revolver" && d === 1
          ? m.tiles[0]
          : null;
    joint(d * 11, -70, d * 25, -58, 7, shade);
    joint(d * 25, -58, d * 35, -72, 6, jade);
    c.save();
    c.translate(35 * d, -72);
    c.rotate(v ? bossGun(u, d, v)[2] : d === 1 ? -0.65 : PI + 0.72);
    if (d < 0) c.scale(1, -1);
    if (v && m.t > 0.32 && m.t < 0.46) {
      c.translate(-4, 0);
      glow("#ffeb96", 31, 0, 19);
    }
    rect(ink, -6, -6, 32, 12);
    rect("#7895a3", -4, -4, 27, 5);
    rect("#273547", 2, 4, 6, 9);
    if (d < 0) {
      rect(ink, 10, 5, 6, 12);
      rect(jade, 0, -8, 8, 3);
    } else {
      oval("#bc9562", 7, 1, 6, 5);
      rect(yellow, 23, -4, 6, 5);
    }
    c.restore();
    joint(d * 8, -52, d * 25, -32, 7, jade);
    const hx = d * (35 - 19 * cut),
      hy = -40 + cut * 14;
    joint(d * 25, -32, hx, hy, 6, shade);
    c.save();
    c.translate(hx, hy);
    c.scale(d, 1);
    c.rotate(0.3 + cut * 1.6 + 0.06 * sin(time * 4));
    rect(ink, -5, -4, 12, 8);
    rect(yellow, 3, -7, 3, 14);
    poly("#e0fff6", 6, -4, 40, -4, 49, -10, 42, 1, 6, d > 0 ? 5 : 1);
    if (d > 0)
      for (let k = 9; k < 35; k += 6) poly("#afd2dc", k, 2, k + 4, 2, k + 2, 7);
    c.restore();
  }
  for (const d of [-1, 1]) {
    line(ink, 4, 4 * d, -91, 12 * d, -109, 24 * d, -117);
    line(lime, 1, 4 * d, -91, 12 * d, -109, 24 * d, -117);
  }
  poly(ink, -20, -93, -12, -103, 12, -103, 20, -93, 13, -76, 0, -67, -13, -76);
  poly(
    u.hurt ? "#ffeac4" : jade,
    -17,
    -93,
    -10,
    -100,
    10,
    -100,
    17,
    -93,
    9,
    -77,
    0,
    -71,
    -9,
    -77,
  );
  poly(shade, -7, -96, 0, -101, 7, -96, 0, -76);
  for (const d of [-1, 1]) {
    oval(ink, d * 12, -89, 8, 10);
    oval(yellow, d * 12, -90, 6, 8);
    rect("#53284b", d * 12 - 1, -95, 2, 10);
    line(ink, 3, d * 7, -80, d * 6, -73, d * 2, -70);
  }
  c.restore();
}
