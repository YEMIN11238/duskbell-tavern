(() => {
  "use strict";
  const patrons=["守钟人","羊角工匠","飞蛾信使","披斗篷的旅客"];
  const recipes={ribs:"香草烤肋排",stew:"石壳兔炖汤",eel:"焦糖灯鳗",chowder:"灯鳗奶汤",drink:"暮麦酒",skewers:"炭苔烤肉串",boneBroth:"白骨浓汤",infernoRibs:"焰角蜜烤肋排",midnightChowder:"午夜灯鳗浓汤"};
  const labels={failed:"差评赔付",passed:"平稳营业",excellent:"满堂好评",perfect:"完美之夜"};
  const explanations={failed:"客人的抱怨留下了账单。收好厨房，明晚把热菜准时送到。",passed:"炉火和客人都照顾到了。食堂又稳稳地开过一夜。",excellent:"每一位客人都吃上了热饭，好口碑正在荒野里传开。",perfect:"每一道菜都恰到好处，每一位客人都满意而归。"};
  const finite=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
  const count=value=>Math.max(0,Math.round(finite(value)));
  const signed=value=>{const n=Math.round(finite(value));return `${n>0?"+":""}${n}`;};
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  function emblem(kind){
    const center=kind==="failed"?'<path fill="#e4a18b" d="m42 28 18 18 18-18 6 6-18 18 18 18-6 6-18-18-18 18-6-6 18-18-18-18Z"/>':
      kind==="perfect"?'<path fill="#f8d58e" d="m26 42 17 9 17-27 17 27 17-9-8 37H34Z"/><path fill="#ffe6b0" d="m42 88 18-5 18 5-18 10Z"/>':
      '<path fill="#f0cf8a" d="m60 24 12 24 27 4-20 19 5 27-24-13-24 13 5-27-20-19 27-4Z"/>';
    return `<svg viewBox="0 0 120 124" aria-hidden="true"><path fill="#170e1d" stroke="#b7815c" stroke-width="2" d="m60 4 45 19-5 65-40 31-40-31-5-65Z"/><path fill="${kind==="failed"?"#6c2c40":"#6f4435"}" d="m60 11 37 17-4 55-33 27-33-27-4-55Z"/><path fill="#281726" d="m60 20 28 12-3 47-25 21-25-21-3-47Z"/>${center}</svg>`;
  }
  function ratingInfo(rating){
    if(typeof rating==="number")return {label:rating>=80?"好评":rating>=60?"满意":"差评",kind:rating>=60?"positive":"negative"};
    const key=String(rating||"").toLowerCase();
    if(["perfect","excellent","good","positive","happy"].includes(key))return {label:key==="perfect"?"赞不绝口":"好评",kind:"positive"};
    if(["poor","bad","negative","complaint","missed","angry"].includes(key))return {label:"差评",kind:"negative"};
    return {label:"评价",kind:"neutral"};
  }
  function row(label,value,kind=""){return `<div class="service-account-row ${kind}"><span>${label}</span><b>${esc(value)}</b></div>`;}
  function render({result={},last={},coins=0,practice=false}={}){
    const r=result||{},summary=last||{},kind=Object.hasOwn(labels,r.result)?r.result:"passed";
    const score=Math.min(100,Math.max(0,Math.round(finite(r.score)))),target=Math.min(100,Math.max(0,count(r.target)||60));
    const earned=count(summary.earned??r.earnings),damage=count(r.damage??summary.damage),wages=count(summary.wages),bonus=count(r.bonus),penalty=count(r.penaltyPaid??r.penalty);
    const rep=Math.round(finite(r.reputationDelta)),herbs=count(r.herbReward),horns=count(r.hornReward),net=Math.round(finite(summary.net,finite(r.netBeforeWages,earned+bonus-penalty-damage)-wages));
    const comments=Array.isArray(r.comments)?r.comments.filter(comment=>comment&&typeof comment.text==="string"&&comment.text.trim()).slice(0,3):[];
    const day=count(r.day??summary.day),title=r.label||labels[kind],assessed=count(r.assessedPenalty??penalty);
    const rewards=[bonus?`<span class="service-reward"><i>◆</i><b>+${bonus}</b> 铜钱奖金</span>`:"",rep?`<span class="service-reward" data-negative="${rep<0}"><i>✦</i><b>${signed(rep)}</b> 声望</span>`:"",herbs?`<span class="service-reward"><i>❧</i><b>+${herbs}</b> 炭苔</span>`:"",horns?`<span class="service-reward"><i>◆</i><b>+${horns}</b> 完整兽角</span>`:""].filter(Boolean).join("");
    return `<div class="modal-wrap service-results-wrap"><section class="service-results" data-result="${kind}" role="dialog" aria-modal="true" aria-label="本夜营业结算">
      <header class="service-results-header"><span class="service-night">${practice?"教学演练":day?`第 ${day} 夜` :"今夜"} · 已打烊</span><span class="service-wallet">现有铜钱 <b>${count(coins)}</b></span></header>
      <div class="service-results-scroll"><div class="service-verdict"><div class="service-verdict-emblem">${emblem(kind)}</div><div class="service-verdict-copy"><span>${practice?"演练评价":"食堂营业评价"}</span><h2>${esc(title)}</h2><p>${esc(explanations[kind])}</p>${count(r.total)?`<small class="service-order-summary">上菜 ${count(r.served)} / ${count(r.total)} · 离席 ${count(r.missed)} 位</small>`:""}</div><div class="service-score"><b>${score}</b><span>满意度 / 100</span></div></div>
      <div class="service-score-meter" role="progressbar" aria-label="本夜满意度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${score}"><i style="width:${score}%"></i><span class="service-score-target" style="left:${target}%"><small>合格 ${target}</small></span></div>
      <div class="service-results-columns"><section class="service-ledger"><h3>今晚的账本</h3>${row("营业收入",`+${earned}`)}${row("额外奖金",bonus?`+${bonus}`:"0",bonus?"is-positive":"")}${row("损坏支出",damage?`−${damage}`:"0",damage?"is-negative":"")}${row("差评赔付",penalty?`−${penalty}`:"0",penalty?"is-negative":"")}${row(summary.paid!==undefined?"实付工资":"员工工资",wages?`−${summary.paid!==undefined?count(summary.paid):wages}`:"0")}
        ${row("本夜净收益",signed(net),`service-account-total ${net<0?"is-negative":"is-positive"}`)}${assessed>penalty?`<p class="service-ledger-note">应赔 ${assessed} 铜钱，现已按余额实际扣除 ${penalty} 铜钱。</p>`:""}${count(summary.arrears)?`<p class="service-ledger-note">尚欠工资 ${count(summary.arrears)} 铜钱，可在员工页补发。</p>`:""}${practice?'<p class="service-ledger-note">这是教学演练，不会改动你的正式存档。</p>':""}</section>
      <section class="service-reviews"><h3>客人怎么说</h3>${comments.length?comments.map(comment=>{
        const rating=ratingInfo(comment.rating),name=typeof comment.patron==="number"?patrons[comment.patron]||"食堂客人":comment.patron||"食堂客人",recipe=recipes[comment.recipe]||comment.recipe||"";
        return `<article class="service-review" data-rating="${rating.kind}"><div><strong>${esc(name)}</strong><span>${esc(rating.label)}</span></div><p>“${esc(comment.text)}”</p>${recipe?`<small>${esc(recipe)}</small>`:""}</article>`;
      }).join(""):'<p class="service-no-reviews">客人离开时没有留下更多评语。</p>'}</section></div>
      ${rewards?`<div class="service-rewards" aria-label="本夜额外奖励">${rewards}</div>`:""}</div>
      <footer class="service-results-footer"><p>${practice?"把这一夜的经验带回正式营业。":kind==="failed"?"调整菜单和岗位，再开一晚。":"账已结清，明晚见。"}</p><div><button type="button" class="service-secondary" data-action="title-menu">返回首页</button><button type="button" class="service-primary" data-action="results-continue" data-focus>${practice?"完成演练":"收好账本"}<span aria-hidden="true"> ›</span></button></div></footer>
    </section></div>`;
  }
  window.ServiceResults=Object.freeze({render});
})();
