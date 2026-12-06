(() => {
  "use strict";

  const itemArt={boar:"boar-meat.svg",rabbit:"loot-rabbit.svg",eel:"loot-eel.svg"};
  const slots=[["weapon","手持"],["head","头部"],["coat","护身"],["arms","双臂"],["boots","双脚"],["belt","腰部"]];
  const marks={herb:"bloom",bone:"bone",ore:"ore",horn:"horn",bellShard:"shard",
    cleaver:"blade",twin:"twin",skillet:"skillet",bellTwin:"twin",hornhelm:"helm",ashcoat:"coat",
    grip:"grip",greaves:"boots",forageBelt:"belt"};
  const closed=`<button type="button" class="field-close" data-action="dismiss" aria-label="关闭">×</button>`;
  const hunterBenefits=["初学猎人","每趟多带一瓶愈伤露","狩猎生命上限 +1","技能冷却缩短 10%","技能伤害 +1"];

  function growthPanel(progression){
    if(!progression)return "";
    const rank=Math.min(5,Math.max(1,Math.floor(Number(progression.rank))||1));
    const xp=Math.max(0,Math.floor(Number(progression.xp)||0));
    const base=Math.max(0,Number(progression.base)||0);
    const next=Number(progression.next);
    const advancing=rank<5&&Number.isFinite(next)&&next>base;
    const range=advancing?next-base:1;
    const progress=advancing?Math.max(0,Math.min(range,xp-base)):1;
    const goal=advancing?`下阶 · ${hunterBenefits[rank]}（还差 ${Math.max(0,next-xp)} 熟练度）`:"已达最高阶，猎人能力全部掌握。";
    return `<section class="hunter-progress" aria-label="猎人成长">
      <div class="hunter-progress-head"><b>猎人 ${rank} 阶</b><span>${xp}${advancing?` / ${next}`:""} 熟练度</span></div>
      <meter min="0" max="${range}" value="${progress}" aria-label="本阶狩猎熟练度"></meter>
      <p>${hunterBenefits[rank-1]}</p><small>${goal}</small>
    </section>`;
  }

  function icon(id){
    return itemArt[id]
      ? `<img class="field-item-icon" src="art/${itemArt[id]}" alt="">`
      : `<span class="field-item-icon field-mark" data-mark="${marks[id]||"empty"}" aria-hidden="true"></span>`;
  }
  function filled(stock,ingredients){
    return Object.keys(ingredients).filter(id=>(stock[id]||0)>0);
  }
  function packGrid(stock,ingredients){
    const ids=filled(stock,ingredients);
    const blanks=Array.from({length:Math.max(0,8-ids.length)},()=>'<div class="pack-cell empty" aria-hidden="true"></div>').join("");
    return `<div class="pack-grid">${ids.map(id=>`<div class="pack-cell" title="${ingredients[id]}">
      ${icon(id)}<span>${ingredients[id]}</span><strong>${stock[id]}</strong></div>`).join("")}${blanks}</div>`;
  }
  function spatialGrid(stock,ingredients,pick,note,canArrange){
    const layout=stock.packing;
    const status=note?`<p class="field-hint" role="status">${note}</p>`:"";
    if(!layout)return packGrid(stock,ingredients)+status;
    const {slots,width,height}=layout;
    const contents=new Map();
    for(const slot of slots)for(const cell of slot.cells)contents.set(cell,slot);
    const tiles=Array.from({length:width*height},(_,index)=>{
      const slot=contents.get(index);
      const anchor=slot?.cells[0];
      const touches=slot?[["above",index-width],["below",index+width],["left",index%width?index-1:-1],
        ["right",index%width<width-1?index+1:-1]].filter(([,adjacent])=>contents.get(adjacent)===slot).map(([side])=>side).join(" "):"";
      const label=slot?`${ingredients[slot.kind]} ×${slot.amount}`: `空格，第 ${Math.floor(index/width)+1} 行第 ${index%width+1} 列`;
      const content=index===anchor?`${icon(slot.kind)}<b>${slot.amount}</b>`:"";
      const attributes=slot?`data-kind="${slot.kind}" data-touch="${touches}" data-selected="${!pick?.fromGround&&pick?.id===slot.id}"`:"";
      return canArrange
        ? `<button type="button" class="pack-tile" ${attributes} title="${label}" aria-label="${label}" data-action="pack-cell" data-id="${index}" ${!slot&&!pick?"disabled":""}>${content}</button>`
        : `<div class="pack-tile" ${attributes} title="${label}" ${index===anchor?`role="img" aria-label="${label}"`:'aria-hidden="true"'}>${content}</div>`;
    });
    let controls="";
    if(canArrange&&pick){
      const kind=pick.fromGround?pick.kind:slots.find(slot=>slot.id===pick.id)?.kind;
      const shape=pick.fromGround?window.GearPacking.poseFor(kind,pick.turns):window.GearPacking.poseOf(layout,pick.id,pick.turns);
      if(kind&&shape){
        const preview=shape.map(([x,y])=>`<i style="--tile-col:${x+1};--tile-row:${y+1}"></i>`).join("");
        controls=`<div class="pack-controls"><span class="pack-ghost" aria-hidden="true">${preview}</span>
          <span>${ingredients[kind]} · 选格放下</span>
          <button type="button" class="field-button" data-action="pack-rotate">旋转 R</button>
          <button type="button" class="field-button" data-action="pack-cancel">放回</button></div>`;
      }
    }else if(canArrange&&slots.length){
      controls='<p class="field-hint">点物品拿起，再点目标格摆放。R 旋转。</p>';
    }
    return `<div class="pack-tile-grid" style="--pack-columns:${width}" aria-label="行囊格">${tiles.join("")}</div>${controls}${status}`;
  }
  function loadMeter(stock,ingredients,capacity){
    const used=stock.packing?.used??filled(stock,ingredients).reduce((count,id)=>count+stock[id],0);
    return `<div class="pack-load"><meter min="0" max="${capacity}" value="${Math.min(capacity,used)}" aria-label="行囊占用格数"></meter><strong>${used} / ${capacity}</strong></div>`;
  }
  function shell(title,extra,body,kind="",footer=""){
    return `<div class="modal-wrap field-wrap"><section class="field-shell ${kind}" role="dialog" aria-modal="true" aria-label="${title}">
      <header class="field-head"><h2>${title}</h2>${extra}${closed}</header>
      ${body}
      ${footer}
    </section></div>`;
  }
  function bag({definitions,gear,field,stock,ingredients,capacity,pick,note,canArrange,progression}){
    const primary=definitions[gear.equipped.weapon];
    const choices=gear.owned.map(id=>{
      const item=definitions[id];
      const active=gear.equipped[item.slot]===id;
      const action=active?(item.slot==="weapon"?"已装备":"卸下"):"装备";
      return `<div class="equip-entry" data-equipped="${active}">
        ${icon(id)}<div><b>${item.name}</b><small>${item.subtitle}</small></div>
        ${field?(active?'<span class="equipped-label">已装备</span>':""):`<button class="field-button" type="button" data-action="equip" data-id="${id}" ${active&&item.slot==="weapon"?"disabled":""}>${action}</button>`}
      </div>`;
    }).join("");
    const content=`<div class="field-columns">
      <article class="field-panel">
        ${growthPanel(progression)}
        <div class="pack-title"><h3>${field?"随身猎获":"食材与材料"}</h3>${field?loadMeter(stock,ingredients,capacity):""}</div>
        ${field?spatialGrid(stock,ingredients,pick,note,canArrange):packGrid(stock,ingredients)}
        <p class="field-hint">${field?`返店后自动入库。余下愈伤露 ${stock.tonic??stock.tonics??0} 瓶，合上行囊后按 F 喝。`:"食材在后厨使用，骨、矿和兽角可以用于打造。"} </p>
      </article>
      <article class="field-panel equip-panel">
        <h3>身上装备</h3>
        <div class="equip-slots">${slots.map(([slot,label])=>{
          const id=gear.equipped[slot];
          return `<div class="equip-slot" title="${id?definitions[id].name:label}">${icon(id)}
            <span>${id?definitions[id].name:label}</span></div>`;
        }).join("")}</div>
        <p class="field-hint">${primary.detail}</p>
        <div class="equip-list">${choices}</div>
      </article>
    </div>`;
    return shell("猎人行囊",'<span class="field-meta">I 合上</span>',content,"field-inventory");
  }
  function loot({items,stock,ingredients,capacity,note,pick,canArrange,canPlace}){
    const full=(stock.packing?.used??filled(stock,ingredients).reduce((sum,id)=>sum+stock[id],0))>=capacity;
    // A matching stack can still accept more units when every tile is occupied.
    const locked=full&&!stock.packing;
    const lootItems=items.map(item=>`<button type="button" class="pack-cell" data-action="loot-one" data-id="${item.id}" ${locked?"disabled":""}
      aria-pressed="${!!pick?.fromGround&&pick.id===item.id}"
      aria-label="${canPlace?"拿起":"收下"}${ingredients[item.kind]} ${item.amount} 份">
      ${icon(item.kind)}<span>${ingredients[item.kind]}</span><strong>${item.amount}</strong></button>`).join("");
    const instructions=!items.length?"地上的猎获已收完。":
      locked?"行囊装满了。":canPlace?"点左侧物品，再点行囊放下。按 R 旋转，按住 Option 可直接收下。":"点选要带走的东西。物品会自动叠放或旋转。";
    const content=`<div class="field-columns">
      <article class="field-panel loot-tray"><h3>地上的猎获</h3><div class="pack-grid">${lootItems}</div>
        <p class="field-hint">${instructions}</p>
      </article>
      <article class="field-panel"><div class="pack-title"><h3>我的行囊</h3>${loadMeter(stock,ingredients,capacity)}</div>${spatialGrid(stock,ingredients,pick,note,canArrange||canPlace)}</article>
    </div>`;
    const footer=`<footer class="field-foot"><button type="button" class="field-button" data-action="dismiss">合上</button>
      ${items.length?`<button type="button" class="field-button bright" data-action="loot-all" ${locked?"disabled":"data-focus"}>全部收下 <kbd>E</kbd></button>`:""}</footer>`;
    return shell("收取战利品","",content,"field-loot",footer);
  }
  function board({zones,selected,contracts,canVisit,ingredients}){
    const zone=zones[selected];
    const available=canVisit(selected);
    const points=[[21,54],[56,68],[81,32]];
    const targets=zones.map((entry,i)=>`<button type="button" class="hunt-contract hunt-map-marker" data-action="preview-zone"
      data-id="${i}" aria-pressed="${i===selected}" data-status="${contracts[i]?"done":canVisit(i)?"open":"locked"}"
      style="--map-x:${points[i][0]}%;--map-y:${points[i][1]}%">
      <span aria-hidden="true">${contracts[i]?"✓":"◆"}</span><b>${entry.name}</b></button>`).join("");
    const body=`<div class="field-board field-world-board">
      <nav class="hunt-world-map" aria-label="在猎区地图上选择委托">
        <img class="hunt-landscape" src="art/hunt-v12-overview.jpg" alt="">
        ${targets}
      </nav>
      <article class="hunt-brief">
        <img class="hunt-site-preview" src="art/${zone.plate}" alt="">
        <div class="hunt-summary"><div><h3>${zone.quarry}</h3><p class="hunt-location">${zone.name} · ${zone.place} · ${zone.weather}</p></div>
          ${contracts[selected]?'<span class="hunt-reward">已交付</span>':`<span class="hunt-reward">首猎赏钱 · ${zone.reward} 铜钱</span>`}</div>
        <p>${zone.description}</p>
        <ul class="hunt-finds" aria-label="可带回的猎获">${zone.finds.map(id=>`<li>${icon(id)}${ingredients[id]}</li>`).join("")}</ul>
      </article>
    </div>`;
    const footer=`<footer class="field-foot"><button type="button" class="field-button" data-action="dismiss">回食堂</button>
      <button type="button" class="field-button bright" data-action="travel" data-id="${selected}" ${available?"data-focus":"disabled"}>${available?"出发":`完成上一张委托或等到第 ${zone.day} 夜`}</button></footer>`;
    return shell("狩猎委托","",body,"field-hunts",footer);
  }
  function shop({definitions,gear,stock,ingredients,coins,canForge,supplies,progression}){
    const selections=Object.entries(definitions).filter(([,item])=>item.parts).map(([id,item])=>{
      const owned=gear.owned.includes(id);
      const active=gear.equipped[item.slot]===id;
      const costs=Object.entries(item.parts).map(([kind,count])=>`<span data-ready="${(stock[kind]||0)>=count}">
        ${icon(kind)}${ingredients[kind]} ${stock[kind]||0}/${count}</span>`).join("");
      const control=owned
        ? `<button type="button" class="field-button" data-action="equip" data-id="${id}" ${active&&item.slot==="weapon"?"disabled":""}>${active?(item.slot==="weapon"?"已装备":"卸下"):"装备"}</button>`
        : `<button type="button" class="field-button bright" data-action="forge" data-id="${id}" ${canForge(id)?"":"disabled"}>打造 · ${item.cost} 铜钱</button>`;
      return `<article class="gear-recipe">${icon(id)}<div><h3>${item.name}</h3><p>${item.detail}</p>
        ${!owned&&item.upgradeFrom?`<small class="forge-line">锻造路线 · ${definitions[item.upgradeFrom].name}</small>`:""}
        ${owned?"":`<div class="gear-costs">${costs}</div>`}</div>${control}</article>`;
    }).join("");
    const content=`<div class="workshop-grid">
      <div class="gear-recipes">${selections}</div>
      <article class="field-panel workshop-supplies">${growthPanel(progression)}<h3>修整与补货</h3>${supplies}</article>
    </div>`;
    return shell("钟楼工坊",`<span class="field-meta">${coins} 铜钱</span>`,content,"field-workshop");
  }
  window.Gear={bag,loot,board,shop};
})();
