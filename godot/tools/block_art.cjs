// Orthographic pixel props. One world unit is a 112 x 48 diamond.
// Draw at half resolution, then enlarge by nearest neighbour for the game's atlas.
module.exports=function({createCanvas,crop,pack,write}){
const ink="#091527", dark="#1b2e45", steel="#55738a", light="#a6c4ca", gold="#ffbc43", ice="#61fff1", pink="#ff5998";
const metals=[light,steel,dark],night=["#425776","#20324e","#122036"],wood=["#ffcb78","#b66b3b","#774339"],red=["#ff9474","#d64748","#852e45"],yellow=["#ffe38b","#eb9129","#a0562b"],blue=["#75dfdf","#218598","#155268"];
let c,turn,seed=1;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function pt(x,y,z=0){
 for(let i=0;i<turn;i++)[x,y]=[-y,x];
 return [Math.round(28*(x-y)),Math.round(12*(x+y)-z*.5)];
}
function poly(color,points,stroke){
 c.beginPath();for(const v of points)c.lineTo(...v);c.closePath();c.fillStyle=color;c.fill();
 if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke()}
}
function rect(col,x,y,w,h){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
function line(col,w,a,b){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineWidth=w;c.strokeStyle=col;c.stroke()}
function oval(col,x,y,w,h){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=col;c.fill()}
function box(x,y,z,w,d,h,p,edge=ink){
 let X=w/2,Y=d/2;
 let v=[[-X,-Y],[X,-Y],[X,Y],[-X,Y]].map(([u,v])=>pt(x+u,y+v,z));
 let roof=v.map(([a,b])=>[a,b-Math.round(h/2)]);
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
 const factory=name==="wall",w=1;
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
 case "slide":
  for(let x of [-1.18,-.56])for(let y of [-.3,.3])rod(ice,2,[x,y,0],[x,y,68])
  box(-.88,0,44,.78,.78,6,yellow);box(-.88,0,67,.86,.86,6,red)
  for(let z=6;z<46;z+=8)rod(gold,2,[-1.18,-.32,z],[-1.18,.32,z]);
  poly("#ffcc48",[pt(-.56,-.27,49),pt(1.05,-.27,5),pt(1.05,.27,5),pt(-.56,.27,49)],ink);
  for(let y of [-.29,.29]){rod("#ff5f3c",3,[-.6,y,54],[1.04,y,8]);rod("#ff5f3c",3,[1.04,y,8],[1.4,y,8])}
  break;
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
  for(let i=0;i<3;i++)sign(i===1?"★":"86",0,0,27+i*22,i===1?ice:pink,20);
  break;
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
  if([0,3].includes(turn)){
   for(let x of [-1.22,-.78])rod(gold,2,[x,1.02,0],[x,1.02,58])
   for(let z=7;z<54;z+=9)rod(gold,2,[-1.22,1.02,z],[-.78,1.02,z])
  }
  for(let y of [-.98,.98]){
   let x1=pt(-.45,y,54),x2=pt(.45,y,54);
   poly(dark,[x1,x2,pt(.45,y,74),pt(-.45,y,74)],ink);
   for(let x=-.4;x<=.41;x+=.2)line(steel,1,pt(x,y,55),pt(x,y,73))
   line("#ffe58b",2,pt(-.45,y,74),pt(.45,y,74))
  }break;
 }
}
const colors={pave:"#646475",grass:"#275954",path:"#9c8262",rubber:"#b45652",concrete:"#374658",lane:"#4c5860",sidewalk:"#3a475e",club:"#294361",violet:"#573269",cafe:"#885052",garage:"#3f5060"};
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
for(const name of [...Object.keys(colors),"tree","shrub","lamp","slide","swing","bench","wc","fountain","kiosk","neon","sign","pallet","rack","shelf","belt","column","locker","fork","bandstand","wall"]){
 frames[name]=[];
 for(turn=0;turn<4;turn++){
  seed=name.length*4951+68+(colors[name]?turn:0);
  const a=createCanvas(224,192);c=a.getContext("2d");c.translate(112,126);
  if(colors[name])tile(name,turn);
  else {if(name!=="wall")oval("#020a1f7c",0,1,20,8);prop(name)}
  const b=createCanvas(448,384),ctx=b.getContext("2d");ctx.imageSmoothingEnabled=false;ctx.drawImage(a,0,0,448,384);
  frames[name].push(crop(b,224,252))
 }
}
pack(Object.values(frames).flat(),"blocks",2048,2048);
write("blocks",frames)
}
