function effects() {
  if (motion && !motion.power) equipmentEffects(motion);
  if (motion?.grenade && motion.t < 0.74) {
    const [x, y] = arcPoint(
      motion.u,
      motion.to,
      clamp((motion.t - 0.18) / 0.56, 0, 1),
    );
    drawGrenade(x,y,motion.t,motion.grenade==="frag");
  }
  for (let f of fx) {
    let { type, x, y, t, col } = f,
      r = t / f.life;
    c.save();
    c.globalAlpha = 1 - r;
    if (type === 5) {
      const n = 1 - (1 - r) ** 4;
      if(r<.28)glow("#fff4d0",x,y-15,1+116*(1-r/.28));
      for(let j=0;j<21;j++){
        const a=j*2.4,L=44+(j%8)*15;
        const px=x+cos(a)*n*L,py=y+sin(a)*n*L*.44-75*sin(r*PI)*(j%4)/3;
        line(j%3?"#ffb04e":"#fff",2,px,py,px+cos(a)*12*(1-r),py+sin(a)*8);
        if(r>.32)oval("#4137487d",px,py-r*48,9+14*r,8+14*r);
      }
      glow("#ff671a", x, y - 20, 1+n * 157);
      c.beginPath();
      c.ellipse(x, y, 105 * n, 49 * n, 0, 0, PI * 2);
      c.strokeStyle = "#ffe19c";
      c.lineWidth = 6 * (1 - r);
      c.stroke();
      for (let j = 0; j < 13; j++) {
        const a = x + cos(2.4 * j) * n * 52,
          b = y - 8 - 57 * r + sin(2.4 * j) * n * 24;
        const s = 6 + 14 * n + 4 * cos(j);
        oval(r > 0.53 ? "#393444" : "#fc5123", a, b, s, s);
        if (r < 0.53) oval(j % 2 ? yellow : "#fff7d9", a, b, s * 0.7, s * 0.7);
      }
    }
    if (type === 4) {
      c.globalAlpha = min(1, 2 * (1 - r));
      c.font = "bold 19px hud";
      c.textAlign = "center";
      c.strokeStyle = ink;
      c.lineWidth = 4;
      c.fillStyle = col;
      c.strokeText(f.text, x, y - 37 * r);
      c.fillText(f.text, x, y - 37 * r);
    }
    if (type === 6) {
      const a = x + (f.a - x) * r,
        b = y + (f.b - y) * r;
      c.globalAlpha = 1;
      const ang = Math.atan2(f.b - y, f.a - x);
      line(ink, 5, a, b, a - 22 * cos(ang), b - 22 * sin(ang));
      line(cyan, 2, a, b, a - 22 * cos(ang), b - 22 * sin(ang));
    }
    if (type === 1) {
      glow("#ffb224", x, y, 47);
      line("#ffe490", 2, x, y, f.a, f.b);
      line("#fff", 1, x, y, f.a, f.b);
    }
    if (type === 2) {
      c.translate(x, y);
      c.rotate(f.theta);
      if (f.reverse) c.scale(1, -1);
      for (let i = 0; i < 18; i++) {
        c.beginPath();
        c.arc(0, 0, (f.weight?55:48) + i * (f.weight?.96:.61), -1.72 + r*1.5, 1.15 + r * 0.54);
        c.strokeStyle = i > 13 ? "#fff" : col;
        c.globalAlpha = ((1 - r) * i) / 18;
        c.lineWidth = 2;
        c.stroke();
      }
    }
    if (type === 3) rect(col, x + t * f.vx, y + t * f.vy + t * t * 260, 4, 3);
    c.restore();
  }
}
function drawGrenade(x,y,t,frag){
  const color=frag?yellow:cyan;
  glow(frag?"#ffce455e":"#66ffff54",x,y,18);
  c.save();c.translate(x,y);c.rotate(t*13);
  oval(ink,0,1,8,10);
  oval(frag?"#698353":"#4e7289",0,1,6.6,8.5);
  for(const h of [-4,0,4])rect("#243540", -6,h,12,1.5);
  for(const w of [-3,2])rect("#243540",w,-6,1,14);
  rect("#b3c9d4",-4,-11,8,4);
  rect(color,-6,1,12,2);
  line("#e6ffff",2,-4,-10,5,-10,8,-2);
  c.beginPath();c.arc(-6,-11,3,0,2*PI);c.strokeStyle="#f1de92";c.lineWidth=1.5;c.stroke();
  c.restore();
}
