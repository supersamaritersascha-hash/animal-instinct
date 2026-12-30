// Coordinates in these helpers are in map tiles. Z remains in screen pixels.
function iso(x, y, z = 0) {
  const [a, b] = groundPos({ x, y });
  return [a, b - z];
}
function plane(color, x, y, w, d, h = 0) {
  poly(
    color,
    ...iso(x, y, h),
    ...iso(x + w, y, h),
    ...iso(x + w, y + d, h),
    ...iso(x, y + d, h),
  );
}
function block3(x, y, w, d, z, h, top, face, side) {
  const [u, v] = viewDelta(1, 0),
    [s, t] = viewDelta(0, 1);
  const X = x + (u + v > 0 ? w : 0),
    Y = y + (s + t > 0 ? d : 0);
  poly(
    face,
    ...iso(x, Y, z),
    ...iso(x + w, Y, z),
    ...iso(x + w, Y, z + h),
    ...iso(x, Y, z + h),
  );
  poly(
    side,
    ...iso(X, y, z),
    ...iso(X, y + d, z),
    ...iso(X, y + d, z + h),
    ...iso(X, y, z + h),
  );
  plane(top, x, y, w, d, z + h);
}
function drawSeaSurface(){
  c.save();
  const sea=c.createLinearGradient(0,0,W,H);sea.addColorStop(0,"#0b2f3d");sea.addColorStop(.5,"#164758");sea.addColorStop(1,"#081d34");
  rect(sea,0,0,W,H);
  for(let i=0;i<110;i++){
    const x=(i*173.7+time*(7+i%5))%(W+180)-90,y=(i*219.7+time*.7)%(H+20)-10;
    const w=12+i%7*8;
    oval("#77dadd14",x,y,w,1.3);
    line(i%4?"#69b2b027":"#c0f5dd3c",1,x-w,y,x-5,y-2,x+w,y);
  }
  c.restore();
}
const shipOutline=[[12.5,-.1],[18.5,3],[18.5,22],[16.5,24.5],[8.5,24.5],[6.5,22],[6.5,3]];
function drawShipGround(){
  // Main hull has straight sheer lines and a pointed bow, while the
  // tactical deck is discretized into complete cells safely inside it.
  const contour=shipOutline;
  const edges=contour.map((a,i)=>{
    const b=contour[(i+1)%contour.length],dx=b[0]-a[0],dy=b[1]-a[1];
    // Polygon uses the same winding in all four camera views.
    const [vx,vy]=viewDelta(dy,-dx);
    return {a,b,near:vx+vy>0,z:groundPos({x:(a[0]+b[0])/2,y:(a[1]+b[1])/2})[1]};
  }).sort((a,b)=>a.z-b.z);
  // Broken foam streaks trail the stern at the waterline, not solid wedges.
  for(let i=0;i<48;i++){
    const r=(i*17%47)/47,y=24.6+(i%11)*.16,x=12.5+(r-.5)*(7+(y-24.6)*2.5);
    line(i%4?"#68b7c034":"#b9e8d64a",1.3,...iso(x,y,-73),...iso(x+.12,y+.35+(i%3)*.10,-73));
  }
  for(const {a,b,near} of edges){
    if(!near)continue;
    poly("#0b2538",...iso(...a),...iso(...b),...iso(...b,-70),...iso(...a,-70));
    poly("#762f39",...iso(...a,-42),...iso(...b,-42),...iso(...b,-68),...iso(...a,-68));
    line("#b2524d",2,...iso(...a,-41),...iso(...b,-41));
    line("#153f50",3,...iso(...a,-17),...iso(...b,-17));
    line("#a3b8c2",3,...iso(...a,-3),...iso(...b,-3));
    line("#6cbdc987",3,...iso(...a,-72),...iso(...b,-72));
  }
  poly("#637574",...contour.flatMap(p=>iso(...p)));
  for(const [y,l,r] of pier.hullRows)for(let x=l;x<=r;x++){
    blockSprite(pier.tiles[x*size+y]||"shipDeck",...groundPos({x,y}),(x+y)%4);
    if([12,13].includes(x)&&y>4&&y<19&&y%2===0){
      const offset=x===12?-.43:.38;
      plane("#e6cca689",x+offset,y-.28,.045,.58);
    }
    if([4,9,14,19,23].includes(y)&&x>=9&&x<=16&&x%2===0)
      plane("#c8d8d27d",x-.38,y-.035,.73,.075);
  }
  for(const r of pier.buildings||[])if(r.kind==="bridge"){
    for(let i=0;i<r.w;i++)for(let j=0;j<r.d;j++){
      const x=r.x+i-.5,y=r.y+j-.5;
      plane((i+j)%2?"#53696e":"#5b7176",x+.025,y+.025,.95,.95);
      for(let k=1;k<5;k++)plane("#95a5a52b",x+.06,y+k*.19,.88,.015);
      plane("#243c4a",x+.03,y+.03,.94,.025);
    }
    for(let i=0;i<r.w;i++)plane("#c8b47e90",r.x+i-.43,r.y+.48,.86,.06);
  }
  for(const {a,b} of edges)line("#b8cbd0",2.5,...iso(...a),...iso(...b));
  // Anchor chain motif, painted loading lane numbers and stern boarding stripes.
  for(let y=1;y<=2;y++)for(const x of [12,13]){
    const [a,b]=iso(x,y);oval("#38372c",a,b,8,4);oval("#cbb077",a,b,5,2);
  }
  for(let x=10;x<=15;x++)plane("#ecc969ad",x-.38,24-.45,.26,.88);
  for(const [x,y,label] of [[12,4,"BOW"],[12,9,"01"],[12,14,"02"],[12,19,"03"],[12,23,"STERN"]]){
    const [a,b]=iso(x,y);c.save();c.translate(a,b);
    // Flat painted decals face the screen, skewed as the deck isometric plane.
    c.globalAlpha=.6;c.fillStyle="#e1dfc2";c.font="bold 19px monospace";c.textAlign="center";
    c.transform(1,-3/7,1,3/7,0,0);c.fillText(label,0,5);c.restore();
  }
}
function shipRailItems(){
  if(pier.area!=="ship")return [];
  const items=[];
  for(let i=0;i<shipOutline.length;i++){
    const a=shipOutline[i],b=shipOutline[(i+1)%shipOutline.length],n=Math.ceil(hypot(b[0]-a[0],b[1]-a[1])/.9);
    for(let j=0;j<n;j++){
      const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n],
        q=[a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n];
      items.push({shipRail:[p,q],z:groundPos({x:(p[0]+q[0])/2,y:(p[1]+q[1])/2})[1]});
    }
  }
  return items;
}
function drawShipRail(a,b){
  for(const h of [13,26]){
    line("#091a29",5,...iso(...a,h),...iso(...b,h));
    line(h===26?"#e1e2d5":"#a4b8b8",2.3,...iso(...a,h),...iso(...b,h));
  }
  for(const p of [a,b]){
    line("#102638",5,...iso(...p),...iso(...p,28));
    line("#c8d8d4",2.5,...iso(...p),...iso(...p,28));
  }
}
function districtGround() {
  if (pier.theme === "city") {
    // Two parking lanes, four travel lanes and two continuous sidewalks.
    plane("#182036", 7.5, -0.5, 8, 24);
    for (const x of [6.5, 15.5])
      for (let y = 0; y < size; y++) {
        plane(y % 2 ? "#465062" : "#424b60", x, y - 0.5, 1, 0.97);
        plane("#a1b4c6", x === 6.5 ? 7.4 : 15.5, y - 0.5, 0.1, 0.95);
        if (y % 5 === 0)
          for (let k = 0; k < 6; k++)
            plane(ink, x + 0.15 + k * 0.1, y - 0.28, 0.06, 0.36);
      }
    for (let i = 0; i < 42; i++) {
      const [a, b] = iso(8 + rand() * 7, rand() * 23);
      for (let n = 0; n < 12; n++)
        rect(
          i % 2 ? "#925fa222" : "#63c8f024",
          a + rand() * 18 - 9,
          b + n * 2,
          8 + rand() * 32,
          1,
        );
    }
    for (const x of [11.39, 11.55]) plane("#ffb645", x, -0.5, 0.06, 24);
    for (let y = 0; y < 24; y++) {
      for (const x of [9.5, 13.43]) plane("#a0b7cb", x, y - 0.5, 0.055, 0.95);
      if (y % 2 === 0)
        for (const x of [10.47, 12.47])
          plane("#aec3d6", x, y - 0.42, 0.055, 0.96);
      for (let i = 0; i < 65; i++)
        plane(
          rand() < 0.5 ? "#878ab51e" : "#00081830",
          7.55 + rand() * 7.8,
          y - 0.5 + rand(),
          0.02 + rand() * 0.07,
          0.04 + rand() * 0.32,
        );
    }
    for (let x = 7.65; x < 15.4; x += 0.48)
      plane("#c0d0dd", x, 10.68, 0.29, 1.52);
    for (const [x, y, t, w, d] of pier.cargo)
      if (t >= 6 && t <= 9 && x < 16) {
        for (const j of [y - 0.49, y + d - 0.55])
          plane("#bbcadd", x - 0.4, j, w - 0.15, 0.05);
      }
    for (const y of [2, 8, 13, 16, 21]) {
      for (const x of [7.6, 15.4]) {
        const [a, b] = iso(x, y);
        glow(x < 10 ? "#ff349147" : "#24abff59", a, b, 185, 77);
        for (let j = 0; j < 20; j++)
          rect(
            x < 10 ? "#fd6ac62f" : "#42eaf832",
            a + rand() * 94 - 50,
            b + rand() * 92 - 46,
            6 + rand() * 36,
            2,
          );
      }
    }
  } else if (pier.theme === "garden") {
    gardenFrame();
    plane("#173e38", -0.5, -0.5, 26, 26);
    for (let i = 0; i < size; i++)
      for (let j = 0; j < size; j++) {
        const radius = hypot(i - 12.5, j - 12.5),
          path =
            abs(radius - 6) < 1.05 ||
            abs(i - 12.5) < 1 ||
            abs(j - 12.5) < 1 ||
            abs(radius - 10) < 0.85;
        plane(
          path
            ? (i + j) % 2
              ? "#506b67"
              : "#465e5b"
            : (i * j) % 3
              ? "#19473d"
              : "#1d5143",
          i - 0.49,
          j - 0.49,
          0.98,
          0.98,
        );
        const [a, b] = iso(i, j);
        for (let n = 0; n < 12; n++)
          rect(
            path ? "#16353542" : "#a1eb683f",
            a + rand() * 50 - 25,
            b + rand() * 22 - 11,
            rand() * 8 + 1,
            2,
          );
      }
    for (const rad of [4.8, 7.15, 10.95])
      for (let j = 0; j < 128; j++) {
        const point = (n) =>
          iso(12.5 + cos((n * PI) / 64) * rad, 12.5 + sin((n * PI) / 64) * rad);
        line(j % 4 ? "#072025" : "#84eebd", 4, ...point(j), ...point(j + 1));
      }
    for (const x of [6.3, 18.7])
      for (let y = 1; y < 25; y++) {
        plane("#092828", x, y - 0.5, 0.14, 0.99);
        plane("#73aaa2", x, y - 0.5, 0.045, 0.99);
        plane("#a9df63", x, y - 0.5, 0.14, 0.11);
      }
  }
  for (const r of pier.buildings || []) {
    for (let i = 0; i < r.w; i++)
      for (let j = 0; j < r.d; j++) {
        const palette =
          r.kind === "club"
            ? ["#562b63", "#2c2658"]
            : r.kind === "cafe"
              ? ["#9a6763", "#473340"]
              : r.kind === "arcade"
                ? ["#2e2c53", "#282441"]
                : ["#455968", "#384c59"];
        plane(palette[(i + j) % 2], r.x + i - 0.5, r.y + j - 0.5, 0.99, 0.99);
      }
    for (const [x, y, dx, dy] of r.doors) {
      const [a, b] = iso(x + dx * 0.7, y + dy * 0.7);
      glow(r.color + "68", a, b, 103, 49);
      const [u, v] = viewDelta(dx, dy),
        h = u - v,
        k = u + v;
      line(r.color, 4, a + 17 * h, b, a, b - 8 * k, a - 17 * h, b);
    }
  }
}
function drawWall(w, cut) {
  const { r, x, y, dx, dy, n, len, glass, door } = w;
  const [u, v] = viewDelta(dx, dy),
    h = u - v,
    k = u + v;
  if (k < 0 && !cut) return;
  const [a, b] = iso(x + dx * 0.5, y + dy * 0.5);
  c.save();
  c.translate(a, b);
  c.transform(1, (-h * k * 3) / 7, 0, 1, 0, 0);
  const color = r.color,
    dark = r.kind==="bridge"?(h*k>0?"#788e96":"#b3c5c6"):(h * k > 0 ? "#172437" : "#20354a");
  if (w.broken) {
    rect("#a0effa", -27, -3, 54, 3);
    for (const i of [-26, 17]) poly("#88ccdaa8", i, 0, i + 9, 0, i + 3, -14);
    if (!cut) {
      rect(ink, -28, -92, 56, 17);
      rect(color, -28, -79, 56, 3);
      for (const j of [-28, 24]) rect(dark, j, -80, 5, 80);
    }
    c.restore();
    return;
  }
  if (cut && k > 0) {
    if(r.kind==="bridge"){c.restore();return;}
    if (!door) {
      rect(ink, -28, -14, 57, 15);
      rect(glass ? "#529ba7" : color, -28, -14, 57, 3);
      rect("#324459", -28, -10, 57, 8);
    } else rect(color, -28, -2, 56, 4);
    c.restore();
    return;
  }
  if(r.kind==="bridge"&&!door){
    rect(dark,-28,-92,57,93);
    if(dy===-1||glass){
      // Panoramic bridge glazing nearly fills each bay.
      rect("#142c3d",-27,-83,55,53);rect("#326778",-24,-80,49,47);
      rect("#70b5c5",-22,-78,45,43);
      poly("#bdedf061",-22,-78,-8,-78,16,-35,1,-35);
      line("#d7e9e9",1.3,-22,-77,23,-77);line("#224759",3,-23,-34,24,-34);
      rect("#bdd4d7",-27,-82,3,53);rect("#263f4c",24,-82,4,53);
    }else{
      rect("#80969a",-23,-78,46,43);
      rect("#dbe6df",-23,-79,46,3);rect("#526b75",-23,-35,46,3);
      rect("#536c75",-20,-74,4,34);
    }
    rect("#863e39",-28,-23,57,8);rect("#25394b",-28,-5,57,5);
    rect("#dce4db",-28,-93,57,7);c.restore();return;
  }
  if (!door) {
    rect(dark, -28, -92, 57, 93);
    for (let i = 0; i < 9; i++) {
      rect("#030e1e55", -28, -9 - i * 9, 56, 2);
      rect("#030e1e55", i % 2 ? 7 : -13, -16 - i * 9, 2, 7);
    }
    if (glass) {
      rect(ink, -27, -69, 55, 53);
      rect(color + "80", -24, -65, 49, 45);
      rect("#0a1a31", -23, -64, 47, 38);
      for (let j = -20; j < 22; j += 11)
        rect(color + "7a", j, -46 + (j % 8), 8, 19 - (j % 8));
      poly("#b3fcff43", -24, -64, -11, -64, 14, -26, 1, -26);
      rect("#101a30", -2, -65, 4, 43);
      rect("#13223a", -24, -54, 49, 4);
      rect(color, -26, -20, 53, 3);
    } else {
      rect("#3f5368", -26, -91, 6, 88);
      rect("#0a1220", -20, -91, 3, 88);
      if (n === 0 || n === len - 1) {
        rect(ink, 9, -67, 9, 47);
        rect(color, 11, -63, 4, 39);
      } else for (let j = 0; j < 6; j++) rect(ink, -14, -50 + j * 4, 32, 2);
    }
    rect(ink, -28, -7, 57, 7);
    rect("#536478", -28, -10, 57, 3);
  } else {
    const open =
      w.open;
    rect("#09141e", -28, -92, 56, 18);
    if (!open) {
      rect("#122b3b", -26, -75, 52, 75);
      for (let i = -23; i < 20; i += 24) {
        rect("#30556c", i, -69, 21, 64);
        rect("#0d2032", i + 2, -64, 17, 28);
        rect(color, i + 3, -63, 15, 2);
        rect(yellow, i + 7, -30, 6, 3);
      }
    }
    for (const j of [-28, 23]) {
      rect(ink, j, -79, 6, 79);
      rect(color, j + 1, -72, 3, 68);
    }
    rect(color, -28, -78, 56, 4);
    rect(color, -27, -3, 54, 4);
  }
  rect(ink, -28, -93, 57, 11);
  rect(color, -28, -87, 57, 3);
  c.restore();
}
function bridgeCutWalls(){
  const result=[];
  for(const r of pier.buildings||[])if(r.kind==="bridge"&&openRoom(r))
    for(const w of r.walls){
      const [u,v]=viewDelta(w.dx,w.dy);
      if(u+v<=0||w.broken)continue;
      result.push({bridgeWall:w,z:groundPos({x:w.x+w.dx*.5,y:w.y+w.dy*.5})[1]+.5});
    }
  return result;
}
function drawBridgeCutWall(w){
  const [u,v]=viewDelta(w.dx,w.dy),h=u-v,k=u+v;
  const [a,b]=iso(w.x+w.dx*.5,w.y+w.dy*.5);
  c.save();c.translate(a,b);c.transform(1,-h*k*3/7,0,1,0,0);
  // Translucent upper facade retains the shape even with cutaway active.
  // Lower sill is readable, but does not hide a playable agent behind it.
  if(!w.door){
    const glass=w.dy===-1||w.glass;
    rect("#90a9ac9c",-28,-30,56,30);
    rect("#c9d9d4c9",-28,-30,56,3);
    rect("#863e39b8",-28,-19,56,6);
    rect("#233e50ba",-28,-4,56,4);
    rect(glass?"#78cfd72e":"#80979b39",-26,-83,52,53);
    if(glass){
      poly("#d4f7f336",-24,-81,-11,-81,14,-33,1,-33);
      line("#b9e5e68b",1.4,-24,-81,24,-81);
    }
    rect("#b5ced0a8",-28,-87,4,57);rect("#304b5fa6",24,-87,4,57);
    rect("#d5e0dba8",-28,-92,56,6);
  }else{
    rect("#182f43a8",-28,-92,56,12);
    for(const x of [-28,24])rect("#9cc6c6bd",x,-81,4,81);
    if(!w.open){rect("#21485f60",-23,-78,46,78);rect("#a7c7ce88",-1,-78,2,78);rect("#f7d268c0",7,-32,7,3)}
    rect("#79d7dcbd",-28,-3,56,3);
  }
  c.restore();
}
function drawBuilding(r) {
  const cut = openRoom(r);
  for (const w of r.walls) drawWall(w, cut);
  if (cut) return;
  const x = r.x - 0.5,
    y = r.y - 0.5;
  plane("#0c1726", x, y, r.w, r.d, 92);
  for (let i = 0; i < r.w; i++)
    for (let j = 0; j < r.d; j++) {
      const a = x + i,
        b = y + j;
      plane(
        r.kind === "bridge" ? "#a4b4b1" : r.kind === "lab"
          ? "#30625f"
          : r.kind === "depot"
            ? "#544855"
            : "#354359",
        a + 0.018,
        b + 0.018,
        0.97,
        0.97,
        92,
      );
      for (let n = 0; n < 5; n++)
        plane("#131e2e4a", a + 0.06, b + 0.06 + n * 0.18, 0.88, 0.025, 92);
      if ((i + j) % 3 === 1) plane("#708b9b", a + 0.1, b + 0.1, 0.12, 0.08, 92);
    }
  for (const [i, j, w, d] of [
    [x, y, r.w, 0.06],
    [x, y + r.d - 0.06, r.w, 0.06],
    [x, y, 0.06, r.d],
    [x + r.w - 0.06, y, 0.06, r.d],
  ])
    plane(r.color, i, j, w, d, 93);
  // The roof access panel and flush ventilation grates remain walkable.
  for (let i = 1; i < r.w - 1; i += 3) {
    const [a, b] = iso(r.x + i, r.y + 1, 93);
    block3(
      r.x + i - 0.34,
      r.y + 0.66,
      0.68,
      0.68,
      92,
      4,
      "#607586",
      "#0c1424",
      "#1b2e44",
    );
    oval(ink, a, b - 4, 24, 10);
    oval("#354653", a, b - 4, 20, 8);
    for (let j = -2; j <= 2; j++)
      line(ink, 2, a - 15, b - 4 + j * 3, a + 15, b - 4 + j * 3);
  }
  roofDetails(r);
  for (const w of r.walls) awning(w);
  const [a, b] = iso(x + r.w / 2, y + r.d / 2, 98);
  c.save();
  c.translate(a, b);
  c.transform(1, -3 / 7, 1, 3 / 7, 0, 0);
  c.font = "italic bold 32px monospace";
  c.textAlign = "center";
  c.fillStyle = "#a9c2d975";
  c.fillText(r.title, 0, 12, 42 * min(r.w, r.d));
  c.restore();
  for (const w of r.walls) {
    if (
      !w.door ||
      r.doors.some(
        ([x, y, dx, dy]) =>
          dx === w.dx && dy === w.dy && x + y === w.x + w.y - 1,
      )
    )
      continue;
    const [u, v] = viewDelta(w.dx, w.dy);
    if (u + v < 0) continue;
    const [sx, sy] = iso(w.x + w.dx * 0.55, w.y + w.dy * 0.55, 84);
    c.save();
    c.translate(sx, sy);
    c.transform(1, (-(u - v) * 3) / 7, 0, 1, 0, 0);
    const length = min(145, w.len * 36);
    glow(r.color + "5e", 0, 0, length, 50);
    rect(ink, -length / 2, -17, length, 33);
    rect(r.color, -length / 2, -17, length, 2);
    rect(r.color, -length / 2, 14, length, 2);
    c.font = "24px slash";
    c.fillStyle = r.color;
    c.textAlign = "center";
    c.fillText(r.title, 0, 8, length - 8);
    c.restore();
  }
}
function gardenWalk(o) {
  const x = o.x - 0.47,
    y = o.y - 0.47,
    w = o.w - 0.06,
    d = o.d - 0.06;
  for (const i of [x + 0.1, x + w - 0.22])
    for (const j of [y + 0.1, y + d - 0.22])
      block3(i, j, 0.12, 0.12, 0, 50, "#698381", "#1d4149", "#091823");
  block3(x, y, w, d, 43, 11, "#758990", "#244256", "#172c39");
  for (let i = 0; i < o.w; i++)
    for (let j = 0; j < o.d; j++) {
      plane("#1b343f", x + i + 0.05, y + j + 0.05, 0.84, 0.84, 54);
      for (let n = 0; n < 7; n++)
        plane("#587578", x + i + 0.09, y + j + 0.1 + n * 0.11, 0.75, 0.05, 54);
      plane("#dae560", x + i + 0.05, y + j + 0.01, 0.44, 0.065, 55);
    }
}
function gardenBed(o) {
  const x = o.x - 0.48,
    y = o.y - 0.48;
  if (o.t === 13) {
    plane("#0b1c2a", x, y, o.w, o.d);
    plane(
      pier.theme === "port" ? "#104064" : "#147073",
      x + 0.09,
      y + 0.09,
      o.w - 0.18,
      o.d - 0.18,
    );
    for (let i = 0; i < o.w * o.d * 8; i++) {
      const [a, b] = iso(
        x + 0.18 + ((i * 0.713) % (o.w - 0.36)),
        y + 0.17 + ((i * 0.333) % (o.d - 0.34)),
      );
      rect(i % 3 ? "#08203960" : "#81f1dc66", a - 10, b, 8 + (i % 21), 2);
    }
    return;
  }
  block3(x, y, o.w - 0.04, o.d - 0.04, 0, 18, "#789491", "#3c5a5a", "#233949");
  plane("#19322e", x + 0.07, y + 0.07, o.w - 0.18, o.d - 0.18, 19);
  for (let i = 0; i < o.w; i++)
    for (let j = 0; j < o.d; j++) {
      const [a, b] = iso(o.x + i, o.y + j, 18);
      for (let n = 0; n < 22; n++) {
        const t = n * 2.39 + i * 8 + j,
          h = 14 + abs(sin(t * 4)) * 35,
          s = cos(t) * 38,
          k = b + sin(t) * 10;
        poly(
          ["#102f2a", "#196144", "#259052", "#58b957", "#87dc65"][n % 5],
          a,
          k,
          a + s * 0.5 - 7,
          k - h * 0.6,
          a + s,
          k - h,
          a + s * 0.6 + 6,
          k - h * 0.5,
        );
        if (n % 7 === 0) rect("#ff8682", a + s - 3, k - h, 7, 5);
      }
    }
}
function furniture(o) {
  const r = roomAt(o),
    x = o.x - 0.4,
    y = o.y - 0.4,
    [a, b] = iso(o.x, o.y);
  const type = r?.kind,
    col = r?.color || cyan;
  const h = type === "arcade" ? 56 : type === "wash" ? 39 : 25;
  block3(
    x,
    y,
    0.8,
    0.8,
    0,
    h,
    type === "cafe" ? "#af7152" : "#60738a",
    "#253047",
    "#17263b",
  );
  if (type === "wash") {
    oval(ink, a - 15, b - 9, 13, 15);
    oval("#77acbf", a - 15, b - 9, 10, 12);
    oval("#142440", a - 15, b - 9, 8, 10);
    rect(col, a - 29, b - 26, 15, 3);
  } else if (type === "arcade") {
    c.save();
    c.translate(a - 21, b - 47);
    c.transform(1, 3 / 7, 0, 1, 0, 0);
    rect(ink, -18, -3, 37, 44);
    rect(col, -16, -1, 33, 5);
    rect("#17476d", -14, 7, 29, 18);
    for (let j = 0; j < 10; j++)
      rect(j % 3 ? yellow : col, -11 + (j % 5) * 5, 10 + 5 * (j % 2), 3, 3);
    rect("#715386", -16, 27, 34, 6);
    rect(red, -9, 26, 5, 4);
    rect(yellow, 6, 26, 5, 4);
    c.restore();
    glow(col + "45", a, b - 40, 45);
  } else if (type === "office" || type === "lab") {
    rect(ink, a - 16, b - 53, 32, 25);
    rect(col, a - 13, b - 50, 26, 16);
    for (let i = 0; i < 3; i++)
      rect("#1a3e48", a - 9, b - 47 + 4 * i, 9 + i * 3, 2);
    rect(ink, a - 3, b - 30, 6, 6);
  } else
    for (let i = -2; i < 3; i++) {
      rect(ink, a + i * 10, b - 39, 7, 15);
      rect(i % 2 ? col : yellow, a + i * 10, b - 35, 6, 8);
    }
}
function vehicle(o) {
  const x = o.x + o.w / 2 - 0.5,
    y = o.y + o.d / 2 - 0.5;
  const [u, v] = viewDelta(1, 0),
    [s, t] = viewDelta(0, 1);
  const side = u + v,
    end = s + t,
    front = o.x < 12 ? -1 : 1;
  const van = o.t === 7,
    bike = o.t === 9,
    lift = o.t === 10;
  const [body, edge, lit] = o.wreck
    ? ["#473b3c", "#241f2b", "#685855"]
    : [
        ["#ae264b", "#641d36", "#f55769"],
        ["#3f5886", "#233a61", "#7899c0"],
        ["#95601a", "#704125", "#ffd152"],
        ["#284a54", "#1c2a43", "#40bed1"],
      ][(o.x * 3 + o.y) % 4];
  const W = o.w * 0.43,
    L = o.d * (bike ? 0.365 : 0.455);
  const P = (i, j, z) => iso(x + i * W, y + j * L, z);
  const panel = (col, ...pts) => poly(col, ...pts.flatMap((f) => P(...f)));
  const box = (i, j, w, d, z, h, top, a, b) =>
    block3(x + i * W, y + j * L, w * W, d * L, z, h, top, a, b);
  plane("#01091688", x - W - 0.08, y - L - 0.08, 2 * W + 0.16, 2 * L + 0.18);
  const height = o.wreck
    ? 18
    : van
      ? 60
      : bike
        ? 26
        : lift
          ? 52
          : o.t === 8
            ? 32
            : 39;
  if (bike) {
    const B = (i, j, z) => P(i, j * front, z);
    for (const j of [-0.65, 0.65]) {
      c.save();
      c.translate(...B(0, j, 13));
      c.transform(0.86, (s - t) * (s + t) * 0.37, 0, 1, 0, 0);
      for (const [r, color] of [
        [16, ink],
        [12, "#70869b"],
        [10, "#1b2437"],
        [4, "#beccd7"],
      ])
        oval(color, 0, 0, r, r);
      c.restore();
    }
    const tube = (col, w, ...points) =>
      line(col, w, ...points.flatMap(([j, z]) => B(side * 0.11, j, z)));
    tube("#7e99aa", 5, [-0.65, 13], [-0.07, 10], [0.38, 29], [0.65, 13]);
    tube(ink, 7, [-0.82, 29], [-0.23, 24], [0.24, 29]);
    box(-0.23, -0.19, 0.46, 0.39, 10, 12, "#98a6ba", "#344059", "#162138");
    box(-0.34, front > 0 ? 0.02 : -0.38, 0.68, 0.36, 21, 14, lit, body, edge);
    tube(body, 7, [-0.81, 30], [-0.54, 28], [-0.38, 24]);
    tube("#35435b", 5, [-0.58, 31], [-0.2, 28], [0.02, 28]);
    tube("#bed4de", 3, [0.66, 13], [0.4, 39]);
    line(ink, 5, ...B(-0.54, 0.37, 40), ...B(0.54, 0.37, 40));
    line("#9aadb8", 2, ...B(-0.38, 0.37, 40), ...B(0.38, 0.37, 40));
    oval(ink, ...B(0, 0.52, 33), 8, 7);
    oval(front === end ? "#fff1b7" : lit, ...B(0, 0.54, 33), 5, 4);
    oval("#ff435c", ...B(0, -0.81, 30), 4, 3);
    line(
      "#92a5ba",
      5,
      ...B(side * 0.23, -0.72, 17),
      ...B(side * 0.23, -0.08, 10),
    );
    return;
  } else {
    box(-1, -1, 2, 2, 5, 7, ink, "#162136", ink);
    box(-0.99, -0.98, 1.98, 1.96, 12, 10, lit, body, edge);
    box(-0.95, -0.96, 1.9, 1.92, 21, 3, lit, body, edge);
    const nose = van ? 0.66 : 0.51,
      rear = van ? 0.94 : 0.59,
      top = height + 10;
    if (!o.wreck) {
      const outline = [
        [-rear, 24],
        [-rear + (van ? 0.02 : 0.24), top],
        [nose - 0.19, top],
        [nose + 0.14, 24],
      ];
      panel(body, ...outline.map(([j, z]) => [side * 0.92, j * front, z]));
      if (!van)
        panel(
          "#0c223d",
          [side * 0.93, -0.53 * front, 26],
          [side * 0.93, -0.32 * front, top - 3],
          [side * 0.93, 0.31 * front, top - 3],
          [side * 0.93, 0.59 * front, 26],
        );
      else
        panel(
          "#142641",
          [side * 0.93, 0.15 * front, 26],
          [side * 0.93, 0.15 * front, top - 4],
          [side * 0.93, 0.48 * front, top - 4],
          [side * 0.93, 0.74 * front, 26],
        );
      line(edge, 5, ...P(side * 0.94, 0, 24), ...P(side * 0.94, 0, top));
      line(
        "#c8e7ff",
        2,
        ...P(side * 0.94, 0.11 * front, top - 5),
        ...P(side * 0.94, 0.29 * front, top - 5),
      );
      const low = end === front ? nose + 0.14 : rear,
        hi = end === front ? nose - 0.19 : rear - (van ? 0.02 : 0.24);
      panel(
        "#07132b",
        [-0.92, end * low, 24],
        [0.92, end * low, 24],
        [0.92, end * hi, top],
        [-0.92, end * hi, top],
      );
      panel(
        "#265272",
        [-0.8, end * (low - 0.025), 26],
        [0.8, end * (low - 0.025), 26],
        [0.8, end * hi, top - 3],
        [-0.8, end * hi, top - 3],
      );
      panel(
        "#81c5da88",
        [-0.64, end * low, 26],
        [-0.37, end * low, 26],
        [0.2, end * hi, top - 3],
        [-0.1, end * hi, top - 3],
      );
      panel(
        lit,
        [-0.93, outline[1][0] * front, top],
        [0.93, outline[1][0] * front, top],
        [0.93, outline[2][0] * front, top],
        [-0.93, outline[2][0] * front, top],
      );
      if (!van && !lift) {
        const shade = o.t === 8 ? "#182940" : "#1d3552";
        panel(
          shade,
          [-0.69, -0.19, top],
          [0.69, -0.19, top],
          [0.69, 0.2, top],
          [-0.69, 0.2, top],
        );
        for (const i of [-0.8, 0.8])
          line(
            "#c3e6ee88",
            2,
            ...P(i, 0.68 * front, 24),
            ...P(i, 0.93 * front, 24),
          );
        for (const i of [-1, 1])
          box(i - 0.075, 0.32 * front, 0.15, 0.1, 25, 4, lit, edge, body);
      }
      if (van)
        for (let k = -2; k <= 2; k++)
          line(
            body,
            2,
            ...P(k * 0.29, -0.8 * front, top),
            ...P(k * 0.29, 0.38 * front, top),
          );
      if (lift)
        for (const d of [-1, 1])
          line(
            ink,
            5,
            ...P(d * 0.83, -0.91, 6),
            ...P(d * 0.83, -0.91, 70),
            ...P(d * 0.83, 0.2, 70),
          );
    }
    if (lift) {
      for (const i of [-0.6, 0.6]) {
        line(
          "#101923",
          8,
          ...P(i, -0.98, 60),
          ...P(i, -0.98, 4),
          ...P(i, -1.43, 4),
        );
        line("#ffb735", 3, ...P(i, -0.98, 60), ...P(i, -0.98, 4));
      }
    }
    for (const i of [-0.68, 0.68]) {
      const [a, b] = P(i, end, 17);
      const light = end === front ? "#fff1c8" : "#ff465b";
      if (!o.wreck) glow(light + "60", a, b, 21);
      line(
        o.wreck ? ink : light,
        5,
        ...P(i - 0.17, end, 17),
        ...P(i + 0.17, end, 17),
      );
    }
    line("#c0c5ba", 4, ...P(-0.19, end, 12), ...P(0.19, end, 12));
    line("#0c1128", 2, ...P(side, 0, 10), ...P(side, 0, 22));
    line("#b1c0c9", 2, ...P(side, 0.18, 19), ...P(side, 0.3, 19));
  }
  for (const j of [-0.66, 0.66]) {
    const [a, b] = P(bike ? 0 : side, j, 9);
    c.save();
    c.translate(a, b);
    c.transform(0.86, (-(s - t) * (s + t) * -3) / 7, 0, 1, 0, 0);
    oval(ink, 0, 0, 14, 13);
    oval("#6d7f94", 0, 0, 8, 8);
    oval("#213349", 0, 0, 5, 5);
    oval("#a9c5cf", 0, 0, 2, 2);
    c.restore();
  }
  if (o.damage) {
    for (let i = 0; i < 6; i++)
      oval(
        "#161528",
        ...P(sin(i) * 0.45, cos(i) * 0.25, o.wreck ? 24 : height + 6),
        6,
        3,
      );
    const [a, b] = P(0, 0.25, 28);
    for (let j = 0; j < 5; j++)
      oval("#20202aa0", a + sin(time + j) * 6, b - j * 10, 8 + j * 2, 8 + j);
  }
}
function harborCrane(o) {
  const [a, b] = pos(o);
  c.save();
  c.translate(a, b);
  for (const d of [-1, 1]) {
    line(ink, 13, d * 25, 1, d * 11, -145);
    line("#cc812e", 8, d * 25, 1, d * 11, -145);
    for (let j = 0; j < 6; j++)
      line(
        "#fbb53c",
        3,
        d * (24 - j * 2),
        -j * 22,
        -d * (22 - j * 2),
        -22 - j * 22,
      );
  }
  rect(ink, -30, -160, 61, 31);
  rect("#e19b38", -27, -157, 55, 24);
  rect("#1d4056", -21, -154, 38, 12);
  const d = viewTurn < 2 ? 1 : -1;
  c.scale(d, 1);
  line(ink, 14, -45, -166, 125, -205);
  line(yellow, 9, -45, -166, 125, -205);
  line(ink, 3, -40, -170, 0, -214, 119, -208, 119, -104);
  rect(yellow, 114, -108, 10, 10);
  line(ink, 4, 119, -98, 119, -88, 126, -88, 126, -94);
  c.restore();
}
// Ground-projected bounds, sorted in camera coordinates. Used for both drawing and masking.
function solidBounds(o, height) {
  const a = viewCoords(o),
    b = viewCoords({ x: o.x + o.w - 1, y: o.y + o.d - 1 });
  const l = min(a.x, b.x) - 0.5,
    r = max(a.x, b.x) + 0.5,
    t = min(a.y, b.y) - 0.5,
    d = max(a.y, b.y) + 0.5;
  const pt = (i, j, h) => [(i - j) * 56, (i + j - size + 1) * 24 - h];
  return {
    o,
    l,
    r,
    t,
    d,
    height,
    z: pt(r, d, 0)[1],
    outline: [
      pt(l, t, height),
      pt(r, t, height),
      pt(r, t, 0),
      pt(r, d, 0),
      pt(l, d, 0),
      pt(l, d, height),
    ],
  };
}
let structures = [];
const surfaceMaskCache = new Map();
function drawStructures() {
  structures = [];
  surfaceMaskCache.clear();
  for (const r of pier.buildings || []) structures.push(solidBounds(r, 92));
  for (const o of props) if (o.t <= 2) structures.push(solidBounds(o, 54));
  structures.sort((a, b) => a.z - b.z);
  for (const { o } of structures) {
    c.save();
    if (o.kind) drawBuilding(o);
    else {
      if (groundView && high(o)) c.globalAlpha = 0.16;
      if (pier.theme === "garden") gardenWalk(o);
      else prop(o);
    }
    c.restore();
    drawLadders(o);
  }
}
function surfaceMasks(height){
  if(surfaceMaskCache.has(height))return surfaceMaskCache.get(height);
  const masks=[];
  const project=(x,y,h)=>[(x-y)*56,(x+y-size+1)*24-h];
  const wallMask=(w,bottom,top,left=-28,right=28)=>{
    if(top<=height)return;
    const [dx,dy]=viewDelta(w.dx,w.dy),slope=-(dx-dy)*(dx+dy)*3/7;
    const [x,y]=iso(w.x+w.dx*.5,w.y+w.dy*.5);
    const low=max(height,bottom);
    masks.push({outline:[[x+left,y+slope*left-top],[x+right,y+slope*right-top],
      [x+right,y+slope*right-low],[x+left,y+slope*left-low]]});
  };
  for(const {o,l,r,t,d,height:top} of structures){
    if(top<=height)continue; // Do not mask a field with its own roof.
    if(o.kind&&openRoom(o)){
      // Match the visible cutaway walls, leaving the open room's floor and
      // doorway accessible. Near walls are low; rear walls are full height.
      for(const w of o.walls){
        if(w.broken){wallMask(w,0,3);continue}
        const [dx,dy]=viewDelta(w.dx,w.dy);
        if(dx+dy>0){wallMask(w,0,w.door?2:o.kind==="bridge"?30:14);continue}
        if(w.door&&w.open){
          wallMask(w,74,92);wallMask(w,0,79,-28,-22);wallMask(w,0,79,22,28);
        }else wallMask(w,0,92);
      }
      continue;
    }
    if(!o.kind&&groundView&&high(o))continue; // Intentional lower-floor cutaway.
    masks.push({outline:[
      project(l,t,top),project(r,t,top),project(r,t,height),
      project(r,d,height),project(l,d,height),project(l,d,top)
    ]});
  }
  surfaceMaskCache.set(height,masks);
  return masks;
}
function drawSurfaceBatch(fields,draw){
  // Separate by *actual* floor height, not camera order or AP color.
  // Clip once per elevation instead of rebuilding a large canvas clip per tile.
  const groups=new Map();
  for(const f of fields){
    if(!onDisplay(f))continue;
    const h=heightAt(f);
    if(!groups.has(h))groups.set(h,[]);
    groups.get(h).push(f);
  }
  for(const [h,fs] of [...groups].sort((a,b)=>a[0]-b[0])){
    c.save();
    clipSolids(surfaceMasks(h));
    for(const f of fs)draw(f);
    c.restore();
  }
}
function drawOnSurface(f,draw){drawSurfaceBatch([f],draw)}
function bridgeRearMasks(v){
  if(pier.area!=="ship"||high(v))return [];
  const result=[];
  const X=v.x+((v.w&&v.t)?(v.w-1)/2:0),Y=v.y+((v.d&&v.t)?(v.d-1)/2:0);
  for(const r of pier.buildings||[])if(r.kind==="bridge"&&openRoom(r)&&roomAt(v)!==r)
    for(const w of r.walls){
      const [u,q]=viewDelta(w.dx,w.dy);
      if(u+q>=0||w.broken)continue;
      if((X-w.x)*w.dx+(Y-w.y)*w.dy<.5)continue;
      const [a,b]=iso(w.x+w.dx*.5,w.y+w.dy*.5),slope=-(u-q)*(u+q)*3/7;
      const add=(l,t,lo,hi)=>result.push({outline:[[a+l,b+slope*l-hi],[a+t,b+slope*t-hi],[a+t,b+slope*t-lo],[a+l,b+slope*l-lo]]});
      if(w.door&&w.open){add(-28,28,74,92);add(-28,-22,0,79);add(23,28,0,79);}
      else add(-28,28,0,92);
    }
  return result;
}
function masksFor(v) {
  const f = viewCoords(v),
    [a, b] = pos(v),
    margin = v.boss ? 82 : v.w && v.t ? (v.w + v.d) * 29 : 34;
  return structures.filter(({ o, l, r, t, d, height, outline, z }) => {
    if (o.kind ? openRoom(o) : groundView && high(o)) return false;
    if (f.x >= r || f.y >= d || (f.x >= l && f.y >= t)) return false;
    return (
      a > outline[4][0] - margin &&
      a < outline[1][0] + margin &&
      b > outline[0][1] - margin * 0.43 &&
      b < z + 90
    );
  }).concat(bridgeRearMasks(v));
}
function actorWithCover(v) {
  const masks = masksFor(v);
  const actor = () => (v.boss ? drawMantis(v) : sprite(v));
  c.save();
  if (!onDisplay(v)) {
    c.globalAlpha = 0.27;
    c.shadowColor = v.i < 4 ? cyan : red;
    c.shadowBlur = 6;
    actor();
    c.restore();
    return;
  }
  if (masks.length) {
    // The occluded part remains a tinted ghost. Uncovered pixels retain full contrast.
    c.save();
    c.globalAlpha = 0.32;
    c.shadowColor = v.i < 4 ? cyan : red;
    c.shadowBlur = 6;
    actor();
    c.restore();
    clipSolids(masks);
  }
  actor();
  c.restore();
}
function roofDetails(r) {
  const x = r.x,
    y = r.y,
    w = r.w,
    d = r.d,
    col = r.color;
  if (r.kind === "lab" || r.kind === "depot" || pier.theme === "garden") {
    const l = x + 0.45,
      b = y + d / 2 - 0.65;
    block3(l, b, w - 1.9, 1.3, 92, 4, "#23616f", "#173240", "#13263c");
    for (let n = 0; n < w - 2; n++) {
      plane("#56a2ac", x + n + 0.55, b + 0.06, 0.84, 1.18, 96);
      plane("#9cd6cb", x + n + 0.59, b + 0.11, 0.12, 1.07, 96);
      plane("#183a4a", x + n + 0.55, b + 0.61, 0.89, 0.06, 97);
    }
    return;
  }
  if (r.kind === "club" || r.kind === "arcade") {
    for (const [a, b, width, depth] of [
      [x + 0.32, y + 0.32, w - 1.64, 0.045],
      [x + 0.32, y + d - 1.36, w - 1.64, 0.045],
      [x + 0.32, y + 0.32, 0.045, d - 1.64],
      [x + w - 1.36, y + 0.32, 0.045, d - 1.64],
    ])
      plane(col + "b0", a, b, width, depth, 93);
  }
  if (r.kind === "shop" || r.kind === "office") {
    for (let n = 0; n < 3; n++)
      for (let j = 0; j < 2; j++) {
        const a = x + 1 + n,
          b = y + d - 2.85 + j;
        plane("#112138", a, b, 0.97, 0.94, 93);
        for (let k = 0; k < 4; k++)
          plane(
            k % 2 ? "#365484" : "#2b4978",
            a + 0.04 + k * 0.23,
            b + 0.04,
            0.2,
            0.86,
            94,
          );
        plane("#6281a8", a + 0.03, b + 0.43, 0.9, 0.025, 95);
      }
  }
}
function gardenFrame() {
  // Glazed perimeter behind the play area, always cut away on the near side.
  for (const side of [-1, 1]) {
    c.save();
    c.translate(0, -size * 24);
    c.transform(side, 3 / 7, 0, 1, 0, 0);
    for (let i = 0; i < 13; i++) {
      const x = i * 112;
      rect("#42837947", x, -114, 112, 114);
      poly("#89eee924", x + 5, -109, x + 29, -109, x + 97, -4, x + 74, -4);
      rect("#0a2029", x, -120, 9, 119);
      rect("#4e8980", x + 1, -115, 2, 114);
      rect("#112931", x, -62, 112, 6);
      rect("#101e2a", x, -123, 112, 10);
      rect("#77bfb8", x, -124, 112, 2);
      for (let j = 0; j < 5; j++) {
        const X = x + 8 + j * 18,
          H = 18 + abs(sin(i + j * 3)) * 49;
        line("#133e2d", 3, X, -117, X + 4, -117 + H * 0.5, X, -117 + H);
        for (let k = 0; k < H - 6; k += 9)
          poly(
            k % 2 ? "#2d7746" : "#469958",
            X,
            -114 + k,
            X + (k % 2 ? 10 : -8),
            -108 + k,
            X + 2,
            -102 + k,
          );
      }
    }
    c.restore();
  }
}
function awning(w) {
  const { r, x, y, dx, dy, glass, door, n } = w;
  if (w.broken || (!glass && !door)) return;
  const [u, v] = viewDelta(dx, dy);
  if (u + v < 0) return;
  const [a, b] = iso(x + dx * 0.5, y + dy * 0.5, 70);
  const h = u - v;
  c.save();
  c.translate(a, b);
  if (r.kind === "cafe" || r.kind === "wash") {
    for (let i = -28; i < 28; i += 8) {
      const col =
        (i + 28) % 16 ? (r.kind === "cafe" ? "#d24045" : "#148898") : "#ffe8bb";
      poly(
        col,
        i,
        (-i * h * 3) / 7,
        i + 8,
        (-(i + 8) * h * 3) / 7,
        i + 8 + 18 * h,
        12 - ((i + 8) * h * 3) / 7,
        i + 18 * h,
        12 - (i * h * 3) / 7,
      );
      line(
        col,
        6,
        i + 18 * h,
        14 - (i * h * 3) / 7,
        i + 8 + 18 * h,
        14 - ((i + 8) * h * 3) / 7,
      );
    }
  } else if (r.kind === "shop" || r.kind === "depot") {
    if (
      door &&
      !w.open
    ) {
      c.transform(1, (-h * 3) / 7, 0, 1, 0, 0);
      for (let i = 0; i < 9; i++) {
        rect("#455466", -23, 2 + i * 7, 46, 6);
        rect("#7c8997", -23, 2 + i * 7, 46, 1);
      }
    }
  } else if (r.kind === "arcade" || r.kind === "club") {
    c.transform(1, (-h * 3) / 7, 0, 1, 0, 0);
    for (let j = -25; j < 28; j += 10)
      rect((n + j) % 2 ? r.color : yellow, j, 1, 5, 4);
    if (glass) {
      const glyph =
        r.kind === "arcade"
          ? ["01010", "11111", "10101", "11111", "01010"]
          : ["00111", "00101", "00100", "11100", "11100"];
      glyph.forEach((s, i) =>
        [...s].forEach((q, j) => {
          if (q === "1") rect(r.color, j * 4 - 10, 15 + i * 4, 4, 4);
        }),
      );
    }
  }
  c.restore();
}
function clipSolids(masks) {
  for (const { outline } of masks) {
    c.beginPath();
    c.rect(-5000, -5000, 10000, 10000);
    outline.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.clip("evenodd");
  }
}
