(() => {
  "use strict";

  const stages = [
    {id:"move",chapter:"落脚",title:"先熟悉这间食堂",text:"沿吧台自由走一段，试试转向。",keys:[["W A S D","移动"],["Shift","快走"]],target:null},
    {id:"kitchen",chapter:"第一道菜",title:"去独立的后厨",text:"走到前厅右侧带锅图案的门，靠近后进门。",keys:[["E","互动"],["鼠标","点击目标"]],target:"kitchen"},
    {id:"cook",chapter:"第一道菜",title:"亲手备一份热菜",text:"靠近煎炉或汤灶，选一道有食材的菜。跟着动作切配、翻面或搅锅。",keys:[["E","使用工作台"],["鼠标","烹饪操作"]],target:"grill"},
    {id:"hall",chapter:"开门迎客",title:"把热菜送回前厅",text:"成品会送到出餐口。走到后厨的出口，回前厅开张。",keys:[["E","出门"]],target:"hall"},
    {id:"open",chapter:"开门迎客",title:"翻开营业牌",text:"靠近前厅右下方的营业牌，开门迎客。",keys:[["E","开张"],["鼠标","点击营业牌"]],target:"sign"},
    {id:"order",chapter:"第一位客人",title:"听听客人想吃什么",text:"客人坐下后，走到对应座位接单。对话里可以看清菜名。",keys:[["E","与客人交谈"],["E / 空格","接单"]],target:"table"},
    {id:"pickup",chapter:"第一位客人",title:"去出餐口取菜",text:"手上空着时，靠近吧台后方中央的出餐口，取走客人点的菜。",keys:[["E","端起餐盘"]],target:"pass"},
    {id:"serve",chapter:"第一位客人",title:"趁热送到点菜的客人面前",text:"端着餐盘走到对应座位，上菜后会收到账款和小费。",keys:[["E","上菜"],["Shift","快走"]],target:"table"},
    {id:"hunt-board",chapter:"亲自找食材",title:"接下第一份狩猎委托",text:"打烊后，从前厅左侧的门出猎。挑选赤木峡谷的委托，准备出发。",keys:[["E","查看委托"],["鼠标","选择猎场"]],target:"exit"},
    {id:"hunt-move",chapter:"进入荒野",title:"沿路进入猎场",text:"镜头会跟随你。沿道路向外探索，留意脚印和小地图。",keys:[["W A S D","移动"],["M","查看地图"]],target:null},
    {id:"attack",chapter:"狩猎入门",title:"找准方向，真正砍中一次",text:"靠近猎物，朝目标挥刀。挥空不会算作命中。",keys:[["鼠标左键","朝指针挥刀"],["空格 / J","连续斩击"]],target:null},
    {id:"dodge",chapter:"狩猎入门",title:"用闪避避开攻击",text:"看见猎物蓄力时，向侧面闪开。先离开攻击范围，再还手。",keys:[["方向 + Shift","闪避"]],target:null,optional:true},
    {id:"skill",chapter:"狩猎入门",title:"试一次武器技能",text:"找准猎物的位置释放技能。技能和普通挥刀有独立冷却。",keys:[["Q","武器技能"],["R","重击"]],target:null,optional:true},
    {id:"loot",chapter:"带回猎获",title:"把猎获放进行囊",text:"靠近战利品，打开后拿走食材。行囊满了可以调整摆放。",keys:[["E","检查战利品"],["I","打开行囊"]],target:null},
    {id:"return",chapter:"带回猎获",title:"带着食材回到店里",text:"沿小地图找到出口，靠近后返店。猎获会自动入库，下次开火就能使用。",keys:[["E","在出口返店"],["M","查看地图"]],target:"exit"}
  ];
  const ids = stages.map(stage=>stage.id);
  const milestoneEvents = {
    "cooked":"cook", "service-open":"open", "order-accepted":"order", "meal-picked":"pickup",
    "served":"serve", "hunt-board":"hunt-board", "attack-hit":"attack", "dodge":"dodge",
    "skill":"skill", "loot":"loot", "hunt-return":"return"
  };
  const record = value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
  const count = value=>Number.isFinite(Number(value))?Math.max(0,Number(value)):0;
  const escape = value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const rooms = new Set(["hall","kitchen","hunt"]);

  function ensure(state){
    if(!record(state.tutorial))state.tutorial={};
    const tutorial=state.tutorial;
    tutorial.version=1;
    if(!["inactive","active","complete","skipped"].includes(tutorial.status))tutorial.status="inactive";
    tutorial.practice=tutorial.practice===true;
    if(!record(tutorial.milestones))tutorial.milestones={};
    for(const id of Object.keys(tutorial.milestones)){
      if(!ids.includes(id)||tutorial.milestones[id]!==true)delete tutorial.milestones[id];
    }
    tutorial.skipped=Array.isArray(tutorial.skipped)?[...new Set(tutorial.skipped.filter(id=>stages.some(stage=>stage.id===id&&stage.optional)))]:[];
    if(!record(tutorial.distance))tutorial.distance={};
    tutorial.distance={hall:Math.min(100000,count(tutorial.distance.hall)),hunt:Math.min(100000,count(tutorial.distance.hunt))};
    tutorial.room=rooms.has(tutorial.room)?tutorial.room:"hall";
    tutorial.startedAt=count(tutorial.startedAt);
    tutorial.completedAt=count(tutorial.completedAt);
    tutorial.dismissed=tutorial.dismissed===true;
    tutorial.huntStarted=tutorial.huntStarted===true;
    return tutorial;
  }
  function isDone(tutorial,id){return tutorial.milestones[id]===true||tutorial.skipped.includes(id);}
  function reconcile(tutorial){
    if(tutorial.status!=="active")return;
    if(tutorial.distance.hall>=140)tutorial.milestones.move=true;
    if(tutorial.huntStarted&&tutorial.distance.hunt>=140)tutorial.milestones["hunt-move"]=true;
    if(stages.every(stage=>isDone(tutorial,stage.id))){
      tutorial.status="complete";tutorial.completedAt=Date.now();tutorial.dismissed=false;
    }
  }
  function start(state,{practice=false}={}){
    state.tutorial={version:1,status:"active",practice:!!practice,milestones:{},skipped:[],distance:{hall:0,hunt:0},
      room:"hall",startedAt:Date.now(),completedAt:0,dismissed:false,huntStarted:false};
    return snapshot(state);
  }
  function event(state,name,details={}){
    const tutorial=ensure(state);
    if(name==="skip")return skip(state);
    if(name==="finish"){
      const changed=tutorial.status==="complete"&&!tutorial.dismissed;tutorial.dismissed=true;
      return {changed,advanced:false,complete:tutorial.status==="complete",snapshot:snapshot(state)};
    }
    if(tutorial.status!=="active")return {changed:false,advanced:false,complete:tutorial.status==="complete",snapshot:snapshot(state)};
    const previous=stages.find(stage=>!isDone(tutorial,stage.id))?.id;
    let changed=false;
    const mark=id=>{if(!tutorial.milestones[id]){tutorial.milestones[id]=true;changed=true;}};
    if(name==="move"){
      const room=details.room||tutorial.room,distance=count(details.distance);
      if((room==="hall"||room==="hunt")&&distance>0){
        const old=tutorial.distance[room];tutorial.distance[room]=Math.min(100000,old+Math.min(distance,1000));
        changed=tutorial.distance[room]!==old;
      }
      if(rooms.has(room))tutorial.room=room;
    }else if(name==="room"){
      const room=details.room;
      if(rooms.has(room)){
        if(tutorial.room!==room)changed=true;
        tutorial.room=room;
        if(room==="kitchen")mark("kitchen");
        if(room==="hall"&&tutorial.milestones.cook)mark("hall");
      }
    }else if(name==="hunt-start"){
      tutorial.huntStarted=true;tutorial.room="hunt";changed=true;mark("hunt-board");
    }else if(milestoneEvents[name]){
      // Opening a drink tab and taking a drink should not bypass the meal lesson.
      if(["meal-picked","served"].includes(name)&&details.recipe==="drink")return {changed:false,advanced:false,complete:false,snapshot:snapshot(state)};
      // An empty loot interaction is not a successful pickup.
      if(name==="loot"&&Object.hasOwn(details,"amount")&&count(details.amount)<=0)return {changed:false,advanced:false,complete:false,snapshot:snapshot(state)};
      mark(milestoneEvents[name]);
      if(name==="cooked")mark("kitchen");
      if(name==="hunt-return"){
        tutorial.room="hall";
        // These are optional drills. Returning with a real catch never leaves a
        // player trapped at a field-only command while they are back at the inn.
        if(tutorial.milestones.loot){
          for(const stage of stages.filter(item=>item.optional)){
            if(!tutorial.milestones[stage.id]&&!tutorial.skipped.includes(stage.id)){tutorial.skipped.push(stage.id);changed=true;}
          }
        }
      }
    }
    reconcile(tutorial);
    const next=stages.find(stage=>!isDone(tutorial,stage.id))?.id;
    return {changed,advanced:previous!==next,complete:tutorial.status==="complete",snapshot:snapshot(state)};
  }
  function skip(state){
    const tutorial=ensure(state),changed=tutorial.status==="active";
    if(changed){tutorial.status="skipped";tutorial.dismissed=true;}
    return {changed,advanced:false,complete:false,snapshot:snapshot(state)};
  }
  function snapshot(state){
    const tutorial=ensure(state);reconcile(tutorial);
    const index=stages.findIndex(stage=>!isDone(tutorial,stage.id)),stage=index<0?null:stages[index];
    const done=stages.filter(item=>isDone(tutorial,item.id)).length;
    let text=stage?.text||"";
    if(stage?.id==="hunt-board"&&state.phase==="service")text="先照顾完今晚的客人。打烊后，从前厅左侧的门接狩猎委托。";
    if(stage?.id==="open"&&state.phase==="service")text="店已经开门了。等客人坐下后，靠近座位接单。";
    if(stage?.id==="move"&&tutorial.room==="kitchen")text="你已经找到后厨了。回前厅后再沿吧台走一小段，熟悉移动。";
    return {active:tutorial.status==="active",status:tutorial.status,practice:tutorial.practice,
      completed:tutorial.status==="complete",showComplete:tutorial.status==="complete"&&!tutorial.dismissed,
      completeAt:tutorial.completedAt,id:stage?.id||null,index:index<0?stages.length:index,total:stages.length,done,
      progress:stages.length?done/stages.length:1,title:stage?.title||"入门完成",chapter:stage?.chapter||"暮钟食堂",
      text,keys:stage?.keys?.map(pair=>[...pair])||[],target:stage?.target||null,optional:!!stage?.optional,
      skipped:[...tutorial.skipped],distance:{...tutorial.distance}};
  }
  function render(state){
    const data=snapshot(state);
    if(!data.active&&!data.showComplete)return "";
    if(data.showComplete)return `<aside class="tutorial-frame tutorial-complete" aria-label="入门教学完成"><section class="tutorial-guide" role="status"><div class="tutorial-guide-heading"><span class="tutorial-guide-mark" aria-hidden="true">✓</span><div><small>入门完成</small><h2>炉火等你回来</h2></div><button type="button" data-action="tutorial-finish" aria-label="合上教学提示">×</button></div><p>狩猎、烹饪和上菜已经串起来了。接下来可以研究菜谱、招募员工，继续追查暮钟的消息。</p></section></aside>`;
    const keys=data.keys.map(([key,label])=>`<span><kbd>${escape(key)}</kbd>${escape(label)}</span>`).join("");
    return `<aside class="tutorial-frame" data-step="${escape(data.id)}" aria-label="操作教学"><section class="tutorial-guide" role="status" aria-live="polite" aria-atomic="true"><div class="tutorial-guide-heading"><span class="tutorial-guide-mark" aria-hidden="true">✦</span><div><small>${escape(data.chapter)}${data.optional?" · 可选练习":""}</small><h2>${escape(data.title)}</h2></div><span class="tutorial-guide-count">${data.done+1}/${data.total}</span></div><p>${escape(data.text)}</p><div class="tutorial-guide-bottom"><div class="tutorial-guide-keys">${keys}</div><button type="button" data-action="tutorial-skip">跳过教学</button></div><div class="tutorial-guide-track" aria-hidden="true"><i style="width:${Math.round(data.progress*100)}%"></i></div></section></aside>`;
  }
  window.GameTutorial=Object.freeze({version:1,ensure,start,event,skip,snapshot,render,
    stages:Object.freeze(stages.map(stage=>Object.freeze({...stage,keys:Object.freeze(stage.keys.map(pair=>Object.freeze([...pair])))})))});
})();
