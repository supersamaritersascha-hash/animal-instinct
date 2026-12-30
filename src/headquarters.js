// The base is a modal over a paused battle. All purchases and assignments
// commit immediately. Changing tabs never rolls a new offer.
function hqPortrait(a){
  return `<canvas class="hqFace" data-face="${a.kind}" width="180" height="180" aria-hidden="true"></canvas>`;
}
function paintBase(html){
  dlg.onclose=null;
  dlg.oncancel=e=>e.preventDefault();
  dlg.innerHTML='<div id="hq">'+html+'</div>';
  for(const canvas of dlg.querySelectorAll("[data-face]")){
    canvas.getContext("2d").drawImage(faces[+canvas.dataset.face],0,0);
  }
  if(!dlg.open)dlg.showModal();
  dlg.scrollTop=0;
}
function hqHead(op,title){
  return `<div class="hqHead">
    <div><small>GREEN VENOM &nbsp; / &nbsp; SEKTOR 09</small><h2>${title}</h2></div>
    ${op.hq?'<button id="hqView">Basis ansehen</button>':""}<div class="hqStock"><div><small>${op.credits<0?"Vorschuss":"Credits"}</small><b>${op.credits} <em>Cr</em></b></div>
    <div><small>Bauteile</small><b>${op.parts} <em>⚙</em></b></div>
    <div><small>Kader</small><b>${op.roster.length} / 8</b></div></div></div>`;
}
function hqOffers(a,ids,hireMode=false){
  return `<div class="hqChoices">${ids.map((n,j)=>`<button data-ability="${n}" ${hireMode?'aria-pressed="false"':""}>
    <small>${[a.animal,weapons[a.w],extras[a.kit][0]][j]}</small>
    <b>${isPower(n)?"✦ ":""}${perkName(n)}</b><span>${skill(n)[1]}</span>
    </button>`).join("")}</div>`;
}
function agentDetails(a){
  const next=xpRanks[a.perks.length];
  const mods=bonuses(a);
  return `<div class="hqID">${hqPortrait(a)}<div>
    <small>${a.animal} · ${a.missions} ${a.missions===1?"Einsatz":"Einsätze"}</small>
    <h3>${a.name} <i>ST. ${a.perks.length}</i></h3>
    <div>${maxLife(a)} LP &nbsp; · &nbsp; ${a.pace+(mods.pace||0)} Felder/AP &nbsp; · &nbsp; ${a.xp}${next?" / "+next:""} EP</div>
    <div class="hqBar"><div style="width:${next?Math.min(100,Math.floor(a.xp/next*100)):100}%"></div></div>
    </div></div>
    <div class="hqGear">${weapons[a.w]} &nbsp; / &nbsp; ${extras[a.kit][0]}${a.module===undefined?"":" &nbsp; / &nbsp; "+salvageItems[a.module][0]}</div>`;
}
function hqLog(op){
  const jobs=itinerary(op.seed,op.first);
  return `<div class="hqScroll"><h3>Einsatzberichte</h3>${op.reports.map((r,j)=>
    `<div class="hqEntry"><b>0${j+1} &nbsp; ${areaNames[jobs[j].area]} · ${contractTitles[jobs[j].type]}</b>
    <div>${r.kills} Gegner · ${r.rounds} Runden · ${r.cases}/2 Kisten · +${r.credits} Cr · +${r.parts} Teile</div>
    ${r.loot.length?"<div>Beute · "+r.loot.map(id=>salvageItems[id][0]).join(" + ")+"</div>":""}
    <div>${r.rows.map(row=>`<span class="${row.state}">${row.name} ${row.state==="dead"?"†":("+"+row.gain+" EP"+(row.state==="rest"?" · verletzt":""))}</span>`).join(" &nbsp; ")}</div></div>`
  ).reverse().join("")}</div>`;
}
function memorial(op){
  return `<small>Gefallene &nbsp; / &nbsp; ${op.graves.length}</small>`+(op.graves.length?
    op.graves.map(g=>`<div class="hqGrave">${hqPortrait(g)}<div><b>† ${g.name}</b><br>Einsatz 0${g.at} · ${g.xp} EP</div></div>`).join(""):"<p>Alle sind zurückgekehrt.</p>");
}
function showConclusion(){
  const op=run.op,won=op.result==="won";
  paintBase(hqHead(op,won?"Mantis ist gefallen":"Operation gescheitert")+
    `<div class="hqBody"><div class="hqPanel">${hqLog(op)}</div>
    <div class="hqPanel hqNext"><h3>${won?"Auftrag erfüllt":"Team verloren"}</h3>
    <p>${won?"Mr. Pibbles: Mantis ist gefallen. Ihr habt dem Syndikat seine erste Fürstin genommen. Der Big Boss wird davon erfahren. Wir haben noch Arbeit vor uns.":"Der Funk ist verstummt. Pibbles zieht die verbleibende Crew ab."}</p>
    <p>${op.reports.reduce((s,r)=>s+r.kills,0)} Gegner besiegt · ${op.reports.reduce((s,r)=>s+r.cases,0)} Kisten geborgen</p>
    ${memorial(op)}<button class="hqGo" id="newOperation">Neue Rekrutierung →</button></div></div>`);
  $("newOperation").onclick=()=>{run=null;openDraft(true)};
}
function openHQ(){
  const op=run.op;
  let tab="team",focus=pendingAgent(op)||op.roster.find(a=>!a.rest)||op.roster[0];
  let candidate=op.market[0],pick=null,message="";
  function commit(text){
    message=text;checkpoint();paint();
  }
  function rosterView(){
    const a=focus,inside=op.active.includes(a.name),pending=!!a.offer;
    const gain=op.reports.at(-1).rows.find(row=>row.name===a.name)?.gain||0;
    const list=op.roster.map((v,i)=>{
      const active=op.active.includes(v.name);
      const status=v.rest?"Verletzt":active?"Im Team":"Reserve";
      return `<button data-agent="${i}" aria-pressed="${v===a}">${hqPortrait(v)}
        <span><b>${v.name}</b><small class="${v.rest?"rest":active?"fit":""}">${status} · St. ${v.perks.length}</small></span>${v.offer?"<em>↑</em>":""}</button>`;
    }).join("");
    const details=agentDetails(a);
    const assignment=a.rest?`<p class="rest">Mit J gerettet. Rückkehr nach Einsatz 0${op.index+1}.</p>`:
      `<button id="hqAssign" ${!inside&&op.active.length>=4?"disabled":""}>${inside?"In die Reserve versetzen":op.active.length>=4?"Zuerst einen Platz im Team freigeben":"Ins Einsatzteam aufnehmen"}</button>`;
    if(tab==="loot"){
      return `<div class="hqList">${list}</div><div class="hqInfo">${details}
        <small>Ein Modul pro Agent · frei tauschbar</small>
        <div class="hqShop">${salvageItems.map(([name,desc],i)=>{
          const on=a.module===i,count=op.stash[i];
          return `<button data-loot="${on?-1:i}" ${!on&&!count?"disabled":""}>
            <b>${name}</b><span>${desc}</span><small>${on?"✓ Ablegen":count?count+" × Anlegen":"Lager leer"}</small></button>`
        }).join("")}</div>
        <p>Mit X aus Kisten bergen. Fällt ein Agent, geht sein getragenes Modul verloren.</p></div>`;
    }
    if(tab==="shop"){
      return `<div class="hqList">${list}</div><div class="hqInfo">${details}
        <small>Werkstatt · dauerhaft für ${a.name}</small>
        <div class="hqShop">${upgradeList(a).map(([name,desc,key,value,price,parts],i)=>{
          const owned=a.upgrades.includes(i);
          return `<button data-mod="${i}" ${owned||op.credits<price||op.parts<parts?"disabled":""}>
            <b>${name}</b><span>${desc}</span><small>${owned?"✓ Eingebaut":price+" Cr · "+parts+" ⚙"}</small></button>`
        }).join("")}</div></div>`;
    }
    const choice=pending?`<div class="hqRank">↑ Stufe ${a.perks.length+1} · Einen Perk wählen</div>${hqOffers(a,a.offer)}`:
      `<div class="hqChips">${a.perks.map(id=>`<span title="${skill(id)[1]}">${perkName(id)}</span>`).join("")}
       ${a.upgrades.map(id=>`<span class="mod">⚙ ${upgradeList(a)[id][0]}</span>`).join("")}</div>
       <p>${gain?"+"+gain+" EP im letzten Einsatz. ":""}${a.perks.length===5?"Höchste Stufe erreicht.":"Noch "+(xpRanks[a.perks.length]-a.xp)+" EP bis Stufe "+(a.perks.length+1)+"."}</p>`;
    return `<div class="hqList">${list}</div><div class="hqInfo">${details}${choice}${assignment}</div>`;
  }
  function marketView(){
    if(!candidate)return '<div class="hqInfo"><h3>Keine weiteren Angebote</h3><p>Nach dem nächsten Einsatz kommen neue Bewerbungen.</p></div>';
    const list=op.market.map((v,i)=>`<button data-hire="${i}" aria-pressed="${v===candidate}">${hqPortrait(v)}
      <span><b>${v.name}</b><small>${v.animal} · ${v.hp} LP</small></span></button>`).join("");
    const a=candidate,credit=op.credits<hireCost;
    return `<div class="hqList">${list}</div><div class="hqInfo">
      <small>Neuzugang · Stufe 1 · ${a.pace} Felder/AP</small><h3>${a.name} / ${a.animal}</h3>
      <div class="hqGear">${weapons[a.w]} &nbsp; / &nbsp; ${extras[a.kit][0]}</div>
      <small>Startperk wählen</small>${hqOffers(a,a.ids,true)}
      <p>${op.roster.length>=8?"Der Kader ist voll.":credit&&canHire(op)?"Notvertrag auf Vorschuss. Die nächsten Einnahmen gleichen das Minus aus.":credit?"Zu wenig Credits für eine weitere Reserve.":"Der Vertrag gilt bis zum Ende der Operation."}</p>
      <button id="hqSign" class="hqGo" ${!canHire(op)||pick===null?"disabled":""}>${a.name} verpflichten · ${hireCost} Cr</button></div>`;
  }
  function showRoom(){
    const job=currentJob(op);
    const stations=[
      ["report","Funkzentrale","Berichte · "+op.reports.length],
      ["market","Rekrutierung",op.market.length+" verfügbar"],
      ["team","Einsatztisch","Kader · "+op.active.length+"/4"],
      ["loot","Lager","Beute · "+op.stash.reduce((n,v)=>n+v,0)],
      ["shop","Werkstatt",op.parts+" Bauteile"]
    ];
    paintBase(hqHead(op,"Hauptquartier")+
      `<div class="hqStations">${stations.map(([id,label,line])=>
        `<button data-station="${id}"><small>${line}</small>${label}</button>`).join("")}</div>
       <div class="hqDispatch"><small>Auftrag 0${op.index+1} / 06 &nbsp; · &nbsp; ${areaNames[job.area]}</small>
       <b>${contractTitles[job.type]}</b><span>${contractGoals[job.type]}</span></div>`);
    $("hqView").textContent="Zurück zur Planung";
    $("hqView").onclick=paint;
    for(const b of dlg.querySelectorAll("[data-station]")){
      b.onclick=()=>{tab=b.dataset.station;if(tab==="team")focus=pendingAgent(op)||focus;message="";paint()};
    }
    dlg.oncancel=e=>{e.preventDefault();paint()};
  }
  function paint(){
    const next=currentJob(op),last=op.reports.at(-1),waiting=op.roster.filter(a=>a.offer).length;
    const tabs=[["team","Kader"+(waiting?" ↑"+waiting:"")],["loot","Beute "+op.stash.reduce((s,n)=>s+n,0)],["shop","Werkstatt"],["market","Rekrutierung"],["report","Berichte"]];
    const loss=last.rows.filter(r=>r.state!=="fit");
    const unavailable=op.active.length<4;
    const disabled=waiting||unavailable;
    const job=contractTitles[next.type];
    const hint=waiting?"Aufstiege abschließen":unavailable?"Team vervollständigen":"Einsatz starten →";
    const view=tab==="market"?marketView():tab==="report"?hqLog(op):rosterView();
    paintBase(hqHead(op,"Hauptquartier")+`
      <div class="hqBody">
        <div class="hqPanel hqMain">
          <div class="hqReturn"><div><small>Einsatz 0${op.index} abgeschlossen</small>
          <b>${last.kills} Gegner · ${last.cases}/2 Kisten</b></div>
          <em>+${last.credits} Cr &nbsp; +${last.parts} ⚙</em></div>
          ${loss.length?`<div class="hqLoss">${loss.map(r=>`<span class="${r.state}">${r.name} · ${r.state==="dead"?"gefallen":"verletzt, setzt aus"}</span>`).join(" &nbsp; ")}</div>`:""}
          <div class="hqTabs">${tabs.map(([id,text])=>`<button data-tab="${id}" aria-pressed="${id===tab}">${text}</button>`).join("")}</div>
          <div class="hqContent">${view}</div>
        </div>
        <div class="hqPanel hqNext">
          ${tab==="report"?memorial(op):`<small>Nächster Auftrag &nbsp; / &nbsp; 0${op.index+1} von 06</small>
            <h3>${areaNames[next.area]}</h3>
            <b class="hqJob">${job} · ${next.pay} Cr · 1 Bauteil</b>
            <p>${contractGoals[next.type]}</p>
            <div class="hqThreat" aria-label="Gefahr ${next.index+1} von 6">Gefahr ${Array.from({length:6},(_,i)=>`<i class="${i<=next.index?"lit":""}"></i>`).join("")}</div>
            <p>Wachen +${Math.ceil(next.index*.8)} LP · +${next.index*2} % Präzision${next.index>=3?" · teils gepanzert":""}${next.type==="boss"?" · Mantis 55 LP":""}</p>`}
          <div class="hqTeam"><small>Einsatzteam &nbsp; ${op.active.length}/4</small>
            <div>${op.active.map(n=>`<button data-member="${n}" title="${n} im Kader zeigen">${hqPortrait(op.roster.find(a=>a.name===n))}<span>${n}</span></button>`).join("")}
            ${'<button class="hqVacancy" title="Ersatz wählen">+</button>'.repeat(4-op.active.length)}</div></div>
          <button class="hqGo" id="hqLaunch" ${disabled?"disabled":""}>${hint}</button>
          <div class="hqTools"><button id="hqSave">Exportieren</button><button id="hqMenu">Zum Menü</button></div>
          <div id="hqStatus" role="status">${message||(savedHere?"Automatisch gespeichert":"Nur für diese Sitzung · bitte exportieren")}</div>
        </div>
      </div>`);
    const bind=(sel,fn)=>dlg.querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b));
    bind("[data-tab]",b=>{tab=b.dataset.tab;message="";if(tab==="team")focus=pendingAgent(op)||focus;paint()});
    bind("[data-agent]",b=>{focus=op.roster[+b.dataset.agent];message="";paint()});
    bind("[data-loot]",b=>{
      const id=+b.dataset.loot;
      if(equipLoot(op,focus,id))commit(focus.name+" · "+(id<0?"Modul abgelegt":salvageItems[id][0]+" angelegt"));
    });
    bind("[data-mod]",b=>{
      const id=+b.dataset.mod;
      if(installUpgrade(op,focus,id))commit(focus.name+" · "+upgradeList(focus)[id][0]+" eingebaut");
    });
    bind("[data-hire]",b=>{candidate=op.market[+b.dataset.hire];pick=null;paint()});
    bind("[data-ability]",b=>{
      const id=+b.dataset.ability;
      if(tab==="market"){
        pick=id;
        dlg.querySelectorAll("[data-ability]").forEach(el=>el.setAttribute("aria-pressed",el===b));
        $("hqSign").disabled=!canHire(op);
      }else if(promote(focus,id)){
        const name=focus.name;
        focus=pendingAgent(op)||focus;
        commit(name+" · "+perkName(id)+" gelernt");
      }
    });
    bind("#hqSign",()=>{
      const agent=hire(op,candidate,pick);
      if(!agent)return;
      focus=agent;candidate=op.market[0];pick=null;tab="team";commit(agent.name+" verpflichtet");
    });
    bind("#hqAssign",()=>{selectMember(op,focus);commit("")});
    bind("[data-member]",b=>{
      focus=op.roster.find(a=>a.name===b.dataset.member);
      if(!["shop","loot"].includes(tab))tab="team";
      message="";paint();
    });
    bind(".hqVacancy",()=>{
      const spare=op.roster.find(a=>!a.rest&&!op.active.includes(a.name));
      if(spare){focus=spare;tab="team"}else tab="market";
      paint();
    });
    $("hqView").onclick=showRoom;
    const activeRow=dlg.querySelector(".hqList [aria-pressed=true]");
    if(activeRow){
      const list=activeRow.parentElement;
      const offset=activeRow.getBoundingClientRect().top-list.getBoundingClientRect().top;
      if(offset+activeRow.offsetHeight>list.clientHeight)list.scrollTop=offset-list.clientHeight+activeRow.offsetHeight;
    }
    $("hqLaunch").onclick=leaveBase;
    $("hqSave").onclick=saveFile;
    $("hqMenu").onclick=()=>{checkpoint();run=null;openDraft(true)};
  }
  paint();
}
