// The callsign is the agent's permanent ID, independent of species and combat slot.
const callsigns = [
  "Razor","Knox","Havoc","Reaper","Fang","Jett","Grimm","Viper","Diesel","Tank",
  "Slade","Wraith","Rook","Ash","Vex","Rage","Cobra","Grit","Pike","Hawk",
  "Brass","Spike","Raven","Blitz","Scar","Onyx","Ghost","Cross","Hex","Bronx",
  "Steel","Bane","Doom","Frost","Jax","Kane","Vandal","Rex","Crash","Gunner",
  "Wrecker","Cinder","Crow","Flint","Trigger","Graves","Krait","Riot","Buck","Bolt",
  "Ripper","Fury","Mace","Locke","Haze","Rogue","Brick","Torque","Rift","Striker",
  "Slash","Lynx","Colt","Hound","Shiv","Dagger","Claw","Sledge","Lash","Rubble",
  "Ace","Vulcan","Smoke","Gore","Storm","Breaker","Drake","Knuckle","Saber","Jaws",
  "Jackal","Bishop","Talon","Crusher","Krieg","Raze","Tusk","Cipher","Voss","Rust",
  "Magnum","Howl","Axel","Anvil","Hammer","Breach","Raptor","Shard","Mortar","Zero"
];
function rollName(taken){
  const pool=callsigns.filter(n=>!taken.has(n));
  const name=pool[Math.floor(Math.random()*pool.length)];
  taken.add(name);
  return name;
}
// The initial pier is already visible behind recruitment before a team is deployed.
{
  const used=new Set();
  for(let i=0;i<4;i++)names[i]=rollName(used);
}
const xpRanks=[0,90,185,285,400];
const levelOf=a=>xpRanks.filter(n=>n<=a.xp).length;
const maxLife=a=>a.hp+(bonuses(a).hp||0);
const routeAreas=["dock","hall","park"];
const contractTitles={clear:"Säuberung",data:"Datendiebstahl",cargo:"Bergung",hunt:"Kopfgeld",boss:"Mantis"};
const contractGoals={
  clear:"Schalte alle sechs Wachen aus.",
  cargo:"Sichere beide Vorratskisten mit X. Die Positionen zeigt Z. Du musst nicht alle Wachen ausschalten.",
  data:"Hacke das Terminal in RELAY mit X und bringe einen Agenten in die türkise Fluchtzone.",
  hunt:"Eliminiere die beiden Offiziere mit dem goldenen Zielkreuz. Ihre Wachen sind optional.",
  boss:"Besiege Mantis. Weiche den roten Sprungzonen aus."
};
function itinerary(seed,first){
  let x=seed;
  const draw=n=>Math.floor(((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)*n);
  const rest=routeAreas.filter(a=>a!==first);
  if(draw(2))rest.reverse();
  const areas=[first,...rest,[first,rest[0]][draw(2)]];
  const orders=draw(2)?["clear","cargo","clear","hunt"]:["clear","hunt","cargo","clear"];
  const list=areas.map((area,i)=>({area,type:orders[i],stage:0}));
  list.splice(1+draw(3),0,{area:"neon",type:"data",stage:1});
  list.push({area:"glass",type:"boss",stage:2});
  const codes=new Set();
  return list.map((job,i)=>{
    let code=i?1+draw(999999):seed;
    while(codes.has(code))code=code%999999+1;
    codes.add(code);
    return {...job,code,index:i,pay:80+10*i};
  });
}
function currentJob(op=run.op){return itinerary(op.seed,op.first)[op.index]}
function setJob(){
  const {stage,area,code}=currentJob();
  Object.assign(run,{stage,area,code});
}
function operative(a,perkId){
  const member={...a,perks:[perkId],xp:0,rest:0,missions:0,upgrades:[],offer:null};
  member.life=maxLife(member);
  return member;
}
function beginOperation(roster,assist,picks,area,seed){
  const squad=roster.map((a,i)=>operative(a,picks[i]));
  run={format:4,assist,squad,op:{
    seed,first:area==="random"?routeAreas[seed%3]:area,index:0,hq:false,
    roster:squad,active:squad.map(a=>a.name),graves:[],market:[],reports:[],stash:salvageItems.map(()=>0),credits:50,parts:0
  }};
  setJob();
  launchMission();
}
const salvageItems=[
  ["Adlerauge","+8 % kritische Treffer","crit",8],
  ["Tarngewebe","−8 % gegnerische Präzision","avoid",8],
  ["Biopatch","+1 LP pro Runde","regen",1],
  ["Nachtsicht","+2 Sichtweite","vision",2],
  ["Reflexchip","+1 AP im ersten Zug","first",1]
];
function equipLoot(op,a,id){
  if(!op.hq||!op.roster.includes(a)||!Number.isInteger(id)||a.module===id)return false;
  if(id===-1){
    if(a.module===undefined)return false;
  }else if(!op.stash[id])return false;
  if(a.module!==undefined)op.stash[a.module]++;
  if(id===-1)delete a.module;
  else {op.stash[id]--;a.module=id}
  return true;
}
const hireCost=85;
function candidates(op){
  const taken=new Set([...op.roster,...op.graves].map(a=>a.name));
  // Even the last survivor may be on medical leave.
  const count=op.roster.some(a=>!a.rest)?3:4;
  return recruit().slice(0,count).map(a=>{
    const ids=offerPerks(a);
    return {...a,name:rollName(taken),ids};
  });
}
function upgradeList(a){
  const gun=a.w>1,kit=a.kit;
  // Area weapons bypass the accuracy roll. Boost their damage against enemies only.
  const primary=a.w===7?["Splitterhülle","+1 Flächenschaden","blast",1]:
    a.w===9?["Druckdüse","+1 Flächenschaden","blast",1]:
    gun?["Zieloptik","+10 % Präzision","aim",10]:["Schlagkern","+1 Nahkampfschaden","dmg",1];
  const side=[
    ["Widerhaken","+2 Zugschaden","barb",2],["Starkladung","+1 Pistolenschaden","impact",1],
    ["Keramikklinge","+1 Messerschaden","impact",1],["Traumaset","+3 Heilung","med",3],
    ["Weitwinkel","+2 Scanradius","radar",2],["Verstärker","+3 Schild","wall",3],
    ["Hohlladung","+2 Sprengschaden","charge",2],["Hochvolt","+2 Schockschaden","impact",2]
  ][kit];
  return [
    ["Panzerweste","+3 maximale LP","hp",3,35,1],
    ["Servostiefel","+1 Feld pro AP","pace",1,50,2],
    [...primary,40,1],
    [...side,35,1],
    [...(gun?["Erweitertes Magazin","+1 Magazinplatz","mag",1]:["Reflexgriff","+1 Konter pro Runde","riposte",1]),55,2],
    ["Schutzmodul","+2 Schild pro Runde","guard",2,65,2]
  ];
}
function installUpgrade(op,a,id){
  const spec=upgradeList(a)[id];
  if(!op.hq||!op.roster.includes(a)||!spec||a.upgrades.includes(id)||op.credits<spec[4]||op.parts<spec[5])return false;
  op.credits-=spec[4];op.parts-=spec[5];a.upgrades.push(id);a.life=maxLife(a);
  return true;
}
function canHire(op){
  return op.hq&&op.roster.length<8&&(op.credits>=hireCost||op.roster.filter(a=>!a.rest).length<4);
}
function hire(op,candidate,id){
  if(!canHire(op)||!op.market.includes(candidate)||!candidate.ids.includes(id))return;
  const {ids,...base}=candidate;
  const a=operative(base,id);
  op.market.splice(op.market.indexOf(candidate),1);
  op.credits-=hireCost;op.roster.push(a);
  if(op.active.length<4)op.active.push(a.name);
  return a;
}
function promote(a,id){
  if(!a.offer?.includes(id)||a.perks.length>=levelOf(a))return false;
  a.perks.push(id);
  a.life=maxLife(a);
  a.offer=a.perks.length<levelOf(a)?offerPerks(a,a.offer):null;
  return true;
}
function selectMember(op,a){
  if(!op.hq||a.rest||!op.roster.includes(a))return;
  if(op.active.includes(a.name))op.active=op.active.filter(n=>n!==a.name);
  else if(op.active.length<4)op.active.push(a.name);
}
const pendingAgent=op=>op.roster.find(a=>a.offer);
function leaveBase(){
  const op=run.op;
  if(!op.hq||op.active.length!==4||pendingAgent(op))return;
  const squad=op.active.map(n=>op.roster.find(a=>a.name===n&&!a.rest));
  if(squad.some(a=>!a)||new Set(squad).size!==4)return;
  run.squad=squad;op.hq=false;op.market=[];
  launchMission();
}
function applyThreat(){
  const job=currentJob(),i=job.index;
  const officers=job.type==="hunt"?[job.code%3,3+Math.floor(job.code/13)%3]:[];
  people.slice(4).forEach((v,j)=>{
    v.officer=officers.includes(j);
    const bonus=v.boss?10:Math.ceil(i*.8)+(v.officer?2:0);
    v.maxHp+=bonus;v.hp=v.maxHp;
    v.mods={aim:i*2,crit:i};
    if(v.officer)names[v.i]="Offizier · "+names[v.i];
    if(i>=3&&!v.boss&&j%2===0)v.barrier=v.armorPlate=1;
    if(i>=2 && (v.boss||v.officer||v.kind===10||((j+job.code)%4<i-2)))v.plating=1;
  });
  caches.forEach((f,j)=>{
    // Each crate has fixed contents for a given layout, even after reloading.
    const n=(Math.imul(job.code+j*7349,2654435761)>>>0)%3;
    f.gearDrop=((Math.imul(job.code,2654435761)>>>0)+j)%salvageItems.length;
    f.parts=n===0?2:1;
    f.credits=[10,25,40][n];
  });
}
function operationWon(){
  switch(currentJob().type){
    case "cargo":return caches.length===0;
    case "hunt":return !living(false).some(v=>v.officer);
    case "data":return hacked&&living(true).some(atExit);
    case "boss":return !people[8].hp;
    default:return !living(false).length;
  }
}
function operationGoal(){
  const job=currentJob();
  const officers=living(false).filter(v=>v.officer).length;
  const detail={
    clear:living(false).length+(living(false).length===1?" Wache":" Wachen"),
    hunt:officers+(officers===1?" Offizier":" Offiziere"),
    cargo:(2-caches.length)+"/2 Kisten · X",
    data:hacked?"Fluchtzone erreichen":"RELAY · EG [H] · Hack [X]",
    boss:exposed(people[8])?"Mantis · "+people[8].hp+"/"+people[8].maxHp+" LP · "+bossPhase(people[8]):"Mantis aufspüren"
  };
  return "0"+(job.index+1)+" / 06 · "+detail[job.type];
}
// Narrative radio traffic is separate from the mechanical HUD objectives.
const greenVenomIntel = [
  "Nennt mich Mr. Pibbles. Ihr vier wurdet ausgewählt, das Syndikat zu zerschlagen. Den Big Boss erreicht man nicht einfach so: Zwischen uns und ihm stehen seine Sub-Agenten, die Fürsten seines Imperiums.",
  "Mantis hat jahrelang den Schwarzmarkt um den Hafen unter ihre Kontrolle gebracht. Wer ihre Lieferungen behindert, verliert sein Geschäft. Wer für sie arbeitet, wird reich.",
  "Mantis ist nicht nur eine Schmugglerin. Sie kauft Informationen, lässt Zeugen verschwinden und setzt ihre Leibgarde gegen jeden ein, der sich dem Schutzgeld verweigert.",
  "Mantis’ Einfluss reicht bis in die Vergnügungsviertel. Was wie eine harmlose Spielhalle aussieht, kann das Gedächtnis ihres gesamten Netzes sein. Der Big Boss erwartet von ihr, dass nichts nach außen dringt.",
  "Das Protokoll aus RELAY und unsere übrigen Hinweise ergeben endlich ein Bild: Mantis’ Offiziere halten ihren Rückzugsort geheim. Wir ziehen den Kreis enger. Bald kann sie nirgendwo mehr hin.",
  "Wir haben Mantis gefunden. Das alte Gewächshaus ist ihre letzte Festung. Sie war früher eine meiner Agentinnen. Heute kommandiert sie eine eigene Armee und ist eine der gefährlichsten Personen des Syndikats."
];
const greenVenomPlaces = {
  dock:"Der Hafenmeister steht auf ihrer Gehaltsliste. Am Kai wird für das Syndikat entladen, ohne dass jemand die Frachtdokumente kontrolliert.",
  hall:"Die Lagerhalle ist eine Drehscheibe ihres Handels. Nachts werden hier Waren umgeschlagen, die es offiziell gar nicht gibt.",
  park:"Der Park ist offiziell gesperrt. Mantis nutzt ihn als unauffälligen Treffpunkt für ihre Kuriere und lässt die Zugänge bewachen.",
  neon:"Im Spielsalon RELAY liegt eine Kopie ihres verschlüsselten Einsatzplans. Darin könnten wir die Verbindungen ihrer Offiziere aufdecken.",
  glass:"Vier ihrer loyalsten Käfer halten zu ihr. Mantis weiß, dass wir kommen. Sie hat noch nie gelernt, sich kampflos zu ergeben."
};
const greenVenomOrders = {
  clear:"Schaltet die sechs Wachen aus und nehmt dem Syndikat die Kontrolle über dieses Versteck.",
  cargo:"Bergt die beiden Sendungen. Ihr müsst nicht jede Wache besiegen; bringt mir die Fracht.",
  hunt:"Zwei ihrer Offiziere sind hier. Schaltet beide aus. Ohne sie verliert Mantis einen Teil ihres Einflusses.",
  data:"Sichert die Daten aus dem Terminal im Erdgeschoss von RELAY. Mindestens einer von euch muss sie lebend aus dem Viertel bringen.",
  boss:"Stürzt Mantis. Damit fällt die erste Fürstin des Syndikats. Der Big Boss verliert damit eine seiner wichtigsten Verbündeten. Das ist erst der Anfang."
};
function operationBrief(){
  const job=currentJob();
  const lines=[greenVenomIntel[job.index]];
  if(job.index===0)lines.push("Unser erstes Ziel ist Mantis, eine Fürstin des Syndikats. Sie kontrolliert Schmuggel, Schutzgeld und ein Netz von Informanten. Wir reißen ihr Reich Stück für Stück ein, bis wir sie finden.");
  lines.push(greenVenomPlaces[job.area],greenVenomOrders[job.type]);
  if(job.type==="boss")lines.push("Und falls sie euch erzählt, für wen ich arbeite … hört erst mal zu.");
  return lines;
}
// Commit the result once. Only a completed deployment advances recovery timers.
function settleOperation(win){
  const op=run.op,job=currentJob(op);
  if(op.hq||op.result)return;
  const kills=people.slice(4).filter(v=>!v.hp).length;
  const report={rounds:turn,kills,credits:win?job.pay:0,parts:win?1:0,cases:2-caches.length,loot:[],rows:[]};
  for(const a of op.roster)if(a.rest)a.rest--;
  run.squad.forEach((a,i)=>{
    const u=people[i];
    report.credits+=u.salvageCredits||0;
    report.parts+=u.salvageParts||0;
    for(const id of u.drops||[]){op.stash[id]++;report.loot.push(id)}
    a.missions++;
    const dead=!u.hp;
    const gain=dead||!win?0:80+3*kills+(u.fieldXP||0);
    const row={name:a.name,kind:a.kind,gain,state:dead?"dead":u.revived?"rest":"fit"};
    report.rows.push(row);
    if(dead){
      op.graves.push({name:a.name,kind:a.kind,at:job.index+1,xp:a.xp});
      return;
    }
    a.rest=u.revived?1:0;
    a.xp+=gain;
    a.life=maxLife(a);
    if(a.perks.length<levelOf(a))a.offer=offerPerks(a);
  });
  op.reports.push(report);
  op.credits+=report.credits;op.parts+=report.parts;
  op.roster=op.roster.filter(a=>!op.graves.some(g=>g.name===a.name));
  op.active=op.active.filter(n=>op.roster.some(a=>a.name===n&&!a.rest));
  for(const a of op.roster)if(!a.rest&&!op.active.includes(a.name)&&op.active.length<4)op.active.push(a.name);
  if(!win||job.type==="boss"){
    op.result=win?"won":"lost";
    return;
  }
  op.index++;op.hq=true;op.market=candidates(op);
}
function concludeOperation(win){
  settleOperation(win);
  if(run.op.result){
    saved=null;
    try{localStorage.removeItem(memoryKey)}catch{}
    showConclusion();
  }else{
    setJob();checkpoint();openHQ();
  }
}

// A checkpoint stores the roster once, with active slots referring to callsigns.
// Rebuild labels and statistics from the game catalog, never from imported markup.
function operationJSON(){
  const {format,assist,op}=run;
  return JSON.stringify({format,assist,op});
}
function restoreOperation(data){
  const check=ok=>{if(!ok)throw Error("Ungültiger Einsatzstand")};
  const num=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
  const list=(a,length)=>Array.isArray(a)&&a.length<=length;
  const unique=a=>new Set(a).size===a.length;
  const op=data.op;
  check(data.format===4&&num(op.seed,1,999999)&&routeAreas.includes(op.first)&&num(op.index,0,5));
  check(typeof op.hq==="boolean"&&(!op.hq||op.index>0)&&num(op.credits,-1600,5000)&&num(op.parts,0,50));
  check(list(op.roster,8)&&op.roster.length&&list(op.market,4)&&list(op.active,4)&&unique(op.active));
  check(list(op.graves,20)&&list(op.reports,5)&&op.reports.length===op.index);
  const validModule=id=>num(id,0,salvageItems.length-1);
  const stash=op.stash??salvageItems.map(()=>0);
  check(Array.isArray(stash)&&stash.length===salvageItems.length&&stash.every(n=>num(n,0,10)));
  const known=[...op.roster,...op.market,...op.graves].map(a=>a.name);
  check(unique(known)&&known.every(n=>callsigns.includes(n)));
  const base=a=>{
    check(num(a.kind,0,9)&&num(a.w,0,9)&&num(a.kit,0,7));
    return {...species[a.kind],name:a.name,w:a.w,kit:a.kit,role:roles[a.w]+" · "+modifiers[a.kit]};
  };
  const offers=(a,row)=>{
    check(list(row,3)&&row.length===3&&poolFor(a).every((p,i)=>optionsFor(a,p).includes(row[i])));
    return row;
  };
  const roster=op.roster.map(raw=>{
    const a=base(raw);
    check(num(raw.xp,0,3000)&&num(raw.missions,0,op.index)&&num(raw.rest,0,1));
    check(list(raw.upgrades,6)&&unique(raw.upgrades)&&raw.upgrades.every(i=>num(i,0,5)));
    check(list(raw.perks,5)&&raw.perks.length>0);
    Object.assign(a,{perks:[],xp:raw.xp,upgrades:raw.upgrades,rest:raw.rest,missions:raw.missions});
    if(raw.module!==undefined){check(validModule(raw.module));a.module=raw.module}
    for(const n of raw.perks){
      check(!!skill(n)&&poolFor(a).includes(skillPool(n))&&optionsFor(a,skillPool(n)).includes(n));
      a.perks.push(n);
    }
    check(a.perks.length<=levelOf(a));
    a.offer=a.perks.length<levelOf(a)?offers(a,raw.offer):null;
    check(op.hq||!a.offer);
    a.life=maxLife(a);
    return a;
  });
  const squad=op.active.map(n=>roster.find(a=>!a.rest&&a.name===n));
  check(squad.every(Boolean)&&(op.hq||squad.length===4));
  const market=op.market.map(raw=>{
    const a=base(raw);
    return {...a,ids:offers(a,raw.ids)};
  });
  // Early v0.10.0 checkpoints could be one contract short when all survivors rested.
  const available=roster.filter(a=>!a.rest).length;
  if(op.hq&&roster.some(a=>a.rest)&&available+market.length===3&&roster.length+market.length<8){
    const extra=recruit()[0];
    market.push({...extra,name:rollName(new Set(known)),ids:offerPerks(extra)});
  }
  check(op.hq?available+market.length>=4:!market.length);
  const graves=op.graves.map(({name,kind,at,xp})=>{
    check(num(kind,0,9)&&num(at,1,op.index)&&num(xp,0,3000));
    return {name,kind,at,xp};
  });
  const reports=op.reports.map(({rounds,kills,credits,parts,cases,loot=[],rows})=>{
    check(num(rounds,1,999999)&&num(kills,0,8)&&num(credits,0,500)&&num(parts,0,5)&&num(cases,0,2));
    check(list(rows,4)&&rows.length===4);
    check(list(loot,cases)&&loot.every(validModule));
    return {rounds,kills,credits,parts,cases,loot,rows:rows.map(({name,kind,gain,state})=>{
      check(known.includes(name)&&num(kind,0,9)&&num(gain,0,500)&&["dead","rest","fit"].includes(state));
      return {name,kind,gain,state};
    })};
  });
  const {index,seed,first,hq,credits,parts,active}=op;
  const restored={stash,index,seed,first,hq,credits,parts,active,roster,graves,reports,market};
  const {stage,area,code}=currentJob(restored);
  return {format:4,assist:data.assist===true,op:restored,squad,stage,area,code};
}
