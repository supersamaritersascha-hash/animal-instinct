import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = (p) => readFileSync(p, "utf8");
const json = (p) =>
  JSON.stringify(JSON.parse(read(p))).replaceAll("<", "\\u003c");
const assets = {
  crew11:"characters/crew11.webp",
  maritime:"characters/maritime.webp",
  insect:"characters/insect.png",
  mantis:"characters/mantis.png",
  pibbles: "characters/pibbles.webp",
  hq:"environment/hq.webp",
  sky: "environment/harbor.png",
  face: "characters/torso.png",
  rear: "characters/rear.png",
  normal: "fonts/BarlowCondensed_700Bold.ttf",
  display: "fonts/BarlowCondensed_700Bold_Italic.ttf",
};
// Die Spiellogik teilt sich einen abgeschlossenen Gültigkeitsbereich.
const parts = [
  "state",
  "recon",
  "camera",
  "audio",
  "combat/equipment",
  "combat/advanced",
  "combat/syndicate",
  "combat/rules",
  "combat/tactics",
  "combat/turns",
  "hud",
  "arsenal",
  "render/equipment",
  "movement",
  "controls",
  "render/draw",
  "render/pier",
  "render/architecture",
  "render/pose",
  "render/beetles",
  "render/agents11",
  "render/actors",
  "combat/actions",
  "render/effects",
  "render/tactics",
  "render/fog",
  "render/intel",
  "render/scene",
  "blocks",
  "render/blocks",
  "combat/powers",
  "variants",
  "lab",
  "operation",
  "headquarters",
  "draft",
  "perks",
  "campaign",
  "comms",
  "mantis",
  "districts",
  "main",
];
const body = parts.map((p) => read("src/" + p + ".js")).join("\n;\n");
const js = [
  '"use strict";',
  "const {names,weapons,info,extras}=" + json("data/catalog.json") + ";",
  "const neonMap=" +
    json("maps/neon.json") +
    ",glassMap=" +
    json("maps/glass.json") +
    ";",
  "const terminal=" + json("maps/terminal.json") + ";",
  "const pier=" + json("maps/pier09.json") + ";",
  read("src/combat/route.js").replace(/^export /, ""),
  "const samples=" +
    JSON.stringify(
      [
        "bat",
        "blade",
        "shotgun",
        "rifle",
        "reload",
        "step0",
        "step1",
        "step2",
        "step3",
        "boom",
        "sniper",
        "bow",
        "flame",
        "tube",
        "mg",
        "compact",
        "pistol",
        "rotor",
        "magnum", "light", "medium", "heavy",
      ].map((name) =>
        readFileSync("assets/audio/" + name + ".wav").toString("base64"),
      ),
    ) +
    ";",
  "const soundtrack=" +
    JSON.stringify(readFileSync("assets/audio/pier09.mp3").toString("base64")) +
    ";",
  body,
].join("\n");
let html = read("src/index.html")
  .replace("@@styles", () => read("src/ui.css")+"\n"+read("src/headquarters.css")+read("src/tactical.css"))
  .replace("@@game", () => js);
html = html.replace(/@@(\w+)/g, (_, key) =>
  readFileSync("assets/" + assets[key]).toString("base64"),
);
html = html.replace(
  "</body>",
  () =>
    '<template id="font-license">' +
    read("assets/fonts/OFL.txt").replaceAll("<", "&lt;") +
    "</template></body>",
);
mkdirSync("dist", { recursive: true });
writeFileSync("dist/index.html", html);
