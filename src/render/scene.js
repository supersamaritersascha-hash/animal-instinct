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
  hot = mouse && !drag && !busy() ? point(...mouse) : null;
  if (grid)
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        let [x, y] = pos({ x: i, y: j });
        tile(blocked(i, j) ? "#ee5e671e" : "#8af5ff2c", x, y, 0.93);
      }
  let note = "",
    u = people[selected];
  V.style.cursor = drag ? "grabbing" : hot?.i != null ? "pointer" : "crosshair";
  if (!busy() && !training)
    for (const f of reach) {
      let [x, y] = pos(f);
      tile(f.cost === 1 ? "#1ae4d628" : "#ffc23718", x, y, 0.95);
      if (f.cost === 1) oval("#53e6dc93", x, y, 3, 1.5);
      else rect("#ffd45d90", x - 2, y - 1, 4, 2);
    }
  const focus = marked || hot;
  if (focus && !busy()) {
    let [x, y] = pos(focus);
    if (focus.i < 4) note = names[focus.i] + " · " + weapons[focus.w];
    else {
      const q = plan(u, focus),
        color = q.error ? red : q.target ? yellow : cyan;
      tile(q.error ? "#fa455136" : "#ffdc753a", x, y, 0.97);
      line(color, 2, x - 54, y, x, y - 23, x + 54, y, x, y + 23, x - 54, y);
      for (const f of q.p || []) {
        const [a, b] = pos(f);
        oval(cyan, a, b, 4, 2);
      }
      if (q.push) {
        let [a, b] = pos(q.push);
        tile("#ff67466e", a, b, 0.9);
        line(red, 3, x, y, a, b);
      }
      if (q.target && u.w >= 2) {
        const [a, b] = pos(u);
        c.setLineDash([6, 5]);
        line("#ffce4599", 2, a, b - 29, x, y - 29);
        c.setLineDash([]);
      }
      if (!training) {
        note = describe(q) + (marked ? " · Ziel erneut anklicken" : "");
        if (!q.error && !q.target && q.cost < u.ap) {
          const future = { ...u, x: focus.x, y: focus.y, ap: u.ap - q.cost };
          const shots = living(false).filter((v) => !plan(future, v).error);
          note +=
            " · " +
            shots.length +
            (shots.length === 1 ? " Ziel" : " Ziele") +
            " danach";
          for (let v of shots) {
            let [a, b] = pos(v);
            tile("#ff506230", a, b, 0.92);
          }
        }
      } else if (q.target) note = names[focus.i] + " · " + weapons[u.w];
    }
  }
  let msg = now < until ? notice : note;
  if ($("label").textContent !== msg) $("label").textContent = msg;
  for (let v of people) {
    if (!v.hp) continue;
    let [x, y] = pos(v);
    oval("#040d1cb3", x, y + 1, 29, 11);
    oval("#030a18b0", x, y + 1, 20, 7);
    if ((phase === "enemy" ? activeAI : u) === v) {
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
    .concat(
      people
        .filter((v) => v.hp || v.down < 1)
        .map((v) => ({ v, z: pos(v)[1] })),
    )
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
    if (!v.hp) continue;
    let [x, y] = pos(v),
      sel = v === (phase === "enemy" ? activeAI : u);
    y -= [97, 92, 99, 94, 77, 82, 96, 92][v.i];
    let col = sel ? yellow : v.i < 4 ? cyan : red;
    if (!training) {
      const bar = 44;
      rect(ink, x - 24, y - 5, 48, 10);
      rect("#402638", x - 22, y - 3, bar, 6);
      rect(col, x - 22, y - 3, (bar * v.hp) / v.maxHp, 6);
      for (let j = 1; j < v.maxHp; j++)
        rect("#08112575", x - 22 + (j * bar) / v.maxHp, y - 3, 1, 6);
      if (v === marked) {
        line(
          yellow,
          2,
          x - 25,
          y - 7,
          x + 25,
          y - 7,
          x + 25,
          y + 7,
          x - 25,
          y + 7,
          x - 25,
          y - 7,
        );
      }
      if (v.i < 4)
        for (let j = 0; j < v.ap; j++)
          rect("#fff6cb", x - 21 + j * 11, y + 6, 9, 2);
      if (!sel) continue;
      y -= 11;
    }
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
