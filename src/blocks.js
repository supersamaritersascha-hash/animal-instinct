// Fixed local footprints, variable streets. All coordinates here are world coordinates.
const areaNames={dock:"Hafen",hall:"Lagerhalle",park:"Park",neon:"Vergnügungsviertel",glass:"Gewächshaus",ship:"Schiffsdeck"};
// Maritime operation prototype. One connected hull, fixed ship infrastructure,
// and six independently selected freight/maintenance bays. Stable seed.
function shipMap(code,foes){
  const n=26,key=(x,y)=>x*n+y;
  let state=(Math.imul(code||1,2654435761)^0x5ca1ab1e)>>>0;
  const draw=k=>Math.floor(((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)*k);
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){let j=draw(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
  const deckCells=Array(n*n).fill(false),tiles=Array(n*n).fill(null),hullRows=[];
  for(let y=1;y<=24;y++){
    const [l,r]=y===1?[12,13]:y===2?[10,15]:y===3?[8,17]:y===23?[8,17]:y===24?[9,16]:[7,18];
    hullRows.push([y,l,r]);
    for(let x=l;x<=r;x++){
      deckCells[key(x,y)]=true;
      tiles[key(x,y)]=[12,13].includes(x)||[4,9,14,19,23,24].includes(y)?"shipLane":"shipDeck";
    }
  }
  const inDeck=(x,y)=>x>=0&&y>=0&&x<n&&y<n&&deckCells[key(x,y)];
  const cargo=[],buildings=[],ladders=[],rails=[],units=[],blocks=[],lights=[],supplies=[],shipRails=[];
  const busy=new Set(),keep=new Set(),insideRoom=new Set();
  const free=(x,y)=>inDeck(x,y)&&!busy.has(key(x,y))&&!keep.has(key(x,y))&&!insideRoom.has(key(x,y));
  const reserve=(x,y)=>{if(!inDeck(x,y)||busy.has(key(x,y)))throw Error("Ungültige Deckreserve");keep.add(key(x,y))};
  function item(skin,x,y,t=14,w=1,d=1){
    for(let a=x;a<x+w;a++)for(let b=y;b<y+d;b++){
      if(!free(a,b))throw Error("Schiffsmodul überlappt "+skin+" "+a+","+b);
      busy.add(key(a,b));
    }
    cargo.push([x,y,t,w,d,skin]);
  }
  // Ship-wide reserved lanes, side passages, and transverse escape routes.
  // Reserve only through the cargo holds; access to the permanent bridge
  // is kept free separately by its doors and ladders.
  for(let y=4;y<=19;y++)for(const x of [7,8,12,13,17,18])reserve(x,y);
  for(const y of [4,9,14,19])for(let x=9;x<=16;x++)reserve(x,y);
  // Fixed bow: winch, mooring hardware and anchor deck.
  item("shipWinch",12,3,12);
  item("shipBollard",9,3,12);item("shipBollard",16,3,12);
  // Fixed aft superstructure. Doors on both ends and both sides;
  // the roof is accessible from two separate ladders.
  const bridge={x:10,y:20,w:6,d:3,kind:"bridge",color:"#79d7dc",title:"BRÜCKE",
    doors:[[12,20,0,-1],[13,22,0,1],[10,21,-1,0],[15,21,1,0]]};
  buildings.push(bridge);
  for(let x=10;x<=15;x++)for(let y=20;y<=22;y++)insideRoom.add(key(x,y));
  // Furniture occupies individual floor tiles, never a door or the middle aisle.
  for(const [x,y,skin] of [[10,20,"shipConsole"],[11,20,"shipHelm"],[14,20,"shipConsole"],[15,20,"shipConsole"],[10,22,"shipChartDesk"],[15,22,"shipRadio"]]){
    busy.add(key(x,y));cargo.push([x,y,12,1,1,skin]);
  }
  for(const [x,y,dx,dy] of bridge.doors)reserve(x+dx,y+dy);
  for(const [x,y,u,v] of [[10,20,9,20],[15,22,16,22]]){reserve(u,v);ladders.push([x,y,u,v])}
  for(let x=10;x<=15;x++)for(let y=20;y<=22;y++)for(const [dx,dy] of cardinal){
    if(x+dx>=10&&x+dx<=15&&y+dy>=20&&y+dy<=22)continue;
    if(ladders.some(a=>a[0]===x&&a[1]===y&&a[2]===x+dx&&a[3]===y+dy))continue;
    rails.push([x,y,dx,dy]);
  }
  // Lifeboats are permanently mounted alongside the bridge, with access on
  // the inside. Stern crew still has a clear route around both sides.
  item("shipLifeboat",7,20,14,1,2);
  item("shipLifeboat",18,20,14,1,2);
  item("shipMast",9,22,14);
  item("shipBollard",17,23,12);
  item("shipCoil",9,24,12);item("shipBollard",16,24,12);
  // Each bay is 3x4. Orientation follows the length of the hull and the
  // central and outer walkways are never consumed by a module.
  const baySlots=shuffle([[9,5],[14,5],[9,10],[14,10],[9,15],[14,15]]);
  const templates=shuffle(["container","refrigerated","hatch","deckcargo","maintenance",
    ["container","refrigerated","hatch","deckcargo","maintenance"][draw(5)]]);
  const crate=(x,y)=>item("shipCrate",x,y,3),barrel=(x,y)=>item(null,x,y,4);
  function bay(label,x,y){
    blocks.push([label,x,y]);
    const q=draw(2),side=x+(q?0:2),other=x+(q?2:0);
    if(label==="container"||label==="refrigerated"){
      item(null,x+1,y,label==="container"?1:2,1,3);
      reserve(x+1,y+3);ladders.push([x+1,y+2,x+1,y+3]);
      // A second ladder from the forward cross-passage adds another option.
      reserve(x+1,y-1);ladders.push([x+1,y,x+1,y-1]);
      for(let j=0;j<3;j++)for(const dx of [-1,1])rails.push([x+1,y+j,dx,0]);
      crate(side,y+1);
      if(draw(2))barrel(other,y+2);
    }else if(label==="hatch"){
      item("shipHatch",x,y+1,12,2,2);
      item("shipWinch",x+2,y,12);
      if(draw(2))crate(x+2,y+2);
    }else if(label==="deckcargo"){
      item("shipCargoStack",x,y+1,14);
      item("shipCargoStack",x+1,y+1,14);
      crate(x+2,y+2);
      if(draw(2))item("shipPallet",x+1,y+3,3);
    }else{
      item("shipCoil",side,y+1,12);
      item("shipWinch",x+1,y+2,12);
      barrel(other,y+2);
      if(draw(2))crate(other,y);
    }
  }
  baySlots.forEach(([x,y],i)=>bay(templates[i],x,y));
  // True perimeter railings protect every open edge. They are half cover
  // and do not expand the playable deck out into the sea.
  for(const [y,l,r] of hullRows)for(let x=l;x<=r;x++)
    for(const [dx,dy] of cardinal)if(!inDeck(x+dx,y+dy))shipRails.push([x,y,dx,dy]);
  // Stern boarding party; six guards placed around reachable cover.
  const used=new Set();
  for(const [x,y] of [[10,24],[11,24],[14,24],[15,24]]){
    if(!inDeck(x,y)||busy.has(key(x,y)))throw Error("Einstieg blockiert");
    units.push([x,y]);used.add(key(x,y));
  }
  const nearCover=(x,y)=>cardinal.some(([dx,dy])=>busy.has(key(x+dx,y+dy))||
    !inDeck(x+dx,y+dy)||insideRoom.has(key(x+dx,y+dy)));
  const access=new Set([...ladders.map(a=>key(a[2],a[3])),
    ...bridge.doors.flatMap(([x,y,dx,dy])=>[key(x,y),key(x+dx,y+dy)])]);
  function choose(anchor,enemy=false){
    const choices=[];
    for(const [y,l,r] of hullRows)for(let x=l;x<=r;x++){
      if(!free(x,y)&&(!keep.has(key(x,y))||busy.has(key(x,y))||insideRoom.has(key(x,y))))continue;
      if(used.has(key(x,y))||access.has(key(x,y)))continue;
      if(enemy&&(y>17||units.slice(0,4).some(([a,b])=>Math.hypot(x-a,y-b)<6)))continue;
      const d=Math.hypot(x-anchor[0],y-anchor[1]);
      choices.push({p:[x,y],score:d+(nearCover(x,y)?0:2)+draw(800)/1000});
    }
    choices.sort((a,b)=>a.score-b.score);
    const p=choices[0]?.p;if(!p)throw Error("Kein erreichbarer Platz auf dem Schiff");
    used.add(key(...p));return p;
  }
  for(const anchor of [[9,15],[16,15],[9,10],[16,10],[10,5],[15,5]])units.push(choose(anchor,true));
  supplies.push(choose([10,14]),choose([15,6]));
  // Reachability of all unobstructed deck and interior cells, through real
  // doors only. Every spawn, crate objective and ladder landing is included.
  const doorLinks=new Set();
  for(const [x,y,dx,dy] of bridge.doors){
    let a=key(x,y),b=key(x+dx,y+dy);doorLinks.add(a*n*n+b);doorLinks.add(b*n*n+a);
  }
  const seen=new Set([key(...units[0])]),queue=[units[0]];
  for(const [x,y] of queue)for(const [dx,dy] of cardinal){
    const a=key(x,y),u=x+dx,v=y+dy,b=key(u,v);
    if(!inDeck(u,v)||busy.has(b)||seen.has(b))continue;
    if(insideRoom.has(a)!==insideRoom.has(b)&&!doorLinks.has(a*n*n+b))continue;
    seen.add(b);queue.push([u,v]);
  }
  if(seen.size+busy.size!==deckCells.filter(Boolean).length)throw Error("Schiff nicht durchgängig begehbar");
  return {size:n,area:"ship",theme:"ship",deckCells,hullRows,shipRails,cargo,buildings,ladders,rails,units,lights,blocks,tiles,supplies,foes};
}

function modularMap(area,code,foes){
  if(area==="ship")return shipMap(code,foes);
  const city=area==="neon", base=city?neonMap:terminal, n=base.size;
  let state=(code*104729+Object.keys(areaNames).indexOf(area)*7919)>>>0;
  const pick=a=>a[Math.floor(((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)*a.length)];
  function mix(a){for(let i=a.length;i>1;i--){let j=pick([...Array(i).keys()]);[a[i-1],a[j]]=[a[j],a[i-1]]}return a}
  const key=(x,y)=>x*n+y,inside=(x,y)=>x>=0&&y>=0&&x<n&&y<n;
  for(let trial=0;trial<100;trial++){
    const cargo=[],buildings=[],ladders=[],rails=[],units=[],blocks=[],lights=[],tiles=[];
    const busy=new Set(),keep=new Set(),rooms=new Map(),links=new Set();
    let ox=0,oy=0,invalid=false;
    const clear=(x,y)=>inside(x,y)&&!busy.has(key(x,y))&&!keep.has(key(x,y));
    function reserve(x,y){if(!inside(x,y)||busy.has(key(x,y)))invalid=true;keep.add(key(x,y))}
    function each(x,y,w,d,f){for(let i=x;i<x+w;i++)for(let j=y;j<y+d;j++)f(i,j)}
    function fill(x,y,w,d,name){each(x+ox,y+oy,w,d,(i,j)=>tiles[key(i,j)]=name)}
    function transfer(x,y,w,d,dx,dy){
      const inBox=(a,b)=>a>=x&&a<x+w&&b>=y&&b<y+d;
      for(const [a,b,u,v] of base.ladders)if(inBox(a,b)){
        reserve(u+dx,v+dy);ladders.push([a+dx,b+dy,u+dx,v+dy])
      }
      for(const [a,b,u,v] of base.rails)if(inBox(a,b))rails.push([a+dx,b+dy,u,v])
    }
    function art(skin,x,y,t=14,w=1,d=1){
      x+=ox;y+=oy;
      each(x,y,w,d,(a,b)=>{if(!clear(a,b))invalid=true;busy.add(key(a,b))});
      cargo.push([x,y,t,w,d,skin])
    }
    function asset(id,x,y){
      const [u,v,t,w=1,d=1]=base.cargo[id];
      art(null,x,y,t,w,d);
      if(t<=2)transfer(u,v,w,d,x+ox-u,y+oy-v)
    }
    function room(id,x,y){
      const b=base.buildings[id],dx=x+ox-b.x,dy=y+oy-b.y;
      each(x+ox,y+oy,b.w,b.d,(i,j)=>{
        const k=key(i,j);
        if(rooms.has(k)||busy.has(k)||!inside(i,j))invalid=true;
        rooms.set(k,id)
      });
      const doors=b.doors.map(([i,j,u,v])=>{
        i+=dx;j+=dy;reserve(i,j);reserve(i+u,j+v);
        const a=key(i,j),z=key(i+u,j+v);links.add(a*n*n+z);links.add(z*n*n+a);
        return [i,j,u,v]
      });
      buildings.push({...b,x:x+ox,y:y+oy,doors});
      transfer(b.x,b.y,b.w,b.d,dx,dy);
      base.cargo.forEach(([i,j,t],k)=>{
        if(t<=2||i<b.x||j<b.y||i>=b.x+b.w||j>=b.y+b.d)return;
        i+=dx-ox;j+=dy-oy;
        if(city&&k===39)for(let l=0;l<2;l++){art("locker",i+l,j);pallet(i+l,j+1)}
        else asset(k,i,j)
      })
    }
    const crate=(x,y)=>asset(city?40:15,x,y),drum=(x,y)=>asset(city?41:19,x,y),
      shrub=(x,y)=>art("shrub",x,y,12),bench=(x,y)=>art("bench",x,y,12,2,1),pallet=(x,y)=>art("pallet",x,y,3);
    function block(label){
      blocks.push([label,ox,oy]);
      switch(label){
        case "quay": asset(1,1,1);asset(13,1,2);crate(0,3);drum(4,1);break;
        case "gantry": asset(0,1,1);asset(8,2,1);crate(4,3);crate(0,4);break;
        case "berth": asset(12,1,1);asset(53,3,1);drum(4,4);crate(0,0);break;
        case "loading": asset(10,1,1);art("fork",1,3,7,2,1);pallet(4,3);break;
        case "fuel": asset(5,1,1);drum(3,3);drum(4,3);crate(2,0);pallet(0,4);break;
        case "customs": room(1,1,1);crate(0,1);asset(52,4,3);break;
        case "freight": asset(1,1,2);pallet(0,1);crate(4,3);crate(3,3);break;
        case "depot": art("rack",1,1,14,3,1);art("rack",1,3,14,3,1);pallet(0,2);crate(4,4);break;
        case "dispatch": art("belt",0,2,12,3,1);art("locker",4,1);pallet(3,4);crate(0,0);break;
        case "aisle": art("shelf",1,1,14,1,3);art("shelf",3,1,14,1,3);pallet(2,4);crate(0,0);break;
        case "packing": art("rack",1,0,14,3,1);art("fork",2,3,7,2,1);pallet(1,2);pallet(1,3);crate(4,0);break;
        case "service": art("locker",0,0);art("locker",0,1);drum(0,3);drum(1,3);art("belt",2,1,12,3,1);break;
        case "bulk": art("rack",1,2,14,3,1);pallet(3,3);pallet(1,1);pallet(0,1);crate(4,4);break;
        case "slide":
          fill(0,0,5,5,"rubber");
          // Roofless, one-tile elevated platform plus a separate sloping chute.
          // The free western entrance is a real ladder; three remaining edges give half cover.
          art("slidePlatform",1,1,1);art("slideChute",2,1,12,2,1);
          reserve(ox,oy+1);ladders.push([ox+1,oy+1,ox,oy+1]);
          rails.push([ox+1,oy+1,1,0],[ox+1,oy+1,0,1],[ox+1,oy+1,0,-1]);
          bench(2,4);shrub(0,3);art("tree",4,0);break;
        case "swing": fill(1,0,3,4,"rubber");art("swing",1,1,12,3,1);bench(1,4);art("tree",0,0);shrub(4,3);break;
        case "wc": fill(0,1,5,3,"pave");art("wc",1,1,14,2,2);art("tree",4,1);shrub(0,3);bench(3,4);break;
        case "fountain": fill(0,0,5,5,"pave");art("fountain",1,1,12,2,2);art("tree",4,0);bench(1,4);shrub(4,3);break;
        case "orchard": art("tree",0,1);art("tree",3,1);art("tree",2,4);shrub(1,1);shrub(3,3);shrub(4,3);break;
        case "maze": for(const p of [[0,1],[1,1],[2,1],[2,2],[4,2],[4,3],[1,4]])shrub(p[0],p[1])
			art("tree",0,3);art("tree",4,0);break;
        case "picnic": art("tree",1,1);bench(2,1);bench(1,3);art("tree",4,3);shrub(0,4);break;
        case "garden": fill(2,0,1,5,"path");art("tree",0,0);art("tree",4,4)
			for(const y of [1,2,3]){shrub(1,y);shrub(3,y)};break;
        case "square": fill(0,0,5,5,"pave");art("kiosk",1,1,14,2,2);bench(1,4);art("tree",4,2);shrub(4,3);break;
        case "stage": fill(0,0,5,5,"pave");art("bandstand",1,1,1,3,2)
			ladders.push([ox+1,oy+2,ox+1,oy+3]); reserve(ox+1,oy+3); rails.push([ox+2,oy+2,0,1],[ox+2,oy+1,0,-1]); art("tree",4,1);shrub(0,3);break;
        case "walk": asset(7,1,2);pallet(0,0);pallet(4,4);art("locker",3,0);break;
      }
    }
    function light(i){
      const [x,y]=base.lights[i];
      if(clear(x,y)){busy.add(key(x,y));lights.push([x,y])}
    }
    if(!city){
      const xs=[1,pick([7,8]),14],ys=[1,pick([7,8]),14];
      let labels;
      if(area==="dock"){
        room(0,1,1);
        labels=["gantry","quay","customs","loading","berth","freight","fuel",pick(["gantry","quay","loading","fuel"])]
      }else if(area==="hall"){
        labels=["depot","dispatch","aisle","packing","bulk","service","walk",pick(["loading","walk","bulk"]),pick(["packing","aisle","depot"])];
        fill(0,0,n,n,"concrete")
      }else{
        labels=["stage","orchard","maze","garden","picnic","fountain",pick(["slide","swing"]),pick(["wc","square"]),pick(["orchard","picnic","square"])];
        fill(0,0,n,n,"grass")
      }
      const lane=area==="park"?"path":"lane";
      for(const x of [xs[1]-1,13])fill(x,0,1,n,lane);
      for(const y of [ys[1]-1,13])fill(0,y,n,1,lane);
      mix(labels);
      for(const y of ys)for(const x of xs){
        if(area==="dock"&&x===1&&y===1)continue;
        ox=x;oy=y;block(labels.pop())
      }
      ox=oy=0;
      for(const x of [xs[1]-1,13])for(const y of [pick([3,4]),pick([9,10,11]),pick([15,16])])
        if(clear(x,y)&&pick([0,1,2,3,4]))(area==="park"?shrub:area==="hall"?pallet:crate)(x,y);
      if(area==="dock")[0,1,4,5,6,7,9].forEach(light);
      if(area==="hall")for(const x of [0,19])for(const y of [3,10,16])art("column",x,y);
      if(area==="park")for(const x of [0,19])for(const y of [2,8,15])art("lamp",x,y,5)
    }else{
      each(18,15,3,3,reserve);reserve(16,9);reserve(16,10);
      room(4,16,8);
      let y=1;
      mix([0,1,2]).forEach((id,slot)=>{
        const d=base.buildings[id].d;
        if(slot===2)y=23-d;
        if(slot===1&&pick([0,1])){
          fill(1,y,6,d,"violet");blocks.push(["plaza",1,y]);
          art("neon",2,y+1,14,2,2);art("sign",5,y+1);bench(2,y+4);shrub(5,y+3);shrub(1,y+1)
        }else room(id,1,y);
        y+=d+pick([1,2])
      });
      const [a,b]=mix([3,5]);room(a,17,1);
      if(pick([0,1]))room(b,17,18);
      else{
        blocks.push(["nightmarket",17,18]);art("neon",17,19,14,2,2);art("sign",21,19);bench(19,22);shrub(22,21);crate(18,22)
      }
      base.lights.forEach((_,i)=>light(i));
      for(const x of [8,14]){
        const gap=pick([0,5,13,19]);
        for(const y of [0,5,13,19]){
          if(y!==gap)asset(pick([30,31,32]),x,y+pick([0,1]));
          else if(pick([0,1]))asset(38,x,y+1)
        }
      }
      for(const [x,y] of [[7,2],[7,7],[7,13],[7,18],[16,3],[16,19],[16,22],[5,16]])
        if(clear(x,y)&&!rooms.has(key(x,y)))pick([shrub,crate,crate,(a,b)=>art("sign",a,b)])(x,y)
    }
    if(invalid)continue;
    // Ground routes through real doors must reach every free cell, even without ladders.
    const queue=[[0,0]],seen=new Set([0]);
    for(const [x,y] of queue)for(const [dx,dy] of cardinal){
      const i=x+dx,j=y+dy,k=key(i,j),a=key(x,y);
      if(!inside(i,j)||seen.has(k)||busy.has(k))continue;
      if(rooms.get(k)!==rooms.get(a)&&!links.has(a*n*n+k))continue;
      seen.add(k);queue.push([i,j])
    }
    if(seen.size+busy.size!==n*n)continue;
    function place([x,y],enemy=false){
      const cells=[];
      for(let r=1;r<=5&&!cells.length;r++)each(x-r,y-r,2*r+1,2*r+1,(i,j)=>{
        if(!clear(i,j)||rooms.has(key(i,j)))return;
        if(enemy&&units.slice(0,4).some(([a,b])=>Math.hypot(i-a,j-b)<6))return;
        if(cardinal.some(([u,v])=>inside(i+u,j+v)&&(busy.has(key(i+u,j+v))||rooms.has(key(i+u,j+v)))))cells.push([i,j])
      });
      if(!cells.length){invalid=true;return [x,y]}
      const p=pick(cells);reserve(...p);return p
    }
    const supplies=[place([4,n-8]),place([n-7,7])];
    const anchors=city?[[2,16],[4,16],[6,17],[7,20],[7,8],[10,11],[15,18],[13,6],[17,7],[20,5],[21,12],[5,4]]:
      [[2,15],[4,16],[2,17],[5,18],[5,8],[10,12],[15,15],[11,4],[16,3],[16,8]];
    for(const a of anchors)units.push(place(a,units.length>=4));
    if(!invalid)return {...base,area,cargo,units,buildings,rails,ladders,lights,blocks,tiles,supplies,foes}
  }
  throw Error("Keine begehbare Karte für "+area+" / "+code)
}
