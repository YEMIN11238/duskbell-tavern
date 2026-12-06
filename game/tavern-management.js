(() => {
  "use strict";

  const rankThresholds=[0,8,20,40,70];
  const rankNames=["初燃小店","熟客食堂","赤木名店","暮钟佳宴","荒野名厨"];
  const labels={boar:"角猪肉",rabbit:"石壳兔肉",eel:"灯鳗",herb:"炭苔",bone:"兽骨",ore:"铁矿",horn:"完整兽角",bellShard:"裂钟铜片"};
  const recipeDefinitions={
    ribs:{name:"香草烤肋排",ingredient:"boar",station:"grill",price:24,seconds:11,parts:{boar:1},art:"art/meal-ribs.png",base:true},
    stew:{name:"石壳兔炖汤",ingredient:"rabbit",station:"pot",price:21,seconds:15,parts:{rabbit:1},art:"art/meal-stew.png",base:true},
    eel:{name:"焦糖灯鳗",ingredient:"eel",station:"grill",price:32,seconds:9,parts:{eel:1},art:"art/meal-eel.png",research:{cost:20,parts:{herb:1},rank:2}},
    chowder:{name:"灯鳗奶汤",ingredient:"eel",station:"pot",price:29,seconds:13,parts:{eel:1},art:"art/meal-chowder.png",research:{cost:24,parts:{herb:2},rank:2}},
    skewers:{name:"炭苔烤肉串",ingredient:"boar",station:"grill",price:30,seconds:10,parts:{boar:1,herb:1},art:"art/meal-ribs.png",research:{cost:18,parts:{herb:1},rank:1}},
    boneBroth:{name:"白骨浓汤",ingredient:"rabbit",station:"pot",price:33,seconds:14,parts:{rabbit:1,bone:1},art:"art/meal-stew.png",research:{cost:24,parts:{bone:1},rank:1}},
    infernoRibs:{name:"焰角蜜烤肋排",ingredient:"boar",station:"grill",price:46,seconds:13,parts:{boar:1,horn:1},art:"art/meal-ribs.png",research:{cost:48,parts:{horn:1},rank:3}},
    midnightChowder:{name:"午夜灯鳗浓汤",ingredient:"eel",station:"pot",price:43,seconds:16,parts:{eel:1,herb:1},art:"art/meal-chowder.png",research:{cost:42,parts:{herb:2},rank:2}}
  };
  const staffDefinitions={
    coalimp:{name:"炭仔",title:"炉灵学徒",role:"cook",hireCost:0,wage:0,description:"住在灶里的小炉灵。免费照看一座炉子，训练后出菜更快。",color:"#bd6545",sprite:"coalimp"},
    ashcook:{name:"灰角",title:"灰烬掌勺",role:"cook",hireCost:28,wage:5,description:"擅长同时照看汤灶和煎炉。到后厨上岗后增加一个制作位。",color:"#dc9c67",sprite:"ashcook"},
    emberrunner:{name:"小烬",title:"赤火跑堂",role:"server",hireCost:24,wage:4,description:"自动接单、传菜和清理桌面，训练后服务更快。",color:"#ca6959",sprite:"emberrunner"},
    lanternkeeper:{name:"灯盏",title:"提灯酒侍",role:"bartender",hireCost:32,wage:5,description:"擅长倒酒，也会帮忙传菜。上岗后可自动处理酒水单。",color:"#c8b66b",sprite:"lanternkeeper"}
  };
  const supplyDefinitions={
    boar:{name:labels.boar,buyPrice:11,sellPrice:4,category:"food",art:"art/boar-meat.svg"},
    rabbit:{name:labels.rabbit,buyPrice:9,sellPrice:3,category:"food",art:"art/loot-rabbit.svg"},
    eel:{name:labels.eel,buyPrice:15,sellPrice:6,category:"food",art:"art/loot-eel.svg"},
    herb:{name:labels.herb,buyPrice:5,sellPrice:2,category:"food"},
    bone:{name:labels.bone,buyPrice:7,sellPrice:2,category:"material"},
    ore:{name:labels.ore,buyPrice:10,sellPrice:3,category:"material"},
    horn:{name:labels.horn,buyPrice:null,sellPrice:8,category:"material"},
    bellShard:{name:labels.bellShard,buyPrice:null,sellPrice:12,category:"material"}
  };
  const decorDefinitions={
    lantern:{name:"暮金提灯",slot:"lantern",cost:20,description:"暖光留住晚归的客人。所有客人的耐心增加 6 秒。",effects:{patienceBonus:6},effectsText:"顾客耐心 +6 秒",color:"#f3c36f"},
    runner:{name:"赤纹桌旗",slot:"runner",cost:24,description:"把吧台收拾得更体面。每份成功上桌的料理增加 1 铜钱小费。",effects:{tipBonus:1},effectsText:"每单小费 +1 铜钱",color:"#d3a276"},
    sign:{name:"响铃招牌",slot:"sign",cost:30,description:"让路过的人听见开饭的铃声。普通夜增加一位顾客。",effects:{customerBonus:1},effectsText:"每晚客人 +1",color:"#d4aa59"},
    planter:{name:"炭苔盆景",slot:"planter",cost:18,description:"吸收炉边浮灰。操作失误的火险降低 20%，回温时间缩短 20%。",effects:{coolingMultiplier:.8,reheatMultiplier:.8},effectsText:"火险 −20% · 回温时间 −20%",color:"#8f9e61"}
  };
  const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
  const count=value=>Number.isFinite(Number(value))?Math.max(0,Math.floor(Number(value))):0;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const has=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);
  const round=value=>Math.round(value*1000)/1000;
  const freezeCatalog=catalog=>{
    for(const value of Object.values(catalog))if(isRecord(value))freezeCatalog(value);
    return Object.freeze(catalog);
  };
  const recipesFor=recipes=>recipes||recipeDefinitions;
  const recipeIds=recipes=>Object.keys(recipesFor(recipes)).filter(id=>recipesFor(recipes)[id]?.ingredient||recipeDefinitions[id]?.ingredient);
  const rankOf=state=>rankThresholds.reduce((rank,threshold,index)=>count(state.reputation)>=threshold?index+1:rank,1);
  const fail=message=>({ok:false,changed:false,message});
  const okay=(message,extra={})=>({ok:true,changed:true,message,...extra});

  function ensure(state,recipes){
    if(!isRecord(state.stock))state.stock={};
    for(const id of Object.keys(labels))state.stock[id]=count(state.stock[id]);
    state.coins=count(state.coins);
    if(!isRecord(state.recipeRanks))state.recipeRanks={};
    const ids=recipeIds(recipes);
    if(!isRecord(state.restaurant))state.restaurant={};
    const restaurant=state.restaurant;
    const hadMenu=isRecord(restaurant.menu);
    restaurant.version=1;
    const unlocked=Array.isArray(restaurant.unlocked)?restaurant.unlocked.filter(id=>ids.includes(id)):[];
    for(const id of ["ribs","stew"])if(ids.includes(id))unlocked.push(id);
    if(count(state.day)>=4||state.stock.eel>0||state.eelRecipes===true){
      for(const id of ["eel","chowder"])if(ids.includes(id))unlocked.push(id);
    }
    for(const meal of [...(Array.isArray(state.prepared)?state.prepared:[]),...(Array.isArray(state.shift?.meals)?state.shift.meals:[])]){
      if(ids.includes(meal?.recipe))unlocked.push(meal.recipe);
    }
    for(const id of ids){
      const level=clamp(count(state.recipeRanks[id]),0,5);
      state.recipeRanks[id]=level;
      if(level>0)unlocked.push(id);
    }
    restaurant.unlocked=[...new Set(unlocked)];
    if(!hadMenu)restaurant.menu={};
    for(const id of ids){
      if(!isRecord(restaurant.menu[id])){
        const defaultSelected=!hadMenu&&["ribs","stew"].includes(id);
        restaurant.menu[id]={quantity:defaultSelected?2:0,auto:defaultSelected};
      }else{
        restaurant.menu[id].quantity=clamp(count(restaurant.menu[id].quantity),0,20);
        restaurant.menu[id].auto=restaurant.menu[id].auto===true&&restaurant.menu[id].quantity>0;
      }
    }
    if(!isRecord(restaurant.staff))restaurant.staff={};
    for(const [id,definition] of Object.entries(staffDefinitions)){
      const old=isRecord(restaurant.staff[id])?restaurant.staff[id]:{};
      const hired=id==="coalimp"||old.hired===true;
      const assignment=hired&&["kitchen","service","rest"].includes(old.assignment)?old.assignment:id==="coalimp"?"kitchen":"rest";
      restaurant.staff[id]={hired,level:clamp(count(old.level)||1,1,5),assignment:
        assignment==="kitchen"&&definition.role!=="cook"||assignment==="service"&&definition.role==="cook"?"rest":assignment};
    }
    for(const assignment of ["kitchen","service"]){
      let used=0;
      for(const employee of Object.values(restaurant.staff))if(employee.hired&&employee.assignment===assignment&&++used>2)employee.assignment="rest";
    }
    if(!isRecord(restaurant.decor))restaurant.decor={};
    restaurant.decor.owned=Array.isArray(restaurant.decor.owned)?[...new Set(restaurant.decor.owned.filter(id=>has(decorDefinitions,id)))]:[];
    restaurant.decor.equipped=Array.isArray(restaurant.decor.equipped)?[...new Set(restaurant.decor.equipped.filter(id=>restaurant.decor.owned.includes(id)))]:[];
    restaurant.arrears=count(restaurant.arrears);
    if(!isRecord(restaurant.settlements))restaurant.settlements={};
    if(!isRecord(restaurant.lastSettlement))restaurant.lastSettlement=null;
    if(!isRecord(restaurant.spending))restaurant.spending={staff:0,research:0,supplies:0,decor:0};
    for(const category of ["staff","research","supplies","decor"])restaurant.spending[category]=count(restaurant.spending[category]);
    return restaurant;
  }

  function isUnlocked(state,id,recipes){return ensure(state,recipes).unlocked.includes(id);}

  function costFor(id,recipes){
    const recipe=recipesFor(recipes)[id]||recipeDefinitions[id];
    if(!recipe?.ingredient)return {};
    const source=isRecord(recipe.parts)?recipe.parts:recipeDefinitions[id]?.parts||{[recipe.ingredient]:1};
    return Object.fromEntries(Object.entries(source).filter(([kind,amount])=>has(labels,kind)&&count(amount)>0).map(([kind,amount])=>[kind,count(amount)]));
  }

  function preparedPortions(state,id){
    const meals=state.phase==="service"?state.shift?.meals:state.prepared;
    return (Array.isArray(meals)?meals:[]).filter(meal=>meal?.recipe===id).length;
  }

  function availablePortions(state,id,recipes){
    const parts=Object.entries(costFor(id,recipes));
    if(!parts.length)return 0;
    return Math.min(...parts.map(([kind,amount])=>Math.floor(count(state.stock?.[kind])/amount)))+preparedPortions(state,id);
  }

  function price(state,id,recipes){
    const recipe=recipesFor(recipes)[id]||recipeDefinitions[id];
    return count(recipe?.price)+clamp(count(state.recipeRanks?.[id]),0,5)*3;
  }

  function menuPlan(state,recipes){
    const restaurant=ensure(state,recipes),required={},lines=[];
    for(const id of recipeIds(recipes)){
      const entry=restaurant.menu[id],prepared=preparedPortions(state,id),parts=costFor(id,recipes);
      const unlocked=restaurant.unlocked.includes(id),selected=unlocked&&entry.quantity>0;
      const needed=selected?(entry.auto?1:entry.quantity):0;
      const rawNeeded=Math.max(0,needed-prepared);
      if(selected)for(const [kind,amount] of Object.entries(parts))required[kind]=(required[kind]||0)+amount*rawNeeded;
      lines.push({id,recipe:id,name:(recipesFor(recipes)[id]||recipeDefinitions[id]).name,quantity:entry.quantity,auto:entry.auto,
        prepared,available:availablePortions(state,id,recipes),rawNeeded,parts,selected,unlocked});
    }
    const shortages=Object.entries(required).filter(([id,quantity])=>count(state.stock[id])<quantity).map(([id,quantity])=>({id,name:labels[id],required:quantity,available:count(state.stock[id]),missing:quantity-count(state.stock[id])}));
    const total=lines.filter(line=>line.selected).reduce((sum,line)=>sum+(line.auto?1:line.quantity),0);
    return {valid:shortages.length===0,reason:shortages.length?"食材不足，"+shortages.map(item=>item.name+"还差 "+item.missing+" 份").join("、"):total?"菜单已就绪，开张后按实际订单消耗库存。":"未安排菜品，今晚仅供应酒水。",lines,total,required,shortages};
  }

  function canAfford(state,cost,parts={}){
    return count(state.coins)>=cost&&Object.entries(parts).every(([id,quantity])=>count(state.stock[id])>=quantity);
  }
  function spend(state,cost,parts={},category){
    state.coins-=cost;
    for(const [id,quantity] of Object.entries(parts))state.stock[id]-=quantity;
    if(category)state.restaurant.spending[category]+=cost;
  }
  function researchInfo(state,id,recipes){
    const restaurant=ensure(state,recipes),definition=recipeDefinitions[id];
    const spec=definition?.research||{cost:0,parts:{},rank:1};
    let reason="";
    if(restaurant.unlocked.includes(id))reason="已经掌握这道菜。";
    else if(state.phase==="service")reason="打烊后才能研究新菜。";
    else if(rankOf(state)<spec.rank)reason="需要餐厅 "+spec.rank+" 级。";
    else if(!canAfford(state,spec.cost,spec.parts))reason="铜钱或研究材料不足。";
    return {...spec,available:!reason,reason};
  }
  function enhanceInfo(state,id,recipes){
    const restaurant=ensure(state,recipes),level=clamp(count(state.recipeRanks[id]),0,5),recipe=recipesFor(recipes)[id]||recipeDefinitions[id];
    const cost=10+level*8,parts={[recipe?.ingredient||"boar"]:1+Math.floor(level/2),herb:1};
    let reason="";
    if(!restaurant.unlocked.includes(id))reason="先研究这道菜。";
    else if(state.phase==="service")reason="打烊后才能改良配方。";
    else if(level>=5)reason="配方已经满级。";
    else if(!canAfford(state,cost,parts))reason="铜钱或改良材料不足。";
    return {cost,parts,available:!reason,reason,nextRank:Math.min(5,level+1),nextPrice:count(recipe?.price)+Math.min(5,level+1)*3};
  }

  function staffWage(id,employee){
    const definition=staffDefinitions[id];
    return definition.wage===0?0:definition.wage+(clamp(count(employee.level)||1,1,5)-1)*2;
  }
  function effects(state){
    const restaurant=ensure(state),active=Object.entries(restaurant.staff).filter(([id,employee])=>employee.hired&&employee.assignment!=="rest"&&(id==="coalimp"||restaurant.arrears===0));
    const cooks=active.filter(([,employee])=>employee.assignment==="kitchen");
    const servers=active.filter(([,employee])=>employee.assignment==="service");
    const cookFactors=cooks.map(([id,employee])=>(id==="coalimp"?1:.84)-(employee.level-1)*.045);
    const result={cookMultiplier:cookFactors.length?round(cookFactors.reduce((sum,value)=>sum+value,0)/cookFactors.length):1,
      cookSlots:Math.min(2,cooks.length),serviceInterval:servers.length?round(Math.max(2.4,Math.min(...servers.map(([id,employee])=>(id==="emberrunner"?6:7.5)-(employee.level-1)*.55)))/Math.min(1.5,servers.length)):null,
      cleanMultiplier:servers.length?round(Math.max(.45,.9-Math.max(...servers.map(([,employee])=>employee.level))*.055)):1,
      autoDrink:servers.some(([id])=>staffDefinitions[id].role==="bartender"),
      tipBonus:servers.reduce((sum,[id,employee])=>sum+Number(id==="lanternkeeper")+Math.floor((employee.level-1)/2),0),
      patienceBonus:0,customerBonus:0,reheatMultiplier:1,coolingMultiplier:1,
      activeStaff:active.map(([id])=>id),decor:[...restaurant.decor.equipped]};
    for(const id of restaurant.decor.equipped){
      for(const [key,value] of Object.entries(decorDefinitions[id].effects)){
        if(key.endsWith("Multiplier"))result[key]*=value;
        else result[key]+=value;
      }
    }
    result.cookMultiplier=round(result.cookMultiplier);
    return result;
  }

  function wageTotal(state){
    const restaurant=ensure(state);
    return Object.entries(restaurant.staff).reduce((total,[id,employee])=>total+(employee.hired&&employee.assignment!=="rest"&&(id==="coalimp"||restaurant.arrears===0)?staffWage(id,employee):0),0);
  }

  function perform(state,action,id,value,recipes){
    const restaurant=ensure(state,recipes),catalog=recipesFor(recipes),service=state.phase==="service";
    const editable=["menu-quantity","menu-auto","research","enhance","hire","train","assign","dismiss-staff","decor-buy","decor-equip"];
    if(service&&editable.includes(action))return fail("正在营业，打烊后才能调整这项安排。");
    if(action==="menu-quantity"){
      if(!restaurant.unlocked.includes(id)||!restaurant.menu[id])return fail("先研究这道菜。");
      const delta=Number(value);
      if(!Number.isInteger(delta)||delta===0||Math.abs(delta)>20)return fail("请选择有效的备餐份数。");
      const entry=restaurant.menu[id],old={...entry},next=clamp(entry.quantity+delta,0,20);
      if(next===entry.quantity)return fail("份数已经达到范围上限。");
      entry.quantity=next;if(!next)entry.auto=false;
      const plan=menuPlan(state,recipes);
      if(delta>0&&!plan.valid){restaurant.menu[id]=old;return fail(plan.reason);}
      return okay(next?catalog[id].name+"已安排 "+next+" 份"+(entry.auto?"，用完自动续供。":"。"):catalog[id].name+"已从今晚菜单移除。");
    }
    if(action==="menu-auto"){
      if(!restaurant.unlocked.includes(id)||!restaurant.menu[id])return fail("先研究这道菜。");
      const entry=restaurant.menu[id],old={...entry};
      entry.auto=!entry.auto;if(entry.auto&&!entry.quantity)entry.quantity=1;
      const plan=menuPlan(state,recipes);
      if(!plan.valid){restaurant.menu[id]=old;return fail(plan.reason);}
      return okay(catalog[id].name+(entry.auto?"已开启自动续供，食材用尽后停止。":"已改为限量供应。"));
    }
    if(action==="research"){
      if(!has(catalog,id)||!catalog[id].ingredient||!recipeDefinitions[id]?.research)return fail("没有这项研究。");
      const info=researchInfo(state,id,recipes);if(!info.available)return fail(info.reason);
      spend(state,info.cost,info.parts,"research");restaurant.unlocked.push(id);
      return okay("掌握了 "+catalog[id].name+"，可以加入今晚菜单。");
    }
    if(action==="enhance"){
      if(!has(catalog,id)||!catalog[id].ingredient)return fail("这道菜不能改良。");
      const info=enhanceInfo(state,id,recipes);if(!info.available)return fail(info.reason);
      spend(state,info.cost,info.parts,"research");state.recipeRanks[id]=info.nextRank;
      return okay(catalog[id].name+"提升至 "+info.nextRank+" 级，售价提高至 "+info.nextPrice+" 铜钱。");
    }
    if(["hire","train","assign","dismiss-staff"].includes(action)){
      const definition=staffDefinitions[id],employee=restaurant.staff[id];
      if(!definition||!employee)return fail("找不到这位员工。");
      if(action==="hire"){
        if(employee.hired)return fail("这位员工已经加入食堂。");
        if(state.coins<definition.hireCost)return fail("招聘费用不足。");
        spend(state,definition.hireCost,{},"staff");employee.hired=true;
        const desired=definition.role==="cook"?"kitchen":"service";
        employee.assignment=Object.values(restaurant.staff).filter(other=>other.hired&&other.assignment===desired).length<2?desired:"rest";
        return okay(definition.name+"加入食堂"+(employee.assignment==="rest"?"，请安排岗位。":"，已到岗位上等候。"));
      }
      if(!employee.hired)return fail("先招募这位员工。");
      if(action==="train"){
        if(employee.level>=5)return fail("这位员工已经满级。");
        const cost=12+employee.level*8;
        if(state.coins<cost)return fail("培训费用不足。");
        spend(state,cost,{},"staff");employee.level++;
        return okay(definition.name+"升至 "+employee.level+" 级，能力和日薪已更新。");
      }
      if(action==="dismiss-staff"){
        if(id==="coalimp")return fail("炭仔住在灶里，可以安排休息。");
        employee.hired=false;employee.assignment="rest";
        return okay(definition.name+"离开了食堂，之后仍可重新招募。");
      }
      if(!["kitchen","service","rest"].includes(value))return fail("请选择有效岗位。");
      if(value==="kitchen"&&definition.role!=="cook"||value==="service"&&definition.role==="cook")return fail("这位员工不擅长这个岗位。");
      if(employee.assignment===value)return fail("已经在这个岗位。");
      if(value!=="rest"&&Object.values(restaurant.staff).filter(other=>other!==employee&&other.hired&&other.assignment===value).length>=2)return fail("这个岗位已经满员。");
      employee.assignment=value;
      return okay(definition.name+"已安排到"+({kitchen:"后厨",service:"前厅",rest:"休息区"})[value]+"。");
    }
    if(action==="pay-wages"){
      if(!restaurant.arrears)return fail("目前没有欠薪。");
      if(state.coins<restaurant.arrears)return fail("还差 "+(restaurant.arrears-state.coins)+" 铜钱才能结清。");
      const amount=restaurant.arrears;spend(state,amount,{},"staff");restaurant.arrears=0;
      return okay("已结清 "+amount+" 铜钱欠薪，员工恢复工作。");
    }
    if(action==="stock-buy"||action==="stock-sell"){
      const definition=supplyDefinitions[id];
      const quantity=value===undefined?1:Number(value);
      if(!definition||!Number.isInteger(quantity)||quantity<1||quantity>99)return fail("请选择有效的物品和数量。");
      if(action==="stock-buy"){
        if(!Number.isFinite(definition.buyPrice))return fail("稀有猎获需要亲自出猎取得。");
        const cost=definition.buyPrice*quantity;
        if(state.coins<cost)return fail("补货费用不足。");
        spend(state,cost,{},"supplies");state.stock[id]+=quantity;
        return okay("补入 "+definition.name+" ×"+quantity+"，花费 "+cost+" 铜钱。");
      }
      if(service)return fail("营业中不能出售已安排的食材。");
      if(state.stock[id]<quantity)return fail("仓库数量不足。");
      state.stock[id]-=quantity;state.coins+=definition.sellPrice*quantity;
      return okay("出售 "+definition.name+" ×"+quantity+"，收入 "+definition.sellPrice*quantity+" 铜钱。");
    }
    if(action==="decor-buy"||action==="decor-equip"){
      const definition=decorDefinitions[id];if(!definition)return fail("找不到这件装修。");
      const owned=restaurant.decor.owned.includes(id);
      if(action==="decor-buy"){
        if(owned)return fail("已经拥有这件装修。");
        if(state.coins<definition.cost)return fail("装修费用不足。");
        spend(state,definition.cost,{},"decor");restaurant.decor.owned.push(id);restaurant.decor.equipped.push(id);
        return okay(definition.name+"已购入并布置，效果已经生效。");
      }
      if(!owned)return fail("先购入这件装修。");
      if(restaurant.decor.equipped.includes(id)){
        restaurant.decor.equipped=restaurant.decor.equipped.filter(other=>other!==id);
        return okay(definition.name+"已收起，对应效果暂停。");
      }
      restaurant.decor.equipped.push(id);
      return okay(definition.name+"已重新布置。");
    }
    return fail("这项操作暂时无法进行。");
  }

  function settleNight(state,summary={}){
    const restaurant=ensure(state),day=Math.max(1,count(summary.day)||count(state.day)||1),key=String(day);
    if(isRecord(restaurant.settlements[key]))return {...restaurant.settlements[key],duplicate:true};
    const wages=wageTotal(state),oldArrears=restaurant.arrears;
    const paid=Math.min(state.coins,wages);
    state.coins-=paid;
    restaurant.arrears+=wages-paid;
    restaurant.spending.staff+=paid;
    const earned=count(summary.earned),damage=count(summary.damage);
    const result={day,served:count(summary.served),missed:count(summary.missed),earned,damage,wages,paid,
      arrears:restaurant.arrears,previousArrears:oldArrears,net:earned-damage-wages,coins:state.coins};
    restaurant.settlements[key]=result;restaurant.lastSettlement=result;
    return {...result,duplicate:false};
  }

  function snapshot(state,recipes){
    const restaurant=ensure(state,recipes),catalog=recipesFor(recipes),locked=state.phase==="service",plan=menuPlan(state,recipes),rank=rankOf(state);
    const currentThreshold=rankThresholds[rank-1],nextReputation=rankThresholds[rank]??null;
    const menu=plan.lines.map(line=>{
      const id=line.id,definition=catalog[id]||recipeDefinitions[id],research=researchInfo(state,id,recipes),enhance=enhanceInfo(state,id,recipes);
      let canIncrease=false,canAuto=false;
      if(!locked&&line.unlocked){
        const entry=restaurant.menu[id],original={...entry};
        if(entry.quantity<20){entry.quantity++;canIncrease=menuPlan(state,recipes).valid;}
        Object.assign(entry,original);
        entry.auto=!entry.auto;if(entry.auto&&!entry.quantity)entry.quantity=1;
        canAuto=menuPlan(state,recipes).valid;
        Object.assign(entry,original);
      }
      return {...line,name:definition.name,art:recipeDefinitions[id]?.art||"art/meal-ribs.png",station:definition.station,
        description:definition.description||"以当天猎获烹制的食堂料理。",price:price(state,id,recipes),rank:count(state.recipeRanks[id]),
        canIncrease,canDecrease:!locked&&line.quantity>0,canAuto,research,enhance,nextPrice:enhance.nextPrice};
    });
    const staff=Object.entries(staffDefinitions).map(([id,definition])=>{
      const employee=restaurant.staff[id],trainCost=12+employee.level*8;
      const role=definition.role;
      const allowed=assignment=>!locked&&employee.hired&&(assignment==="rest"||assignment==="kitchen"&&role==="cook"||assignment==="service"&&role!=="cook")&&
        (assignment===employee.assignment||assignment==="rest"||Object.values(restaurant.staff).filter(other=>other!==employee&&other.hired&&other.assignment===assignment).length<2);
      const effectsText=role==="cook"?"制作耗时 −"+Math.round((1-(id==="coalimp"?1:.84)+(employee.level-1)*.045)*100)+"%":
        role==="bartender"?"自动倒酒 · 小费 +"+(1+Math.floor((employee.level-1)/2)):"自动接单／传菜／清理 · 服务间隔 "+round(Math.max(2.4,6-(employee.level-1)*.55))+" 秒";
      return {id,...definition,...employee,portrait:null,wage:staffWage(id,employee),trainCost,canHire:!locked&&!employee.hired&&state.coins>=definition.hireCost,
        canTrain:!locked&&employee.hired&&employee.level<5&&state.coins>=trainCost,canDismiss:!locked&&employee.hired&&id!=="coalimp",
        assignments:{kitchen:allowed("kitchen"),service:allowed("service"),rest:allowed("rest")},effectsText,
        paused:employee.hired&&employee.assignment!=="rest"&&id!=="coalimp"&&restaurant.arrears>0};
    });
    const supplies=Object.entries(supplyDefinitions).map(([id,definition])=>({id,...definition,count:count(state.stock[id]),purchasable:Number.isFinite(definition.buyPrice),canBuy:Number.isFinite(definition.buyPrice)&&state.coins>=definition.buyPrice,canSell:!locked&&state.stock[id]>0}));
    const decor=Object.entries(decorDefinitions).map(([id,definition])=>({id,...definition,owned:restaurant.decor.owned.includes(id),equipped:restaurant.decor.equipped.includes(id),
      canBuy:!locked&&!restaurant.decor.owned.includes(id)&&state.coins>=definition.cost,canEquip:!locked&&restaurant.decor.owned.includes(id)}));
    return {coins:state.coins,rank,rankName:rankNames[rank-1],reputation:count(state.reputation),baseReputation:currentThreshold,nextReputation,
      rankProgress:{value:nextReputation===null?1:Math.max(0,count(state.reputation)-currentThreshold),max:nextReputation===null?1:nextReputation-currentThreshold},
      arrears:restaurant.arrears,wages:wageTotal(state),locked,menu,research:menu,staff,supplies,decor,effects:effects(state),menuPlan:plan,lastSettlement:restaurant.lastSettlement};
  }

  window.TavernManagement=Object.freeze({
    version:1,ensure,snapshot,perform,effects,settleNight,isUnlocked,costFor,availablePortions,menuPlan,price,wageTotal,
    recipeDefinitions:freezeCatalog(recipeDefinitions),staffDefinitions:freezeCatalog(staffDefinitions),supplyDefinitions:freezeCatalog(supplyDefinitions),decorDefinitions:freezeCatalog(decorDefinitions),
    setQuantity:(state,id,delta,recipes)=>perform(state,"menu-quantity",id,delta,recipes),
    toggleAuto:(state,id,recipes)=>perform(state,"menu-auto",id,undefined,recipes),
    researchRecipe:(state,id,recipes)=>perform(state,"research",id,undefined,recipes),
    enhanceRecipe:(state,id,recipes)=>perform(state,"enhance",id,undefined,recipes)
  });
})();
