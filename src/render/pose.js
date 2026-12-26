// One local coordinate system for the weapon, the hands and the tracer origin.
const bodyScale = [1.11, 1, 1.14, 1, 0.86, 0.92, 1.06, 1];
function gunPose(u, m) {
  const t = m?.p.length ? 0 : m?.t || 0,
    firing = u.w >= 2 && !!m?.target && !m.p.length;
  const lift = m?.primed
    ? clamp((0.8 - t) / 0.21, 0, 1)
    : firing
      ? clamp(min(t / 0.17, (0.8 - t) / 0.21), 0, 1)
      : 0;
  const kick = firing
    ? max(
        0,
        ...(u.w === 2 ? [0.24] : [0.22, 0.33, 0.44]).map((v) =>
          t < v ? 0 : 1 - (t - v) * 11,
        ),
      )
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
function gunTip(u, m) {
  const { gx, gy, length, pitch, kick, lift } = gunPose(u, m);
  const k = bodyScale[u.i],
    [x, y] = pos(u);
  const sway = round(sin(time * 3 + u.i * 8));
  const sx = gx + 31 * length * cos(pitch) + sin(pitch);
  const sy = gy + 31 * length * sin(pitch) - cos(pitch);
  return [
    x + u.dir * k * 1.12 * (sx + lift * 2 - kick * 1.4),
    y + k * 1.1 * (sy + sway),
  ];
}
function settle(u, dt) {
  const targeting = marked && u.w >= 2 && people[selected] === u;
  const active =
    targeting ||
    (motion &&
      ((motion.u === u && !motion.reload) ||
        (motion.target === u && motion.push)));
  const wall = !active && u.hp ? edges(u)[0] : null;
  const duck = wall?.value === 22 ? 1 : 0,
    lean = wall?.value === 40 ? wall.dx - wall.dy : 0;
  const speed = dt * (active ? 10 : 5.5);
  u.raise = clamp((u.raise || 0) + (targeting ? 1 : -1) * dt * 7, 0, 1);
  u.duck += clamp(duck - u.duck, -speed, speed);
  u.lean += clamp(lean - u.lean, -speed, speed);
}
