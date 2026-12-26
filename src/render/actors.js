const fig = canvas(160, 134),
  fc = fig.getContext("2d");
const tint = [
    "#ff9137",
    "#2ef8e2",
    "#fecd39",
    "#a4e457",
    "#f24151",
    "#ff7843",
    "#ff4856",
    "#cb3b62",
  ],
  skin = [
    "#8797ad",
    "#427ac1",
    "#956e9f",
    "#70a041",
    "#927f96",
    "#a25832",
    "#d77283",
    "#64728b",
  ];
function limb(x, y, j, k, w, color, edge) {
  line(ink, w + 3, x, y, j, k);
  line(color, w, x, y, j, k);
  line(edge, 2, x - 2, y - 2, j - 2, k - 2);
}
function sprite(u) {
  let { i, w } = u,
    m = motion?.u === u ? motion : null,
    walking = m && m.p.length,
    step = walking ? m.walk : 0,
    t = m && !walking ? m.t : 0,
    A = t > 0 && m.target,
    gun = w >= 2,
    hit = u.hurt > 0,
    acc = tint[i],
    fat = [1.11, 1, 1.14, 1, 0.86, 0.92, 1.06, 1][i],
    sway = round(sin(time * 3 + i * 8)),
    gait = sin(step),
    bob = walking ? round(abs(cos(step)) * 3) : sway;
  let swing = 0,
    aim = 0,
    recoil = 0,
    tilt = 0,
    lean = 0;
  if (A) {
    if (gun) {
      aim = clamp(min(t * 7, (0.78 - t) * 5), 0, 1);
      recoil = max(
        0,
        ...(w === 2 ? [0.24] : [0.22, 0.33, 0.44]).map((v) =>
          t < v ? 0 : 1 - (t - v) * 11,
        ),
      );
      tilt = m.angle * aim;
    } else {
      let a =
        w === 1
          ? clamp((t - 0.12) * 8, 0, 1) - clamp((t - 0.32) * 8, 0, 1)
          : clamp((t - 0.28) * 6, 0, 1);
      aim = clamp(min(t * 6, (0.79 - t) * 4), 0, 1);
      swing = a * aim;
      lean = round(8 * swing - 3 * aim);
      tilt = m.angle * aim;
    }
  }
  c = fc;
  c.clearRect(0, 0, 160, 134);
  c.save();
  c.translate(75, 111);
  c.lineCap = "round";
  c.lineJoin = "round";
  if (u.down) {
    c.globalAlpha = 1 - u.down;
    c.translate(0, -6 * sin(u.down * PI));
    c.rotate(-u.down * 1.45);
  }
  if (hit) {
    c.rotate(-u.hurt * 0.34);
    c.translate(-u.hurt * 6, 0);
  }
  if (i === 3 || i === 4 || i === 5) {
    let y = -7 + round(gait * 4 + sway);
    limb(-4, -21, -20, -9, 7, skin[i], skin[i]);
    line(ink, 6, -20, -9, -30, y, -37, y - 6);
    line(skin[i], 3, -20, -9, -30, y, -37, y - 6);
  }
  for (let j of [1, -1]) {
    let x = j * 10 + round(gait * 10 * j) + round(swing * 5 * j),
      y = -1 - (walking ? round(max(0, j * cos(step)) * 8) : 0),
      k = j * 6 + round(gait * 5 * j) + 3;
    limb(j * 7, -21 + bob, k, -13 + y * 0.35, 12, "#354a64", "#61718a");
    limb(k, -13 + y * 0.35, x, y - 2, 9, "#16263d", "#425470");
    rect(ink, x - 5, y - 4, 14, 7);
    rect("#34435b", x - 4, y - 4, 11, 3);
    rect("#92a4bc", x + 2, y - 4, 4, 1);
    rect("#0a1427", k - 4, -15 + y * 0.35, 9, 7);
    rect("#556277", k - 3, -14 + y * 0.35, 6, 3);
  }
  c.translate(lean + (walking ? 2 : 0) - round(recoil * 4), bob);
  c.rotate(walking ? 0.1 : lean * 0.018 - recoil * 0.07);
  // The neck and shoulder armour share a single silhouette with the head.
  c.imageSmoothingEnabled = true;
  const wide = [59, 57, 62, 56, 52, 53, 60, 55][i];
  c.drawImage(faces[i], -round(wide * 0.51), -75, wide, 59);
  c.imageSmoothingEnabled = false;
  const reload = m?.reload ? sin((PI * t) / 0.85) : 0;
  let X = 16 + round(aim * 4) + round(swing * 6),
    Y = -25 + reload * 5 - round(aim * 5) + round(swing * 6),
    ang = gun
      ? 0.18 * (1 - aim) - reload * 0.78 + tilt - recoil * 0.13
      : -0.83 -
        aim * (w === 1 ? 0.93 : 1.55) +
        swing * (w === 1 ? 2.75 : 3.17) +
        tilt;
  let ex = X + round(cos(ang) * (gun ? 12 : 5)),
    ey = Y + round(sin(ang) * (gun ? 12 : 5));
  limb(15, -32, ex, ey, 7, skin[i], "#9cabb6");
  c.save();
  c.translate(X, Y);
  c.rotate(ang);
  c.lineCap = "butt";
  if (gun) {
    rect(ink, -12, -5, 40, 9);
    rect("#3e5065", -11, -4, 25, 5);
    rect("#a2baca", -10, -4, 28, 1);
    rect(ink, 6, 1, 6, 8);
    rect("#394963", 7, 3, 4, 5);
    rect("#92a0a9", 19, -3, 10, 2);
    rect(ink, 27, -4, 4, 6);
    rect(acc, 1, -2, 4, 2);
    if (w === 2) {
      rect("#bf6936", -11, -3, 9, 4);
      rect("#a25634", 10 - round(max(0, 1 - abs(t - 0.49) * 10) * 6), 0, 12, 4);
      rect("#ffc36b", 12, 0, 7, 1);
    } else {
      rect(ink, 0, -9, 11, 5);
      rect("#48627a", 1, -8, 8, 2);
      rect(red, 9, -8, 2, 3);
      rect("#374966", 13, -3, 8, 4);
    }
    if (recoil > 0.25)
      poly("#fff1aa", 30, -1, 35, -8, 34, -4, 49, -2, 36, 0, 40, 5, 31, 1);
  } else if (w === 0) {
    poly(
      ink,
      -7,
      -3,
      9,
      -3,
      21,
      -6,
      37,
      -6,
      39,
      -4,
      39,
      4,
      37,
      6,
      21,
      6,
      9,
      3,
      -7,
      3,
    );
    poly("#bc6636", -6, -1, 10, -2, 21, -4, 36, -4, 37, 3, 21, 4, 9, 1, -6, 1);
    rect("#ffe096", 19, -4, 17, 3);
    rect("#fbac55", 11, -2, 12, 2);
    rect("#c13c35", 31, -4, 3, 8);
    rect(ink, -7, -3, 3, 6);
  } else {
    rect(ink, -9, -2, 20, 5);
    rect(yellow, 8, -6, 3, 12);
    poly(ink, 11, -3, 36, -3, 47, -6, 43, 0, 35, 2, 11, 3);
    poly("#b2ecff", 11, -2, 37, -2, 46, -5, 40, 0, 11, 2);
    line("white", 1, 12, 1, 36, 0, 43, -3);
    rect(red, -9, -2, 3, 4);
  }
  c.restore();
  rect(ink, ex - 3, ey - 2, 7, 7);
  rect("#465466", ex - 2, ey, 5, 3);
  const elbow = -10 + round(swing * 7 + gait * 2),
    yy = -21 + round(gait * 3) - round(aim * 5);
  limb(-16, -32, elbow, yy, 10, skin[i], skin[i]);
  line("#08122a81", 4, -13, -31, elbow + 3, yy);
  line("#ffffff55", 2, -20, -31, elbow - 4, yy - 2);
  line("#070e2077", 2, -19, -34, -13, -36);
  limb(elbow, yy, X, Y, 9, i < 4 ? "#263651" : "#522436", "#657086");
  limb(X - 4, Y, X, Y, 8, "#20293e", "#7c8fa1");
  line("#a7c7d088", 1, elbow + 2, yy - 4, X - 6, Y - 4);
  line("#071126", 2, X - 9, Y - 4, X - 7, Y + 4);
  line("#63728f", 2, X - 7, Y - 4, X - 5, Y + 3);
  line(acc, 2, elbow - 1, yy - 3, elbow + 1, yy + 3);
  line("#11172a", 2, elbow + 4, yy - 3, elbow + 5, yy + 3);
  rect(ink, X - 4, Y - 3, 9, 8);
  rect("#617289", X - 3, Y - 2, 6, 4);
  c.restore();
  c = ctx;
  let [x, y] = pos(u);
  c.save();
  c.translate(round(x), round(y));
  c.scale(u.dir * fat * 1.12, fat * 1.1);
  c.imageSmoothingEnabled = false;
  c.drawImage(fig, -75, -111);
  c.restore();
}
