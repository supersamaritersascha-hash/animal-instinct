const missions = [
  [
    "Nachtschicht",
    "Schalte alle sechs Wachen aus.",
    [
      [5, 12],
      [12, 8],
    ],
  ],
  [
    "Neon Alley",
    "Daten im Erdgeschoss von RELAY sichern (H für Innenansicht, X zum Hacken) und mit einem Agenten die türkise Fluchtzone erreichen.",
    [
      [7, 13],
      [3, 10],
    ],
  ],
  [
    "The Greenhouse",
    "Besiege Mantis. Alle vier Käfer sind alarmiert. Verlasse rote Sprungzonen vor Zugende.",
    [
      [9, 16],
      [15, 8],
    ],
  ],
];
const consoleTile = { x: 16, y: 9 },
  exitTile = { x: 19, y: 16 };
const atExit = (u) =>
  !high(u) && max(abs(u.x - exitTile.x), abs(u.y - exitTile.y)) <= 1;
const memoryKey = "animal-instinct.green-venom.1";
let run = null,
  hacked = false,
  caches = [],
  saved = null,
  savedHere = false;
function checkpoint() {
  if (run?.lab) return;
  saved = JSON.stringify(run);
  savedHere = false;
  try {
    localStorage.setItem(memoryKey, saved);
    savedHere = true;
  } catch {}
}
function readSave() {
  try {
    return saved || localStorage.getItem(memoryKey);
  } catch {
    return saved;
  }
}
function saveFile() {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(run)], { type: "application/json" }),
  );
  link.download = "Green_Venom_Mission_" + (run.stage + 1) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
function resumeGame(text) {
  try {
    const data = JSON.parse(text);
    if (
      ![1, 2].includes(data?.format) ||
      ![0, 1, 2].includes(data.stage) ||
      !Array.isArray(data.squad) ||
      data.squad.length !== 4
    )
      throw Error();
    const squad = data.squad.map((a) => {
      if (
        ![a.kind, a.w, a.kit, a.life].every(Number.isInteger) ||
        !species[a.kind] ||
        !weapons[a.w] ||
        !extras[a.kit] ||
        a.life < 1 ||
        a.life > 30 ||
        !Array.isArray(a.perks) ||
        a.perks.length !== data.stage + (data.format === 2 ? 1 : 0) ||
        new Set(a.perks).size !== a.perks.length ||
        !a.perks.every(
          (n) => Number.isInteger(n) && poolFor(a).includes(Math.floor(n / 3)),
        )
      )
        throw Error();
      return {
        ...species[a.kind],
        w: a.w,
        kit: a.kit,
        role: roles[a.w] + " · " + modifiers[a.kit],
        life: a.life,
        perks: a.perks,
      };
    });
    const van = !!data.van;
    if (van) {
      if (
        data.stage > 1 ||
        ![data.rounds, data.kills, data.loot].every(Number.isInteger) ||
        !Array.isArray(data.offers) ||
        data.offers.length !== 4 ||
        !data.offers.every(
          (row, i) =>
            Array.isArray(row) &&
            row.length === 3 &&
            row.every(
              (n, k) =>
                Number.isInteger(n) &&
                Math.floor(n / 3) === poolFor(squad[i])[k] &&
                !squad[i].perks.includes(n),
            ),
        ) ||
        !Array.isArray(data.picks) ||
        data.picks.length !== 4 ||
        !data.picks.every((n, i) => n === null || data.offers[i].includes(n))
      )
        throw Error();
    }
    run = {
      format: data.format,
      code:
        Number.isInteger(data.code) && data.code > 0 && data.code <= 999999
          ? data.code
          : 0,
      assist: data.assist === true,
      stage: data.stage,
      squad,
      van,
      ...(van
        ? {
            rounds: data.rounds,
            kills: data.kills,
            loot: data.loot,
            offers: data.offers,
            picks: data.picks,
          }
        : {}),
    };
    if (van) {
      team = squad;
      phase = "done";
      checkpoint();
      showVan();
    } else launchMission();
  } catch {
    const note = $("saveNote");
    if (note)
      note.textContent =
        "Spielstand ungültig. Bitte eine Green-Venom-Datei wählen.";
  }
}
function storageControls(host) {
  host.insertAdjacentHTML(
    "beforeend",
    '<div id="storage"><span id="saveNote">Automatischer Kontrollpunkt am Missionsstart und im Van</span><button id="loadGame">Fortsetzen</button><button id="importGame">Datei laden</button><input id="readGame" type="file" accept=".json" hidden></div>',
  );
  $("loadGame").disabled = !readSave();
  $("loadGame").onclick = () => resumeGame(readSave());
  $("importGame").onclick = () => $("readGame").click();
  $("readGame").onchange = async (e) => {
    const f = e.target.files[0];
    if (f) resumeGame(f.size < 50000 ? await f.text() : "");
  };
}
function offerPerks(a) {
  return poolFor(a).map((k) => {
    const candidates = [3 * k, 3 * k + 1, 3 * k + 2].filter(
      (id) => !a.perks?.includes(id),
    );
    return candidates[Math.floor(Math.random() * candidates.length)];
  });
}
function beginRun(
  roster,
  assist = false,
  picks = roster.map((a) => offerPerks(a)[0]),
  stage = 0,
) {
  run = {
    format: 2,
    code: newCode(),
    assist,
    stage,
    van: false,
    squad: roster.map((a, i) => {
      const agent = { ...a, perks: [picks[i]] };
      for (let j = 0; j < stage; j++)
        agent.perks.push(offerPerks(agent)[j + 1]);
      agent.life = a.hp + (bonuses(agent).hp || 0);
      return agent;
    }),
  };
  launchMission();
}
function launchMission() {
  deploy(run.squad, false, true);
  checkpoint();
  incomingCall(run.stage);
}
function initMission() {
  hacked = false;
  caches = missions[run.stage][2].map(([x, y]) => ({ x, y }));
  for (const u of people.slice(0, 4)) {
    const a = team[u.i];
    u.mods = bonuses(a);
    u.maxHp += perk(u, "hp");
    u.hp = min(a.life, u.maxHp);
    u.pace += perk(u, "pace");
    u.ammo = maxClip(u);
    u.uses = kitStats(u)[2];
    u.barrier = perk(u, "guard") + (run.assist ? 3 : 0);
    u.ap += perk(u, "first") + (run.assist ? 1 : 0);
  }
  if (run.stage === 1) {
    const starts = [1, 1, 3, 3, 5, 5, 7, 7];
    people.slice(4).forEach((v, j) => {
      v.alarm = starts[j];
      v.waiting = v.alarm > 1;
    });
  }
  if (run.stage === 2) {
    for (const a of people.slice(4)) {
      a.waiting = false;
      a.alarm = 1;
    }
    Object.assign(people[8], {
      boss: true,
      hp: 45,
      maxHp: 45,
      pace: 6,
      w: 6,
      ammo: 99,
      pattern: 0,
    });
    names[10] = "Mantis";
    prepareLeap();
  }
}
function missionWon() {
  if (!run || !run.stage) return !living(false).length;
  return run.stage === 1 ? hacked && living(true).some(atExit) : !people[8].hp;
}
function finishMission(win) {
  const s = run.stage;
  if (run.lab) {
    popup(
      win ? "Testziel erreicht" : "Test beendet",
      "<p>" +
        missions[s][0] +
        " · " +
        turn +
        " Runden · Kartencode " +
        (run.code || "Original") +
        '</p><button id="retry">Test wiederholen</button><button id="adjust">Aufstellung bearbeiten</button>',
    );
    $("retry").onclick = launchMission;
    $("adjust").onclick = () => openLab(run.lab);
    dlg.lastChild.textContent = "Zur Rekrutierung";
    dlg.lastChild.onclick = () => openDraft(true);
    dlg.oncancel = (e) => e.preventDefault();
    return;
  }
  if (!win || s === 2) {
    popup(
      win ? "Green Venom · Sieg" : "Einsatz gescheitert",
      "<p>" +
        missions[s][0] +
        " · " +
        turn +
        " Runden · " +
        living(true).length +
        " von 4 Agenten aktiv</p><p>" +
        (win
          ? "Mantis ist gefallen. Der erste Sub-Agent des Syndikats ist besiegt."
          : "Dein Team bleibt am letzten Kontrollpunkt erhalten.") +
        '</p><button id="retry">Mission wiederholen</button>',
    );
    $("retry").onclick = launchMission;
    dlg.lastChild.textContent = "Zur Rekrutierung";
    dlg.lastChild.onclick = () => openDraft(true);
    dlg.oncancel = (e) => e.preventDefault();
    return;
  }
  run.van = true;
  run.rounds = turn;
  run.kills = people.length - 4 - living(false).length;
  run.loot = 2 - caches.length;
  run.picks = team.map(() => null);
  run.offers = team.map((a, i) => {
    const u = people[i];
    a.life = u.maxHp;
    return offerPerks(a);
  });
  checkpoint();
  showVan();
}
function showVan() {
  const n = run.stage + 1;
  dlg.oncancel = (e) => e.preventDefault();
  dlg.innerHTML = `<div id="van"><div class="dash"><small>GREEN VENOM &nbsp; / &nbsp; EINSATZVAN &nbsp; / &nbsp; 0${n} ABGESCHLOSSEN</small><h2>${missions[n - 1][0]} gesichert</h2>
 <div>${run.rounds} Runden &nbsp; · &nbsp; ${run.kills} Gegner besiegt &nbsp; · &nbsp; ${run.loot}/2 Kisten &nbsp; · &nbsp; <em>+100 EP pro Agent</em></div></div>
 <div class="briefLine">Stufe ${n + 1} erreicht · ${100 * n} EP. Wähle je einen Perk. Alle vier Agenten sind vollständig geheilt.</div>
 <div id="offerGrid"></div>
 <div class="briefLine"><em>0${n + 1} / ${missions[n][0]}</em> &nbsp; ${missions[n][1]}</div>
 <div class="briefFoot"><button id="backup">Spielstand exportieren</button><span id="saveState"></span><button id="travel">Weiter →</button></div></div>`;
  dlg.querySelector(".dash").append(cockpit());
  const refresh = () => {
    const ready = run.picks.filter((n) => n !== null).length;
    $("travel").disabled = ready !== 4;
    $("travel").textContent =
      ready === 4
        ? "Mission " + (n + 1) + " starten →"
        : ready + " / 4 gewählt";
    $("saveState").textContent = savedHere
      ? "Im Browser gespeichert"
      : "Für später bitte exportieren";
    dlg
      .querySelectorAll("[data-offer]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          run.picks[b.dataset.slot] === +b.dataset.offer,
        ),
      );
  };
  team.forEach((a, i) => {
    const row = document.createElement("div");
    row.className = "offerRow";
    row.innerHTML = `<div class="driver"><div>${a.name} · ${a.life}/${a.hp + (bonuses(a).hp || 0)} LP<small>${a.perks.map(perkName).join(" · ") || a.animal}</small></div></div>`;
    const portrait = canvas(88, 88);
    portrait.getContext("2d").drawImage(faces[a.kind], 0, 0, 88, 88);
    row.firstChild.prepend(portrait);
    run.offers[i].forEach((id, j) => {
      const b = document.createElement("button");
      b.dataset.slot = i;
      b.dataset.offer = id;
      b.innerHTML = `<small>${[a.animal, weapons[a.w], extras[a.kit][0]][j]}</small><b>${perkName(id)}</b><span>${skills[Math.floor(id / 3)][id % 3][1]}</span>`;
      b.onclick = () => {
        run.picks[i] = id;
        checkpoint();
        refresh();
        sfx(640, 0.16);
      };
      row.append(b);
    });
    $("offerGrid").append(row);
  });
  $("backup").onclick = saveFile;
  $("travel").onclick = () => {
    team.forEach((a, i) => {
      a.perks.push(run.picks[i]);
      a.life = a.hp + (bonuses(a).hp || 0);
    });
    run = {
      format: run.format,
      code: run.code,
      assist: run.assist,
      stage: n,
      van: false,
      squad: team,
    };
    dlg.oncancel = null;
    launchMission();
  };
  refresh();
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function perkName(id) {
  return skills[Math.floor(id / 3)][id % 3][0];
}
function interactable(u) {
  if (!run || !u?.hp || high(u)) return null;
  if (
    run.stage === 1 &&
    !hacked &&
    dist(u, consoleTile) <= 1 &&
    passage(u, consoleTile)
  )
    return consoleTile;
  return caches.find((f) => dist(u, f) <= 1 && passage(u, f));
}
function interact() {
  const u = people[selected],
    f = interactable(u);
  if (busy() || !f || !u.ap) return;
  cancelAim();
  if (f === consoleTile) {
    hacked = true;
    u.ap--;
  } else {
    caches = caches.filter((a) => a !== f);
    if (!perk(u, "loot")) u.ap--;
    else u.hp = min(u.maxHp, u.hp + 3);
    u.ammo = maxClip(u);
    if (extras[u.kit][2]) u.uses++;
    stock.frag++;
  }
  motion = {
    u,
    p: [],
    report:
      hacked && f === consoleTile
        ? "Daten kopiert · Fluchtzone erreichen"
        : "Vorräte · Magazin voll, +1 Splitter, +1 Geräteladung falls begrenzt",
  };
  playSample(4);
  resolve();
}
function objectiveHud() {
  const box = $("mission");
  box.hidden = !run;
  if (!run) return;
  const s = run.stage,
    u = people[selected],
    f = interactable(u),
    boss = people[8];
  $("location").firstChild.nodeValue =
    "0" +
    (s + 1) +
    (run.lab
      ? "  /  TESTMODUS"
      : run.assist
        ? "  /  PROBELAUF"
        : "  /  GREEN VENOM");
  $("location").querySelector("small").textContent =
    missions[s][0].toUpperCase();
  $("goal").textContent =
    s === 0
      ? "01  /  Hafen sichern · " + living(false).length + " Wachen"
      : s === 1
        ? hacked
          ? "02  /  Fluchtzone erreichen"
          : "02  /  RELAY · EG [H] · Hack 1 AP"
        : !exposed(boss)?"03  /  Mantis aufspüren":"03  /  Mantis  " + boss.hp + "/45 LP · " + bossPhase(boss);
  $("interact").hidden = !f;
  $("interact").disabled = busy() || !u.ap;
  $("interact").textContent =
    f === consoleTile
      ? "Hacken · 1 AP [X]"
      : "Kiste · " + (perk(u, "loot") ? 0 : 1) + " AP [X]";
}
function findObjective() {
  if (!run) return;
  const goal =
    run.stage === 1
      ? hacked
        ? exitTile
        : consoleTile
      : run.stage === 2
        ? (exposed(people[8])?people[8]:recon?.memory.get(people[8].i))
        : contacts()[0]||recon?.memory.values().next().value||recon?.sounds.values().next().value;
  if (goal === consoleTile) {
    groundView = true;
    $("level").classList.add("on");
  }
  if (goal) focusAgent(goal);else return tip("Kein Sichtkontakt · Erkunden oder Drohne einsetzen",2400);
  tip(
    run.stage === 1 && !hacked
      ? "Büro RELAY · Durch eine Tür eintreten und am Terminal X drücken."
      : run.stage === 1
        ? "Ein Agent in der türkisen Zone genügt."
        : missions[run.stage][1],
    3500,
  );
}
