const rearSheet = new Image(),
  backs = [];
function sliceAtlas(sheet, faces) {
  let a = canvas(sheet.width, sheet.height),
    g = a.getContext("2d", { willReadFrequently: true });
  g.drawImage(sheet, 0, 0);
  let im = g.getImageData(0, 0, a.width, a.height),
    p = im.data;
  for (let k = 0; k < p.length; k += 4) {
    if (p[k] > 135 && p[k + 1] < 65 && p[k + 2] > 130) p[k + 3] = 0;
    else if (p[k + 2] > 110 && p[k + 1] < 45 && p[k] > 100) p[k + 3] = 0;
  }
  g.putImageData(im, 0, 0);
  for (let i = 0; i < 8; i++) {
    let f = canvas(180, 180);
    f.getContext("2d").drawImage(
      a,
      ((i % 4) * a.width) / 4,
      ((i >> 2) * a.height) / 2,
      a.width / 4,
      a.height / 2,
      0,
      0,
      180,
      180,
    );
    faces.push(f);
  }
}
function sliceInsectAtlas() {
  const cellW = insectSheet.width / 4, cellH = insectSheet.height / 2;
  for (let i = 0; i < 4; i++) {
    for (let row = 0; row < 2; row++) {
      const f = canvas(180, 180);
      f.getContext("2d").drawImage(insectSheet, i * cellW, row * cellH,
        cellW, cellH, 0, 0, 180, 180);
      (row ? insectBacks : insectFaces).push(f);
    }
  }
}
function sliceMantisAtlas() {
  const cw=mantisSheet.width/4, ch=mantisSheet.height/2;
  for(let col=0;col<4;col++)for(let row=0;row<2;row++){
    const f=canvas(180,180);
    f.getContext("2d").drawImage(mantisSheet,col*cw,row*ch,cw,ch,0,0,180,180);
    if(col<3)(row?insectBacks:insectFaces).push(f);
    else if(row)mantisBack=f;
    else mantisFront=f;
  }
}
async function boot() {
  mantisSheet.src = "data:image/png;base64,@@mantis";
  insectSheet.src = "data:image/png;base64,@@insect";
  sky.src = "data:image/png;base64,@@sky";
  sheet.src = "data:image/png;base64,@@face";
  rearSheet.src = "data:image/png;base64,@@rear";
  await Promise.all([
    sky.decode(),
    rearSheet.decode(),
    sheet.decode(),
    insectSheet.decode(),
    mantisSheet.decode(),
    document.fonts.load("20px hud"),
  ]);
  sliceAtlas(sheet, faces);
  sliceAtlas(rearSheet, backs);
  sliceInsectAtlas();
  sliceMantisAtlas();
  $("goal").onclick = findObjective;
  $("interact").onclick = interact;
  resize();
  floor();
  reset();
  openDraft(true);
  requestAnimationFrame(frame);
}
boot();
