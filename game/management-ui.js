(() => {
  "use strict";

  const tabs=[['menu','菜单','dish'],['research','研究','research'],['staff','员工','staff'],['stock','食材','stock'],['decor','装修','decor']];
  const names={boar:'角猪肉',rabbit:'石壳兔肉',eel:'灯鳗',herb:'炭苔',bone:'兽骨',ore:'铁矿',horn:'完整兽角',bellShard:'裂钟铜片'};
  const foodFiles={ribs:'meal-ribs.png',stew:'meal-stew.png',eel:'meal-eel.png',chowder:'meal-chowder.png',drink:'meal-drink.svg',skewers:'meal-ribs.png',boneBroth:'meal-stew.png',infernoRibs:'meal-ribs.png',midnightChowder:'meal-chowder.png'};
  const itemFiles={boar:'boar-meat.svg',rabbit:'loot-rabbit.svg',eel:'loot-eel.svg'};
  const paths={
    dish:'<path d="M7 25 10 14 17 10V6h3v4l8 4 3 11ZM4 28h30l-4 5H8Z"/>',
    research:'<path d="M13 3h12v4h-3v9l10 14-3 5H8l-3-5 11-14V7h-3Zm3 19-6 8h17l-6-8Z"/>',
    staff:'<path d="m9 5 5 4 4-7 4 7 6-4-2 10-4 7h-8l-5-7ZM7 26l9-3 12 3 5 9H2Z"/>',
    stock:'<path d="m4 10 14-7 15 7v22L19 37 4 31Zm4 3v16l8 3V17Zm12 4v15l9-3V13Zm-6-7 5 3 8-3-9-4Z"/>',
    decor:'<path d="M16 2h6v5l9 7-4 20H11L7 14l9-7Zm-4 13 3 14h9l3-14Zm5 3 3-3 3 7-2 5h-4l-2-4Z"/>',
    coin:'<path d="m18 2 11 5 6 12-6 12-12 5L5 28 2 15 8 6Zm-1 8-3 15 5 1 5-13-3-3Zm0 4h3l-2 8h-2Z"/>',
    star:'<path d="m18 2 5 10 11 2-8 8 2 12-10-6-10 6 2-12-8-8 11-2Z"/>',
    lock:'<path d="M10 15V9l5-6h8l5 6v6h4v20H6V15Zm5 0h8v-5l-2-3h-4l-2 3Zm2 7v7h5v-7Z"/>',
    herb:'<path d="m19 35-2-13L6 24 2 15l12 2L8 4l9 5 3 9 6-14 8 4-8 12-5 3 2 12Z"/>',
    bone:'<path d="m9 2 8 2 2 6 9 13 6 2 3 7-5 6-7-3-2-6L9 15l-7-2L0 7l4-5Z"/>',
    ore:'<path d="m3 29 4-17L19 2l13 9 4 20-18 6Zm7-16 2 12 6 7 2-21Zm13-5 2 13 6 8-3-16Z"/>',
    horn:'<path d="m3 34 12-4 8-10 2-10-5-9 11 7 3 12-8 13-12 5Z"/>',
    shard:'<path d="m8 4 17-3 7 14-4 5 6 14-18 3-9-16 5-6Zm8 3 2 11 7 12-3-12 5-3-5-9Z"/>'
  };
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=value=>Math.max(0,Number.isFinite(Number(value))?Number(value):0);
  const icon=(name,extra='')=>`<svg class="management-icon ${extra}" viewBox="0 0 38 40" aria-hidden="true">${paths[name]||paths.stock}</svg>`;
  const money=value=>`${icon('coin')}<b>${Math.floor(num(value))}</b>`;
  function art(row){
    const raw=String(row.art||foodFiles[row.id]||'meal-ribs.png');
    const source=raw.startsWith('art/')?raw:'art/'+(raw.includes('.')?raw:raw+'.png');
    return `<img src="${esc(source)}" alt="${esc(row.name)}" draggable="false">`;
  }
  function itemArt(id){return itemFiles[id]?`<img src="art/${itemFiles[id]}" alt="" draggable="false">`:icon(id);}
  function control(label,command,id='',value='',allowed=true,extra='',title=''){
    return `<button type="button" class="management-action ${extra}" data-action="manage-do" data-command="${esc(command)}" data-id="${esc(id)}" data-value="${esc(value)}" ${allowed?'':'disabled'}${title?` title="${esc(title)}"`:''}>${label}</button>`;
  }
  function partList(parts,data,extra=''){
    const stock=new Map((data.supplies||[]).map(row=>[row.id,num(row.count)]));
    return `<div class="management-parts ${extra}">${Object.entries(parts||{}).map(([id,count])=>`<span data-enough="${stock.get(id)>=num(count)}">${itemArt(id)}<span>${esc(names[id]||id)}</span><b>${stock.get(id)||0}<i>/${num(count)}</i></b></span>`).join('')}</div>`;
  }
  function costBlock(cost,parts,data){return `<div class="management-cost"><span class="management-coin">${money(cost)}</span>${partList(parts,data)}</div>`;}
  function subtitle(title,text,aside=''){return `<div class="management-section-head"><div><h3>${title}</h3><p>${text}</p></div>${aside}</div>`;}
  function lockedTip(data){return data.locked?'<div class="management-lock-note">'+icon('lock')+'营业结束后可调整；库存仍可补货。</div>':'';}

  function menuPanel(data){
    const selected=(data.menu||[]).filter(row=>row.quantity>0||row.auto);
    const totals=selected.filter(row=>!row.auto).reduce((sum,row)=>sum+num(row.quantity),0),autoCount=selected.filter(row=>row.auto).length;
    const plan=data.menuPlan||{};
    const aside=`<div class="management-total"><b>${selected.length}</b><span>道上架</span>${totals?`<b>${totals}</b><span>份定量</span>`:''}${autoCount?`<b>${autoCount}</b><span>道按单制作</span>`:''}</div>`;
    return subtitle('今晚卖什么','按食材安排份数。自动补给会在接到订单时继续消耗实际库存。',aside)+lockedTip(data)+
      `<div class="management-menu-grid">${(data.menu||[]).map(row=>`<article class="management-dish" data-unlocked="${!!row.unlocked}" data-selected="${row.quantity>0||row.auto}">
        <div class="management-dish-art">${art(row)}${!row.unlocked?`<span class="management-dish-lock">${icon('lock')}尚未研究</span>`:''}<span class="management-level">配方 ${num(row.rank)} 级</span></div>
        <div class="management-dish-body"><h4>${esc(row.name)}</h4><div class="management-dish-meta"><span class="management-coin">${money(row.price)}</span><span>${row.station==='pot'?'汤灶':'煎炉'} · 可做 <b>${num(row.available)}</b> 份</span></div>
        ${partList(row.parts,data)}
        <div class="management-menu-controls"><div class="management-stepper" aria-label="${esc(row.name)}计划份数">${control('−','menu-quantity',row.id,-1,row.canDecrease,'management-step',`减少${row.name}份数`)}<strong>${num(row.quantity)}</strong>${control('＋','menu-quantity',row.id,1,row.canIncrease,'management-step',`增加${row.name}份数`)}</div>
        ${control(`${row.auto?'<span>✓</span>':'<span>＋</span>'} 自动补给`,'menu-auto',row.id,'',row.canAuto,`management-auto ${row.auto?'is-on':''}`,row.auto?'按订单消耗库存制作':'接单后按实际食材补做')}</div>
        <p class="management-dish-note">${row.prepared>0?`出餐台已有 ${num(row.prepared)} 份成品`:row.unlocked?(row.auto?'库存足够时按单制作。':row.quantity>0?'此菜会出现在今晚菜单中。':'增加份数或开启自动补给上架。'):'在研究页学会后即可上架。'}</p>
        </div></article>`).join('')}</div>`+
      `<div class="management-plan-note" data-valid="${plan.valid!==false}">${icon(plan.valid===false?'lock':'dish')}<span>${esc(plan.reason||(selected.length?'菜单已保存，开张时按此计划接单。':'还没有上架菜品。可先供应酒水，再补充菜单。'))}</span></div>`;
  }
  function researchPanel(data){
    return subtitle('把猎获变成招牌菜','学会新菜式，或投入食材改良现有配方。提升后的售价会直接用于营业。')+lockedTip(data)+
      `<div class="management-research-grid">${(data.research||data.menu||[]).map(row=>{
        const info=row.unlocked?(row.enhance||{}):(row.research||{});
        const can=row.unlocked?info.available:info.available;
        const next=info.nextRank??num(row.rank)+1;
        const mastered=row.unlocked&&num(row.rank)>=5;
        return `<article class="management-research-card" data-unlocked="${!!row.unlocked}"><div class="management-research-art">${art(row)}<span>${row.unlocked?`已掌握 · ${num(row.rank)} 级`:'新菜式'}</span></div>
          <div class="management-research-copy"><h4>${esc(row.name)}</h4><p>${mastered?'配方已达最高级':row.unlocked?`改良至 ${num(next)} 级`:`${row.station==='pot'?'炖煮':'烤制'}菜式 · 研究后加入菜单`}</p><div class="management-price-growth"><span>${row.unlocked?'当前售价':'学会后售价'}</span><b>${num(row.price)}</b>${row.unlocked&&!mastered?`<span>→</span><strong>${num(info.nextPrice??num(row.price)+3)}</strong>`:''}${icon('coin')}</div>
          ${costBlock(info.cost,info.parts,data)}
          <div class="management-card-bottom">${control(mastered?'已满级':row.unlocked?'改良配方':'研究菜式',row.unlocked?'enhance':'research',row.id,'',can&&!mastered,'management-primary')}<small>${esc(info.reason||(row.unlocked?'消耗后永久提升配方。':`需食堂 ${num(info.rank)||1} 级`))}</small></div>
          </div></article>`;
      }).join('')}</div>`;
  }

  function employeePortrait(row,index){
    if(row.id==='emberrunner'||row.id==='lanternkeeper'){
      const y=row.id==='emberrunner'?5:632;
      return `<svg viewBox="65 ${y} 195 305" role="img" aria-label="${esc(row.name)}"><image href="art/staff-v16-atlas.png" width="1254" height="1254"/></svg>`;
    }
    if(typeof row.portrait==='string'&&/^(art\/|.*\.png$|.*\.svg$)/.test(row.portrait))return `<img src="${esc(row.portrait.startsWith('art/')?row.portrait:'art/'+row.portrait)}" alt="${esc(row.name)}" draggable="false">`;
    const colors=[['#463344','#f0b756','#c08764'],['#76344b','#eeb97d','#c47b66'],['#3d5360','#e8cd8f','#778d8e'],['#796044','#e4be79','#d59b74']][index%4];
    return `<svg viewBox="0 0 160 170" aria-hidden="true"><path fill="#241723" d="M4 169 16 137 44 123 58 105 106 106 124 128 146 139 159 169Z"/><path fill="${colors[0]}" stroke="#130f1b" stroke-width="4" d="m26 166 7-31 30-16h39l28 21 6 26Z"/><path fill="${colors[1]}" d="m61 127 20 14 19-15 5 40H58Z"/><path fill="#e6d0a0" stroke="#241723" stroke-width="4" d="m45 63-13-36 21 7 14 19 23-4 21-20 20-2-13 39-7 14-63 2Z"/><path fill="${colors[2]}" stroke="#1b1320" stroke-width="4" d="m47 65 20-13 29 1 22 16-4 27-17 23-28 1-20-23Z"/><path fill="#211725" d="m49 68 18-17 28 2 18 11-19-4-16 10-13-4-16 14Z"/><path fill="#ffe5a4" d="m58 81 17 6-15 6Zm28 5 17-6-3 12-13 1Z"/><path fill="#2a1b25" d="m66 103 29-1-9 9-11 1Z"/><path fill="#f1d29e" d="m68 102 24-1-5 5H73Z"/><path fill="#d0a26d" d="m41 131 12-6 11 10-6 25-23 5Z"/></svg>`;
  }
  function staffPanel(data){
    const hired=(data.staff||[]).filter(row=>row.hired),kitchen=hired.filter(row=>row.assignment==='kitchen').length,service=hired.filter(row=>row.assignment==='service').length;
    const aside=`<div class="management-total"><b>${kitchen}/2</b><span>后厨</span><b>${service}/2</b><span>前厅</span></div>`;
    return subtitle('一起把这家店撑起来','员工的岗位、等级和技能会改变出餐、送餐、倒酒和清理效率。',aside)+lockedTip(data)+
      `<div class="management-payroll"><span>${icon('coin')}今晚工资 <b>${num(data.wages)}</b> 铜钱</span><span>${num(data.arrears)>0?`尚欠工资 <b>${num(data.arrears)}</b> 铜钱，欠薪员工暂停上岗。`:'工资在每晚结算时扣除。'} </span>${num(data.arrears)>0?control('补发工资','pay-wages','','',!data.locked&&num(data.coins)>=num(data.arrears),'management-primary'):''}</div>`+
      `<div class="management-staff-grid">${(data.staff||[]).map((row,index)=>`<article class="management-staff-card" data-hired="${!!row.hired}"><div class="management-staff-portrait">${employeePortrait(row,index)}<span>${row.hired?`Lv.${num(row.level)}`:'可招募'}</span></div><div class="management-staff-copy"><div class="management-staff-title"><h4>${esc(row.name)}</h4><span>${esc(row.title||row.role||'食堂帮手')}</span></div><p>${esc(row.description)}</p><strong class="management-skill">${esc(row.effectsText||'安排岗位后开始工作')}</strong>
      ${row.hired?`<div class="management-assignments" aria-label="${esc(row.name)}岗位">${[['kitchen','后厨'],['service','前厅'],['rest','休息']].map(([id,label])=>control(label,'assign',row.id,id,!data.locked&&!!row.assignments?.[id],row.assignment===id?'is-active':'',row.assignment===id?'当前岗位':`安排至${label}`)).join('')}</div><div class="management-staff-bottom"><span>每晚 <b>${num(row.wage)}</b> 铜钱</span>${control(num(row.level)>=5?'已满级':`培训 · ${num(row.trainCost)}`,'train',row.id,'',row.canTrain,'management-primary')}</div>${control('解雇','dismiss-staff',row.id,'',row.canDismiss,'management-text-button')}`:
      `<div class="management-staff-bottom"><span>每晚 <b>${num(row.wage)}</b> 铜钱</span>${control(`招募 · ${num(row.hireCost)}`,'hire',row.id,'',row.canHire,'management-primary')}</div>`}
      </div></article>`).join('')}</div>`;
  }

  function supplyCard(row,data){
    const price=num(row.buyPrice),cash=num(data.coins),locked=!row.purchasable;
    return `<article class="management-supply"><div class="management-supply-icon">${itemArt(row.id)}</div><div class="management-supply-copy"><h4>${esc(row.name||names[row.id])}</h4><span>${row.category==='food'?'厨房食材':'制作与研究材料'}</span></div><strong class="management-supply-count">${num(row.count)}<small>库存</small></strong>
      <div class="management-supply-market"><span>${locked?'出猎获取':`买入 ${price} / 卖出 ${num(row.sellPrice)} 铜钱`}</span><div>${control('买 1','stock-buy',row.id,1,row.canBuy,'',locked?'此材料需要狩猎获取':'买入一份')}${control('买 5','stock-buy',row.id,5,row.canBuy&&cash>=price*5,'',locked?'此材料需要狩猎获取':`共 ${price*5} 铜钱`)}${control('卖 1','stock-sell',row.id,1,row.canSell,'management-sell',`卖出得 ${num(row.sellPrice)} 铜钱`)}</div></div></article>`;
  }
  function stockPanel(data){
    const foods=(data.supplies||[]).filter(row=>row.category==='food'),materials=(data.supplies||[]).filter(row=>row.category!=='food');
    return subtitle('看看仓库里还剩什么','采购立即扣钱并入库，卖出立即扣除库存。菜单和研究共用这些食材。')+
      `<div class="management-stock-sections"><section><h4 class="management-category-heading">${icon('dish')}食材与香料</h4><div class="management-supply-grid">${foods.map(row=>supplyCard(row,data)).join('')}</div></section><section><h4 class="management-category-heading">${icon('stock')}狩猎材料</h4><div class="management-supply-grid">${materials.map(row=>supplyCard(row,data)).join('')}</div></section></div>`;
  }

  function furniture(row){
    const slot=String(row.slot||row.id||'');
    let item;
    if(/lantern|light|lamp/.test(slot))item='<path fill="#6d3341" d="M14 25h122v12H14Zm35 8h4v28h-4Zm54 0h4v28h-4Z"/><path fill="#231524" stroke="#dfb16f" stroke-width="3" d="m31 63 21-11 22 11-6 43H38Zm54 0 21-11 22 11-6 43H92Z"/><path fill="#efaa4e" d="m39 69 13-6 14 6-4 29H44Zm54 0 13-6 14 6-4 29H98Z"/><path fill="#ffe4a1" d="m47 88 5-15 7 16-2 10h-9Zm54 0 5-15 7 16-2 10h-9Z"/>';
    else if(/runner|cloth|table/.test(slot))item='<path fill="#712339" stroke="#20121e" stroke-width="3" d="m13 51 110-7 19 26-124 8Zm5 27h124v20H18Z"/><path fill="#b65d59" d="m20 54 101-6 9 14-103 9Z"/><path fill="#eed4a0" d="m66 49 23-2 10 20-2 40-12-9-13 9 1-38Z"/><path fill="#bd946f" d="m73 72 24-4v32l-11-7-10 8Z"/>';
    else if(/plant|flower|herb/.test(slot))item='<path fill="#ad6047" stroke="#281726" stroke-width="3" d="m38 78 77-4-7 41-56 3Z"/><path fill="#e1a36c" d="m44 78 30 3 32-5 4 10-62 3Z"/><path fill="#b99a4a" d="m75 84-4-30-25-2-12-19 25 4 16 18 4-27 17-19 12 9-23 26 2 20 25-22 16 6-20 22-23 7Z"/><path fill="#e6c66a" d="m73 59-18-15 17 6 10-16 2 24 17-3-17 16Z"/>';
    else item='<path fill="#773245" d="M27 23h100v12H27Zm12 10h6v21h-6Zm69 0h6v21h-6Z"/><path fill="#d69b5e" stroke="#281624" stroke-width="4" d="m25 55 106-4 6 52-105 6Z"/><path fill="#673345" d="m35 62 87-4 5 37-87 5Z"/><path fill="#f2c980" d="m63 76 12-11 12 9 3 12H61Zm-9 12h42v5H54Z"/>';
    return `<svg viewBox="0 0 156 140" aria-hidden="true"><path fill="#241723" d="M0 0h156v140H0Z"/><path fill="#3b2130" d="M0 140V97l156-30v73Z"/>${item}</svg>`;
  }
  function decorPanel(data){
    return subtitle('让食堂更像你的店','购买后可换装到场景。每件设施的经营效果会随装备生效。')+lockedTip(data)+
      `<div class="management-decor-grid">${(data.decor||[]).map(row=>`<article class="management-decor-card" data-equipped="${!!row.equipped}"><div class="management-decor-art">${furniture(row)}${row.equipped?'<span>使用中</span>':row.owned?'<span>已拥有</span>':''}</div><div class="management-decor-copy"><h4>${esc(row.name)}</h4><p>${esc(row.description)}</p><strong class="management-skill">${esc(row.effectsText)}</strong><div class="management-decor-bottom">${row.owned?'<span class="management-owned">永久设施</span>':`<span class="management-coin">${money(row.cost)}</span>`}${row.owned?control(row.equipped?'已装备':'换上这件','decor-equip',row.id,'',row.canEquip,'management-primary'):control('购买设施','decor-buy',row.id,'',row.canBuy,'management-primary')}</div></div></article>`).join('')}</div>`;
  }

  function render({tab='menu',data={},view='lobby',notice=''}={}){
    const selected=tabs.some(([id])=>id===tab)?tab:'menu';
    const contents={menu:menuPanel,research:researchPanel,staff:staffPanel,stock:stockPanel,decor:decorPanel};
    const progress=data.rankProgress||{},max=Math.max(1,num(progress.max));
    const rank=num(data.rank)||1;
    const rate=Math.min(100,num(progress.value)/max*100);
    const lock=data.locked??view==='service';
    const model={...data,locked:lock};
    return `<div class="modal-wrap management-wrap"><section class="management-shell" role="dialog" aria-modal="true" aria-label="${tabs.find(([id])=>id===selected)[1]}管理">
      <header class="management-header"><div class="management-brand"><span>暮钟食堂</span><h2>经营手册</h2></div><div class="management-standing">${icon('star')}<div><strong>${esc(data.rankName||`${rank} 级食堂`)}</strong><span>声望 ${num(data.reputation)}${data.nextReputation?` / ${num(data.nextReputation)}`:' · 最高等级'}</span><div class="management-rank-track"><i style="width:${rate}%"></i></div></div></div><div class="management-wallet">${money(data.coins)}<span>铜钱</span></div><button type="button" class="management-close" data-action="dismiss" aria-label="返回食堂">×</button></header>
      <nav class="management-tabs" aria-label="餐厅管理分类" role="tablist">${tabs.map(([id,label,glyph],index)=>`<button type="button" role="tab" aria-selected="${id===selected}" class="management-tab ${id===selected?'is-active':''}" data-action="manage-tab" data-id="${id}">${icon(glyph)}<span>${label}</span><kbd>${index+1}</kbd></button>`).join('')}</nav>
      <div class="management-notice" role="status"${notice?'':' hidden'}>${esc(notice)}</div>
      <div class="management-scroll" data-management-scroll tabindex="-1">${contents[selected](model)}</div>
      <footer class="management-footer"><span>${lock?'营业中 · 调整库存可立即生效':'营业前 · 改动自动保存到今晚的计划'}</span><span><kbd>Esc</kbd> 合上手册</span></footer>
    </section></div>`;
  }
  window.ManagementUI=Object.freeze({render});
})();
