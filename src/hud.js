function button(parent, id, title, path, fn) {
  let b = document.createElement("button");
  b.id = id;
  b.title = title;
  b.setAttribute("aria-label", title);
  b.className = "tool";
  b.innerHTML = icon(path);
  b.onclick = fn;
  $(parent).append(b);
}
button(
  "nav",
  "grid",
  "Raster (G)",
  "M3 3H21V21H3ZM3 9H21M3 15H21M9 3V21M15 3V21",
  () => {
    $("grid").classList.toggle("on", (grid = !grid));
  },
);
button(
  "nav",
  "sound",
  "Effekte an / aus",
  "M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19",
  () => {
    noise = !noise;
    $("sound").classList.toggle("on", noise);
    mixAudio();
    sfx(450, 0.12);
    tip(noise ? "Effekte an" : "Effekte aus");
  },
);
button(
  "nav",
  "music",
  "Musik an / aus (M)",
  "M9 18V5L20 3V16M9 9L20 7M9 18A3.5 2.5 0 1 1 2 18A3.5 2.5 0 1 1 9 18M20 16A3.5 2.5 0 1 1 13 16A3.5 2.5 0 1 1 20 16",
  () => {
    musicOn = !musicOn;
    if (musicOn) prepareAudio();
    mixAudio();
    tip(musicOn ? "Pier 09 · Nachtschicht ♫" : "Musik aus");
  },
);
mixAudio();
button(
  "nav",
  "reset",
  "Neu starten (R)",
  "M3 5V11H9M3 11A9 9 0 1 1 5 18",
  () => {
    confirmReset(training);
  },
);
button(
  "nav",
  "help",
  "Steuerung und Ziel",
  "M12 2A10 10 0 1 0 12.01 2M9 9A3 3 0 1 1 13 12Q12 12 12 14M12 17V17.2",
  () =>
    popup(
      training ? "Freies Training" : "Pier 09 · Hafen sichern",
      !training
        ? (team
            ? "<p><em>Team (W)</em> zeigt die individuellen Instinkte. Sie gelten für die Primärwaffe. Die Ausrüstung ist für den Einsatz festgelegt. C zeigt die Übersicht, 1–4 fokussiert einen Agenten.</p>"
            : "<p><em>Waffen (W)</em> öffnet die Waffenkammer. Wähle für jeden Agenten eine Primärwaffe und ein Zusatzgerät. Nach der ersten Aktion erfordert der Wechsel einen Neustart. Im Training kannst du jederzeit wechseln.</p>") +
            "<p><em>Q</em> aktiviert die Sekundärausrüstung für 1 AP. Ziel auf dem Feld anklicken und sofort einsetzen. Escape bricht ab.</p><p>Erfülle den Auftrag. Jeder Agent erhält zwei Aktionspunkte (AP), im Probelauf drei. Türkise Felder kosten einen, goldene mindestens zwei AP. Die Reichweite hängt von der Spezies ab.</p><p>Klicke einen Gegner für die Vorschau an. Ein zweiter Klick oder die Leertaste bestätigt, Esc bricht ab. Im Nahkampf kostet der Angriff einen AP plus Anlauf. Schüsse außer denen der Maschinenpistole beenden den Agentenzug. Pro Salve wird eine Ladung verbraucht.</p><p>Ein halber Schild zeigt Kisten, Fässer und Dachbrüstungen an (−22 Prozentpunkte), ein voller Schild Container (−40 an der Ecke oder ganz blockierte Sicht). Die Striche am Boden zeigen die geschützte Seite. Beim Zielen bedeutet ein durchgestrichener Schild, dass dein Schuss die Deckung umgeht. Die Flinte reicht sechs Felder weit, das Gewehr zehn. <em>Nachladen (N)</em> kostet einen AP. Wähle dafür einen Agenten mit einer Fernwaffe.</p><p><em>H</em> öffnet die Innenansicht. Klicke auf den Boden im Gebäude. Leuchtende Türen öffnen beim Durchqueren automatisch. Fenster lassen Schüsse durch. Explosionen sprengen Durchgänge ins Glas. Nach zwei Treffern mit Sprengstoff bieten Transporter nur noch Halbdeckung. Die Frontwände senken sich, sobald ein Agent eintritt.</p><p><em>Gelbe Leitern</em> führen automatisch aufs angeklickte Dach. Mit H blendest du Dächer aus, um Felder dahinter anzuklicken. Von oben gibt es 15 Prozentpunkte auf Schüsse nach unten. Ein Sturz kostet 3 LP.</p><p><em>Feuerüberwachung (O)</em> beendet den Agentenzug. Deine Figur schießt einmal auf den ersten sichtbaren laufenden Feind in Reichweite (−15 Prozentpunkte). Nur ein ausgelöster Schuss verbraucht Munition.</p><p>Ein Treffer zerstört eine Kiste oder ein Fass. Fässer explodieren für 6 Schaden, entzünden andere Fässer und hinterlassen bis Ende der Folgerunde Feuer. Betreten kostet 2 LP.</p><p><em>Splitter (F) und Rauch (S)</em> gibt es je einmal pro Team. Der Wurf kostet 1 AP und reicht 6 Felder. Splitter machen 4 Schaden, Rauch blockiert Schüsse bis zur nächsten Runde. Auch Verbündete sind betroffen. Die stärkste Explosion pro Feld zählt.</p><p>A/D Kamera um 90° drehen · 1–4 Agent · N Nachladen · E Zug beenden · G Raster · C Zentrieren · R " + (run?.op?"Kampagne aufgeben":"Neustart") + "</p>"
        : "<p>Am Pier kannst du alle vier Agenten und ihre Waffen ausprobieren. Die Wachen reagieren auf Treffer und bleiben zum Üben stehen. Kisten und Fässer zeigen Halbdeckung, Container Volldeckung. Im Training triffst du immer und hast unbegrenzt Munition. Nachladen, Granaten und Feuerüberwachung gibt es im Gefecht.</p><p>Wähle einen Agenten mit <em>1–4</em> oder per Klick. Klicke auf den Boden zum Laufen oder auf einen Gegner zum Angreifen. Im Nahkampf läuft dein Agent automatisch heran.</p><p><em>Leertaste</em> greift das nächste Ziel an. Mit <em>W</em> wechselst du die Ausrüstung und mit Q setzt du dein Zusatzgerät ein. Ziehe die Karte zum Verschieben und zoome mit dem Mausrad oder ±.</p><p><em>A/D</em> Kamera um 90° drehen &nbsp; · &nbsp; <em>G</em> Raster &nbsp; · &nbsp; <em>C</em> Zentrieren &nbsp; · &nbsp; <em>R</em> Zurücksetzen</p>",
    ),
);
button("zoom", "plus", "Vergrößern", "M5 12H19M12 5V19", () => zoom(1.25));
button(
  "zoom",
  "center",
  "Übersicht (C)",
  "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M10 10H14V14H10Z",
  home,
);
button(
  "zoom",
  "level",
  "Innenräume und Boden anzeigen (H)",
  "M2 8L12 3L22 8L12 13ZM2 12L12 17L22 12M2 16L12 21L22 16",
  () => {
    groundView = !groundView;
    forceRoof = !groundView;
    $("level").classList.toggle("on", groundView);
    tip(groundView ? "Innenräume · H zeigt die Dächer" : "Alle Ebenen");
  },
);
button(
  "zoom",
  "sight",
  "Sichtfeld und Schusslinien (V)",
  "M2 12Q12 -3 22 12Q12 27 2 12M16 12A4 4 0 1 1 8 12A4 4 0 1 1 16 12",
  () => {
    if (!recon) return;
    sightGuide = !sightGuide;
    $("sight").classList.toggle("on", sightGuide);
    tip(
      sightGuide
        ? "Sichtfeld · Türkis frei · Gelb Eckenschuss · Rot blockiert"
        : "Teamansicht",
      2800,
    );
  },
);
button("zoom", "minus", "Verkleinern", "M5 12H19", () => zoom(0.8));
const rotation = document.createElement("div");
rotation.id = "rotation";
$("zoom").append(rotation);
button(
  "rotation",
  "rotLeft",
  "90° links (A)",
  "M9 4L3 10L9 16M3 10H15A5 5 0 0 1 15 20H10",
  () => rotateView(-1),
);
button(
  "rotation",
  "rotRight",
  "90° rechts (D)",
  "M15 4L21 10L15 16M21 10H9A5 5 0 0 0 9 20H14",
  () => rotateView(1),
);
const angle = document.createElement("span");
angle.id = "angle";
angle.textContent = "0°";
rotation.append(angle);
function popup(title, body) {
  dlg.innerHTML =
    "<h2>" +
    title +
    "</h2>" +
    body +
    '<button class="exit">Zurück zum Einsatz</button>';
  if (title === "Freies Training" || title === "Pier 09 · Hafen sichern") {
    dlg
      .querySelector("h2")
      .insertAdjacentHTML(
        "afterend",
        '<label class="volume">Musik (M) <input id="volume" type="range" min="0" max="60" value="' +
          (musicOn ? volume : 0) +
          '"></label>',
      );
    $("volume").oninput = (e) => {
      musicOn = +e.target.value > 0;
      if (musicOn) {
        volume = +e.target.value;
        prepareAudio();
      }
      mixAudio();
    };
  }
  if (fieldCombat() && title === "Pier 09 · Hafen sichern")
    dlg
      .querySelector("h2")
      .insertAdjacentHTML(
        "afterend",
        "<p><em>Gegnerprofil</em> · Rechtsklick, langes Antippen oder I über einem sichtbaren Gegner zeigt Fähigkeiten, Abklingzeiten und Gegenmaßnahmen. Ein gelber Ring warnt vor dem Giftstachel. Bewege den Agenten aus der Reichweite von 4 Feldern oder unterbrich die Sicht. Feuer zerstört violette Netze.</p><p><em>Rüstung</em> · R1 und R2 verringern Waffenschaden pro Treffer um 1 bzw. 2, mindestens 1 Schaden bleibt. Durchdringung umgeht gleich viele Rüstungspunkte, überschüssige Punkte wirken gegen Chitin. Schilde fangen den verbleibenden Schaden ab. Zielanalyse (Hahn) öffnet den Panzer für das ganze Team. Rauchpause (Ente) hebt Blendung und Markierung auf.</p><p><em>Feuer &amp; Konter</em> · Kritische Treffer verursachen 2 Zusatzschaden. Höhe, Markierung und Flanken verbessern die Chance. Mit Sturmgewehr, MG oder MP unterdrückst du ein sichtbares Ziel (U, 1 AP und 1 Munition). Es verliert 1 AP und 30 Prozentpunkte Präzision im Gegnerzug. Schläger, Katana und Messer treffen auch diagonal um eine freie Ecke. Schläger und Katana kontern einmal pro Runde automatisch, wenn ein Gegner neben dich zieht.</p><p><em>Verletzungen</em> · Katana und Messer verursachen Blutung (2 Runden), Armbrust und Spinnen Gift (3 Runden). Je 1 Schaden zu Zugbeginn. Sanitätssets heilen beides. Kritische Schlägertreffer deiner Agenten und der Schocker betäuben. Stelle dich direkt neben ein rotes Kreuz und drücke J für 1 AP. Jeder Agent kann einmal pro Einsatz mit 4 LP zurückkehren und handelt ab der nächsten Runde.</p><p><em>Umgebung</em> · B bricht die Tür vor dir für 1 AP auf und betäubt einen Gegner direkt dahinter. Einfaches Hindurchgehen öffnet sie weiterhin. Explosionen zerstören Möbel, Pflanzkübel, Fenster und Türen. Fahrzeuge explodieren beim zweiten Beschuss oder Explosionstreffer. Achtung vor Kettenreaktionen.</p>",
      );
  if (recon && title === "Pier 09 · Hafen sichern")
    dlg
      .querySelector("h2")
      .insertAdjacentHTML(
        "afterend",
        "<p><em>Sicht (V)</em> · Türkise Punkte zeigen das Sichtfeld des Agenten. Schusslinien sind türkis bei freier Sicht, gelb an Ecken und rot bei Hindernissen. Waffenreichweite gilt zusätzlich. Dunkelblau ist unerforscht, grau bereits erkundet.</p><p><em>Aufklärung</em> · Sichtweite 8 Felder, mit Scharfschützengewehr 11, erhöht jeweils +2. Eine Silhouette mit Rundenangabe zeigt den letzten Kontakt. Orange Schallkreise zeigen nur die ungefähre Richtung. Wähle mit der Drohne (Q) ein Feld für einen Scan oder einen Feind zum zusätzlichen Markieren.</p>",
      );
  if (run && title === "Pier 09 · Hafen sichern") {
    dlg.querySelector("h2").textContent = run.op?areaNames[run.area]+" · "+contractTitles[currentJob().type]:missions[run.stage][0];
    dlg
      .querySelector("h2")
      .insertAdjacentHTML(
        "afterend",
        "<p><em>Green Venom</em> · " +
          (run.op?contractGoals[currentJob().type]+" K. o. bei Missionsende bedeutet dauerhaften Tod. Retten mit J kostet 1 AP. Gerettete pausieren einen Einsatz.":missions[run.stage][1]) +
          " Z zeigt das Ziel. X öffnet Vorräte oder kopiert Daten. Gehe auf das Feld oder direkt daneben. " +
          (run.lab
            ? "W öffnet die Teamansicht und den Testeditor."
            : "W zeigt gelernte Perks und exportiert deinen Kontrollpunkt.") +
          "</p>",
      );
  }
  dlg.lastChild.onclick = () => dlg.close();
  dlg.showModal();
}
$("weapon").innerHTML =
  icon("M3 7H20L16 3M21 17H4L8 21") + "<span>Waffe</span>";
$("weapon").onclick = () => {
  if (busy()) return;
  if (!training) return reloadGun(people[selected]);
  openArsenal();
};
$("hit").innerHTML =
  icon("M12 4A8 8 0 1 0 12.01 4M12 1V7M12 17V23M1 12H7M17 12H23M12 12H12.1") +
  '<span>ANGRIFF</span><small id="hitDetail">Ziel wählen</small><kbd>␣</kbd>';
$("hit").onclick = () => {
  if (busy()) return;
  if (mode) return command(aimTile);
  if (marked) return command(marked);
  aimView = people[selected].w >= 2;
  refreshActions();
  const u = people[selected],
    target = contacts()
      .filter((v) => !plan(u, v).error)
      .sort((a, b) =>
        u.w < 2
          ? path(u, a, meleeReach).length - path(u, b, meleeReach).length
          : dist(u, a) - dist(u, b),
      )[0];
  if (target) return command(target);
  if(!training && u.w>1 && !u.ammo)dryFire();
  tip(
    !training && u.w > 1 && !u.ammo
      ? "Magazin leer · N zum Nachladen"
      : "Kein Ziel erreichbar · Bewege dich näher heran",
  );
};
$("move").innerHTML = skillLabel(
  "M4 20L9 15L13 19L20 12M14 12H20V18M4 4H11V11H4Z",
  "Bewegen",
  "Esc",
  "Feld wählen",
);
$("move").onclick = () => {
  if (busy()) return;
  cancelAim();
  until = 0;
  cards();
  tip("Bewegen · Zielfeld wählen", 850);
};
$("end").innerHTML = skillLabel(
  "M3 12H19M13 6L19 12L13 18M22 4V20",
  "Zug beenden",
  "E",
  "Nächste Runde",
);
$("end").onclick = endTurn;
$("mode").onclick = () => confirmReset(!training);
function confirmReset(free) {
  if(run?.op){
    popup("Kampagne aufgeben?",'<p>Die gesamte Operation und ihr automatischer Kontrollpunkt gehen verloren.</p><button id="abandon">Kampagne endgültig beenden</button>');
    $("abandon").onclick=()=>{
      try{localStorage.removeItem(memoryKey)}catch{}
      saved=null;run=null;phase="done";openDraft(true);
    };
    return;
  }
  const mode = free ? "Training" : "Gefecht";
  popup(
    mode + " starten?",
    '<p>Der aktuelle Durchgang wird zurückgesetzt.</p><button id="yes">' +
      mode +
      " starten</button>",
  );
  if (!free) {
    $("yes").insertAdjacentHTML(
      "afterend",
      '<button id="newTeam">Rekrutierung · Green Venom</button>',
    );
    $("newTeam").onclick = () => openDraft();
    if (run?.lab) {
      $("yes").insertAdjacentHTML(
        "afterend",
        '<button id="adjust">Testmodus bearbeiten</button>',
      );
      $("adjust").onclick = () => openLab(run.lab);
    }
  }
  $("yes").onclick = () =>
    team && free ? deploy(null, true) : run ? launchMission() : reset(free);
}
button(
  "nav",
  "log",
  "Gefechtsprotokoll",
  "M4 3H20V21H4ZM8 8H16M8 12H16M8 16H13",
  () => {
    popup(
      "Gefechtsprotokoll",
      historyLog.length
        ? "<section>" +
            historyLog.map((t) => "<div>" + t + "</div>").join("") +
            "</section>"
        : "<p>Noch keine Angriffe in diesem Gefecht.</p>",
    );
  },
);
const swapHtml = $("weapon").innerHTML;
function skillLabel(path, label, key, detail) {
  return (
    icon(path) +
    "<span>" +
    label +
    "<small>" +
    detail +
    "</small></span><kbd>" +
    key +
    "</kbd>"
  );
}
$("suppress").onclick = toggleSuppression;
$("breach").onclick = breach;
$("revive").onclick = revive;
$("watch").onclick = overwatch;
$("watch").innerHTML = skillLabel(
  "M2 12Q12 -3 22 12Q12 27 2 12ZM8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12",
  "Feuerüberwachung",
  "O",
  "Zug endet",
);
for (const kind of ["frag", "smoke"])
  $(kind).onclick = () => selectGrenade(kind);
function refreshActions() {
  tacticalOverlayCache=null;
  $("level").classList.toggle("on", groundView);
  const u = people[selected],
    gun = u.w >= 2;
  refreshGear(u);
  const rescue = rescueTarget(u);
  $("revive").hidden = !rescue;
  $("revive").disabled = busy() || !u.ap;
  $("revive").innerHTML = skillLabel(
    "M9 2H15V9H22V15H15V22H9V15H2V9H9Z",
    "Wiederbeleben",
    "J",
    rescue ? names[rescue.i] + " · 1 AP" : "1 AP",
  );
  $("breach").hidden = !breachAt(u);
  $("breach").disabled = busy() || !u.ap;
  $("breach").innerHTML = skillLabel(
    "M5 22V2H19V22M2 12H15M10 7L15 12L10 17",
    "Tür aufbrechen",
    "B",
    "Betäubt · 1 AP",
  );
  $("suppress").hidden = !fieldCombat() || !automatic(u);
  $("suppress").disabled = busy() || !u.ap || !u.ammo;
  $("suppress").classList.toggle("on", mode === "suppress");
  $("suppress").innerHTML = skillLabel(
    "M3 5L8 10L13 5M3 12L8 17L13 12M16 5H22M16 12H22M16 19H22",
    "Unterdrücken",
    "U",
    "1 AP · 1 Mun.",
  );
  $("weapon").hidden = false;
  $("weapon").innerHTML = training
    ? swapHtml
    : skillLabel(
        "M4 10A8 8 0 1 1 5 17M4 4V10H10",
        "Nachladen",
        "N",
        gun ? u.ammo + "/" + maxClip(u) + " · 1 AP" : "Keine Fernwaffe",
      );
  $("weapon").classList.toggle("empty", !training && gun && !u.ammo);
  $("watch").hidden = false;
  $("watch").disabled =
    busy() || training || !canWatch(u.w) || !u.ap || !u.ammo;
  $("watch").innerHTML = skillLabel(
    "M2 12Q12 -3 22 12Q12 27 2 12ZM8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12",
    "Feuerschutz",
    "O",
    training
      ? "Nur im Gefecht"
      : u.watch
        ? "Aktiv"
        : !canWatch(u.w)
          ? "Nicht verfügbar"
          : u.ap + " AP · Zug endet",
  );
  $("watch").title =
    "Feuerüberwachung (O) · Reaktionsfeuer, verbraucht alle übrigen AP";
  $("watch").classList.toggle("on", !!u.watch);
  if (fieldCombat() && u.w < 2) {
    $("watch").innerHTML = skillLabel(
      "M3 3L16 16M3 3L4 8L14 18M12 20L20 12M16 16L21 21M3 21L9 15M14 9L21 2",
      "Konter",
      "",
      max(
        0,
        1 + perk(u, "riposte") - (u.counterTurn === turn ? u.counters : 0),
      ) + "× automatisch",
    );
    $("watch").title = "Nahkampfkonter bei Annäherung im Gegnerzug";
  }
  $("move").disabled = busy() || (!training && !u.ap);
  $("move").classList.toggle(
    "on",
    !mode && !marked && !aimView && !busy() && (training || u.ap > 0),
  );
  $("move").setAttribute("aria-pressed", String(!mode && !marked && !aimView));
  $("skills").classList.toggle("free", training);
  for (const kind of ["frag", "smoke"]) {
    const b = $(kind);
    b.hidden = false;
    b.disabled = busy() || training || !u.ap || !stock[kind];
    b.classList.toggle("on", kind === mode);
    b.innerHTML = skillLabel(
      kind === "frag"
        ? "M9 6V3H15L20 9M9 6H15V8A7 7 0 1 1 9 8ZM6 13H18M6 17H18M12 9V21"
        : "M4 18H20M8 14Q1 12 6 8Q6 2 12 5Q17 2 18 8Q24 12 16 14ZM7 21H17",
      kind === "frag" ? "Splittergranate" : "Rauchgranate",
      kind === "frag" ? "F" : "S",
      training
        ? "Nur im Gefecht"
        : stock[kind]
          ? stock[kind] + "× · 1 AP"
          : "Verbraucht",
    );
  }
  $("weapon").title = training ? "Waffe wechseln (W)" : "Nachladen · 1 AP (N)";
  $("weapon").disabled =
    busy() || (!training && (!gun || !u.ap || u.ammo >= maxClip(u)));
  $("hit").disabled = busy() || !!mode || (!training && !u.ap);
  $("hit").querySelector("span").textContent = mode
    ? "ZIEL KLICKEN"
    : training
      ? "ANGRIFF"
      : marked
        ? "ANGRIFF"
        : "ZIELEN";
  $("hit").title = mode
    ? "Fähigkeit direkt auf dem Spielfeld auslösen"
    : marked
      ? "Angriff bestätigen (Leertaste)"
      : "Nächstes Ziel (Leertaste)";
  $("hitDetail").textContent = mode
    ? "Auf dem Feld"
    : marked
      ? "Bestätigen"
      : training
        ? "Freies Training"
        : "Ziel wählen";
  $("hit").classList.toggle("ready", !mode && !!marked);
  $("log").hidden = training;
  $("end").hidden = false;
  $("end").disabled = busy() || training;
  const actionTitle=run?.op?"Kampagne aufgeben (R)":"Neu starten (R)";
  $("reset").title=actionTitle;
  $("reset").setAttribute("aria-label",actionTitle);
  $("mode").textContent = run?.op?"Aufgeben":training ? "Gefecht" : "Training";
  $("infoHint").hidden=!fieldCombat();
  $("sightHint").hidden = $("sight").hidden = !recon;
  $("sight").classList.toggle("on", sightGuide);
  $("turn").innerHTML = training
    ? "FREIES TRAINING"
    : "RUNDE " +
      turn +
      " &nbsp; / &nbsp; <strong>" +
      (phase === "player"
        ? "DEIN ZUG"
        : phase === "alert"
          ? "ALARM"
          : phase === "enemy"
            ? "SYNDIKAT"
            : "ENDE") +
      "</strong> &nbsp; · &nbsp; " +
      (recon
        ? contacts().length + " IN SICHT"
        : living(false).length +
          (living(false).length === 1 ? " FEIND" : " FEINDE"));
  $("turn").classList.toggle("enemy", phase === "enemy");
  $("location").querySelector("small").textContent = training
    ? "FREIES TRAINING"
    : team
      ? "TERMINAL OST · 20 × 20"
      : "HAFEN SICHERN";
  $("location").firstChild.nodeValue = "PIER 09  /  NACHTSCHICHT";
  objectiveHud();
}
function cards() {
  faceIdleGuards();
  reach =
    training || busy() || !people[selected].ap
      ? []
      : rangeFor(people[selected], people[selected].ap * movePace(people[selected]));
  refreshActions();
  let panel = $("squad");
  panel.replaceChildren();
  for (let i = 0; i < 4; i++) {
    let b = document.createElement("button"),
      c = canvas(72, 72);
    c.getContext("2d").drawImage(faces[people[i].kind], 0, 0, 72, 72);
    b.append(c);
    b.insertAdjacentHTML(
      "beforeend",
      "<b>" +
        (i + 1) +
        "</b><span>" +
        names[i] +
        "<small>" +
        weapons[people[i].w] +
        "</small></span>",
    );
    b.className = "agent" + (i === selected ? " sel" : "");
    const u = people[i];
    if (!training) {
      b.disabled = !u.hp || !u.ap || phase !== "player";
      const text = b.querySelector("span");
      text.querySelector("small").textContent = !u.hp
        ? fieldCombat() && !u.revived
          ? "K. o. · Hilfe [J]"
          : run?.op ? "Gefallen" : "K. o."
        : statusText(u) || (run?.op&&u.revived?"Verletzt · 1 Pause":"") ||
          (u.watch
            ? "Feuerüberwachung"
            : u.w === 4
              ? "Scharfschütze"
              : u.w === 5
                ? "MG"
                : u.w === 6
                  ? "MP"
                  : weapons[u.w]);
      text.insertAdjacentHTML(
        "beforeend",
        '<small class="vitals">' +
          u.hp +
          " LP &nbsp; " +
          u.ap +
          " AP" +
          (u.w > 1 ? " &nbsp; " + u.ammo + "/" + maxClip(u) : "") +
          "</small>",
      );
    }
    b.title =
      names[i] +
      " · " +
      weapons[u.w] +
      (u.w > 1 && !training
        ? " · " + u.ammo + " von " + maxClip(u) + " Ladungen"
        : "");
    if(run?.op&&!u.hp){
      if(u.revived){
        b.classList.add("kia");
        b.title=names[i]+" ist endgültig gefallen.";
      }else{
        b.classList.add("sos");
        b.disabled=busy();
        b.title=names[i]+" zeigen · vor Missionsende mit J retten";
        b.onclick=()=>{
          if(busy())return;
          cancelAim();
          groundView=!high(u);
          $("level").classList.toggle("on",groundView);
          focusAgent(u);
          tip(names[i]+" · Vor dem Einsatzziel retten! Direkt daneben J drücken (1 AP).",3600);
          cards();
        };
      }
    }else b.onclick = () => choose(i);
    panel.append(b);
  }
}
function choose(i) {
  if (busy() || !people[i].hp) return;
  if (!training && !people[i].ap) return tip("Keine AP mehr");
  cancelAim();
  selected = i;
  forceRoof = false;
  if (high(people[i])) groundView = false;
  cards();
  sfx(510, 0.095, 0.058, 0.2);
  if (team) focusAgent(people[i]);
  let [x, y] = pos(people[i]),
    k = mag * sc;
  if (
    x * k + ox < 65 ||
    x * k + ox > W - 65 ||
    y * k + oy < 90 + k * 65 ||
    y * k + oy > H - 125
  ) {
    panX = -x * k;
    panY = -y * k;
    camera();
  }
  tip(
    names[i] +
      (team ? " · " + team[i].role : "") +
      "  /  " +
      weapons[people[i].w],
    850,
  );
}
