function strike(m) {
  let { u, target: v } = m,
    [x, y] = pos(u),
    [a, b] = pos(v),
    w = u.w,
    theta = Math.atan2(b - y, a - x),
    col = w === 1 ? cyan : yellow;
  noteNoise(u, w >= 2);
  const landed = training || Math.random() * 100 < m.chance;
  playSample(
    [0, 1, 2, 3, 10, 14, 15, 13, 11, 12][w],
    [1, 1, 1, 1, 4, 2.55, 1, 3.8, 3.7, 2.1][w],
    w===6 ? (m.hits%2 ? .965 : 1.025) : 1,
  );

  if (m.area) {
    m.origin = gunTip(u, m);
    if (m.crit && Math.random() * 100 < m.crit) {
      m.critical = true;
      m.area.damage.set(v, m.area.damage.get(v) + 2);
    }
    return;
  }
  if (m.object && m.hits > 0) return;
  if (m.suppress) {
    v.pinned = 1 + perk(u, "pin");
    m.report = "Unterdrückt · −" + v.pinned + " AP · −30 % Präzision";
  }
  const critical =
    landed && v.hp > 0 && m.crit > 0 && Math.random() * 100 < m.crit;
  if (critical) m.critical = true;
  const actual = landed
    ? min(
        v.hp,
        absorb(
          v,
          m.damage + (critical ? 2 : 0) + (m.hits === 1 ? perk(u, "blade") : 0),u,true,
        ),
      )
    : m.damage;
  if (w === 2)
    setTimeout(() => {
      if (noise) playSample(4, 0.48);
    }, 290);
  if (landed && v.car) shootTank(m, v);
  else if (landed && m.object) destroy(m, v, v.t === 3 ? "crate" : "barrel");
  else if (landed) {
    v.hurt = 1;
    faceToward(v, u);
    if (!training) {
      const loss = actual;
      m.total += loss;
      v.hp -= loss;
      if(loss)hurtVoice(v,loss);
      if(traitIs(u,12)){u.jabTurn=turn;u.jabTarget=v.i}
      if (loss && v.hp) {
        if(traitIs(u,11))v.bit=true;
        if (w === 1) inflict(v, "bleed");
        if (w === 8 || (u.i >= 4 && u.kind === 7))
          inflict(v, "poison", 1 + perk(u, "toxin"));
        if (w === 0 && critical && u.i < 4) inflict(v, "stun");
      }
      if (!v.hp) {
        v.ap = 0;
        v.watch = false;
      }
      if (v.boss && loss && phase === "player") v.recoilPending = true;
      if (!v.hp && !v.down) v.down = 0.001;
    }
  }
  if (!m.object && !training && actual)
    fx.push({
      type: 4,
      x: a + (m.hits - 1) * 13,
      y: b - 80 - 9 * m.hits,
      t: 0,
      life: 0.95,
      col: landed ? (v.i < 4 ? red : yellow) : "#eef3ff",
      text: landed ? (critical ? "KRIT −" : "−") + actual : "Daneben",
    });
  if (!m.object) shake = w === 4 ? 6 : w === 0 ? 8 : w === 1 ? 4.5 : w === 2 ? 4 : 1.6;
  if (w === 0 && !m.object && !m.counter && !traitIs(u,11) && (!traitIs(u,12)||m.damage===6)) {
    let dx = v.x - u.x,
      dy = v.y - u.y;
    if (m.destination) {
      m.push = {
        x: v.x,
        y: v.y,
        dx,
        dy,
        t: 0,
        drop: high(v) && !high(m.destination),
      };
      tip("Rückstoß  ·  1 Feld", 920);
    } else tip("Rückstoß blockiert", 900);
  }
  if (w >= 2 && !exposed(u)) return;
  if (w >= 2) {
    const [mx, my] = gunTip(u, m);
    for (let j = 0; j < (w === 2 ? 5 : 1); j++)
      fx.push({
        type: w === 8 ? 6 : 1,
        x: mx,
        y: my,
        a: a + (landed ? 0 : 42) + (Math.random() - 0.5) * 12,
        b: b - (landed ? 34 - 12 * v.duck : 70) + (Math.random() - 0.5) * 15,
        t: 0,
        life: w === 8 ? 0.21 : 0.097,
        col,
      });
  } else
    fx.push({
      type: 2,
      x,
      y: y - 30,
      theta,
      reverse: m.hits === 1,
      weight:w===0,
      t: 0,
      life: 0.2,
      col,
    });
  if (!landed || m.suppress) return;
  for (let j = 0; j < 20; j++)
    fx.push({
      type: 3,
      x: a,
      y: b - 34 + 12 * v.duck,
      vx: (Math.random() - 0.5) * 240,
      vy: Math.random() * 240 - 175,
      t: 0,
      life: Math.random() * 0.33 + 0.14,
      col: j % 3 === 0 ? "#fff" : col,
    });
}
function update(dt) {
  time += dt;
  shake = max(0, shake - dt * 43);
  people.forEach((u) => (u.hurt = max(0, u.hurt - dt * 4)));
  fx = fx.filter((f) => (f.t += dt) < f.life);
  for (let u of people) if (u.down) u.down = min(1, u.down + dt * 2.35);
  advance(dt);
  for (const u of people) settle(u, dt);
  let m = motion;
  if (!m) return;
  let { u, p, target: v } = m;
  if(m.power)return updatePower(m,dt);
  if (m.special) return bossAnimation(m, dt);
  if (m.tech && !p.length) return updateTechnique(m, dt);
  if (m.kit != null) return updateKit(m, dt);
  if (m.grenade) {
    m.t += dt;
    if (m.t >= 0.74 && !m.report) destroy(m, m.to, m.grenade);
    if (m.t >= 1.15) resolve();
    return;
  }
  if (m.reload) {
    if ((m.t += dt) > 0.85) resolve();
    return;
  }
  if (p.length) {
    if (!m.t && insectAI(u)) {
      if (living(true).some((a) => sameTile(a, p[0]))) {
        m.report = "Feindkontakt";
        m.target = null;
        return resolve();
      }
      if (m.tech === "rush") {
        const o = propAt(p[0].x, p[0].y);
        if (o?.t === 3 && !p[0].deck) {
          props = props.filter((a) => a !== o);
          o.hp = 0;
          playSample(0);
          shake = 3;
        }
      }
    }
    if (
      recon &&
      !m.t &&
      u.i < 4 &&
      living(false).some((e) => sameTile(e, p[0]))
    ) {
      m.report = "Bewegung gestoppt · Feindkontakt";
      m.target = null;
      return resolve();
    }
    let f = m.from,
      b = p[0],
      jump = high(f) && !high(b),
      climb = !high(f) && high(b),
      s = min(
        1,
        (m.t += dt) /
          (["rush", "sprint", "sting", "evade"].includes(m.tech)
            ? 0.112
            : climb
              ? 0.72
              : jump
                ? 0.46
                : dist(f, b) *
                  (m.duty === "patrol"
                    ? 0.29
                    : m.duty === "cover"
                      ? 0.135
                      : 0.185)),
      ),
      prev = m.walk;
    m.climb = climb;
    const h = climb ? clamp((s - 0.14) / 0.72, 0, 1) : jump ? s * s : s;
    u.lift =
      heightAt(f) * (1 - h) + heightAt(b) * h + (jump ? 55 * s * (1 - s) : 0);
    if (traitIs(u, 4)) u.lift += sin(s * PI) * (climb ? 24 : 10);
    if (m.tech === "sting") u.lift += sin(s * PI) * 13;
    m.walk = ((m.steps || 0) + s * (climb ? 3 : 1)) * PI;
    // The advancing foot plants just before the end of each stride.
    if (jump && s === 1) playSample(6, 1.65, 0.73);
    if (
      !jump &&
      Math.floor(prev / PI + 0.16) !== Math.floor(m.walk / PI + 0.16)
    ) {
      const heavy = [0, 2, 6].includes(u.kind);
      playSample(
        5 + ((u.foot++ + u.i) % 4),
        heavy ? 1.14 : 0.86,
        heavy ? 0.88 : 1.04,
      );
    }
    const shift = climb
      ? 0.45 * min(1, s * 5) + 0.1 * s + 0.45 * max(0, s * 5 - 4)
      : s;
    u.x = f.x + (b.x - f.x) * shift;
    u.y = f.y + (b.y - f.y) * shift;
    faceToward(u, b, f);
    let [xx, yy] = pos(u),
      k = mag * sc;
    if (!drag && exposed(u)) {
      let px = xx * k + ox,
        py = yy * k + oy,
        edge = min(112 * k, W * 0.2),
        top = min(H * 0.41, 55 + 100 * k),
        bottom = max(H * 0.57, H - 132);
      panX += clamp(px, edge, W - edge) - px;
      panY += clamp(py, top, bottom) - py;
      camera();
    }
    if (s === 1) {
      m.climb = false;
      delete u.lift;
      const door = partition(f, b);
      if ((door?.door || door?.broken) && !high(f) && !high(b)) {
        door.open = true;
        forceRoof = false;
      }
      u.deck = b.deck;
      u.x = b.x;
      u.y = b.y;
      m.steps = (m.steps || 0) + (climb ? 3 : 1);
      m.from = p.shift();
      m.t = 0;
      ignite(u);
      refreshRecon();
      noteNoise(u);
      if (!u.hp) {
        m.report = "Im Feuer ausgeschaltet";
        return resolve();
      }
      if (interrupt(m)) return;
      if (!p.length && !v && !m.tech) resolve();
    }
  } else if (v) {
    let [x, y] = firingPos(u, m),
      [a, b] = pos(v);
    faceToward(u, v, m.peek || u);
    m.angle = Math.atan2(b - y, abs(a - x));
    m.t += dt;
    if(traitIs(u,12)&&!m.jabShown&&m.t>=.17){
      m.jabShown=true;
      if(exposed(u)) playSample(1,.28,1.3);
    }
    if (m.hits < m.hitsPlanned && m.t > times[u.w][m.hits]) {
      strike(m);
      m.hits++;
    }
    if (m.area && !m.report && m.t >= (u.w === 7 ? 0.65 : 0.46)) {
      destroy(m, v, u.w === 7 ? "launcher" : "fire");
      if (u.w === 9)
        for (const f of m.area.cone)
          if (!burning(f)) fires.push({ ...f, expires: turn + 2 });
    }
    if (webs.length) webs = webs.filter((w) => !burning(w));
    if (m.push) {
      let q = m.push,
        l = 1 - (1 - min(1, (q.t += dt) * 5)) ** 3;
      v.x = q.x + q.dx * l;
      v.y = q.y + q.dy * l;
      v.lift =
        heightAt(q) * (1 - l) + heightAt(m.destination) * l + sin(l * PI) * 11;
      if (l === 1) {
        v.deck = m.destination.deck;
        delete v.lift;
        m.push = null;
        if (q.drop && v.hp) m.total += wound(v, 3);
        if (v.hp) ignite(v);
      }
    }
    if (m.t > (m.area ? 1.08 : 0.81)) resolve();
  }
}
