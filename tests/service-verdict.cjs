"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const context=vm.createContext({window:{},Date,Math,JSON,Number,Object,Array,String});
vm.runInContext(fs.readFileSync("game/service-verdict.js","utf8"),context);
const V=context.window.ServiceVerdict;
const results=[];
const copy=value=>JSON.parse(JSON.stringify(value));
function test(name,fn){try{fn();results.push({name,passed:true});}catch(error){results.push({name,passed:false,error:String(error),stack:error.stack});}}
function state(extra={}){return {day:1,coins:100,reputation:8,stock:{herb:2,boar:4},...extra};}
function served(quality="good",mood="calm",id=0){
 const ticket={id,patron:id%4,recipe:id%2?"stew":"ribs",status:"served",servedQuality:quality,time:60,patience:60};
 V.rateTicket(ticket,{quality},{mood});return ticket;
}
test("Old saves migrate without changing economy and preview starts unjudged",()=>{
 const s=state(),before=copy(s);V.ensure(s);const p=V.preview(s,{tickets:[{status:"waiting",recipe:"ribs"}]});
 assert.equal(p.score,null);assert.equal(p.judged,0);assert.equal(p.target,60);
 assert.equal(s.coins,before.coins);assert.equal(s.reputation,before.reputation);assert.deepEqual(s.stock,before.stock);
});
test("Each quality and wait tier has a distinct stable true rating and feedback",()=>{
 for(const [quality,base] of [["perfect",95],["good",82],["poor",35]])for(const [mood,cost] of [["calm",0],["impatient",16],["furious",35]]){
  const t=served(quality,mood);assert.equal(t.rating,Math.max(0,base-cost));assert.ok(t.feedback.length>5);
  V.rateTicket(t,{quality:"perfect"},{mood:"calm"});assert.equal(t.rating,Math.max(0,base-cost));
 }
 const expired={id:2,patron:1,status:"missed",recipe:"drink"};V.missTicket(expired);assert.equal(expired.rating,0);assert.equal(expired.feedbackTone,"negative");
});
test("Drink reviews describe pouring and foam rather than meat or cooking",()=>{
 for(const [quality,mood] of [["poor","calm"],["good","calm"],["perfect","calm"],["good","impatient"]]){
  for(let id=0;id<3;id++){
   const ticket={id,patron:0,status:"served",recipe:"drink"};V.rateTicket(ticket,{quality},{mood});
   assert.doesNotMatch(ticket.feedback,/肉|火候|热的|外焦里嫩/);
  }
 }
 const t={id:0,recipe:"drink",status:"served"};V.rateTicket(t,{quality:"perfect"},{mood:"calm"});assert.match(t.feedback,/泡沫/);
});
test("Preview averages only judged guests and migrates served old tickets",()=>{
 const s=state(),late={status:"served",servedQuality:"good",time:12,patience:60,recipe:"ribs"};
 const missed={status:"missed",recipe:"stew"};
 const p=V.preview(s,{tickets:[late,missed,{status:"waiting",recipe:"drink"}]});
 assert.equal(late.rating,47);assert.equal(p.score,24);assert.equal(p.judged,2);assert.equal(p.complaints,2);assert.equal(p.total,3);assert.equal(p.eligibleExcellent,false);
 const legacy={status:"served",servedQuality:"perfect"};V.missTicket(legacy);assert.equal(legacy.rating,95);
});
test("Excellent full service awards real money and reputation",()=>{
 const s=state({day:2}),shift={tickets:[served("good","calm",0),served("good","calm",1)],earnings:120,damage:0};
 const result=V.settle(s,shift,{day:2});assert.equal(result.result,"excellent");assert.equal(result.score,82);assert.equal(result.bonus,26);assert.equal(result.hornReward,0);
 assert.equal(s.coins,126);assert.equal(s.reputation,10);assert.equal(result.netBeforeWages,146);assert.equal(result.penalty,0);
});
test("Perfect night adds a 35% bonus premium and rare ingredient prize exactly once",()=>{
 const s=state({day:5}),shift={tickets:[served("perfect","calm",0),served("perfect","calm",1)],earnings:200,damage:0};
 const result=V.settle(s,shift);assert.equal(result.result,"perfect");assert.equal(result.bonus,54);assert.equal(result.reputationDelta,3);assert.equal(result.herbReward,1);assert.equal(result.hornReward,1);
 assert.equal(s.coins,154);assert.equal(s.reputation,11);assert.equal(s.stock.herb,3);assert.equal(s.stock.horn,1);assert.equal(result.netBeforeWages,254);
 const duplicate=V.settle(s,shift);assert.equal(duplicate.duplicate,true);assert.equal(s.coins,154);assert.equal(s.stock.herb,3);assert.equal(s.stock.horn,1);
});
test("Ordinary passing service earns the smaller bonus",()=>{
 const s=state(),shift={tickets:[served("good","calm",0),served("good","calm",1),served("good","calm",2),{status:"missed",recipe:"drink"}],earnings:80,damage:4};
 const result=V.settle(s,shift);assert.equal(result.score,62);assert.equal(result.result,"passed");assert.equal(result.bonus,4);assert.equal(result.reputationDelta,0);assert.equal(result.netBeforeWages,80);
 assert.equal(s.coins,104);assert.equal(result.comments[3].rating,0);assert.ok(result.comments[3].text.length>5);
});
test("Failed service charges the real available balance and reports damage separately",()=>{
 const s=state({coins:5,reputation:1}),shift={tickets:[served("poor")],earnings:20,damage:4};
 const result=V.settle(s,shift);assert.equal(result.result,"failed");assert.equal(result.assessedPenalty,21);assert.equal(result.penalty,5);assert.equal(result.penaltyPaid,5);
 assert.equal(s.coins,0);assert.equal(s.reputation,0);assert.equal(result.reputationDelta,-1);assert.equal(result.damage,4);assert.equal(result.netBeforeWages,11);
});
test("Abandoned or still-waiting orders count as zero in final settlement",()=>{
 const s=state(),shift={tickets:[served("perfect"),{status:"active",recipe:"drink"},{status:"waiting",recipe:"stew"}],earnings:30};
 const result=V.settle(s,shift);assert.equal(result.score,32);assert.equal(result.served,1);assert.equal(result.missed,2);assert.equal(result.result,"failed");
 assert.equal(result.comments[1].rating,0);assert.equal(result.comments[2].rating,0);
});
test("Repeated settlement, save reload and final-night retries never repeat money or prizes",()=>{
 const s=state({day:12}),first={tickets:[served("poor")],earnings:20};
 const one=V.settle(s,first),money=s.coins,reputation=s.reputation,herb=s.stock.herb;
 const reloaded=copy(s),duplicate=V.settle(reloaded,{tickets:[served("perfect")],earnings:200},{day:12});
 assert.equal(duplicate.duplicate,true);assert.equal(duplicate.result,one.result);assert.equal(reloaded.coins,money);assert.equal(reloaded.reputation,reputation);assert.equal(reloaded.stock.herb,herb);
 duplicate.label="tampered";assert.notEqual(reloaded.business.ledger['12'].label,"tampered");
 const next=V.settle(reloaded,{tickets:[served("good")],earnings:80},{day:13});assert.equal(next.duplicate,false);assert.equal(next.result,"excellent");assert.ok(reloaded.coins>money);
});
test("An empty shift cannot farm rewards or charge a customer penalty",()=>{
 const s=state(),result=V.settle(s,{tickets:[],earnings:0});
 assert.equal(result.bonus,0);assert.equal(result.penalty,0);assert.equal(result.reputationDelta,0);assert.equal(result.herbReward,0);assert.equal(result.hornReward,0);assert.equal(s.coins,100);
});
const report={files:["service-verdict.js"],results,allPassed:results.every(row=>row.passed)};
fs.mkdirSync("tests/.results",{recursive:true});
fs.writeFileSync("tests/.results/service-verdict.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(report,null,2));process.exitCode=report.allPassed?0:1;
