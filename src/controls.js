function point(x, y) {
  let a = (x - ox) / (sc * mag),
    b = (y - oy) / (sc * mag),
    u = people
      .filter((v) => v.hp > 0)
      .sort((a, b) => pos(b)[1] - pos(a)[1])
      .find((v) => {
        let [i, j] = pos(v);
        return (
          abs(a - i - (j - b > 25 ? v.lean * 12 : 0)) < 26 &&
          b > j - (v.i < 4 ? 82 : 73) + v.duck * 13 &&
          b < j + 6
        );
      });
  if (u) return u;
  let f = {
    x: round((b / 24 + 11 + a / 56) / 2),
    y: round((b / 24 + 11 - a / 56) / 2),
  };
  return f.x >= 0 && f.x < 12 && f.y >= 0 && f.y < 12 ? f : null;
}
V.onpointerdown = (e) => {
  drag = { x: e.clientX, y: e.clientY, a: panX, b: panY };
  V.setPointerCapture(e.pointerId);
};
V.onpointermove = (e) => {
  mouse = [e.clientX, e.clientY];
  if (!drag) return;
  let x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  if (hypot(x, y) > 5 || drag.done) {
    drag.done = true;
    panX = drag.a + x;
    panY = drag.b + y;
    camera();
  }
};
V.onpointerup = (e) => {
  if (drag && !drag.done) command(point(e.clientX, e.clientY));
  drag = null;
  if (e.pointerType === "touch") mouse = null;
};
V.onpointercancel = () => (drag = null);
V.onpointerleave = () => (mouse = null);
V.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * 0.0012), e.clientX, e.clientY);
};
onkeydown = (e) => {
  if (dlg.open || e.altKey || e.ctrlKey || e.metaKey) return;
  let k = e.key.toLowerCase(),
    id = {
      g: "grid",
      w: "weapon",
      n: "weapon",
      e: "end",
      r: "reset",
      c: "center",
      " ": "hit",
      "+": "plus",
      "-": "minus",
      "?": "help",
    }[k];
  if (k === "escape") {
    marked = null;
    cards();
    return;
  }
  if (id) {
    e.preventDefault();
    if (!e.repeat) $(id).click();
  } else if ("1234".includes(k)) choose(+k - 1);
};
onresize = resize;
