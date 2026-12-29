function drawGun(w, kick = 0, accent = yellow) {
  const end = muzzle[w],
    metal = "#536985",
    light = "#b7cde1",
    dark = "#263952",
    wood = "#c77037";
  const panel = (x, y, l, h, col = metal) => {
    rect(ink, x - 1, y - 1, l + 2, h + 2);
    rect(col, x, y, l, h);
    rect(light, x, y, l, 1);
  };
  panel(-12, -4, 12, 6, w === 8 ? wood : dark);
  panel(-1, 1, 4, 7, dark);
  if (w !== 8) {
    panel(end - 13, -3, 13, 3);
    panel(end - 4, -4, 4, 5, dark);
  }
  panel(-4, -5, w === 6 ? 18 : 25, 7, w === 2 ? wood : metal);
  rect(accent, -2, -3, 5, 2);
  for (let i = 0; i < 3; i++) rect(ink, 8 + 3 * i, -3, 2, 2);
  if (w === 2) {
    panel(10, 0, 11, 4, wood);
    rect("#f48943", -10, -3, 7, 4);
  }
  if (w === 3 || w === 4 || w === 6) panel(5, 2, 5, w === 6 ? 10 : 6, dark);
  if (w === 3) panel(-1, -9, 10, 3);
  if (w === 4) {
    panel(0, -11, 15, 4, dark);
    panel(12, -12, 6, 6);
    rect(cyan, 16, -11, 2, 4);
    panel(22, -4, 6, 5);
    line(ink, 2, 24, 1, 29, 6);
  }
  if (w === 5) {
    panel(-1, -8, 19, 3, dark);
    panel(4, 1, 11, 10, "#59613c");
    for (let j = 0; j < 4; j++) rect("#ffbe4a", 5 + j * 3, 2, 2, 5);
    panel(20, -5, 9, 7);
    rect(ink, 23, -3, 2, 3);
  }
  if (w === 6) {
    panel(0, -8, 6, 3);
    rect(accent, 14, -4, 3, 5);
  }
  if (w === 7) {
    panel(10, -7, 19, 10, "#526646");
    panel(25, -8, 5, 12, dark);
    panel(3, 0, 10, 7);
    rect(yellow, 16, -5, 3, 8);
    rect(yellow, 21, -5, 2, 8);
  }
  if (w === 8) {
    line(light, 1, 17, -14, kick ? 22 : 5, -2, 17, 11);
    line(ink, 5, 17, -14, 24, -6, 24, 2, 17, 11);
    line("#6cd6c1", 2, 17, -14, 24, -6, 24, 2, 17, 11);
    line(ink, 3, 0, -4, 30, -4);
    line(light, 1, 0, -5, 30, -5);
    poly(cyan, 28, -7, 33, -5, 28, -3);
  }
  if (w === 9) {
    panel(1, 1, 14, 7, "#be4025");
    panel(17, -4, 11, 5, wood);
    rect(yellow, 5, 2, 3, 4);
    line(ink, 3, 10, 8, 24, 8, 28, 2);
    poly(yellow, 35, -1, 38, -6, 40, -2);
  }
  if (kick > 0.25 && ![8, 9].includes(w))
    poly(
      "#fff3b1",
      end,
      -1,
      end + 6,
      -7,
      end + 4,
      -3,
      end + 14,
      -1,
      end + 6,
      1,
      end + 9,
      5,
      end,
      1,
    );
}
function gearImage(index, secondary) {
  const prior = c,
    im = canvas(72, 34);
  c = im.getContext("2d");
  c.translate(36, 17);
  if (!secondary) {
    c.translate(-14, 1);
    if (index >= 2) drawGun(index);
    else if (index === 0) {
      poly(ink, -10, -3, 11, -4, 33, -7, 39, -5, 39, 5, 33, 7, 11, 4, -10, 3);
      poly(
        "#bf6f38",
        -9,
        -1,
        14,
        -3,
        34,
        -5,
        37,
        -3,
        37,
        3,
        34,
        5,
        14,
        3,
        -9,
        1,
      );
      line("#ffd491", 2, 0, -1, 33, -4);
      rect(red, 29, -5, 4, 10);
    } else {
      rect("#b53141", -12, -2, 17, 5);
      rect(yellow, 4, -6, 3, 13);
      poly("#a0c8e5", 8, -2, 39, -2, 46, -7, 41, 1, 33, 3, 8, 3);
      line("#fff", 1, 9, 2, 34, 2, 42, -2);
    }
  } else drawExtra(index);
  c = prior;
  return im;
}
function drawExtra(k) {
  const steel = "#97b1ca",
    gray = "#415473";
  if (k === 0) {
    line(steel, 3, -16, 0, 15, 0);
    for(const s of [-1,1]){
      line(cyan,3,14,0,8,9*s,2,9*s,-1,5*s);
      line("#fff",1.5,14,0,8,8*s,3,8*s);
    }
    rect(yellow,9,-3,4,6);
    rect(gray, -16, -4, 10, 9);
    rect(yellow, -14, -2, 3, 5);
  } else if (k === 1) {
    poly(gray, -11, -6, 12, -6, 12, 1, 0, 1, -4, 10, -12, 10, -8, 1, -11, 1);
    rect(steel, -11, -6, 24, 3);
    rect(yellow, 6, -6, 3, 5);
    rect("#be7637", -8, 2, 4, 6);
  } else if (k === 2) {
    rect("#d47830", -18, -2, 13, 5);
    rect(steel, -6, -5, 3, 11);
    poly("#b3cee2", -3, -3, 17, -3, 9, 3, -3, 3);
    line("#fff", 1, -2, 2, 10, 2, 17, -3);
  } else if (k === 3) {
    rect(steel, -6, -11, 12, 5);
    rect("#b62747", -14, -8, 28, 18);
    rect(red, -12, -6, 24, 13);
    rect("white", -2, -5, 4, 13);
    rect("white", -6, 0, 12, 4);
  } else if (k === 4) {
    for (const i of [-1, 1]) {
      line(steel, 3, 0, 2, i * 13, -2, i * 13, -6);
      rect(cyan, i * 13 - 8, -8, 16, 2);
    }
    rect(gray, -8, -4, 16, 12);
    rect(steel, -7, -4, 14, 4);
    oval(cyan, 0, 4, 3, 3);
  } else if (k === 5) {
    poly(steel, -11, -9, 0, -12, 11, -9, 10, 4, 0, 13, -10, 4);
    poly(gray, -8, -7, 0, -9, 8, -7, 7, 3, 0, 9, -7, 3);
    line(cyan, 3, -5, 1, 0, -4, 5, 1);
  } else if (k === 6) {
    rect(gray, -14, -6, 28, 14);
    rect("#cd4544", -12, -5, 24, 11);
    rect(ink, -8, -7, 3, 16);
    rect(ink, 5, -7, 3, 16);
    rect(yellow, -3, -4, 6, 5);
    line(yellow, 1, 0, -4, 0, -10, 11, -10, 11, -5);
  } else {
    rect(steel, -14, -6, 19, 13);
    rect(gray, -12, -4, 16, 9);
    for (const n of [-1, 1]) rect(yellow, 5, n * 4 - 1, 6, 2);
    line(cyan, 2, 12, -5, 15, -2, 11, 1, 14, 5);
  }
}
function equipmentEffects(m) {
  const { u, kit: k, t } = m;
  if (m.origin) {
    const [x, y] = m.origin,
      [a, b] = pos(m.target);
    if (u.w === 7 && t < 0.65) {
      const f = clamp((t - 0.22) / 0.43, 0, 1),
        i = x + (a - x) * f,
        j = y + (b - y) * f - 290 * f * (1 - f);
      glow("#ffce4588", i, j, 20);
      drawGrenade(i,j,t,true);
    }
    if (u.w === 9 && t < 0.78) {
      for (const tile of m.area.cone) {
        const [ex, ey] = pos(tile);
        for (let j = 0; j < 5; j++) {
          const f = ((t - 0.23) * 3 + j * 0.2) % 1;
          if (f < 0 || f > min(1, (t - 0.23) * 5)) continue;
          const i = x + (ex - x) * f,
            l = y + (ey - y - 12) * f - 12 * sin(f * PI + j) * f;
          const a0=j*12.7+tile.x*3+tile.y*7+t*23;
          const px=i+sin(a0)*12*f,py=l-23*f*f+cos(a0*1.3)*8*f;
          const r=7+f*10+sin(a0*3)*3;
          oval("#ff41155e",px,py,r*1.35,r*1.25);
          oval("#ff8b21ae",px,py-2,r,r*.84);
          oval("#fff9a3bb",px,py+1,r*.55,r*.54);
          if(f>.45)rect("#ffcf42",px+sin(a0)*18,py-f*36,3,4);
        }
      }
    }
  }
  if (k == null) return;
  const [x, y] = pos(u),
    [a, b] = pos(m.v),
    sx = x + u.dir * 23,
    sy = y - 40,
    ex = a,
    ey = b - 32;
  const p = clamp(t / 0.26, 0, 1),
    i = sx + (ex - sx) * p,
    j = sy + (ey - sy) * p;
  c.save();
  c.globalAlpha = clamp((0.9 - t) * 5, 0, 1);
  if (k === 0) {
    line(ink, 5, sx, sy, i, j);
    line("#bbc5d4", 2, sx, sy, i, j);
    oval(cyan, i, j, 4, 4);
  }
  if (k === 2 && t < 0.42) {
    line("#fff", 4, i - 12, j + 15, i + 14, j - 16);
    glow(cyan, i, j, 14);
  }
  if (k === 3) {
    for (let z = -1; z <= 1; z++) {
      const h = ey - 40 * t + z * z * 9;
      rect("#63ffb8", ex + z * 20 - 2, h, 5, 15);
      rect("#63ffb8", ex + z * 20 - 7, h + 5, 15, 5);
    }
  }
  if (k === 4) drawScout(m);
  if (k === 5) {
    c.translate(x, y - 48);
    c.scale(2, 2);
    drawExtra(5);
  }
  if (k === 6 && t < 0.58) {
    c.translate(...arcPoint(u, m.v, t / 0.58));
    c.rotate(t * 12);
    drawExtra(6);
  }
  if (k === 7 && t < 0.52)
    for (let z = 0; z < 12; z++)
      line(
        z % 2 ? cyan : "#ffffff",
        3,
        sx + ((ex - sx) * z) / 12,
        sy + ((ey - sy) * z) / 12 + 7 * sin(z * 17 + t * 70),
        sx + ((ex - sx) * (z + 1)) / 12,
        sy + ((ey - sy) * (z + 1)) / 12 + 7 * sin((z + 1) * 17 + t * 70),
      );
  c.restore();
}
function kitPreview(u, v) {
  const [label, range] = kitStats(u),
    description = extras[u.kit][3];
  for (const a of people)
    if (a.hp && exposed(a) && !kitPlan(u, a).error) tile("#41e7e766", ...pos(a), 0.88);
  if (!v) return label + " · " + description + " · " + range + " Felder";
  const q = kitPlan(u, v);
  if (q.error) return label + " · " + q.error;
  if(recon && u.kit===4)drawScan(v,u);
  if (q.area) blastPreview(v, "charge");
  if (q.to) tile("#ffcc4877", ...pos(q.to), 0.91);
  const [x, y] = pos(u),
    [a, b] = pos(v);
  c.setLineDash([6, 6]);
  const start =
    u.kit === 1 && aimTile && u.raise > 0.97
      ? pistolPose(u, { v, t: 0.23 }).tip
      : [x, y - 30];
  line(cyan, 2, ...start, a, b - 34 + (v.duck || 0) * 12);
  c.setLineDash([]);
  return q.summary + (aimTile ? " · Bestätigen" : " · Ziel wählen");
}

function drawScout({ u, v, t }) {
  const [x, y] = pos(u),
    [a, b] = pos(v);
  const f = clamp((t - 0.18) / (droneScan - 0.18), 0, 1),
    p = f * f * (3 - 2 * f);
  const lift = clamp(t / 0.32, 0, 1),
    rise = clamp((t - 1.82) / 0.2, 0, 1);
  const dx = x + u.dir * 23,
    dy = y - 42;
  const i = dx + (a - dx) * p,
    j =
      dy +
      (b - 112 - dy) * p -
      42 * lift * (1 - p) -
      28 * sin(p * PI) +
      2 * sin(t * 12) -
      30 * rise;
  c.globalAlpha = clamp(t * 10, 0, 1) * (1 - rise);
  if (t > droneScan - 0.12) {
    const q = clamp((t - droneScan + 0.12) / 0.53, 0, 1),
      scan = b - 68 + q * 65;
    poly("#4afde82c", i, j, a - 33, scan, a + 33, scan);
    line(cyan, 2, a - 26, scan, a + 26, scan);
    glow("#47fff366", a, scan, 35, 9);
    const reach=scanRadius(u)*q;
    c.save();
    c.globalAlpha*=1-q*.75;
    for(let n=0;n<3;n++){
      const radius=reach*(1-n*.18);
      c.beginPath();c.ellipse(a,b,radius*79,radius*34,0,0,2*PI);
      c.strokeStyle=["#8efffd","#5df8ff8a","#00faff55"][n];c.lineWidth=2;c.stroke();
    }
    c.restore();
  }
  c.translate(i, j);
  c.rotate(Math.sign(a - dx) * sin(f * 2 * PI) * 0.16);
  c.scale(1.1, 1.1);
  drawExtra(4);
  for (const side of [-1, 1]) {
    const h = side * 13,
      r = cos(t * 123);
    oval("#b2eaff52", h, -7, 11, 3);
    line(
      "#e6feff",
      1.6,
      h - 10 * r,
      -7 - 2 * sin(t * 123),
      h + 10 * r,
      -7 + 2 * sin(t * 123),
    );
    rect(ink, h - 2, -9, 4, 5);
    rect(side > 0 ? red : cyan, h - 1, -9, 2, 2);
  }
  glow("#54ffe5b8", 0, 4, 11);
}
