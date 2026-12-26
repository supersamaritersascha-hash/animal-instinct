let c = ctx,
  seed = 59;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function rect(col, x, y, w, h) {
  c.fillStyle = col;
  c.fillRect(round(x), round(y), round(w), round(h));
}
function poly(col, ...p) {
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(round(p[i]), round(p[i + 1]));
  c.closePath();
  c.fill();
}
function line(col, w, ...p) {
  c.strokeStyle = col;
  c.lineWidth = w;
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(round(p[i]), round(p[i + 1]));
  c.stroke();
}
function oval(col, x, y, w, h) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, 7);
  c.fillStyle = col;
  c.fill();
}
function tile(col, x, y, s = 1) {
  poly(col, x - 56 * s, y, x, y - 24 * s, x + 56 * s, y, x, y + 24 * s);
}
function glow(col, x, y, w, h = w) {
  c.save();
  c.translate(x, y);
  c.scale(1, h / w);
  let g = c.createRadialGradient(0, 0, 0, 0, 0, w);
  g.addColorStop(0, col);
  g.addColorStop(1, "transparent");
  rect(g, -w, -w, w * 2, w * 2);
  c.restore();
}
const ink = "#070e20",
  yellow = "#ffce45",
  cyan = "#51ffeb",
  red = "#ff5164";
