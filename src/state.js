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
function reset() {
  people = pier.units.map(([x, y], i) => ({
    x,
    y,
    i,
    w: [0, 1, 2, 3, 3, 1, 2, 3][i],
    dir: i < 4 ? 1 : -1,
    hurt: 0,
  }));
  selected = 0;
  motion = null;
  fx = [];
  shake = 0;
  home();
  cards();
}
