// Orthographic pixel props. One world unit is a 112 x 48 diamond.
// Draw at half resolution, then enlarge by nearest neighbour for the game's atlas.
let blockFrames;
function blockSprite(name,x,y,turn=viewTurn){
  blockFrames??=createBlockSprites();
  const img=blockFrames[name][turn];
  c.drawImage(img,x-224,y-252,448,384);
}
function createBlockSprites(){
const createCanvas=canvas;
const ink="#091527", dark="#1b2e45", steel="#55738a", light="#a6c4ca", gold="#ffbc43", ice="#61fff1", pink="#ff5998";
const metals=[light,steel,dark],night=["#425776","#20324e","#122036"],wood=["#ffcb78","#b66b3b","#774339"],red=["#ff9474","#d64748","#852e45"],yellow=["#ffe38b","#eb9129","#a0562b"],blue=["#75dfdf","#218598","#155268"];
let c,turn,seed=1,detail=1;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function pt(x,y,z=0){
 for(let i=0;i<turn;i++)[x,y]=[-y,x];
 return detail>1?[28*(x-y),12*(x+y)-z*.5]:[Math.round(28*(x-y)),Math.round(12*(x+y)-z*.5)];
}
function poly(color,points,stroke){
 c.beginPath();for(const v of points)c.lineTo(...v);c.closePath();c.fillStyle=color;c.fill();
 if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke()}
}
function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(detail>1?x:Math.floor(x),detail>1?y:Math.floor(y),w,h)}
function line(col,w,a,b){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function oval(col,x,y,w,h){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
function box(x,y,z,w,d,h,p,edge=ink){
 let X=w/2,Y=d/2;
 let v=[[-X,-Y],[X,-Y],[X,Y],[-X,Y]].map(([u,v])=>pt(x+u,y+v,z));
 let roof=v.map(([a,b])=>[a,b-(detail>1?h/2:Math.round(h/2))]);
 for(let i=0;i<4;i++){let j=(i+1)%4;if(v[i][0]>v[j][0])poly(p[v[i][1]>v[j][1]?1:2],[v[i],v[j],roof[j],roof[i]],edge)}
 poly(p[0],roof,edge)
}
function rod(col,w,a,b){line(ink,w+1,pt(...a),pt(...b));line(col,w,pt(...a),pt(...b))}
function sign(label,x,y,z,color,w){
 let [a,b]=pt(x,y,z);c.save();c.translate(a,b);c.transform(1,turn%2?-.428:.428,0,1,0,0);
 rect(ink,-w/2,-7,w,14);rect(color,-w/2+1,-6,w-2,1);rect(color,-w/2+1,5,w-2,1)
 c.fillStyle=color;c.font="bold 10px hud";c.textAlign="center";c.fillText(label,0,4,w-2);c.restore();
}
function bush(x,y,w,h,p){
 for(let i=0;i<170;i++){
  const a=random()*6.283,r=Math.sqrt(random()),X=Math.round(x+w*r*Math.cos(a)),Y=Math.round(y+h*r*Math.sin(a));
  const index=Math.max(0,Math.min(p.length-1,Math.floor((.45-(Y-y)/h*.45-(X-x)/w*.19+(random()-.5)*.51)*p.length)));
  rect(p[index],X-2,Y-1,3+Math.floor(random()*4),2+Math.floor(random()*3))
 }
}
function stack(x,y,z,w=.63,d=.7){
 const p=random()<.5?wood:["#e3b578","#92644c","#674745"];
 box(x,y,z,w,d,20,p);rod("#fff1b7",2,[x-w/2,y,z+21],[x+w/2,y,z+21]);
 let [a,b]=pt(x,y,z+10);rect("#fff0c1",a+1,b+2,4,3);
}
function wall(name){
 const w=1;
 box(0,0,0,w,.08,128,night)
 for(let z=18;z<80;z+=8)rod("#3d5474",1,[-.5,0,z],[.5,0,z])
 for(let x of [-.25,.25])box(x,0,84,.42,.13,31,blue)
 for(let z of [0,77,118])box(0,0,z,1,.21,6,metals)
 box(-.46,0,0,.12,.19,130,metals);box(-.46,0,0,.17,.22,29,yellow)
 line("#ffdf85",2,pt(-.3,0,74),pt(.3,0,74))
}
function prop(name){
 const greens=["#081f32","#123e43","#146254","#2c9360","#82bf61"];
 switch(name){
 case "wall":wall(name);break;
 case "tree":
  oval("#05152288",0,0,24,9);
  for(let d of [-1,1])rod("#8b5545",3,[0,0,26],[d*.46,0,72]);
  box(0,0,1,.24,.24,63,wood);rod("#ffc16e",1,[0,.12,3],[0,.12,46]);
  bush(0,-39,23,14,greens);bush(-13,-47,15,12,greens);bush(10,-48,18,11,greens);bush(-1,-55,16,12,greens);
  for(let i=0;i<18;i++)rect("#fbe59b",random()*32-16,random()*24-62,1,1);
  break;
 case "shrub":
  box(0,0,0,.82,.82,13,night);box(0,0,10,.89,.89,5,metals);bush(0,-13,19,8,greens);
  for(let i=0;i<12;i++)rect(i%2?pink:"#ffd46e",random()*25-12,random()*8-18,2,2);
  break;
 case "bench":
  for(let i of [-.68,.68])box(i,0,0,.11,.5,16,metals);
  for(let i=-1;i<2;i++)box(0,.18*i,15,1.8,.15,4,wood);
  for(let i of [-.77,.77])box(i,-.23,13,.08,.08,21,night)
  for(let z of [22,29])box(0,-.23,z,1.83,.08,6,wood);
  break;
 case "lamp":
  box(0,0,0,.3,.3,14,night);box(0,0,12,.1,.1,78,metals);box(0,0,86,.32,.32,17,["#fff6bd","#ffdf78","#ffb65c"]);box(0,0,103,.42,.42,5,night)
  for(let i=14;i>3;i-=2)oval("#ffc76519",0,-47,i,i);break;
 case "fountain":
  for(let [y,w,h,col] of [[1,46,19,ink],[-3,45,19,steel],[-7,45,19,light],[-7,40,16,dark],[-6,38,14,"#1da7b7"]])oval(col,0,y,w,h);
  box(0,0,5,.36,.36,31,metals);oval(ink,0,-18,17,7);oval(light,0,-20,17,6);oval(ice,0,-20,14,5);
  for(let i=0;i<8;i++){let a=i*Math.PI/4;c.strokeStyle="#affaff";c.lineWidth=1;c.beginPath();c.moveTo(0,-21);c.quadraticCurveTo(23*Math.cos(a),-43,30*Math.cos(a),-7+10*Math.sin(a));c.stroke()}
  break;
 case "swing":
  for(let x of [-1.15,1.15])for(let y of [-.44,.44])rod(gold,3,[x,y,0],[x,0,69])
  rod(pink,4,[-1.28,0,69],[1.28,0,69])
  for(let x of [-.55,.55]){
   for(let dx of [-.27,.27])rod(light,1,[x+dx,0,66],[x+dx,.1,16]);
   box(x,.1,13,.64,.34,4,red)
  }break;
 case "slidePlatform":{
  // Pixel-art support tower. The upper walking surface is at exactly 54 world pixels.
  const posts=[[-.42,-.42],[-.42,.42],[.42,-.42],[.42,.42]];
  const depth=([x,y])=>pt(x,y,0)[1];
  posts.sort((a,b)=>depth(a)-depth(b));
  const post=([x,y])=>{
   box(x,y,0,.19,.19,4,night);
   rod("#399994",3,[x,y,4],[x,y,50]);
   rod("#9cece0",1,[x-.02,y,4],[x-.02,y,50]);
   box(x,y,43,.13,.13,7,metals);
  };
  posts.forEach(post);
  box(0,0,47,1,1,7,red);
  box(0,0,50,.96,.96,4,yellow);
  for(let x=-.36;x<=.38;x+=.18)rod("#ae693c",1,[x,-.44,54],[x,.44,54]);
  // No roof or upper pillars: the separately depth-sorted guardrails frame this field.
  break;}
 case "slideChute":{
  // Two ground squares under the descending slide; top aligns with platform x+0.5.
  for(let y of [-.31,.31]){
   rod("#398e92",3,[.15,y,0],[.15,y,25]);
   box(.15,y,0,.14,.18,4,night);
  }
  // One continuous moulded chute, with the rim tapering into a single
  // rounded run-out. Draw the strips in camera depth order so a far-facing
  // landing never overpaints the steeper section in front of it.
  const ramp=[[-1,54,6],[-.79,50,6],[-.16,30,6],[.40,12,5],[.68,5,3],[.94,3,0]];
  const depth=([x])=>pt(x,0,0)[1];
  const side=pt(0,.35,0)[1]>pt(0,-.35,0)[1]?1:-1;
  const segments=ramp.slice(0,-1).map((a,i)=>[a,ramp[i+1]]);
  segments.sort((a,b)=>(depth(a[0])+depth(a[1]))-(depth(b[0])+depth(b[1])));
  const end=ramp.at(-1),endFace=()=>poly("#b35c34",[
   pt(end[0],-.34,end[1]-2),pt(end[0],.34,end[1]-2),
   pt(end[0],.34,end[1]),pt(end[0],-.34,end[1])],ink);
  const endNear=depth(end)>depth(ramp[0]);
  if(!endNear)endFace();
  // Fill the uninterrupted bed below the depth-sorted face strips, preventing
  // antialias gaps at the shared cross sections.
  poly("#ffe283",[...ramp.map(([x,z])=>pt(x,-.34,z)),...ramp.slice().reverse().map(([x,z])=>pt(x,.34,z))],null);
  for(const [a,b] of segments){
   const [x,z,h]=a,[xx,zz,hh]=b;
   const near=.34*side,far=-near;
   // The underside, far rim, smooth yellow bed and near rim are layered as
   // connected faces, not a series of independent rods or triangles.
   poly("#9e5032",[pt(x,near,z-2),pt(xx,near,zz-2),pt(xx,near,zz),pt(x,near,z)],null);
   poly("#ad4334",[pt(x,far,z),pt(xx,far,zz),pt(xx,far,zz+hh),pt(x,far,z+h)],null);
   poly("#ffe283",[pt(x,-.34,z),pt(xx,-.34,zz),pt(xx,.34,zz),pt(x,.34,z)],null);
   poly("#fff0ac",[pt(x,-.23,z),pt(xx,-.23,zz),pt(xx,-.15,zz),pt(x,-.15,z)],null);
   poly("#ff9971",[pt(x,far,z+h),pt(xx,far,zz+hh),pt(xx,far+side*.045,zz+hh),pt(x,far+side*.045,z+h)],null);
   poly("#d85a40",[pt(x,near,z),pt(xx,near,zz),pt(xx,near,zz+hh),pt(x,near,z+h)],null);
   // Continuous raised edge with flush end: no floating caps.
   poly("#ff9971",[pt(x,near,z+h),pt(xx,near,zz+hh),pt(xx,near-side*.045,zz+hh),pt(x,near-side*.045,z+h)],null);
  }
  if(endNear)endFace();
  break;}
 case "kiosk":case "wc":case "neon":{
  const wc=name==="wc",nightclub=name==="neon",accent=wc?ice:nightclub?pink:gold;
  box(0,0,0,1.86,1.86,72,wc?metals:night)
  for(let s of [-1,1]){
   const x=turn<2?1:-1,y=turn===0||turn===3?1:-1;
   box(.42*s,.93*y,wc?1:24,.62,.06,wc?56:31,night);
   box(.93*x,.42*s,wc?1:24,.06,.62,wc?56:31,night);
   for(let z of [30,39,48]){
    line(accent,1,pt(.42*s-.15,.97*y,z),pt(.42*s+.15,.97*y,z))
    line(accent,1,pt(.97*x,.42*s-.15,z),pt(.97*x,.42*s+.15,z))
   }
  }
  box(0,0,62,2,2,7,[accent,accent,accent]);box(0,0,69,2.1,2.1,8,wc?blue:nightclub?red:yellow)
  box(-.3,0,77,.61,.53,10,metals);for(let z=0;z<4;z++)rect(ink,-10,-44+z*2,9,1)
  sign(wc?"WC":nightclub?"NITE 86":"KIOSK",0,0,61,accent,32);break}
 case "sign":
  box(0,0,0,.78,.6,9,night);box(0,0,9,.55,.49,78,blue);
  for(let i=0;i<3;i++)sign(i===1?"X":"86",0,0,27+i*22,i===1?ice:pink,20);
  break;
 case "shipBollard":
  box(0,0,0,.8,.44,5,metals);for(const x of [-.23,.23]){box(x,0,4,.21,.23,22,night);box(x,0,25,.32,.32,5,metals)}
  break;
 case "shipWinch":{
  box(0,0,0,.9,.82,8,night);
  for(const x of [-.34,.34])box(x,0,8,.18,.7,36,metals);
  box(0,0,15,.58,.52,23,wood);
  for(let x=-.22;x<=.25;x+=.09)rod("#e1b877",2,[x,-.27,33],[x,.27,33]);
  box(.36,.1,8,.21,.32,17,yellow);break;}
 case "shipCoil":
  for(let n=0;n<6;n++)oval(n%2?"#876b49":"#bd9b61",0,-3-n*.4,22-n*2.7,9-n*1.1);
  oval(ink,0,-4,6,2.4);rod("#e1c287",2,[.2,.12,2],[.44,.45,2]);break;
 case "shipHatch":{
  box(0,0,0,1.9,1.9,24,metals);
  box(0,0,23,1.71,1.71,6,blue);
  for(const x of [-.62,.62])for(const y of [-.62,.62])box(x,y,29,.16,.18,7,yellow);
  for(let z=-.6;z<=.6;z+=.2)rod("#527c88",1,[z,-.8,29],[z,.8,29]);break;}
 case "shipCrate":case "shipCargoStack":case "shipPallet":{
  const stacked=name==="shipCargoStack",pallet=name==="shipPallet",heights=stacked?[5,29]:[pallet?12:5];
  if(pallet){
    // A real slatted loading pallet, with a matching high-detail crate above.
    for(const x of [-.32,0,.32])box(x,0,0,.13,.86,6,["#907154","#674839","#49362e"]);
    for(const y of [-.32,-.16,0,.16,.32])box(0,y,6,.89,.135,6,wood);
  }else box(0,0,0,.9,.9,5,wood);
  const sx=turn<2?1:-1,sy=turn===0||turn===3?1:-1;
  for(const z of heights){
    const w=stacked&&z===29?.72:.80,d=w,h=22;
    const top=["#d9b17a","#99704c","#76503d"];
    box(0,0,z,w,d,h,top);
    // Planks and braces stay strictly on their own faces.
    for(const a of [-.24,0,.24]){
      line("#946a45",.65,pt(a,-d/2,z+h+.2),pt(a,d/2,z+h+.2));
      line("#c49b66",.7,pt(sx*(w/2+.002),a,z+2),pt(sx*(w/2+.002),a,z+h-2));
      line("#d09c64",.7,pt(a,sy*(d/2+.002),z+2),pt(a,sy*(d/2+.002),z+h-2));
    }
    for(const b of [z+2,z+h-2]){
      line("#e0bc88",1.1,pt(-w/2,sy*d/2,b),pt(w/2,sy*d/2,b));
      line("#b79469",1.1,pt(sx*w/2,-d/2,b),pt(sx*w/2,d/2,b));
    }
    line("#d2b081",1.4,pt(-w/2,sy*d/2,z+2),pt(w/2,sy*d/2,z+h-2));
    line("#c09e73",1.4,pt(sx*w/2,-d/2,z+2),pt(sx*w/2,d/2,z+h-2));
    const [a,b]=pt(0,sy*d/2,z+15);rect("#f3e5b7",a-3,b-2,6,3);
  }
  // Two straps follow the upper crate and its nearest vertical face, rather
  // than drawing diagonals through boxes or across neighboring stacks.
  if(stacked)for(const x of [-.23,.23]){
    line("#594530",2.3,pt(x,-.37,51),pt(x,.37,51));
    line("#e3ca8e",1.1,pt(x,-.37,51.3),pt(x,.37,51.3));
    line("#d7b986",1.2,pt(x,sy*.37,51),pt(x,sy*.41,4));
  }
  break;}
 case "shipConsole":case "shipHelm":{
  box(0,0,0,.80,.62,25,night);box(0,0,25,.89,.76,4,metals);
  box(0,-.20,29,.82,.29,13,night);
  for(const x of [-.24,.15]){
    box(x,-.20,41,.25,.24,1,blue);
    for(let j=0;j<3;j++)line("#a4f5d2",.6,pt(x-.09,-.28+j*.06,42),pt(x+.09,-.28+j*.06,42));
  }
  for(const x of [-.31,-.17,.23,.33])box(x,.15,29,.06,.06,2,x<0?yellow:blue);
  if(name==="shipHelm"){
    box(0,.27,29,.12,.12,9,metals);
    const [a,b]=pt(0,.26,39);oval("#101b2b",a,b,8,7);oval("#8bafaf",a,b,6.8,5.8);oval("#253947",a,b,4.7,3.8);
    line("#b6c8c0",1,[a-5,b],[a+5,b]);line("#b6c8c0",1,[a,b-5],[a,b+5]);
  }
  break;}
 case "shipChartDesk":{
  for(const x of [-.30,.30])for(const y of [-.27,.27])box(x,y,0,.08,.08,27,night);
  box(0,0,26,.88,.79,5,metals);box(-.08,0,31,.55,.49,.5,["#e2d7ac","#b6b18a","#819a90"]);
  for(let n=0;n<4;n++)line("#708a85",.55,pt(-.30,-.20+n*.12,32),pt(.14,.02+n*.06,32));
  box(.29,.12,31,.12,.10,5,blue);break;}
 case "shipRadio":{
  box(0,0,0,.74,.72,43,night);box(0,0,42,.80,.78,3,metals);
  const sx=turn<2?1:-1,sy=turn===0||turn===3?1:-1;
  for(const z of [12,25,36]){
    // Recessed radio drawers and indicator lights on the visible faces.
    line("#b3c5ca",1.3,pt(-.32,sy*.363,z),pt(.32,sy*.363,z));
    line("#6d8491",1.3,pt(sx*.373,-.30,z),pt(sx*.373,.30,z));
    const [a,b]=pt(.12,sy*.367,z+4);rect("#70dcad",a-2,b-1,4,2);
  }
  rod(gold,1,[.25,0,45],[.25,0,62]);break;}
 case "shipLifeboat":{
  // Enclosed rescue capsule, lengthwise along the hull, with davit frame.
  const old=turn;turn=(turn+1)%4;
  for(const x of [-.66,.66]){box(x,0,0,.13,.8,14,metals);rod(steel,3,[x,-.38,0],[x,-.38,69]);rod(steel,3,[x,-.38,69],[x,.25,69])}
  const p=[[-1,-.28],[-.64,-.42],[.64,-.42],[1,-.20],[1,.20],[.64,.42],[-.64,.42],[-1,.28]];
  const base=p.map(([x,y])=>pt(x,y,19)),roof=p.map(([x,y])=>pt(x,y,51));
  for(let i=0;i<p.length;i++){const j=(i+1)%p.length;if(base[i][0]>base[j][0])poly("#a34d30",[base[i],base[j],roof[j],roof[i]],ink)}
  poly("#ffb05b",roof,ink);box(0,0,48,1.05,.48,13,yellow);
  for(const x of [-.30,.30])box(x,0,60,.26,.27,2,blue);
  for(const x of [-.66,.66])rod("#e3e1cf",1,[x,.25,69],[x,.25,47]);turn=old;break;}
 case "shipMast":
  box(0,0,0,.82,.82,10,night);box(0,0,8,.15,.15,113,metals);
  for(const x of [-.45,.45])rod(steel,2,[0,0,23],[x,0,7]);
  box(0,0,111,.5,.5,10,night);rod(light,3,[-.8,0,124],[.8,0,124]);
  box(-.6,0,125,.53,.18,9,metals);box(.6,0,125,.53,.18,9,metals);
  rod(gold,2,[0,0,128],[0,0,152]);oval("#f15c4c",...pt(0,0,152),3,3);break;
 case "pallet":
  for(let i=0;i<3;i++)box(0,0,i*5,.89,.85,4,wood)
  stack(0,0,15,.74,.72);break;
 case "column":case "locker":
  box(0,0,0,.85,.85,10,yellow);box(0,0,9,.7,.7,name==="column"?104:59,metals)
  for(let z of [12,22,32])box(0,0,z,.77,.77,5,yellow)
  if(name==="column"){box(0,0,106,.86,.86,9,night);box(0,0,115,.8,.8,4,[ice,ice,ice])}
  else sign("HV",0,0,45,gold,15);break;
 case "belt":
  for(let x of [-1.17,0,1.17])box(x,0,0,.11,.64,24,metals)
  box(0,0,18,2.96,.79,9,night)
  for(let i=-7;i<=7;i++)rod(light,2,[i*.19,-.32,27],[i*.19,.32,27])
  for(let y of [-.4,.4])rod(gold,2,[-1.49,y,27],[1.49,y,27])
  stack(-.81,0,28,.38,.45);break;
 case "rackBayMiddle":case "rackBayEnd":{
  const middle=name==="rackBayMiddle";
  // A full shelf bay at its own grid-cell anchor. The continuous shelves join
  // at the uprights, and the empty top middle compartment keeps the old detail.
  for(const z of [2,35,68]){
   box(0,0,z,1.0,.84,6,yellow);
   if(z!==68||!middle)stack(0,0,z+7,.84,.70);
  }
  // Draw only the front posts over the boxes; far posts are behind the cargo.
  for(const x of [-.46,.46])for(const y of [-.40,.40]){
   const [px,py]=pt(x,y);
   if(py< -2)continue;
   box(x,y,0,.065,.075,96,metals);
   for(const z of [7,40,73])box(x,y,z,.095,.095,6,red);
  }
  if(middle)sign("A 04",0,0,73,gold,23);
  break;}
 case "rack":case "shelf":{
  let old=turn;if(name==="shelf")turn=(turn+1)%4
  for(let z of [2,35,68]){
   box(0,0,z,2.96,.84,6,yellow)
   for(let x of [-1,0,1])if(z!=68||x!==0)stack(x,0,z+7,.84,.7)
  }
  for(let x of [-1.45,-.5,.5,1.45])for(let y of [-.4,.4]){
   let p=pt(x,y);if(p[1]<-6)continue;
   box(x,y,0,.075,.075,96,metals);
   for(let z of [7,40,73])box(x,y,z,.095,.095,6,red)
  }
  sign("A 04",0,0,73,gold,23);turn=old;break}
 case "fork":
  box(-.26,0,8,1.25,.83,26,yellow);box(-.6,0,34,.48,.8,10,red);
  for(let x of [-.65,.19])for(let y of [-.36,.36]){
   rod(steel,2,[x,y,27],[x,y,62]);
   let [a,b]=pt(x,y,9);if(b>-10){oval(ink,a,b,7,7);oval(steel,a,b,4,4);oval(dark,a,b,2,2)}
  }
  box(-.2,0,60,1.04,.92,6,yellow);
  for(let y of [-.29,.29]){rod(steel,3,[.45,y,0],[.45,y,68]);rod(light,2,[.45,y,4],[1,y,4])}break;
 case "bandstand":
  box(0,0,0,2.97,1.97,54,wood)
  for(let z of [3,14,25,36,47])box(0,0,z,3,2,3,night)
  box(0,0,50,3,2,4,wood);
  for(let i=-7;i<=7;i++)line("#815246",1,pt(i*.19,-1,55),pt(i*.19,1,55))
  break; // Actual ladders and rails are drawn by the terrain pass.
 }
}
const colors={shipDeck:"#4b6469",shipLane:"#637474",pave:"#646475",grass:"#275954",path:"#9c8262",rubber:"#b45652",concrete:"#374658",lane:"#4c5860",sidewalk:"#3a475e",club:"#294361",violet:"#573269",cafe:"#885052",garage:"#3f5060"};
function tile(name,i){
 let green=name==="grass",road=name==="lane",floor=["club","cafe","garage","violet"].includes(name);
 const diamond=[[0,-12],[28,0],[0,12],[-28,0]];
 poly(colors[name],diamond,green?"#24544b":"#162338");
 c.save();c.clip()
 if(floor)rect(i%2?"#000d2550":"#ffd58516",-28,-12,56,24);
 if(green)rect(["#0c3b4e23","#1b605334","#3a873b31","#11374b36"][i],-28,-12,56,24)
 for(let j=0;j<(green?160:100);j++){
  let x=random()*56-28,y=random()*24-12;
  rect(random()<.5?"#05173138":"#d4e5e428",x,y,1+Math.floor(random()*3),1);
  if(green&&j%9===0){rect("#78a85d",x,y,1,2);rect("#407956",x+1,y+1,1,1)}
 }
 if(green&&i===1)for(let j=0;j<7;j++)rect(j%2?gold:"#ffb5a3",random()*16-8,random()*8-4,2,1);
 if(road){for(let z of [-1,1])line("#ffbd4b",1,[-12,z*5],[0,z*10]);rect("#e8bf79",0,-1,4,2)}
 if(name==="rubber")oval("#ffbc605c",0,0,10,4);
 if(!green)line("#c2d6d735",1,[-25,0],[0,-11]);
 c.restore()
}
const frames={};
for(const name of [...Object.keys(colors),"tree","shrub","lamp","slidePlatform","slideChute","swing","bench","wc","fountain","kiosk","neon","sign","pallet","rack","shelf","rackBayMiddle","rackBayEnd","belt","column","locker","fork","bandstand","shipBollard","shipWinch","shipCoil","shipHatch","shipCrate","shipCargoStack","shipPallet","shipConsole","shipHelm","shipChartDesk","shipRadio","shipLifeboat","shipMast","wall"]){
 frames[name]=[];
 for(turn=0;turn<4;turn++){
  seed=name.length*4951+68+(colors[name]?turn:0);
  detail=name.startsWith("ship")?3:1;
  const a=createCanvas(224*detail,192*detail);c=a.getContext("2d");c.scale(detail,detail);c.translate(112,126);
  if(colors[name])tile(name,turn);
  else {if(name!=="wall")oval("#020a1f7c",0,1,20,8);prop(name)}
  frames[name].push(a)
 }
}
return frames;
}
