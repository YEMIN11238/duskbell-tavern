"use strict";

const game = document.querySelector("#game");
const saveKey = "duskbell-save-v1";
const settingsKey = "duskbell-settings-v1";
const ingredients = {
  boar:"角猪肉",rabbit:"石壳兔肉",eel:"灯鳗",herb:"炭苔",
  bone:"兽骨",ore:"铁矿",horn:"完整兽角",bellShard:"裂钟铜片"
};
const foodArt = {ribs:"meal-ribs",stew:"meal-stew",eel:"meal-eel",chowder:"meal-chowder",drink:"meal-drink",skewers:"meal-ribs",boneBroth:"meal-stew",infernoRibs:"meal-ribs",midnightChowder:"meal-chowder"};
const recipes = {
  ribs:{name:"香草烤肋排",ingredient:"boar",station:"grill",seconds:11,price:24,icon:"◆",description:"在炉面上移动肋排，把两面都烤成金黄。"},
  stew:{name:"石壳兔炖汤",ingredient:"rabbit",station:"pot",seconds:15,price:21,icon:"✦",description:"顺着冒泡的节奏搅汤，起锅铃响后盛碗。"},
  eel:{name:"焦糖灯鳗",ingredient:"eel",station:"grill",seconds:9,price:32,icon:"✧",description:"移动鳗肉控制火力，煎到两面金黄再装盘。"},
  chowder:{name:"灯鳗奶汤",ingredient:"eel",station:"pot",seconds:13,price:29,icon:"✦",description:"让灯鳗在奶汤里滚开，踩着冒泡的节奏搅匀。"}
};
for(const [id,definition] of Object.entries(window.TavernManagement.recipeDefinitions)){
  recipes[id]={...definition,...recipes[id]};
}
Object.assign(recipes.skewers,{visual:"ribs",description:"将角猪肉和炭苔切配成串，在煎炉烤出焦香。"});
Object.assign(recipes.boneBroth,{visual:"stew",description:"以兽骨熬底，加入石壳兔肉慢煮。"});
Object.assign(recipes.infernoRibs,{visual:"ribs",description:"用焰角调味蜜汁，控制火候烤制肋排。"});
Object.assign(recipes.midnightChowder,{visual:"chowder",description:"灯鳗与炭苔同煮，搅匀浓汤后装盘。"});
recipes.drink={name:"暮麦酒",price:12};
const patrons = [
  {name:"守钟人",portrait:"order-painted-scene",note:"别放辣。暮钟今晚响得太迟了。",served:"正好。今晚的钟还有人听。"},
  {name:"羊角工匠",portrait:"customer-demons",note:"我刚修好两段栈桥，得来一份顶饱的。",served:"吃完再回去干活。"},
  {name:"飞蛾信使",portrait:"customer-demons",note:"快一点就好，我还有封信要送。",served:"这一晚总算有件好事。"},
  {name:"披斗篷的旅客",portrait:"traveler-painted-scene",note:"我只想吃点热的。",served:"能借你的灯再坐一会儿吗？"}
];
const zones = [
  {name:"赤木峡谷",day:1,quarry:"铁鬃角猪",place:"旧栈桥以北",weather:"林风吹落赤叶",plate:"hunt-v12-ravine.jpg",
    description:"从旧栈桥进林，循蹄印追踪角猪。继续向东可穿过断脊台地，探索更远的红盐谷。",
    finds:["boar","rabbit","herb","ore","horn"],reward:18},
  {name:"提灯雾沼",day:4,quarry:"灯冠鳗",place:"灯鳗浅滩",weather:"低雾漫过水面",plate:"hunt-v12-marsh.jpg",
    description:"进浅滩寻找灯冠鳗。看清水纹再闪避，等它扑出水面。",
    finds:["eel","rabbit","herb","horn"],reward:24},
  {name:"失声钟场",day:8,quarry:"独眼钟壳妖",place:"钟楼中庭",weather:"石柱间偶有回声",plate:"hunt-v12-bell.jpg",
    description:"深入钟楼中庭。见守卫举钟时拉开距离，躲过震波再靠近。",
    finds:["rabbit","bone","bellShard","horn"],reward:32}
];
const gearDefs = {
  cleaver:{slot:"weapon",name:"粗铁厨刀",subtitle:"均衡 · 旋风斩",
    detail:"三刀起手稳当。Q 扫向四周，适合被围住时腾出空位。"},
  twin:{slot:"weapon",name:"炭纹双短刀",subtitle:"快攻 · 十字突斩",
    detail:"普攻起手更快，Q 向前冲出两道短刃，适合追击和穿过怪群。",upgradeFrom:"cleaver",cost:26,parts:{ore:1,horn:1}},
  skillet:{slot:"weapon",name:"铸铁煎锅",subtitle:"重击 · 架锅反击",
    detail:"攻击更重。Q 架锅，挡住来袭后立即反击。",upgradeFrom:"cleaver",cost:34,parts:{ore:2,bone:1}},
  bellTwin:{slot:"weapon",name:"回响双短刀",subtitle:"十字突斩 · 伤害 +1",
    detail:"用钟壳铜片重锻双短刀，十字突斩的伤害提高 1。",upgradeFrom:"twin",cost:48,parts:{bellShard:1,ore:1}},
  hornhelm:{slot:"head",name:"角骨护盔",subtitle:"护头 · 每趟抵挡一击",
    detail:"每趟狩猎抵消一次原本会命中的攻击。",cost:18,parts:{horn:1,bone:1}},
  ashcoat:{slot:"coat",name:"灰烬猎装",subtitle:"护身 · 多一格生命",
    detail:"狩猎时多一格生命。",cost:24,parts:{herb:2,bone:1}},
  grip:{slot:"arms",name:"炉钳护手",subtitle:"双臂 · 延长重击范围",
    detail:"R 重击的范围向前延长。",cost:16,parts:{ore:1,bone:1}},
  greaves:{slot:"boots",name:"沼步短靴",subtitle:"双脚 · 闪避回复更快",
    detail:"闪避冷却缩短到 0.60 秒。",cost:18,parts:{herb:2,bone:1}},
  forageBelt:{slot:"belt",name:"采集腰包",subtitle:"腰部 · 扩容并多带一瓶",
    detail:"行囊从 18 格扩到 24 格，每趟多带一瓶愈伤露。",cost:20,parts:{herb:1,bone:2}}
};
const bagCapacity = 18;
const stationDefs = [
  {id:"grill",name:"煎炉"}, {id:"pot",name:"汤灶"}, {id:"spare",name:"公共小炉"}
];
let state = loadSave();
let placeholderState=!state;
let settings = readJSON(settingsKey) || {mute:false};
settings.audio={...(window.GameAudio?.defaults||{master:.82,music:.68,effects:.88,ambience:.4}),...settings.audio};
window.GameAudio?.init(settings);
let view = state?.phase === "service" ? "service" : "lobby";
let modal = null;
let huntCleanup = null;
let notice = "";

let selectedZone = 0;
let room = null;
let roomLocation = state?.roomLocation === "kitchen" ? "kitchen" : "hall";
let cooking = null;
let recipePage = 0;
let renderedOverlay;
let renderedModal;
let fieldInventory = {};
let arrangeFieldPack;
const kitchenEffects={};
let gameHUD=null,gameHUDHost=null;
let frontMode=null,frontController=null,practiceMode=false,practiceBackup=null;
let lastTutorialMarkup="";

function readJSON(key){
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return null; }
}
function loadSave(){
  const record = readJSON(saveKey);
  return record?.version === 1 ? record : null;
}
function prepareProgress(){
  state.stock ??= {};
  for(const id of Object.keys(ingredients))state.stock[id] ??= 0;
  state.hunterXP=Math.max(0,Math.floor(Number(state.hunterXP)||0));
  state.prepared??=[];
  window.TavernManagement.ensure(state,recipes);
  window.GameTutorial?.ensure(state);
  window.ServiceVerdict?.ensure(state);
  window.ServicePressure?.ensureKitchen(state);
  window.TavernStory?.ensure(state);
  const saved=state.gear;
  const owned=Array.isArray(saved?.owned)?saved.owned.filter(id=>Object.hasOwn(gearDefs,id)):[];
  state.gear={owned:[...new Set(["cleaver",...owned])],
    equipped:{weapon:"cleaver",head:null,coat:null,arms:null,boots:null,belt:null}};
  for(const slot of Object.keys(state.gear.equipped)){
    const id=saved?.equipped?.[slot];
    if(state.gear.owned.includes(id)&&gearDefs[id].slot===slot)state.gear.equipped[slot]=id;
  }
  state.contracts=Array.isArray(state.contracts)?zones.map((_,i)=>state.contracts[i]===true):zones.map(()=>false);
}
function canVisit(index){
  const zone=zones[index];
  return !!zone&&(state.day>=zone.day||state.contracts[index-1]===true);
}
const hunterRanks=[0,10,28,54,88];
function hunterRank(){return hunterRanks.reduce((rank,xp,index)=>state.hunterXP>=xp?index+1:rank,1)}
function hunterProgress(){
  const rank=hunterRank(),next=hunterRanks[rank];
  return {rank,xp:state.hunterXP,next,base:hunterRanks[rank-1],
    benefits:["初学猎人","每趟多带一瓶愈伤露","狩猎生命上限 +1","技能冷却缩短 10%","技能伤害 +1"][rank-1]};
}
function tavernRank(){return [0,8,20,40,70].reduce((rank,required,index)=>state.reputation>=required?index+1:rank,1)}
function canForge(id){
  if(!Object.hasOwn(gearDefs,id))return false;
  const gear=gearDefs[id];
  return gear.parts&&!state.gear.owned.includes(id)&&state.coins>=gear.cost&&
    (!gear.upgradeFrom||state.gear.owned.includes(gear.upgradeFrom))&&
    Object.entries(gear.parts).every(([kind,cost])=>state.stock[kind]>=cost);
}
function fieldCapacity(){
  return fieldInventory.capacity||(state.gear.equipped.belt==="forageBelt"?24:bagCapacity);
}
function forge(id){
  if(view!=="lobby"||modal?.kind!=="shop"||!canForge(id))return;
  const gear=gearDefs[id];
  for(const [kind,quantity] of Object.entries(gear.parts))state.stock[kind]-=quantity;
  state.coins-=gear.cost;
  state.gear.owned.push(id);
  const slot=gear.slot;
  const worn=state.gear.equipped[slot];
  if(!worn||slot==="weapon"&&worn==="cleaver")state.gear.equipped[slot]=id;
  notice=gear.name+" 已打造"+(state.gear.equipped[slot]===id?"并装备":"，按 I 更换装备")+"。";
  persist();
  render();
  sound("serve");
}
function equip(id){
  if(view==="hunt"||!["bag","shop"].includes(modal?.kind)||!state.gear.owned.includes(id))return;
  const gear=gearDefs[id];
  const equipped=state.gear.equipped[gear.slot];
  if(equipped===id&&gear.slot==="weapon")return;
  state.gear.equipped[gear.slot]=equipped===id?null:id;
  persist();render();
}
function persist(){
  try {
    if (state&&!practiceMode&&!placeholderState) localStorage.setItem(saveKey, JSON.stringify(state));
    localStorage.setItem(settingsKey,JSON.stringify(settings));
  } catch {}
}
function newGame(options={}){
  placeholderState=options.save===false;
  state={version:1,day:1,coins:20,stock:{boar:1,rabbit:2,eel:0,bone:0,ore:0},prepared:[],huntBosses:0,flow:2,zone:0,weapon:0,stove:0,
    reputation:0,regulars:[0,0,0,0],totalServed:0,finished:false,phase:"lobby",shift:null,last:null};
  prepareProgress();
  notice="走到后门去打猎。WASD 移动，E 互动。";
  selectedZone=0;
  fieldInventory={};
  arrangeFieldPack=null;
  if(roomLocation!=="hall"){room?.destroy();room=null;roomLocation="hall";}
  modal=null;
  view="lobby";
  if(options.save!==false)persist();
  render();
}
function sound(kind="tap"){
  const names={tap:"uiTap",cut:"chop",cook:"sizzle",turn:"flip",ready:"cookReady",serve:"serve",warn:"warn",bell:"bell"};
  window.GameAudio?.sfx(names[kind]||kind);
}
function tutorialEvent(name,details={}){
  if(!window.GameTutorial||!state||frontMode)return;
  const result=window.GameTutorial.event(state,name,details);
  if(result.changed&&(name!=="move"||result.advanced))persist();
  if(result.advanced||result.complete)renderTutorial();
}
function renderTutorial(){
  if(!window.GameTutorial)return;
  let host=document.getElementById("tutorial-root");
  if(!host){host=document.createElement("div");host.id="tutorial-root";game.append(host);}
  const markup=frontMode||modal||cooking?"":window.GameTutorial?.render(state)||"";
  if(host.innerHTML!==markup)host.innerHTML=markup;
}
function clearFront(){
  frontController?.destroy();frontController=null;frontMode=null;
  document.getElementById("front-root")?.remove();
  const overlay=document.getElementById("overlay");if(overlay){overlay.style.zIndex="";overlay.innerHTML="";}
  for(const element of game.children)element.inert=false;
  renderedOverlay=undefined;renderedModal=undefined;
  window.GameAudio?.setPaused(!!modal);
}
function frontHost(){
  let host=document.getElementById("front-root");
  if(!host){host=document.createElement("div");host.id="front-root";game.append(host);}
  for(const element of game.children)if(!["front-root","overlay"].includes(element.id))element.inert=true;
  return host;
}
function renderFrontModal(){
  frontController?.setScreen?.(modal?"suspended":"title");
  let overlay=document.getElementById("overlay");
  if(!overlay){overlay=document.createElement("div");overlay.id="overlay";game.append(overlay);}
  overlay.style.position="relative";overlay.style.zIndex="110";
  const html=renderModal();if(overlay.innerHTML!==html)overlay.innerHTML=html;
  renderedOverlay=overlay;renderedModal=html;
  window.GameAudio?.setPaused(!!modal);renderTutorial();
}
function playCinematic(kind,onDone){
  if(!window.GameFront){onDone?.();return;}
  clearFront();frontMode="cinematic";
  if(room)room.update(roomSnapshot());renderTutorial();
  let completed=false;
  const done=()=>{if(completed)return;completed=true;clearFront();onDone?.();};
  frontController=window.GameFront.play(frontHost(),{kind,onComplete:done,onSkip:done,muted:settings.mute});
}
function transitionOnce(kind){
  if(!window.GameFront||frontMode)return;
  state.cinematics??=[];if(state.cinematics.includes(kind))return;
  state.cinematics.push(kind);persist();playCinematic(kind,render);
}
function enterGameFromTitle(){
  clearFront();modal=state.pendingNightResult&&state.last?.verdict?{kind:"night-results",result:state.last.verdict}:null;view=state.phase==="service"?"service":"lobby";
  window.GameAudio?.setPaused(false);render();game.querySelector("#room-root canvas")?.focus();
}
function playStoryOpening(){
  playCinematic("opening",()=>{
    state.introSeen=true;persist();enterGameFromTitle();
  });
}
function beginStory({practice=false}={}){
  if(practice){
    practiceBackup={state:JSON.parse(JSON.stringify(state)),roomLocation,selectedZone,placeholderState};practiceMode=true;
  }
  clearFront();room?.destroy();room=null;modal=null;
  newGame();state.storyStarted=true;state.introSeen=false;
  window.GameTutorial?.start(state,{practice});
  notice="炉火还没熄。先沿吧台走一段，再去后厨备第一道菜。";
  persist();playStoryOpening();
}
function requestNewStory(){
  if(loadSave()){modal={kind:"reset"};renderFrontModal();focusModal();}
  else beginStory();
}
function finishPractice(){
  if(!practiceMode)return;
  huntCleanup?.();huntCleanup=null;cooking?.widget?.destroy();cooking=null;room?.destroy();room=null;
  clearFront();const backup=practiceBackup;practiceMode=false;practiceBackup=null;
  state=backup.state;roomLocation=backup.roomLocation;selectedZone=backup.selectedZone;
  placeholderState=backup.placeholderState;
  view=state.phase==="service"?"service":"lobby";modal=null;showTitle();
}
function showTitle(){
  if(practiceMode){finishPractice();return;}
  clearFront();modal=null;frontMode="title";
  room?.destroy();room=null;
  window.GameAudio?.setScene("hall");window.GameAudio?.setPaused(false);renderTutorial();
  frontController=window.GameFront.mount(frontHost(),{
    hasSave:!!loadSave(),saveInfo:{day:state.day,coins:state.coins,room:roomLocation,version:"0.18.0"},
    onContinue:()=>{if(loadSave()){if(state.storyStarted&&!state.introSeen)playStoryOpening();else enterGameFromTitle();}},
    onNew:requestNewStory,onTutorial:()=>beginStory({practice:true}),
    onSettings:()=>{modal={kind:"audio"};renderFrontModal();focusModal();},
    onQuit:()=>{persist();if(window.webkit?.messageHandlers?.gameApp)window.webkit.messageHandlers.gameApp.postMessage("quit");else{modal={kind:"web-exit"};renderFrontModal();}}
  });
}
function returnToTitle(){
  if(practiceMode){finishPractice();return;}
  huntCleanup?.();huntCleanup=null;room?.destroy();room=null;
  view=state.phase==="service"?"service":"lobby";modal=null;persist();showTitle();
}
function soundSettings(){
  const labels={master:"总音量",music:"背景音乐",effects:"动作与打击音效",ambience:"环境声音"};
  return `<h2>声音设置</h2><p class="muted">音乐随餐厅、后厨、猎场和战斗切换。音量设置会自动保存。</p>
    <div class="audio-sliders">${Object.entries(labels).map(([id,label])=>`<label class="audio-slider"><span>${label}</span><input type="range" min="0" max="100" value="${Math.round(settings.audio[id]*100)}" data-audio-volume="${id}" aria-label="${label}"><output>${Math.round(settings.audio[id]*100)}%</output></label>`).join("")}</div>
    <div class="row">${button(settings.mute?"开启声音":"全部静音","mute","","ghost")}${button("试听挥刀与命中","audio-preview","combat","ghost")}${button("试听厨房","audio-preview","kitchen","ghost")}${button("返回游戏","dismiss","","primary")}</div>
    <details class="audio-credits"><summary>配乐与音效来源</summary><p>配乐 RandomMind：King’s Feast、Market Day、Rising Moon、Battle。刀具、脚步和碰撞音效 Kenney。素材按 CC0 授权使用，原作与处理信息保存在游戏的 audio 目录。</p></details>`;
}
function button(label,action,id="",style="",disabled=false){
  return `<button type="button" class="button ${style}" data-action="${action}" data-id="${id}" ${disabled?"disabled":""}>${label}</button>`;
}
const kitchenLimit=8;
const lateNight=()=>state.day===12 && !state.finished;
const requirements=()=>lateNight()?4:window.GameTutorial?.snapshot(state).active&&state.day===1?1:0;
function mealRecipes(){return Object.entries(recipes).filter(([,r])=>r.ingredient)}
function recipeRank(id){
  const rank=Number(state.recipeRanks?.[id]);
  return Number.isInteger(rank)?Math.max(0,Math.min(5,rank)):0;
}
function dishPrice(id){return recipes[id].price+recipeRank(id)*3}
function familiarRecipe(id){return window.TavernManagement.isUnlocked(state,id,recipes)}
function managementEffects(){return window.TavernManagement.effects(state)}
function serviceStaff(){
  const effects=managementEffects();
  return window.TavernManagement.snapshot(state,recipes).staff.filter(worker=>
    worker.assignment==="service"&&effects.activeStaff.includes(worker.id));
}
function managementData(){return window.TavernManagement.snapshot(state,recipes)}
function managementSummary(){
  const data=managementData(),selected=data.menu.filter(row=>row.selected),shift=state.shift;
  return {rank:data.rank,rankName:data.rankName,reputation:data.reputation,nextReputation:data.nextReputation,
    baseReputation:[0,8,20,40,70][data.rank-1],menuCount:selected.length,
    plannedPortions:selected.reduce((sum,row)=>sum+row.quantity,0),autoMenuCount:selected.filter(row=>row.auto).length,
    researchAvailable:data.research.filter(row=>row.research.available).length,staffActive:data.effects.activeStaff.length,
    staffWages:data.wages,arrears:data.arrears,stockCount:Object.values(state.stock).reduce((sum,n)=>sum+n,0),
    decorCount:data.decor.filter(row=>row.owned).length,salesTonight:shift?.earnings||0,
    netLastNight:state.last?.net??data.lastSettlement?.net,
    kitchenJobs:shift?window.RestaurantOperations.jobs(shift).map(job=>({recipeName:recipes[job.recipe].name,
      remaining:Math.max(0,job.at-shift.seconds),total:job.at-job.startedAt})):[]};
}
function openManagement(tab="menu"){
  if(cooking||view==="hunt")return;
  if(!["menu","research","staff","stock","decor"].includes(tab))return;
  modal={kind:"management",tab,note:""};sound("uiOpen");render();focusModal();
}
function canPrepareRecipe(id){
  const r=recipes[id],shift=view==="service"?state.shift:null;
  return !!r?.ingredient&&roomLocation==="kitchen"&&view!=="hunt"&&familiarRecipe(id)&&
    !shift?.finalNight&&!shift?.held&&window.RestaurantOperations.canMake(state,id,recipes)&&kitchenMeals().length<kitchenLimit;
}
function improveRecipe(id){
  if(view!=="lobby"||roomLocation!=="kitchen"||modal?.kind!=="recipes")return;
  const result=window.TavernManagement.perform(state,"enhance",id,undefined,recipes);
  notice=result.message;if(result.changed){persist();sound("ready");}render();
}
function tavernConversation(){return view==="lobby"?window.TavernStory?.conversation(state):null}
function travelerWaiting(){return !!tavernConversation()}
function continueBanter(){
  if(modal?.kind!=="banter")return;
  const dialogue=modal.story;
  if(!dialogue){dismissModal();return;}
  if(modal.line>=dialogue.lines.length-1){
    window.TavernStory.complete(state,dialogue.id);
    notice=window.TavernStory.objective(state);
    persist();dismissModal();return;
  }
  modal.line++;
  render();focusModal();
}
function queueOrder(tickets,recipe,arrives,closing=false){
  const id=tickets.length;
  const patience=managementEffects().patienceBonus+Math.max(recipe==="drink"?36:46,(recipe==="drink"?47:60)-Math.floor((state.day-1)/3)*2);
  tickets.push({id,recipe,patron:(id+state.day-1)%patrons.length,
    closing,status:"waiting",time:patience,patience,arrives,servedQuality:null});
}
function dinnerMenu(){
  return window.TavernManagement.menuPlan(state,recipes).lines.filter(line=>line.selected).map(line=>line.id);
}
function dinnerOrders(tickets,menu){
  const raw={...state.stock},ready={},quotas=state.restaurant.menu;
  for(const meal of state.prepared)ready[meal.recipe]=(ready[meal.recipe]||0)+1;
  const allocated={};
  const count=Math.min(10,4+Math.min(4,tavernRank()-1)+managementEffects().customerBonus);
  let course=0;
  for(let index=0;index<count;index++){
    const choices=menu.filter(id=>{
      if(!quotas[id].auto&&(allocated[id]||0)>=quotas[id].quantity)return false;
      return ready[id]>0||Object.entries(window.TavernManagement.costFor(id,recipes)).every(([kind,n])=>raw[kind]>=n);
    });
    const drink=index%3===1||!choices.length;
    const recipe=drink?"drink":choices[(course++ + state.day-1)%choices.length];
    if(!drink){
      allocated[recipe]=(allocated[recipe]||0)+1;
      if(ready[recipe]>0)ready[recipe]--;
      else for(const [kind,n] of Object.entries(window.TavernManagement.costFor(recipe,recipes)))raw[kind]-=n;
    }
    queueOrder(tickets,recipe,index*10);
  }
}
function makeShift(){
  const meals=state.prepared.map(meal=>({...meal,warmUntil:35}));
  const count=meals.length;
  const finalNight=lateNight();
  const tickets=[];
  const menu=dinnerMenu();
  if(finalNight){
    meals.forEach((meal,index)=>{
      if(index>0 && index%2===1 && index<count-2)queueOrder(tickets,"drink",tickets.length*9);
      queueOrder(tickets,meal.recipe,tickets.length*9,index>=count-2);
    });
  }else if(window.GameTutorial?.snapshot(state).active&&state.day===1&&state.prepared.length){
    queueOrder(tickets,state.prepared[0].recipe,0);tickets[0].patience=150;tickets[0].time=150;
  }else dinnerOrders(tickets,menu);
  const closing=tickets.filter(ticket=>ticket.closing);
  closing.forEach((ticket,i)=>{ticket.patron=i});
  return {tickets,meals,menu,seconds:0,reheat:null,served:0,earnings:0,held:null,finalNight,messes:[],cleanup:null,damage:0,autoCook:null,kitchenJobs:[],staffTasks:[],staffPositions:{},staffAvailableAt:{},
    openedWithoutFood:count===0,broken:false,ending:false};
}
function beginService(){
  if(state.prepared.length<requirements())return;
  const plan=window.TavernManagement.menuPlan(state,recipes);
  if(!lateNight()&&!plan.valid){modal={kind:"management",tab:"menu",note:plan.reason};render();focusModal();return;}
  state.shift=makeShift();state.prepared=[];state.phase="service";view="service";
  notice="开门了。接单后从出餐台取菜，酒水到酒桶现倒。";
  tutorialEvent("service-open");updateArrivals();sound("bell");persist();render();transitionOnce("first-service");
}
function rejectInteraction(id,message=notice){
  room?.feedback?.(id,message);
  sound("warn");
}
const openOrder=t=>["waiting","arriving","offered","active"].includes(t.status);
function guestPresent(ticket){
  return ["arriving","offered","active"].includes(ticket.status)||
    (["served","missed"].includes(ticket.status)&&ticket.presence!=="gone");
}
function guestDuration(index,phase){
  return window.Room.guestDuration?.(index)?.[phase]||(phase==="arriving"?5:4);
}
function advanceGuests(s){
  let changed=false;
  for(const ticket of s.tickets){
    const age=s.seconds-(ticket.stageAt??s.seconds);
    if(ticket.status==="arriving"&&age>=ticket.duration){
      ticket.status="offered";
      ticket.presence="seated";
      ticket.stageAt=s.seconds;
      ticket.time=ticket.patience??(ticket.recipe==="drink"?47:60);
      changed=true;
    }else if(ticket.presence==="eating"&&age>=ticket.duration){
      ticket.presence="leaving";
      ticket.stageAt=s.seconds;
      ticket.duration=guestDuration(ticket.seat,"leaving");
      changed=true;
    }else if(ticket.presence==="leaving"&&age>=ticket.duration){
      ticket.presence="gone";
      changed=true;
    }
  }
  return changed;
}
function updateArrivals(){
  const s=state.shift;
  let changed=advanceGuests(s);
  const releasesFinal=!s.tickets.some(t=>!t.closing&&openOrder(t));
  if (s.finalNight && !s.broken && (s.seconds>=35 || releasesFinal)){
    s.broken=true;
    notice="主炉停火了。最后的菜要借公共小炉回温。";
    sound("warn");changed=true;
  }
  const occupied = new Set([...s.tickets.filter(guestPresent).map(t=>t.seat),...(s.messes||[]).map(mess=>mess.seat)]);
  let entering=s.tickets.some(t=>t.status==="arriving");
  for(const ticket of s.tickets){
    if(entering||ticket.status!=="waiting" || ticket.arrives>s.seconds || (ticket.closing && !(releasesFinal&&s.broken)))continue;
    const seat=[0,1,2,3].find(index=>!occupied.has(index));
    if(seat===undefined)break;
    ticket.seat=seat;
    ticket.status="arriving";
    ticket.presence="arriving";
    ticket.stageAt=s.seconds;
    ticket.duration=guestDuration(seat,"arriving");
    ticket.time=ticket.patience??(ticket.recipe==="drink"?47:60);
    occupied.add(seat);
    entering=true;
    changed=true;
  }
  if(s.finalNight && releasesFinal && !s.ending){
    s.ending=true;notice="挂上打烊牌。今晚还有两位熟客在等。";sound("bell");changed=true;
  }
  return changed;
}
function orderBy(id){return state.shift.tickets.find(t=>t.id===Number(id))}
function kitchenMeals(){
  return view==="service"?state.shift.meals:state.prepared;
}
function updateKitchenService(s){
  return window.RestaurantOperations.updateKitchen(state,recipes,{effects:managementEffects(),kitchenLimit,cooking,
    notice:text=>notice=text,sound});
}
function updateStaffService(){
  return window.RestaurantOperations.updateStaff(state,recipes,{effects:managementEffects(),staff:serviceStaff(),
    point:id=>window.Room.servicePoint(id),notice:text=>notice=text,sound,deliver:deliverMeal,guestPresent});
}
function cancelManualPrep(){
  if(!state.manualPrep)return;
  window.RestaurantOperations.refund(state,state.manualPrep.parts);state.manualPrep=null;
}
function prepareMeal(recipe,station=recipes[recipe]?.station){
  if(view!=="lobby"&&view!=="service"||cooking)return;
  const r=recipes[recipe],shift=view==="service"?state.shift:null,meals=kitchenMeals();
  if(!r?.ingredient||!familiarRecipe(recipe)||shift?.finalNight||shift?.held||meals.length>=kitchenLimit)return;
  if(state.kitchenRisk?.[station]?.fire){notice="炉边着火了。靠近后连按 E 扑灭，再做菜。";rejectInteraction(station);render();return;}
  window.RestaurantOperations.takeOver(state,recipe,station,recipes);
  const parts=window.RestaurantOperations.take(state,recipe,recipes);
  if(!parts){notice="这道菜的食材不足，到食材页补货。";render();return;}
  state.manualPrep={recipe,parts};modal=null;persist();
  openCooking(recipe,"prep",prepGrade=>{
    if(!prepGrade){cancelManualPrep();notice="备菜先放一放，食材已放回。";persist();return;}
    openCooking(recipe,"tend",grade=>{
      if(!grade){cancelManualPrep();notice="食材已放回库房。";persist();return;}
      state.manualPrep=null;
      const finalGrade=grade==="poor"||prepGrade==="poor"?"poor":
        grade==="perfect"&&prepGrade==="perfect"?"perfect":"good";
      if(r.ingredient==="eel")state.eelRecipes=true;
      const meal={recipe,quality:finalGrade};meals.push(meal);
      if(shift){meal.warmUntil=shift.seconds+35;shift.closedSeconds=0;shift.openedWithoutFood=false;updateArrivals();}
      notice=r.name+" 已备好 · 出餐台共有 "+meals.length+" 份";tutorialEvent("cooked",{recipe});sound("ready");persist();
    },station);
  },station);
}
function pickMeal(){
  if(view!=="service")return;
  const s=state.shift;
  if(s.held){notice="手里已经有东西。先送到桌边，或再按 E 放回。";
    if(s.held.recipe!=="drink" && !s.reheat){
      s.meals.unshift(s.held);s.held=null;notice="餐盘放回了出餐台。";persist();
    }else rejectInteraction("pass",s.held.recipe==="drink"?"这杯酒送到点酒的桌子。":"等炉边回温完成。");
    render();return;
  }
  const ticket=s.tickets.find(t=>t.status==="active" && t.recipe!=="drink" && s.meals.some(m=>m.recipe===t.recipe));
  if(!ticket){notice="先去客人桌边接菜品单。";rejectInteraction("pass");render();return;}
  const exit=s.meals.findIndex(m=>m.recipe===ticket.recipe);
  s.held=s.meals.splice(exit,1)[0];
  tutorialEvent("meal-picked",{recipe:s.held.recipe});
  if(ticket.closing && s.broken)s.held.warmUntil=s.seconds-1;
  notice=s.held.warmUntil<s.seconds?"菜凉了。到"+(s.broken?"公共小炉":"炉边")+"热一下。":"端到 "+(ticket.seat+1)+" 号桌。";
  sound("cut");persist();render();
}
function pourDrink(){
  if(view!=="service")return;
  const s=state.shift;
  const hasDrinkOrder=()=>s.tickets.some(t=>t.status==="active"&&t.recipe==="drink");
  if(s.held){
    if(s.held.recipe==="drink"){s.held=null;notice="杯子放回酒桶旁。";persist();}
    else {notice="先送出手上的菜。";rejectInteraction("drink");}
    render();return;
  }
  if(!hasDrinkOrder()){
    notice="有客人点酒后，再到酒桶倒一杯。";rejectInteraction("drink");render();return;
  }
  openCooking("drink","drink",grade=>{
    if(!grade||state.shift!==s)return;
    if(!hasDrinkOrder()){
      rejectInteraction("drink","客人已经离开了。");return;
    }
    s.held={recipe:"drink",quality:grade};
    notice="酒倒好了。把这杯送到点酒的桌子。";sound("ready");persist();
  });
}
function warmMeal(station){
  const s=state.shift;
  if(!s.held || s.held.recipe==="drink"){notice="先从出餐台拿一份要热的菜。";rejectInteraction(station);render();return;}
  if(s.reheat)return;
  if(s.held.warmUntil>=s.seconds){notice="菜还热着，可以直接送上桌。";render();return;}
  if(s.broken&&station!=="spare"){notice="去公共小炉回温。";rejectInteraction(station);render();return;}
  s.reheat={station,startedAt:s.seconds,at:s.seconds+Math.max(1,3-state.stove)*managementEffects().reheatMultiplier};
  notice="稍等片刻，铃响后菜就热了。";sound("cook");persist();render();
}
function deliverMeal(t,p,workerName){
  const s=state.shift;if(!s||t.status!=="active"||p.recipe!==t.recipe)return false;
  t.status="served";t.servedQuality=p.quality;t.servedAt=s.seconds;
  t.presence="eating";t.stageAt=s.seconds;t.duration=4.5;
  const mood=window.ServicePressure?.patienceStage(t)||"calm";
  window.ServiceVerdict?.rateTicket(t,p,{mood});t.feedbackUntil=s.seconds+4.5;
  const baseTip=p.quality==="poor"?0:({perfect:6,good:2}[p.quality]??2)+managementEffects().tipBonus;
  const tip=mood==="furious"?0:mood==="impatient"?Math.floor(baseTip/2):baseTip;
  const earned=dishPrice(t.recipe)+tip;
  s.served++;s.earnings+=earned;state.coins+=earned;
  state.reputation=Math.max(0,state.reputation+(p.quality==="poor"?-1:p.quality==="perfect"?2:1));
  state.totalServed++;state.regulars[t.patron]++;
  const reaction=t.feedback||(p.quality==="poor"?"这单没有小费。":patrons[t.patron].served);
  notice=(workerName?workerName+" 上菜 · ":"")+patrons[t.patron].name+" · "+reaction+"  +"+earned+" 铜钱";
  if(!workerName)tutorialEvent("served",{recipe:p.recipe});
  sound("serve");updateArrivals();return true;
}
function serve(id){
  const t=orderBy(id),s=state.shift;if(!t||t.status!=="active")return;
  const p=s.held;
  if(p?.recipe!==t.recipe){notice=p?"这桌点的是 "+recipes[t.recipe].name+"。":"到出餐台取菜，或到酒桶倒酒。";rejectInteraction("table"+t.seat);render();return;}
  if(s.reheat){notice="菜还在回温。";rejectInteraction("table"+t.seat);render();return;}
  if(p.recipe!=="drink"&&p.warmUntil<s.seconds){notice="这份菜凉了，先去炉边回温。";rejectInteraction("table"+t.seat);render();return;}
  s.held=null;deliverMeal(t,p);persist();render();
}
function closeShift(){
  const s=state.shift;
  const unfinishedCooking=cooking;
  cooking=null;
  unfinishedCooking?.widget?.destroy();
  const finalOrders=s.tickets.filter(t=>t.closing);
  cancelManualPrep();
  window.RestaurantOperations.refundJobs(state,recipes);
  const finale=s.finalNight && finalOrders.length===2 && finalOrders.every(t=>t.status==="served");
  state.finished ||= finale;
  let verdict=window.ServiceVerdict?.settle(state,s,{day:state.day});
  if(verdict?.duplicate){
    const current=window.ServiceVerdict.preview(state,s);
    verdict={...verdict,score:current.score,served:s.served,missed:s.tickets.length-s.served,
      result:current.score>=60?"passed":"failed",label:"重试结算",bonus:0,penalty:0,penaltyPaid:0,assessedPenalty:0,reputationDelta:0,herbReward:0,hornReward:0,
      earnings:s.earnings,damage:s.damage||0,netBeforeWages:s.earnings-(s.damage||0),
      comments:s.tickets.map(t=>({patron:t.patron,recipe:t.recipe,rating:t.rating,text:t.feedback}))};
  }
  const accounts=window.TavernManagement.settleNight(state,{day:state.day,served:s.served,missed:s.tickets.length-s.served,earned:s.earnings,damage:s.damage});
  const wages=accounts.duplicate?0:accounts.wages,net=verdict?verdict.netBeforeWages-wages:accounts.net;
  if(verdict&&state.restaurant.lastSettlement)Object.assign(state.restaurant.lastSettlement,{net,bonus:verdict.bonus,penalty:verdict.penalty,score:verdict.score});
  state.last={served:s.served,missed:s.tickets.length-s.served,earned:s.earnings,wages,net,verdict,arrears:accounts.arrears,finale,
    retry:s.finalNight&&!finale};
  if(!state.last.retry)state.day++;
  state.phase="lobby";view="lobby";state.shift=null;state.pendingNightResult=!!verdict;modal=verdict?{kind:"night-results",result:verdict}:null;
  notice=finale?"钟声回来了。食堂照常开门。":
    state.last.retry?"今夜还有未完成的单。备齐食材后再开张。":
    "打烊 · 出餐 "+state.last.served+" 份 · 净收益 "+state.last.net+" 铜钱 · 工资 "+state.last.wages;
  flashScene();persist();render();sound("bell");
}
function renderRecipeBook(){
  const pages=mealRecipes();
  const [id,recipe]=pages[recipePage];
  const known=familiarRecipe(id);
  const rank=recipeRank(id);
  const enhance=managementData().research.find(row=>row.id===id).enhance;
  const canImprove=enhance.available;
  const ingredientIcon={boar:"boar-meat",rabbit:"loot-rabbit",eel:"loot-eel"}[recipe.ingredient];
  const grilled=recipe.station==="grill";
  const steps=id==="ribs"?[
    ["切配","处理角猪肉，备好香草。","recipe-step-prep.png"],
    ["刷酱","依次加料，再拌匀腌汁。","recipe-step-glaze.png"],
    ["烤熟","在炉面上移动肋排，翻面后装盘。","recipe-step-sear.png"]
  ]:[
    ["备料","切配"+ingredients[recipe.ingredient]+"，加入两种调味料拌匀。",ingredientIcon+".svg"],
    [grilled?"翻面":"搅锅",grilled?"移动食材控制火力，两面烤到金黄。":"跟着三次汤泡搅匀。",foodArt[id]+".png"],
    ["上桌","听到铃响就装盘，趁热端给客人。","cook-plate.svg"]
  ];
  const hero=foodArt[id]+".png";
  return `<div class="modal-wrap painted-overlay"><section class="painted-book" role="dialog" aria-modal="true" aria-label="食堂手抄本">
    <article class="book-left"><img class="book-hero" src="art/${hero}" alt="${recipe.name}">
      <h2>${recipe.name}</h2>
      <div class="book-ingredient"><img src="art/${ingredientIcon}.svg" alt=""><strong>${ingredients[recipe.ingredient]} ${state.stock[recipe.ingredient]}/1</strong><span>${dishPrice(id)} 铜钱</span></div>
      <div class="book-actions">
        ${button(known?"开始做菜":"先在研究页解锁","prepare",id,"primary slim",!canPrepareRecipe(id))}
        ${button(rank===5?"已改良至上限":"改良 · "+enhance.cost+" 铜钱","enhance-recipe",id,"ghost slim",!canImprove)}
        <small>${rank>0?"改良 "+rank+"/5 · ":""}${rank===5?"每份多赚 15 铜钱":view==="service"?"打烊后可改良":"每阶售价 +3 铜钱"}</small>
      </div>
    </article>
    <article class="book-right">${steps.map(([title,description,image])=>`<div class="book-step"><img src="art/${image}" alt=""><div><h3>${title}</h3><p>${description}</p></div></div>`).join("")}</article>
    <nav class="book-nav" aria-label="翻页">${button("上一页","recipe-page","-1","ghost slim",recipePage===0)}
      <span>${recipePage+1} / ${pages.length}</span>
      ${button("下一页","recipe-page","1","ghost slim",recipePage===pages.length-1)}
      ${button("合上","dismiss","","ghost slim")}</nav></section></div>`;
}
function renderModal(){
  if(!modal) return "";
  let body;
  if(modal.kind==="web-exit")return `<div class="modal-wrap"><section class="modal" role="dialog" aria-modal="true"><div class="modal-body"><h2>进度已保存</h2><p>关闭这个标签页即可退出。下次回来，可以从标题页继续游戏。</p><div class="row">${button("返回标题","dismiss","","primary")}</div></div></section></div>`;
  if(modal.kind==="night-results")return window.ServiceResults.render({result:modal.result,last:state.last,coins:state.coins,practice:practiceMode});
  if(modal.kind==="return-title-confirm")return `<div class="modal-wrap"><section class="modal" role="dialog" aria-modal="true"><div class="modal-body"><h2>返回标题画面？</h2><p>${view==="hunt"?"这趟尚未带回的猎获会留在猎场。食堂的存档会保留。":"营业进度会保存，回来后可以继续。"}</p><div class="row">${button("保存并返回","title-confirm","","primary")}${button("继续游戏","dismiss","","ghost")}</div></div></section></div>`;
  if(modal.kind==="management")return window.ManagementUI.render({tab:modal.tab,data:managementData(),view,notice:modal.note});
  if(modal.kind==="banter"){
    const dialogue=modal.story;
    if(!dialogue)return "";
    const line=dialogue.lines[modal.line];
    const speaker=line.speaker==="chef"?"主厨":patrons[line.speaker].name;
    const last=modal.line===dialogue.lines.length-1;
    return `<div class="modal-wrap restaurant-dialogue-overlay"><section class="restaurant-dialogue" role="dialog" aria-modal="true" aria-label="和旅客闲聊">
      <img class="patron-portrait" src="art/dialogue-patrons/patron-${dialogue.speaker}.png" alt="${patrons[dialogue.speaker].name}">
      <div class="restaurant-order restaurant-banter">
        <div class="restaurant-copy"><h2>${speaker}</h2><p>${line.text}</p></div>
        <div class="restaurant-actions">${button(last?"回到餐厅":"继续","banter-next","","primary")}</div>
      </div>
    </section></div>`;
  }else if(modal.kind==="order"){
    const t=orderBy(modal.id);
    const p=patrons[t.patron],r=recipes[t.recipe];
    const dialogue=window.TavernStory?.orderLine(state,t,p,r)||(t.patron===3
      ?t.recipe==="drink"?"来一杯暮麦酒，让我暖暖手。":r.name+"，还有热的吗？"
      :t.recipe==="drink"?"来一杯暮麦酒。"+p.note
        :t.patron===0&&r.ingredient==="boar"?"一份"+r.name+"，"+p.note:"来一份"+r.name+"。"+p.note);
    return `<div class="modal-wrap restaurant-dialogue-overlay"><section class="restaurant-dialogue" data-portrait="${p.portrait}" role="dialog" aria-modal="true" aria-label="${p.name}点餐">
      <img class="patron-portrait" src="art/dialogue-patrons/patron-${t.patron}.png" alt="${p.name}">
      <div class="restaurant-order${dialogue.length>64?" restaurant-order-long":""}">
        <div class="restaurant-copy"><h2>${p.name}</h2><p>${dialogue}</p></div>
        <img class="restaurant-dish" src="art/${foodArt[t.recipe]}.${t.recipe==="drink"?"svg":"png"}" alt="${r.name}">
        <div class="restaurant-actions">${button("接单","accept",t.id,"primary")}${button("稍等","dismiss","","ghost")}</div>
      </div></section></div>`;
  }else if(modal.kind==="prep"){
    const options=mealRecipes().filter(([id])=>familiarRecipe(id)&&window.RestaurantOperations.canMake(state,id,recipes) &&
      (modal.station==="spare" || r.station===modal.station));
    body='<h2>今晚备菜</h2><div class="row">'+options.map(([id,r])=>
      button(r.name+" · "+Object.entries(window.TavernManagement.costFor(id,recipes)).map(([kind,n])=>ingredients[kind]+" ×"+n).join("、"),"prepare",id,"primary")).join("")+
      '</div>'+button("回到厨房","dismiss","","ghost");
  }else if(modal.kind==="zones"){
    return window.Gear.board({zones,selected:modal.index,contracts:state.contracts,canVisit,ingredients});
  }else if(modal.kind==="bag"){
    return window.Gear.bag({
      definitions:gearDefs,gear:state.gear,field:view==="hunt",
      stock:view==="hunt"?fieldInventory:state.stock,ingredients,capacity:fieldCapacity(),
      pick:modal.pick,note:modal.note,canArrange:!!arrangeFieldPack,progression:hunterProgress()
    });
  }else if(modal.kind==="loot"){
    return window.Gear.loot({items:modal.items,stock:fieldInventory,ingredients,capacity:fieldCapacity(),
      pick:modal.pick,note:modal.note,canArrange:!!arrangeFieldPack,canPlace:!!modal.place});
  }else if(modal.kind==="shop"){
    const upgrades=[
      {id:"weapon",label:"磨刃",value:state.weapon,max:3,cost:35+state.weapon*25,desc:"兽骨、铁矿各 1 份，提高武器威力。",materials:true},
      {id:"stove",label:"整修灶口",value:state.stove,max:3,cost:40+state.stove*25,desc:"铁矿 1 份，缩短回温并降低操作失误的火险。",materials:true},
      {id:"rabbit",label:"石壳兔肉",cost:9,desc:"可炖汤。"},
      {id:"boar",label:"角猪肉",cost:11,desc:"可烤肋排。"}
    ];
    const supplies=upgrades.map(c=>`<div class="shop-row"><div><b>${c.label}${c.max?" · "+c.value+"/"+c.max:""}</b><small>${c.desc}</small></div>${button(c.max&&c.value>=c.max?"已升满":c.cost+" 铜钱","buy",c.id,"slim",state.coins<c.cost || (c.max&&c.value>=c.max) || (c.materials&&(!state.stock.ore || (c.id==="weapon"&&!state.stock.bone))))}</div>`).join("");
    return window.Gear.shop({definitions:gearDefs,gear:state.gear,stock:state.stock,ingredients,coins:state.coins,canForge,supplies,progression:hunterProgress()});
  }else if(modal.kind==="recipes"){
    return renderRecipeBook();
  }else if(modal.kind==="audio"){body=soundSettings();
  }else if(modal.kind==="help"){
    body=`<h2>怎么玩</h2>
      <p class="muted">第 ${state.day} 夜 · ${state.coins} 铜钱 · ${Object.entries(ingredients).map(([key,label])=>label+' '+state.stock[key]).join(" · ")}</p>
      <p><b>WASD / 方向键</b> 自由移动，可斜向走。<b>Shift</b> 加速。靠近吧台座位或工作台按 <b>E</b>，也可以直接点击。</p>
      <p><b>出猎</b> 点前厅左侧木门，选好猎物再出发。打倒目标后靠近战利品按 E，回到出口按 E 返店。</p>
      <p><b>行囊和装备</b> 按 I 打开行囊。返店后，食材送去厨房；兽角、骨和矿石带去左侧补货柜打造装备。带回猎获会增加猎人经验，提升携药量、生命和技能。</p>
      <p><b>做菜</b> 点前厅柜台右端、带锅图案的后厨门。进门后点下方的煎炉，做好菜会自动送到前厅出餐台。</p>
      <p><b>营业</b> 点前厅右下角的营业牌。普通夜接单后，后厨炉灵会消耗库存、依次制作普通品质餐食，你在前厅取餐、送餐和倒酒。也能提前亲手备出高品质菜，或进后厨接过正在做的单。</p>
      <p><b>收入和名气</b> 上菜赚铜钱，快而好的菜有更多小费。铜钱能买食材、修炉和打造装备。声望达到 8、20、40、70 后，每晚各多来一位客人，最多八单。</p>
      <p><b>催单和危机</b> 客人先催单，再发怒，等到失去耐心会砸杯或泼酒离店，扣铜钱和声望。空位旁按 E 收拾后才能再坐客人。烤过头、错搅汤会积累火险，冒烟时及时处理，着火后在炉边连按 E 三次扑灭。</p>
      <p><b>暮钟的消息</b> ${window.TavernStory?.objective(state)||"打烊前后，和吧台边留下的常客聊聊。"}</p>
      <p class="muted">在猎场也可以按 Esc 暂停，查看战斗按键。</p>
      <div class="row">${button("回到食堂","dismiss","","primary")}${button("声音设置","audio-settings","","ghost")}${button("返回标题","title-menu","","ghost")}</div>`;
  }else if(modal.kind==="hunt-help"){
    const weapon=gearDefs[state.gear.equipped.weapon];
    body=`<h2>猎场暂停</h2>
      <p><b>WASD / 方向键</b> 移动　<b>空格 / J</b> 三连斩　<b>Shift</b> 朝移动方向闪避</p>
      <p><b>Q</b> ${weapon.subtitle}　<b>R</b> 重击　<b>F</b> 喝愈伤露　<b>I</b> 行囊</p>
      <p class="muted">左键朝指针方向挥刀，也可以点附近的战利品查看。E 检查战利品、采集或返店。</p>
      <div class="row">${button("继续狩猎","dismiss","","primary")}${button("查看行囊","bag","","ghost")}${button("声音设置","audio-settings","","ghost")}${button(practiceMode?"结束演练":"返回标题","title-menu","","ghost")}<span class="muted">Esc</span></div>`;
  }else if(modal.kind==="closing-prep"){
    body=`<h2>${lateNight()?"最后一夜的备菜":"第一位客人的备菜"}</h2>
      <p>备好 ${requirements()} 份成品就能开张。出餐台目前有 ${state.prepared.length} 份。</p>
      <div class="row">${button("回前厅","dismiss","","primary")}</div>`;
  }else{
    body='<h2>重新开一家店？</h2><p class="muted">现有营业进度会被新游戏替换。</p><div class="row">'+
      button("重新开店","confirm-new","","danger")+button("返回","dismiss","","ghost")+'</div>';
  }
  const name=modal.kind==="hunt-help"?' aria-label="猎场暂停"':modal.kind==="help"?' aria-label="怎么玩"':"";
  return `<div class="modal-wrap"><section class="modal" role="dialog" aria-modal="true"${name}><div class="modal-body">${body}</div></section></div>`;
}
function serviceHandoff(shift){
  if(!shift||view!=="service")return null;
  const burning=stationDefs.find(station=>state.kitchenRisk?.[station.id]?.fire);
  if(burning)return roomLocation==="hall"?"kitchen":burning.id;
  const held=shift.held;
  if(held){
    if(shift.reheat||held.recipe!=="drink"&&held.warmUntil<shift.seconds){
      return roomLocation==="hall"?"kitchen":shift.reheat?.station||(shift.broken?"spare":"grill");
    }
    const ticket=shift.tickets.find(t=>t.status==="active"&&t.recipe===held.recipe);
    if(ticket)return roomLocation==="kitchen"?"hall":"table"+ticket.seat;
    return null;
  }
  if(roomLocation!=="hall")return null;
  const ticket=shift.tickets.find(t=>t.status==="active");
  if(!ticket)return shift.messes?.length?"table"+shift.messes[0].seat:null;
  if(ticket.recipe==="drink")return "drink";
  return shift.meals.some(meal=>meal.recipe===ticket.recipe)?"pass":"kitchen";
}
function tutorialTarget(shift){
  const data=window.GameTutorial?.snapshot(state);
  if(!data?.active||!data.target)return serviceHandoff(shift);
  if(data.target==="table")return "table"+(shift?.tickets.find(ticket=>["offered","active"].includes(ticket.status))?.seat??0);
  return data.target;
}
function roomSnapshot(){
  const shift=state.shift;
  const serving=view==="service" && shift;
  const stations={};
  for(const {id,name} of stationDefs){
    const risk=state.kitchenRisk?.[id];
    const auto=shift?window.RestaurantOperations.jobs(shift).find(job=>job.station===id):null;
    const job=shift?.reheat?.station===id?shift.reheat:auto;
    let progress=null;
    if(job){
      const start=job.startedAt ?? job.at-Math.max(1,3-state.stove);
      progress=Math.max(.05,Math.min(1,(shift.seconds-start)/Math.max(1,job.at-start)));
    }
    stations[id]={
      label:risk?.fire?"着火了":auto?"正在制作":job?"正在回温":serving?"热菜":"",
      recipe:auto?.recipe||(job?shift.held?.recipe:null),auto:!!auto,
      ready:false,burned:false,
      broken:id==="grill" && !!shift?.broken,fire:!!risk?.fire,heat:risk?.heat||0,suppression:risk?.suppression||0,
      dousing:Math.max(0,((kitchenEffects[id]||0)-performance.now())/600),
      progress
    };
  }
  const tables=Array.from({length:4},(_,index)=>{
    const story=index===0?tavernConversation():null;
    if(story)return {index,state:"talk",patron:patrons[story.speaker].name,sprite:story.speaker};
    const t=shift?.tickets.find(item=>item.seat===index&&guestPresent(item));
    const mess=shift?.messes?.find(item=>item.seat===index);
    const cleaning=shift?.cleanup?.seat===index;
    if(!t)return {index,state:mess?"dirty":"empty",mess:mess?.kind,cleaning};
    const p=patrons[t.patron];
    const status=["served","missed"].includes(t.status)?t.presence:t.status;
    return {id:t.id,index,patron:p.name,recipe:t.recipe,recipeId:t.recipe,initial:p.name[0],sprite:t.patron,
      state:status,age:Math.max(0,shift.seconds-(t.stageAt??shift.seconds)),duration:t.duration,
      grade:t.servedQuality,comment:(t.feedbackUntil||0)>shift.seconds?t.feedback:null,commentTone:t.feedbackTone,progress:Math.max(0,t.time/(t.patience??(t.recipe==="drink"?47:60))),
      mood:["offered","active","missed"].includes(t.status)?window.ServicePressure?.patienceStage(t)||"calm":"calm",
      mess:mess?.kind,cleaning,label:recipes[t.recipe].name};
  });
  const held=shift?.held;
  return {
    day:state.day,coins:state.coins,stock:state.stock,phase:serving?"service":"lobby",seconds:shift?.seconds||0,
    notice,ending:shift?.ending,broken:shift?.broken,stations,tables,blocked:!!frontMode||!!modal||!!cooking||!!shift?.cleanup,
    guestsPaused:!!frontMode||!!modal||document.hidden,
    working:cooking?{recipe:cooking.recipe,stage:cooking.stage}:shift?.cleanup?{stage:"clean",seat:shift.cleanup.seat}:null,
    autoWork:shift?.autoCook?{station:shift.autoCook.station,recipe:shift.autoCook.recipe}:null,
    autoWorkers:shift?window.RestaurantOperations.jobs(shift).map((job,index)=>({...job,staffId:managementEffects().activeStaff.filter(id=>["coalimp","ashcook"].includes(id))[index],remaining:Math.max(0,job.at-shift.seconds),total:job.at-job.startedAt})):[],
    staff:serving?window.RestaurantOperations.staffSnapshot(state,{staff:serviceStaff()}):[],
    decor:managementEffects().decor,
    handoff:tutorialTarget(shift),
    held:held?{name:recipes[held.recipe].name,recipe:held.recipe}:null,
    zoneName:zones[selectedZone].name,canOpen:!serving&&state.prepared.length>=requirements(),
    prepared:(serving?shift.meals:state.prepared).length,preparedMeals:(serving?shift.meals:state.prepared).map(m=>m.recipe),
    canClose:serving&&!hasPending(),showHelp:state.day===1, muted:settings.mute
  };
}
function flashScene(effect="flash"){
  const curtain=document.getElementById("curtain");
  if(!curtain)return;
  curtain.classList.remove("flash");
  curtain.classList.remove("door-flash");
  void curtain.offsetWidth;
  curtain.classList.add(effect);
}
function render(){
  if(frontMode){if(frontMode==="title")renderFrontModal();else renderTutorial();return;}
  if(view!=="hunt")window.GameAudio?.setScene(roomLocation==="kitchen"?"kitchen":"hall",{service:view==="service"});
  window.GameAudio?.setPaused(!!modal);
  if(view!=="hunt"){
    if(!room){
      if(!game.querySelector("#room-root")){
        game.innerHTML='<main id="room-root"></main><div id="hud-root"></div><div id="overlay"></div><div id="cooking-root"></div><div id="curtain" aria-hidden="true"></div>';
      }
      const renderer=roomLocation==="kitchen"?window.KitchenRoom:window.Room;
      room=renderer.mount(document.getElementById("room-root"),{onInteract:interactRoom,onHelp:toggleHelp,onProgress:tutorialEvent});
    }
    room.update(roomSnapshot());
  }else{
    const canvas=game.querySelector("canvas");
    if(canvas)canvas.inert=!!modal;
  }
  const hudHost=document.getElementById("hud-root");
  if(hudHost!==gameHUDHost){
    gameHUD?.destroy();gameHUDHost=hudHost;
    gameHUD=hudHost&&window.GameHUD?window.GameHUD.mount(hudHost):null;
  }
  const shift=view==="service"?state.shift:null,job=shift?.autoCook;
  gameHUD?.update({view,roomLocation,coins:state.coins,reputation:state.reputation,day:state.day,
    objective:window.TavernStory?.objective(state)?.replace(/（.*$/,"").trim(),served:shift?.served||0,totalOrders:shift?.tickets.length||0,
    seconds:shift?.seconds||0,waiting:shift?.tickets.filter(t=>["offered","active"].includes(t.status)).length||0,
    missed:shift?.tickets.filter(t=>t.status==="missed").length||0,prepared:kitchenMeals().length,
    fireCount:stationDefs.filter(station=>state.kitchenRisk?.[station.id]?.fire).length,cleaning:!!shift?.cleanup,
    held:shift?.held?recipes[shift.held.recipe].name:null,
    satisfaction:shift?window.ServiceVerdict?.preview(state,shift):null,
    management:managementSummary(),activeTab:modal?.kind==="management"?modal.tab:null,managementDisabled:!!cooking,
    autoCook:job?{recipeName:recipes[job.recipe].name,remaining:Math.max(0,job.at-shift.seconds),total:job.at-job.startedAt}:null});
  const overlay=document.getElementById("overlay");
  renderTutorial();
  const next=renderModal();
  if(overlay!==renderedOverlay || next!==renderedModal){
    const scrollTop=overlay.querySelector?.(".management-scroll")?.scrollTop||0;
    const focused=document.activeElement;
    const focusKey=focused?.dataset?.action==="manage-do"?{command:focused.dataset.command,id:focused.dataset.id,value:focused.dataset.value}:null;
    overlay.innerHTML=next;
    const scroll=overlay.querySelector?.(".management-scroll");if(scroll)scroll.scrollTop=scrollTop;
    if(focusKey)Array.from(overlay.querySelectorAll?.('[data-action="manage-do"]')||[]).find(button=>
      button.dataset.command===focusKey.command&&button.dataset.id===focusKey.id&&button.dataset.value===focusKey.value)?.focus({preventScroll:true});
    renderedOverlay=overlay;
    renderedModal=next;
    if(modal?.kind==="bag"){
      const slots=overlay.querySelector?.(".equip-slots");
      if(slots && window.Hunt?.paintEquipment){
        const corner=document.createElement("div");
        corner.className="equip-display";
        const portrait=document.createElement("canvas");
        portrait.width=160;portrait.height=172;
        portrait.className="equip-portrait";
        portrait.setAttribute("aria-hidden","true");
        slots.before(corner);
        corner.append(portrait,slots);
        window.Hunt.paintEquipment(portrait,state.gear.equipped);
      }
    }
  }
}
function dismissModal(){
  if(modal?.kind==="night-results")state.pendingNightResult=false;
  sound("uiClose");modal=null;persist();
  render();
  game.querySelector("canvas")?.focus();
}
function focusModal(){
  const control=game.querySelector('#overlay .management-tab[aria-selected="true"]')||game.querySelector("#overlay [data-focus]")||
    game.querySelector("#overlay [data-action=accept],#overlay [data-action=banter-next],#overlay .field-close");
  control?.focus?.({preventScroll:true});
}
function openBag(){
  if(cooking)return;
  modal={kind:"bag"};
  render();focusModal();
}
function collectLoot(id){
  if(view!=="hunt"||modal?.kind!=="loot")return;
  const local=modal;
  const was=local.items.reduce((total,item)=>total+item.amount,0);
  const result=local.take(id);
  if(!result||modal!==local)return;
  local.items=result.items;
  fieldInventory=result.fieldInventory;
  local.pick=null;
  if(!local.items.length){dismissModal();return;}
  const left=local.items.reduce((total,item)=>total+item.amount,0);
  local.note=left===was?"空格拼不下这件物品。战利品留在原地。":id==="all"?"收下一部分，放不下的留在原地。":"已放进行囊。";
  render();focusModal();
}
function pickFromGround(id,quick){
  if(view!=="hunt"||modal?.kind!=="loot")return;
  const item=modal.items.find(candidate=>candidate.id===id);
  if(!item)return;
  if(quick||!modal.place){collectLoot(id);return;}
  modal.pick=modal.pick?.fromGround&&modal.pick.id===id?null:{id,kind:item.kind,turns:0,fromGround:true};
  modal.note="";
  render();
  game.querySelector(`#overlay [data-action="loot-one"][data-id="${id}"]`)?.focus?.({preventScroll:true});
}
function packControl(action,index){
  if(view!=="hunt"||!["bag","loot"].includes(modal?.kind)||(!arrangeFieldPack&&!modal.place))return;
  const layout=fieldInventory.packing;
  if(!layout)return;
  if(action==="cancel"){
    modal.pick=null;
    modal.note="";
  }else if(action==="rotate"){
    if(!modal.pick)return;
    modal.pick.turns=(modal.pick.turns+1)%4;
    modal.note="";
  }else if(modal.pick?.fromGround){
    const {id,turns}=modal.pick;
    const before=modal.items.find(item=>item.id===id)?.amount||0;
    const result=modal.place(id,index,turns);
    const left=result.items.find(item=>item.id===id)?.amount||0;
    fieldInventory=result.fieldInventory;
    modal.items=result.items;
    if(left===before){
      modal.note="这里放不下。换个格子，或按 R 旋转。";
    }else{
      modal.pick=null;
      modal.note=left?"已放进行囊。剩余的还在地上。":"已放进行囊。";
    }
  }else if(modal.pick){
    const result=arrangeFieldPack?.(modal.pick.id,index,modal.pick.turns);
    if(result){
      fieldInventory=result;
      modal.pick=null;
      modal.note="已重新摆放。";
    }else modal.note="会压到别的物品或超出行囊边缘。";
  }else{
    const slot=layout.slots.find(item=>item.cells.includes(index));
    if(!slot||!arrangeFieldPack)return;
    modal.pick={id:slot.id,turns:0};
    modal.note="";
  }
  render();
  const control=Number.isInteger(index)
    ?game.querySelector(`#overlay [data-action="pack-cell"][data-id="${index}"]`)
    :game.querySelector("#overlay [data-action=\"pack-rotate\"]")||game.querySelector("#overlay .pack-tile[data-kind]");
  control?.focus?.({preventScroll:true});
}
function toggleHelp(){
  if(cooking)return;
  if(modal){dismissModal();return;}
  openControls();
}
function openControls(){
  if(cooking)return;
  modal={kind:view==="hunt"?"hunt-help":"help"};
  render();
  game.querySelector('#overlay [data-action="dismiss"]')?.focus();
}
function hasPending(){
  return state.shift?.tickets.some(t=>openOrder(t)||guestPresent(t));
}
function acceptOrder(t){
  t.status="active";
  t.time=Math.max(0,t.time);
  notice=patrons[t.patron].name+" 想吃 "+recipes[t.recipe].name+"。";
  tutorialEvent("order-accepted",{recipe:t.recipe});
  modal=null;persist();render();sound("tap");
  if(state.shift.held?.recipe===t.recipe)serve(t.id);
  else {updateKitchenService(state.shift);persist();render();}
}
function tableInteract(index){
  if(index===0&&travelerWaiting()){
    modal={kind:"banter",story:tavernConversation(),line:0};render();focusModal();return;
  }
  if(view!=="service")return;
  const t=state.shift.tickets.find(item=>item.seat===index&&guestPresent(item));
  if(!t){
    const mess=state.shift.messes?.find(item=>item.seat===index);
    if(mess){
      if(state.shift.held){notice="先放下手上的餐盘，再收拾地面。";rejectInteraction("table"+index);render();return;}
      if(!state.shift.cleanup)state.shift.cleanup={seat:index,at:Math.round((state.shift.seconds+2.2)*1000)/1000};
      notice="正在收拾碎杯和污渍。";sound("clean");persist();render();return;
    }
    notice="这个座位暂时没有客人。";rejectInteraction("table"+index);render();return;
  }
  if(t.status==="arriving"||["served","missed"].includes(t.status)){
    notice=t.status==="arriving"?"客人还在落座。":t.presence==="eating"?"客人正在用餐。":"客人正要离开。";
    rejectInteraction("table"+index);render();return;
  }
  if(t.status==="active"){serve(t.id);return}
  modal={kind:"order",id:t.id};render();focusModal();
}
function stationInteract(station){
  if(state.kitchenRisk?.[station]?.fire){
    const result=window.ServicePressure.extinguish(state,station);
    kitchenEffects[station]=performance.now()+600;
    notice=result.done?"炉火扑灭了，可以重新做菜。":"用湿布压住火焰，再按 E 继续扑灭。";
    if(result.done)sound("ready");else sound("cut");
    room?.feedback?.(station,notice);persist();render();return;
  }
  if(view==="service"&&(state.shift.held||state.shift.finalNight)){warmMeal(station);return;}
  const running=view==="service"?window.RestaurantOperations.jobs(state.shift).find(job=>job.station===station):null;
  if(running){prepareMeal(running.recipe,station);return;}
  if(kitchenMeals().length>=kitchenLimit){
    notice="出餐台满了。";rejectInteraction(station);render();return;
  }
  const options=mealRecipes().filter(([id,r])=>(station==="spare"||r.station===station)&&familiarRecipe(id)&&window.RestaurantOperations.canMake(state,id,recipes));
  if(!options.length){notice="这里缺食材。可以去狩猎，或在补货柜买。";rejectInteraction(station);render();return;}
  const requested=state.shift?.tickets.find(ticket=>ticket.status==="active"&&
    options.some(([id])=>id===ticket.recipe)&&!kitchenMeals().some(meal=>meal.recipe===ticket.recipe));
  if(requested){prepareMeal(requested.recipe,station);return;}
  if(options.length===1){prepareMeal(options[0][0],station);return;}
  modal={kind:"prep",station};render();
}
function openCooking(recipe,stage,onComplete,station=recipes[recipe]?.station){
  if(cooking)return;
  const r=recipes[recipe],session={widget:null,recipe,stage,station};
  cooking=session;
  const complete=grade=>{
    if(cooking!==session)return;
    session.widget?.destroy();
    cooking=null;
    onComplete(grade);
    if(!cooking){
      render();
      game.querySelector("#room-root canvas")?.focus();
    }
  };
  render();
  session.widget=window.Cooking.mount(document.getElementById("cooking-root"),{
    recipe:r.visual||recipe,label:r.name,kind:r.station,stage,muted:settings.mute,
    onMistake(event){
      if(cooking!==session||stage!=="tend")return;
      const risk=window.ServicePressure.mistake(state,station,event.severity*managementEffects().coolingMultiplier/(1+state.stove*.2));
      if(risk.ignited){
        cooking=null;session.widget?.destroy();
        state.manualPrep=null;
        if(state.shift?.reheat?.station===station)state.shift.reheat=null;
        notice="灶口起火，损失了一份"+ingredients[r.ingredient]+"。在炉边连按 E 三次扑灭。";
        room?.feedback?.(station,notice);sound("warn");
        game.querySelector("#room-root canvas")?.focus();
      }else notice="灶口开始冒烟，注意火候。";
      persist();render();
    },
    onFinish:complete,onCancel:()=>complete(null)
  });
}
function changeRoom(destination){
  sound("door");
  room?.destroy();
  room=null;
  roomLocation=destination;
  tutorialEvent("room",{room:destination});
  state.roomLocation=destination;
  notice=destination==="kitchen"?
    (view==="service"?"厨房 · 到炉边做菜或回温。":"厨房 · 到炉边准备今晚的餐。"):
    (view==="service"?"大厅 · 到桌边接单、到柜台取餐。":"大厅 · 点石阶旁的营业牌开张。");
  persist();render();
  room?.teleportTo?.(destination==="kitchen"?"hall":"kitchen",destination==="kitchen"?"up":"down");
  flashScene("door-flash");
}
function interactRoom(id){
  if(frontMode||modal||cooking||view==="hunt")return;
  if(id==="kitchen")return changeRoom("kitchen");
  if(id==="hall")return changeRoom("hall");
  if(id.startsWith("table"))return tableInteract(Number(id.slice(5)));
  if(stationDefs.some(s=>s.id===id))return stationInteract(id);
  if(id==="pass")return pickMeal();
  if(id==="drink")return pourDrink();
  if(id==="shop"||id==="recipes"){
    if(id==="shop"&&view==="service"){notice="工坊在营业结束后开放。";render();return}
    modal={kind:id};render();focusModal();return;
  }
  if(id==="exit"){
    if(view==="service"){notice="店还开着，先把客人的单做完。";render();return}
    tutorialEvent("hunt-board");modal={kind:"zones",index:canVisit(selectedZone)?selectedZone:0};
    render();focusModal();
    return;
  }
  if(id==="sign"){
    if(view!=="service"){
      if(state.prepared.length>=requirements())beginService();
      else {modal={kind:"closing-prep"};rejectInteraction("sign");render();}
    }else if(!hasPending())closeShift();
    else {notice="店里还有单。做完后会自动打烊。";render()}
  }
}
function startHunt(){
  if(view!=="lobby"||!canVisit(selectedZone))return;
  if(!window.Hunt?.start){notice="猎场暂时无法打开。";render();return}
  state.zone=selectedZone;state.roomLocation="hall";roomLocation="hall";modal=null;view="hunt";persist();sound("bell");
  window.GameAudio?.setPaused(false);
  room?.destroy();room=null;
  game.innerHTML='<main class="hunt-screen"><canvas width="1280" height="720" tabindex="0" aria-label="猎场"></canvas><div id="overlay"></div><div id="curtain" aria-hidden="true"></div></main>';
  const canvas=game.querySelector("canvas");
  const contract=selectedZone;
  fieldInventory={};
  arrangeFieldPack=null;
  huntCleanup=window.Hunt.start(canvas,{
    zone:selectedZone,weapon:state.weapon,muted:settings.mute,hunterRank:hunterRank(),
    onOpenBag:openBag,onProgress:tutorialEvent,
    loadout:{...state.gear.equipped},
    isPaused:()=>!!modal||!!frontMode,
    onInventory:(items,arrange)=>{
      const before=Object.keys(ingredients).reduce((sum,id)=>sum+(Number(fieldInventory[id])||0),0);
      const after=Object.keys(ingredients).reduce((sum,id)=>sum+(Number(items[id])||0),0);
      fieldInventory=items;if(after>before)tutorialEvent("loot",{amount:after-before});
      if(arrange)arrangeFieldPack=arrange;
    },
    onLoot:(items,take,inventory,place)=>{
      if(modal||view!=="hunt"||!items.length)return;
      fieldInventory=inventory;
      modal={kind:"loot",items,take,place};
      render();focusModal();
    },
    onReturn:(loot)=>{
      if(view!=="hunt")return;
      huntCleanup?.();huntCleanup=null;
      const haul=[];
      Object.keys(ingredients).forEach(id=>{
        const amount=Number(loot[id]);
        const count=Number.isFinite(amount)?Math.max(0,Math.floor(amount)):0;
        state.stock[id]+=count;
        if(count)haul.push(ingredients[id]+" ×"+count);
      });
      if(loot.boss)state.huntBosses++;
      if(loot.boss&&!state.contracts[contract]){
        state.contracts[contract]=true;
        state.coins+=zones[contract].reward;
        haul.push("委托赏钱 "+zones[contract].reward+" 铜钱");
      }
      const oldRank=hunterRank();
      const foodXP=["boar","rabbit","eel"].reduce((total,id)=>total+Math.max(0,Math.floor(Number(loot[id])||0)),0);
      const earnedXP=Math.min(8,foodXP)+(loot.boss?8:0);
      state.hunterXP+=earnedXP;
      if(earnedXP)haul.push("猎人经验 +"+earnedXP);
      if(hunterRank()>oldRank)haul.push("猎人升至 "+hunterRank()+" 阶，"+hunterProgress().benefits);
      notice=haul.length?"带回 "+haul.join("、")+"。按 I 查看入库。":"回店了。也可以从补货柜买食材备菜。";
      fieldInventory={};
      arrangeFieldPack=null;
      modal=null;view="lobby";tutorialEvent("hunt-return");persist();render();if(room?.teleportTo)room.teleportTo("exit");else room?.teleport(847,349);flashScene();sound("bell");transitionOnce("return");
    }
  });
  tutorialEvent("hunt-start");
  canvas.focus();
  flashScene();transitionOnce("hunt-out");
}
function buy(id){
  if(id!=="weapon"&&id!=="stove"){
    const result=window.TavernManagement.perform(state,"stock-buy",id,1,recipes);
    notice=result.message;if(result.changed){persist();sound("serve");}render();return;
  }
  if(view!=="lobby")return;
  const cost=id==="weapon"?35+state.weapon*25:id==="stove"?40+state.stove*25:id==="rabbit"?9:id==="boar"?11:Infinity;
  if(cost>state.coins)return;
  if(id==="weapon"||id==="stove"){
    if(state[id]>=3||!state.stock.ore||(id==="weapon"&&!state.stock.bone))return;
    state.stock.ore--;
    if(id==="weapon")state.stock.bone--;
    state[id]++;
  }else state.stock[id]++;
  state.coins-=cost;persist();sound("serve");render();
}
game.addEventListener("click",event=>{
  const control=event.target.closest("[data-action]");
  if(!control || control.disabled) return;
  const {action,id}=control.dataset;
  if (!["mute","manage-open","manage-tab","dismiss","audio-preview","audio-settings"].includes(action)) sound();
  switch(action){
    case "results-continue":state.pendingNightResult=false;persist();dismissModal();break;
    case "tutorial-skip":if(practiceMode)finishPractice();else{window.GameTutorial?.skip(state);persist();render();}break;
    case "tutorial-finish":if(practiceMode)finishPractice();else{window.GameTutorial?.event(state,"finish");persist();render();}break;
    case "title-menu":if(practiceMode)finishPractice();else{modal={kind:"return-title-confirm"};render();focusModal();}break;
    case "title-confirm":returnToTitle();break;
    case "audio-settings":if(!cooking){modal={kind:"audio"};sound("uiOpen");render();focusModal();}break;
    case "audio-preview":{
      if(modal?.kind!=="audio")break;
      const kind=id==="combat"?"swingHeavy":"chop";sound(kind);
      setTimeout(()=>sound(id==="combat"?"critical":"flip"),180);break;
    }
    case "manage-open":openManagement(id);break;
    case "manage-tab":if(modal?.kind==="management")openManagement(id);break;
    case "manage-do":{
      if(modal?.kind!=="management"||cooking||view==="hunt")break;
      const result=window.TavernManagement.perform(state,control.dataset.command,id,control.dataset.value,recipes);
      modal.note=result.message;if(result.changed)persist();render();break;
    }
    case "new":requestNewStory();break;
    case "confirm-new":beginStory();break;
    case "help": case "shop": case "recipes": modal={kind:action};render();focusModal();break;
    case "bag":openBag();break;
    case "dismiss": dismissModal();break;
    case "recipe-page": recipePage=Math.min(mealRecipes().length-1,Math.max(0,recipePage+Number(id)));render();break;
    case "enhance-recipe": improveRecipe(id);break;
    case "banter-next": continueBanter();break;
    case "mute": settings.mute=!settings.mute;window.GameAudio.configure(settings);window.GameAudio.unlock();persist();render();break;
    case "accept": {const t=orderBy(id);if(t?.status==="offered")acceptOrder(t);break;}
    case "preview-zone": {
      const index=Number(id);
      if(modal?.kind==="zones"&&zones[index]){modal.index=index;render();focusModal();}
      break;
    }
    case "travel":
      if(modal?.kind==="zones"&&canVisit(Number(id))){selectedZone=Number(id);startHunt();}
      break;
    case "forge":forge(id);focusModal();break;
    case "equip":equip(id);focusModal();break;
    case "loot-one":
      if(Number.isSafeInteger(Number(id)))pickFromGround(Number(id),event.altKey);
      break;
    case "loot-all":collectLoot("all");break;
    case "pack-cell":packControl("place",Number(id));break;
    case "pack-rotate":packControl("rotate");break;
    case "pack-cancel":packControl("cancel");break;
    case "buy":buy(id);break;
    case "prepare":prepareMeal(id,modal?.station||recipes[id]?.station);break;
  }
});
game.addEventListener("input",event=>{
  const input=event.target,key=input?.dataset?.audioVolume;
  if(modal?.kind!=="audio"||!Object.hasOwn(window.GameAudio.defaults,key))return;
  settings.audio[key]=Math.max(0,Math.min(1,Number(input.value)/100));
  const output=input.parentElement.querySelector("output");if(output)output.textContent=Math.round(settings.audio[key]*100)+"%";
  window.GameAudio.configure(settings);
});
game.addEventListener("change",event=>{if(event.target?.dataset?.audioVolume)persist();});
window.addEventListener("keydown",event=>{
  if(frontMode){
    if(modal&&event.key==="Escape"&&!event.repeat){event.preventDefault();event.stopImmediatePropagation();dismissModal();}
    return;
  }
  if(modal?.kind==="management"&&/^Digit[1-5]$/.test(event.code)&&!event.repeat){
    event.preventDefault();event.stopImmediatePropagation();openManagement(["menu","research","staff","stock","decor"][Number(event.code.slice(5))-1]);return;
  }
  if(event.code==="KeyR"&&modal?.pick&&!event.repeat){
    event.preventDefault();
    event.stopImmediatePropagation();
    packControl("rotate");
    return;
  }
  if(event.code==="KeyI"&&!cooking&&!event.repeat){
    if(modal&&!["bag","hunt-help"].includes(modal.kind))return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(modal?.kind==="bag")dismissModal();
    else openBag();
    return;
  }
  if(modal?.kind==="loot" && event.code==="KeyE"&&!event.repeat){
    event.preventDefault();
    event.stopImmediatePropagation();
    collectLoot("all");
    return;
  }
  if(modal?.kind==="order" && (event.code==="KeyE" || event.code==="Space") && !event.repeat){
    event.preventDefault();
    event.stopImmediatePropagation();
    const ticket=orderBy(modal.id);
    if(ticket?.status==="offered")acceptOrder(ticket);
    return;
  }
  if(modal?.kind==="banter" && (event.code==="KeyE" || event.code==="Space") && !event.repeat){
    event.preventDefault();
    event.stopImmediatePropagation();
    continueBanter();
    return;
  }
  if(event.key==="Escape"&&!cooking&&!event.repeat){
    event.preventDefault();
    event.stopImmediatePropagation();
    toggleHelp();
  }
});
document.addEventListener("visibilitychange",persist);
window.addEventListener("pagehide",persist);
let ticks=0;
setInterval(()=>{
  if(frontMode||view==="hunt"||modal||document.hidden)return;
  const risk=window.ServicePressure.tickKitchen(state,.1);
  if(view!=="service"){
    if(risk.changed)render();
    if(++ticks%50===0&&risk.changed)persist();
    return;
  }
  const s=state.shift;
  s.seconds=Math.round((s.seconds+.1)*1000)/1000;
  let changed=updateArrivals();
  for(const ticket of s.tickets){
    if(ticket.status!=="offered"&&ticket.status!=="active")continue;
    const pressure=window.ServicePressure.tickPatience(ticket,.1);
    if(pressure.stage!==pressure.previousStage){
      ticket.feedback=pressure.stage==="furious"?"再不上菜，我就掀杯子了！":"还没好吗？我都快饿晕了。";
      ticket.feedbackTone="negative";ticket.feedbackUntil=s.seconds+3.6;
      notice=patrons[ticket.patron].name+(pressure.stage==="furious"?" 已经发怒，快把菜送过去。":" 开始催单了。");
      sound("warn");changed=true;
    }
    if(ticket.time<=0){
      window.ServiceVerdict?.missTicket(ticket);ticket.feedbackUntil=s.seconds+4;
      ticket.status="missed";
      ticket.presence="leaving";ticket.stageAt=s.seconds;ticket.duration=guestDuration(ticket.seat,"leaving");
      const mess={seat:ticket.seat,kind:ticket.patron%2===0?"shards":"spill"};
      (s.messes??=[]).push(mess);
      const damage=Math.min(4,state.coins);
      state.coins-=damage;s.damage=(s.damage||0)+damage;
      state.reputation=Math.max(0,state.reputation-2);
      notice=patrons[ticket.patron].name+(mess.kind==="shards"?" 砸了杯子，愤怒离店。":" 泼了酒，愤怒离店。")+"损失 "+damage+" 铜钱，声望 −2。收拾空位后才能再坐客人。";
      sound("warn");
      changed=true;
    }
  }
  if(s.cleanup&&s.seconds>=s.cleanup.at){
    const seat=s.cleanup.seat;
    s.messes=(s.messes||[]).filter(mess=>mess.seat!==seat);
    s.cleanup=null;notice="座位和地面收拾好了。";sound("ready");
    updateArrivals();changed=true;
  }
  changed=updateKitchenService(s)||changed;
  changed=updateStaffService()||changed;
  if(s.reheat && s.seconds>=s.reheat.at){
    if(s.held)s.held.warmUntil=s.seconds+32;
    s.reheat=null;
    notice="菜热了。趁热送给客人。";sound("ready");changed=true;
  }
  if(!hasPending()){
    s.closedSeconds=Math.round(((s.closedSeconds||0)+.1)*1000)/1000;
    const delay=s.openedWithoutFood?12:3;
    if(s.closedSeconds>=delay){closeShift();return;}
    if(s.closedSeconds===delay-2)notice="最后一单结束。正在打烊。";
  }else{
    s.closedSeconds=0;
  }
  render();
  ticks++;
  if(changed||ticks%50===0)persist();
},100);
if(!state)newGame({save:false});
else {
  prepareProgress();
  cancelManualPrep();
  if(state.shift)window.RestaurantOperations.jobs(state.shift);
  state.huntBosses ??= 0;
  state.prepared ??= [];
  if(state.flow!==2){
    if(state.shift){
      for(const old of [state.shift.held,...Object.values(state.shift.stations||{})]){
        if(!old||!recipes[old.recipe]?.ingredient||old.burned)continue;
        state.stock[recipes[old.recipe].ingredient]++;
      }
      state.shift=null;
      state.phase="lobby";view="lobby";
    }
    state.flow=2;
    persist();
  }
  selectedZone=Math.min(state.zone,zones.length-1);
  if(state.phase==="results"){
    if(!state.last?.retry)state.day++;
    state.phase="lobby";persist();
  }
  if(view==="service"){
    state.shift.messes=Array.isArray(state.shift.messes)?state.shift.messes.filter(mess=>Number.isInteger(mess.seat)&&mess.seat>=0&&mess.seat<4):[];
    if(state.shift.cleanup&&!Number.isInteger(state.shift.cleanup.seat))state.shift.cleanup=null;
    const occupied=new Set();
    for(const ticket of state.shift.tickets){
      if(["served","missed"].includes(ticket.status)&&!ticket.presence)ticket.presence="gone";
      if(["offered","active"].includes(ticket.status))ticket.presence="seated";
      if(!guestPresent(ticket))continue;
      const seat=Number.isInteger(ticket.seat)&&!occupied.has(ticket.seat)&&ticket.seat>=0&&ticket.seat<4
        ?ticket.seat:[0,1,2,3].find(index=>!occupied.has(index));
      if(seat===undefined){ticket.status="waiting";ticket.presence=null;continue;}
      ticket.seat=seat;occupied.add(seat);
      ticket.stageAt??=state.shift.seconds;
      ticket.duration??=guestDuration(seat,ticket.presence);
    }
  }
  notice=view==="lobby"?"后门出猎 · 炉边备菜 · 门牌开张":"回到今晚的营业。";
  render();
}

if(window.GameFront)showTitle();
