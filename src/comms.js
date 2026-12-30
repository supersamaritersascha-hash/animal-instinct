// Older three-mission saves and the scenario test mode use the same canon.
function legacyBrief(stage,area){
  if(stage===0&&area==="ship")return [
    "Hier Pibbles. Mantis war nur die erste Fürstin. Das Syndikat hat weitere Verbindungen auf See. Wir haben einen Frachter identifiziert, der für das maritime Netz Waren transportiert.",
    "Das Schiff ist ein Vorgeschmack auf unsere nächste Operation. Wir wissen noch nicht, wer hinter den Lieferungen steht. Haltet die Augen offen.",
    "Sichert das Deck und macht die sechs Wachen unschädlich. Wir suchen Hinweise auf unseren nächsten Gegenspieler."
  ];
  if(stage===0)return [
    greenVenomIntel[0],
    "Unser erstes Ziel ist Mantis. Sie beherrscht den Schmuggel und die Schutzgelder in diesem Sektor. Wir bringen ihre Organisation zu Fall, bis sie sich nicht länger verstecken kann.",
    greenVenomPlaces[area]||greenVenomPlaces.dock,
    greenVenomOrders.clear
  ];
  if(stage===1)return [
    "In der Lieferung lag ein Telefon. Die Stimme am anderen Ende kannte eure Namen. Mantis hat Informanten in weiten Teilen der Stadt.",
    greenVenomPlaces.neon,
    greenVenomOrders.data
  ];
  return [greenVenomIntel[5],greenVenomPlaces.glass,greenVenomOrders.boss,
    "Und falls sie euch erzählt, für wen ich arbeite … hört erst mal zu."];
}
function incomingCall(stage) {
  const lines = run.op ? operationBrief() : legacyBrief(stage,pier.area);
  const type = run.op ? currentJob().type : ["clear","data","boss"][stage];
  const radioObjective = greenVenomOrders[type];
  // Retain full mechanical help on the tactical screen, never in the radio call.
  const objective=run.op?contractGoals[type]:missions[stage][1];
  dlg.innerHTML = `<section id="comms">
  <div class="channel"><span>● &nbsp; VERSCHLÜSSELTER KANAL</span>GREEN VENOM &nbsp; / &nbsp; 0${(run.op?.index??stage) + 1}</div>
  <div class="connection"><div class="caller"><img src="data:image/webp;base64,@@pibbles" alt="Mr. Pibbles, ein Koala mit getönter Brille"><b>Mr. Pibbles</b></div>
  <div class="transcript"><h2>${areaNames[pier.area]||missions[stage][0]}</h2><div id="chat" aria-live="polite"></div></div></div>
  <div class="assignment"><small>DEIN AUFTRAG</small>${radioObjective}</div>
  <div class="comActions"><button id="fast">Alles anzeigen</button><button id="accept">Einsatz starten →</button></div></section>`;
  const chat = $("chat"),
    fast = $("fast"),
    accept = $("accept");
  let index = 0,
    timer;
  function showAll() {
    clearTimeout(timer);
    chat.replaceChildren();
    for (const text of lines) {
      const p = document.createElement("p");
      p.textContent = text;
      chat.append(p);
    }
    fast.hidden = true;
  }
  function next() {
    if (!chat.isConnected || !dlg.open) return;
    const p = document.createElement("p");
    chat.append(p);
    const line = lines[index++];
    let count = 0;
    function write() {
      if (!chat.isConnected || !dlg.open) return;
      p.textContent = line.slice(0, ++count);
      if (count < line.length) timer = setTimeout(write, 13);
      else if (index < lines.length) timer = setTimeout(next, 410);
      else fast.hidden = true;
    }
    write();
  }
  fast.onclick = showAll;
  accept.onclick = () => {
    clearTimeout(timer);
    dlg.oncancel = null;
    dlg.close();
    tip(objective, 4200);
    if(recon){detectGuards();cards()}
  };
  dlg.oncancel = (e) => {
    e.preventDefault();
    if (!fast.hidden) showAll();
    else accept.click();
  };
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) showAll();
  else next();
}
