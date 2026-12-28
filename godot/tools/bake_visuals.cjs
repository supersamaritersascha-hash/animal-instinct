/*
 * Reproducible visual bridge: execute the browser game's own Canvas render
 * functions in an offscreen canvas. Godot consumes the resulting transparent
 * sprite sheets and scenery atlases, never the JS runtime or combat state.
 * Requires Node + @napi-rs/canvas (npm install --no-save @napi-rs/canvas).
 * Run from anywhere: node godot/tools/bake_visuals.cjs
 */
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {createCanvas, Image, loadImage, GlobalFonts} = require("@napi-rs/canvas");
const root = path.resolve(__dirname,"../..");
const out = path.join(root,"godot/assets/visual");
const temp = path.join(root,"godot/build/visual_raw");
fs.mkdirSync(out,{recursive:true});
fs.mkdirSync(temp,{recursive:true});
const read = p => fs.readFileSync(path.join(root,p),"utf8");
GlobalFonts.registerFromPath(path.join(root,"assets/fonts/BarlowCondensed_700Bold.ttf"),"hud");
GlobalFonts.registerFromPath(path.join(root,"assets/fonts/BarlowCondensed_700Bold_Italic.ttf"),"slash");
const nodeCanvas = (w,h) => createCanvas(w,h);
const target = createCanvas(320,300);
const document = { getElementById: () => target, createElement: () => createCanvas(1,1) };
const pier = JSON.parse(read("maps/terminal.json"));
const parts = [
  "state","movement","combat/equipment","combat/rules","render/draw",
  "render/equipment","render/pier","render/architecture","render/pose",
  "render/beetles","render/actors","render/tactics"
];
// No boot(), game event handlers, audio, or browser game loop are invoked.
const source = parts.map(p=>read("src/"+p+".js")).join("\n;\n")
 .replace("const rear = angle < -0.18 && lift > 0.25;",
          "const rear = !!u.renderRear || (angle < -0.18 && lift > 0.25);");
const atlasSource = read("src/main.js").split("async function boot()")[0];
const code = source+"\n"+atlasSource+"\n"+`
let run = null;
const extras=[];
const enemyArms=[3,1,2,3,6,3,2];
let sightProps=null;
async function loadSourceArt(){
  const local = p => loadImage(nodePath.join(root,p));
  const images=await Promise.all([
    local("assets/characters/torso.png"),local("assets/characters/rear.png"),
    local("assets/characters/insect.png"),local("assets/characters/mantis.png")
  ]);
  // Slicing goes through the original exact 0.8.1 alpha-key / atlas functions.
  sliceAtlas(images[0],faces);sliceAtlas(images[1],backs);
  for(let i=0;i<4;i++)for(let row=0;row<2;row++){
    const f=canvas(180,180);
    f.getContext("2d").drawImage(images[2],i*240,row*240,240,240,0,0,180,180);
    (row?insectBacks:insectFaces).push(f);
  }
  for(let i=0;i<3;i++)for(let row=0;row<2;row++){
    const f=canvas(180,180);f.getContext("2d").drawImage(images[3],i*240,row*240,240,240,0,0,180,180);
    (row?insectBacks:insectFaces).push(f);
  }
}
function bakeGround(turnIndex){
 viewTurn=turnIndex; seed=59;groundView=false;people=[];
 props=pier.cargo.map(([x,y,t,w=1,d=1])=>({x,y,t,w,d}));
 props.push(...pier.lights.map(([x,y])=>({x,y,t:5,w:1,d:1})));
 floor(true);
 c=ground.getContext("2d");c.save();c.setTransform(1,0,0,1,0,0);c.translate(ground.width/2,ground.height/2-10);
 for(const o of props)if((o.t===3||o.t===4)&&onDisplay(o))oval("#060e2088",o.a,o.b+4,o.t===3?32:21,o.t===3?13:10);
 c.restore();c=ctx;
 return ground;
}
function roofDecorFor(o){
 const own=(x,y)=>x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.d;
 for(const f of roofs.values()){
   if(!own(f.x,f.y)||!onDisplay(f))continue;
   const [x,y]=pos(f);
   line("#fff1ac7a",1.5,x-51,y,x,y-21,x+51,y,x,y+21,x-51,y);
 }
 for(const [x,y,dx,dy] of pier.rails||[]){
   if(!own(x,y)||!roofs.has(x*size+y)||!onDisplay(roofs.get(x*size+y)))continue;
   const [a,b]=pos(roofs.get(x*size+y)),[u,v]=viewDelta(dx,dy),h=u-v,k=u+v;
   c.save();c.translate(a+h*27,b+k*12);c.transform(h,(-k*3)/7,0,1,0,0);
   rect(ink,-24,-21,48,22);rect("#45617a",-22,-19,44,17);
   rect("#182e45",-19,-15,38,10);
   for(let i=-16;i<=16;i+=8)rect("#364d63",i,-14,3,8);
   rect("#91acba",-23,-20,46,3);
   for(let i=-20;i<=20;i+=12)rect(yellow,i,-20,6,3);
   c.restore();
 }
}
function bakeProp(index,turnIndex,interior=false){
 viewTurn=turnIndex;groundView=interior;people=[];
 const all=props.concat(pier.buildings||[]);
 const o=all[index];
 if(interior&&!o.kind&&o.t!==11)return null;
 if(!o.kind&&!onDisplay(o))return null;
 const [a,b]=groundPos({x:o.x+(o.w-1)/2,y:o.y+(o.d-1)/2});
 if(!o.kind)projectProp(o);
 const padX=Math.ceil((o.w+o.d)*32+180),padY=Math.ceil((o.w+o.d)*18+250);
 const width=padX*2,height=padY*2;
 const layer=canvas(width,height);
 c=layer.getContext("2d");c.translate(padX-a,padY-b);
 if(o.kind)drawBuilding(o);else prop(o);
 if(o.kind||o.t<=2){drawLadders(o);roofDecorFor(o);}
 c=ctx;
 return {layer,anchorX:padX,anchorY:padY};
}
function bakeActor(kind,back,isWalk,frame,action=""){
 c=ctx;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,target.width,target.height);
 // Render at 2x, using exactly the original composed hands, legs, armour and weapon.
 ctx.setTransform(2,0,0,2,160,230);
 const weapon=[0,1,2,3,3,1,2,3][kind];
 const u={x:0,y:0,i:kind,kind,w:weapon,kit:0,dir:1,hp:10,duck:0,lean:0,raise:0,hurt:0,down:0,renderRear:back};
 people=[u];selected=0;marked=null;mode=null;aimTile=null;time=frame/4*Math.PI;
 // Override only the position and altitude, not the pose/rig.
 // World cell (9.5,9.5) projects to zero, and non-integer cells are at floor height.
 u.x=9.5;u.y=9.5;
 viewTurn=0;
 motion=isWalk?{u,p:[{x:10,y:10}],walk:frame/12*2*Math.PI,t:0}:null;
 if(action==="climb")motion={u,p:[{x:10,y:10}],walk:frame/12*2*Math.PI,t:0,climb:true};
 if(action==="attack"||action==="aim")motion={u,p:[],target:{x:10,y:10},t:action==="aim"?.20:frame/12*.80,angle:back?-.52:.16,primed:action==="aim"};
 if(action==="reload")motion={u,p:[],t:frame/10*.85,reload:true};

 sprite(u);
 motion=null;people=[];
 return target;
}
return {loadSourceArt,bakeGround,bakeProp,bakeActor};
`;
const api=new Function("document","Image","pier","loadImage","nodePath","root","target",code)(document,Image,pier,loadImage,path,root,target);
function crop(canvas,ax,ay){
 const {width:w,height:h}=canvas;
 const rgba=canvas.getContext("2d").getImageData(0,0,w,h).data;
 let l=w,r=-1,t=h,b=-1;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(rgba[(y*w+x)*4+3]>1){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}
 }
 if(r<l)return null;
 l=Math.max(0,l-2);t=Math.max(0,t-2);r=Math.min(w-1,r+2);b=Math.min(h-1,b+2);
 const small=createCanvas(r-l+1,b-t+1);
 small.getContext("2d").drawImage(canvas,l,t,small.width,small.height,0,0,small.width,small.height);
 return {canvas:small,dx:l-ax,dy:t-ay};
}
function pack(entries, prefix, maxWidth=1536,maxHeight=1536){
 // Pack all unique transparencies. Identical crates/barrels/lamps share a region.
 const unique=new Map();
 for(const e of entries){
  if(!e)continue;
  const png=e.canvas.toBuffer("image/png");
  const key=crypto.createHash("sha256").update(png).digest("hex");
  let dup=unique.get(key);
  if(!dup){dup={canvas:e.canvas,refs:[]};unique.set(key,dup);}
  dup.refs.push(e);
 }
 const sorted=[...unique.values()].sort((a,b)=>b.canvas.height-a.canvas.height);
 let sheet=createCanvas(maxWidth,maxHeight),page=0,x=2,y=2,row=0,usedX=0,usedY=0;
 function flush(){
  if(usedX===0)return;
  const trimmed=createCanvas(usedX+2,usedY+2);
  trimmed.getContext("2d").drawImage(sheet,0,0);
  fs.writeFileSync(path.join(temp,prefix+"_"+page+".png"),trimmed.toBuffer("image/png"));
  page++;sheet=createCanvas(maxWidth,maxHeight);x=2;y=2;row=0;usedX=0;usedY=0;
 }
 for(const item of sorted){
  const w=item.canvas.width,h=item.canvas.height;
  if(w+4>maxWidth||h+4>maxHeight)throw Error("atlas entry exceeds size");
  if(x+w+2>maxWidth){x=2;y+=row+4;row=0;}
  if(y+h+2>maxHeight)flush();
  sheet.getContext("2d").drawImage(item.canvas,x,y);
  for(const e of item.refs){e.page=prefix+"_"+page+".webp";e.rect=[x,y,w,h];delete e.canvas;}
  row=Math.max(row,h);usedX=Math.max(usedX,x+w);usedY=Math.max(usedY,y+h);
  x+=w+4;
 }
 flush();
 return page;
}
(async()=>{
 await api.loadSourceArt();
 const extraOnly=process.argv.includes("--gameplay-only");
 let manifest=extraOnly?JSON.parse(fs.readFileSync(path.join(out,"manifest.json"),"utf8")):{source:"HTML 0.8.1",ground:[],props:[],actors:[],actorScale:2};
 const allProps=[],inside=[];
 const n=pier.cargo.length+pier.lights.length+pier.buildings.length;
 manifest.interiors=[];
 for(let dir=0;dir<4;dir++){
  const g=api.bakeGround(dir);
  if(!extraOnly){
   const name="ground_"+dir;
   fs.writeFileSync(path.join(temp,name+".png"),g.toBuffer("image/png"));
   manifest.ground.push({file:name+".webp",dx:-g.width/2,dy:10-g.height/2,w:g.width,h:g.height});
   const defs=[];
   for(let i=0;i<n;i++){const p=api.bakeProp(i,dir);const asset=p?crop(p.layer,p.anchorX,p.anchorY):null;defs.push(asset);allProps.push(asset);}
   manifest.props.push(defs);
  }
  const cuts=[];
  for(let i=0;i<n;i++){const p=api.bakeProp(i,dir,true);const asset=p?crop(p.layer,p.anchorX,p.anchorY):null;cuts.push(asset);inside.push(asset);}
  manifest.interiors.push(cuts);
 }
 if(!extraOnly)console.log("Prop pages:",pack(allProps,"props"));
 console.log("Cutaway pages:",pack(inside,"inside"));
 manifest.actions=[];
 for(let kind=0;kind<8;kind++){
  const frames=[],byDir=[];
  if(!extraOnly){
   for(let back=0;back<2;back++){
    const idle=[],walk=[];
    for(let j=0;j<4;j++){const f=crop(api.bakeActor(kind,!!back,false,j),160,230);idle.push(f);frames.push(f);}
    for(let j=0;j<12;j++){const f=crop(api.bakeActor(kind,!!back,true,j),160,230);walk.push(f);frames.push(f);}
    byDir.push({idle,walk});
   }
   pack(frames,"actor_"+kind);manifest.actors.push(byDir);
  }
  const actions=[],actionFrames=[];
  for(let back=0;back<2;back++){
   const row={};
   for(const [action,n] of [["aim",1],["attack",12],["reload",10],["climb",12]]){
    // Reload is only meaningful for firearm species, and climbing always shows original back art.
    if(action==="reload"&&[0,1,5].includes(kind))continue;
    if(action==="climb"&&back===0)continue;
    const frames=[];
    for(let j=0;j<n;j++){const f=crop(api.bakeActor(kind,!!back,false,j,action),160,230);frames.push(f);actionFrames.push(f);}
    row[action]=frames;
   }
   actions.push(row);
  }
  pack(actionFrames,"action_"+kind,1536,1536);manifest.actions.push(actions);
  console.log("Actor action frames",kind,actionFrames.length);
 }
 fs.writeFileSync(path.join(out,"manifest.json"),JSON.stringify(manifest));
 // Compact the atlas with WebP, retaining alpha and exact asset geometry.
 const {execFileSync}=require("node:child_process");
 execFileSync("python",["-c",`from PIL import Image
from pathlib import Path
src=Path(${JSON.stringify(temp)})
out=Path(${JSON.stringify(out)})
for p in src.glob("*.png"):
 im=Image.open(p).convert("RGBA")
 im.save(out/(p.stem+".webp"),"WEBP",lossless=True,method=6)
`],{stdio:"inherit"});
 console.log("Finished",n,"original props per angle, 256 actor frames.");
})().catch(err=>{console.error(err);process.exit(1)});
