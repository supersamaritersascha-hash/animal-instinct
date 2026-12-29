const dispatches = [
  [
    "Nennt mich Mr. Pibbles. Falls jemand fragt, habt ihr diese Nummer nie gesehen.",
    "Heute Nacht ist am Pier ein Kühlcontainer eingetroffen. Laut Frachtbrief liegt er seit acht Jahren auf dem Meeresgrund.",
    "Sechs Wachen stehen zwischen mir und dem Siegel. Räumt den Kai. Den Container öffne ich selbst.",
  ],
  [
    "Der Container war leer. Bis auf ein Telefon. Es klingelte, als ich die Tür öffnete.",
    "Eine Stimme nannte vier Namen. Eure. Ich habe das Signal zu einem Spielsalon in der Neon Alley zurückverfolgt.",
    "Das pinke Terminal steht im Erdgeschoss von RELAY. Öffnet mit H die Innenansicht und kopiert das Protokoll mit X. Sobald die Daten da sind, muss einer von euch die Fluchtzone erreichen.",
  ],
  [
    "Der Anruf kam aus dem alten Gewächshaus. Ich kenne die Stimme jetzt. Mantis. Früher hat sie für mich gearbeitet.",
    "Vier bewaffnete Käfer sichern das Gewächshaus. Sie wissen, dass ihr kommt. Wenn Mantis springt, raus aus der roten Zone!",
    "Schaltet Mantis aus. Und falls sie euch erzählt, von wem sie eure Namen hat … hört erst mal zu.",
  ],
];
function incomingCall(stage) {
  const lines = dispatches[stage].slice();
  if(!stage&&pier.area==="park"){
    lines[1]="Im Park ist eine Lieferung für Mantis versteckt. Sechs Wachen für ein Paket, das in eine Jackentasche passt.";
    lines[2]="Schaltet die Wachen aus. Ich kümmere mich um das Paket.";
  }else if(!stage&&pier.area==="hall"){
    lines[1]="Die Nachtschicht ist vor drei Stunden gegangen. Trotzdem läuft in der Lagerhalle noch ein Förderband.";
    lines[2]="Sechs Wachen sichern die letzte Lieferung. Räumt die Halle. Ich übernehme die Fracht.";
  }
  if(stage===1 && ["hall","park"].includes(run.area))lines[0]="In der Lieferung lag nur ein Telefon. Es klingelte, als ich es herausnahm.";
  if(run.op)lines.splice(0,lines.length,...operationBrief());
  const objective=run.op?contractGoals[currentJob().type]:missions[stage][1];
  dlg.innerHTML = `<section id="comms">
  <div class="channel"><span>● &nbsp; VERSCHLÜSSELTER KANAL</span>GREEN VENOM &nbsp; / &nbsp; 0${(run.op?.index??stage) + 1}</div>
  <div class="connection"><div class="caller"><img src="data:image/webp;base64,@@pibbles" alt="Mr. Pibbles, ein Koala mit getönter Brille"><b>Mr. Pibbles</b></div>
  <div class="transcript"><h2>${areaNames[pier.area]||missions[stage][0]}</h2><div id="chat" aria-live="polite"></div></div></div>
  <div class="assignment"><small>DEIN AUFTRAG</small>${objective}${run.op?`<small>Gefahr ${run.op.index+1}/6 · ${run.op.credits} Cr · ${run.op.parts} Bauteile · K. o. am Ende = Tod</small>`:""}</div>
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
      if (count < line.length) timer = setTimeout(write, 23);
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
