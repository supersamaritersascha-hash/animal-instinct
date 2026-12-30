function drawTerrain() {
  for (const o of props) if (o.t === 13) gardenBed(o);
  drawStructures();
  for (const o of props) {
    if (!onDisplay(o)) continue;
    if (destructible(o)&&exposed(o))
      oval("#060e2088", o.a, o.b + 4, o.t === 3 ? 32 : 21, o.t === 3 ? 13 : 10);
  }
  if (!groundView)
    for (const f of roofs.values()) {
      if (!onDisplay(f)) continue;
      const [x, y] = pos(f);
      line(
        "#fff1ac7a",
        1.5,
        x - 51,
        y,
        x,
        y - 21,
        x + 51,
        y,
        x,
        y + 21,
        x - 51,
        y,
      );
    }
  for (const f of fires) {
    if (!onDisplay(f)) continue;
    const [x, y] = pos(f);
    tile("#ff562940", x, y, 0.93);
    oval("#281622c0", x, y, 25, 11);
    glow("#ff692aa0", x, y - 12, 44);
    for (let i = -3; i <= 3; i++) {
      const h = 14 + sin(time * 10 + i * 13) * 6 + cos(time * 6 + i) * 5;
      poly(
        "#ec4916",
        x + i * 4 - 5,
        y,
        x + i * 4 + 3,
        y - h - 5,
        x + i * 4 + 6,
        y,
      );
      poly(yellow, x + i * 4 - 3, y, x + i * 4, y - h * 0.7, x + i * 4 + 3, y);
    }
  }
  for (const f of clouds) {
    if (!onDisplay(f)) continue;
    const [x, y] = pos(f);
    tile("#8bafcf55", x, y, 0.94);
    for (let i = 0; i < 6; i++) {
      const t = (time * 0.48 + i / 6) % 1;
      oval(
        "#accde94f",
        x + sin(i * 7 + time) * 22,
        y - 8 - 52 * t,
        19 + t * 11,
        14 + 9 * t,
      );
    }
  }
}
function arcPoint(u, f, t) {
  const [x, y] = pos(u),
    [a, b] = pos(f);
  return [x + (a - x) * t, y + (b - y) * t - 43 * (1 - t) - 300 * t * (1 - t)];
}
function blastPreview(f, kind) {
  const area = blast(f, kind),
    smoke = kind === "smoke";
  drawSurfaceBatch(area.tiles,p=>{
    const [x, y] = pos(p);
    tile(smoke ? "#8aeaff66" : "#ff381969", x, y, 0.94);
    line(
      smoke ? "#94eaff" : "#ff9165",
      1.5,
      x - 52,
      y,
      x,
      y - 22,
      x + 52,
      y,
      x,
      y + 22,
      x - 52,
      y,
    );
  });
  return warning(area);
}
function grenadePreview(u, f) {
  const prompt = gear[mode] + " · 1 AP · ";
  if (!f) return prompt + "Ziel wählen · 6 Felder · Esc zum Abbrechen";
  const error = throwError(u, f);
  if (error) return error;
  const warn = blastPreview(f, mode);
  for (let j = 1; j <= 24; j++)
    oval(yellow, ...arcPoint(u, f, j / 24), 2.3, 2.3);
  return (
    prompt +
    (mode === "frag"
      ? "4 Schaden" + warn
      : "Blockiert Schüsse bis zur nächsten Runde") +
    " · Klick zum Werfen"
  );
}
function statusIcon(v, x, y) {
  if (v.watch) {
    poly(ink, x - 13, y, x, y - 9, x + 13, y, x, y + 9);
    line(cyan, 2, x - 10, y, x, y - 6, x + 10, y, x, y + 6, x - 10, y);
    oval(cyan, x, y, 3, 3);
  } else if (high(v)) {
    poly(
      ink,
      x - 9,
      y + 8,
      x - 9,
      y - 2,
      x,
      y - 9,
      x + 9,
      y - 2,
      x + 9,
      y + 8,
      x,
      y + 2,
    );
    for (let j of [-4, 1])
      line(yellow, 2, x - 6, y + j + 4, x, y + j, x + 6, y + j + 4);
  }
}

function drawLadders(o) {
  if (!groundView)
    for (const [x, y, i, j] of pier.ladders) {
      if (x < o.x || x >= o.x + o.w || y < o.y || y >= o.y + o.d) continue;
      const { a, b, lx, ly, slope, visible } = ladderScreen(x, y, i, j);
      if (!visible) continue;
      const height = o.kind ? 92 : 54;
      c.save();
      c.translate(lx, ly);
      c.transform(1, slope, 0, 1, 0, 0);
      for (const t of [-11, 11]) {
        line(ink, 7, t, -8, t, height);
        line("#ffb22e", 4, t, -8, t, height);
        line("#ffed9e", 1, t - 1, -8, t - 1, height - 2);
      }
      for (let n = 0; n * 9 < height - 2; n++) {
        line(ink, 6, -10, n * 9, 10, n * 9);
        line(yellow, 3, -10, n * 9, 10, n * 9);
      }
      c.restore();
      poly(
        ink,
        a - 10,
        b,
        a,
        b - 7,
        a + 10,
        b,
        a + 10,
        b + 6,
        a,
        b,
        a - 10,
        b + 6,
      );
      line(yellow, 3, a - 8, b + 2, a, b - 4, a + 8, b + 2);
    }
}

// Project the edge midpoint onto the ground for depth. Elevation changes
// screen position only, never which side of a railing a unit stands on.
function depthRails(){
  if(groundView)return [];
  const result=[];
  for(const rail of pier.rails||[]){
    const [x,y,dx,dy]=rail,[a,b]=viewDelta(dx,dy);
    const f=roofs.get(x*size+y);
    if(f&&onDisplay(f))result.push({rail,z:groundPos(f)[1]+(a+b)*12})
  }
  return result
}
function drawRail(x,y,dx,dy){
      if (!onDisplay(roofs.get(x * size + y))) return;
      const [a, b] = pos(roofs.get(x * size + y)),
        [u, v] = viewDelta(dx, dy);
      const h = u - v,
        k = u + v;
      c.save();
      clipSolids(masksFor(roofs.get(x * size + y)));
      if(k>0 && people.slice(0,4).some(v=>!v.hp && v.x===x && v.y===y && high(v)))c.globalAlpha*=.35;
      c.translate(a + h * 28, b + k * 12);
      c.transform(h, (-k * 3) / 7, 0, 1, 0, 0);
      if(propAt(x,y)?.skin==="slidePlatform"){
        // Open protective bars, matching the game's normal 22 px half-cover edge.
        // On the chute-facing edge the narrow horizontal bar leaves entry below visible.
        for(const X of [-24,24]){
          line(ink,7,X,0,X,-23);line("#367c82",4,X,0,X,-23);
          line("#9fece1",1,X-1,-1,X-1,-23);
        }
        line(ink,7,-24,-23,24,-23);line("#ef795b",4,-24,-23,24,-23);
        line("#ffd1a0",1,-23,-25,23,-25);
        if(dx!==1){
          line(ink,5,-23,-11,23,-11);line("#df9a51",3,-23,-11,23,-11);
          for(const X of [-12,0,12]){
            line(ink,4,X,-2,X,-22);line("#b76847",2,X,-2,X,-22);
          }
        }
        c.restore();return;
      }
      // Two visible faces and a narrow top lip parallel to the roof edge.
      const offset=4*h;
      poly("#071325",-24,-21,24,-21,24+offset,-25,-24+offset,-25);
      poly("#809db3",-23,-21,23,-21,23+offset,-24,-23+offset,-24);
      const end=24*h;
      poly("#1b3045",end,-21,end+offset,-25,end+offset,-3,end,1);
      rect(ink, -24, -21, 48, 22);
      rect("#45617a", -22, -19, 44, 17);
      rect("#182e45", -19, -15, 38, 10);
      for (let i = -16; i <= 16; i += 8) rect("#364d63", i, -14, 3, 8);
      rect("#91acba", -23, -20, 46, 3);
      for (let i = -20; i < 20; i += 12) rect(yellow, i, -20, 6, 3);
      c.restore();
    }

function smokePlume(f){
  const [x,y]=pos(f);
  c.save();
  clipSolids(masksFor(f));
  for(let i=0;i<13;i++){
    const phase=i*2.39+f.x*1.1+f.y*4.3;
    const t=(time*.36+i/13+f.x*.14+f.y*.23)%1;
    const dx=sin(phase+time*.75)*(23+t*13)+12*t;
    const r=15+16*t+5*cos(phase);
    c.globalAlpha=.48*Math.sin(t*PI)**.6;
    oval(["#8393b2","#596d8d","#adbed5","#6a7d97"][i%4],x+dx,y-7-78*t,r,r*.75);
    oval("#d4e5f65e",x+dx-3,y-10-78*t-r*.25,r*.78,r*.48)
  }
  c.restore();
}
