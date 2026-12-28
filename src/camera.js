function resize() {
  W = innerWidth;
  H = innerHeight;
  // Keep hit-testing in CSS pixels. Limit supersampling on very large displays.
  const scale = clamp(
    max(1.5, window.devicePixelRatio || 1),
    1,
    max(1, min(3, Math.sqrt(6500000 / (W * H)))),
  );
  V.width = round(W * scale);
  V.height = round(H * scale);
  ctx.setTransform(V.width / W, 0, 0, V.height / H, 0, 0);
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
function rotateView(step) {
  if (busy() || drag) return tip("Kamera · Drehung nach der Aktion möglich");
  const anchor = groundWorld(-panX / (mag * sc), -panY / (mag * sc));
  viewTurn = (viewTurn + step + 4) % 4;
  for (const o of originalProps || []) projectProp(o);
  floor(true);
  for (const u of people) {
    faceView(u);
    settle(u, 1);
  }
  // Existing transients have screen-space coordinates, not world coordinates.
  fx = [];
  shake = 0;
  const [a, b] = groundPos(anchor);
  panX = -a * mag * sc;
  panY = -b * mag * sc;
  camera();
  $("angle").textContent = viewTurn * 90 + "°";
  tip("Kamera · " + viewTurn * 90 + "°");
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
  if(!exposed(u))return;
  mag = max(mag, min(1.8, max(1.12, H / W)));
  const [x, y] = pos(u);
  panX = -x * mag * sc;
  panY = -y * mag * sc;
  camera();
}
function tip(s, d = 1600) {
  notice = s;
  until = performance.now() + d;
}
