function endTurn() {
  if (training || busy()) return;
  home();
  cancelAim();
  phase = "enemy";
  activeAI = null;
  delay = 0.75;
  for (const v of people) {
    if (
      v.waiting &&
      (turn >= v.alarm ||
        v.hp < v.maxHp ||
        v.tagged ||
        living(true).some((a) => dist(a, v) <= 6))
    ) {
      for (const mate of people)
        if (mate.alarm === v.alarm) mate.waiting = false;
      historyLog.unshift(
        "R" +
          turn +
          "   Reserve alarmiert · Gruppe " +
          (v.alarm === 3 ? "2" : "3"),
      );
    }
  }
  for (let v of people)
    v.ap = v.i >= 4 && !v.waiting && v.hp && !v.stunned ? 2 : 0;
  tip("Syndikat am Zug", 800);
  cards();
}
function startTurn() {
  turn++;
  phase = "player";
  activeAI = null;
  for (const v of people) {
    v.tagged = false;
    v.barrier = 0;
    v.stunned = false;
  }
  clouds = [];
  fires = fires.filter((f) => f.expires > turn);
  for (let u of living(true)) {
    u.ap = 2;
    u.watch = false;
  }
  choose(living(true)[0].i);
  tip("Runde " + turn + " · Dein Zug", 1000);
}
function resolve() {
  let { u, target: v, total, report, resume } = motion;
  motion = null;
  if (training) return cards();
  if (report) {
    const msg = names[u.i] + " · " + report;
    historyLog.unshift("R" + turn + "   " + msg);
    tip(msg, 1600);
  } else if (v) {
    let summary =
      (resume ? "Reaktionsfeuer · " : "") +
      names[u.i] +
      " → " +
      names[v.i] +
      " · " +
      (total ? "−" + total + " LP" : "Verfehlt") +
      (v.hp ? "" : " · K. o.");
    historyLog.unshift("R" + turn + "   " + summary);
    tip(summary, 1300);
  }
  if (!living(false).length || !living(true).length) {
    phase = living(true).length ? "victory" : "defeat";
    delay = 0.45;
    cards();
    return;
  }
  if (phase === "enemy") {
    if (resume && v.hp) {
      if (interrupt(resume)) return;
      if (resume.p.length || resume.target) {
        motion = resume;
        cards();
        return;
      }
    }
    delay = 0.55;
    cards();
    return;
  }
  if (!u.ap || !u.hp) {
    const next = living(true).find((a) => a.ap);
    if (next) {
      selected = next.i;
      if (team) {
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
  if (phase === "enemy") return enemyStep();
  if (phase === "player" && !living(true).some((u) => u.ap)) return endTurn();
  if (phase === "victory" || phase === "defeat") {
    const win = phase === "victory";
    phase = "done";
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
  const u = living(false).find((u) => u.ap);
  if (!u) return startTurn();
  activeAI = u;
  const targets = living(true).sort((a, b) => dist(u, a) - dist(u, b));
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
    for (let location of [{ x: u.x, y: u.y }, ...rangeFor(u, u.pace)]) {
      const actor = { ...u, x: location.x, y: location.y };
      for (let v of targets) {
        const q = plan(actor, v),
          d = dist(actor, v),
          safety = cover(v, actor) / 22;
        let score = q.error ? -6 - d : value(q);
        if (u.kind === 4)
          score += safety * 1.3 - (q.armor || 0) * 0.09 - abs(d - 4) * 0.36;
        if (u.kind === 6) score -= d * 0.85;
        if (u.kind === 7) score += safety * 2 - abs(d - 5) * 0.37;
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
