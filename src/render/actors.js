const fig = canvas(480, 402),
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
    "#3df3de",
    "#ff8c44",
    "#bf89ff",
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
    "#197476",
    "#8b493b",
    "#644395",
  ];
function limb(x, y, j, k, w, color, edge) {
  line(ink, w + 3, x, y, j, k);
  line(color, w, x, y, j, k);
  line(edge, 2, x - 2, y - 2, j - 2, k - 2);
}
function sprite(u) {
  let { kind: i, w } = u,
    pistolPreview =
      !motion &&
      u.kit === 1 &&
      mode === "kit" &&
      people[selected] === u &&
      aimTile,
    preview = !motion && u.w >= 2 && people[selected] === u && marked,
    m =
      motion?.u === u
        ? motion
        : pistolPreview
          ? {
              kit: 1,
              peek: kitPlan(u, aimTile).peek,
              p: [],
              t: 0.23 * u.raise,
              v: aimTile,
            }
          : preview
            ? {
                target: marked,
                peek: plan(u, marked).peek,
                p: [],
                t: 0.17 * u.raise,
                angle: Math.atan2(
                  pos(marked)[1] - pos(u)[1],
                  abs(pos(marked)[0] - pos(u)[0]),
                ),
              }
            : null,
    pistol = m?.kit === 1 ? pistolPose(u, m) : null,
    facing = pistol
      ? pistol.dir
      : preview && pos(marked)[0] !== pos(u)[0]
        ? Math.sign(pos(marked)[0] - pos(u)[0])
        : u.dir,
    walking = m && m.p.length,
    step = walking ? m.walk : 0,
    t = m && !walking ? m.t : 0,
    A = t > 0 && m.target,
    gun = w >= 2,
    hit = u.hurt > 0,
    acc = u.i < 4 && i >= 4 ? cyan : tint[i],
    fat = bodyScale[i],
    sway = round(sin(time * 3 + i * 8)),
    gait = walking ? -cos(step) : 0,
    bob = walking ? round(abs(sin(step)) * 3) : sway;
  const pose = pistol || gunPose(u, m),
    duck = u.duck,
    wall = u.lean * facing;
  let swing = 0,
    aim = pose.lift,
    recoil = pose.kick,
    tilt = 0,
    lean = 0;
  if (A && !gun) {
    let a =
      w === 1
        ? clamp((t - 0.12) * 8, 0, 1) - clamp((t - 0.32) * 8, 0, 1)
        : clamp((t - 0.28) * 6, 0, 1);
    aim = clamp(min(t * 6, (0.79 - t) * 4), 0, 1);
    swing = a * aim;
    lean = round(8 * swing - 3 * aim);
    tilt = (m.angle || 0) * aim;
  }
  c = fc;
  c.setTransform(3, 0, 0, 3, 0, 0);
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
  const sink = round(13 * duck + 3 * abs(wall));
  if (i === 3 || i === 4 || i === 5) {
    let y = -7 + round(gait * 4 + sway);
    limb(-4, -21 + sink, -20, -9, 7, skin[i], skin[i]);
    line(ink, 6, -20, -9, -30, y, -37, y - 6);
    line(skin[i], 3, -20, -9, -30, y, -37, y - 6);
  }
  for (let j of [1, -1]) {
    const footBend = duck * (j === 1 ? 4 : -6);
    let x = j * 10 + round(gait * 7 * j + swing * 4 * j + footBend),
      y = -1 - (walking ? round(max(0, j * sin(step)) * 8) : 0),
      k =
        j * 7 +
        round(gait * 5 * j) +
        3 +
        round(duck * (j === 1 ? 10 : 6) + wall * 2),
      knee = -13 + y * 0.35 + duck * (j === 1 ? 2 : 10);
    limb(j * 7 + wall * 4, -21 + bob + sink, k, knee, 12, "#354a64", "#61718a");
    limb(k, knee, x, y - 2, 9, "#16263d", "#425470");
    rect(ink, x - 5, y - 4, 14, 7);
    rect("#34435b", x - 4, y - 4, 11, 3);
    rect("#92a4bc", x + 2, y - 4, 4, 1);
    rect("#0a1427", k - 4, knee - 2, 9, 7);
    rect("#556277", k - 3, knee - 1, 6, 3);
  }
  const walkLean = walking ? 0.085 : 0;
  c.translate(
    lean +
      (walking ? 2 : 0) +
      (pistol ? 0 : pose.lift * 2 - recoil * 1.4) +
      wall * 8 -
      duck * 4,
    bob + sink,
  );
  c.translate(0, -18);
  c.rotate(walkLean + lean * 0.018 + 0.225 * duck + 0.17 * wall);
  c.translate(0, 18);
  const wide = [59, 57, 62, 56, 52, 53, 60, 55, 53, 56, 61][i];
  const body = () => {
    if (i >= 8) return beetleBody(i, pose.rear || m?.climb, step);
    c.imageSmoothingEnabled = true;
    c.drawImage(
      pose.rear || m?.climb ? backs[i] : faces[i],
      -round(wide * 0.51),
      -75,
      wide,
      59,
    );
    c.imageSmoothingEnabled = false;
  };
  if (pistol) pistolSprite(pistol, body, i);
  else if (
    m?.climb ||
    m?.grenade ||
    (m?.kit != null && (m.kit !== 4 || t < 0.42))
  ) {
    const reach = m.climb ? sin(step) : sin(PI * clamp(t / 0.34, 0, 1));
    for (const side of [-1, 1]) {
      const x = side * 20 + (m.grenade || m.kit != null ? reach * 14 : 0),
        y = -40 - side * reach * 15;
      limb(
        side * 14,
        -33,
        side * 23,
        -34 - side * reach * 6,
        8,
        skin[i],
        skin[i],
      );
      limb(side * 23, -34 - side * reach * 6, x, y, 7, "#263651", "#687f96");
      oval(ink, x, y, 5, 5);
      rect("#53667a", x - 3, y - 3, 6, 5);
    }
    body();
  } else {
    if (!pose.rear) body();
    const X = gun ? pose.gx : 6 + round(swing * 7 + aim * 2),
      Y = gun ? pose.gy : -27 - round(aim * 6) + round(swing * 5),
      ang = gun
        ? pose.pitch
        : -0.91 -
          aim * (w === 1 ? 0.93 : 1.55) +
          swing * (w === 1 ? 2.75 : 3.17) +
          tilt,
      span = gun ? pose.length : 1;
    // The supporting hand stays on the pump during its return stroke.
    const pump = w === 2 ? round(max(0, 1 - abs(t - 0.49) * 10) * 6) : 0;
    const ex = X + cos(ang) * (gun ? 15 - pump : 5) * span - sin(ang) * 3,
      ey = Y + sin(ang) * (gun ? 15 - pump : 5) * span + cos(ang) * 3;
    const rear = pose.rear,
      shoulder = rear ? 17 : -15;
    if (!rear) limb(14, -34, ex, ey, 7, skin[i], "#9cabb6");
    c.save();
    c.translate(X, Y);
    c.rotate(ang);
    c.scale(span, 1);
    c.lineCap = "butt";
    if (gun && w >= 4) drawGun(w, recoil, acc);
    else if (gun) {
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
        rect("#a25634", 10 - pump, 0, 12, 4);
        rect("#ffc36b", 12 - pump, 0, 7, 1);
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
      poly(
        "#bc6636",
        -6,
        -1,
        10,
        -2,
        21,
        -4,
        36,
        -4,
        37,
        3,
        21,
        4,
        9,
        1,
        -6,
        1,
      );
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
    const glove = (x, y) => {
      rect(ink, x - 4, y - 4, 9, 9);
      rect("#53667a", x - 3, y - 3, 7, 5);
      rect("#9eabb2", x - 2, y - 3, 5, 1);
      rect("#1c2b42", x - 2, y, 5, 3);
    };
    if (!(rear && span < 0.72)) glove(ex, ey);
    if (gun && w !== 8 && sin(ang) > 0.68 && aim > 0.7) {
      // From the front the bore is visible beyond the gloved support hand.
      const ax = X + (muzzle[w] - 1) * span * cos(ang) + sin(ang),
        ay = Y + (muzzle[w] - 1) * span * sin(ang) - cos(ang);
      line(ink, 8, ax - 8 * cos(ang), ay - 8 * sin(ang), ax, ay);
      line("#626f83", 4, ax - 8 * cos(ang), ay - 8 * sin(ang), ax, ay);
      oval(ink, ax, ay, 5, 4);
      oval("#adbccd", ax, ay, 4, 3);
      oval(ink, ax, ay, 2.5, 2);
    }
    if (rear) body();
    // A bent arm reaches the grip with two short segments. In rear views
    // the trigger hand passes behind the right shoulder and the stock.
    const hx = rear ? X + 4 : X,
      hy = Y + 3,
      sx = shoulder,
      sy = -31,
      dx = hx - sx,
      elbow = rear ? 23 + aim : sx + 0.365 * dx - aim,
      yy = rear ? -26 - 4 * aim : max(sy, hy) + 2.5 + round(gait * 1.4) - aim;
    limb(sx, sy, elbow, yy, 10, skin[i], skin[i]);
    line("#08122a81", 3, sx + 2, sy + 1, elbow + 2, yy);
    line("#ffffff55", 2, sx - 3, sy, elbow - 3, yy - 2);
    if (!rear) {
      // Keep the illustrated pauldron above the upper arm, below the glove.
      c.save();
      c.beginPath();
      c.moveTo(-26, -46);
      c.lineTo(-9, -46);
      c.lineTo(-9, -33);
      c.lineTo(-15, -30);
      c.lineTo(-26, -32);
      c.closePath();
      c.clip();
      body();
      c.restore();
    }
    limb(elbow, yy, hx, hy, 8, u.i < 4 ? "#263651" : "#522436", "#657086");
    line(acc, 2, elbow - 1, yy - 3, elbow + 1, yy + 3);
    if (!rear) {
      line("#11172a", 2, hx - 6, hy - 3, hx - 5, hy + 4);
      glove(hx, hy);
    } else {
      glove(hx, hy);
      // Rim of the shoulder overlaps the forearm.
      c.imageSmoothingEnabled = true;
      if (i < 8)
        c.drawImage(
          backs[i],
          123,
          78,
          56,
          43,
          -round(wide * 0.51) + (wide * 123) / 180,
          -75 + (59 * 78) / 180,
          (wide * 56) / 180,
          (59 * 43) / 180,
        );
      c.imageSmoothingEnabled = false;
    }
  }
  c.restore();
  c = ctx;
  let [x, y] = firingPos(u, m);
  c.save();
  c.translate(round(x), round(y));
  c.scale(facing * fat * 1.12, fat * 1.1);
  c.imageSmoothingEnabled = true;
  c.drawImage(fig, -75, -111, 160, 134);
  c.restore();
}
function pistolSprite(p, body, i) {
  const { gx, gy, rear, pitch, length, kick } = p;
  const arm = (side, handX, handY) => {
    const sx = side * 14,
      sy = -32,
      elbow = rear ? 20 : sx + (handX - sx) * 0.44;
    const elbowY = rear ? -27 : max(gy, -31) + 7;
    limb(sx, sy, elbow, elbowY, 9, skin[i], skin[i]);
    limb(elbow, elbowY, handX, handY, 8, "#283850", "#65778b");
    line(tint[i], 2, elbow - 1, elbowY - 3, elbow + 1, elbowY + 3);
  };
  if (rear) body();
  arm(1, gx + 2, gy + 3);
  if (!rear) {
    body();
    arm(-1, gx - 2, gy + 2);
    c.save();
    c.beginPath();
    c.rect(-26, -46, 17, 14);
    c.clip();
    body();
    c.restore();
  }
  c.save();
  c.translate(gx, gy);
  c.rotate(pitch);
  rect(ink, -5, -5, 9, 15);
  rect("#685345", -3, -3, 6, 12);
  rect(ink, 0, -4, 10, 7);
  rect("#8497a7", 3, -2, 5, 3);
  rect(ink, -6, -2, 12, 10);
  rect("#435971", -5, -1, 10, 7);
  rect("#92a5ba", -4, 0, 8, 2);
  rect("#223447", -4, 4, 8, 2);
  c.scale(length, 1);
  rect(ink, -5, -9, 25, 8);
  rect("#455b73", -4, -8, 23, 5);
  rect("#c9d5de", -4 - 3 * kick, -8, 22, 2);
  rect(ink, 13, -10, 3, 2);
  rect(tint[i], 11, -6, 4, 2);
  for (let j = 0; j < 3; j++) rect(ink, -3 + j * 2 - 3 * kick, -6, 1, 3);
  rect(ink, 18, -8, 2, 6);
  c.restore();
}
