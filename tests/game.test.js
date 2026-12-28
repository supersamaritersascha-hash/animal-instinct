import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { route } from "../src/combat/route.js";
const start = { x: 0, y: 0 },
  end = { x: 2, y: 0 };
const outside = (x, y) => x < 0 || y < 0 || x >= 12 || y >= 12;
test("Nahkampf endet vor dem Gegner", () =>
  assert.deepEqual(route(start, end, true, outside), [{ x: 1, y: 0 }]));
test("Umweg um eine Kiste ohne diagonales Abkürzen", () =>
  assert.equal(
    route(start, end, false, (x, y) => outside(x, y) || (x === 1 && y === 0))
      .length,
    4,
  ));
test("Eingeschlossene Figur", () =>
  assert.equal(
    route(start, end, false, () => true),
    null,
  ));
test("Freie Startfelder", () => {
  const { units, cargo, lights } = JSON.parse(readFileSync("maps/pier09.json"));
  assert.equal(new Set(units.map(String)).size, 8);
  for (const [x, y] of units)
    assert.ok(
      !outside(x, y) &&
        ![...cargo, ...lights].some(
          ([a, b, t, w = 1, d = 1]) =>
            x >= a && x < a + w && y >= b && y < b + d,
        ),
    );
});
test("Offlineversion enthält alle sechs Bilder, beide Schriften und gültiges JavaScript", () => {
  const html = readFileSync("dist/index.html", "utf8");
  assert.equal(html.match(/base64,/g).length, 8);
  assert.ok(!html.includes("@@"));
  new Function(html.split("<script>")[1].split("</script>")[0]);
});
