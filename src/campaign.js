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
  saved = run.op ? operationJSON() : JSON.stringify(run);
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
    new Blob([run.op ? operationJSON() : JSON.stringify(run)], { type: "application/json" }),
  );
  link.download = "Green_Venom_" + (run.op?.hq?"HQ_":"Mission_") + ((run.op?.index??run.stage) + 1) + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
function resumeGame(text) {
  try {
    const data = JSON.parse(text);
    if(data?.format===4){
      run=restoreOperation(data);
      if(run.op.hq){phase="done";checkpoint();openHQ()}
      else launchMission();
      return;
    }
    if (
      ![1, 2, 3].includes(data?.format) ||
      ![0, 1, 2].includes(data.stage) ||
      !Array.isArray(data.squad) ||
      data.squad.length !== 4
    )
      throw Error();
    const taken=new Set();
    const squad = data.squad.map((a) => {
      if (
        ![a.kind, a.w, a.kit, a.life].every(Number.isInteger) ||
        !species[a.kind] ||
        !weapons[a.w] ||
        !extras[a.kit] ||
        a.life < 1 ||
        a.life > 50 ||
        !Array.isArray(a.perks) ||
        (data.format === 3
          ? a.perks.length !==
            1 + 2 * data.stage + (data.van && data.second ? 1 : 0)
          : a.perks.length !== data.stage + (data.format === 2 ? 1 : 0)) ||
        new Set(a.perks).size !== a.perks.length ||
        !a.perks.every(
          (n, j) =>
            skill(n) &&
            poolFor(a).includes(skillPool(n)) &&
            (data.format === 3
              ? optionsFor(
                  { perks: a.perks.slice(0, j) },
                  skillPool(n),
                ).includes(n)
              : n < 78),
        )
      )
        throw Error();
      return {
        ...species[a.kind],
        name:callsigns.includes(a.name)&&!taken.has(a.name)?(taken.add(a.name),a.name):rollName(taken),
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
                skill(n) &&
                skillPool(n) === poolFor(squad[i])[k] &&
                (data.format === 3
                  ? optionsFor(squad[i], skillPool(n)).includes(n)
                  : n < 78) &&
                !squad[i].perks.includes(n),
            ),
        ) ||
        !Array.isArray(data.picks) ||
        data.picks.length !== 4 ||
        !data.picks.every((n, i) => n === null || data.offers[i].includes(n))
      )
        throw Error();
    }
    // Fill only the missing ranks of a legacy checkpoint. Preserve every
    // earned perk, the current Van offer and any pending selection.
    if (data.format !== 3) {
      squad.forEach((a, i) => {
        const before = bonuses(a).hp || 0;
        while (a.perks.length < 1 + 2 * data.stage) {
          const pool = poolFor(a)
            .flatMap((k) => optionsFor(a, k))
            .filter((id) => !van || !data.offers[i].includes(id));
          a.perks.push(pool[Math.floor(Math.random() * pool.length)]);
        }
        a.life += (bonuses(a).hp || 0) - before;
      });
    }
    run = {
      format: 3,
      second: data.format === 3 && !!data.second && van,
      code:
        Number.isInteger(data.code) && data.code > 0 && data.code <= 999999
          ? data.code
          : 0,
      area: ["dock","park","hall"].includes(data.area)?data.area:null,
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
    '<div id="storage"><span id="saveNote">Automatische Sicherung beim Start und zwischen Einsätzen</span><button id="loadGame">Fortsetzen</button><button id="importGame">Datei laden</button><input id="readGame" type="file" accept=".json" hidden></div>',
  );
  $("loadGame").disabled = !readSave();
  $("loadGame").onclick = () => resumeGame(readSave());
  $("importGame").onclick = () => $("readGame").click();
  $("readGame").onchange = async (e) => {
    const f = e.target.files[0];
    if (f) resumeGame(f.size < 50000 ? await f.text() : "");
  };
}
function offerPerks(a, previous = null) {
  return poolFor(a).map((k) => {
    const available = optionsFor(a, k);
    const fresh = available.filter(
      (id) => !Array.isArray(previous) || !previous.includes(id),
    );
    const candidates = fresh.length ? fresh : available;
    return candidates[Math.floor(Math.random() * candidates.length)];
  });
}
function beginRun(
  roster,
  assist = false,
  picks = roster.map((a) => offerPerks(a)[0]),
  stage = 0,
  area = null,
  code = newCode(),
) {
  run = {
    format: 3,
    code,
    area: area==="random"?["dock","hall","park"][code%3]:area,
    assist,
    stage,
    van: false,
    squad: roster.map((a, i) => {
      const agent = { ...a, perks: [picks[i]] };
      for (let j = 0; j < stage * 2; j++)
        agent.perks.push(offerPerks(agent)[Math.floor(Math.random() * 3)]);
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
  caches = (pier.supplies || missions[run.stage][2]).map(([x, y]) => ({ x, y }));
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
  if(run.op)applyThreat();
}
function missionWon() {
  if(run?.op)return operationWon();
  if (!run || !run.stage) return !living(false).length;
  return run.stage === 1 ? hacked && living(true).some(atExit) : !people[8].hp;
}
function finishMission(win) {
  if(run.op)return concludeOperation(win);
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
  run.second = false;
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
  const n = run.stage + 1,
    level = team[0].perks.length + 1,
    more = !run.second;
  dlg.oncancel = (e) => e.preventDefault();
  dlg.innerHTML = `<div id="van"><div class="dash"><small>GREEN VENOM &nbsp; / &nbsp; EINSATZVAN &nbsp; / &nbsp; 0${n} ABGESCHLOSSEN</small><h2>${missions[n - 1][0]} gesichert</h2>
 <div>${run.rounds} ${run.rounds === 1 ? "Runde" : "Runden"} &nbsp; · &nbsp; ${run.kills} Gegner besiegt &nbsp; · &nbsp; ${run.loot}/2 Kisten &nbsp; · &nbsp; <em>+200 EP pro Agent</em></div></div>
 <div class="briefLine"><em>STUFE ${level} / 5</em> &nbsp; ${more ? "Aufstieg 1 von 2" : "Aufstieg 2 von 2"} · Wähle je Agent einen Perk. Alle Agenten sind geheilt.
 <div class="rankSteps">${ranks.map((r, j) => '<span class="' + (j + 1 === level ? "current" : j + 1 < level ? "past" : "") + '">' + (j + 1) + " · " + r[0] + "</span>").join("")}</div></div>
 <div id="offerGrid"></div>
 <div class="briefLine"><em>0${n + 1} / ${missions[n][0]}</em> &nbsp; ${missions[n][1]}</div>
 <div class="briefFoot"><button id="backup">Spielstand exportieren</button><span id="saveState"></span><button id="travel">Weiter →</button></div></div>`;
  dlg.querySelector(".dash").append(cockpit());
  const refresh = () => {
    const ready = run.picks.filter((n) => n !== null).length;
    $("travel").disabled = ready !== 4;
    $("travel").textContent =
      ready === 4
        ? more
          ? "Weiter zu Stufe " + (level + 1) + " →"
          : "Mission " + (n + 1) + " starten →"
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
      b.innerHTML = `<small>${[a.animal, weapons[a.w], extras[a.kit][0]][j]} · ${ranks[level - 1][j]}</small><b>${perkName(id)}</b><span>${skill(id)[1]}</span>`;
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
    if (more) {
      run.second = true;
      run.picks = team.map(() => null);
      run.offers = team.map((a, i) => offerPerks(a, run.offers[i]));
      checkpoint();
      return showVan();
    }
    run = {
      format: run.format,
      code: run.code,
      area: run.area,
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
  return skill(id)[0];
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
    if(run.op)u.fieldXP=(u.fieldXP||0)+15;
    u.ap--;
  } else {
    caches = caches.filter((a) => a !== f);
    if (!perk(u, "loot")) u.ap--;
    else u.hp = min(u.maxHp, u.hp + 3);
    u.ammo = maxClip(u);
    if (extras[u.kit][2]) u.uses++;
    stock.frag++;
    if(run.op){
      (u.drops??=[]).push(f.gearDrop);
      u.salvageCredits=(u.salvageCredits||0)+f.credits;
      u.salvageParts=(u.salvageParts||0)+f.parts;
      u.fieldXP=(u.fieldXP||0)+12;
    }
  }
  motion = {
    u,
    p: [],
    report:
      hacked && f === consoleTile
        ? ("Daten kopiert · Fluchtzone erreichen"+(run.op?" · +15 EP":""))
        : run.op ? salvageItems[f.gearDrop][0]+" · +"+f.credits+" Cr · +"+f.parts+" Teile · +12 EP · Munition & Granate"
        : "Vorräte · Magazin voll, +1 Splitter, +1 Geräteladung falls begrenzt",
  };
  playSample(4);
  resolve();
}
function objectiveHud() {
  const box = $("mission");
  box.hidden = !run;
  $("goal").title="Ziel zeigen";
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
    (areaNames[pier.area]||missions[s][0]).toUpperCase();
  $("goal").textContent =
    s === 0
      ? "01  /  " + (areaNames[pier.area]||"Hafen") + " sichern · " + living(false).length + (living(false).length===1?" Wache":" Wachen")
      : s === 1
        ? hacked
          ? "02  /  Fluchtzone erreichen"
          : "02  /  RELAY · EG [H] · Hack 1 AP"
        : !exposed(boss)
          ? "03  /  Mantis aufspüren"
          : "03  /  Mantis  " + boss.hp + "/45 LP · " + bossPhase(boss);
  if(run.op){
    const job=currentJob();
    $("location").firstChild.nodeValue="0"+(job.index+1)+" / "+areaNames[job.area].toUpperCase();
    $("location").querySelector("small").textContent=contractTitles[job.type]+" · Gefahr "+(job.index+1)+"/6";
    $("goal").textContent=operationGoal();
    $("goal").title=contractGoals[job.type]+" · "+(2-caches.length)+"/2 Kisten · W für Beute und Team";
  }
  $("interact").hidden = !f;
  $("interact").disabled = busy() || !u.ap;
  $("interact").textContent =
    f === consoleTile
      ? "Hacken · 1 AP [X]"
      : "Kiste · " + (perk(u, "loot") ? 0 : 1) + " AP [X]";
}
function findObjective() {
  if (!run) return;
  const job=run.op&&currentJob();
  const goal =
    job?.type==="cargo"?caches.slice().sort((a,b)=>dist(people[selected],a)-dist(people[selected],b))[0]:
    job?.type==="hunt"?living(false).find(v=>v.officer&&exposed(v))||living(false).filter(v=>v.officer).map(v=>recon?.memory.get(v.i)).find(Boolean):
    run.stage === 1
      ? hacked
        ? exitTile
        : consoleTile
      : run.stage === 2
        ? exposed(people[8])
          ? people[8]
          : recon?.memory.get(people[8].i)
        : contacts()[0] ||
          recon?.memory.values().next().value ||
          recon?.sounds.values().next().value;
  if (goal === consoleTile) {
    groundView = true;
    $("level").classList.add("on");
  }
  if (goal) focusAgent(goal);
  else return tip("Kein Sichtkontakt · Erkunden oder Drohne einsetzen", 2400);
  tip(
    run.stage === 1 && !hacked
      ? "Büro RELAY · Durch eine Tür eintreten und am Terminal X drücken."
      : run.stage === 1
        ? "Ein Agent in der türkisen Zone genügt."
        : job?contractGoals[job.type]:missions[run.stage][1],
    3500,
  );
}
