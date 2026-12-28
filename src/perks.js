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
    ["Weitwinkel", "Scanradius 5 · markiert Feinde bis 3 Felder ums Ziel", "scan", 3],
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
const poolFor = (a) => [a.kind, 8 + a.w, 18 + a.kit];
const perk = (u, key) => u?.mods?.[key] || 0;
function bonuses(a) {
  const mods = {};
  for (const n of a.perks || []) {
    const [, , key, value] = skills[Math.floor(n / 3)][n % 3];
    mods[key] = (mods[key] || 0) + value;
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
