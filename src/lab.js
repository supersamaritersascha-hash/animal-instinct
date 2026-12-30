// Configuration is copied, never applied to a live squad or written to the campaign slot.
function openLab(source) {
  const config = structuredClone(source);
  let active = 0;
  const prior = dlg.firstElementChild,
    wasDraft = prior?.id === "brief" && !!$("openLab");
  const cancel = dlg.oncancel;
  if (wasDraft) prior.remove();
  dlg.innerHTML = `<div id="lab">
 <div class="labHead"><div><small>GREEN VENOM &nbsp; / &nbsp; EINZELTEST</small><h2>Testmodus</h2></div>
 <label>Mission<select id="labStage"></select></label>
 <label id="labRegion">Gebiet<select id="labArea"><option value="random">Zufall</option><option value="dock">Hafen</option><option value="hall">Lagerhalle</option><option value="park">Park</option><option value="ship">Schiffsdeck · Maritimer Prototyp</option></select></label>
 <label title="0 = ursprüngliche Karte">Kartencode<input type="number" id="labCode" min="0" max="999999" step="1" value="${config.code}"></label>
 <button id="labShuffle">⟳ Neue Variante</button></div>
 <div class="labColumns"><div><div class="labTitle">01 &nbsp; Einsatzteam <button id="labCrew">Hahn &amp; Ente testen</button></div>
 <div id="labAgents"></div><div id="labLoad"></div>
 <div class="labTitle">02 &nbsp; Perks <small id="labCount"></small></div>
 <div id="labPerks"></div></div>
 <div><div class="labTitle">03 &nbsp; Gegner <small id="labAlarm"></small></div>
 <div id="labFoes"></div>
 <div id="labReport"><canvas id="labMap" width="216" height="216"></canvas>
 <div><b id="labName"></b><div id="labGoal"></div><div class="labLegend"><span>● Team</span> <em>● Gegner</em> <strong>◆ Ziel</strong></div></div></div></div></div>
 <div class="labEnd"><button id="labBack">← Zurück</button><label><input id="labFog" type="checkbox"> Kriegsnebel</label><label><input id="labAssist" type="checkbox"> Probelauf · 3 AP und Startschutz</label><small>Kein Überschreiben des Spielstands</small><button id="labStart">Test starten →</button></div></div>`;
  const select = (el, items, value, change) => {
    el.replaceChildren();
    for (const [id, title] of items) el.add(new Option(title, id));
    el.value = value;
    el.onchange = () => change(+el.value);
  };
  const menu = (host, title, items, value, change) => {
    const label = document.createElement("label");
    label.textContent = title;
    const el = document.createElement("select");
    el.ariaLabel = title;
    label.append(el);
    host.append(label);
    select(el, items, value, change);
  };
  function agents() {
    $("labAgents").replaceChildren();
    config.squad.forEach((a, i) => {
      const btn = document.createElement("button"),
        portrait = canvas(88, 88);
      portrait.getContext("2d").drawImage(faces[a.kind], 0, 0, 88, 88);
      btn.innerHTML = `<b>0${i + 1} · ${a.name}</b><small>${weapons[a.w]}</small>`;
      btn.prepend(portrait);
      btn.setAttribute("aria-pressed", i === active);
      btn.onclick = () => {
        active = i;
        agents();
      };
      $("labAgents").append(btn);
    });
    const a = config.squad[active],
      load = $("labLoad");
    load.replaceChildren();
    const change = (key, id) => {
      if (key === "kind") Object.assign(a, species[id], {name:a.name});
      else a[key] = id;
      a.role = roles[a.w] + " · " + modifiers[a.kit];
      a.perks = a.perks.filter((id) => poolFor(a).includes(skillPool(id)));
      agents();
    };
    menu(
      load,
      "Spezies",
      species.map((a) => [a.kind, a.animal]),
      a.kind,
      (id) => change("kind", id),
    );
    menu(
      load,
      "Primärwaffe",
      weapons.map((w, i) => [i, w]),
      a.w,
      (id) => change("w", id),
    );
    menu(
      load,
      "Zusatzgerät",
      extras.map(([name], i) => [i, name]),
      a.kit,
      (id) => change("kit", id),
    );
    perks();
  }
  function perks() {
    const a = config.squad[active];
    $("labCount").textContent =
      a.perks.length + " / 5 · " + (a.hp + (bonuses(a).hp || 0)) + " LP";
    $("labPerks").replaceChildren();
    for (let j = 0; j < 8; j++)
      poolFor(a).forEach((pool, branch) => {
        if(j===7&&branch===2)return;
        const id = j===7?(branch===0?182+a.kind:206+a.w):branchIds(pool)[j],
          [name, desc] = skill(id),
          chosen = a.perks.includes(id),
          btn = document.createElement("button");
        btn.setAttribute("aria-pressed", chosen);
        btn.disabled = !chosen && a.perks.length >= 5;
        btn.innerHTML = `<small>${j===7 ? (branch===0?"✦ T · ":"◆ ") : j >= 5 ? "★ " : ""}${[a.animal, weapons[a.w], extras[a.kit][0]][branch]}</small><b>${chosen ? "✓ " : ""}${name}</b><small>${desc}</small>`;
        btn.onclick = () => {
          a.perks = chosen
            ? a.perks.filter((k) => k !== id)
            : a.perks.concat(id);
          perks();
        };
        $("labPerks").append(btn);
      });
  }
  function region(){
    if(!config.code&&config.area!="ship")return null;
    return config.area==="random"?["dock","hall","park"][config.code%3]:config.area;
  }
  config.area??="random";
  $("labArea").value=config.area;
  $("labArea").onchange=()=>{
    config.area=$("labArea").value;
    if(config.area==="ship"&&!config.code)config.code=+$("labCode").value||newCode();
    $("labCode").value=config.code;
    opposition(true);
  };
  function opposition(randomize = false) {
    $("labRegion").hidden=config.stage!==0;
    if(config.stage===0&&config.area==="ship"&&!config.code){config.code=1;$("labCode").value=1}
    const stage = config.stage,
      map = variant(stage, config.code, randomize ? null : config.foes,region());
    config.foes = map.foes;
    const host = $("labFoes");
    host.replaceChildren();
    $("labAlarm").textContent =
      stage === 2 ? "Mantis + 4 Käfer · Alarm" : "Wachgruppen";
    config.foes.forEach((f, i) => {
      const row = document.createElement("div");
      row.innerHTML = "<b>0" + (i + 1) + "</b>";
      host.append(row);
      menu(
        row,
        "Gegner " + (i + 1),
        enemyLabels
          .map((s, i) => [i + 4, s])
          .filter(([k]) => stage !== 2 || (k >= 8 && k<=10)),
        f.kind,
        (id) => {
          f.kind = id;
          f.w = enemyArms[id - 4];
          opposition();
        },
      );
      menu(
        row,
        "Waffe " + (i + 1),
        naturalArms[f.kind]?[[0,naturalArms[f.kind]]]:(f.kind>=14&&f.kind<=16?[0,1,2,3,4,5,6,7,8,9]:[0, 1, 2, 3, 4, 5, 6, 8]).map((w) => [w, weapons[w]]),
        f.w,
        (w) => (f.w = w),
      );
    });
    $("labName").textContent =
      (areaNames[map.area]||missions[stage][0]) + " · " + map.size + " × " + map.size;
    $("labGoal").textContent = missions[stage][1];
    const g = $("labMap").getContext("2d"),
      n = 216 / map.size;
    g.fillStyle = "#071422";
    g.fillRect(0, 0, 216, 216);
    if(map.deckCells)for(let x=0;x<map.size;x++)for(let y=0;y<map.size;y++)if(map.deckCells[x*map.size+y]){
      g.fillStyle="#69818a";g.fillRect(x*n,y*n,n-.25,n-.25);
    }
    for (const r of map.buildings) {
      g.fillStyle = "#244059";
      g.fillRect(r.x * n, r.y * n, r.w * n, r.d * n);
    }
    for (const [x, y, t, w = 1, d = 1] of map.cargo) {
      g.fillStyle =
        t === 4
          ? "#c66951"
          : t === 3
            ? "#977857"
            : t <= 2
              ? "#396881"
              : "#425571";
      g.fillRect(x * n, y * n, n * w - 1, n * d - 1);
    }
    map.units.forEach(([x, y], j) => {
      g.beginPath();
      g.arc((x + 0.5) * n, (y + 0.5) * n, n * 0.51, 0, 2 * PI);
      g.fillStyle = j < 4 ? cyan : red;
      g.fill();
    });
    const goal =
      stage === 2
        ? map.units[8]
        : stage === 1
          ? [consoleTile.x, consoleTile.y]
          : null;
    $("lab").querySelector("strong").hidden = !goal;
    if (goal) {
      g.save();
      g.translate((goal[0] + 0.5) * n, (goal[1] + 0.5) * n);
      g.rotate(PI / 4);
      g.fillStyle = yellow;
      g.fillRect(-5, -5, 10, 10);
      g.restore();
    }
  }
  select(
    $("labStage"),
    missions.map(([s], i) => [i, s]),
    config.stage,
    (i) => {
      config.stage = i;
      opposition(true);
    },
  );
  const code = $("labCode");
  code.required = true;
  code.oninput = () => {
    $("labStart").disabled = !code.validity.valid;
    if (code.validity.valid) {
      config.code = +code.value;
      opposition(true);
    }
  };
  $("labCrew").onclick = () => {
    $("labStage").value = config.stage = 0;
    $("labArea").value = config.area = "dock";
    code.value = config.code = 110;
    $("labStart").disabled = false;
    $("labFog").checked = false;
    const preset = [[8,3,4],[9,2,3],[0,0,5],[1,1,1]];
    preset.forEach(([kind,w,kit],i) => {
      Object.assign(config.squad[i], species[kind], {
        w, kit, role:roles[w]+" · "+modifiers[kit], perks:[182+kind,206+w],
      });
    });
    config.foes = [11,12,13,4,5,6].map(kind=>({kind,w:enemyArms[kind-4]}));
    active=0;
    agents();
    opposition();
  };
  $("labShuffle").onclick = () => {
    code.value = newCode();
    code.oninput();
  };
  $("labFog").checked = config.fog !== false;
  $("labAssist").checked = config.assist;
  $("labStart").onclick = () => {
    config.fog = $("labFog").checked;
    config.assist = $("labAssist").checked;
    const squad = config.squad.map((a) => ({
      ...a,
      life: a.hp + (bonuses(a).hp || 0),
    }));
    run = {
      lab: config,
      area:region(),
      squad,
      stage: config.stage,
      code: config.code,
      assist: config.assist,
      van: false,
    };
    launchMission();
  };
  $("labBack").onclick = () => {
    if (wasDraft) {
      dlg.replaceChildren(prior);
      dlg.oncancel = cancel;
    } else if (phase === "done") openDraft(true);
    else dlg.close();
  };
  dlg.oncancel = (e) => {
    e.preventDefault();
    $("labBack").click();
  };
  agents();
  opposition();
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
