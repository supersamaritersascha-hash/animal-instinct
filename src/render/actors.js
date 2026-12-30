const fig = canvas(480, 402),
  fc = fig.getContext("2d");
const tint = [
    "#ff9137",
    "#2ef8e2",
    "#fecd39",
    "#a4e457",
    "#f24151",
    "#ff7843",
    "#ff4856",
    "#cb3b62",
    "#3df3de",
    "#ff8c44",
    "#bf89ff",null,null,null,"#52d8fa","#9cd854","#ff9f35","#f39149",
  ],
  skin = [
    "#8797ad",
    "#427ac1",
    "#956e9f",
    "#70a041",
    "#927f96",
    "#a25832",
    "#d77283",
    "#64728b",
    "#197476",
    "#8b493b",
    "#644395",
  ];
function limb(x, y, j, k, w, color, edge) {
  line(ink, w + 3, x, y, j, k);
  line(color, w, x, y, j, k);
  line(edge, 2, x - 2, y - 2, j - 2, k - 2);
}
function articulatedForearm(x,y,j,k,w,color,edge,accent){
  const angle=Math.atan2(k-y,j-x),length=max(1,hypot(j-x,k-y));
  c.save();c.translate(x,y);c.rotate(angle);
  const a=w*.58,b=w*.42;
  poly(ink,-2,-a-1,2,-a-1,length-1,-b-1,length+2,-b+1,length+2,b-1,length-1,b+1,2,a+1,-2,a-1);
  poly(color,-1,-a,2,-a,length,-b,length+1,b-1,length-1,b,2,a,-1,a-1);
  poly(edge,1,-a+1,3,-a+1,length-2,-b+1,length-2,-b+3,3,-a+3,1,-a+3);
  if(accent)line(accent,1.8,2,-a+1,2,a-1);
  c.restore();
}
function atlasOccluder(body,w,h,left,top,points){
  c.save();c.beginPath();
  points.forEach(([x,y],j)=>{const a=left+w*x/180,b=top+h*y/180;if(j)c.lineTo(a,b);else c.moveTo(a,b)});
  c.closePath();c.clip();body();c.restore();
}
// The source bust contains the pauldron and biceps already. Attach the
// dynamic arm near the lower biceps/elbow contour, using the actual atlas.
const crewAnchors={
  0:{front:[44,145],rear:[145,145],far:[146,133],backFar:[27,135]},
  1:{front:[44,144],rear:[146,144],far:[145,133],backFar:[29,135]},
  2:{front:[44,145],rear:[147,145],far:[149,133],backFar:[27,135]},
  3:{front:[43,145],rear:[146,145],far:[145,133],backFar:[27,135]},
  8:{front:[46,144],rear:[141,141],far:[151,133],backFar:[30,135]},
  9:{front:[44,143],rear:[140,143],far:[147,133],backFar:[30,135]}
};
const crewPoint=(wide,p)=>[-round(wide*.51)+wide*p[0]/180,-75+59*p[1]/180];
function crewArm(wide,i,rear,far,hx,hy,aim,gait,tone,acc){
  const r=crewAnchors[i]||crewAnchors[0];
  const [ax,ay]=crewPoint(wide,far?(rear?r.backFar:r.far):(rear?r.rear:r.front));
  // Enough flex for animation, but keep the sleeve attached to painted
  // muscle. The rear elbow bends outward rather than into the back.
  const ex=ax+(rear?(far?-2:3):(far?1:1.5))+(far?.5:1.1)*aim;
  const ey=ay+(rear?1:2.5)-aim*1.6+gait*.8;
  if(hypot(ex-ax,ey-ay)>1.2)limb(ax,ay,ex,ey,7,tone,tone);
  articulatedForearm(ex,ey,hx,hy,8,"#263651","#687f96",acc);
  return [ex,ey];
}
function crewPad(body,wide,rear){
  const points=rear?[[118,86],[135,82],[150,88],[161,99],[168,114],[167,123],[158,130],[142,132],[127,127],[117,118],[114,105]]:
    [[17,113],[19,96],[29,86],[45,82],[58,86],[69,98],[71,110],[65,121],[54,129],[38,130],[23,125]];
  atlasOccluder(body,wide,59,-round(wide*.51),-75,points);
}
// Ordinary Syndikat enemies use a dedicated sprite atlas while recruits keep
// their original mammal species and Mantis's beetle guards keep their own rig.
const insectFaces = [], insectBacks = [], insectSheet = new Image(), mantisSheet = new Image();
let mantisFront, mantisBack;
const insectSkin = ["#435f54", "#b28a38", "#b88634", "#34304c", "#257d80", "#a4562d", "#72529b",null,null,null,"#31769a","#6f8851","#424c68","#ab4939"];
// Atlas-specific shoulder and belt anchors (240 x 240 per raster cell).
// Each small pad silhouette is repainted only where it actually exists.
const insectRig = [
  {front:[64,172], far:[196,160], rear:[185,173], backFar:[42,160], arm:6.4, fore:5.7, hand:6.3, thigh:10, shin:7.7,
   pad:[[31,128],[46,118],[67,114],[85,122],[100,137],[99,156],[86,169],[69,178],[42,174],[29,164],[25,151]],
   backPad:[[154,137],[162,124],[179,117],[193,120],[207,130],[218,143],[220,158],[213,169],[198,175],[180,175],[166,169],[155,155]]},
  {front:[64,170], far:[195,159], rear:[185,172], backFar:[40,159], arm:6.1, fore:5.4, hand:6.0, thigh:9.5, shin:7.3,
   pad:[[31,128],[46,117],[66,114],[83,122],[99,138],[97,155],[85,169],[68,177],[40,173],[29,162],[25,151]],
   backPad:[[154,136],[162,124],[177,117],[191,120],[207,130],[217,143],[220,159],[212,170],[197,176],[179,175],[166,169],[154,155]]},
  {front:[62,173], far:[197,162], rear:[185,177], backFar:[40,161], arm:8.1, fore:7.0, hand:7.6, thigh:11.5, shin:8.7,
   pad:[[29,128],[44,117],[65,114],[84,122],[100,139],[99,157],[85,170],[65,179],[39,174],[26,161],[24,150]],
   backPad:[[152,136],[161,123],[178,116],[193,120],[208,131],[220,145],[221,160],[213,172],[198,181],[178,179],[165,171],[152,155]]},
  {front:[64,171], far:[194,160], rear:[185,174], backFar:[40,160], arm:6.8, fore:6.0, hand:6.6, thigh:10.4, shin:8.0,
   pad:[[31,127],[46,117],[66,114],[85,123],[100,138],[98,156],[85,170],[65,179],[40,174],[28,162],[24,150]],
   backPad:[[153,137],[162,124],[178,117],[192,120],[208,131],[219,144],[220,159],[213,170],[198,177],[178,176],[166,169],[154,155]]},
  // Articulated beetle guards: individual exoskeletons and painted pauldrons.
  {front:[74,174],far:[207,164],rear:[191,176],backFar:[47,162],arm:6.5,fore:5.8,hand:6.4,thigh:10,shin:8,
   pad:[[40,153],[44,140],[55,131],[70,128],[87,132],[100,143],[108,157],[103,170],[90,179],[74,184],[55,183],[42,174]],
   backPad:[[160,143],[170,131],[185,127],[200,133],[211,145],[218,158],[216,170],[204,181],[189,183],[175,178],[162,168]]},
  {front:[71,174],far:[207,162],rear:[193,176],backFar:[43,163],arm:7.3,fore:6.3,hand:7,thigh:10.8,shin:8.3,
   pad:[[37,153],[43,140],[55,131],[70,128],[87,132],[101,143],[108,157],[103,169],[90,179],[73,182],[53,182],[40,173]],
   backPad:[[159,142],[170,131],[185,127],[202,133],[214,146],[221,159],[218,170],[205,182],[190,183],[175,178],[161,168]]},
  {front:[66,173],far:[207,162],rear:[190,176],backFar:[40,164],arm:8.4,fore:7.4,hand:7.8,thigh:12.5,shin:9.3,
   pad:[[31,152],[36,138],[48,130],[65,126],[82,132],[97,143],[105,157],[100,169],[86,180],[68,183],[49,182],[33,172]],
   backPad:[[157,142],[169,130],[184,126],[201,132],[213,145],[217,159],[214,171],[202,182],[187,184],[172,179],[159,166]]},
];
// Each fish uses the same light armour with a different generated head.
// All three atlases have the elbow/pauldron at matching normalized positions.
for(let id=10;id<=12;id++)insectRig[id]={
  front:[55,173],far:[197,162],rear:[190,173],backFar:[39,162],
  arm:6.4,fore:5.8,hand:6.3,thigh:10,shin:7.7,
  pad:[[23,137],[27,119],[43,110],[61,108],[79,115],[94,127],[95,142],[88,153],[70,162],[49,161],[31,151]],
  backPad:[[154,126],[165,112],[183,110],[200,118],[213,131],[216,148],[210,160],[194,166],[178,164],[161,155]]
};
function insectPoint(wide, point) {
  return [-round(wide * .51) + wide * point[0] / 240,
          -75 + 59 * point[1] / 240];
}
function insectPad(rig, wide, rear, body) {
  const shape = rear ? rig.backPad : rig.pad;
  c.save();
  c.beginPath();
  shape.forEach((v,j) => {
    const [x,y]=insectPoint(wide,v);
    if (!j) c.moveTo(x,y); else c.lineTo(x,y);
  });
  c.closePath();
  c.clip();
  body();
  c.restore();
}
function insectArm(rig, wide, rear, far, handX, handY, gait, aim, tone) {
  const a=insectPoint(wide,far ? (rear ? rig.backFar : rig.far) : (rear ? rig.rear : rig.front));
  // The atlas includes a full upper arm below the shell; start lower.
  if(!far)a[1]+=3.3;
  // The sleeve begins beneath the drawn pauldron; the elbow hangs lower
  // than the joint in a relaxed stance, then bends upward as the weapon lifts.
  const dx=handX-a[0], dy=handY-a[1];
  const elbowX=a[0]+dx*(far ? .32 : .17)+(rear&&!far?3:0);
  const elbowY=a[1]+dy*.18+2.7-aim*1.7+gait*.8;
  const elbow=[elbowX,elbowY];
  limb(a[0],a[1]-1,elbowX,elbowY,rig.arm,tone,tone);
  // Articulated dark gauntlet, with a much narrower cuff for fly and wasp.
  articulatedForearm(elbowX,elbowY,handX,handY,rig.fore,"#303246","#626a80",null);
  const vx=handX-elbowX, vy=handY-elbowY, len=max(1,hypot(vx,vy));
  const ux=vx/len, uy=vy/len, cuffX=elbowX+vx*.31,cuffY=elbowY+vy*.31;
  line("#a13d51",1.3,cuffX-uy*rig.fore*.32,cuffY+ux*rig.fore*.32,cuffX+uy*rig.fore*.32,cuffY-ux*rig.fore*.32);
  return elbow;
}
function insectGlove(rig,x,y,elbow) {
  const theta=Math.atan2(y-elbow[1],x-elbow[0]);
  const h=rig.hand;
  c.save(); c.translate(x,y); c.rotate(theta);
  // The hand closes around the actual grip, not the barrel or shoulder.
  rect(ink,-h*.5,-h*.5,h+1,h);
  rect("#475568",-h*.43,-h*.41,h*.83,h*.79);
  rect("#9aabba",-h*.36,-h*.34,h*.69,1.3);
  rect("#222d3b",h*.17,-h*.23,1.5,h*.54);
  c.restore();
}
function sprite(u) {
  if(u.i>=4 && u.kind>=11&&u.kind<=13)return syndicateSprite(u);
  if(u.i>=4&&u.kind===17)return crabSprite(u);
  const insect = u.i >= 4 && u.kind >= 4 && (u.kind < 11 || u.kind>=14);
  const tone = insect ? insectSkin[u.kind - 4] : u.kind===8?"#c3d6e4":u.kind===9?"#829267":skin[u.kind];
  const rig = insect ? insectRig[u.kind - 4] : null;
  const frontArt = insect ? insectFaces[u.kind - 4] : faces[u.kind];
  const rearArt = insect ? insectBacks[u.kind - 4] : backs[u.kind];
  let { kind: i, w } = u,
    pistolPreview =
      !motion &&
      u.kit === 1 &&
      mode === "kit" &&
      people[selected] === u &&
      aimTile,
    preview = !motion && u.w >= 2 && people[selected] === u && marked,
    m =
      motion?.u === u
        ? motion
        : pistolPreview
          ? {
              kit: 1,
              peek: kitPlan(u, aimTile).peek,
              p: [],
              t: 0.23 * u.raise,
              v: aimTile,
            }
          : preview
            ? {
                target: marked,
                peek: plan(u, marked).peek,
                p: [],
                t: 0.17 * u.raise,
                angle: Math.atan2(
                  pos(marked)[1] - pos(u)[1],
                  abs(pos(marked)[0] - pos(u)[0]),
                ),
              }
            : null,
    pistol = m?.kit === 1 ? pistolPose(u, m) : null,
    facing = pistol
      ? pistol.dir
      : preview && pos(marked)[0] !== pos(u)[0]
        ? Math.sign(pos(marked)[0] - pos(u)[0])
        : u.dir,
    walking = m && m.p.length,
    step = walking ? m.walk : 0,
    t = m && !walking ? m.t : 0,
    A = t > 0 && m.target,
    gun = w >= 2,
    hit = u.hurt > 0,
    acc = u.i < 4 && i >= 4 ? cyan : tint[i],
    fat = bodyScale[i],
    sway = u.down ? 0 : round(sin(time * 3 + i * 8)),
    gait = walking ? -cos(step) : 0,
    bob = walking ? round(abs(sin(step)) * 3) : sway;
  const pose = pistol || gunPose(u, m),
    duck = u.duck,
    wall = .54 * u.lean * facing;
  if(!m?.target&&!pistol&&!m?.climb&&u.facing){
    const [dx,dy]=viewDelta(...u.facing);
    pose.rear=dx+dy<0;
  }
  const jump=m?.power&&m.landing?sin(PI*clamp((t-.09)/.47,0,1)):0;
  let swing = 0,
    aim = pose.lift,
    recoil = pose.kick,
    tilt = 0,
    lean = 0;
  if (A && !gun) {
    let a =
      w === 1
        ? clamp((t - 0.12) * 8, 0, 1) - clamp((t - 0.32) * 8, 0, 1)
        : clamp((t - 0.28) * 6, 0, 1);
    aim = clamp(min(t * 6, (0.79 - t) * 4), 0, 1);
    const windup=sin(PI*clamp(t/(w===1?.18:.32),0,1));
    swing=(a*a*(3-2*a)*1.13-.19*windup)*aim;
    lean=round(11*swing-5*windup);
    tilt = (m.angle || 0) * aim;
  }
  c = fc;
  c.setTransform(3, 0, 0, 3, 0, 0);
  c.clearRect(0, 0, 160, 134);
  c.save();
  c.translate(75, 111);
  if(jump)c.rotate(.24*jump);
  c.lineCap = "round";
  c.lineJoin = "round";
  if (u.down && u.i>=4) {
    c.globalAlpha = 1 - u.down;
    c.translate(0, -6 * sin(u.down * PI));
    c.rotate(-u.down * 1.45);
  }
  if (hit) {
    c.rotate(-u.hurt * 0.34);
    c.translate(-u.hurt * 6, 0);
  }
  const sink = round(13 * duck + 3 * abs(wall));
  if (!insect && (i === 3 || i === 4 || i === 5)) {
    let y = -7 + round(gait * 4 + sway);
    limb(-4, -21 + sink, -20, -9, 7, tone, tone);
    line(ink, 6, -20, -9, -30, y, -37, y - 6);
    line(tone, 3, -20, -9, -30, y, -37, y - 6);
  }
  for (let j of [1, -1]) {
    const footBend = duck * (j === 1 ? 4 : -6);
    let x = j * 10 + round(gait * 7 * j + swing * 4 * j + footBend),
      y = -1 - round((j===1?10:17)*jump) - (walking ? round(max(0, j * sin(step)) * 8) : 0),
      k =
        j * 7 +
        round(gait * 5 * j) +
        3 +
        round(duck * (j === 1 ? 10 : 6) + wall * 2),
      knee = -13 + y * 0.35 + duck * (j === 1 ? 2 : 10);
    limb(j * 7 + wall * 4, -21 + bob + sink, k, knee, rig ? rig.thigh : 12, "#354a64", "#61718a");
    limb(k, knee, x, y - 2, rig ? rig.shin : 9, "#16263d", "#425470");
    rect(ink, x - 5, y - 4, 14, 7);
    rect("#34435b", x - 4, y - 4, 11, 3);
    rect("#92a4bc", x + 2, y - 4, 4, 1);
    rect("#0a1427", k - 4, knee - 2, 9, 7);
    rect("#556277", k - 3, knee - 1, 6, 3);
  }
  const walkLean = walking ? 0.085 : 0;
  c.translate(
    lean +
      (walking ? 2 : 0) +
      (pistol ? 0 : pose.lift * 2 - recoil * 1.4) +
      wall * 8 -
      duck * 4,
    bob + sink,
  );
  c.translate(0, -18);
  c.rotate(walkLean + lean * 0.018 + 0.225 * duck + 0.17 * wall);
  c.translate(0, 18);
  const wide = [59, 57, 62, 56, 52, 53, 60, 55, 53, 56, 61,56,56,56,59,59,59,67][i];
  const body = () => {
    if (u.i>=4 && i >= 8 && !rig) return beetleBody(i, pose.rear || m?.climb, step);
    c.imageSmoothingEnabled = true;
    c.drawImage(
      pose.rear || m?.climb ? rearArt : frontArt,
      -round(wide * 0.51),
      -75,
      wide,
      59,
    );
    c.imageSmoothingEnabled = false;
  };
  if(u.down && u.i<4){
    pose.rear=false;
    for(const side of [-1,1]){
      const elbow=side*23;
      limb(side*14,-39,elbow,-29,9,tone,tone);
      limb(elbow,-29,side*26,-16,8,"#16263d","#4c6481");
      oval(ink,side*26,-15,5,5);
    }
    body();
  }else if (pistol) pistolSprite(pistol, body, i, wide,tone);
  else if (
    m?.climb ||
    m?.grenade ||
    (m?.kit != null && (m.kit !== 4 || t < 0.42))
  ) {
    const reach = m.climb ? sin(step) : sin(PI * clamp(t / 0.34, 0, 1));
    if (rig && m?.climb) {
      // The wings/spider legs stay under the arm layers; both wrists reach
      // the climbing holds, then the actual near shoulder pad is restored.
      const hx = 19, hy = -49 - reach * 9;
      const farElbow = insectArm(rig,wide,true,true,-16,-49+reach*9,0,1,tone);
      body();
      const nearElbow = insectArm(rig,wide,true,false,hx,hy,0,1,tone);
      insectPad(rig,wide,true,body);
      insectGlove(rig,-16,-49+reach*9,farElbow);
      insectGlove(rig,hx,hy,nearElbow);
    } else if(!rig){
      const rear=pose.rear||!!m.climb;
      const arm=far=>{
        const side=far?(rear?-1:1):(rear?1:-1);
        const x=side*20+(m.grenade||m.kit!=null?reach*14:0),y=-40-side*reach*15;
        crewArm(wide,i,rear,far,x,y,1,0,tone,acc);
        oval(ink,x,y,4.6,4.6);rect("#53667a",x-3,y-3,6,5);
      };
      arm(true);
      if(rear){arm(false);body();}else{body();arm(false);crewPad(body,wide,false);}
    } else {
      const rear=pose.rear;
      const arm=far=>{
        const side=far?(rear?-1:1):(rear?1:-1);
        const x=side*20+reach*14,y=-40-side*reach*15;
        const elbow=insectArm(rig,wide,rear,far,x,y,0,1,tone);
        insectGlove(rig,x,y,elbow);
      };
      arm(true);
      if(rear){arm(false);body();}else{body();arm(false);insectPad(rig,wide,false,body);}
    }
  } else {
    const X = gun ? pose.gx : 6 + round(swing * 7 + aim * 2),
      Y = gun ? pose.gy : -27 - round(aim * 6) + round(swing * 5),
      ang = gun
        ? pose.pitch
        : -0.91 -
          aim * (w === 1 ? 0.93 : 1.55) +
          swing * (w === 1 ? 2.75 : 3.17) +
          tilt,
      span = gun ? pose.length : 1;
    // The supporting hand stays on the pump during its return stroke.
    const pump = w === 2 ? round(max(0, 1 - abs(t - 0.49) * 10) * 6) : 0;
    const ex = X + cos(ang) * (gun ? 15 - pump : 5) * span - sin(ang) * 3,
      ey = Y + sin(ang) * (gun ? 15 - pump : 5) * span + cos(ang) * 3;
    const rear = pose.rear,
      shoulder = rear ? 17 : -15;
    const hxNew = rear ? X+3 : X, hyNew=Y+3;
    const supportX=gun?ex:(rear?-17:21), supportY=gun?ey:-23;
    let farJoint, nearJoint;
    if (rig) {
      const fx=gun ? ex : 18+gait*2, fy=gun ? ey : -21+gait*2;
      if (!rear) {
        // Far arm behind the bust, near arm in front, then the near
        // pauldron in front of both. The weapon is drawn after these layers.
        farJoint=insectArm(rig,wide,false,true,fx,fy,gait,aim,tone);
        body();
        nearJoint=insectArm(rig,wide,false,false,hxNew,hyNew,gait,aim,tone);
        insectPad(rig,wide,false,body);
      } else {
        farJoint=insectArm(rig,wide,true,true,fx,fy,gait,aim,tone);
        nearJoint=insectArm(rig,wide,true,false,hxNew,hyNew,gait,aim,tone);
      }
    } else {
      farJoint=crewArm(wide,i,rear,true,supportX,supportY,aim,gait,tone,acc);
      if(!rear)body();
      nearJoint=crewArm(wide,i,rear,false,hxNew,hyNew,aim,gait,tone,acc);
    }
    c.save();
    c.translate(X, Y);
    c.rotate(ang);
    c.scale(span, 1);
    c.lineCap = "butt";
    if (gun && w >= 4) drawGun(w, recoil, acc);
    else if (gun) {
      rect(ink, -12, -5, 40, 9);
      rect("#3e5065", -11, -4, 25, 5);
      rect("#a2baca", -10, -4, 28, 1);
      rect(ink, 6, 1, 6, 8);
      rect("#394963", 7, 3, 4, 5);
      rect("#92a0a9", 19, -3, 10, 2);
      rect(ink, 27, -4, 4, 6);
      rect(acc, 1, -2, 4, 2);
      if (w === 2) {
        rect("#bf6936", -11, -3, 9, 4);
        rect("#a25634", 10 - pump, 0, 12, 4);
        rect("#ffc36b", 12 - pump, 0, 7, 1);
      } else {
        rect(ink, 0, -9, 11, 5);
        rect("#48627a", 1, -8, 8, 2);
        rect(red, 9, -8, 2, 3);
        rect("#374966", 13, -3, 8, 4);
      }
      if (recoil > 0.25)
        poly("#fff1aa", 30, -1, 35, -8, 34, -4, 49, -2, 36, 0, 40, 5, 31, 1);
    } else if (w === 0) {
      poly(
        ink,
        -7,
        -3,
        9,
        -3,
        21,
        -6,
        37,
        -6,
        39,
        -4,
        39,
        4,
        37,
        6,
        21,
        6,
        9,
        3,
        -7,
        3,
      );
      poly(
        "#bc6636",
        -6,
        -1,
        10,
        -2,
        21,
        -4,
        36,
        -4,
        37,
        3,
        21,
        4,
        9,
        1,
        -6,
        1,
      );
      rect("#ffe096", 19, -4, 17, 3);
      rect("#fbac55", 11, -2, 12, 2);
      rect("#c13c35", 31, -4, 3, 8);
      rect(ink, -7, -3, 3, 6);
    } else {
      rect(ink, -9, -2, 20, 5);
      rect(yellow, 8, -6, 3, 12);
      poly(ink, 11, -3, 36, -3, 47, -6, 43, 0, 35, 2, 11, 3);
      poly("#b2ecff", 11, -2, 37, -2, 46, -5, 40, 0, 11, 2);
      line("white", 1, 12, 1, 36, 0, 43, -3);
      rect(red, -9, -2, 3, 4);
    }
    c.restore();
    const glove = (x, y) => {
      rect(ink, x - 4, y - 4, 9, 9);
      rect("#53667a", x - 3, y - 3, 7, 5);
      rect("#9eabb2", x - 2, y - 3, 5, 1);
      rect("#1c2b42", x - 2, y, 5, 3);
    };
    if (!rig && gun && !rear && span>=.72) glove(ex, ey);
    if (gun && w !== 8 && sin(ang) > 0.68 && aim > 0.7) {
      // From the front the bore is visible beyond the gloved support hand.
      const ax = X + (muzzle[w] - 1) * span * cos(ang) + sin(ang),
        ay = Y + (muzzle[w] - 1) * span * sin(ang) - cos(ang);
      line(ink, 8, ax - 8 * cos(ang), ay - 8 * sin(ang), ax, ay);
      line("#626f83", 4, ax - 8 * cos(ang), ay - 8 * sin(ang), ax, ay);
      oval(ink, ax, ay, 5, 4);
      oval("#adbccd", ax, ay, 4, 3);
      oval(ink, ax, ay, 2.5, 2);
    }
    if (rig) {
      if (!rear || span>=.72) {
        const fx=gun ? ex : 18+gait*2, fy=gun ? ey : -21+gait*2;
        insectGlove(rig,fx,fy,farJoint);
      }
      insectGlove(rig,hxNew,hyNew,nearJoint);
      if(rear)body();else insectPad(rig,wide,false,body);
    } else {
      if(rear&&gun&&span>=.72)glove(ex,ey);
      glove(hxNew,hyNew);
      if(!gun)glove(supportX,supportY);
      if(rear)body();else crewPad(body,wide,false);
    }
  }
  c.restore();
  c = ctx;
  let [x, y] = firingPos(u, m);
  c.save();
  c.translate(round(x), round(y));
  if(u.i<4 && u.down){
    // Pivot the complete sprite outside the atlas so head and boots stay intact.
    const t=u.down, fall=t*t*(3-2*t);
    c.save();
    c.globalAlpha*=fall*.8;
    oval("#030913",0,3,38,12);
    c.restore();
    c.scale(facing,1);
    c.translate(30*fall,3*fall-8*sin(t*PI));
    c.scale(1-.21*fall,1-.42*fall);
    c.rotate(-1.32*fall);
    c.scale(facing,1);
  }
  c.scale(facing * fat * 1.12, fat * 1.1);
  c.imageSmoothingEnabled = true;
  c.drawImage(fig, -75, -111, 160, 134);
  c.restore();
}
function pistolSprite(p, body, i, wide,tone) {
  const { gx, gy, rear, pitch, length, kick,lift } = p;
  crewArm(wide,i,rear,true,gx+2,gy+3,lift,0,tone,tint[i]);
  if(!rear)body();
  crewArm(wide,i,rear,false,gx-2,gy+2,lift,0,tone,tint[i]);
  c.save();
  c.translate(gx, gy);
  c.rotate(pitch);
  rect(ink, -5, -5, 9, 15);
  rect("#685345", -3, -3, 6, 12);
  rect(ink, 0, -4, 10, 7);
  rect("#8497a7", 3, -2, 5, 3);
  rect(ink, -6, -2, 12, 10);
  rect("#435971", -5, -1, 10, 7);
  rect("#92a5ba", -4, 0, 8, 2);
  rect("#223447", -4, 4, 8, 2);
  c.scale(length, 1);
  rect(ink, -5, -9, 25, 8);
  rect("#455b73", -4, -8, 23, 5);
  rect("#c9d5de", -4 - 3 * kick, -8, 22, 2);
  rect(ink, 13, -10, 3, 2);
  rect(tint[i], 11, -6, 4, 2);
  for (let j = 0; j < 3; j++) rect(ink, -3 + j * 2 - 3 * kick, -6, 1, 3);
  rect(ink, 18, -8, 2, 6);
  c.restore();
  if(rear)body();else crewPad(body,wide,false);
}
