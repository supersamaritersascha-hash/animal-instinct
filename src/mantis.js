const hunting = b => 3*b.hp > 2*(b.maxHp||45);
const enraged = b => 3*b.hp <= (b.maxHp||45);
const bossPhase = b => hunting(b) ? "Jagd" : enraged(b) ? "Raserei" : "Duell";
function prey(b) {
  const score = (v) =>
    v.hp +
    dist(v, b) * 0.55 -
    (living(true).some((a) => a !== v && dist(v, a) < 4) ? 0 : 6);
  return living(true).sort((a, c) => score(a) - score(c))[0];
}
function jumpTile(b, target, retreat = false) {
  const options = [];
  for (let x = max(0, b.x - 8); x <= min(size - 1, b.x + 8); x++)
    for (let y = max(0, b.y - 8); y <= min(size - 1, b.y + 8); y++) {
      const f = { x, y };
      if (roomAt(f) || dist(f, b) > 8 || blocked(x, y) || burning(f)) continue;
      const ideal = retreat ? 5 : hunting(b) ? 4 : 1;
      options.push({
        ...f,
        value:
          abs(dist(f, target) - ideal) +
          (high(f) ? (ideal === 1 ? 2 : -0.7) : 0) +
          dist(f, b) * 0.015,
      });
    }
  return options.sort((a, c) => a.value - c.value)[0];
}
function prepareLeap() {
  if (run?.stage !== 2) return;
  const b = people[8];
  b.warning =
    b.hp && !b.stunned && (!hunting(b) || turn % 2 === 1)
      ? jumpTile(b, prey(b))
      : null;
}
function bossMove(u, special, tiles, to = null) {
  const [x, y] = pos(u);
  const v = tiles[0] || to;
  if (v) faceToward(u, v);
  motion = {
    u,
    special,
    p: [],
    t: 0,
    tiles,
    to,
    from: cellOf(u),
    originHeight: heightAt(u),
  };
  if (!to)noteNoise(u,true);
  if (to) {
    playSample(1, 0.54, 1.34);
    u.warning = null;
  }
  if (special !== "Reflexsprung") tip("Mantis · " + special, 980);
  cards();
}
function bossTurn(b) {
  if (b.warning) {
    const to = b.warning;
    b.warning = null;
    if (!blocked(to.x, to.y) && dist(b, to) <= 8) {
      b.ap--;
      return bossMove(b, "Sprung", [], to);
    }
  }
  const near = living(true).filter(
    (a) => high(a) === high(b) && dist(a, b) < 1.6 && !wallTrace(a, b, true),
  );
  const visible = living(true)
    .filter((a) => dist(a, b) <= 11 && !lineBlocked(b, a))
    .sort((a, c) => a.hp - c.hp);
  if (near.length && (!hunting(b) || !visible.length || b.pattern % 2)) {
    b.ap--;
    b.pattern++;
    return bossMove(b, "Klingensturm", near);
  }
  if (visible.length) {
    b.ap--;
    const cross = b.pattern++ % 2 === 0;
    return bossMove(
      b,
      cross ? "Kreuzfeuer" : "Revolver",
      visible.slice(0, cross ? 2 : 1),
    );
  }
  const track = path(b, prey(b), true);
  if (track?.length)
    return perform(plan(b, track[min(b.pace, track.length) - 1]));
  b.ap = 0;
}
function bossAnimation(m, dt) {
  const { u: b, special: key, to, from } = m;
  const t = (m.t += dt);
  if (to) {
    const k = min(1, t / 0.64);
    b.x = from.x + (to.x - from.x) * k;
    b.y = from.y + (to.y - from.y) * k;
    b.lift = m.originHeight * (1 - k) + heightAt(to) * k + sin(PI * k) * 137;
    if (k === 1 && !m.landed) {
      b.deck = to.deck;
      b.x = to.x;
      b.y = to.y;
      delete b.lift;
      m.landed = true;
      shake = 6;
      playSample(5, 1.7, 0.67);
      m.tiles =
        key === "Sprung"
          ? living(true).filter(
              (a) =>
                dist(a, b) < 1.6 &&
                !wallTrace(a, b, true) &&
                high(a) === high(b),
            )
          : [];
      ignite(b);
      if (!b.hp) {
        m.report = "Im Feuer ausgeschaltet";
        return resolve();
      }
    }
  }
  if ((!m.fired || m.secondGun) && t >= (to ? 0.64 : m.secondGun ? 0.46 : 0.32)) {
    m.fired = true;
    const blade = key === "Klingensturm",
      cross = key === "Kreuzfeuer";
    if(blade)playSample(1,1.7,.8);
    const hits = m.hitLog??=[];
    const second=!!m.secondGun;
    m.secondGun=cross&&!second&&m.tiles.length>1;
    m.tiles.forEach((v, j) => {
      if(cross&&((j>0)!==second))return;
      const [x, y] = pos(b),
        [a, h] = pos(v);
      const gun = !to && !blade;
      if (gun) {
        const compact=cross&&j===0;
        playSample(compact?15:18,compact?1.12:cross?1:1.26,compact ? .87:cross?1:.89);
        const start = bossGun(b, cross && j === 0 ? -1 : 1, v);
        if(exposed(b))fx.push({
          type: 1,
          x: start[0],
          y: start[1],
          a,
          b: h - 32,
          t: 0,
          life: 0.17,
          col: yellow,
        });
      } else
        fx.push({
          type: 2,
          x: a,
          y: h - 30,
          theta: Math.atan2(h - y, a - x),
          t: 0,
          life: 0.3,
          col: "#bfff61",
        });
      const hit =
        !gun || Math.random() * 100 < min(98,88 + perk(b,"aim") + (v.designated?15:0)+commandBonus(b) - (b.pinned?30:0) - cover(b, v) - perk(v, "avoid"));
      const loss = hit
        ? wound(v, (to ? 3 : blade ? 4 : cross ? 3 : 4) + (enraged(b) ? 1 : 0))
        : 0;
      hits.push(names[v.i] + (hit ? " −" + loss : " verfehlt"));
    });
    m.report = key + " · " + hits.join(" / ");
  }
  if (t > (to ? 0.88 : 0.75)) resolve();
}
// Mantis: a dedicated four-arm sprite rig. All coordinates here are visual
// only; bossTurn and bossAnimation remain the original combat system.
const mantisFig=canvas(660,540), mantisCtx=mantisFig.getContext("2d");
const bossArt={width:92,height:105,left:-46,top:-135,
  frontUpper:[68,171],frontFar:[197,162],rearUpper:[190,171],rearFar:[42,162],
  frontLower:[66,209],frontLowerFar:[194,209],rearLower:[190,209],rearLowerFar:[51,207],
  pad:[[33,145],[39,137],[53,129],[70,126],[84,130],[95,143],[98,158],[90,172],[78,182],[54,182],[36,173],[29,162]],
  rearPad:[[158,135],[171,127],[184,126],[201,132],[211,144],[219,157],[215,170],[202,181],[183,181],[169,173],[157,159]],
};
function bossPoint(p) {
  return [bossArt.left+p[0]*bossArt.width/240,bossArt.top+p[1]*bossArt.height/240];
}
function bossVisualPose(u,m=motion?.u===u?motion:null) {
  const facing=u.dir||1;
  const [dx,dy]=viewDelta(...(u.facing||[-1,0]));
  const v=m?.tiles?.[0]||m?.to;
  const [x,y]=pos(u);
  const target=v?pos(v):null;
  const rear=target?target[1]<y-17:dx+dy<-.25;
  const t=m?.t||0,walk=m?.p?.length?sin(m.walk||0):0;
  const air=!!(m?.to&&!m.landed), land=m?.to&&m.landed?max(0,1-(t-.64)*11):0;
  const cut=m?.special==="Klingensturm"?sin(PI*clamp((t-.05)/.55,0,1)):0;
  const raise=m?.special==="Kreuzfeuer"||m?.special==="Revolver"?clamp(min(t/.19,(.75-t)/.18),0,1):0;
  return {facing,rear,near:rear?1:-1,t,walk,air,land,cut,raise,bob:round(sin(time*4)*1.5+abs(walk)*2+land*5)};
}
function bossArmAnchor(p,side,lower=false) {
  const near=side===p.near;
  return bossPoint(p.rear
    ? lower?(near?bossArt.rearLower:bossArt.rearLowerFar):(near?bossArt.rearUpper:bossArt.rearFar)
    : lower?(near?bossArt.frontLower:bossArt.frontLowerFar):(near?bossArt.frontUpper:bossArt.frontFar));
}
function bossHand(u,d,v,p) {
  const side=d*p.facing, a=bossArmAnchor(p,side);
  const lift=v?p.raise:0;
  let gx=side*(34+lift*3-p.air*5),gy=a[1]+6-12*lift-p.air*9;
  const [x,y]=pos(u);
  const target=v?pos(v):null;
  let angle=target?Math.atan2(target[1]-32-y-p.bob-gy,(target[0]-x)*p.facing-gx):side>0?-.63:PI+.63;
  // The barrel and tracer share one grip transform, including recoil.
  const start=p.raise&&d===1&&motion?.special==="Kreuzfeuer"&&motion.tiles.length>1 ? .46 : .32;
  const recoil=v&&p.t>=start&&p.t<start+.14?4*(1-(p.t-start)/.14):0;
  gx-=cos(angle)*recoil;gy-=sin(angle)*recoil;
  return {side,a,gx,gy,angle,recoil};
}
function bossGun(u,side,v) {
  const p=bossVisualPose(u),h=bossHand(u,side,v,p),[x,y]=pos(u);
  return [x+p.facing*(h.gx+cos(h.angle)*28),y+p.bob+h.gy+sin(h.angle)*28,
    Math.atan2(sin(h.angle),p.facing*cos(h.angle))];
}
function mantisJoint(a,b,w,col,light="#82d8a5") {
  limb(a[0],a[1],b[0],b[1],w,col,light);
}
function mantisGrip(x,y,angle) {
  c.save();c.translate(x,y);c.rotate(angle);
  rect(ink,-6,-5,13,10);rect("#294e46",-5,-4,10,8);
  rect("#a9e3b2",-4,-4,7,2);rect("#142e2d",3,-2,3,6);
  c.restore();
}
function mantisUpper(u,p,side,v) {
  const h=bossHand(u,side*p.facing,v,p), a=h.a;
  const elbow=[side*(32+p.raise*2),a[1]+14+4*p.air-p.raise*6];
  mantisJoint([a[0],a[1]-2],elbow,9,"#1b6354");
  mantisJoint(elbow,[h.gx,h.gy],7,"#355c5b","#82b1ab");
  return ()=>{
    c.save();c.translate(h.gx,h.gy);c.rotate(h.angle);
    if(cos(h.angle)<0)c.scale(1,-1);
    // Two clearly different silhouettes: compact patterned MP (screen-left
    // slot) or the brass-accented heavy revolver (screen-right slot).
    const mp=side*p.facing<0;
    rect(ink,-7,-6,36,12);rect("#415762",-5,-5,31,9);rect("#bac8ca",-4,-5,26,2);
    rect(ink,0,3,7,10);rect("#506370",1,4,5,7);
    if(mp){rect(ink,10,2,7,13);rect("#7c939c",11,3,5,8);rect("#54dd91",0,-7,8,2);}
    else {oval("#bd9768",8,0,6,5);rect("#d4ac73",23,-4,5,6);}
    rect(ink,26,-4,3,8);rect("#82aba9",24,-3,3,2);
    if(v&&h.recoil>1){glow("#ffeb96",31,0,16);poly("#fff4b1",28,-2,34,-8,33,-3,43,0,33,3,35,7);}
    c.restore();
    // Grip over the firearm's handle, not over the pauldron.
    mantisGrip(h.gx,h.gy+3,h.angle+PI/2);
  };
}
function mantisLower(p,side) {
  const a=bossArmAnchor(p,side,true);
  const elbow=[side*(32+5*p.cut),-30+5*p.air+4*p.cut];
  const hx=side*(39-15*p.cut-3*p.air),hy=-43+6*p.cut-7*p.air;
  mantisJoint(a,elbow,7,"#226d56");
  mantisJoint(elbow,[hx,hy],6.1,"#335b50","#9edba2");
  return ()=>{
    const angle=-.2+2.32*p.cut-(p.air ? .62 : 0);
    c.save();c.translate(hx,hy);c.scale(side,1);c.rotate(angle);
    // A longer, brighter blade silhouette remains distinct from the firearms.
    rect(ink,-8,-4,15,8);rect("#40514e",-7,-3,10,5);
    rect(ink,5,-8,5,16);rect("#cfbb57",6,-7,3,14);
    poly(ink,10,-6,39,-6,51,-11,45,2,12,6);
    poly("#b8e4d7",11,-4,39,-4,49,-9,43,1,12,3);
    line("#effff5",1.3,12,-4,39,-4,48,-9);
    if(side*p.facing>0)for(let k=15;k<38;k+=7)poly("#82aca7",k,2,k+5,1,k+3,7);
    c.restore();
    mantisGrip(hx,hy,Math.atan2(hy-elbow[1],hx-elbow[0]));
  };
}
function drawMantis(u) {
  const [x,y]=pos(u),m=motion?.u===u?motion:null,p=bossVisualPose(u,m);
  const world=c;
  c=mantisCtx;c.setTransform(3,0,0,3,0,0);c.clearRect(0,0,220,180);
  c.save();c.translate(110,150);
  c.lineCap="round";c.lineJoin="round";
  if(!u.hp){c.globalAlpha=max(0,1-(u.down||0));c.rotate((u.down||0)*1.45);}
  if(u.hurt)c.translate(-u.hurt*3,0);
  // Two articulated legs, joined underneath the sprite's belt. The far leg
  // is painted first; the tucked jump and landing keep their hips attached.
  for(const d of [-p.near,p.near]) {
    const stride=p.walk*d, hip=[d*10,-34+p.bob],
      knee=[d*(22+stride*5),-19+(p.air?-13:0)+p.land*3],
      foot=[d*(18+stride*8),-2-(p.air?10+5*d:0)-max(0,stride)*6];
    mantisJoint(hip,knee,11,"#28574b","#77bc91");
    mantisJoint(knee,[foot[0],foot[1]-3],8,"#193d3a","#578c71");
    rect(ink,knee[0]-5,knee[1]-4,10,8);rect("#4f8670",knee[0]-4,knee[1]-3,8,4);
    poly(ink,foot[0]-6,foot[1]-7,foot[0]+5,foot[1]-7,foot[0]+10,foot[1]-1,foot[0]+8,foot[1]+2,foot[0]-8,foot[1]+2);
    poly("#315754",foot[0]-5,foot[1]-5,foot[0]+4,foot[1]-5,foot[0]+8,foot[1]-1,foot[0]-6,foot[1]-1);
    line("#85b7a0",1.5,foot[0]+1,foot[1]-4,foot[0]+6,foot[1]-3);
  }
  c.translate(0,p.bob);
  const targetFor=(side)=>{
    const d=side*p.facing;
    return m?.special==="Kreuzfeuer"?m.tiles[d===-1?0:1]:m?.special==="Revolver"&&d===1?m.tiles[0]:null;
  };
  const art=p.rear?mantisBack:mantisFront;
  const body=()=>{
    c.imageSmoothingEnabled=true;
    c.drawImage(art,bossArt.left,bossArt.top,bossArt.width,bossArt.height);
    c.imageSmoothingEnabled=false;
  };
  // Far-side weapons and appendages truly pass behind the torso and elytra.
  const far=-p.near;
  const lowerFar=mantisLower(p,far),upperFar=mantisUpper(u,p,far,targetFor(far));
  lowerFar();upperFar();body();
  // Near forearms and lower sockets are visible in front. Restore the exact
  // raster shoulder pad after laying their upper arms, before grips/weapons.
  const lowerNear=mantisLower(p,p.near),upperNear=mantisUpper(u,p,p.near,targetFor(p.near));
  c.save();c.beginPath();
  const mask=p.rear?bossArt.rearPad:bossArt.pad;
  mask.forEach((v,j)=>{const a=bossPoint(v);if(j)c.lineTo(...a);else c.moveTo(...a);});
  c.closePath();c.clip();body();c.restore();
  lowerNear();upperNear();
  c.restore();c=world;
  c.save();c.translate(round(x),round(y));c.scale(p.facing,1);c.imageSmoothingEnabled=true;
  c.drawImage(mantisFig,-110,-150,220,180);c.restore();
}
