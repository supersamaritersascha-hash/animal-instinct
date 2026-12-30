// Cache the shade at quarter resolution. Gameplay always uses exact grid cells.
function fogLayer() {
  if (!recon) return;
  const key = [
    recon.revision,
    viewTurn,
    groundView,
    ...pier.buildings.map(openRoom),
  ].join("/");
  const w = 112 * size + 224,
    h = 48 * size + 320;
  if (recon.overlayKey !== key) {
    const mask = canvas(w / 4, h / 4),
      g = mask.getContext("2d");
    g.setTransform(0.25, 0, 0, 0.25, w / 8, h / 8);
    const diamond = (x, y, a, b) => {
      g.moveTo(x - a, y);
      g.lineTo(x, y - b);
      g.lineTo(x + a, y);
      g.lineTo(x, y + b);
      g.closePath();
    };
    g.beginPath();
    if(pier.area==="ship"){
      shipOutline.forEach((p,i)=>{const a=iso(...p);if(i)g.lineTo(...a);else g.moveTo(...a)});g.closePath();
    }else diamond(0, 0, size * 56 + 18, size * 24 + 12);
    for (const f of roofs.values())
      if (onDisplay(f)) diamond(...pos(f), 59, 27);
    g.fillStyle = "#040c20df";
    g.fill();
    g.globalCompositeOperation = "destination-out";
    for (const [ids, opacity] of [
      [recon.seen, 0.58],
      [recon.visible, 1],
    ]) {
      g.beginPath();
      for (const id of ids) {
        const f = decodeCell(id);
        if (!onDisplay(f)) continue;
        diamond(...pos(f), 59, 26);
      }
      g.fillStyle = "black";
      g.globalAlpha = opacity;
      g.fill();
    }
    const shade = canvas(mask.width, mask.height),
      dst = shade.getContext("2d");
    dst.filter = "blur(2px)";
    dst.drawImage(mask, 0, 0);
    recon.overlay = shade;
    recon.overlayKey = key;
  }
  c.save();
  c.imageSmoothingEnabled = true;
  c.drawImage(recon.overlay, -w / 2, -h / 2, w, h);
  c.restore();
}
function decodeCell(id) {
  return {
    x: Math.floor(id / size) % size,
    y: id % size,
    deck: id >= size * size,
  };
}
// Shade a multi-tile vehicle as a whole even if just its near end is in view.
function sceneryVisibility(o) {
  let known = false;
  for (let x = o.x; x < o.x + o.w; x++)
    for (let y = o.y; y < o.y + o.d; y++) {
      if (inSight({ x, y })) return 1;
      if (discovered({ x, y })) known = true;
    }
  return known ? 0.68 : 0.28;
}
function drawIntel() {
  if (!recon) return;
  c.save();
  for (const [i, p] of recon.memory) {
    const enemy = people.find((e) => e.i === i);
    if (!enemy || exposed(enemy) || !onDisplay(p)) continue;
    const [x, y] = pos(p);
    c.save();
    c.translate(x, y);
    c.globalAlpha = 0.66;
    tile("#f6ac3344", 0, 0, 0.7);
    const art = p.boss ? mantisFront : insectFaces[p.kind - 4];
    c.filter = "grayscale(100%) sepia(80%)";
    c.drawImage(art, -26, -68, 52, 54);
    c.filter = "none";
    c.globalAlpha = 0.94;
    c.font = "16px hud";
    c.textAlign = "center";
    rect(ink, -31, -14, 62, 18);
    c.fillStyle = yellow;
    c.fillText("?  R " + p.turn, 0, 0);
    c.restore();
  }
  for (const [id,p] of recon.sounds) {
    // At animation time a patrol may enter view before the next recon refresh.
    // Re-check the actual source and dismiss its hint immediately.
    const enemy=people.find(v=>v.i===id);
    if(!enemy||!enemy.hp||exposed(enemy)){
      recon.sounds.delete(id);
      continue;
    }
    const [x, y] = groundPos(p),
      scale = 1 + 0.14 * sin(time * 4);
    c.save();
    c.translate(x, y);
    c.setLineDash([6, 6]);
    c.strokeStyle = "#ffb057c4";
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(0, 0, 86 * scale, 36 * scale, 0, 0, 2 * PI);
    c.stroke();
    c.setLineDash([]);
    // The ring remains a ground-level hint. Text belongs in the last HUD pass
    // so props and the rotated bridge cannot cover it.
    missionLabels.push({f:{x:p.x,y:p.y},title:p.loud?"SCHUSS":"SCHRITTE",color:"#ffbe74",noise:true,source:id});
    c.restore();
  }
  if (sightGuide && !busy()) {
    const u = people[selected];
    for (const id of recon.personal.get(u.i) || []) {
      const f = decodeCell(id);
      if (onDisplay(f)) oval("#83fff1bc", ...pos(f), 4, 2);
    }
    for (const v of contacts()) {
      if (!onDisplay(v)) continue;
      const peek = lineBlocked(u, v) ? cornerShot(u, v) : null;
      const [x, y] = pos(peek || u),
        [a, b] = pos(v);
      c.setLineDash([7, 5]);
      line(
        peek ? yellow : lineBlocked(u, v) ? red : cyan,
        2.4,
        x,
        y - 37,
        a,
        b - 37,
      );
    }
  }
  c.restore();
}
function drawScan(f, u) {
  const cells=[];
  sweep(f,scanRadius(u),a=>cells.push(a));
  drawSurfaceBatch(cells,a=>tile("#3cffe332",...pos(a),.92));
}
