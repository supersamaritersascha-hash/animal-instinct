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
// Slots 0–3 always belong to the player. Species select art independently.
let team = null;
let originalProps,
  mode = null,
  aimTile = null,
  aimView = false,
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
  fires = [];webs=[];
  cancelAim();
  forceRoof = false;
  groundView = false;
  $("level").classList?.remove("on");
  for (const r of pier.buildings || [])
    for (const w of r.walls) {
      w.open = false;
      w.broken = false;
    }
  training = free;
  phase = "player";
  turn = 1;
  activeAI = null;
  delay = 0;
  marked = null;
  historyLog = [];
  until = 0;
  if (dlg.open) dlg.close();
  people = pier.units.map(([x, y], slot) => {
    // IDs 8 and 9 are reserved for breakable scenery in the combat log.
    const i = slot < 8 ? slot : slot + 2;
    const foeSpec = pier.foes?.[slot - 4];
    const kind =
      team?.[slot]?.kind ?? foeSpec?.kind ?? (slot < 8 ? slot : slot - 4);
    if (slot >= 4)
      names[i] =
        enemyLabels[kind - 4] +
        (foeSpec ? " " + (slot - 3) : slot >= 8 ? " II" : "");
    const hp = team?.[slot]?.hp ?? health[kind];
    const alarm = size > 12 && i >= 4 ? (slot < 6 ? 1 : slot < 8 ? 3 : 5) : 1;
    return {
      kind,
      alarm,
      waiting: alarm > 1,
      pace: team?.[slot]?.pace ?? stride[kind],
      x,
      y,
      i,
      ...equipment(slot >= 4 ? kind : i, foeSpec?.w),
      dir: i < 4 ? 1 : -1,
      hurt: 0,
      duck: 0,
      lean: 0,
      raise: 0,
      foot: 0,
      down: 0,
      ap: i < 4 ? 2 : 0,
      hp,
      maxHp: hp,
    };
  });
  if (run) initMission();
  selected = 0;
  motion = null;
  for (const u of people) {
    faceView(u);
    settle(u, 1);
  }
  resetRecon();
  fx = [];
  shake = 0;
  home();
  if (team) focusAgent(people[0]);
  cards();
}
