let last = 0;
function frame(now) {
  let dt = min(0.05, (now - last) / 1000);
  last = now;
  if (!dlg.open) update(dt);
  let k = sc * mag;
  c.imageSmoothingEnabled = false;
  let sw = max(W, H * 1.78) * 1.12;
  c.drawImage(
    sky,
    (W - sw) / 2 + panX * 0.05,
    -sw * 0.032 + panY * 0.034,
    sw,
    sw / 1.78,
  );
  rect("#020d2250", 0, 0, W, H);
  c.save();
  c.translate(
    round(ox + shake * (Math.random() - 0.5)),
    round(oy + shake * (Math.random() - 0.5)),
  );
  c.scale(k, k);
  c.drawImage(ground, -750, -390);
  hot = mouse && !drag && !motion ? point(...mouse) : null;
  if (grid)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        let [x, y] = pos({ x: i, y: j });
        tile(blocked(i, j) ? "#ee5e671e" : "#8af5ff2c", x, y, 0.93);
      }
  let note = "",
    u = people[selected];
  V.style.cursor = drag ? "grabbing" : hot?.i != null ? "pointer" : "crosshair";
  if (hot) {
    let [x, y] = pos(hot),
      enemy = hot.i >= 4,
      walk = hot.i == null,
      route = walk || (enemy && u.w < 2) ? path(u, hot, enemy) : [];
    if (walk || enemy) {
      tile(
        !route ? "#fe4c5033" : enemy ? "#fa3b585e" : "#57fae649",
        x,
        y,
        0.95,
      );
      line(
        route ? (enemy ? red : cyan) : "#f85767",
        2,
        x - 54,
        y,
        x,
        y - 23,
        x + 54,
        y,
        x,
        y + 23,
        x - 54,
        y,
      );
      if (route)
        for (let f of route) {
          let [a, b] = pos(f);
          oval(cyan, a, b, 4, 2);
        }
      if (enemy)
        note =
          names[hot.i] +
          "  /  " +
          (route
            ? ["Wuchtschlag", "Doppelschnitt", "Schrotschuss", "Feuerstoß"][u.w]
            : "Weg versperrt");
    } else note = names[hot.i] + "  /  " + weapons[hot.w];
  }
  let msg = now < until ? notice : note;
  if ($("label").textContent !== msg) $("label").textContent = msg;
  for (let v of people) {
    let [x, y] = pos(v);
    oval("#040d1cb3", x, y + 1, 29, 11);
    oval("#030a18b0", x, y + 1, 20, 7);
    if (u === v) {
      glow("#ffc6307a", x, y, 55, 26);
      line(yellow, 3, x - 43, y, x, y - 18, x + 43, y, x, y + 18, x - 43, y);
    } else {
      c.beginPath();
      c.ellipse(x, y, 25, 10, 0, 0, 7);
      c.strokeStyle = v.i < 4 ? "#4fffeeaf" : "#ff5164bd";
      c.lineWidth = 2;
      c.stroke();
    }
  }
  let items = props
    .concat(people.map((v) => ({ v, z: pos(v)[1] })))
    .sort((a, b) => a.z - b.z);
  for (let o of items)
    if (o.v) sprite(o.v);
    else {
      c.save();
      if (
        people.some((v) => {
          let [x, y] = pos(v);
          return (
            y < o.z &&
            y > o.z - (o.t === 5 ? 105 : o.t <= 2 ? 100 : 43) &&
            abs(x - o.a) < (o.t <= 2 ? 107 : 32) &&
            (o.t > 2 || y < o.b + (x - o.a) * (o.d > 1 ? -1 : 1) * 0.43 + 44)
          );
        })
      )
        c.globalAlpha = o.t === 5 ? 0.13 : 0.38;
      prop(o);
      c.restore();
    }
  effects();
  for (let v of people) {
    let [x, y] = pos(v),
      sel = v === u;
    y -= [97, 92, 99, 94, 77, 82, 96, 92][v.i];
    let col = sel ? yellow : v.i < 4 ? cyan : red;
    if (sel) {
      y += sin(time * 4) * 2;
      poly(ink, x - 12, y - 8, x + 12, y - 8, x, y + 4);
      poly(col, x - 9, y - 7, x + 9, y - 7, x, y + 1);
    } else if (v.i >= 4) {
      poly(ink, x - 8, y, x, y - 8, x + 8, y, x, y + 8);
      poly(col, x - 6, y, x, y - 6, x + 6, y, x, y + 6);
      rect(ink, x - 2, y - 2, 4, 4);
    } else {
      rect(ink, x - 10, y - 2, 20, 6);
      rect(col, x - 8, y, 16, 2);
    }
  }
  c.restore();
  for (let i = 0; i < 65; i++) {
    let x = (i * 157) % W,
      y = ((i * 839) % H) * 0.69 + H * 0.27,
      t = (time * 1.28 + i * 0.623) % 1;
    c.globalAlpha = (1 - t) * 0.36;
    c.beginPath();
    c.ellipse(x, y, t * 11, t * 3, 0, 0, 6.28);
    c.strokeStyle = "#9dc4de";
    c.lineWidth = 1;
    c.stroke();
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 110; i++) {
    let x = (i * 991 + W - ((time * 76) % W)) % W,
      y = (i * 311 + time * 470) % H;
    line("#9dd6ff30", 1, x, y, x - 2, y + 9);
  }
  requestAnimationFrame(frame);
}
