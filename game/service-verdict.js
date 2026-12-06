(() => {
  "use strict";

  const target=60;
  const qualityScores={perfect:95,good:82,poor:35};
  const labels={failed:"差评赔付",passed:"平稳营业",excellent:"满堂好评",perfect:"完美之夜"};
  const isRecord=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
  const count=value=>Number.isFinite(Number(value))?Math.max(0,Math.floor(Number(value))):0;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const clone=value=>JSON.parse(JSON.stringify(value));

  function ensure(state){
    if(!isRecord(state.business))state.business={};
    const business=state.business;
    business.version=1;
    if(!isRecord(business.ledger))business.ledger={};
    if(!isRecord(business.last))business.last=null;
    business.nights=count(business.nights);
    business.successes=count(business.successes);
    business.failures=count(business.failures);
    business.streak=count(business.streak);
    return business;
  }

  function moodFor(ticket,provided){
    if(["calm","impatient","furious"].includes(provided))return provided;
    if(["calm","impatient","furious"].includes(ticket.ratingMood))return ticket.ratingMood;
    const patience=Number(ticket.patience)>0?Number(ticket.patience):ticket.recipe==="drink"?47:60;
    const remaining=Number.isFinite(Number(ticket.time))?Number(ticket.time):patience;
    const ratio=remaining/patience;
    return ratio<=.25?"furious":ratio<=.5?"impatient":"calm";
  }

  function feedbackFor(ticket,quality,mood){
    const variant=(count(ticket.patron)+count(ticket.id))%3;
    const drink=ticket.recipe==="drink";
    if(drink&&quality==="poor")return ["酒都洒满桌了，这杯怎么喝？", "这一杯没倒好，泡沫比酒还多。", "杯子都没端稳，你先把桌子擦擦吧。"][variant];
    if(quality==="poor")return ["这份火候不对，吃着都发苦。", "肉都柴了，这也敢端上来？", "我花钱可不是来受这个罪的。"][variant];
    if(mood==="furious")return ["等得我连胃口都没了，下次别让我等这么久。", "味道救不了这上菜速度，我可不会给好评。", "菜总算来了，我的耐心已经用完了。"][variant];
    if(mood==="impatient")return drink?["一杯酒也等这么久，下次快一点。", "差点就走了。早点倒好这杯多好。", "酒还不错，就是让我等得够久。"][variant]:["味道还行，下次麻烦快一点。", "差点就走了。再早一点端来多好。", "好在还是热的，让我等得够久。"][variant];
    if(drink&&quality==="perfect")return ["泡沫正好，这杯倒得漂亮。", "不多不少，一滴没洒。好酒！", "酒香和泡沫都正合适，再来一杯都行。"][variant];
    if(quality==="perfect")return ["火候正好！这道菜值得我再来一趟。", "外焦里嫩，这才叫手艺。", "好吃。今晚这口热的，没白等。"][variant];
    if(drink)return ["这杯不错，下次还来。", "酒倒得挺稳，这单我满意。", "喝着顺口，今天来对了。"][variant];
    return ["热乎又管饱，下次还来。", "做得不错，这单我满意。", "味道正合适，今天来对了。"][variant];
  }

  function rateTicket(ticket,meal={},options={}){
    if(!isRecord(ticket))return null;
    if(ticket.verdictVersion===1&&Number.isFinite(ticket.rating))return {rating:ticket.rating,text:ticket.feedback,tone:ticket.feedbackTone};
    const supplied=meal.quality||ticket.servedQuality;
    const quality=Object.prototype.hasOwnProperty.call(qualityScores,supplied)?supplied:"good";
    const mood=moodFor(ticket,options.mood);
    ticket.rating=clamp(qualityScores[quality]-(mood==="furious"?35:mood==="impatient"?16:0),0,100);
    ticket.ratingQuality=quality;ticket.ratingMood=mood;
    ticket.feedback=feedbackFor(ticket,quality,mood);
    ticket.feedbackTone=quality==="poor"||mood==="furious"?"negative":mood==="impatient"?"neutral":"positive";
    ticket.verdictVersion=1;
    return {rating:ticket.rating,text:ticket.feedback,tone:ticket.feedbackTone};
  }

  function missTicket(ticket){
    if(!isRecord(ticket))return null;
    // A stale timeout callback must not turn an already delivered meal into a loss.
    if(ticket.status==="served")return rateTicket(ticket,{quality:ticket.servedQuality});
    const variant=(count(ticket.patron)+count(ticket.id))%3;
    ticket.rating=0;ticket.ratingQuality="missed";ticket.ratingMood="furious";
    ticket.feedback=ticket.recipe==="drink"?["等半天连酒都没倒来，这家店我记住了。", "一杯酒等到现在，我不喝了！", "酒没喝上，倒先憋了一肚子火。下次不来了。"][variant]:["等半天连口热的都没有，这家店我记住了。", "我走了。这样的招待，也好意思收钱？", "肚子没填饱，倒先憋了一肚子火。下次不来了。"][variant];
    ticket.feedbackTone="negative";ticket.verdictVersion=1;
    return {rating:0,text:ticket.feedback,tone:"negative"};
  }

  function ticketsFor(shift){return Array.isArray(shift?.tickets)?shift.tickets.filter(isRecord):[];}
  function migrateTicket(ticket,final=false){
    if(ticket.status==="served")rateTicket(ticket,{quality:ticket.servedQuality});
    else if(ticket.status==="missed"||final)missTicket(ticket);
  }
  function preview(state,shift=state?.shift){
    if(state)ensure(state);
    const tickets=ticketsFor(shift);
    for(const ticket of tickets)migrateTicket(ticket);
    const judged=tickets.filter(ticket=>["served","missed"].includes(ticket.status));
    const served=tickets.filter(ticket=>ticket.status==="served").length;
    const missed=tickets.filter(ticket=>ticket.status==="missed").length;
    const score=judged.length?Math.round(judged.reduce((sum,ticket)=>sum+clamp(Number(ticket.rating)||0,0,100),0)/judged.length):null;
    return {score,target,judged:judged.length,
      complaints:judged.filter(ticket=>ticket.feedbackTone==="negative"||ticket.rating<target).length,
      positive:judged.filter(ticket=>ticket.rating>=80).length,
      served,missed,total:tickets.length,
      eligibleExcellent:tickets.length>0&&served===tickets.length&&score>=80};
  }

  function settle(state,shift=state?.shift,options={}){
    const business=ensure(state),day=Math.max(1,count(options.day)||count(state.day)||1),key=String(day);
    if(isRecord(business.ledger[key]))return {...clone(business.ledger[key]),duplicate:true};
    const tickets=ticketsFor(shift);
    for(const ticket of tickets)migrateTicket(ticket,true);
    const total=tickets.length,served=tickets.filter(ticket=>ticket.status==="served").length,missed=total-served;
    const score=total?Math.round(tickets.reduce((sum,ticket)=>sum+clamp(Number(ticket.rating)||0,0,100),0)/total):0;
    const earnings=count(shift?.earnings),damage=count(shift?.damage),cash=count(state.coins),previousReputation=count(state.reputation);
    let result="passed",bonus=0,assessedPenalty=0,penalty=0,reputationDelta=0,herbReward=0,hornReward=0;
    if(total){
      if(score<target||served/total<.6){
        result="failed";assessedPenalty=Math.ceil(12+day*2+Math.max(0,target-score)*.25);
        penalty=Math.min(cash,assessedPenalty);reputationDelta=-2;
      }else if(served===total&&score>=80){
        result=tickets.every(ticket=>ticket.ratingQuality==="perfect")&&score>=93?"perfect":"excellent";
        bonus=Math.ceil(10+day*2+earnings*.1);reputationDelta=result==="perfect"?3:2;
        if(result==="perfect"){bonus=Math.ceil(bonus*1.35);herbReward=1;hornReward=1;}
      }else bonus=Math.max(4,Math.round(earnings*.05));
    }
    state.coins=cash+bonus-penalty;
    state.reputation=Math.max(0,previousReputation+reputationDelta);
    reputationDelta=state.reputation-previousReputation;
    if(herbReward||hornReward){
      if(!isRecord(state.stock))state.stock={};
      if(herbReward)state.stock.herb=count(state.stock.herb)+herbReward;
      if(hornReward)state.stock.horn=count(state.stock.horn)+hornReward;
    }
    const comments=tickets.map((ticket,index)=>({patron:Number.isInteger(ticket.patron)?ticket.patron:index%4,
      recipe:typeof ticket.recipe==="string"?ticket.recipe:"drink",rating:ticket.rating,text:ticket.feedback}));
    const verdict={day,result,label:total?labels[result]:"无客夜",score,target,bonus,penalty,penaltyPaid:penalty,assessedPenalty,
      reputationDelta,herbReward,hornReward,served,missed,total,damage,earnings,netBeforeWages:earnings+bonus-damage-penalty,
      comments,duplicate:false};
    business.nights++;business.successes+=Number(total>0&&result!=="failed");business.failures+=Number(result==="failed");
    business.streak=total&&result!=="failed"?business.streak+1:0;
    business.ledger[key]=clone(verdict);business.last=clone(verdict);
    return clone(verdict);
  }

  window.ServiceVerdict=Object.freeze({version:1,target,ensure,rateTicket,missTicket,preview,settle});
})();
