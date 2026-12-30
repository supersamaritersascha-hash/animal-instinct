// Species and loadouts are sampled separately. Player slots never encode faction art.
const classicMap = { size: 12, ...pier };

const species = [
  ["Nashorn", 13, 4, "Ansturm", "Ziel höchstens 3 Felder entfernt"],
  ["Hai", 10, 5, "Blutspur", "Ziel bereits verwundet"],
  ["Nilpferd", 15, 4, "Trotz", "Selbst verwundet"],
  ["Krokodil", 11, 4, "Hinterhalt", "Neben einer Deckung"],
  ["Ratte", 8, 6, "Ausguck", "Auf einer erhöhten Position"],
  ["Wiesel", 9, 5, "Flanke", "Ziel ohne wirksame Deckung"],
  ["Keiler", 14, 4, "Auftakt", "Angriff mit mindestens 2 AP begonnen"],
  ["Wolf", 11, 5, "Rudel", "Verbündeter im Umkreis von 3 Feldern"],
  ["Hahn",10,5,"Visier","Ziel markiert oder gepanzert"],
  ["Ente",12,4,"Kalter Rauch","Ziel höchstens 4 Felder entfernt"],
].map(([animal, hp, pace, trait, trigger], kind) => ({
  animal,
  hp,
  pace,
  trait,
  trigger,
  kind,
}));
const roles = [
  "Brecher",
  "Klinge",
  "Stürmer",
  "Schütze",
  "Adlerauge",
  "Anker",
  "Jäger",
  "Artillerist",
  "Phantom",
  "Brandstifter",
];
const modifiers = [
  "Zugriff",
  "Duell",
  "Nahkampf",
  "Sanität",
  "Aufklärung",
  "Schutz",
  "Sabotage",
  "Kontrolle",
];
function recruit(locked = []) {
  const available = (n) => Array.from({ length: n }, (_, i) => i);
  const draw = (pool) =>
    pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  const pool = (key) =>
    available({ kind: species.length, w: 10, kit: 8 }[key]).filter(
      (i) => !locked.some((a) => a && a[key] === i),
    );
  const taken=new Set(locked.filter(Boolean).map(a=>a.name));
  const kinds = pool("kind"),
    guns = pool("w"),
    kits = pool("kit");
  return [0, 1, 2, 3].map((i) => {
    if (locked[i]) return locked[i];
    const w = draw(guns),
      kit = draw(kits);
    return {
      ...species[draw(kinds)],
      name:rollName(taken),
      w,
      kit,
      role: roles[w] + " · " + modifiers[kit],
    };
  });
}
function deploy(roster, free = false, campaign = false) {
  if (!campaign) run = null;
  dlg.oncancel = null;
  team = roster;
  Object.assign(
    pier,
    { rails: [], buildings: [], theme: null, foes: null, area:null, tiles:null, blocks:null, supplies:null, deckCells:null,hullRows:null,shipRails:null },
    team
      ? variant(run?.stage || 0, run ? run.code : newCode(), run?.lab?.foes, run?.area)
      : classicMap,
  );
  const usedNames=new Set();
  names.splice(0, 4, ...(team ? team.map((a) => a.name) : Array.from({length:4},()=>rollName(usedNames))));
  names[10] = "Fliege II";
  names[11] = "Wespe II";
  names[12] = "Panzerbiene II";
  names[13] = "Spinne II";
  loadout = team ? team.map((a) => [a.w, a.kit]) : startingGear();
  props = [];
  originalProps = null;
  seed = 59;
  rebuildRoofs();
  floor();
  reset(free);
}
function openDraft(initial = false, inspect = false) {
  let roster = inspect ? team : recruit();
  const choices = new WeakMap();
  function updateStart() {
    const count = roster.filter((a) => choices.get(a)?.pick != null).length;
    $("campaign").disabled = count !== 4;
    $("campaign").textContent =
      count === 4 ? "Kampagne starten →" : "Startperks · " + count + " / 4";
  }
  const locked = [false, false, false, false];
  dlg.innerHTML = `<div id="brief">
    <div class="briefTop"><div><small>ANIMAL INSTINCT &nbsp; / &nbsp; GREEN VENOM</small>
    <h2>${inspect ? "Dein Einsatzteam" : "Rekrutierung"}</h2></div>
    <div class="briefMap"><em>${inspect && !run?.op?3:6} EINSÄTZE</em> &nbsp; / &nbsp; 5 STUFEN</div>
    ${inspect ? "" : '<button id="openLab">⚙ Testmodus</button><button id="shipLab">⚓ Schiffsdeck testen</button>'}
    ${initial ? "" : '<button id="leaveDraft" aria-label="Zurück">✕</button>'}</div>
    <div class="briefLine">${!inspect?'<em>MR. PIBBLES</em> &nbsp; Ihr seid meine Auswahl für Operation Green Venom. Unser erstes Ziel: Mantis, eine Fürstin des Syndikats.</div><div class="briefLine">':""}${inspect && run ? (run.lab ? "Testmodus" : run.op?"Einsatz "+(run.op.index+1)+" / 6":"Stufe " + team[0].perks.length + " / 5") + " · " + (run.op?contractGoals[currentJob().type]:missions[run.stage][1]) : "Stufe 1 · Wähle je Agent einen Startperk. ✦ Aktive Fähigkeit · einmal je Einsatz mit T. Zeige auf einen Perk für Details."}</div>
    <div id="recruits"></div>
    <div class="briefLine"><em>${inspect && run ? "AUFTRAG" : "NACHTSCHICHT"}</em> &nbsp; ${inspect && run ? "Z zeigt das Ziel. X öffnet Vorräte oder hackt das Terminal auf dem eigenen oder einem direkt angrenzenden Feld. Der Spielstand enthält den Missionsbeginn." : "Schalte sechs Wachen aus. Nähe, Beschuss oder Markierung alarmieren die Reserve vorzeitig. X öffnet Vorräte für 1 AP."}</div>
    <div class="briefFoot">
    ${
      inspect
        ? '<button id="redraft">Neues Team planen</button><button id="backTeam">Zurück zum Einsatz</button>'
        : '<button id="classic">Pier 09 · 12 × 12</button><button id="practice">Training</button><button id="roll">⟳ Neu würfeln</button><button id="deploy">Einzelgefecht</button><button id="campaign">Kampagne starten →</button>'
    }
    </div></div>`;
  function paint() {
    $("recruits").replaceChildren();
    roster.forEach((a, i) => {
      const card = document.createElement("article");
      const bonus = [0, 1, 7, 9].includes(a.w)
        ? "+1 Schaden"
        : "+10 % Trefferchance";
      card.innerHTML = `<div class="mug"><small>0${i + 1} / ${a.animal}</small><b>${a.name}</b></div>
        <div class="role">${a.role}</div>
        <div class="stats">${a.hp} LP &nbsp; / &nbsp; ${a.pace} Felder pro AP</div>
        <div class="item" title="${info[a.w]}">${weapons[a.w]}</div>
        <div class="item" title="${extras[a.kit][3]}">${extras[a.kit][0]}</div>
        <div class="trait"><strong>${a.trait} · ${bonus}</strong>${a.trigger}</div>`;
      const mug = canvas(180, 180);
      mug.getContext("2d").drawImage(faces[a.kind], 0, 0);
      card.firstChild.prepend(mug);
      card
        .querySelectorAll(".item")
        .forEach((el, k) => el.prepend(gearImage(k ? a.kit : a.w, !!k)));
      if (!inspect) {
        const keep = document.createElement("button");
        keep.setAttribute("aria-pressed", locked[i]);
        keep.textContent = locked[i] ? "✓ Fixiert" : "Fixieren";
        keep.onclick = () => {
          locked[i] = !locked[i];
          paint();
        };
        keep.className = "keep";
        card.append(keep);
        if (!choices.has(a)) {
          const ids=offerPerks(a);
          if(i<2)ids[0]=182+a.kind;
          choices.set(a,{ids,pick:null});
        }
        const choice = choices.get(a);
        const box = document.createElement("div");
        box.className = "starters";
        box.setAttribute("role", "group");
        box.setAttribute("aria-label", "Startperk für " + a.name);
        choice.ids.forEach((id, j) => {
          const b = document.createElement("button");
          const source = [a.animal, weapons[a.w], extras[a.kit][0]][j];
          b.dataset.starter = id;
          b.classList.toggle("activeSkill",isPower(id));
          b.setAttribute("aria-label",source+" · "+perkName(id)+" · "+skill(id)[1]);
          b.onpointerenter=()=>{if(audio)sfx(510,.04,.027,.1)};
          b.setAttribute("aria-pressed", choice.pick === id);
          b.innerHTML =
            "<b>" +
            perkName(id) +
            "</b><small>" +
            source +
            "</small><span>" +
            skill(id)[1] +
            "</span>";
          b.onclick = () => {
            choice.pick = id;
            for (const other of box.children)
              other.setAttribute("aria-pressed", other === b);
            updateStart();
            sfx(640, 0.1);
          };
          box.append(b);
        });
        card.append(box);
      }
      $("recruits").append(card);
    });
    if (!inspect) {
      $("roll").disabled = locked.every(Boolean);
      updateStart();
    }
  }
  paint();
  dlg.oncancel = initial ? (e) => e.preventDefault() : null;
  if (!initial) $("leaveDraft").onclick = () => dlg.close();
  if (inspect && run) {
    if (!run.lab) careerView();
    if(run.op){
      const loot=people.slice(0,4).flatMap(u=>u.drops||[]).map(id=>salvageItems[id][0]);
      const money=people.slice(0,4).reduce((s,u)=>s+(u.salvageCredits||0),0);
      const parts=people.slice(0,4).reduce((s,u)=>s+(u.salvageParts||0),0);
      $("recruits").nextElementSibling.textContent="Beute "+loot.length+"/2 · "+(loot.length?loot.join(" + ")+" · "+money+" Cr · "+parts+" Bauteile":"Kisten mit X öffnen")+" · Auftrag +"+currentJob().pay+" Cr und 1 Bauteil";
      $("redraft").hidden=true;
      dlg.querySelectorAll("article").forEach((el,i)=>{
        const a=team[i];
        el.querySelector(".stats").textContent="Stufe "+a.perks.length+" · "+a.xp+" EP · "+maxLife(a)+" LP";
        const u=people[i];
        const state=!u.hp?(u.revived?"Gefallen":"K. o. · Mit J retten!"):u.revived?"Verletzt · setzt einmal aus":"Einsatzbereit";
        el.querySelector(".stats").insertAdjacentHTML("afterend",'<div class="fieldState '+(!u.hp?"danger":u.revived?"injury":"")+'">'+state+(u.hp&&u.fieldXP?" · +"+u.fieldXP+" EP":"")+'</div>');
        el.querySelector(".trait").insertAdjacentHTML("afterend",'<div class="trait">'+(a.upgrades.map(id=>upgradeList(a)[id][0]).concat(a.module===undefined?[]:[salvageItems[a.module][0]]).join(" · ")||"Standardausrüstung")+'</div>');
      });
    }
    $("redraft").insertAdjacentHTML(
      "afterend",
      '<button id="backup">Missionsstart exportieren</button>',
    );
    if (run.lab) {
      $("backup").textContent = "Testmodus bearbeiten";
      $("backup").onclick = () => openLab(run.lab);
    } else $("backup").onclick = saveFile;
    dlg.querySelector(".briefLine").textContent +=
      " · Kartencode " + (run.code || "Original");
    dlg.querySelectorAll("article").forEach((el, i) =>
      team[i].perks.forEach((id, j) => {
        const node = document.createElement("div");
        node.className = "trait learned";
        const branch = poolFor(team[i]).indexOf(skillPool(id));
        const label = [
          team[i].animal,
          weapons[team[i].w],
          extras[team[i].kit][0],
        ][branch];
        node.innerHTML =
          "<small>" +
          (run.lab ? "" : j + 1 + " · " + ranks[j][branch] + " / ") +
          label +
          "</small><strong>" +
          perkName(id) +
          "</strong>" +
          skill(id)[1];
        el.append(node);
      }),
    );
  }
  if (inspect) {
    $("backTeam").onclick = () => dlg.close();
    $("redraft").onclick = () => openDraft();
  } else {
    $("roll").onclick = () => {
      roster = recruit(roster.map((a, i) => locked[i] && a));
      paint();
      sfx(420, 0.09);
    };
    dlg
      .querySelector(".briefFoot")
      .insertAdjacentHTML(
        "beforebegin",
        '<label class="trial"><input type="checkbox" id="assist"> Probelauf · 3 AP pro Runde und 3 Schildpunkte in Runde 1</label>',
      );
    const missionLine = $("recruits").nextElementSibling;
    missionLine.innerHTML =
      '<div class="startRow"><select id="startMission" aria-label="Startmission"><option value="-1">Söldnerkampagne · 6 Einsätze</option>' +
      missions
        .map(
          ([name], i) =>
            '<option value="' +
            i +
            '">Klassisch · 0' +
            (i + 1) +
            " / " +
            name +
            "</option>",
        )
        .join("") +
      '</select><select id="area" aria-label="Erstes Einsatzgebiet"><option value="random">Zufälliges Gebiet</option><option value="dock">Hafen</option><option value="hall">Lagerhalle</option><option value="park">Park</option></select><label>Kartencode <input id="mapCode" type="number" min="1" max="999999" placeholder="Zufall"></label><span id="startHint"></span></div>';
    const stage = $("startMission");
    stage.onchange = () => {
      $("area").hidden=+stage.value>0;
      dlg.querySelector(".briefMap em").textContent=+stage.value<0?"6 EINSÄTZE":"3 EINSÄTZE";
      if(+stage.value<0){
        $("startHint").textContent="EP · Beute · Hauptquartier · Permadeath. Mit J retten, danach ein Einsatz Pause.";
        return;
      }
      $("startHint").textContent =
        missions[+stage.value][1] +
        (+stage.value ? " · Frühere Aufstiegsperks werden ausgelost." : "");
    };
    stage.onchange();
    $("openLab").onclick = () =>
      openLab({
        stage: max(0,+stage.value),
        area:$("area").value,
        code:$("mapCode").validity.valid&&+$("mapCode").value||newCode(),
        assist: $("assist").checked,
        squad: roster.map((a) => ({
          ...a,
          perks: [choices.get(a).pick ?? choices.get(a).ids[0]],
        })),
      });
    $("shipLab").onclick=()=>openLab({
      stage:0,area:"ship",code:$("mapCode").validity.valid&&+$("mapCode").value||newCode(),
      assist:$("assist").checked,squad:roster.map(a=>({...a,perks:[choices.get(a).pick??choices.get(a).ids[0]]}))
    });
    storageControls($("brief"));
    $("campaign").onclick = () => {
      if(!$("mapCode").reportValidity())return;
      if(+stage.value===-1)return beginOperation(roster,$("assist").checked,roster.map(a=>choices.get(a).pick),$("area").value,+$("mapCode").value||newCode());
      beginRun(
        roster,
        $("assist").checked,
        roster.map((a) => choices.get(a).pick),
        +stage.value,
        $("area").value,
        $("mapCode").validity.valid && +$("mapCode").value || newCode(),
      );
    };
    if (readSave())
      $("saveNote").textContent =
        "Eine neue Kampagne ersetzt den gespeicherten Kontrollpunkt.";
    $("deploy").onclick = () => deploy(roster);
    $("classic").onclick = () => deploy(null);
    $("practice").onclick = () => deploy(null, true);
    if (!initial) {
      $("deploy").textContent = "Einzelgefecht";
      dlg.querySelector(".briefLine").textContent =
        "Ein Neustart beendet das Gefecht. Eine neue Kampagne ersetzt deinen Kontrollpunkt. Mit ✕ kehrst du zurück.";
    }
  }
  dlg.onclose = () => {
    if (dlg.open) return;
    dlg.oncancel = null;
    dlg.onclose = null;
  };
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}

// A career overview displays the choices that were made without rolling any
// future offers. Viewing a different agent never changes the active unit.
function careerView() {
  const toggle = document.createElement("button"),
    box = document.createElement("div");
  toggle.id = "careerToggle";
  box.id = "career";
  box.hidden = true;
  $("recruits").before(box);
  toggle.textContent = "Entwicklung";
  $("leaveDraft").before(toggle);
  const tabs = document.createElement("div"),
    table = document.createElement("table");
  box.append(tabs, table);
  function show(slot) {
    const a = team[slot];
    Array.from(tabs.children).forEach((b, i) =>
      b.setAttribute("aria-pressed", i === slot),
    );
    const head = table.createTHead();
    const tr = head.insertRow();
    for (const text of ["Stufe", a.animal, weapons[a.w], extras[a.kit][0]]) {
      const th = document.createElement("th");
      th.textContent = text;
      tr.append(th);
    }
    const body = table.createTBody();
    ranks.forEach((titles, n) => {
      const row = body.insertRow(),
        id = a.perks[n];
      row.insertCell().textContent = n + 1;
      titles.forEach((title, j) => {
        const cell = row.insertCell();
        const picked = id != null && skillPool(id) === poolFor(a)[j];
        cell.className = picked ? "chosen" : id == null ? "future" : "";
        cell.innerHTML =
          "<small>" +
          title +
          "</small>" +
          (picked
            ? "<b>✓ " + perkName(id) + "</b>" + skill(id)[1]
            : id == null
              ? n === 4
                ? "1 von 2 Finalperks"
                : "Zufallsangebot"
              : "—");
      });
    });
  }
  team.forEach((a, i) => {
    const b = document.createElement("button"),
      portrait = canvas(64, 64);
    portrait.getContext("2d").drawImage(faces[a.kind], 0, 0, 64, 64);
    b.append(portrait, a.name);
    b.onclick = () => {
      table.replaceChildren();
      show(i);
    };
    tabs.append(b);
  });
  show(selected);
  toggle.onclick = () => {
    $("recruits").hidden = !$("recruits").hidden;
    box.hidden = !box.hidden;
    toggle.textContent = box.hidden ? "Entwicklung" : "Teamansicht";
    dlg.scrollTop = 0;
  };
}
