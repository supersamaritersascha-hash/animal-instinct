// Species and loadouts are sampled separately. Player slots never encode faction art.
const classicMap = { size: 12, ...pier };
const classicNames = names.slice(0, 4);
const species = [
  ["Rocco", "Nashorn", 13, 4, "Ansturm", "Ziel höchstens 3 Felder entfernt"],
  ["Finn", "Hai", 10, 5, "Blutspur", "Ziel bereits verwundet"],
  ["Bruno", "Nilpferd", 15, 4, "Trotz", "Selbst verwundet"],
  ["Viktor", "Krokodil", 11, 4, "Hinterhalt", "Neben einer Deckung"],
  ["Pip", "Ratte", 8, 6, "Ausguck", "Auf einem Containerdach"],
  ["Jinx", "Wiesel", 9, 5, "Flanke", "Ziel ohne wirksame Deckung"],
  ["Boris", "Keiler", 14, 4, "Auftakt", "Angriff mit 2 AP begonnen"],
  ["Lupo", "Wolf", 11, 5, "Rudel", "Verbündeter im Umkreis von 3 Feldern"],
].map(([name, animal, hp, pace, trait, trigger], kind) => ({
  name,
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
    available({ kind: 8, w: 10, kit: 8 }[key]).filter(
      (i) => !locked.some((a) => a && a[key] === i),
    );
  const kinds = pool("kind"),
    guns = pool("w"),
    kits = pool("kit");
  return [0, 1, 2, 3].map((i) => {
    if (locked[i]) return locked[i];
    const w = draw(guns),
      kit = draw(kits);
    return {
      ...species[draw(kinds)],
      w,
      kit,
      role: roles[w] + " · " + modifiers[kit],
    };
  });
}
function deploy(roster, free = false) {
  team = roster;
  Object.assign(pier, team ? terminal : classicMap);
  names.splice(0, 4, ...(team ? team.map((a) => a.name) : classicNames));
  names[10] = "Ratte II";
  names[11] = "Wiesel II";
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
  const locked = [false, false, false, false];
  dlg.innerHTML = `<div id="brief">
    <div class="briefTop"><div><small>PIER 09 &nbsp; / &nbsp; TERMINAL OST</small>
    <h2>${inspect ? "Dein Einsatzteam" : "Rekrutierung"}</h2></div>
    <div class="briefMap"><em>20 × 20</em> FELDER &nbsp; / &nbsp; 6 WACHEN</div>
    ${initial ? "" : '<button id="leaveDraft" aria-label="Zurück">✕</button>'}</div>
    <div class="briefLine">Sichere das Terminal. Nimm die Dächer im Norden, den direkten Weg über den Kai oder die Südflanke.</div>
    <div id="recruits"></div>
    <div class="briefLine"><em>RESERVE</em> &nbsp; Zwei Patrouillen werden in Runde 3 und 5 gerufen. Nähe (6 Felder), Beschuss oder Markierung lösen vorher Alarm aus. Die Gruppe sucht sofort Deckung.</div>
    <div class="briefFoot">
    ${
      inspect
        ? '<button id="redraft">Neues Team planen</button><button id="backTeam">Zurück zum Einsatz</button>'
        : '<button id="classic">Pier 09 · 12 × 12</button><button id="practice">Training</button><button id="roll">⟳ Neu würfeln</button><button id="deploy">Einsatz starten &nbsp; →</button>'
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
        card.append(keep);
      }
      $("recruits").append(card);
    });
    if (!inspect) $("roll").disabled = locked.every(Boolean);
  }
  paint();
  dlg.oncancel = initial ? (e) => e.preventDefault() : null;
  if (!initial) $("leaveDraft").onclick = () => dlg.close();
  if (inspect) {
    $("backTeam").onclick = () => dlg.close();
    $("redraft").onclick = () => openDraft();
  } else {
    $("roll").onclick = () => {
      roster = recruit(roster.map((a, i) => locked[i] && a));
      paint();
      sfx(420, 0.09);
    };
    $("deploy").onclick = () => deploy(roster);
    $("classic").onclick = () => deploy(null);
    $("practice").onclick = () => deploy(null, true);
    if (!initial) {
      $("deploy").textContent = "Einsatz ersetzen →";
      dlg.querySelector(".briefLine").textContent =
        "Ein neuer Einsatz, der kleine Pier und das Training ersetzen das laufende Gefecht. Mit ✕ kehrst du zurück.";
    }
  }
  dlg.onclose = () => {
    dlg.oncancel = null;
    dlg.onclose = null;
  };
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
