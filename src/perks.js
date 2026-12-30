// Tuple: title, displayed rule, modifier, magnitude. IDs are stable save data.
const skills = [
  [
    ["Stahlhaut", "+4 maximale LP", "hp", 4],
    ["Rammbock", "+2 Primärschaden je Treffer bis 2 Felder", "close", 2],
    ["Panzerspitze", "Starte jede Runde mit 2 Schild", "guard", 2],
  ],
  [
    [
      "Blutrausch",
      "Einmal pro Runde +1 AP nach einem direkten Kill",
      "rush",
      1,
    ],
    ["Blutdurst", "Direkter Kill heilt 4 LP", "feast", 4],
    ["Fangzahn", "+1 Primärschaden gegen Verwundete", "hunt", 1],
  ],
  [
    ["Koloss", "+5 maximale LP", "hp", 5],
    ["Zäher Brocken", "Heile zu Rundenbeginn 2 LP", "regen", 2],
    ["Masse", "Erster Treffer pro Runde −3 Schaden", "soak", 3],
  ],
  [
    ["Sonnenbad", "Heile zu Rundenbeginn 2 LP", "regen", 2],
    ["Lauerjäger", "+1 Primärschaden neben Deckung", "ambush", 1],
    ["Schuppen", "Starte jede Runde mit 2 Schild", "guard", 2],
  ],
  [
    [
      "Plünderer",
      "Vorratskisten kosten 0 AP und heilen dich um 3 LP",
      "loot",
      1,
    ],
    ["Tunnelblick", "+2 Felder pro AP", "pace", 2],
    ["Drahtig", "Erster Treffer pro Runde −3 Schaden", "soak", 3],
  ],
  [
    ["Hakenschlag", "Gegnerische Schüsse −20 Prozentpunkte", "avoid", 20],
    ["Sprinter", "+2 Felder pro AP", "pace", 2],
    ["Durchbruch", "+1 AP im ersten Zug", "first", 1],
  ],
  [
    ["Keilerpanzer", "+4 maximale LP", "hp", 4],
    ["Anlauf", "+1 AP im ersten Zug", "first", 1],
    ["Wut", "+1 Primärschaden unter halben LP", "rage", 1],
  ],
  [
    ["Rudelbiss", "+1 Primärschaden nahe Verbündeten (3 Felder)", "pack", 1],
    ["Jagdfieber", "Einmal pro Runde +1 AP nach direktem Kill", "rush", 1],
    ["Leitwolf", "Verbündete neben dir heilen zu Rundenbeginn 2 LP", "aura", 2],
  ],
  [
    ["Homerun", "+3 Schaden pro Schlag", "dmg", 3],
    ["Gewaltmarsch", "+2 Felder pro AP", "pace", 2],
    ["Kinnschutz", "Erster Treffer pro Runde −4 Schaden", "soak", 4],
  ],
  [
    ["Klingenmeister", "Zweiter Hieb +2 Schaden", "blade", 2],
    ["Hinrichtung", "+2 Schaden je Hieb gegen Verwundete", "hunt", 2],
    ["Iaido", "+1 AP im ersten Zug", "first", 1],
  ],
  [
    ["Vollchoke", "+2 Schaden bis 3 Felder", "near", 2],
    ["Doppellauf", "+2 Magazinplätze", "mag", 2],
    ["Flintenlauf", "+3 Reichweite, halber Distanzabzug", "long", 3],
  ],
  [
    ["Stahlkern", "+1 Schaden pro Kugel", "dmg", 1],
    ["Reflexvisier", "+15 Prozentpunkte Präzision", "aim", 15],
    ["Doppelmagazin", "+3 Magazinplätze", "mag", 3],
  ],
  [
    ["Weitschuss", "+4 Schaden ab 8 Feldern", "far", 4],
    ["Kurzvisier", "Kein Abzug auf kurze Distanz", "steady", 1],
    ["Durchschlag", "Ignoriere Deckungsabzug bei freier Sicht", "pierce", 1],
  ],
  [
    ["Zweibein", "Kein Abzug bei 1 AP", "steady", 1],
    ["Leuchtspur", "+16 Prozentpunkte Präzision", "aim", 16],
    ["Gurtkasten", "+3 Magazinplätze", "mag", 3],
  ],
  [
    ["Straßenfeger", "+1 Schaden pro Kugel", "dmg", 1],
    ["Langlauf", "+3 Reichweite, halber Distanzabzug", "long", 3],
    ["Trommelmagazin", "+4 Magazinplätze", "mag", 4],
  ],
  [
    ["Hohlladung", "+2 Flächenschaden an Gegnern", "blast", 2],
    ["Revolvermagazin", "+2 Magazinplätze", "mag", 2],
    [
      "Sicherheitszünder",
      "Kein eigener Teamschaden durch diesen Angriff",
      "safe",
      1,
    ],
  ],
  [
    ["Repetierer", "+2 Magazinplätze", "mag", 2],
    ["Jagdbolzen", "+3 Schaden gegen Verwundete", "hunt", 3],
    ["Zugkraft", "+4 Reichweite, halber Distanzabzug", "long", 4],
  ],
  [
    ["Napalm", "+2 Flächenschaden an Gegnern", "blast", 2],
    ["Hitzeschild", "Immun gegen brennende Felder", "fire", 1],
    [
      "Feuerdisziplin",
      "Kein eigener Teamschaden durch diesen Angriff",
      "safe",
      1,
    ],
  ],
  [
    ["Stahlseil", "+3 Reichweite", "reach", 3],
    ["Widerhaken", "Heranziehen verursacht 3 Schaden", "barb", 3],
    ["Seilrolle", "+2 Ladungen", "uses", 2],
  ],
  [
    ["Magnum", "+2 Pistolenschaden", "impact", 2],
    ["Holster", "+2 Ladungen", "uses", 2],
    ["Laserpunkt", "+15 Prozentpunkte Präzision mit Pistole", "laser", 15],
  ],
  [
    ["Serrat", "+3 Messerschaden", "impact", 3],
    ["Wurfmesser", "Messer auf 3 Felder bei freier Sicht", "reach", 2],
    ["Aderlass", "Messertreffer heilt dich um 3 LP", "drain", 3],
  ],
  [
    ["Traumaset", "+4 Heilung", "med", 4],
    ["Feldhospital", "+2 Ladungen", "uses", 2],
    ["Sanitätswurf", "+3 Reichweite", "reach", 3],
  ],
  [
    [
      "Weitwinkel",
      "Scanradius 5 · markiert Feinde bis 3 Felder ums Ziel",
      "scan",
      3,
    ],
    ["Reserveakku", "+2 Ladungen", "uses", 2],
    ["Relais", "+6 Reichweite", "reach", 6],
  ],
  [
    ["Bollwerk", "+5 Schildpunkte beim Aktivieren", "wall", 5],
    ["Notstrom", "+2 Ladungen", "uses", 2],
    [
      "Formation",
      "Verbündete bis 2 Felder erhalten ebenfalls 5 Schild",
      "share",
      5,
    ],
  ],
  [
    ["Plastiksprengstoff", "+3 Schaden gegen Gegner", "charge", 3],
    ["Fernzünder", "+3 Reichweite", "reach", 3],
    ["Doppelsatz", "+1 Ladung", "uses", 1],
  ],
  [
    ["Hochspannung", "+3 Schockschaden", "impact", 3],
    ["Verlängerung", "+3 Reichweite", "reach", 3],
    ["Kondensator", "+1 Ladung", "uses", 1],
  ],
];
// IDs 0–189 remain valid in earlier campaigns. Bird branches follow the gear pools.
const speciesPool=k=>k<8?k:k+18;
const isPower=id=>id>=182&&id<192;
const poolFor = (a) => [speciesPool(a.kind), 8 + a.w, 18 + a.kit];
const perk = (u, key) => u?.mods?.[key] || 0;
function bonuses(a) {
  const mods = {};
  for (const n of a.perks || []) {
    const [, , key, value] = skill(n);
    if(n===198)mods.crit=(mods.crit||0)+15;
    mods[key] = (mods[key] || 0) + value;
  }
  if(a.module!==undefined){
    const [,,key,value]=salvageItems[a.module];
    mods[key]=(mods[key]||0)+value;
  }
  for(const id of a.upgrades||[]){
    const [,,key,value]=upgradeList(a)[id];
    mods[key]=(mods[key]||0)+value;
  }
  return mods;
}
const maxClip = (u) => capacity[u.w] + perk(u, "mag");
function kitStats(u) {
  const [title, r, count] = extras[u.kit];
  return [title, r + perk(u, "reach"), count + perk(u, "uses")];
}
function primaryBonus(u, b, d) {
  return (
    perk(u, "dmg") +
    (d <= 2 ? perk(u, "close") : 0) +
    (d <= 3 ? perk(u, "near") : 0) +
    (d >= 8 ? perk(u, "far") : 0) +
    (b.hp < b.maxHp ? perk(u, "hunt") : 0) +
    (u.hp * 2 < u.maxHp ? perk(u, "rage") : 0) +
    (perk(u, "ambush") && edges(u).length ? 1 : 0) +
    (perk(u, "pack") && living(true).some((a) => a.i !== u.i && dist(a, u) <= 3)
      ? 1
      : 0)
  );
}
function tuneBlast(area, boost, safe) {
  for (const [v, n] of area.damage) {
    if (v.i >= 4) area.damage.set(v, n + boost);
    else if (safe) area.damage.delete(v);
  }
}
function rewardKill(u) {
  if (!u.hp || u.i >= 4) return;
  u.hp = min(u.maxHp, u.hp + perk(u, "feast"));
  if (perk(u, "rush") && phase === "player" && u.rushTurn !== turn) {
    u.rushTurn = turn;
    u.ap++;
    historyLog.unshift(names[u.i] + " · +1 AP");
  }
}

// Keep IDs 0–77 stable for old saves. Each branch gets two additional
// techniques plus two exclusive level-five options.
const ranks = [
  ["Instinkt", "Waffenbeherrschung", "Spezialausbildung"],
  ["Evolution", "Kampftechnik", "Modifikation"],
  ["Anpassung", "Spezialisierung", "Verbesserte Fähigkeit"],
  ["Mutation", "Meisterschaft", "Experimentelle Technik"],
  ["Apex-Fähigkeit", "Ultimative Technik", "Ultimative Fähigkeit"],
];
const advanced = [
  [
    ["Sturmtritt", "pace", 1],
    ["Dickschädel", "soak", 2],
    ["Stahlkoloss", "guard", 4],
    ["Bresche", "close", 4],
  ],
  [
    ["Witterung", "vision", 2],
    ["Zahnreihe", "crit", 12],
    ["Blutmond", "hunt", 3],
    ["Fressrausch", "feast", 8],
  ],
  [
    ["Schwergewicht", "guard", 2],
    ["Kraftreserve", "hp", 4],
    ["Flusstitan", "hp", 9],
    ["Unbeugsam", "regen", 4],
  ],
  [
    ["Sumpfblick", "vision", 2],
    ["Lederhaut", "soak", 2],
    ["Todesrolle", "crit", 35],
    ["Urzeitpanzer", "guard", 4],
  ],
  [
    ["Witterungsinstinkt", "vision", 2],
    ["Schlupfloch", "avoid", 12],
    ["Kanalnetz", "pace", 4],
    ["Überlebenskünstler", "avoid", 30],
  ],
  [
    ["Flinke Pfoten", "pace", 1],
    ["Finten", "crit", 12],
    ["Phantomschritt", "avoid", 32],
    ["Blitzstart", "first", 2],
  ],
  [
    ["Stoßzahn", "close", 2],
    ["Wildschweinleder", "guard", 2],
    ["Letztes Gefecht", "rage", 4],
    ["Rasender Keil", "dmg", 2],
  ],
  [
    ["Spürnase", "vision", 2],
    ["Jagdtrieb", "crit", 12],
    ["Alphatier", "aura", 4],
    ["Vollmond", "hunt", 3],
  ],
  [
    ["Schlägertrupp", "crit", 18],
    ["Ausholen", "dmg", 2],
    ["Knockout", "crit", 55],
    ["Abrissbirne", "dmg", 5],
  ],
  [
    ["Drachenklaue", "crit", 15],
    ["Ausfallschritt", "pace", 1],
    ["Klingentanz", "riposte", 1],
    ["Zwillingsstahl", "dmg", 3],
  ],
  [
    ["Streukreis", "aim", 12],
    ["Schrotkern", "crit", 16],
    ["Bunkerbrecher", "pierce", 1],
    ["Donnerrohr", "near", 6],
  ],
  [
    ["Anschlag", "long", 3],
    ["Hohlspitze", "crit", 12],
    ["Schützenkönig", "crit", 38],
    ["Freie Bahn", "pierce", 1],
  ],
  [
    ["Fernoptik", "vision", 3],
    ["Kopfschuss", "crit", 20],
    ["Adlerblick", "crit", 60],
    ["Todeszone", "far", 8],
  ],
  [
    ["Panzerband", "mag", 2],
    ["Zielcomputer", "crit", 10],
    ["Bleihagel", "dmg", 1],
    ["Dauerfeuer", "pin", 1],
  ],
  [
    ["Kompaktvisier", "aim", 12],
    ["Stakkato", "crit", 12],
    ["Straßenkrieg", "close", 3],
    ["Nadelstiche", "crit", 45],
  ],
  [
    ["Reservetrommel", "mag", 1],
    ["Messkopf", "long", 3],
    ["Erdbeben", "blast", 4],
    ["Splitterregen", "shrapnel", 1],
  ],
  [
    ["Spannhilfe", "aim", 12],
    ["Widerhakenspitze", "crit", 20],
    ["Nervengift", "toxin", 2],
    ["Schattenbolzen", "dmg", 5],
  ],
  [
    ["Brenntank", "mag", 2],
    ["Glutstrom", "blast", 1],
    ["Inferno", "blast", 4],
    ["Brandgas", "gas", 1],
  ],
  [
    ["Winde", "reach", 2],
    ["Stahlhaken", "barb", 2],
    ["Schockanker", "hookStun", 1],
    ["Reißleine", "barb", 6],
  ],
  [
    ["Zweitmagazin", "uses", 2],
    ["Dum-Dum", "impact", 2],
    ["Viper", "kitPoison", 1],
    ["Großkaliber", "impact", 5],
  ],
  [
    ["Skalpell", "impact", 2],
    ["Transfusion", "drain", 2],
    ["Giftklinge", "kitPoison", 1],
    ["Schattenschnitt", "impact", 5],
  ],
  [
    ["Rettungstrupp", "rescue", 4],
    ["Verbandstasche", "uses", 1],
    ["Lebensretter", "rescue", 12],
    ["Intensivmedizin", "med", 10],
  ],
  [
    ["Nachtsicht", "vision", 2],
    ["Batteriepack", "uses", 1],
    ["Satellitenbild", "radar", 3],
    ["Endlosflug", "uses", 5],
  ],
  [
    ["Schutzfeld", "wall", 3],
    ["Ladezelle", "uses", 1],
    ["Bastion", "wall", 9],
    ["Autopanzer", "guard", 4],
  ],
  [
    ["Klebemine", "reach", 2],
    ["Splitterkern", "charge", 2],
    ["Abschirmung", "chargeSafe", 1],
    ["Tiefensprengung", "charge", 6],
  ],
  [
    ["Ersatzspule", "uses", 1],
    ["Lichtbogen", "impact", 2],
    ["Blackout", "uses", 3],
    ["Überspannung", "impact", 6],
  ],
];
const effectText = {
  pace: "+@ Felder pro AP",
  soak: "Erster Treffer pro Runde −@ Schaden",
  guard: "Jede Runde +@ Schild",
  close: "+@ Primärschaden bis 2 Felder",
  vision: "+@ Sichtweite",
  crit: "+@ Prozentpunkte auf kritische Treffer",
  hunt: "+@ Primärschaden gegen Verwundete",
  feast: "Direkter Kill heilt @ LP",
  hp: "+@ maximale LP",
  regen: "Heile zu Rundenbeginn @ LP",
  avoid: "Gegnerische Schüsse −@ Prozentpunkte",
  first: "+@ AP im ersten Zug",
  rage: "+@ Primärschaden unter halben LP",
  dmg: "+@ Schaden pro Primärtreffer",
  aura: "Benachbarte Verbündete heilen @ LP pro Runde",
  riposte: "Ein zusätzlicher Nahkampfkonter pro Runde",
  aim: "+@ Prozentpunkte Präzision",
  pierce: "Ignoriere Deckungsabzug",
  near: "+@ Schaden bis 3 Felder",
  long: "+@ Reichweite, halber Distanzabzug",
  far: "+@ Schaden ab 8 Feldern",
  mag: "+@ Magazinplätze",
  pin: "Unterdrückung kostet den Feind einen weiteren AP",
  blast: "+@ Flächenschaden an Gegnern",
  shrapnel: "Granatwerfer verursacht zusätzlich Blutung",
  toxin: "Gift verursacht +@ Schaden pro Runde",
  gas: "Flammen vergiften getroffene Feinde",
  reach: "+@ Reichweite des Geräts",
  barb: "Heranziehen verursacht +@ Schaden",
  hookStun: "Herangezogene Feinde sind betäubt",
  uses: "+@ Geräteladungen",
  impact: "+@ Schaden der Sekundärwaffe",
  kitPoison: "Sekundärtreffer vergiften das Ziel",
  drain: "Messertreffer heilt dich um @ LP",
  rescue: "Wiederbelebung gibt +@ LP",
  med: "+@ Heilung",
  radar: "+@ Felder Scanradius",
  wall: "+@ Schild bei Aktivierung",
  charge: "+@ Sprengschaden gegen Feinde",
  chargeSafe: "Sprengladungen verschonen dein Team",
};
const birdSkills=[
 ["Polarfilter","Immun gegen Blendung","filter",1],
 ["Röntgenblick","Ignoriere 1 Rüstungspunkt","penetration",1],
 ["Weitsicht","+3 Sichtweite","vision",3],
 ["Fadenkreuz","+14 Prozentpunkte Präzision","aim",14],
 ["Sporntritt","+2 Primärschaden bis 2 Felder","close",2],
 ["Morgenrot","+2 AP im ersten Zug","first",2],
 ["Sollbruchstelle","Ignoriere 2 Rüstungspunkte und erhalte +15 Prozentpunkte Krit-Chance","penetration",2],
 ["Dicke Federn","Erster Treffer pro Runde −2 Schaden","soak",2],
 ["Glutkern","Ignoriere 1 Rüstungspunkt","penetration",1],
 ["Flachgang","Gegnerische Schüsse −12 Prozentpunkte","avoid",12],
 ["Nachschlag","+1 Primärschaden gegen Verwundete","hunt",1],
 ["Feldflasche","+2 LP pro Runde","regen",2],
 ["Hafenkneipe","Benachbarte Verbündete heilen 3 LP pro Runde","aura",3],
 ["Letzter Zug","+4 Primärschaden unter halben LP","rage",4]
];
const breachNames=["Brechkopf","Panzerklinge","Sabotgeschoss","Hartkern","Wolframkern","Gurtbrecher","Stahlspitze","Tandemladung","Panzerbolzen","Schmelzstrahl"];
const skillPool = (id) =>
  id>=206 ? 8+id-206 : id>=192 ? 26+Math.floor((id-192)/7) :
  isPower(id) ? speciesPool(id-182) : id < 78 ? Math.floor(id / 3) : Math.floor((id - 78) / 4);
function skill(id) {
  if (!Number.isInteger(id) || id < 0 || id >= 216) return null;
  if(id>=206)return [breachNames[id-206],"Primärwaffe ignoriert 2 Rüstungspunkte","piercing",2];
  if(id>=192)return birdSkills[id-192];
  if(isPower(id))return [...powers[id-182],"active",1];
  if (id < 78) return skills[skillPool(id)][id % 3];
  const [title, key, n] = advanced[skillPool(id)][(id - 78) % 4];
  return [
    title,
    effectText[key]
      .replace("@", n)
      .replace("+1 Felder", "+1 Feld")
      .replace("+1 Geräteladungen", "+1 Geräteladung"),
    key,
    n,
  ];
}
function branchIds(k) {
  if(k>=26)return Array.from({length:7},(_,i)=>192+(k-26)*7+i);
  const x = 78 + 4 * k;
  return [3 * k, 3 * k + 1, 3 * k + 2, x, x + 1, x + 2, x + 3];
}
function optionsFor(a, k) {
  const level = (a.perks?.length || 0) + 1;
  const ids = branchIds(k);
  const pool=level===5 ? ids.slice(5) : ids.slice(0,Math.min(5,level+2));
  if(level<5){
    if(k<8||k>=26)pool.push(182+(k>=26?k-18:k));
    if(k>=8&&k<18)pool.push(206+k-8);
  }
  return pool.filter((id) => !a.perks?.includes(id));
}
