function moving(v) {
  return (
    motion &&
    ((motion.u === v && (motion.p.length||motion.power&&motion.landing)) ||
      (motion.target === v && motion.push && motion.push.t < 0.2))
  );
}
function shield(x, y, level) {
  c.save();
  c.translate(round(x), round(y));
  const fill = level === 40 ? "#70e1ff" : "#e7f2fe";
  poly(ink, -10, -8, 0, -11, 10, -8, 9, 4, 0, 12, -9, 4);
  poly(fill, -8, -6, 0, -9, 8, -6, 7, 3, 0, 9, -7, 3);
  if (level < 40) poly("#10273e", -6, -5, 0, -7, 6, -5, 6, 0, -6, 0);
  if (!level) {
    poly("#10273e", -6, -1, 6, -1, 5, 2, 0, 6, -5, 2);
    line(ink, 5, -8, 8, 8, -8);
    line("#ff8050", 3, -8, 8, 8, -8);
  }
  c.restore();
}
function drawEdges(v, col) {
  const [x, y] = pos(v);
  for (const { dx, dy, value } of edges(v)) {
    const [vx, vy] = viewDelta(dx, dy),
      h = vx - vy,
      k = vx + vy;
    for (let n of value === 40 ? [1, 0.8] : [1]) {
      let ax = x + h * 28 * n,
        ay = y + k * 12 * n;
      line(ink, 4, ax - h * 18, ay + k * 8, ax + h * 18, ay - k * 8);
      line(col, 2, ax - h * 18, ay + k * 8, ax + h * 18, ay - k * 8);
    }
  }
}

let lastTargetHUD = "";
function showTargetHUD(u, v, q, kind = null, detail = "") {
  const box = $("targetHUD");
  if (!v || !q || dlg.open || busy()) {
    if (!box.hidden) box.hidden = true;
    lastTargetHUD = "";
    return false;
  }
  const isMarked = !!(marked || aimTile);
  const title =
    v.i != null
      ? (v.car
          ? v.car.damage
            ? "Tank beschädigt"
            : "Fahrzeug"
          : names[v.i] || "Ziel") +
        (v.hp != null && !destructible(v) ? " · " + v.hp + " LP" : "")
      : "Zielfeld";
  const weapon =
    kind === "kit" ? kitStats(u)[0] : kind ? gear[kind] : weapons[u.w];
  const chance = q.error
    ? null
    : kind === "kit"
      ? u.kit === 1
        ? q.chance
        : 100
      : kind
        ? 100
        : q.chance;
  const cost = q.error
    ? null
    : training
      ? 0
      : kind
        ? 1
        : ends(u.w)
          ? u.ap
          : q.cost;
  const turnEnd = !kind && !training && !q.error && ends(u.w);
  const chanceLabel =
    kind && (kind !== "kit" || u.kit !== 1)
      ? "WIRKUNG"
      : q.hits > 1
        ? "TREFFER / SCHUSS"
        : "TREFFERCHANCE";
  const chanceText = chance == null ? "—" : chance + "%";
  const apNote = q.error
    ? "Aktion nicht möglich"
    : training
      ? "Freies Training"
      : turnEnd
        ? "Alle übrigen AP · Zug endet"
        : u.ap - cost + " AP danach";
  let details = q.error ? q.error : detail || describe(q);
  if (!q.error && !kind && q.target && !q.area && !q.object) {
    details = details
      .replace(names[v.i] + " · " + v.hp + " LP  |  ", "")
      .replace(" · " + chance + " %" + (q.hits > 1 ? " je Treffer" : ""), "")
      .replace(/  \|  \d+ AP(?: · Zug endet)?$/, "");
  }
  if (!q.error && kind) {
    details = details
      .replace(weapon + " · 1 AP · ", "")
      .replace(weapon + " · ", "")
      .replace(/ · (?:1 AP|Wurf bestätigen|Ziel wählen|Bestätigen)(?=$)/g, "");
  }
  if(!q.error && v.i>=4 && !destructible(v) && (!kind||kind==="kit")){
    const r=plating(v),pen=penetration(u,!kind);
    if(r || pen || v.barrier)details=[r?"Rüstung "+r:"",pen?"Durchdringung "+pen:"",v.barrier?"Schild "+v.barrier:"",details].filter(Boolean).join(" · ");
  }
  const instruction = q.error
    ? "Wähle ein anderes Ziel"
    : training && !kind
      ? "Klicken · Angriff"
      : isMarked
        ? "Leertaste / gelbe Aktion bestätigen"
        : "Klicken · Ziel auswählen";
  const status = q.peek
    ? "AUS DER DECKUNG"
    : q.error
      ? "ZIEL BLOCKIERT"
      : isMarked
        ? "ZIEL ERFASST"
        : "ZIELVORSCHAU";
  const signature = JSON.stringify([
    title,
    weapon,
    chance,
    chanceLabel,
    chanceText,
    cost,
    apNote,
    details,
    instruction,
    status,
  ]);
  if (signature !== lastTargetHUD || box.hidden) {
    lastTargetHUD = signature;
    box.hidden = false;
    box.classList.toggle("is-invalid", !!q.error);
    box.classList.toggle("is-marked", isMarked);
    $("thStatus").textContent = status;
    $("thTitle").textContent = title;
    $("thWeapon").textContent = weapon;
    $("thChanceLabel").textContent = chanceLabel;
    $("thChance").textContent = chanceText;
    $("thFill").style.width = (Number.isFinite(chance) ? chance : 0) + "%";
    $("thFill").style.background =
      chance == null
        ? "#476075"
        : chance >= 80
          ? "#55e7b5"
          : chance >= 50
            ? "#ffd047"
            : "#ff8b67";
    $("thChance").style.color =
      chance == null
        ? "#a3b1bf"
        : chance >= 80
          ? "#55e7b5"
          : chance >= 50
            ? "#ffd047"
            : "#ff8b67";
    $("thCost").textContent = cost == null ? "—" : cost + " AP";
    $("thAPNote").textContent = apNote;
    $("thDetail").textContent = details;
    $("thDetail").classList.toggle(
      "warning",
      details.includes("ACHTUNG") || details.includes("Feuer"),
    );
    $("thInstruction").textContent = instruction;
  }
  return true;
}

let last = 0;
function frame(now) {
  let dt = min(0.05, (now - last) / 1000);
  last = now;
  if(dlg.open&&$("hq")){requestAnimationFrame(frame);return}
  if (!dlg.open) update(dt);
  let k = sc * mag;
  c.imageSmoothingEnabled = false;
  let sw = max(W, H * 1.78) * 1.12;
  c.drawImage(
    sky,
    (W - sw) / 2 + panX * 0.05,
    -sw * 0.032 + panY * 0.034,
    sw,
    sw / 1.78,
  );
  rect(
    run?.stage === 1
      ? "#410d4b88"
      : run?.stage === 2
        ? "#001d19ed"
        : pier.area==="hall"?"#101725":pier.area==="park"?"#09252b":"#020d2250",
    0,
    0,
    W,
    H,
  );
  c.save();
  c.translate(
    round(ox + shake * (Math.random() - 0.5)),
    round(oy + shake * (Math.random() - 0.5)),
  );
  c.scale(k, k);
  c.imageSmoothingEnabled = k < 1;
  c.drawImage(ground, -ground.width / 2, 10 - ground.height / 2);
  c.imageSmoothingEnabled = false;
  drawTerrain();
  fogLayer();
  if (run) drawMission();
  hot = mouse && !drag && !busy() ? point(...mouse) : null;
  if (grid)
    for (let i = 0; i < size; i++)
      for (let j = 0; j < size; j++) {
        const f = roofs.get(i * size + j);
        let [x, y] = pos(f && onDisplay(f) ? f : { x: i, y: j });
        tile(
          discovered({ x: i, y: j }) && blocked(i, j, false, true)
            ? "#ee5e671e"
            : "#8af5ff2c",
          x,
          y,
          0.93,
        );
      }
  let note = "",
    u = people[selected];
  V.style.cursor = drag ? "grabbing" : hot?.i != null ? "pointer" : "crosshair";
  if (!busy() && !training && !mode)
    for (const f of reach) {
      if (!onDisplay(f)) continue;
      let [x, y] = pos(f);
      tile(f.cost === 1 ? "#1ae4d628" : "#ffc23718", x, y, 0.95);
      if (f.cost === 1) oval("#53e6dc93", x, y, 3, 1.5);
      else rect("#ffd45d90", x - 2, y - 1, 4, 2);
    }
  drawIntel();drawGuardSignals();
  const focus = aimTile || marked || hot;
  let targetHUDShown = false;
  if (mode === "suppress") {
    note = "Unterdrücken · Feind wählen · 1 AP · 1 Munition · Kein Schaden";
    for (const enemy of contacts())
      if (onDisplay(enemy) && !suppressionPlan(u, enemy).error)
        tile("#ffac4955", ...pos(enemy), 0.96);
    if (focus) {
      const q = suppressionPlan(u, focus);
      if (q.error) note = q.error;
      else {
        const [x, y] = pos(q.peek || u),
          [a, b] = pos(focus);
        line("#ffce4580", 2, x, y - 32, a, b - 32);
        note =
          names[focus.i] +
          " · −" +
          (1 + perk(u, "pin")) +
          " AP · −30 % Präzision · " +
          (aimTile ? "Bestätigen" : "Ziel wählen");
      }
    }
  } else if(mode==="power"){
    note=powerPreview(u,focus);
  } else if (mode === "kit") {
    note = kitPreview(u, focus);
    if (focus && !busy() && !(u.kit === 4 && recon))
      targetHUDShown = showTargetHUD(u, focus, kitPlan(u, focus), "kit", note);
  } else if (mode) {
    note = grenadePreview(u, focus);
  } else if (focus && !busy()) {
    let [x, y] = pos(focus);
    if (focus.i < 4)
      note = names[focus.i] + " · " + weapons[focus.w] + coverInfo(focus);
    else {
      const q = plan(u, focus),
        color = q.error ? red : q.target ? yellow : cyan;
      if (focus.i >= 4) targetHUDShown = showTargetHUD(u, focus, q);
      if (q.area) {
        if (u.w === 7) {
          blastPreview(focus, "launcher");
          for (let j = 1; j <= 24; j++)
            oval(yellow, ...arcPoint(u, focus, j / 24), 2, 2);
        } else for (const f of q.area.tiles) tile("#ff622c70", ...pos(f), 0.94);
      }
      if (q.object && focus.car?.damage) blastPreview(focus, "vehicle");
      if (q.object && focus.t === 4) blastPreview(focus, "barrel");
      tile(q.error ? "#fa455136" : "#ffdc753a", x, y, 0.97);
      line(color, 2, x - 54, y, x, y - 23, x + 54, y, x, y + 23, x - 54, y);
      for (const f of q.p || []) {
        const [a, b] = pos(f);
        oval(cyan, a, b, 4, 2);
      }
      if (q.push) {
        let [a, b] = pos(q.push);
        tile("#ff67466e", a, b, 0.9);
        line(red, 3, x, y, a, b);
      }
      if (!q.error && !q.target) drawEdges(focus, "#ebffff");
      if (q.target && u.w >= 2 && !q.area) {
        const [a, b] = pos(q.peek||u);
        c.setLineDash([6, 5]);
        const direction = Math.sign(x - a) || u.dir;
        const [mx, my] =
          marked && u.raise === 1
            ? gunTip(
                { ...u, dir: direction },
                {
                  target: focus,peek:q.peek,primed:true,
                  p: [],
                  t: 0.17,
                  angle: Math.atan2(y - b, abs(x - a)),
                },
              )
            : [a, b - 34];
        line("#ffce457a", 1.7, mx, my, x, y - 32 + (focus.duck||0) * 12);
        c.setLineDash([]);
      }
      if (!training) {
        note =
          (q.target && q.p.some(burning)
            ? "Weg durch Feuer! −2 LP pro Feld · "
            : "") +
          describe(q) +
          (marked ? " · Ziel erneut anklicken" : "");
        if (!q.error && !q.target && q.cost < u.ap) {
          const future = {
            ...u,
            x: focus.x,
            y: focus.y,
            deck: focus.deck,
            ap: u.ap - q.cost,
          };
          const shots = contacts().filter((v) => !plan(future, v).error);
          note +=
            " · " +
            shots.length +
            (shots.length === 1 ? " Ziel" : " Ziele") +
            " danach";
          for (let v of shots) {
            let [a, b] = pos(v);
            tile("#ff506230", a, b, 0.92);
          }
        }
      } else if (q.target) note = names[focus.i] + " · " + weapons[u.w];
      if (!q.error && !q.target) note += coverInfo(focus);
    }
  }
  if (!busy() && !training && !mode && !note && u.w > 1 && !u.ammo)
    note = "Magazin leer · N zum Nachladen · 1 AP";
  if (!targetHUDShown) showTargetHUD(u, null, null);
  let msg = now < until && !marked ? notice : targetHUDShown ? "" : note;
  if ($("label").textContent !== msg) $("label").textContent = msg;
  for (let v of people) {
    if (!v.hp || !exposed(v) || !onDisplay(v)) continue;
    let [x, y] = pos(v);
    if (!moving(v)) drawEdges(v, v.i < 4 ? cyan : red);
    oval("#040d1cb3", x, y + 1, 29, 11);
    oval("#030a18b0", x, y + 1, 20, 7);
    if ((phase === "enemy" ? activeAI : u) === v) {
      glow("#ffc6307a", x, y, 55, 26);
      line(yellow, 3, x - 43, y, x, y - 18, x + 43, y, x, y + 18, x - 43, y);
    } else {
      c.beginPath();
      c.ellipse(x, y, 25, 10, 0, 0, 7);
      c.strokeStyle = v.i < 4 ? "#4fffeeaf" : "#ff5164bd";
      c.lineWidth = 2;
      c.stroke();
    }
  }
  let items = props
    .filter((o) => o.t > 2 && o.t !== 13 && onDisplay(o))
    .concat(
      people
        .filter((v) => exposed(v) && (v.hp || v.down < 1 || (v.i<4 && onDisplay(v))))
        .map((v) => ({ v, z: groundPos(v)[1] + (v.hp?0:-1) })),
    )
    .concat(depthRails(),clouds.filter(onDisplay).map(f=>({cloud:f,z:groundPos(f)[1]+11})))
    .sort((a, b) => a.z - b.z);
  for (const o of items) {
    if(o.rail){drawRail(...o.rail);continue}
    if(o.cloud){smokePlume(o.cloud);continue}
    if (o.v) {
      actorWithCover(o.v);
      continue;
    }
    c.save();
    const span = (o.w + o.d) * 27;
    if (
      people.some((v) => {
        if (!v.hp || !exposed(v) || high(v)) return false;
        const [x, y] = pos(v);
        return (
          y < o.z &&
          y > o.z - (o.t === 14 ? 208 : o.t === 5 ? 112 : span * 0.5 + 44) &&
          abs(x - o.a) < span
        );
      })
    )
      c.globalAlpha = o.t === 5 ? 0.26 : 0.6;
    if (!discovered(o) && destructible(o)) {
      c.restore();
      continue;
    }
    if (recon) c.globalAlpha *= sceneryVisibility(o);
    clipSolids(masksFor(o));
    prop(o);
    if (isCar(o) && o.damage && !o.wreck && sceneryVisibility(o) === 1) {
      glow("#ff5919", o.a, o.b - 25, 18 + sin(time * 6) * 4);
      rect(ink, o.a - 22, o.b - 54, 44, 19);
      c.fillStyle = yellow;
      c.textAlign = "center";
      c.font = "15px hud";
      c.fillText("TANK !", o.a, o.b - 40);
    }
    c.restore();
  }
  effects();techniqueEffects();powerEffects();
  if (fieldCombat())
    for (const fallen of people.slice(0, 4)) {
      if (fallen.hp || fallen.revived || !onDisplay(fallen)) continue;
      const [x, y] = pos(fallen);
      c.save();
      c.translate(0,-29);
      glow("#ff304779", x, y - 8, 27 + sin(time * 3) * 4);
      rect(ink, x - 20, y - 25, 40, 25);
      rect(red, x - 12, y - 20, 5, 15);
      rect(red, x - 17, y - 15, 15, 5);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.font = "18px hud";
      c.fillText(fallen.i + 1, x + 9, y - 6);
      c.restore();
    }
  for (let v of people) {
    if (!v.hp || !exposed(v)) continue;
    if (!onDisplay(v)) {
      if (!groundView && !high(v)) {
        const [a, b] = pos(v);
        c.save();
        c.font = "14px hud";
        c.textAlign = "center";
        rect(ink, a - 22, b - 87, 44, 17);
        c.fillStyle = v.i < 4 ? cyan : red;
        c.fillText("EG · H", a, b - 74);
        c.restore();
      }
      continue;
    }
    let [x, y] = pos(v),
      sel = v === (phase === "enemy" ? activeAI : u);
    y -= v.boss ? 137 : [97, 92, 99, 94, 77, 82, 96, 92, 101, 114, 118, 75, 110, 97][v.kind];
    y += round(v.duck * 13 + abs(v.lean) * 3);
    if(v.officer){
      rect(ink,x-31,y-53,62,18);
      c.save();c.font="14px hud";c.textAlign="center";c.fillStyle=yellow;c.fillText("OFFIZIER",x,y-39);c.restore();
      line(yellow,2,x-38,y-52,x-38,y-36,x-46,y-44,x-30,y-44);
    }
    const side = moving(v) ? [] : edges(v);
    if (side.length||protectedByGuard(u,v)) {
      const vs = !training && v.i >= 4 && u.w >= 2 && focus === v && !busy();
      const effective = vs
        ? v.tagged || perk(u, "pierce") || [7, 8, 9].includes(u.w)
          ? 0
          : cover(u, v)
        : protectedByGuard(u,v)?40:side[0].value;
      const blockedShot = vs && u.w !== 7 && lineBlocked(u, v) && !cornerShot(u,v);
      shield(x + (plating(v) ? 58 : 36), y, blockedShot ? 40 : effective);
    }
    let col = sel ? yellow : v.i < 4 ? cyan : red;
    if (!training) {
      statusIcon(v, x - 38, y);
      if(plating(v)){
        c.save();rect(ink,x+25,y-9,21,18);c.font="13px hud";c.textAlign="center";c.fillStyle="#ffcc68";c.fillText("R"+plating(v),x+35,y+5);c.restore();
      }
      if (v.waiting || v.tagged || v.stunned || v.barrier) {
        const msg = v.waiting
          ? "R " + v.alarm
          : v.stunned
            ? "BETÄUBT"
            : v.tagged
              ? "MARKIERT"
              : "SCHILD " + v.barrier;
        c.save();
        c.font = "13px hud";
        c.textAlign = "center";
        rect(ink, x - 29, y - 29, 58, 18);
        c.fillStyle = v.stunned ? yellow : cyan;
        c.fillText(msg, x, y - 15);
        c.restore();
      }
      const flag = statusText(v);
      if (flag) {
        c.save();
        c.font = "14px hud";
        c.textAlign = "center";
        const len = c.measureText(flag).width + 10,
          yy = y - (v.waiting || v.tagged || v.stunned || v.barrier ? 48 : 30);
        rect(ink, x - len / 2, yy, len, 18);
        c.fillStyle = incomingSting(v)?yellow:v.poison ? "#baff62" : v.bleed ? "#ff8b89" : yellow;
        c.fillText(flag, x, yy + 14);
        c.restore();
      }
      const bar = 44;
      rect(ink, x - 24, y - 5, 48, 10);
      rect("#402638", x - 22, y - 3, bar, 6);
      rect(col, x - 22, y - 3, (bar * v.hp) / v.maxHp, 6);
      for (let j = v.boss ? 5 : 1; j < v.maxHp; j += v.boss ? 5 : 1)
        rect("#08112575", x - 22 + (j * bar) / v.maxHp, y - 3, 1, 6);
      if (v === marked) {
        line(
          yellow,
          2,
          x - 25,
          y - 7,
          x + 25,
          y - 7,
          x + 25,
          y + 7,
          x - 25,
          y + 7,
          x - 25,
          y - 7,
        );
      }
      if (v.i < 4)
        for (let j = 0; j < v.ap; j++)
          rect("#fff6cb", x - 21 + j * 11, y + 6, 9, 2);
      if (team && v.i < 4) {
        c.save();
        rect(ink, x + 24, y - 12, 20, 24);
        rect(col, x + 26, y - 10, 16, 20);
        c.textAlign = "center";
        c.fillStyle = ink;
        c.font = "18px hud";
        c.fillText(v.i + 1, x + 34, y + 6);
        c.restore();
      }
      if (!sel) continue;
      y -= 11;
    }
    if (sel) {
      y += sin(time * 4) * 2;
      poly(ink, x - 12, y - 8, x + 12, y - 8, x, y + 4);
      poly(col, x - 9, y - 7, x + 9, y - 7, x, y + 1);
    } else if (v.i >= 4) {
      poly(ink, x - 8, y, x, y - 8, x + 8, y, x, y + 8);
      poly(col, x - 6, y, x, y - 6, x + 6, y, x, y + 6);
      rect(ink, x - 2, y - 2, 4, 4);
    } else {
      rect(ink, x - 10, y - 2, 20, 6);
      rect(col, x - 8, y, 16, 2);
    }
  }
  c.restore();
  if(pier.area!=="hall")drawRain();
  drawAlarm();
  if (run?.stage === 1) drawDestination();
  requestAnimationFrame(frame);
}
function drawRain(){
  for (let i = 0; i < 65; i++) {
    let x = (i * 157) % W,
      y = ((i * 839) % H) * 0.69 + H * 0.27,
      t = (time * 1.28 + i * 0.623) % 1;
    c.globalAlpha = (1 - t) * 0.36;
    c.beginPath();
    c.ellipse(x, y, t * 11, t * 3, 0, 0, 6.28);
    c.strokeStyle = "#9dc4de";
    c.lineWidth = 1;
    c.stroke();
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 110; i++) {
    let x = (i * 991 + W - ((time * 76) % W)) % W,
      y = (i * 311 + time * 470) % H;
    line("#9dd6ff30", 1, x, y, x - 2, y + 9);
  }
}

// Screen-space overlay stays legible even in the full terminal overview.
function drawAlarm() {
  let label = "";
  for (const v of people) {
    if (!(v.signalUntil > time)) continue;
    if (!exposed(v)) {
      if (v.alertText) label = "ALARM · FUNKVERKEHR";
      continue;
    }
    if (v.alertText) label = v.alertText;
    if (!v.hp || !exposed(v)) continue;
    const [a, b] = pos(v),
      k = mag * sc;
    const x = round(ox + a * k),
      y = round(
        oy + (b - 108) * k - 26 - abs(sin((v.signalUntil - time) * 7)) * 7,
      );
    c.save();
    c.translate(x, y);
    glow("#ff382ea0", 0, 0, 36);
    poly(ink, 0, -23, 18, -6, 0, 18, -18, -6);
    poly("#ff493c", 0, -20, 15, -6, 0, 14, -15, -6);
    rect("#fff7cd", -2, -15, 4, 12);
    rect("#fff7cd", -2, 0, 4, 4);
    c.restore();
  }
  if (!label) return;
  c.save();
  c.font = "22px slash";
  c.textAlign = "center";
  const w = min(W - 32, c.measureText(label).width + 44),
    y = H < 520 ? 48 : 78;
  rect("#220f1af5", (W - w) / 2, y, w, 38);
  rect("#ff5642", (W - w) / 2, y, w, 3);
  c.fillStyle = "#ffcc96";
  c.fillText(label, W / 2, y + 27, w - 18);
  c.restore();
}
