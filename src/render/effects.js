function effects() {
  if (motion && !motion.power) equipmentEffects(motion);
  if (motion?.grenade && motion.t < 0.74) {
    const [x, y] = arcPoint(
      motion.u,
      motion.to,
      clamp((motion.t - 0.18) / 0.56, 0, 1),
    );
    glow("#ffda6299", x, y, 17);
    oval(ink, x, y, 6, 6);
    rect(motion.grenade === "frag" ? yellow : cyan, x - 3, y - 3, 6, 6);
  }
  for (let f of fx) {
    let { type, x, y, t, col } = f,
      r = t / f.life;
    c.save();
    c.globalAlpha = 1 - r;
    if (type === 5) {
      const n = 1 - (1 - r) ** 4;
      glow("#ff671a", x, y - 20, n * 157);
      c.beginPath();
      c.ellipse(x, y, 105 * n, 49 * n, 0, 0, PI * 2);
      c.strokeStyle = "#ffe19c";
      c.lineWidth = 6 * (1 - r);
      c.stroke();
      for (let j = 0; j < 13; j++) {
        const a = x + cos(2.4 * j) * n * 52,
          b = y - 8 - 57 * r + sin(2.4 * j) * n * 24;
        const s = 6 + 14 * n + 4 * cos(j);
        oval(r > 0.53 ? "#393444" : "#fc5123", a, b, s, s);
        if (r < 0.53) oval(j % 2 ? yellow : "#fff7d9", a, b, s * 0.7, s * 0.7);
      }
    }
    if (type === 4) {
      c.globalAlpha = min(1, 2 * (1 - r));
      c.font = "bold 19px hud";
      c.textAlign = "center";
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.fillStyle = col;
      c.strokeText(f.text, x, y - 37 * r);
      c.fillText(f.text, x, y - 37 * r);
    }
    if (type === 6) {
      const a = x + (f.a - x) * r,
        b = y + (f.b - y) * r;
      c.globalAlpha = 1;
      const ang = Math.atan2(f.b - y, f.a - x);
      line(ink, 5, a, b, a - 22 * cos(ang), b - 22 * sin(ang));
      line(cyan, 2, a, b, a - 22 * cos(ang), b - 22 * sin(ang));
    }
    if (type === 1) {
      glow("#ffb224", x, y, 47);
      line("#ffe490", 2, x, y, f.a, f.b);
      line("#fff", 1, x, y, f.a, f.b);
    }
    if (type === 2) {
      c.translate(x, y);
      c.rotate(f.theta);
      if (f.reverse) c.scale(1, -1);
      for (let i = 0; i < 18; i++) {
        c.beginPath();
        c.arc(0, 0, 52 + i * 0.62, -1.47 + r, 1.05 + r * 0.42);
        c.strokeStyle = i > 13 ? "#fff" : col;
        c.globalAlpha = ((1 - r) * i) / 18;
        c.lineWidth = 2;
        c.stroke();
      }
    }
    if (type === 3) rect(col, x + t * f.vx, y + t * f.vy + t * t * 260, 4, 3);
    c.restore();
  }
}
