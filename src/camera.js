function resize() {
  W = V.width = innerWidth;
  H = V.height = innerHeight;
  sc = min(W / 1250, H / 755);
  camera();
}
function camera() {
  let k = mag * sc;
  panX = clamp(panX, -size * 56 * k, size * 56 * k);
  panY = clamp(panY, -size * 24 * k, size * 24 * k);
  ox = W / 2 + panX;
  oy = H * 0.515 + panY;
}
function home() {
  mag =
    size === 12
      ? 1
      : min(
          (W - 40) / (size * 112 * sc),
          max(0.32, (H - 208) / ((size * 48 + 65) * sc)),
        );
  panX = panY = 0;
  camera();
}
function zoom(f, x = W / 2, y = H * 0.515) {
  let n = clamp(mag * f, size === 12 ? 0.68 : 0.32, 3.8);
  panX += (x - ox) * (1 - n / mag);
  panY += (y - oy) * (1 - n / mag);
  mag = n;
  camera();
}
function focusAgent(u) {
  mag = max(mag, min(1.45, max(1, H / W)));
  const [x, y] = pos(u);
  panX = -x * mag * sc;
  panY = -y * mag * sc;
  camera();
}
function tip(s, d = 1600) {
  notice = s;
  until = performance.now() + d;
}
