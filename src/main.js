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
function addCrew(sheet){
  const temp=canvas(sheet.width,sheet.height), g=temp.getContext("2d");
  g.drawImage(sheet,0,0);
  const a=g.getImageData(0,0,temp.width,temp.height), p=a.data;
  for(let i=0;i<p.length;i+=4){
    const spill=min(p[i],p[i+2])-p[i+1];
    if(spill>90 && p[i]>130)p[i+3]=0;
    else if(spill>35 && p[i+1]<65){p[i]=min(p[i],p[i+1]+14);p[i+2]=min(p[i+2],p[i+1]+20)}
  }
  g.putImageData(a,0,0);
  for(let row=0;row<2;row++)for(let col=0;col<3;col++){
    const face=canvas(180,180);
    face.getContext("2d").drawImage(temp,col*256,row*256,256,256,0,0,180,180);
    if(col<2)(row?backs:faces)[8+col]=face;
    else (row?insectBacks:insectFaces)[8]=face;
  }
  for(const kind of [11,13]){
    const f=canvas(180,180),prior=c;
    c=f.getContext("2d");c.translate(90,kind===11?122:96);c.scale(1.7,1.7);
    if(kind===11)roach(0,0,false);else dragonfly(0,false);
    insectFaces[kind-4]=insectBacks[kind-4]=f;c=prior;
  }
}
function sliceMaritimeAtlas(sheet){
  for(let col=0;col<4;col++)for(let row=0;row<2;row++){
    const f=canvas(240,240);
    f.getContext("2d").drawImage(sheet,col*256,row*256,256,256,0,0,240,240);
    (row?insectBacks:insectFaces)[10+col]=f;
  }
}
async function boot() {
  const birds=new Image(),maritime=new Image();
  maritime.src="data:image/webp;base64,@@maritime";
  birds.src="data:image/webp;base64,@@crew11";
  mantisSheet.src = "data:image/png;base64,@@mantis";
  insectSheet.src = "data:image/png;base64,@@insect";
  sky.src = "data:image/png;base64,@@sky";
  sheet.src = "data:image/png;base64,@@face";
  rearSheet.src = "data:image/png;base64,@@rear";
  await Promise.all([
    birds.decode(),maritime.decode(),sky.decode(),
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
  addCrew(birds);
  sliceMaritimeAtlas(maritime);
  $("goal").onclick = findObjective;
  $("interact").onclick = interact;
  resize();
  floor();
  reset();
  openDraft(true);
  requestAnimationFrame(frame);
}
boot();
