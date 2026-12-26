function effects() {
  for (let f of fx) {
    let { type, x, y, t, col } = f,
      r = t / f.life;
    c.save();
    c.globalAlpha = 1 - r;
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
