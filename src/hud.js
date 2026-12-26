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
  "Ton an / aus",
  "M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19",
  () => {
    noise = !noise;
    $("sound").classList.toggle("on", noise);
    sfx(450, 0.12);
    tip(noise ? "Ton an" : "Ton aus");
  },
);
button(
  "nav",
  "reset",
  "Training zurücksetzen (R)",
  "M3 5V11H9M3 11A9 9 0 1 1 5 18",
  () => {
    reset();
    tip("Training zurückgesetzt");
  },
);
button(
  "nav",
  "help",
  "Steuerung und Ziel",
  "M12 2A10 10 0 1 0 12.01 2M9 9A3 3 0 1 1 13 12Q12 12 12 14M12 17V17.2",
  () =>
    popup(
      "Freies Training",
      "<p>Am Pier kannst du alle vier Agenten und ihre Waffen ausprobieren. Die Wachen reagieren auf Treffer und bleiben zum Üben stehen. Es gibt noch keine Runden oder Lebenspunkte.</p><p>Wähle einen Agenten mit <em>1–4</em> oder per Klick. Klicke auf den Boden zum Laufen oder auf einen Gegner zum Angreifen. Im Nahkampf läuft dein Agent automatisch heran.</p><p><em>Leertaste</em> greift das nächste Ziel an. Mit <em>W</em> wechselst du die Primärwaffe. Ziehe die Karte zum Verschieben und zoome mit dem Mausrad oder ±.</p><p><em>G</em> Raster &nbsp; · &nbsp; <em>C</em> Zentrieren &nbsp; · &nbsp; <em>R</em> Zurücksetzen</p>",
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
button("zoom", "minus", "Verkleinern", "M5 12H19", () => zoom(0.8));
function popup(title, body) {
  dlg.innerHTML =
    "<h2>" +
    title +
    "</h2>" +
    body +
    '<button class="exit">Zurück zum Pier</button>';
  dlg.lastChild.onclick = () => dlg.close();
  dlg.showModal();
}
$("weapon").innerHTML =
  icon("M3 7H20L16 3M21 17H4L8 21") + "<span>Waffe</span>";
$("weapon").onclick = () => {
  if (motion) return;
  let u = people[selected];
  popup(
    names[selected] + " · Primärwaffe",
    weapons
      .map(
        (w, i) =>
          '<button data-w="' +
          i +
          '" class="' +
          (u.w === i ? "on" : "") +
          '">' +
          w +
          "<small>" +
          info[i] +
          "</small></button>",
      )
      .join(""),
  );
  dlg.querySelectorAll("[data-w]").forEach(
    (b, i) =>
      (b.onclick = () => {
        u.w = i;
        dlg.close();
        cards();
        tip(weapons[i] + " ausgerüstet");
        sfx(320, 0.15);
      }),
  );
};
$("hit").innerHTML =
  icon("M12 4A8 8 0 1 0 12.01 4M12 1V7M12 17V23M1 12H7M17 12H23M12 12H12.1") +
  "<span>ANGRIFF</span>";
$("hit").onclick = () => {
  if (motion) return;
  let u = people[selected],
    a = people
      .slice(4)
      .map((v) => ({ v, p: path(u, v, true) }))
      .filter((e) => u.w >= 2 || e.p)
      .sort((a, b) =>
        u.w < 2 ? a.p.length - b.p.length : dist(u, a.v) - dist(u, b.v),
      );
  if (a.length) command(a[0].v);
  else tip("Kein Ziel erreichbar");
};
function cards() {
  let panel = $("squad");
  panel.replaceChildren();
  for (let i = 0; i < 4; i++) {
    let b = document.createElement("button"),
      c = canvas(72, 72);
    c.getContext("2d").drawImage(faces[i], 0, 0, 72, 72);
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
    b.onclick = () => choose(i);
    panel.append(b);
  }
}
function choose(i) {
  if (motion) return;
  selected = i;
  cards();
  sfx(510, 0.095, 0.058, 0.2);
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
  tip(names[i] + "  /  " + weapons[people[i].w], 850);
}
