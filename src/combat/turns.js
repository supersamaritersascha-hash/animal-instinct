function endTurn() {
  if (training || busy()) return;
  if (!team) home();
  cancelAim();
  for(const a of living(true)){a.bit=false;a.blind=false;a.locked=false;a.designated=false}
  for(const v of living(false)){
    v.breached=false;
    if(v.ward){v.ward=false;v.barrier=0}
  }
  refreshRecon();
  phase = "enemy";
  activeAI = null;
  delay = 0.75;
  tip("Syndikat am Zug", 800);
  for (const g of living(false)) {
    g.screen = null;
    g.vulnerable = false;
    g.lastOrigin = null;
    if (g.stunned && g.sting) {
      delete g.sting;
      g.readyAt = turn + 3;
    }
  }
  if (tickEffects(false)) return;
  detectGuards(true);
  for (const v of people)
    v.ap =
      v.i >= 4 && !v.waiting && v.hp && !v.stunned
        ? max(0, (v.boss ? 3 : 2) - (v.pinned || 0))
        : 0;
  cards();
}

// Each patrol walks one short leg per enemy phase. Normal movement still
// handles collision, ladders, smoke, footsteps and overwatch.
const circuits = {
  6: [
    [13, 13],
    [15, 13],
    [15, 14],
    [13, 14],
  ],
  7: [
    [11, 4],
    [11, 6],
    [10, 6],
    [10, 5],
  ],
  10: [
    [16, 3],
    [18, 3],
    [18, 2],
    [16, 2],
  ],
  11: [
    [16, 7],
    [14, 7],
    [14, 6],
    [16, 6],
  ],
};
function patrol(v) {
  v.walkedOn = turn;
  if(pier.area==="ship"){
    const paths=rangeFor(v,min(3,v.pace)).filter(f=>!f.p.some(burning));
    if(paths.length)return guardWalk(v,paths[(turn*37+v.i*17)%paths.length].p.slice(0,2),"patrol");
    return;
  }
  const routePoints =
    run?.stage === 2
      ? {
          6: [
            [18, 12],
            [17, 12],
            [16, 12],
          ],
          7: [
            [12, 8],
            [10, 8],
            [10, 7],
          ],
        }[v.i]
      : run?.stage === 1
        ? {
            6: [
              [15, 17],
              [16, 17],
              [16, 16],
            ],
            7: [
              [11, 8],
              [11, 7],
              [10, 7],
            ],
            10: [
              [17, 9],
              [18, 9],
              [18, 10],
            ],
            11: [
              [18, 4],
              [18, 5],
              [17, 5],
            ],
            12: [
              [20, 12],
              [21, 12],
              [21, 13],
            ],
            13: [
              [8, 5],
              [9, 5],
              [9, 6],
            ],
          }[v.i]
        : circuits[v.i];
  let at = v.waypoint || 0;
  for (let n = 0; n < routePoints.length; n++) {
    const [x, y] = routePoints[at];
    if (!blocked(x, y)) {
      const p = path(v, { x, y });
      if (p?.length && p.length <= 4 && !p.some(burning)) {
        v.waypoint = at;
        return guardWalk(v, p.slice(0, 2), "patrol");
      }
    }
    at = (at + 1) % routePoints.length;
  }
}
function guardWalk(u, p, duty) {
  activeAI = u;
  motion = { u, p, duty, t: 0, walk: 0, from: cellOf(u) };
  cards();
}
function detectGuards(clock = false, target = null) {
  if (!team) return;
  const alerted = [];
  for (const v of people) {
    if (!v.waiting) continue;
    const cause =
      v === target || v.hp < v.maxHp
        ? "Beschuss"
        : v.tagged
          ? "Markierung"
          : recon && living(true).some(a=>sees(a,v)||(dist(a,v)<=sightRange(a)&&cornerShot(a,v)))
            ? "Sichtkontakt"
          : living(true).some(
                (a) =>
                  dist(a, v) <= 6 && ((!recon && !insectAI(v)) || sees(v, a)),
              )
            ? "Nähe"
            : clock && turn >= v.alarm
              ? "Funkruf"
              : "";
    if (!cause) continue;
    const group = (v.alarm + 1) / 2;
    historyLog.unshift(
      "R" + turn + "   Alarm · Gruppe " + group + " · " + cause,
    );
    for (const mate of people)
      if (mate.alarm === v.alarm) {
        mate.waiting = false;
        if (!mate.hp) continue;
        mate.signalUntil = time + 2.2;
        mate.scatter = !mate.stunned;
        alerted.push(mate);
      }
  }
  if (!alerted.length) return;
  const v = alerted.find(exposed) || alerted[0];
  const msg = !exposed(v)
    ? "ALARM · FUNKVERKEHR"
    : "ALARM  ·  " +
      alerted
        .filter(exposed)
        .map((a) => names[a.i])
        .join(" + ");
  v.alertText = msg;
  delay = 1.05;
  if (phase === "player") phase = "alert";
  focusAgent(v);
  // Metal action and a low, resonant impact from the recorded effects.
  playSample(4, 1.15, 1.38);
  playSample(0, 0.54, 0.65);
  setTimeout(() => {
    if (people.includes(v)) playSample(9, 0.75, 1.55);
  }, 145);
}
function refuge(v) {
  const threats = watchTargets(v).sort((a, b) => dist(v, a) - dist(v, b));
  if (!threats.length) return null;
  let best = 0,
    pathToCover = null;
  for (const f of [{ ...cellOf(v), p: [] }, ...rangeFor(v, v.pace)]) {
    if (f.p.some(burning) || burning(f) || !edges(f).length) continue;
    const defenses = threats.map(
      (a) => cover(a, f) || (lineBlocked(a, f) ? 40 : 0),
    );
    const score =
      defenses[0] * 2 + defenses.reduce((a, b) => a + b, 0) - f.p.length * 2;
    if (score > best) {
      best = score;
      pathToCover = f.p;
    }
  }
  return pathToCover;
}
function scatterStep() {
  const v = living(false).find((a) => a.scatter);
  if (!v) return false;
  v.scatter = false;
  if (v.stunned || v.pinned) return true;
  const p = refuge(v);
  if (p?.length) {
    focusAgent(v);
    if (v.ap) v.ap--;
    guardWalk(v, p, "cover");
  }
  return true;
}
function startTurn() {
  turn++;
  webs = webs.filter((w) => w.expires > turn && !burning(w));
  phase = "player";
  activeAI = null;
  for (const v of people) {
    v.designated = !!v.locked;
    v.pinned = 0;
    v.tagged = false;
    // A guard’s single-use plate remains until hit, including on reserve units.
    if(!v.ward)v.barrier = min(v.barrier || 0, v.armorPlate || 0);
    v.stunned = false;
  }
  clouds = [];
  if (tickEffects(true)) return;
  fires = fires.filter((f) => f.expires > turn);
  for (let u of living(true)) {
    u.ap = run?.assist ? 3 : 2;
    u.barrier = perk(u, "guard");
    u.hp = min(
      u.maxHp,
      u.hp +
        perk(u, "regen") +
        living(true)
          .filter((a) => a !== u && dist(a, u) < 1.5)
          .reduce((n, a) => n + perk(a, "aura"), 0),
    );
    u.watch = false;
  }
  intelTurn();
  prepareLeap();
  choose(living(true)[0].i);
  if(recon){detectGuards();if(phase==='alert'){cards();return}}
  const warned = living(true)
    .filter(incomingSting)
    .map((a) => names[a.i]);
  tip(
    "Runde " +
      turn +
      (run?.stage === 2 && people[8].warning
        ? " · Mantis springt in die rote Zone!"
        : " · Dein Zug") +
      (warned.length ? " · Giftstachel auf " + warned.join(", ") + "!" : ""),
    warned.length ? 3200 : 2000,
  );
}
function resolve() {
  const prior = motion;
  let { u, target: v, total, report, resume, duty } = motion;
  motion = null;
  if (training) return cards();
  refreshRecon();
  if (report && exposed(u)) {
    const msg = names[u.i] + " · " + report;
    historyLog.unshift("R" + turn + "   " + msg);
    tip(msg, 1600);
  } else if (v && exposed(v)) {
    let summary =
      (prior.counter ? "Konter · " : resume ? "Reaktionsfeuer · " : "") +
      (prior.critical ? "KRIT · " : "") +
      (exposed(u) ? names[u.i] : "Unbekannt") +
      " → " +
      names[v.i] +
      " · " +
      (total ? "−" + total + " LP" : "Verfehlt") +
      (v.hp ? "" : " · K. o.");
    historyLog.unshift("R" + turn + "   " + summary);
    tip(summary, 1300);
  }
  const victim = v || prior.v;
  if (victim?.i >= 4 && !destructible(victim) && victim.hp === 0) rewardKill(u);
  if (!living(true).length || missionWon()) {
    phase = living(true).length ? "victory" : "defeat";
    delay = 0.45;
    cards();
    return;
  }
  if (run?.stage === 2 && phase === "player" && !prior.special) {
    const boss = people[8];
    const hit = boss.recoilPending;
    boss.recoilPending = false;
    if (boss.hp > 0 && !boss.stunned && boss.dodged !== turn && hit) {
      const to = jumpTile(boss, u, true);
      if (to) {
        boss.dodged = turn;
        boss.hurt = 0;
        phase = "alert";
        focusAgent(boss);
        tip("Mantis · Reflexsprung", 1200);
        bossMove(boss, "Reflexsprung", [], to);
        return;
      }
    }
  }
  if (phase === "alert") {
    delay = 0.14;
    cards();
    return;
  }
  detectGuards(false, v);
  if (phase === "enemy") {
    if (tryEvade(prior)) return;
    if (resume && v.hp && !v.stunned) {
      if (interrupt(resume)) return;
      if (
        (resume.p.length || resume.target || resume.tech) &&
        !(resume.duty === "patrol" && v.scatter)
      ) {
        motion = resume;
        cards();
        return;
      }
    }
    delay = max(delay, duty ? 0.12 : 0.55);
    cards();
    return;
  }
  if (!u.ap || !u.hp) {
    const next = living(true).find((a) => a.ap);
    if (next) {
      selected = next.i;
      if (team && phase === "player") {
        const [x, y] = pos(next);
        const px = x * sc * mag + ox,
          py = y * sc * mag + oy;
        if (px < 70 || px > W - 70 || py < 150 || py > H - 140)
          focusAgent(next);
      }
    } else {
      cards();
      delay = 0.85;
      return;
    }
  }
  cards();
}
function advance(dt) {
  if (training || motion) return;
  delay -= dt;
  if (delay > 0) return;
  if (phase === "alert" || phase === "enemy") {
    if (scatterStep()) return;
    if (phase === "alert") {
      phase = "player";
      activeAI = null;
      if (!people[selected].ap || !people[selected].hp)
        selected = living(true).find((a) => a.ap)?.i ?? living(true)[0].i;
      focusAgent(people[selected]);
      cards();
      return;
    }
    return enemyStep();
  }
  if (phase === "player" && !living(true).some((u) => u.ap)) return endTurn();
  if (phase === "victory" || phase === "defeat") {
    const win = phase === "victory";
    phase = "done";
    if (run) return finishMission(win);
    popup(
      win ? "Pier gesichert" : "Einsatz gescheitert",
      "<p>Runde " +
        turn +
        " · " +
        living(true).length +
        " von 4 Agenten einsatzbereit</p><p>" +
        (win
          ? "Das Syndikat hat die Kontrolle über den Hafen verloren."
          : "Die Wachen halten den Pier. Nutze Kisten und Fässer als Deckung und greife von der Seite an.") +
        '</p><button id="review">Gefechtsprotokoll</button><section hidden></section>',
    );
    dlg.querySelector("#review").onclick = () => {
      let log = dlg.querySelector("section");
      log.hidden = !log.hidden;
      log.innerHTML = historyLog.map((t) => "<div>" + t + "</div>").join("");
    };
    dlg.lastChild.textContent = "Erneut spielen";
    dlg.lastChild.onclick = () => (team ? openDraft(true) : reset(false));
  }
}
// Each enemy compares legal attacks with positions reachable for one AP.
function enemyStep() {
  const active = living(false).filter((a) => a.ap);
  const u = active.find(g=>traitIs(g,13)&&g.supportTurn!==turn) || active.find((g) => traitIs(g, 9) && !readyIn(g)) || active[0];
  if (!u) {
    const guard = living(false).find(
      (v) => v.waiting && v.walkedOn !== turn && !v.stunned,
    );
    if (!guard) return startTurn();
    focusAgent(guard);
    return patrol(guard);
  }
  if (team && activeAI !== u) focusAgent(u);
  activeAI = u;
  if (u.boss) return bossTurn(u);
  const targets = watchTargets(u).sort((a, b) => dist(u, a) - dist(u, b));
  if (insectAI(u)) return decideGuard(u, targets);
  if (!targets.length) return searchLastContact(u);
  if (u.w >= 2 && !u.ammo) return reloadGun(u);
  const options = targets.map((v) => plan(u, v)).filter((q) => !q.error);
  function value(q) {
    const { target: v, damage, hits, chance } = q;
    return (
      (damage * hits * chance) / 100 +
      (damage * hits >= v.hp ? 1.7 : 0) -
      dist(u, v) * 0.13
    );
  }
  options.sort((a, b) => value(b) - value(a));
  const best = options[0];
  if (u.w < 2) {
    if (best) return perform(best);
    const track = targets
      .map((v) => path(u, v, true))
      .filter((p) => p?.length)
      .sort((a, b) => a.length - b.length)[0];
    if (track) return perform(plan(u, track[min(track.length, u.pace) - 1]));
  } else {
    if (u.ap === 1 && best) return perform(best);
    let bestScore = -Infinity,
      move = null;
    for (let location of [cellOf(u), ...rangeFor(u, u.pace)]) {
      const actor = { ...u, x: location.x, y: location.y, deck: location.deck };
      for (let v of targets) {
        const q = plan(actor, v),
          d = dist(actor, v),
          safety = cover(v, actor) / 22;
        let score = q.error ? -6 - d : value(q);
        if (u.kind === 4 || u.kind === 8)
          score += safety * 1.3 - (q.armor || 0) * 0.09 - abs(d - 4) * 0.36;
        if (u.kind === 6 || shieldGuard(u)) score -= d * 0.85;
        if (u.kind === 7 || u.kind === 9)
          score += safety * 2 - abs(d - 5) * 0.37;
        if (high(actor)) score += 1.25;
        if (location.p?.some(burning)) score -= 5;
        if (!location.p) score += 0.6;
        if (score > bestScore) {
          move = location;
          bestScore = score;
        }
      }
    }
    if (move?.p) return perform(plan(u, move));
    if (best) return perform(best);
    // If there is no shot, round the obstacle rather than waiting forever.
    const track = path(u, targets[0], true);
    if (track?.length)
      return perform(plan(u, track[min(track.length, u.pace) - 1]));
  }
  u.ap = 0;
  delay = 0.2;
}
