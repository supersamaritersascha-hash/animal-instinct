function strike(m) {
  let { u, target: v } = m,
    [x, y] = pos(u),
    [a, b] = pos(v),
    w = u.w,
    theta = Math.atan2(b - y, a - x),
    col = w === 1 ? cyan : yellow;
  v.hurt = 1;
  v.dir = a > x ? -1 : 1;
  shake = w === 0 ? 6 : w === 2 ? 5 : 2;
  sfx(
    [91, 680, 68, 124][w],
    [0.39, 0.23, 0.48, 0.21][w],
    0.34,
    [0.54, 0.9, 0.82, 0.84][w],
  );
  if (w === 0) {
    let dx = v.x - u.x,
      dy = v.y - u.y;
    if (!blocked(v.x + dx, v.y + dy)) {
      m.push = { x: v.x, y: v.y, dx, dy, t: 0 };
      tip("Rückstoß  ·  1 Feld", 920);
    } else tip("Rückstoß blockiert", 900);
  }
  if (w >= 2) {
    for (let j = 0; j < (w === 2 ? 5 : 1); j++)
      fx.push({
        type: 1,
        x: x + 41 * cos(theta),
        y: y - 32 + 41 * sin(theta),
        a: a + (Math.random() - 0.5) * 12,
        b: b - 30 + (Math.random() - 0.5) * 15,
        t: 0,
        life: 0.097,
        col,
      });
  } else
    fx.push({
      type: 2,
      x,
      y: y - 30,
      theta,
      reverse: m.hits === 1,
      t: 0,
      life: 0.2,
      col,
    });
  for (let j = 0; j < 20; j++)
    fx.push({
      type: 3,
      x: a,
      y: b - 29,
      vx: (Math.random() - 0.5) * 240,
      vy: Math.random() * 240 - 175,
      t: 0,
      life: Math.random() * 0.33 + 0.14,
      col: j % 3 === 0 ? "#fff" : col,
    });
}
function update(dt) {
  time += dt;
  shake = max(0, shake - dt * 43);
  people.forEach((u) => (u.hurt = max(0, u.hurt - dt * 4)));
  fx = fx.filter((f) => (f.t += dt) < f.life);
  let m = motion;
  if (!m) return;
  let { u, p, target: v } = m;
  if (p.length) {
    let f = m.from,
      b = p[0],
      s = min(1, (m.t += dt) / (dist(f, b) * 0.19)),
      prev = m.walk;
    m.walk += dt * 22;
    if (Math.floor(prev / PI) !== Math.floor(m.walk / PI))
      sfx(98, 0.14, 0.08, 0.56);
    u.x = f.x + (b.x - f.x) * s;
    u.y = f.y + (b.y - f.y) * s;
    if (pos(b)[0] !== pos(f)[0]) u.dir = Math.sign(pos(b)[0] - pos(f)[0]);
    let [xx, yy] = pos(u),
      k = mag * sc;
    if (!drag) {
      let px = xx * k + ox,
        py = yy * k + oy,
        edge = min(112 * k, W * 0.2),
        top = min(H * 0.41, 55 + 100 * k),
        bottom = max(H * 0.57, H - 132);
      panX += clamp(px, edge, W - edge) - px;
      panY += clamp(py, top, bottom) - py;
      camera();
    }
    if (s === 1) {
      m.from = p.shift();
      m.t = 0;
      if (!p.length && !v) motion = null;
    }
  } else if (v) {
    let [x, y] = pos(u),
      [a, b] = pos(v);
    u.dir = a < x ? -1 : 1;
    m.angle = Math.atan2(b - y, abs(a - x));
    m.t += dt;
    if (m.t > [[0.42], [0.22, 0.43], [0.24], [0.22, 0.33, 0.44]][u.w][m.hits]) {
      strike(m);
      m.hits++;
    }
    if (m.push) {
      let q = m.push,
        l = 1 - (1 - min(1, (q.t += dt) * 5)) ** 3;
      v.x = q.x + q.dx * l;
      v.y = q.y + q.dy * l;
    }
    if (m.t > 0.81) motion = null;
  }
}
