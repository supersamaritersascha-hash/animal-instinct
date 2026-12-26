"use strict";
const $ = (s) => document.getElementById(s),
  V = $("view"),
  ctx = V.getContext("2d"),
  dlg = $("modal"),
  sky = new Image(),
  sheet = new Image(),
  faces = [];
const icon = (d) => '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>',
  PI = Math.PI,
  { sin, cos, abs, min, max, round, hypot } = Math,
  clamp = (n, l, h) => max(l, min(n, h));
function canvas(w, h) {
  let a = document.createElement("canvas");
  a.width = w;
  a.height = h;
  return a;
}
let W,
  H,
  sc,
  mag = 1,
  panX = 0,
  panY = 0,
  ox,
  oy,
  time = 0,
  grid = false,
  groundView = false,
  noise = true,
  audio,
  shake = 0,
  selected = 0,
  people = [],
  props = [],
  motion = null,
  fx = [],
  mouse = null,
  drag = null,
  ground,
  hot = null,
  notice = "",
  until = 0;
let training = false,
  phase = "player",
  turn = 1,
  marked = null,
  delay = 0,
  activeAI = null,
  reach = [],
  historyLog = [];
let originalProps,
  mode = null,
  aimTile = null,
  stock,
  clouds,
  fires;
function reset(free = training) {
  originalProps ??= props.map((o) => ({ ...o }));
  props = originalProps.map((o) =>
    o.t === 3 || o.t === 4 ? { ...o, i: o.t + 5, hp: 1, duck: 0 } : { ...o },
  );
  stock = { frag: 1, smoke: 1 };
  clouds = [];
  fires = [];
  cancelAim();
  groundView = false;
  training = free;
  phase = "player";
  turn = 1;
  activeAI = null;
  delay = 0;
  marked = null;
  historyLog = [];
  until = 0;
  if (dlg.open) dlg.close();
  people = pier.units.map(([x, y], i) => ({
    x,
    y,
    i,
    w: [0, 1, 2, 3, 3, 1, 2, 3][i],
    dir: i < 4 ? 1 : -1,
    hurt: 0,
    duck: 0,
    lean: 0,
    raise: 0,
    foot: 0,
    down: 0,
    ap: i < 4 ? 2 : 0,
    hp: health[i],
    maxHp: health[i],
    ammo: capacity[[0, 1, 2, 3, 3, 1, 2, 3][i]],
  }));
  selected = 0;
  motion = null;
  for (const u of people) settle(u, 1);
  fx = [];
  shake = 0;
  home();
  cards();
}
