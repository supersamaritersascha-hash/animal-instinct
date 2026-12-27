// Jointed thorax art shares the agent rig, weapon grips and cover poses.
function beetleBody(i, rear, step) {
  const [shade, mid, lit, glint] = [
    ["#10304a", "#176071", "#22a7a5", "#71ffe2"],
    ["#421f39", "#873735", "#dd642c", "#ffc363"],
    ["#281b4e", "#534084", "#9563cb", "#e2b2ff"],
  ][i - 8];
  const heavy = i === 10,
    stag = i === 9;
  c.save();
  c.lineCap = "butt";
  const plate = (x, y, w, h) => {
    const cut = Math.min(5, round(w / 4));
    poly(
      ink,
      x + cut,
      y,
      x + w - cut,
      y,
      x + w,
      y + cut,
      x + w,
      y + h - 3,
      x + w - 4,
      y + h,
      x + 3,
      y + h,
      x,
      y + h - 4,
      x,
      y + cut,
    );
    poly(
      shade,
      x + 2,
      y + cut,
      x + cut,
      y + 2,
      x + w - cut,
      y + 2,
      x + w - 2,
      y + cut,
      x + w - 2,
      y + h - 4,
      x + 4,
      y + h - 2,
      x + 2,
      y + h - 5,
    );
    poly(
      mid,
      x + 2,
      y + cut,
      x + cut,
      y + 2,
      x + w - cut,
      y + 2,
      x + w - 3,
      y + cut,
      x + w - 6,
      y + h * 0.61,
      x + 4,
      y + h * 0.7,
    );
    rect(lit, x + cut, y + 2, w - cut * 2, 3);
    rect(glint, x + cut + 1, y + 2, 4, 1);
  };
  // Elytra and the small second pair of articulated arms.
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    c.rotate(0.05 * sin(step + d));
    poly(ink, 4, -47, 19, -46, 25, -35, 27, -16, 11, -22);
    poly(mid, 9, -44, 17, -43, 23, -34, 24, -20, 14, -27);
    line(lit, 2, 17, -40, 21, -33, 23, -25);
    const elbow = -22 + round(sin(step + d) * 3);
    line(ink, 6, 12, -30, 23, elbow, 17, -14);
    line(lit, 2, 12, -30, 23, elbow, 17, -14);
    rect(ink, 15, -18, 6, 6);
    rect(mid, 16, -17, 4, 3);
    c.restore();
  }
  plate(-16, -49, 33, 32);
  for (let y = -34; y <= -22; y += 6) {
    rect(ink, -11, y, 24, 5);
    rect("#35435b", -9, y, 20, 2);
  }
  if (rear) {
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      plate(0, -47, 17, 30);
      line(lit, 2, 5, -42, 5, -26);
      rect(glint, 8, -38, 4, 4);
      c.restore();
    }
  } else {
    poly(ink, -14, -44, 14, -44, 9, -33, 0, -29, -10, -34);
    poly(lit, -12, -42, 0, -38, 12, -42, 7, -36, 0, -33, -8, -36);
    rect(glint, -2, -39, 5, 4);
  }
  for (const x of [-23, 10]) plate(x, -45, 15, 13);
  c.translate(rear ? -2 : 3, round(sin(time * 3 + i)));
  const w = heavy ? 19 : 16;
  plate(-w, -72, 2 * w, 27);
  if (stag) {
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      poly(ink, 5, -68, 12, -82, 8, -92, 18, -84, 17, -76, 11, -67);
      poly(lit, 8, -69, 14, -82, 12, -87, 16, -83, 15, -77, 10, -69);
      poly(ink, 14, -79, 6, -82, 12, -75);
      c.restore();
    }
  } else if (heavy) {
    poly(ink, -5, -68, -1, -83, 9, -92, 6, -81, 13, -82, 6, -68);
    poly(lit, -2, -70, 1, -82, 6, -87, 3, -78, 9, -80, 4, -70);
    line(glint, 2, -1, -70, 1, -81);
  } else
    for (const d of [-1, 1]) {
      const end = -84 + round(sin(time * 4 + d) * 2);
      line(ink, 4, 8 * d, -68, 15 * d, -79, 21 * d, end);
      line(lit, 2, 8 * d, -68, 15 * d, -79, 21 * d, end);
      rect(glint, 21 * d - 2, end - 2, 4, 4);
    }
  if (rear) {
    rect(shade, -2, -70, 4, 23);
    for (const x of [-10, 5]) rect(lit, x, -57, 6, 2);
  } else {
    for (const d of [-1, 1]) {
      c.save();
      c.translate(3, 0);
      c.scale(d, 1);
      poly(ink, 1, -59, 13, -65, 13, -56, 6, -53, 2, -54);
      poly("#ff354d", 3, -58, 11, -62, 10, -57, 5, -55);
      rect("#ffefab", 7, -59, 3, 2);
      poly(ink, 5, -53, 12, -54, 9, -45, 1, -40, 5, -48);
      poly("#dbb989", 7, -52, 10, -52, 8, -46, 4, -44, 7, -49);
      c.restore();
    }
    rect(lit, 1, -65, 4, 10);
    rect(glint, 2, -65, 2, 5);
    line(ink, 2, -13, -62, -6, -64, -1, -61);
  }
  c.restore();
}
