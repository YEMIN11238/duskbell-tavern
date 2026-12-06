(() => {
  "use strict";
  const round=n=>Math.round(n*1000)/1000;
  function jobs(shift){
    if(!Array.isArray(shift.kitchenJobs))shift.kitchenJobs=shift.autoCook?[shift.autoCook]:[];
    shift.autoCook=shift.kitchenJobs[0]||null;
    return shift.kitchenJobs;
  }
  function ingredientsFor(recipe,recipes){return window.TavernManagement.costFor(recipe,recipes);}
  function canMake(state,recipe,recipes){
    const parts=ingredientsFor(recipe,recipes);
    return Object.keys(parts).length>0&&Object.entries(parts).every(([id,amount])=>(state.stock[id]||0)>=amount);
  }
  function take(state,recipe,recipes){
    if(!canMake(state,recipe,recipes))return null;
    const parts=ingredientsFor(recipe,recipes);
    for(const [id,amount] of Object.entries(parts))state.stock[id]-=amount;
    return {...parts};
  }
  function refund(state,parts){for(const [id,amount] of Object.entries(parts||{}))state.stock[id]=(state.stock[id]||0)+amount;}
  function takeOver(state,recipe,station,recipes){
    const shift=state.shift;if(!shift)return false;
    const list=jobs(shift),index=list.findIndex(job=>job.recipe===recipe&&job.station===station);
    if(index<0)return false;
    const [job]=list.splice(index,1);
    refund(state,job.parts||ingredientsFor(recipe,recipes));jobs(shift);return true;
  }
  function refundJobs(state,recipes){
    if(!state.shift)return;
    for(const job of jobs(state.shift))refund(state,job.parts||ingredientsFor(job.recipe,recipes));
    state.shift.kitchenJobs=[];state.shift.autoCook=null;
  }
  function updateKitchen(state,recipes,ctx){
    const shift=state.shift;if(!shift||shift.finalNight)return false;
    const list=jobs(shift),effects=ctx.effects;
    let changed=false;
    for(let i=list.length-1;i>=0;i--){
      const job=list[i];
      if(state.kitchenRisk?.[job.station]?.fire){
        list.splice(i,1);ctx.notice("后厨起火，"+recipes[job.recipe].name+" 烧坏了，先去扑灭炉火。");changed=true;
      }else if(shift.seconds>=job.at){
        list.splice(i,1);
        shift.meals.push({recipe:job.recipe,quality:"good",warmUntil:shift.seconds+35});
        ctx.notice(recipes[job.recipe].name+" 已送到出餐口。");ctx.sound("ready");changed=true;
      }
    }
    const slots=Math.max(0,Math.min(2,effects.cookSlots));
    const openStation=recipe=>[recipe.station,"spare"].find(station=>
      !list.some(job=>job.station===station)&&ctx.cooking?.station!==station&&
      shift.reheat?.station!==station&&!state.kitchenRisk?.[station]?.fire);
    while(list.length<slots&&shift.meals.length+list.length<ctx.kitchenLimit){
      const needed=shift.tickets.find(ticket=>{
        if(ticket.status!=="active"||ticket.recipe==="drink"||ctx.cooking?.recipe===ticket.recipe)return false;
        if(!recipes[ticket.recipe]?.ingredient||!canMake(state,ticket.recipe,recipes))return false;
        const active=shift.tickets.filter(t=>t.status==="active"&&t.recipe===ticket.recipe).length;
        const ready=shift.meals.filter(meal=>meal.recipe===ticket.recipe).length+
          list.filter(job=>job.recipe===ticket.recipe).length+Number(shift.held?.recipe===ticket.recipe)+
          (shift.staffTasks||[]).filter(task=>task.kind==="serve"&&task.meal?.recipe===ticket.recipe).length;
        if(ready>=active)return false;
        return !!openStation(recipes[ticket.recipe]);
      });
      if(!needed)break;
      const recipe=recipes[needed.recipe],parts=take(state,needed.recipe,recipes);
      if(!parts)break;
      const station=openStation(recipe);
      const duration=Math.max(3.5,(recipe.seconds-state.stove*1.2)*effects.cookMultiplier);
      list.push({id:shift.nextKitchenJobId=(shift.nextKitchenJobId||0)+1,recipe:needed.recipe,station,parts,
        startedAt:shift.seconds,at:round(shift.seconds+duration)});
      changed=true;
    }
    jobs(shift);return changed;
  }
  function point(ctx,id){return ctx.point(id)||{x:657,y:420};}
  function location(task,seconds){
    const fraction=Math.max(0,Math.min(1,(seconds-task.startedAt)/Math.max(.001,task.at-task.startedAt)));
    return {x:task.from.x+(task.to.x-task.from.x)*fraction,y:task.from.y+(task.to.y-task.from.y)*fraction};
  }
  function moveTask(task,to,seconds,worker,extra=0){
    const from=task.position||task.to||{x:657,y:420};
    const distance=Math.hypot(to.x-from.x,to.y-from.y);
    Object.assign(task,{from:{...from},to:{x:to.x,y:to.y},startedAt:seconds,
      at:round(seconds+Math.max(.25,distance/(230+worker.level*18))+extra)});
  }
  function updateStaff(state,recipes,ctx){
    const shift=state.shift;if(!shift||shift.finalNight)return false;
    shift.staffTasks??=[];shift.staffPositions??={};shift.staffAvailableAt??={};
    const workers=ctx.staff,effects=ctx.effects;
    const tasks=shift.staffTasks;
    let changed=false;
    for(let index=tasks.length-1;index>=0;index--){
      const task=tasks[index],worker=workers.find(person=>person.id===task.staff);
      if(!worker){if(task.meal)shift.meals.push(task.meal);tasks.splice(index,1);changed=true;continue;}
      if(shift.seconds<task.at)continue;
      task.position={...task.to};shift.staffPositions[worker.id]={...task.to};
      const ticket=shift.tickets.find(t=>t.id===task.ticketId);
      if(task.kind==="serve"&&task.phase==="collect"){
        task.phase="deliver";moveTask(task,point(ctx,"table"+task.seat),shift.seconds,worker);changed=true;continue;
      }
      if(task.kind==="drink"&&task.phase==="collect"){
        if(ticket?.status==="active"){
          task.meal={recipe:"drink",quality:worker.level>=3?"perfect":"good"};
          task.phase="deliver";moveTask(task,point(ctx,"table"+task.seat),shift.seconds,worker);changed=true;continue;
        }
      }
      if(task.kind==="order"&&ticket?.status==="offered"){
        ticket.status="active";ctx.notice(worker.name+" 接下了"+recipes[ticket.recipe].name+"的单。");
      }else if(["serve","drink"].includes(task.kind)&&task.meal){
        if(ticket?.status==="active"){
          if(task.meal.recipe!=="drink"&&task.meal.warmUntil<shift.seconds){
            shift.meals.unshift(task.meal);ctx.notice("这份菜凉了，先从出餐口取回厨房回温。");
          }else ctx.deliver(ticket,task.meal,worker.name);
        }else if(task.meal.recipe!=="drink")shift.meals.push(task.meal);
      }else if(task.kind==="clean"){
        shift.messes=(shift.messes||[]).filter(mess=>mess.seat!==task.seat);
        ctx.notice(worker.name+" 收拾好了空位。");
      }
      tasks.splice(index,1);
      shift.staffAvailableAt[worker.id]=shift.seconds+Math.max(.4,(effects.serviceInterval||4)*.2);
      changed=true;
    }
    for(const worker of workers){
      if(tasks.some(task=>task.staff===worker.id)||(shift.staffAvailableAt[worker.id]||0)>shift.seconds)continue;
      const claimed=new Set(tasks.map(task=>task.ticketId));
      let task=null;
      // Send prepared meals first. Taking a plate reserves it for this employee.
      const ready=shift.tickets.find(ticket=>ticket.status==="active"&&!claimed.has(ticket.id)&&
        shift.meals.some(meal=>meal.recipe===ticket.recipe&&meal.warmUntil>=shift.seconds));
      if(ready){
        const mealIndex=shift.meals.findIndex(meal=>meal.recipe===ready.recipe&&meal.warmUntil>=shift.seconds);
        task={kind:"serve",phase:"collect",ticketId:ready.id,seat:ready.seat,meal:shift.meals.splice(mealIndex,1)[0]};
      }
      if(!task&&effects.autoDrink){
        const drink=shift.tickets.find(ticket=>ticket.status==="active"&&ticket.recipe==="drink"&&!claimed.has(ticket.id));
        if(drink)task={kind:"drink",phase:"collect",ticketId:drink.id,seat:drink.seat};
      }
      if(!task){
        const offered=shift.tickets.filter(ticket=>ticket.status==="offered"&&!claimed.has(ticket.id)).sort((a,b)=>a.time-b.time)[0];
        if(offered)task={kind:"order",ticketId:offered.id,seat:offered.seat};
      }
      if(!task){
        const mess=(shift.messes||[]).find(mess=>shift.cleanup?.seat!==mess.seat&&
          !tasks.some(task=>task.kind==="clean"&&task.seat===mess.seat)&&
          !shift.tickets.some(ticket=>ticket.seat===mess.seat&&ctx.guestPresent(ticket)));
        if(mess)task={kind:"clean",seat:mess.seat};
      }
      if(!task)continue;
      task.staff=worker.id;task.workerKind=worker.role==="bartender"?"staff-bartender":"staff-server";
      task.position=shift.staffPositions[worker.id]||point(ctx,"pass");
      const target=task.kind==="serve"?point(ctx,"pass"):task.kind==="drink"?point(ctx,"drink"):point(ctx,"table"+task.seat);
      const extra=task.kind==="drink"?Math.max(.7,2-worker.level*.15):task.kind==="clean"?2.2*effects.cleanMultiplier:.25;
      moveTask(task,target,shift.seconds,worker,extra);tasks.push(task);changed=true;
    }
    return changed;
  }
  function staffSnapshot(state,ctx){
    const shift=state.shift;if(!shift)return [];
    return ctx.staff.map((worker,index)=>{
      const task=(shift.staffTasks||[]).find(task=>task.staff===worker.id);
      const pos=task?location(task,shift.seconds):shift.staffPositions?.[worker.id]||{x:755+index*95,y:416};
      const dx=task?task.to.x-task.from.x:0,dy=task?task.to.y-task.from.y:1;
      const moving=!!task&&Math.hypot(dx,dy)>1&&shift.seconds<task.at;
      const travelled=task?Math.min(1,(shift.seconds-task.startedAt)/Math.max(.001,task.at-task.startedAt))*Math.hypot(dx,dy):0;
      return {...pos,id:worker.id,name:worker.name,kind:worker.role==="bartender"?"staff-bartender":"staff-server",
        facing:Math.abs(dx)>Math.abs(dy)?dx<0?"left":"right":"down",moving,stride:travelled/17,
        held:task?.phase==="deliver"?task.meal?.recipe:null,action:task?.kind==="clean"?"wipe":""};
    });
  }
  window.RestaurantOperations=Object.freeze({jobs,canMake,take,refund,takeOver,refundJobs,updateKitchen,updateStaff,staffSnapshot});
})();
