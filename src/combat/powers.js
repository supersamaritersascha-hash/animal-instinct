const powers=[
	["Beben","Springe 3 Felder. Nachbarn erleiden 3 Schaden und Rückstoß."],
	["Blutsprung","Springe zu einem Feind in 4 Feldern. 4 Schaden und Blutung."],
	["Bollwerk","Eigenes Feld · Team im Umkreis 3 erhält 4 Schild bis zum Zugbeginn."],
	["Kiefergriff","Feind in 2 Feldern · 4 Schaden und Betäubung."],
	["Nebelsatz","Springe bis zu 4 Felder. Am Absprungort entsteht Rauch."],
	["Blitzkapsel","Ziel in 5 Feldern · Feinde im Bereich verlieren 1 AP und Präzision."],
	["Keilerstoß","Springe 4 Felder. 3 Schaden im Umkreis 1 und zerstöre Kisten."],
	["Rudelruf","Eigenes Feld · Feinde im Radius 6 bis Zugende aufdecken und markieren."],
 ["Zielanalyse","Feind bis 7 Felder · markiert und verliert für diesen Spielerzug Rüstung und Chitinschutz."],
 ["Rauchpause","Eigenes Feld · bis 4 Felder Blendung und Markierung entfernen, 3 LP heilen."]
];
const powerPaths=[
 "M3 19L8 13L12 17L17 10L21 18M12 2V11M8 7L12 11L16 7",
 "M3 18Q4 6 16 5L12 10Q18 11 21 18ZM9 19L11 16L13 19",
 "M12 2L21 6V12Q20 18 12 22Q4 18 3 12V6ZM12 6V17M7 11H17",
 "M2 5L8 8L10 5L13 9L17 6L22 11M2 19L8 16L10 19L13 15L17 18L22 13",
 "M3 14Q0 8 7 9Q11 0 16 9Q24 8 21 15H9M3 18H16M5 21H11",
 "M14 2L4 14H11L9 22L20 9H13ZM4 5L6 7M18 17L21 20",
 "M2 5L9 12L2 19M10 5L17 12L10 19M20 5V19",
 "M4 13L9 10L10 5L15 10L13 16L7 19ZM16 5Q22 10 16 16M19 2Q27 10 19 19",
 "M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M6 12H18M12 6V18",
 "M3 9H9V3H15V9H21V15H15V21H9V15H3Z"
];
function refreshPower(u){
  const b=$("power");
  b.hidden=!perk(u,"active");
  if(b.hidden)return;
  const [name,desc]=powers[u.kind];
  b.title=name+" (T) · "+desc;
  b.disabled=busy()||!u.ap||u.spent===true;
  b.classList.toggle("on",mode==="power");
  b.innerHTML=skillLabel(powerPaths[u.kind],name,"T",u.spent?"Verbraucht":"1 AP · 1×");
}
function togglePower(){
  const u=people[selected];
  if(busy()||!perk(u,"active")||!u.ap||u.spent)return;
  const off=mode==="power";
  cancelAim();until=0;
  if(!off){
    mode="power";
    if([2,7,9].includes(u.kind))aimTile=u;
  }
  refreshActions();
}
function powerPlan(u,f){
  const k=u.kind,range=[3,4,0,2,4,5,4,0,7,0][k];
  if(!u.ap||!u.hp||u.spent||!perk(u,"active"))return {error:"Fähigkeit nicht bereit"};
  if(!f||destructible(f)||f.car||f.x<0||f.x>=size||f.y<0||f.y>=size)return {error:"Gültiges Ziel wählen"};
  if(!range&&f!==u)return {error:"Eigenen Agenten wählen"};
  if(dist(u,f)>range)return {error:"Außer Reichweite · "+range+" Felder"};
  if([1,3,8].includes(k)&&!(f.i>=4&&f.hp&&exposed(f)))return {error:"Sichtbaren Feind wählen"};
  const clear=p=>high(p)===high(u)&&!wallTrace(u,p,true)&&!obstruction(u,p,true);
  if(!sameTile(u,f)&&!clear(f))return {error:"Freie Sicht auf gleicher Ebene nötig"};
  const free=p=>!blocked(p.x,p.y,p.deck)&&!burning(p)&&(!p.deck||high(p));
  let landing=null;
  if([0,4,6].includes(k)){
    if(!free(f))return {error:"Freies Landefeld wählen"};
    landing=cellOf(f);
  }else if(k===1){
    landing=cardinal.map(([dx,dy])=>layerCell(f.x+dx,f.y+dy,f))
      .filter(p=>(sameTile(p,u)||free(p))&&dist(p,u)<=4&&passage(p,f)&&clear(p)&&!wallTrace(p,f,true))
      .sort((a,b)=>dist(a,u)-dist(b,u))[0];
    if(!landing)return {error:"Kein freier Platz am Gegner"};
  }
  let tiles=[cellOf(f)];
  if([0,4,5,6].includes(k))tiles=blast(k===4?u:f,"smoke").tiles;
  if(!range)tiles=living(k===2).filter(v=>dist(v,u)<=(k===2?3:6)&&exposed(v)).map(cellOf);
  if(k===9)tiles=living(true).filter(v=>dist(v,u)<=4).map(cellOf);
  return {landing,origin:cellOf(u),center:cellOf(f),tiles};
}
function usePower(f){
  const u=people[selected],q=powerPlan(u,f);
  if(q.error){aimTile=null;refreshActions();return tip(q.error)}
  if(!sameTile(aimTile,f)){aimTile=f;until=0;refreshActions();return}
  cancelAim();
  u.ap--;u.spent=true;
  faceToward(u,f);
  motion={power:true,u,p:[],t:0,...q};
  if(q.landing)playSample(5,1.4,.85);
  cards();
}
function powerPreview(u,f){
  const [title,desc]=powers[u.kind],q=f&&powerPlan(u,f);
  if(q&&!q.error){
    for(const p of q.tiles)tile("#70fff55c",...pos(p),.93);
    if(q.landing)for(let i=1;i<=16;i++)oval(yellow,...arcPoint(u,q.landing,i/16),2,2);
  }
  return title+" · "+(q?.error||desc)+(aimTile?" · Bestätigen":"");
}
function updatePower(m,dt){
  const {u,origin,landing,tiles}=m,k=u.kind;
  m.t+=dt;
  const s=clamp((m.t-.09)/.47,0,1);
  if(landing&&!m.fired){
    u.x=origin.x+(landing.x-origin.x)*s;
    u.y=origin.y+(landing.y-origin.y)*s;
    u.lift=heightAt(origin)+sin(PI*s)*83;
  }
  if(!m.fired&&m.t>=.56){
    m.fired=true;
    if(landing){Object.assign(u,landing,{deck:!!landing.deck});delete u.lift;forceRoof=false}
    m.report=powers[k][0];
    if(k===4)clouds.push(...tiles.filter(f=>!clouds.some(p=>sameTile(p,f))));
    if(k===6)props=props.filter(o=>{
      if(o.t!==3||!tiles.some(p=>sameTile(o,p)))return true;
      o.hp=0;return false
    });
    if(k===9)for(const v of living(true))if(dist(v,u)<=4){
      const amount=min(3,v.maxHp-v.hp);
      v.blind=false;v.designated=false;v.locked=false;v.hp+=amount;
      if(amount){
        const [x,y]=pos(v);
        fx.push({type:4,x:x+41,y:y-42,t:0,life:1.15,text:"+"+amount+" LP",col:"#7effa0"});
      }
    }
    if(k===2)for(const v of living(true))if(dist(v,u)<=3)v.barrier=(v.barrier||0)+4;
    for(const v of living(false)){
      if(k===7&&dist(v,u)<=6)v.tagged=true;
      if(!tiles.some(p=>sameTile(p,v)))continue;
      if([0,1,3,6].includes(k)){
        wound(v,k===1||k===3?4:3);
        if(!v.hp){rewardKill(u);continue}
        if(k===1||k===3)inflict(v,k===1?"bleed":"stun");
        if(k===0){
          const p=layerCell(2*v.x-u.x,2*v.y-u.y,v);
          if(!blocked(p.x,p.y,p.deck)&&high(p)===high(v)&&!wallTrace(v,p,true)&&!obstruction(v,p)){
            Object.assign(v,p);ignite(v);
          }
        }
      }
      if(k===8){v.tagged=true;v.breached=true}
      if(k===5)v.pinned=max(1,v.pinned||0);
    }
    if(k===0||k===6){shake=7;playSample(9,1.9,.85)}
    else if(k===1||k===3){shake=4;playSample(k===1?1:0)}
    else sfx([0,0,370,0,90,1200,0,580,930,320][k],.38,.14,k===4?1:.32);
    refreshRecon();
  }
  if(m.t>1.07)resolve();
}
function powerEffects(){
  const m=motion;
  if(!m?.power)return;
  const k=m.u.kind,[x,y]=pos(k===4?m.origin:m.center);
  if(!m.fired){
    if(k===5)oval("#e6feff",...arcPoint(m.origin,m.center,m.t/.56),6,5);
    if(m.landing)oval("#0915247a",...groundPos(m.u),23,9);
    return;
  }
  const r=clamp((m.t-.56)*2,0,1),col=[yellow,red,cyan,"#b6ff78",cyan,"#effaff",yellow,cyan,"#ffbf57","#7effa0"][k];
  c.save();
  c.globalAlpha=1-r;
  const radius=(k===7?410:k===2?226:115)*Math.sqrt(r);
  glow(col+"99",x,y-28,76);
  if(k===8){
    const d=23+20*(1-r);
    for(const sx of [-1,1])for(const sy of [-1,1])
      line(col,3,x+sx*(d-11),y-37+sy*d,x+sx*d,y-37+sy*d,x+sx*d,y-37+sy*(d-11));
    line(cyan,2,x-25,y-65+54*r,x+25,y-65+54*r);
  }
  if(k===9)for(const f of m.tiles){
    const [a,b]=pos(f);
    for(let i=0;i<6;i++)oval("#96b5bc50",a+sin(i*4+r)*23,b-12-r*42-i*3,11+6*r,8+5*r);
    const h=b-79-r*19;
    rect(col,a-3,h-10,6,20);rect(col,a-10,h-3,20,6);
  }
  if(k===2)for(const f of m.tiles){
    const [a,b]=pos(f);oval("#47efff39",a,b-42,44,55);
    line(cyan,3,a-30,b-74,a,b-86,a+30,b-74,a+24,b-38,a,b-20,a-24,b-38,a-30,b-74)
  }
  if(k===1||k===3){
    for(let i=-1;i<=1;i++)line(col,5,x-30+i*12,y-8-40*r,x+12+i*12,y-59-40*r)
  }else{
    c.strokeStyle=col;c.lineWidth=4;
    c.beginPath();c.ellipse(x,y,radius,radius*.43,0,0,2*PI);c.stroke();
    for(let i=0;i<24;i++){
      const a=i*PI/12,l=radius*(.75+.23*cos(i*13));
      rect(col,x+cos(a)*l,y+sin(a)*l*.43-(i%6)*12*sin(r*PI),5,7)
    }
  }
  c.restore()
}
