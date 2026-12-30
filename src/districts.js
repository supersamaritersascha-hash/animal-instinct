let missionLabels=[];
function drawMissionLabels(){
  if(!missionLabels.length)return;
  // Late billboard pass: crates, vehicles and actors can never cover the words.
  // The pointer remains attached to the original ground position.
  c.save();
  c.font="16px hud";c.textAlign="center";c.textBaseline="alphabetic";
  const boxes=[];
  // Reserve actor silhouettes and status bars for noise hints; mission labels
  // retain their familiar positions and get first priority.
  const actors=people.filter(v=>v.hp&&exposed(v)&&onDisplay(v)).map(v=>{
    const [x,y]=pos(v),height=v.boss?150:120;
    return {x,y:y-height/2,w:v.boss?140:110,h:height+22};
  });
  const collide=(a,b)=>abs(a.x-b.x)<(a.w+b.w)/2+4&&abs(a.y-b.y)<(a.h+b.h)/2+4;
  for(const {f,title,color,noise,source} of missionLabels.slice().sort((a,b)=>(!!a.noise-!!b.noise)||pos(a.f)[1]-pos(b.f)[1])){
    if(noise){
      const enemy=people.find(v=>v.i===source);
      if(!enemy||!enemy.hp||exposed(enemy))continue;
    }
    const [x,y]=noise?groundPos(f):pos(f),h=y-19;
    const w=max(68,c.measureText(title).width+16);
    let at=h,lx=x;
    if(noise){
      const candidates=[[0,0],[-100,0],[100,0],[0,-30],[-100,-30],[100,-30],[0,30],[-100,30],[100,30],[0,-60],[-130,-60],[130,-60],[0,-90],[-160,0],[160,0]];
      for(let j=0;j<candidates.length;j++){
        const [dx,dy]=candidates[j],b={x:x+dx,y:h+dy,w,h:21};
        if(!boxes.concat(actors).some(a=>collide(a,b))){lx=b.x;at=b.y;break;}
        if(j===candidates.length-1){
          // Dense scenes: move up until a clear vertical slot is found.
          while(boxes.concat(actors).some(a=>collide(a,{x:lx,y:at,w,h:21})))at-=25;
        }
      }
    }else while(boxes.some(b=>abs(b.x-x)<(b.w+w)/2+4&&abs(b.y-at)<25))at-=25;
    boxes.push({x:lx,y:at,w,h:21});
    if(at!==h||lx!==x)line(color+(noise?"aa":""),1.8,lx,at+6,x,h+6);
    rect(ink,lx-w/2,at-15,w,21);
    rect(color+"99",lx-w/2,at-15,w,1.3);
    c.fillStyle=color;c.fillText(title,lx,at+1);
    poly(color,x-6,h+7,x+6,h+7,x,h+13);
  }
  c.restore();
}
function drawMission() {
  function groundMark(f,draw) {
    drawOnSurface(f,a=>draw(...pos(a)));
  }
  function pin(f, title, color) {
    if(!onDisplay(f))return;
    groundMark(f,(x,y)=>{
      tile(color + "55",x,y);
      glow(color + "61",x,y,58,25);
    });
    missionLabels.push({f:cellOf(f),title,color});
  }
  for (const v of caches) if ((discovered(v)||run.op&&currentJob().type==="cargo")&&onDisplay(v)) pin(v, run.op?"BEUTE":"VORRAT", yellow);
  if (run.stage === 1) {
    if (!hacked && onDisplay(consoleTile)) {
      const [x, y] = pos(consoleTile);
      rect(ink, x - 14, y - 20, 28, 21);
      rect("#fa4bcf", x - 11, y - 18, 22, 10);
      pin(consoleTile, "HACK", "#ff80d9");
    }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        groundMark({ x: exitTile.x + i, y: exitTile.y + j },(x,y)=>
          tile(hacked ? "#4cffe58c" : "#4cffe52a",x,y,.94));
      }
    pin(exitTile, "EXIT", cyan);
  }
  if (run.stage === 2) {
    const f = people[8].warning;
    if (f) {
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const a = { x: f.x + i, y: f.y + j };
          if (
            high(f) !== high(a) ||
            a.x < 0 ||
            a.y < 0 ||
            a.x >= size ||
            a.y >= size
          )
            continue;
          if(!high(a)&&propAt(a.x,a.y))continue;
          groundMark(a,(x,y)=>tile("#ff343877",x,y,.92));
        }
      pin(f, "SPRUNG", "#ff8860");
    }
    for (let i = 0; i < 20; i++) {
      const [x, y] = pos({ x: 6 + (i % 4) * 4, y: 6 + Math.floor(i / 4) * 3 });
      glow(
        "#bdffde22",
        x + 10 * sin(i + time),
        y - ((i * 13 + time * 16) % 65),
        26,
      );
    }
  }
}
function drawDestination() {
  const f = hacked ? exitTile : consoleTile;
  const [x, y] = pos(f),
    k = sc * mag,
    px = x * k + ox,
    py = y * k + oy;
  const color = hacked ? cyan : "#ff8cdf";
  const left = clamp(px, 64, W - 64),
    top = clamp(py - 90, 142, H - 180);
  c.save();
  c.translate(left, top);
  const angle = Math.atan2(py - top, px - left);
  c.rotate(angle);
  line(ink, 6, 14, 0, 44, 0);
  line(color, 2, 14, 0, 44, 0);
  poly(color, 53, 0, 42, 6, 42, -6);
  c.restore();
  rect(ink, left - 55, top - 12, 110, 24);
  c.save();
  c.font = "17px hud";
  c.fillStyle = color;
  c.textAlign = "center";
  c.fillText(
    hacked ? "FLUCHT" : onDisplay(consoleTile) ? "TERMINAL" : "RELAY · EG [H]",
    left,
    top + 6,
  );
  c.restore();
}

// Van windshield, dashboard and instruments in the level-up screen.
function cockpit() {
  const screen = canvas(340, 105),
    prior = c;
  c = screen.getContext("2d");
  const sky = c.createLinearGradient(0, 0, 0, 90);
  sky.addColorStop(0, "#292255");
  sky.addColorStop(0.8, "#dd437d");
  sky.addColorStop(1, "#fea361");
  c.fillStyle = sky;
  c.fillRect(0, 0, 340, 105);
  oval("#ffc467", 217, 54, 30, 30);
  for (let j = 40; j < 79; j += 5) rect("#fc6960", 186, j, 63, 2);
  for (let i = 0; i < 32; i++) {
    const h = 12 + ((i * 37) % 57) * min(1, abs(20 - i) / 7);
    rect("#1a2544", 11 * i, 82 - h, 12, h);
    for (let j = 0; j < h - 5; j += 7)
      rect((i + j) % 2 ? "#df7493" : "#7bc6c9", 11 * i + 3, 84 - h + j, 4, 2);
  }
  poly(
    "#050e21",
    0,
    0,
    340,
    0,
    340,
    105,
    309,
    105,
    338,
    7,
    9,
    7,
    36,
    105,
    0,
    105,
  );
  rect("#071326", 0, 81, 340, 24);
  line("#0b1528", 3, 74, 81, 168, 59, 179, 59);
  rect(ink, 149, 0, 5, 12);
  rect(ink, 124, 10, 57, 15);
  rect("#536688", 128, 12, 49, 10);
  line(yellow, 1, 170, 24, 170, 34);
  rect(ink, 166, 35, 10, 10);
  rect("#fff6d3", 169, 38, 4, 4);
  c.beginPath();
  c.arc(84, 108, 33, PI, 2 * PI);
  c.strokeStyle = ink;
  c.lineWidth = 9;
  c.stroke();
  for (let i = 0; i < 3; i++) {
    rect("#31495e", 131 + i * 21, 87, 18, 11);
    rect(i === 0 ? yellow : cyan, 133 + i * 21, 89, 13, 3);
  }
  rect("#132c3b", 208, 85, 78, 16);
  for (let i = 0; i < 20; i++)
    rect("#59efd1", 213 + 3 * i, 95 - (i % 7), 2, 3 + (i % 7));
  c = prior;
  return screen;
}
