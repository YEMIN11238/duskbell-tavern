(() => {
  "use strict";

  const icons = {
    coin:'<path fill="#a66334" d="M18 1 31 7 36 20 30 32 16 36 4 28 1 14 7 5Z"/><path fill="#f1bb5d" d="M17 2 29 8 33 20 28 30 16 33 6 26 3 14 8 7Z"/><path fill="#ffe4a0" d="m8 7 9-5 12 6-4 3-8-4-6 4-4 10-4-7Z"/><path fill="#c98d39" d="m7 21 4 7 8 1 8-5 3-12 3 8-5 10-12 3-10-7Z"/><path fill="#a76631" d="m17 10 6 2-2 14-6 1-2-3 3-1 2-8-4-1Z"/><path fill="#ffe3a0" d="m18 10 3 1-3 15-3 1Z"/>',
    moon:'<path fill="currentColor" d="m19 2-3 6 1 7 6 5 7 1-6 7-10 2-9-6L2 14 7 5Z"/><path fill="#fff0c2" d="m28 2 1.5 4L34 8l-4.5 1.5L28 14l-1.5-4.5L22 8l4.5-2Z"/>',
    quest:'<path fill="none" stroke="currentColor" stroke-width="2.2" d="m18 2 14 16-14 16L4 18Z"/><path fill="currentColor" d="M16 8h4l-1 14h-2Zm0 18h4v4h-4Z"/>',
    star:'<path fill="currentColor" d="m18 2 5 10 11 2-8 8 2 12-10-6-10 6 2-12-8-8 11-2Z"/>',
    dish:'<path fill="currentColor" d="m5 25 3-11 8-5V5h4v4l8 5 3 11Zm-3 3h32l-4 5H6Z"/><path fill="#ffe8b0" d="m10 17 5-4 1 5-3 6H9Z"/>',
    pot:'<path fill="currentColor" d="M6 14h24v13l-5 6H11l-5-6ZM1 16h5v5H1Zm29 0h5v5h-5ZM3 8h30v4H3Zm12-5h6v5h-6Z"/>',
    fire:'<path fill="#ef9a48" d="m19 1 2 11 6-5 6 13-3 11-12 5L5 29 2 19l7-8 3 7Z"/><path fill="#ffe3a0" d="m19 16 7 10-3 6-8 1-6-7 5-6 1 5Z"/>',
    cloth:'<path fill="currentColor" d="m4 8 16-5 13 19-5 10L8 29 2 19Z"/><path fill="none" stroke="#f8dfa9" stroke-width="2" d="m5 10 10 12 16-2M15 22l-6 6"/>',
    menu:'<path fill="#3d2433" stroke="#c89961" stroke-width="1.3" d="m3 7 14-3 16 3v25l-15-3-15 3Z"/><path fill="#f0cf94" d="m5 8 11-2v20L5 29Zm14-2 12 3v20l-12-3Z"/><path fill="#9f543f" d="m8 11 5-1v2l-5 1Zm0 5 5-1v2l-5 1Zm0 5 5-1v2l-5 1Z"/><path fill="#a7543e" d="m22 12 6 2v2l-6-2Zm0 5 6 2v2l-6-2Zm0 5 6 2v2l-6-2Z"/><path fill="#cc9d62" d="M16 5h3v24l-2-1-1 1Z"/>',
    research:'<path fill="#c39661" d="M11 3h14v4l-4 1v8l10 13-2 4H7l-2-4 10-13V8l-4-1Z"/><path fill="#332235" d="M16 7h4v10l9 12-1 2H8l-1-2 9-12Z"/><path fill="#c15442" d="m13 21 9-1 6 9-1 1H9l-1-1Z"/><path fill="#efbc6c" d="m15 22 5 3-2 5h-7l-2-1Z"/><path fill="#ffe1a1" d="m25 2 1 4 4 1-4 2-1 4-2-4-4-2 4-1Z"/><path fill="#f0d2a0" d="M17 9h1v9l-4 5-2-1 5-6Z"/>',
    staff:'<path fill="#edcfa0" d="m9 5 4-2 5 2 5-2 5 4-1 6H10L7 9Z"/><path fill="#b47951" d="M11 12h15v5H11Z"/><path fill="#efb77e" d="m12 17 12-1-1 8-6 4-5-4Z"/><path fill="#432331" d="m13 18 4 1-2 2Zm6 1 4-2-1 4Z"/><path fill="#ac4250" d="m11 24 6 4 7-5 8 6v5H5v-6Z"/><path fill="#f0d5aa" d="m12 26 5 3 7-3-2 8H13Z"/><path fill="#c48d5f" d="m8 6 6-2 4 3 5-2 4 2-1 3H10Z"/>',
    stock:'<path fill="#a86743" d="m4 17 13-5 15 5v14l-15 4L4 30Z"/><path fill="#c18850" d="m4 17 13 4 15-4-15-5Z"/><path fill="#6e3f36" d="m17 21 15-4v14l-15 4Z"/><path fill="#edbd75" d="m7 20 3 1v10l-3-1Zm7 2 2 1v11l-2-1Zm8-1 3-1v12l-3 1Z"/><path fill="#d66b45" d="m7 13 3-7 7-1 5 7-4 6-8-1Z"/><path fill="#90a15c" d="m14 6-1-5 4 3 5-2-3 5Z"/><path fill="#d3b97a" d="m22 8 5 1 1 10-7-1Z"/><path fill="#79874c" d="m25 10-5-5 5 1 3-5 1 7 5-1-5 5Z"/>',
    decor:'<path fill="#be8d55" d="m18 1 7 7-2 4H13l-2-4Z"/><path fill="#452634" d="m8 12 10-5 10 5 4 16-14 7L4 28Z"/><path fill="#edb65f" d="m9 14 8-4v21L7 26Zm10-4 8 4 2 12-10 5Z"/><path fill="#ffdf8d" d="m16 17-5 9 6 3 7-4-3-10-1 7Z"/><path fill="#784337" d="M6 12h24l-3 4H9Zm0 14 12 5 12-5v4l-12 6-12-6Z"/><path fill="#d7ad6f" d="M16 7h4v25h-4Z"/>'
  };
  const dockDefinitions=[
    ["menu","菜单","menu"], ["research","研究","research"], ["staff","员工","staff"],
    ["stock","食材","stock"], ["decor","装修","decor"]
  ];
  const thresholds=[0,8,20,40,70];
  const rankNames=["初燃小馆","巷口食堂","荒野名店","暮钟名厨","不夜食堂"];
  const number=value=>Number.isFinite(value)?Math.max(0,Math.floor(value)):0;
  const decimal=value=>Number.isFinite(value)?Math.max(0,value):0;
  const signed=value=>Number.isFinite(value)?`${value>0?"+":""}${Math.round(value)}`:"0";
  const clock=seconds=>{
    const value=number(seconds);
    return String(Math.floor(value/60)).padStart(2,"0")+":"+String(value%60).padStart(2,"0");
  };

  function element(tag,className,text){
    const node=document.createElement(tag);node.className=className;
    if(text!==undefined)node.textContent=text;
    return node;
  }
  function icon(kind){
    const node=document.createElementNS("http://www.w3.org/2000/svg","svg");
    node.setAttribute("viewBox","0 0 36 36");node.setAttribute("aria-hidden","true");
    node.setAttribute("class","game-hud-icon game-hud-icon-"+kind);node.innerHTML=icons[kind];
    return node;
  }
  function cookPanel(){
    const panel=element("div","game-hud-cooking game-hud-plate");
    const line=element("div","game-hud-cook-line"),name=element("span","game-hud-cook-name");
    const remaining=element("strong","game-hud-cook-remaining");
    line.append(icon("pot"),name,remaining);
    const track=element("div","game-hud-cook-track"),fill=element("div","game-hud-cook-fill");
    track.append(fill);panel.append(line,track);panel.hidden=true;
    return {panel,name,remaining,fill};
  }

  function mount(host){
    const root=element("aside","game-hud");root.setAttribute("aria-label","食堂经营信息");root.hidden=true;
    const left=element("div","game-hud-left"),money=element("div","game-hud-money game-hud-plate");
    const coins=element("strong","game-hud-coins","0");money.append(icon("coin"),coins);
    const reputation=element("div","game-hud-reputation game-hud-plate");
    const rankBadge=element("strong","game-hud-rank-badge","Ⅰ");
    const rankBody=element("div","game-hud-rank-body"),rankLine=element("div","game-hud-rank-line");
    const rankTitle=element("strong","game-hud-rank-name"),reputationText=element("span","game-hud-reputation-text");
    rankLine.append(rankTitle,reputationText);
    const rankTrack=element("div","game-hud-rank-track"),rankFill=element("div","game-hud-rank-fill");
    rankTrack.setAttribute("role","progressbar");rankTrack.setAttribute("aria-label","餐厅升级声望进度");rankTrack.append(rankFill);
    const rankTarget=element("small","game-hud-rank-target");rankBody.append(rankLine,rankTrack,rankTarget);reputation.append(rankBadge,rankBody);
    const accounts=element("p","game-hud-accounts");accounts.hidden=true;
    const quest=element("div","game-hud-objective");quest.setAttribute("aria-label","当前委托");
    const objective=element("p","game-hud-objective-text");quest.append(icon("quest"),objective);
    const carry=element("div","game-hud-carry"),heldText=element("span","game-hud-held-text");
    carry.append(icon("dish"),heldText);carry.hidden=true;left.append(money,reputation,accounts,quest,carry);

    const right=element("div","game-hud-right"),timePanel=element("div","game-hud-time-panel game-hud-plate");
    const night=element("div","game-hud-night"),nightText=element("span","game-hud-night-text");night.append(icon("moon"),nightText);
    const elapsed=element("strong","game-hud-elapsed"),progress=element("div","game-hud-service-progress");
    const servedText=element("span","game-hud-served"),waitingText=element("span","game-hud-waiting");progress.append(servedText,waitingText);
    const missed=element("div","game-hud-missed");timePanel.append(night,elapsed,progress,missed);
    const satisfaction=element("section","game-hud-satisfaction game-hud-plate");satisfaction.hidden=true;
    const satisfactionLine=element("div","game-hud-satisfaction-line"),satisfactionLabel=element("span","","满意度"),satisfactionScore=element("strong","","待评价");
    satisfactionLine.append(satisfactionLabel,satisfactionScore);
    const satisfactionTrack=element("div","game-hud-satisfaction-track"),satisfactionFill=element("i","game-hud-satisfaction-fill"),satisfactionTarget=element("i","game-hud-satisfaction-target");
    satisfactionTrack.setAttribute("role","progressbar");satisfactionTrack.setAttribute("aria-label","本夜顾客满意度");satisfactionTrack.setAttribute("aria-valuemin","0");satisfactionTrack.setAttribute("aria-valuemax","100");satisfactionTrack.append(satisfactionFill,satisfactionTarget);
    const satisfactionDetail=element("small","game-hud-satisfaction-detail");satisfaction.append(satisfactionLine,satisfactionTrack,satisfactionDetail);
    const kitchenQueue=element("div","game-hud-kitchen-queue"),jobs=[cookPanel(),cookPanel()];
    jobs.forEach(job=>kitchenQueue.append(job.panel));
    const cleaning=element("div","game-hud-cleaning"),cleaningText=element("span","game-hud-cleaning-text","正在清理");cleaning.append(icon("cloth"),cleaningText);
    const fire=element("div","game-hud-fire"),fireText=element("strong","game-hud-fire-text");fire.append(icon("fire"),fireText);
    right.append(timePanel,satisfaction,kitchenQueue,cleaning,fire);

    const dock=element("nav","game-hud-dock");dock.setAttribute("aria-label","餐厅管理");
    const dockButtons=new Map();
    for(const [id,label,kind] of dockDefinitions){
      const button=element("button","game-hud-dock-button");button.type="button";
      button.dataset.action="manage-open";button.dataset.id=id;button.setAttribute("aria-label","打开"+label);
      const image=element("span","game-hud-dock-art");image.append(icon(kind));
      const copy=element("span","game-hud-dock-copy"),title=element("strong","game-hud-dock-title",label),detail=element("small","game-hud-dock-detail");
      copy.append(title,detail);button.append(image,copy);dock.append(button);dockButtons.set(id,{button,detail});
    }
    root.append(left,right,dock);host.append(root);let destroyed=false;

    function update(snapshot={}){
      if(destroyed)return;
      const service=snapshot.view==="service";root.hidden=!service&&snapshot.view!=="lobby";if(root.hidden)return;
      root.dataset.view=snapshot.view;root.dataset.room=snapshot.roomLocation==="kitchen"?"kitchen":"hall";
      const m=snapshot.management||{},cash=number(snapshot.coins),rep=number(m.reputation??snapshot.reputation);
      coins.textContent=String(cash);money.setAttribute("aria-label",`铜钱 ${cash}`);
      const computedRank=thresholds.reduce((rank,threshold,index)=>rep>=threshold?index+1:rank,1);
      const rank=Math.min(5,Math.max(1,number(m.rank)||computedRank));
      const base=Number.isFinite(m.baseReputation)?number(m.baseReputation):thresholds[rank-1];
      const next=Number.isFinite(m.nextReputation)?number(m.nextReputation):thresholds[rank];
      const maxed=rank===5||!Number.isFinite(next)||next<=base;
      const span=maxed?1:next-base,filled=maxed?1:Math.max(0,Math.min(span,rep-base));
      rankBadge.textContent=["Ⅰ","Ⅱ","Ⅲ","Ⅳ","Ⅴ"][rank-1];
      rankTitle.textContent=m.rankName||rankNames[rank-1];reputationText.textContent=`声望 ${rep}`;
      rankFill.style.width=(filled/span*100).toFixed(2)+"%";
      rankTrack.setAttribute("aria-valuemin","0");rankTrack.setAttribute("aria-valuemax",String(span));rankTrack.setAttribute("aria-valuenow",String(filled));
      rankTrack.setAttribute("aria-valuetext",maxed?`最高等级，声望 ${rep}`:`声望 ${rep}，下一等级需要 ${next}`);
      rankTarget.textContent=maxed?"名望已满 · 最高等级":`下一等级 ${rep} / ${next}`;
      const wages=number(m.staffWages),arrears=number(m.arrears);
      if(service){accounts.hidden=false;accounts.textContent=`今夜营业额 ${number(m.salesTonight)} · 工资 ${wages}${arrears?` · 待付 ${arrears}`:""}`;}
      else if(Number.isFinite(m.netLastNight)||wages||arrears){accounts.hidden=false;accounts.textContent=`${Number.isFinite(m.netLastNight)?`上晚净收益 ${signed(m.netLastNight)} · `:""}每晚工资 ${wages}${arrears?` · 待付 ${arrears}`:""}`;}
      else accounts.hidden=true;
      accounts.dataset.debt=String(arrears>0);
      objective.textContent=typeof snapshot.objective==="string"?snapshot.objective:"";quest.hidden=!objective.textContent;
      nightText.textContent=m.calendarDay||`第 ${Math.max(1,number(snapshot.day))} 夜`;
      elapsed.textContent=service?clock(snapshot.seconds):(m.phaseLabel||"营业前");
      elapsed.setAttribute("aria-label",service?`已营业 ${clock(snapshot.seconds)}`:"营业前");
      const served=number(snapshot.served),total=number(snapshot.totalOrders),waiting=number(snapshot.waiting),missedCount=number(snapshot.missed);
      servedText.textContent=service?(total>0?`已上菜 ${served} / ${total}`:"暂无点单"):`备菜 ${number(snapshot.prepared)} 份`;
      waitingText.textContent=service&&waiting>0?`等餐 ${waiting}`:"";waitingText.hidden=!service||waiting===0;
      missed.textContent=missedCount>0?`离席 ${missedCount}`:"";missed.hidden=!service||missedCount===0;
      const review=snapshot.satisfaction;satisfaction.hidden=!service||!review;
      if(review){
        const score=Number.isFinite(review.score)?Math.max(0,Math.min(100,Math.round(review.score))):null,target=Math.min(100,Math.max(0,Number(review.target)||60));
        const judged=number(review.judged),complaints=number(review.complaints),reviewTotal=number(review.total);
        satisfactionScore.textContent=score===null?"待评价":`${score} / 100`;
        satisfaction.dataset.grade=score===null?"waiting":score<target?"low":score>=80?"high":"pass";
        satisfactionFill.style.width=(score??0)+"%";satisfactionTarget.style.left=target+"%";
        satisfactionTrack.setAttribute("aria-valuenow",String(score??0));
        satisfactionTrack.setAttribute("aria-valuetext",score===null?`待评价，合格目标 ${target}`:`满意度 ${score}，合格目标 ${target}`);
        satisfactionDetail.textContent=`合格 ${target} · 已评价 ${judged}${reviewTotal?`/${reviewTotal}`:""}${complaints?` · 差评 ${complaints}`:""}`;
      }
      const activeJobs=Array.isArray(m.kitchenJobs)?m.kitchenJobs:snapshot.autoCook?[snapshot.autoCook]:[];
      for(const [index,job] of jobs.entries()){
        const data=activeJobs[index];job.panel.hidden=!data;if(!data)continue;
        const remaining=decimal(data.remaining),total=decimal(data.total),fraction=total>0?Math.max(0,Math.min(1,1-remaining/total)):0;
        job.name.textContent=typeof data.recipeName==="string"?data.recipeName:"锅中料理";
        job.remaining.textContent=`${Math.ceil(remaining)} 秒`;job.fill.style.width=(fraction*100).toFixed(2)+"%";
        job.panel.setAttribute("aria-label",`${job.name.textContent}，还需 ${Math.ceil(remaining)} 秒`);
      }
      kitchenQueue.hidden=!activeJobs.length;
      const fireCount=number(snapshot.fireCount);fire.hidden=fireCount===0;fireText.textContent=fireCount>1?`炉火失控 ×${fireCount}`:"炉火失控";
      cleaning.hidden=!snapshot.cleaning;
      const held=typeof snapshot.held==="string"?snapshot.held:snapshot.held?.name;carry.hidden=!held;heldText.textContent=held?String(held):"";
      if(held)carry.setAttribute("aria-label",`手持 ${held}`);
      const detail={
        menu:`${number(m.menuCount)} 道${number(m.autoMenuCount)?` · ${number(m.autoMenuCount)} 道按单`:` · ${number(m.plannedPortions)} 份`}`,
        research:number(m.researchAvailable)>0?`可研究 ${number(m.researchAvailable)} 项`:"料理与改良",
        staff:`${number(m.staffActive)} 人在岗${wages?` · ${wages} 铜/夜`:""}`,
        stock:`库存 ${number(m.stockCount)} 份`,decor:`已购 ${number(m.decorCount)} 件`
      };
      const activeTab=snapshot.activeTab||m.activeTab||"";
      for(const [id,item] of dockButtons){
        item.detail.textContent=detail[id];item.button.disabled=!!snapshot.managementDisabled;
        item.button.setAttribute("aria-pressed",String(activeTab===id));
        item.button.title=snapshot.managementDisabled?"操作完成后可打开管理":`打开${dockDefinitions.find(entry=>entry[0]===id)[1]}`;
      }
    }
    return {update,destroy(){if(destroyed)return;destroyed=true;root.remove();}};
  }
  window.GameHUD=Object.freeze({mount});
})();
