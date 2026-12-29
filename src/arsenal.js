function openArsenal() {
  if (busy()) return;
  if (team) return openDraft(false, true);
  cancelAim();
  refreshActions();
  const draft = people.slice(0, 4).map((u) => [u.w, u.kit]);
  let slot = selected;
  const restart =
    !training && (turn > 1 || people.slice(0, 4).some((v) => v.ap < 2));
  dlg.classList.add("rack");
  dlg.onclose = () => {
    dlg.classList.remove("rack");
    dlg.onclose = null;
  };
  dlg.innerHTML = `<div class="rackTitle"><h2>Waffenkammer</h2><span>${training ? "FREIES TRAINING" : "PIER 09   /   EINSATZPLANUNG"}</span><button id="leave" aria-label="Abbrechen">✕</button></div>
 <div id="roster"></div>
 <div id="shelves">
 <div><h3>Primärwaffe <em>10</em></h3><div id="guns"></div><p id="gunInfo"></p></div>
 <div><h3>Sekundärausrüstung <em>08</em></h3><div id="tools"></div><p id="kitInfo"></p></div>
 </div>
 <div class="rackFoot"><button id="standard">Standard</button><span>${restart ? "Beim Neustart geht der laufende Kampf verloren." : training ? "Wechsel jederzeit möglich." : "Freie Wahl bis zur ersten Aktion."}</span><button id="equip">${restart ? "Neu starten & ausrüsten" : "Ausrüstung übernehmen"}</button></div>`;
  $("leave").onclick = () => dlg.close();
  $("standard").onclick = () => {
    draft.splice(0, 4, ...startingGear());
    paint();
  };
  $("equip").onclick = () => {
    dlg.close();
    if (training)
      draft.forEach(([w, kit], i) =>
        Object.assign(people[i], {
          w,
          kit,
          ammo: capacity[w],
          uses: extras[kit][2],
        }),
      );
    else {
      loadout = draft;
      reset(false);
    }
    choose(slot);
    playSample(4, 0.74);
  };
  for (let i = 0; i < 4; i++) {
    const btn = document.createElement("button"),
      portrait = canvas(72, 72);
    portrait.getContext("2d").drawImage(faces[i], 0, 0, 72, 72);
    btn.innerHTML = "<span>" + names[i] + "<small></small></span>";
    btn.prepend(portrait);
    btn.onclick = () => {
      slot = i;
      paint();
    };
    $("roster").append(btn);
  }
  for (let side of [0, 1]) {
    const rack = side ? $("tools") : $("guns");
    (side ? extras : weapons).forEach((item, i) => {
      const b = document.createElement("button");
      b.dataset[side ? "kit" : "w"] = i;
      const stats = side
        ? (item[2] ? item[2] + "×" : "∞") +
          " · " +
          (item[1]
            ? item[1] + (item[1] === 1 ? " Feld" : " Felder")
            : "Selbst") +
          " · 1 AP"
        : (times[i].length > 1 ? times[i].length + "×" : "") +
          power[i] +
          " LP · " +
          (i > 1 ? ranges[i] + " F · " + capacity[i] + " Lad." : "Nahkampf");
      b.innerHTML =
        "<span>" +
        (side ? item[0] : item) +
        "<small>" +
        stats +
        "</small></span>";
      b.prepend(gearImage(i, side));
      b.title = side ? item[3] : info[i];
      b.onclick = () => {
        draft[slot][side] = i;
        paint();
        sfx(270, 0.06, 0.035);
      };
      rack.append(b);
    });
  }
  function paint() {
    const [w, k] = draft[slot];
    for (const [i, b] of [...$("roster").children].entries()) {
      b.classList.toggle("picked", i === slot);
      b.querySelector("small").textContent =
        weapons[draft[i][0]] + " · " + extras[draft[i][1]][0];
    }
    for (const id of ["guns", "tools"])
      for (const [i, b] of [...$(id).children].entries()) {
        const active = i === (id === "guns" ? w : k);
        b.classList.toggle("picked", active);
        b.setAttribute("aria-pressed", active);
      }
    $("gunInfo").innerHTML =
      "<em>" +
      weapons[w] +
      "</em> · " +
      info[w] +
      (ends(w) ? " Schuss beendet den Zug." : "");
    $("kitInfo").innerHTML = "<em>" + extras[k][0] + "</em> · " + extras[k][3];
  }
  paint();
  dlg.showModal();
}
$("arsenal").onclick = openArsenal;
$("kit").onclick = selectKit;
$("power").onclick = togglePower;
function refreshGear(u) {
  refreshPower(u);
  const [name, range, count] = kitStats(u),
    desc = extras[u.kit][3];
  $("arsenal").textContent = team ? "Team" : "Waffen";
  $("arsenal").title = team ? "Einsatzteam (W)" : "Waffenkammer (W)";
  $("arsenal").disabled = busy();
  const b = $("kit");
  b.disabled = busy() || (!training && (!u.ap || (!!count && !u.uses)));
  b.title = name + " (Q) · " + desc + " · " + range + " Felder";
  b.classList.toggle("on", mode === "kit");
  b.innerHTML =
    "<span>" +
    name +
    "<small>" +
    (training || !count ? "∞" : u.uses + "×") +
    " · 1 AP</small></span><kbd>Q</kbd>";
  b.prepend(gearImage(u.kit, true));
}
