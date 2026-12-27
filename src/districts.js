function districtTile(i, j, x, y) {
  const neon = run.stage === 1;
  tile(
    neon ? ["#271e47aa", "#171b3599", "#361e48ad"][(i + j) % 3] : "#114336ac",
    x,
    y,
    0.98,
  );
  if (neon) {
    const light = (i + j) % 2 ? "#ec4dca" : "#68daff";
    if ([2, 8, 14, 20].includes(i))
      line("#ecea9990", 2, x - 34, y + 15, x + 31, y - 13);
    if ((i * 3 + j) % 7 === 0) {
      glow(light + "42", x, y, 104, 23);
      for (let z = 0; z < 12; z++)
        rect(
          light + "72",
          x - 18 + rand() * 24,
          y - 10 + z * 2,
          rand() * 25,
          1,
        );
    }
  } else {
    if (i % 5 === 0 || j % 6 === 0) {
      const d = i % 5 ? 1 : -1;
      line("#091827", 8, x - 28, y - d * 12, x + 28, y + d * 12);
      line("#59847a", 3, x - 28, y - d * 12, x + 28, y + d * 12);
      rect("#a9cc9b", x - 4, y - 4, 9, 7);
    }
    for (let n = 0; n < 8; n++)
      rect("#82c87455", x + rand() * 45 - 25, y + rand() * 16 - 8, 5, 2);
  }
}
function districtProp(t, d, a, b) {
  const neon = run.stage === 1;
  if (t === 3 && neon) return false;
  const color = neon ? (t === 1 ? "#ff56cb" : "#5eeaff") : "#95ef88";
  if (t === 4 && neon) {
    c.transform(1, 0.42, 0, 1, 0, 0);
    rect(ink, -34, -23, 68, 31);
    rect("#86214c", -31, -21, 62, 24);
    for (const x of [-23, 16]) {
      oval(ink, x, 4, 8, 8);
      oval("#7784a6", x, 4, 4, 4);
    }
    poly(ink, -26, -20, -16, -35, 12, -35, 23, -20);
    poly("#879bcd", -21, -22, -14, -32, 10, -32, 18, -22);
    rect("#401e4a", -3, -33, 3, 14);
    rect("#ff868f", -31, -20, 61, 3);
    rect("#ffec94", 23, -14, 8, 5);
    glow("#ff829681", 28, -11, 32);
    rect("#fb4057", -31, -14, 6, 6);
    rect(yellow, -6, -14, 11, 4);
    return true;
  }
  if (t === 3) {
    rect(ink, -22, -22, 44, 28);
    rect("#2a6967", -20, -20, 40, 22);
    rect("#5aae88", -22, -21, 44, 4);
    for (let i = 0; i < 11; i++) {
      const x = sin(a + i * 19) * 22,
        h = -32 - abs(cos(i * 5 + b)) * 18;
      poly(
        i % 2 ? "#358d4f" : "#75c64d",
        0,
        -20,
        x * 0.6 - 6,
        h + 9,
        x,
        h,
        x * 0.6 + 3,
        h + 12,
      );
    }
    return true;
  }
  if (t === 5 && neon) {
    line(ink, 7, 0, 0, 0, -94);
    const hue = a > 0 ? "#fa51c4" : "#6bf1ff";
    glow(hue + "88", 0, -75, 94);
    rect(ink, -31, -95, 62, 37);
    rect(hue, -29, -93, 58, 33);
    rect("#260f39", -27, -91, 54, 29);
    c.font = "20px slash";
    c.fillStyle = hue;
    c.textAlign = "center";
    c.fillText(a > 0 ? "NOVA" : "OPEN", 0, -70);
    return true;
  }
  if (t > 2) return false;
  if (d > 1) c.scale(-1, 1);
  c.translate(-56, -45);
  c.save();
  c.transform(1, 3 / 7, -1, 3 / 7, 0, -54);
  rect(ink, 0, 0, 161, 49);
  rect(neon ? "#373856" : "#41655e", 2, 2, 157, 45);
  for (let i = 5; i < 160; i += neon ? 24 : 8) rect("#0d203780", i, 3, 2, 43);
  rect(color, 0, 46, 161, 3);
  rect(color, 158, 0, 3, 49);
  c.restore();
  for (const front of [false, true]) {
    const L = front ? 161 : 49;
    c.save();
    c.translate(front ? -49 : 161, ((front ? 49 : 161) * 3) / 7 - 54);
    c.transform(1, (front ? 3 : -3) / 7, 0, 1, 0, 0);
    rect(ink, 0, 0, L, 54);
    rect(neon ? "#241832" : "#164039", 3, 2, L - 6, 49);
    for (let x = 6; x < L - 10; x += 14) {
      rect(neon ? "#583465" : "#366c60", x, 9, 11, 32);
      if (neon) rect(color + "80", x, 11, 10, 9);
      else line("#193737", 2, x, 11, x + 10, 40);
    }
    rect(color, 0, 3, L, 2);
    if (front && neon) {
      rect("#110e24", 21, 15, 119, 28);
      c.fillStyle = color;
      c.font = "23px slash";
      c.textAlign = "center";
      if (d > 1) {
        c.translate(161, 0);
        c.scale(-1, 1);
      }
      c.fillText(t === 1 ? "ARCADE 86" : "NIGHT CLUB", 80, 36);
    }
    if (!neon)
      for (let j = 0; j < 5; j++)
        rect("#66b858", j * 7 + 2, 1, 4, 12 + 10 * sin(j + a));
    c.restore();
  }
  return true;
}
function drawMission() {
  const pulse = 0.6 + 0.32 * sin(time * 4);
  function pin(f, title, color) {
    const [x, y] = pos(f);
    tile(color + "55", x, y);
    glow(color + "61", x, y, 58, 25);
    const h = y - 16 - pulse * 7;
    rect(ink, x - 34, h - 15, 68, 21);
    c.save();
    c.font = "16px hud";
    c.textAlign = "center";
    c.fillStyle = color;
    c.fillText(title, x, h + 1);
    c.restore();
    poly(color, x - 6, h + 7, x + 6, h + 7, x, h + 13);
  }
  for (const v of caches) pin(v, "VORRAT", yellow);
  if (run.stage === 1) {
    if (!hacked) {
      const [x, y] = pos(consoleTile);
      rect(ink, x - 14, y - 20, 28, 21);
      rect("#fa4bcf", x - 11, y - 18, 22, 10);
      pin(consoleTile, "HACK", "#ff80d9");
    }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const [x, y] = pos({ x: exitTile.x + i, y: exitTile.y + j });
        tile(hacked ? "#4cffe58c" : "#4cffe52a", x, y, 0.94);
      }
    pin(exitTile, "EXIT", cyan);
  }
  if (run.stage === 2) {
    const f = people[8].warning;
    if (f) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const a = { x: f.x + i, y: f.y + j };
          if (
            high(f) !== high(a) ||
            a.x < 0 ||
            a.y < 0 ||
            a.x >= size ||
            a.y >= size
          )
            continue;
          tile("#ff343877", ...pos(a), 0.92);
        }
      pin(f, "SPRUNG", "#ff8860");
    }
    for (let i = 0; i < 20; i++) {
      const [x, y] = pos({ x: 6 + (i % 4) * 4, y: 6 + Math.floor(i / 4) * 3 });
      glow(
        "#bdffde22",
        x + 10 * sin(i + time),
        y - ((i * 13 + time * 16) % 65),
        26,
      );
    }
  }
}
function drawDestination() {
  const f = hacked ? exitTile : consoleTile;
  const [x, y] = pos(f),
    k = sc * mag,
    px = x * k + ox,
    py = y * k + oy;
  const color = hacked ? cyan : "#ff8cdf";
  const left = clamp(px, 64, W - 64),
    top = clamp(py - 90, 142, H - 180);
  c.save();
  c.translate(left, top);
  const angle = Math.atan2(py - top, px - left);
  c.rotate(angle);
  line(ink, 6, 14, 0, 44, 0);
  line(color, 2, 14, 0, 44, 0);
  poly(color, 53, 0, 42, 6, 42, -6);
  c.restore();
  rect(ink, left - 44, top - 12, 88, 24);
  c.save();
  c.font = "17px hud";
  c.fillStyle = color;
  c.textAlign = "center";
  c.fillText(hacked ? "FLUCHT" : "TERMINAL", left, top + 6);
  c.restore();
}

// Van windshield, dashboard and instruments in the level-up screen.
function cockpit() {
  const screen = canvas(340, 105),
    prior = c;
  c = screen.getContext("2d");
  const sky = c.createLinearGradient(0, 0, 0, 90);
  sky.addColorStop(0, "#292255");
  sky.addColorStop(0.8, "#dd437d");
  sky.addColorStop(1, "#fea361");
  c.fillStyle = sky;
  c.fillRect(0, 0, 340, 105);
  oval("#ffc467", 217, 54, 30, 30);
  for (let j = 40; j < 79; j += 5) rect("#fc6960", 186, j, 63, 2);
  for (let i = 0; i < 32; i++) {
    const h = 12 + ((i * 37) % 57) * min(1, abs(20 - i) / 7);
    rect("#1a2544", 11 * i, 82 - h, 12, h);
    for (let j = 0; j < h - 5; j += 7)
      rect((i + j) % 2 ? "#df7493" : "#7bc6c9", 11 * i + 3, 84 - h + j, 4, 2);
  }
  poly(
    "#050e21",
    0,
    0,
    340,
    0,
    340,
    105,
    309,
    105,
    338,
    7,
    9,
    7,
    36,
    105,
    0,
    105,
  );
  rect("#071326", 0, 81, 340, 24);
  line("#0b1528", 3, 74, 81, 168, 59, 179, 59);
  rect(ink, 149, 0, 5, 12);
  rect(ink, 124, 10, 57, 15);
  rect("#536688", 128, 12, 49, 10);
  line(yellow, 1, 170, 24, 170, 34);
  rect(ink, 166, 35, 10, 10);
  rect("#fff6d3", 169, 38, 4, 4);
  c.beginPath();
  c.arc(84, 108, 33, PI, 2 * PI);
  c.strokeStyle = ink;
  c.lineWidth = 9;
  c.stroke();
  for (let i = 0; i < 3; i++) {
    rect("#31495e", 131 + i * 21, 87, 18, 11);
    rect(i === 0 ? yellow : cyan, 133 + i * 21, 89, 13, 3);
  }
  rect("#132c3b", 208, 85, 78, 16);
  for (let i = 0; i < 20; i++)
    rect("#59efd1", 213 + 3 * i, 95 - (i % 7), 2, 3 + (i % 7));
  c = prior;
  return screen;
}
