function resize() {
  W = V.width = innerWidth;
  H = V.height = innerHeight;
  sc = min(W / 1250, H / 755);
  camera();
}
function camera() {
  let k = mag * sc;
  panX = clamp(panX, -645 * k, 645 * k);
  panY = clamp(panY, -295 * k, 295 * k);
  ox = W / 2 + panX;
  oy = H * 0.515 + panY;
}
function home() {
  mag = 1;
  panX = panY = 0;
  camera();
}
function zoom(f, x = W / 2, y = H * 0.515) {
  let n = clamp(mag * f, 0.68, 3.8);
  panX += (x - ox) * (1 - n / mag);
  panY += (y - oy) * (1 - n / mag);
  mag = n;
  camera();
}
function tip(s, d = 1600) {
  notice = s;
  until = performance.now() + d;
}
