// One local coordinate system for the weapon, the hands and the tracer origin.
const bodyScale = [1.11, 1, 1.14, 1, 0.86, 0.92, 1.06, 1, 0.9, 0.98, 1.07,1,1,1,.92,.92,.92,1.08];
function gunPose(u, m) {
  const t = m?.p.length ? 0 : m?.t || 0,
    firing = u.w >= 2 && !!m?.target && !m.p.length;
  const lift = m?.primed
    ? clamp((0.8 - t) / 0.21, 0, 1)
    : firing
      ? clamp(min(t / 0.17, (0.8 - t) / 0.21), 0, 1)
      : 0;
  const kick = firing
    ? max(0, ...times[u.w].map((v) => (t < v ? 0 : 1 - (t - v) * 11)))
    : 0;
  const angle = firing ? m.angle || 0 : 0;
  const rear = angle < -0.18 && lift > 0.25;
  const depth = abs(sin(angle)),
    reload = m?.reload ? sin((PI * t) / 0.85) : 0;
  const pitch = 0.2 * (1 - lift) - reload * 0.82 + angle * lift - 0.055 * kick;
  // Foreshorten the barrel along the receding axis, not its thickness.
  const length = 1 - lift * (1 - 1 / hypot(cos(angle), 1.91 * sin(angle)));
  const gx =
    6 + lift * (rear ? 9 + depth * 5 : 2 - 6 * depth) - kick * 3 * cos(angle);
  const gy =
    -26 +
    reload * 5 -
    lift * (rear ? 12 : 9) +
    depth * lift * (rear ? -6 : 1) -
    kick * 2 * sin(angle);
  return { rear, kick, gx, gy, pitch, length, lift };
}
function firingPos(u, m) {
  const [x, y] = pos(u);
  if (!m?.peek) return [x, y];
  const [a, b] = pos(m.peek);
  const t = 0.79 * clamp(min(m.primed ? 1 : m.t * 7, (0.8 - m.t) * 6), 0, 1);
  return [x + (a - x) * t, y + (b - y) * t];
}
function gunTip(u, m) {
  const { gx, gy, length, pitch, kick, lift } = gunPose(u, m);
  const k = bodyScale[u.kind ?? u.i],
    [x, y] = firingPos(u, m);
  const sway = round(sin(time * 3 + (u.kind ?? u.i) * 8));
  const sx = gx + muzzle[u.w] * length * cos(pitch) + sin(pitch);
  const sy = gy + muzzle[u.w] * length * sin(pitch) - cos(pitch);
  return [
    x + u.dir * k * 1.12 * (sx + lift * 2 - kick * 1.4),
    y + k * 1.1 * (sy + sway),
  ];
}
function settle(u, dt) {
  const targeting =
    ((marked && u.w >= 2) || (mode === "kit" && u.kit === 1 && aimTile)) &&
    people[selected] === u;
  const active =
    targeting ||
    (motion &&
      ((motion.u === u && !motion.reload) ||
        (motion.target === u && motion.push)));
  const wall = !active && u.hp ? edges(u)[0] : null;
  const duck = wall?.value === 22 ? 1 : 0,
    lean =
      wall?.value === 40
        ? viewDelta(wall.dx, wall.dy).reduce((a, b) => a - b)
        : 0;
  const speed = dt * (active ? 10 : 5.5);
  u.raise = clamp((u.raise || 0) + (targeting ? 1 : -1) * dt * 7, 0, 1);
  u.duck += clamp(duck - u.duck, -speed, speed);
  u.lean += clamp(lean - u.lean, -speed, speed);
}

// Hand, pistol slide and the tracer use one grip-relative transform.
function pistolPose(u, m) {
  const [x, y] = firingPos(u, m),
    [a, b] = pos(m.v),
    scale = bodyScale[u.kind ?? u.i],
    dir = Math.sign(a - x) || u.dir;
  const t = m.t;
  const lift =
    (m.primed ? 1 : clamp(t / 0.23, 0, 1)) * clamp((0.88 - t) / 0.26, 0, 1);
  const age = t - pistolTime;
  const kick =
    age >= 0 && age < 0.18
      ? sin(PI * Math.sqrt(age / 0.18)) * (1 - age / 0.18)
      : 0;
  const depth = (b - y) / max(1, hypot(a - x, b - y));
  const rear = depth < -0.18 && lift > 0.25;
  const gx = 8 + lift * (rear ? 14 : 7 - 10 * abs(depth)) - kick * 3;
  const gy = -21 - lift * (rear ? 18 - 5 * depth : 13 - 4 * depth) - kick * 3;
  const sway = round(sin(time * 3 + (u.kind ?? u.i) * 8));
  const dx = abs(a - x) / (scale * 1.12) - gx,
    dy = (b - 34 + 12 * m.v.duck - y) / (scale * 1.1) - gy - sway;
  const aim =
    Math.atan2(dy, dx) + Math.asin(clamp(5 / max(5, hypot(dx, dy)), 0, 1));
  const pitch = 0.88 * (1 - lift) + aim * lift - kick * 0.19;
  const length = 1 - 0.39 * abs(sin(pitch)) * lift;
  const barrel = 20 * length;
  const mx = gx + barrel * cos(pitch) + 5 * sin(pitch);
  const my = gy + barrel * sin(pitch) - 5 * cos(pitch);
  return {
    gx,
    gy,
    rear,
    lift,
    kick,
    pitch,
    length,
    dir,
    tip: [x + dir * scale * 1.12 * mx, y + scale * 1.1 * (my + sway)],
  };
}
