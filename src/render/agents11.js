// The six legs alternate in two tripods. Keep the centre of mass close to the floor.
function roach(step,bite,rear){
  c.save();
  c.lineCap=c.lineJoin="round";
  const legs=side=>{
    for(let i=0;i<3;i++){
      const swing=side*(i===1?-1:1)*sin(step);
      const hip=-21+16*i, knee=hip+(i-1)*11+4*swing;
      const foot=knee+(i-1)*7+5*swing, y=side*6-7-max(0,swing)*7;
      line(ink,7,hip,-17,knee,-24+side*6,foot,y,foot+5,y+1);
      line("#87463c",4,hip,-18,knee,-25+side*6,foot,y);
      line("#ffac58",1.3,hip,-20,knee,-26+side*6);
      oval("#311c2a",knee,-24+side*6,4,4);
      oval("#ff824a",knee-1,-25+side*6,2,2);
    }
  };
  legs(-1);
  function skull(){
    c.save();c.translate(21+10*bite,-19+3*bite);
    for(const s of [-1,1]){
      const a=sin(time*4+s)*4;
      line(ink,3,6,-6,14,-20,22,-32+s*6+a,32,-32+s*7+a);
      line("#ffb149",1,7,-6,14,-20,22,-32+s*6+a,32,-32+s*7+a);
    }
    oval(ink,0,0,18,14);oval("#82362b",0,-2,16,10);
    poly("#d86a32",-11,-6,-2,-12,10,-10,14,-5,2,-7);
    for(const s of [-1,1]){
      const k=s*(5+6*bite);
      poly(ink,9,2,16,k,23,k,18,1,25,k+2,20,k+6,10,7);
      line("#f6c680",2,13,4,20,k+2,18,k);
    }
    oval(ink,5,-2,8,6);glow("#ff310ba0",6,-2,12);
    poly("#ff5127",0,-6,11,-2,7,1,2,-1);oval("#fff3ad",6,-2,2,1.5);
    c.restore();
  }
  if(rear)skull();
  oval(ink,-8,-22,34,17);
  for(let i=0;i<5;i++){
    const x=-32+i*9, h=[9,12,14,16,15][i];
    oval(ink,x,-22,11,h+2);oval("#492433",x,-23,9,h);
    poly("#934630",x-8,-21,x-7,-22-h*.7,x,-22-h,x+8,-21-h*.76,x+6,-21,x-4,-17);
    line("#f49345",2,x-7,-22-h*.6,x,-21-h,x+6,-21-h*.76);
    line("#461f2d",2,x-3,-22,x+5,-25);
  }
  legs(1);
  if(!rear)skull();
  c.restore();
}
function dragonfly(phase,rear){
  c.save();c.lineCap=c.lineJoin="round";
  const wing=(s,j)=>{
    c.save();c.rotate(s*(.55+sin(phase)*.31)+j*.16);
    c.scale(j?-1:1,1);
    poly("#071525",0,0,17,-10,48,-10,55,-5,46,2,21,5);
    poly("#6ee4febd",1,0,18,-8,47,-8,52,-5,45,0,21,3);
    line("#c1ffff",1,2,0,19,-8,47,-8,51,-5);
    line("#2384ad",1,6,0,46,-5,29,1,19,-7,24,1);
    rect("#ffe779",44,-7,5,3);
    c.restore();
  };
  const head=()=>{
    oval(ink,14,3,16,12);oval("#304c64",14,1,14,9);
    for(const x of [10,23]){
      oval("#051325",x,3,7,8);oval("#0086b6",x,3,5,6);
      oval("#72ffff",x,2,3,4);oval("#efffff",x-1,0,1.6,2);
    }
    rect("#ff574c",15,9,4,3);
    glow("#2aeaff60",13,3,23);
  };
  if(rear)head();
  for(let j=0;j<2;j++)wing(j?-1:1,j);
  line(ink,9,-4,0,-38,-9,-51,-7);
  for(let i=0;i<7;i++){
    const x=-9-6*i,y=max(-9,x*.23);
    rect("#34608d",x-2,y-3,5,6);rect(i%2?"#72ffff":"#dbebff",x-2,y-3,5,2);
  }
  for(const x of [-10,2,10])line("#0b1c2a",3,x,4,x-4,14,x+1,19);
  oval(ink,-4,0,19,12);oval("#23516c",-4,-1,16,9);
  poly("#729db6",-19,-3,-9,-9,4,-8,9,-3);
  for(const x of [-14,-8,-2])rect("#70ffe9",x,-4,3,7);
  for(let j=0;j<2;j++)wing(j?1:-1,j);
  if(!rear)head();
  c.restore();
}
// Short, bent guard pose; two successive arm extensions within each attack.
function ladyPunchPose(t,hook=false,attacking=true){
  const pulse=(a,b,d)=>{if(!attacking||t<=a||t>=d)return 0;
    const k=t<b?(t-a)/(b-a):(d-t)/(d-b);return k*k*(3-2*k)};
  const first=pulse(.035,.17,.30),second=pulse(.25,.42,.64);
  return {far:hook?second:first,near:hook?first:second,drive:Math.max(first,second)};
}
function syndicateSprite(u){
  const [x,y]=pos(u),m=motion?.u===u?motion:null;
  const stride=m?.p.length?m.walk:0,t=stride?0:m?.t||0;
  const attack=m?.target?sin(PI*clamp((t-.18)/.48,0,1)):0;
  const [a,b]=viewDelta(...(u.facing||[1,0])),rear=a+b<0;
  c.save();c.translate(x,y);c.scale(u.dir,1);
  if(u.down){c.globalAlpha*=1-u.down;c.rotate(1.3*u.down)}
  const hook=u.kind===12&&m?.damage===6;
  const punches=ladyPunchPose(t,hook,!!m?.target&&!m?.p?.length);
  c.translate((u.kind===12?6*punches.drive:attack*9)-5*u.hurt,0);
  if(u.kind===11){
    c.translate(0,-abs(sin(stride))*2);roach(stride,attack,rear);
  }else if(u.kind===13){
    c.translate(0,-49+sin(time*3+u.i)*4+u.down*45);dragonfly(time*23+u.i,rear);
  }else{
    c.lineJoin=c.lineCap="round";
    const step=sin(stride)*8;
    for(const side of [1,-1]){
      const delta=step*side*.68,lift=max(0,side*sin(stride))*5;
      const foot=side*13+delta,knee=side*10+delta*.6+2,ky=-15-lift*.45;
      limb(8*side,-26,knee,ky,13,"#46506a","#79869a");
      limb(knee,ky,foot,-4-lift,11,"#232433","#614447");
      rect(ink,foot-6,-8-lift,18,10);rect("#85635b",foot-4,-7-lift,12,3);
    }
    c.translate(0,-abs(step)*.45+sin(time*3)*1.3);
    const armPose=far=>{
      const hit=far?punches.far:punches.near;
      // Raster already shows the upper red chitin arm. The moving elbow
      // starts at its lower edge, not on the shoulder shell or vest.
      const ax=rear?(far?-23:19):(far?24:-18),ay=rear?-32:-32;
      const ex=ax+hit*(far?7:15),ey=ay-hit*6;
      const restX=rear?(far?-17:28):(far?28:4);
      const restY=rear?(far?-44:-41):(far?-42:-39);
      const hx=restX+hit*(rear?(far?47:15):(far?14:28));
      const hy=restY-hit*(hook?6:1);
      return {ax,ay,ex,ey,hx,hy,far};
    };
    const fore=({ax,ay,ex,ey,hx,hy,far})=>{
      // A tiny moving elbow segment only; no duplicate upper bicep.
      if(hypot(ex-ax,ey-ay)>1)limb(ax,ay,ex,ey,8,"#8a302f","#cc5148");
      articulatedForearm(ex,ey,hx,hy,9.5,"#513239","#8f6657",null);
      const theta=Math.atan2(hy-ey,hx-ex);
      c.save();c.translate(hx,hy);c.rotate(theta*.38);
      oval(ink,0,0,9.2,8.5);oval("#9c7055",0,0,7.6,7);
      rect("#d5be8d",-6.5,-3.3,13,6.6);
      for(let j=-4;j<=4;j+=4)line("#785347",1.2,j,-3,j-1,2.7);
      line("#fff1b7",1.1,-5,-3.4,5,-3.4);
      c.restore();
    };
    // Anatomical depth: both upper arms attach behind the sprite's shoulder
    // armour. The nearer forearm can cross the chest, never the shoulder.
    // The visible shoulder changes with the rear-facing atlas.
    const near=armPose(false),far=armPose(true);
    const art=rear?insectBacks[8]:insectFaces[8],body=()=>c.drawImage(art,-38,-92,76,76);
    fore(far);
    if(rear){
      // A rear-facing fighter's arms lie forward of the torso, not across
      // the back of the wing cases. Only the visible outer ends survive.
      fore(near);body();
    }else{
      body();fore(near);
      // Restore exactly the black pauldron and red upper chitin arm above
      // the elbow. Do not copy a rectangle containing the chest/fist.
      atlasOccluder(body,76,76,-38,-92,[[18,108],[23,96],[32,87],[44,85],[57,91],[65,104],[69,116],[67,128],[61,137],[50,145],[39,147],[27,141],[20,132]]);
    }
  }
  c.restore();
}

// Crab guard: generated armoured bust, articulated chitin forearms and
// pincers, separately animated so the pauldron is never covered by an arm.
function crabSprite(u){
  const [x,y]=pos(u),m=motion?.u===u?motion:null;
  const walking=!!m?.p?.length,step=walking?m.walk:0,t=walking?0:m?.t||0;
  const hit=m?.target?sin(PI*clamp((t-.05)/.62,0,1)):0;
  const [a,b]=viewDelta(...(u.facing||[1,0])),rear=a+b<0;
  c.save();c.translate(x,y);c.scale(u.dir,1);
  if(u.down){c.globalAlpha*=1-u.down;c.rotate(1.3*u.down)}
  c.translate(5*hit-5*u.hurt,0);c.lineJoin=c.lineCap="round";
  const lift=sin(step),bob=walking?-abs(lift)*2:sin(time*2+u.i);
  for(const s of [1,-1]){
    const shift=lift*s*6,up=max(0,lift*s)*5,foot=s*15+shift;
    limb(s*10,-24,s*13+shift*.5,-12-up,15,"#3d475a","#778094");
    limb(s*13+shift*.5,-12-up,foot,-4-up,13,"#232e43","#6e5e5e");
    rect(ink,foot-7,-7-up,19,10);rect("#54677a",foot-5,-7-up,12,3);
  }
  c.translate(0,bob);
  const art=(rear?insectBacks:insectFaces)[13],body=()=>{c.imageSmoothingEnabled=true;c.drawImage(art,-39,-86,78,72);c.imageSmoothingEnabled=false};
  const guard=!!u.screen||m?.tech==="guard";
  function arm(far){
    const ax=rear?(far?-21:24):(far?28:-22),ay=-34;
    const ex=ax+(far?2:5),ey=ay+5-hit*3;
    const hx=(rear?(far?-16:34):(far?32:4))+hit*(far?9:15)+(guard?1:0);
    const hy=(rear?(far?-46:-43):(far?-41:-39))-hit*3-(guard?6:0);
    limb(ax,ay,ex,ey,9,"#a84433","#e98948");
    articulatedForearm(ex,ey,hx,hy,10,"#8c352d","#d96b3d",null);
    const angle=Math.atan2(hy-ey,hx-ex)*.35;
    c.save();c.translate(hx,hy);c.rotate(angle);
    // Broad chela base, two jointed pincers. They close on the strike.
    oval(ink,0,0,10,8);oval("#b44c35",0,-1,8.5,6.6);
    poly("#ed8850",-7,-3,-5,-6,2,-6,6,-3,2,-1,-4,-1);
    const open=guard?1.5:3.2-2.8*hit;
    // Curved organically tapering pincers rather than rectangular pliers.
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      c.beginPath();c.moveTo(2,2);
      c.bezierCurveTo(6,7,10,9+open,15,7+open);
      c.bezierCurveTo(19,5+open,20,1+open,17,-2+open);
      c.bezierCurveTo(16,2+open,12,3,9,1);
      c.bezierCurveTo(6,-1,4,-2,2,2);c.closePath();
      c.fillStyle=side<0?"#d85a36":"#af4432";c.fill();
      c.lineWidth=1.6;c.strokeStyle=ink;c.stroke();
      c.beginPath();c.moveTo(6,4);c.quadraticCurveTo(12,9+open,17,4+open);
      c.lineWidth=1.3;c.strokeStyle=side<0?"#fdab6b":"#e17c46";c.stroke();
      c.restore();
    }
    for(const k of [-3,2])line("#702e29",1.2,k,-4,k+1,4);
    c.restore();
  }
  arm(true);
  if(rear){arm(false);body()}else{
    body();arm(false);
    atlasOccluder(body,78,72,-39,-86,[[13,108],[18,87],[31,78],[49,72],[62,78],[75,90],[76,105],[68,121],[50,132],[33,132],[21,122]]);
  }
  c.restore();
}
