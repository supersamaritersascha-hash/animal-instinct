function floor(repaint = false) {
  const oldSeed = seed;
  if (repaint) seed = 59;
  ground = canvas(112 * size + 156, 48 * size + 224);
  c = ground.getContext("2d");
  c.translate(ground.width / 2, ground.height / 2 - 10);
  if(pier.area==="ship")drawShipGround();
  else{
  for (let i = 0; i < size; i++)
    for (let j = 0; j < size; j++) {
      let [x, y] = groundPos(worldCoords({ x: i, y: j }));
      for (let d of [1, -1])
        if ((d === 1 ? i : j) === size - 1) {
          c.save();
          c.translate(x, y);
          c.transform(d, -0.42857, 0, 1, 0, 24);
          rect("#0c1528", 0, 0, 57, 51);
          rect("#223046", 0, 1, 55, 12);
          rect("#19293d", 1, 14, 54, 30);
          rect("#3d5367", 0, 1, 55, 2);
          rect("#060f21", 2, 27, 52, 15);
          for (let a = 0; a < 5; a++) rect("#36465a", 3 + a * 10, 16, 6, 6);
          rect("#ffd374", 21, 9, 14, 3);
          c.restore();
        }
      tile("#15243a", x, y);
      tile(
        ["#374a60", "#3c5064", "#37495f", "#33465d", "#374c63"][
          (rand() * 5) | 0
        ],
        x,
        y,
        0.975,
      );
      line("#58708880", 1, x - 53, y, x, y - 23, x + 54, y);
      for (let k = 0; k < 110; k++) {
        let a = rand() - 0.5,
          b = rand() - 0.5;
        rect(
          rand() < 0.5 ? "#07162f35" : "#c5deff20",
          x + (a - b) * 51,
          y + (a + b) * 22,
          rand() * 4 + 1,
          rand() * 2,
        );
      }
      if (rand() < 0.29)
        for (let k = 0; k < 12; k++)
          rect(
            "#152b45a0",
            x + rand() * 25 - 20,
            y + rand() * 11 - 6,
            rand() * 17 + 6,
            3,
          );
      if ((i + j) % 3 === 1) {
        rect("#1a2e47", x - 24, y - 1, 4, 2);
        rect("#6f8ba6", x - 23, y, 2, 1);
      }
      if (i === size - 1 || j === size - 1 || !i || !j) {
        for (let d of [1, -1])
          for (let t of [1, -1])
            if ((d === t ? i : j) === (t === 1 ? size - 1 : 0)) {
              c.save();
              c.translate(x, y);
              c.transform(d, (-t * 3) / 7, 0, t, 0, t * 24);
              rect("#111f31", 0, -8, 56, 8);
              for (let k = 0; k < 4; k++)
                poly(
                  "#d99935",
                  14 * k,
                  -7,
                  14 * k + 8,
                  -7,
                  14 * k + 4,
                  -1,
                  14 * k - 4,
                  -1,
                );
              rect("#9babb0", 0, -1, 56, 1);
              c.restore();
            }
      }
    }
  if (!run?.stage && !pier.area) {
    for (let d of [-1, 1]) {
      c.save();
      c.transform(d, 3 / 7, 0, 1, 0, -24 * size + 104);
      for (let n = 0; n < 56 * size - 212; n += 36) {
        rect("#f9c5738c", n, 0, 25, 3);
        rect("#f9c5737a", n, 122, 26, 3);
      }
      c.restore();
    }
    c.save();
    c.transform(1, 0.428, -1, 0.428, -29, 133);
    c.fillStyle = "#bad0d66b";
    c.font = "64px hud";
    c.fillText(run?.stage === 1 ? "86" : run?.stage === 2 ? "G3" : "09", 0, 0);
    rect("#bac9d369", 0, 4, 59, 3);
    c.restore();
    if (size === 20) {
      for (const [a, b, label, color] of [
        [3, 6, "A  /  NORD", "#a2f6ef"],
        [9, 13, "B  /  QUAI", "#ffda80"],
        [12, 16, "C  /  SÜD", "#a2f6ef"],
      ]) {
        c.save();
        const [x, y] = groundPos({ x: a, y: b });
        c.transform(1, -3 / 7, 1, 3 / 7, x - 46, y + 18);
        c.globalAlpha = 0.52;
        c.font = "26px slash";
        c.fillStyle = color;
        c.fillText(label, 0, 0);
        for (let n = -5; n < 10; n++) rect(color, n * 36, 7, 23, 3);
        c.restore();
      }
    }
  }
  districtGround();
  if(pier.tiles){
    c.imageSmoothingEnabled=false;
    pier.tiles.forEach((name,k)=>blockSprite(name,...groundPos({x:Math.floor(k/size),y:k%size})));
    if(pier.area==="hall")for(let i=0;i<size;i++){
      blockSprite("wall",...groundPos(worldCoords({x:i,y:-0.5})),0);
      blockSprite("wall",...groundPos(worldCoords({x:-0.5,y:i})),3);
    }
  }
  }
  if (!repaint) {
    for (const [x, y, t, w = 1, d = 1, skin] of pier.cargo)
      props.push({ x, y, t, w, d, skin });
    for (const [x, y] of pier.lights) props.push({ x, y, w: 1, d: 1, t: 5 });
  }
  for (const o of props) {
    const { a, b, t } = projectProp(o);
    if (t <= 2 && o.skin!=="slidePlatform") {
      c.save();
      c.translate(a, b + 4);
      c.scale(propDepth(o) > 1 ? -1 : 1, 1);
      poly("#060e2088", -112, -22, 54, 49, 114, 23, -54, -49);
      c.restore();
    }
  }
  for (const { a, b, t } of props) {
    if (t !== 5) continue;
    glow("#ffb34495", a, b, 144, 61);
    for (let k = 0; k < 50; k++)
      rect(
        "#ffd27343",
        a + rand() * 50 - 28,
        b + rand() * 58 - 26,
        rand() * 19,
        1,
      );
  }
  glow("#4bf8ff42", -315, -49, 274, 150);
  glow("#ff444431", 300, 50, 294, 158);
  c = ctx;
  if (repaint) seed = oldSeed;
}
function prop(o) {
  if(o.skin&&!o.wreck)return blockSprite(o.skin,o.a,o.b,o.renderTurn??viewTurn);
  if (o.t >= 6 && o.t <= 10) return vehicle(o);
  if (o.t === 11) return furniture(o);
  if (o.t === 12 || o.t === 13) return gardenBed(o);
  if (o.t === 14) return harborCrane(o);
  const { a, b, t } = o,
    d = propDepth(o);
  c.save();
  c.translate(a, b);
  if (t === 5 && pier.theme === "city") {
    line(ink, 8, 0, 0, 0, -119);
    line("#6883a0", 3, -2, 0, -2, -118);
    const hue = o.x < 11 ? "#ff56cd" : "#50edff";
    rect(ink, -23, -116, 46, 16);
    rect(hue, -20, -114, 40, 9);
    glow(hue + "89", 0, -111, 48);
    if (o.y === 9 || o.y === 14) {
      rect(ink, -10, -92, 20, 48);
      for (let n = 0; n < 3; n++)
        oval(["#ff5362", "#ffcd43", "#4ae395"][n], 0, -83 + 14 * n, 5, 5);
    }
    c.restore();
    return;
  }
  if (t === 5) {
    rect(ink, -6, -12, 12, 16);
    rect("#485064", -4, -14, 8, 12);
    rect(ink, -3, -97, 6, 94);
    rect("#718399", -2, -92, 2, 84);
    rect("#0a1222", -19, -102, 38, 14);
    rect("#ad5835", -17, -100, 34, 10);
    rect("#fff4ab", -15, -99, 30, 7);
    rect("#a27142", -1, -99, 2, 8);
    glow("#ff882eb5", 0, -96, 65);
    glow("#ffd96998", 0, -95, 30);
    poly("#ffde7820", -14, -90, 14, -90, 67, 0, -67, 0);
    c.restore();
    return;
  }
  if (t === 4) {
    oval(ink, 0, 0, 16, 7);
    rect("#6f1e32", -15, -30, 30, 30);
    rect("#ca3438", -12, -30, 16, 30);
    rect("#fb6545", -9, -30, 4, 30);
    for (let y of [-27, -15, -3]) {
      oval("#171628", 0, y, 16, 6);
      oval("#ad4340", 0, y - 2, 16, 6);
      if (y === -27) {
        oval("#ff835d", 0, y - 3, 15, 5);
        oval("#621a28", 4, y - 4, 4, 2);
      }
    }
    poly(yellow, -3, -20, 3, -14, -3, -8, -9, -14);
    rect(ink, -4, -17, 2, 4);
    c.restore();
    return;
  }
  let crate = t === 3,
    L = crate ? 24 : 161,
    D = crate ? 24 : 49,
    h = crate ? 27 : 54;
  let pal = [
    ["#b68758", "#6d463b", "#453042", "#ebbc7b"],
    ["#b95142", "#8d3434", "#532238", "#eb7954"],
    ["#398c9f", "#226077", "#163c57", "#78c1c6"],
  ][crate ? 0 : t];
  if (d > 1) c.scale(-1, 1);
  c.translate((D - L) / 2, (-(D + L) * 3) / 14);
  c.save();
  c.transform(1, 3 / 7, -1, 3 / 7, 0, -h);
  rect(pal[0], 0, 0, L, D);
  for (let i = 4; i < L - 3; i += 8) {
    rect(pal[1], i, 2, 3, D - 4);
    rect(pal[3], i + 3, 2, 1, D - 4);
  }
  rect(pal[3], 0, 0, L, 2);
  c.restore();
  for (let j = 0; j < 2; j++) {
    let w = j ? D : L;
    c.save();
    c.translate(j ? L : -D, ((j ? L : D) * 3) / 7 - h);
    c.transform(j ? -1 : 1, 3 / 7, 0, 1, 0, 0);
    rect(pal[2], 0, 0, w, h);
    rect(pal[1], 2, 2, w - 4, h - 6);
    for (let i = 4; i < w - 3; i += 8) {
      rect(pal[2], i, 3, 4, h - 8);
      rect(pal[0], i + 4, 3, 1, h - 8);
    }
    if (crate) {
      line(pal[0], 4, 2, 3, w - 3, h - 4);
      line(pal[0], 4, 2, h - 4, w - 3, 3);
      rect("#f5d399", 4, 6, 7, 5);
    } else if (j) {
      for (let k of [6, 17, 31, 42]) {
        rect("#0a192d", k, 2, 4, h - 6);
        rect("#91a4ac", k, 4, 2, h - 10);
      }
      rect(yellow, 24, 16, 11, 6);
    } else {
      c.fillStyle = "#efeee19e";
      c.font = "bold 19px monospace";
      c.save();
      if (d > 1) {
        c.translate(103, 0);
        c.scale(-1, 1);
      }
      c.fillText(t === 1 ? "K-09" : "NORTH", 15, 30);
      c.restore();
      rect("#e3d8b8", 124, 8, 23, 11);
      for (let m = 0; m < 3; m++)
        rect("#292532", 127, 10 + m * 3, 10 + m * 3, 1);
    }
    rect(pal[3], 0, 0, w, 2);
    rect(ink, 0, h - 4, w, 4);
    if (j) rect("#09132942", 0, 0, w, h);
    c.restore();
  }
  c.restore();
}
