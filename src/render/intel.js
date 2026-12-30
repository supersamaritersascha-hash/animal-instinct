function inspectGuard(v) {
  if (
    dlg.open ||
    busy() ||
    !v?.hp ||
    !exposed(v) ||
    !onDisplay(v) ||
    !fieldCombat() ||
    v.i < 4 ||
    destructible(v)
  )
    return;
  const d = v.boss
    ? {
        role: "Sub-Agent",
        passive: "Reflexsprung",
        trait: "Weicht nach dem ersten Treffer der Runde mit einem Sprung aus.",
        skill: "Klingensturm & Kreuzfeuer",
        rule: "Wechselt zwischen Nahkampf und Fernkampf. Die rote Zone kündigt einen Sprung an.",
        counter: "Verlasse die Sprungzone und umgehe die Käfer.",
        range: 11,
      }
    : doctrines[v.kind - 4];
  if (!d) return;
  const active = v.stunned ? "Betäubt" : v.waiting ? "Patrouille" : "Alarmiert";
  const state = v.boss
    ? bossPhase(v)
    : v.sting
      ? "Angriff vorbereitet"
      : readyIn(v)
        ? "In " + readyIn(v) + (readyIn(v) === 1 ? " Runde" : " Runden")
        : "Bereit";
  const detail = !d.cd&&!v.boss?"Jede Runde":v.boss
    ? ""
    : (d.range ? d.range + " Felder" : "Bis " + v.pace + " Felder") +
      " · " +
      d.cd +
      " Runden Abklingzeit";
  const warning =
    v.sting && !v.stunned
      ? "Giftstachel auf " + names[v.sting.id] + " im nächsten Gegnerzug"
      : statusText(v);
  dlg.innerHTML = `<article id="dossier">
 <div class="intelHeader"><span>SYNDIKAT &nbsp; / &nbsp; KONTAKT ${String(v.i).padStart(2, "0")}</span><button aria-label="Schließen">✕</button></div>
 <div class="identity"><canvas width="180" height="180"></canvas><div><small>${d.role} &nbsp; / &nbsp; ${active}</small><h2>${names[v.i]}</h2><strong>${v.boss ? "Vierarmig · Klingen und Pistolen" : (naturalArms[v.kind]||weapons[v.w]) + (v.w >= 2 ? " · " + v.ammo + "/" + maxClip(v) : "")}</strong></div></div>
 <div class="intelStats"><span>${v.hp} / ${v.maxHp} LP${plating(v)?" · Rüstung "+plating(v):""}</span><span>${v.pace} Felder / AP</span><span>Sicht ${sightRange(v)}</span></div>
 ${warning ? '<div class="intelWarning">⚠ ' + warning + "</div>" : ""}
 <section><small>PASSIV</small><h3>${d.passive}</h3>${d.trait}${traitIs(v, 6) && v.chitinTurn === turn ? " In dieser Runde verbraucht." : ""}</section>
 <section><b>${state}</b><small>SPEZIAL</small><h3>${d.skill}</h3>${d.rule}<small>${detail}</small></section>
 <footer><strong>Konter</strong> ${d.counter}</footer></article>`;
  const portrait = dlg.querySelector("canvas");
  portrait
    .getContext("2d")
    .drawImage(v.boss ? mantisFront : insectFaces[v.kind - 4], 0, 0, 180, 180);
  dlg.oncancel = null;
  dlg.querySelector("button").onclick = () => dlg.close();
  dlg.showModal();
  dlg.scrollTop = 0;
}
function drawWeb(f) {
  const [x, y] = pos(f);
  c.save();
  c.translate(x, y);
  c.scale(1, 0.43);
  tile("#ab97ff26", 0, 0, 0.92);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    line("#d7caffb0", 1.9, 0, 0, 43 * cos(a), 43 * sin(a));
    for (let r = 12; r <= 36; r += 12)
      line(
        "#c4b8ffa1",
        2,
        r * cos(a),
        r * sin(a),
        r * cos(a + PI / 4),
        r * sin(a + PI / 4),
      );
  }
  c.restore();
}
function drawGuardSignals() {
  if (!fieldCombat()) return;
  for (const f of webs)
    if (onDisplay(f) && inSight(f) && !burning(f)) drawWeb(f);
  for (const v of people) {
    if (!v.hp || !exposed(v) || !onDisplay(v)) continue;
    const [x, y] = pos(v);
    if (incomingSting(v)) {
      c.save();
      c.translate(x, y);
      c.scale(1, 0.43);
      c.rotate(time * 0.7);
      c.strokeStyle = yellow;
      c.lineWidth = 4;
      c.setLineDash([25, 10]);
      c.beginPath();
      c.arc(0, 0, 39 + sin(time * 6) * 4, 0, 2 * PI);
      c.stroke();
      c.restore();
    }
    if (v.screen && !v.stunned) {
      const [dx, dy] = viewDelta(v.screen.dx, v.screen.dy),
        a = dx - dy,
        b = dx + dy;
      c.save();
      c.translate(x + a * 33, y + b * 14);
      c.transform(b, -a * 0.43, 0, 1, 0, 0);
      poly("#7d86ff73", -29, 0, -29, -31, 0, -43, 29, -31, 29, 0);
      line("#cbbaff", 3, -29, 0, -29, -31, 0, -43, 29, -31, 29, 0);
      for (let j = -20; j <= 20; j += 10) line("#c1b4ff", 1, j, -26, j, -3);
      c.restore();
    }
  }
}
function techniqueEffects() {
  const m = motion;
  if (!m?.tech || !exposed(m.u) || !onDisplay(m.u)) return;
  const [x, y] = pos(m.u),
    [a, b] = pos(m.victim),
    p = min(1, m.t / 0.34);
  c.save();
  if (m.p.length) {
    const [i, j] = pos(m.from);
    for (let n = 0; n < 4; n++)
      line(
        n % 2 ? yellow : "#fff7",
        2,
        i - 12 + n * 6,
        j - n * 10,
        x - 12 + n * 6,
        y - n * 10,
      );
  } else if(traitIs(m.u,13)){
    const col={lock:"#ff596c",ward:"#45ffeb",flash:"#ffe288",pulse:"#de82ff"}[m.tech];
    c.globalAlpha=clamp(1.7-m.t*2,0,1);
    line(col,2,x,y-46,x+(a-x)*p,y-46+(b-y+14)*p);
    if(p===1){
      glow(col+"99",a,b-36,53);
      if(m.tech==="ward")oval("#48ffd53d",a,b-36,32,46);
      if(m.tech==="flash")for(let j=0;j<10;j++)line(col,2,a,b-41,a+cos(j*.628)*36,b-41+sin(j*.628)*36);
    }
  } else if (m.tech === "web") {
    if (p < 1)
      oval(
        "#d7cdff",
        x + (a - x) * p,
        y + (b - y) * p - 34 - 72 * sin(p * PI),
        9,
        7,
      );
    else glow("#b998ff88", a, b, 90);
  } else if (m.tech === "warn" || m.tech === "mark") {
    c.setLineDash([8, 6]);
    line(m.tech === "warn" ? yellow : red, 2, x, y - 42, a, b - 42);
    glow("#ffcd4c99", a, b - 42, 30);
  } else if (["sting", "rush", "guard"].includes(m.tech)) {
    glow(
      m.tech === "guard" ? "#af8cffaa" : "#ffba6688",
      x,
      y - 32,
      68 * sin(min(1, m.t / 0.73) * PI),
    );
  }
  c.restore();
}
