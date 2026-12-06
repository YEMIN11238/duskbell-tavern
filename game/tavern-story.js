(() => {
  "use strict";

  const names = ["守钟人", "羊角工匠", "飞蛾信使", "披斗篷的旅客"];
  const recipeNames = {ribs:"香草烤肋排",stew:"石壳兔炖汤",eel:"焦糖灯鳗",chowder:"灯鳗奶汤",drink:"暮麦酒"};
  const mainIds = ["dusk-0", "dusk-1", "dusk-2", "dusk-3", "dusk-4"];
  const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const count = value => Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  const dayOf = state => Math.max(1, count(state?.day));
  const completed = (state, index) => state?.contracts?.[index] === true;
  const seenIn = state => Array.isArray(state?.story?.seen) ? state.story.seen : [];

  function ensure(state) {
    if (!isRecord(state.story)) state.story = {};
    const story = state.story;
    const oldSeen = Array.isArray(story.seen) ? story.seen : Array.isArray(story.completed) ? story.completed : [];
    story.seen = [...new Set(oldSeen.filter(id => typeof id === "string" && id.length > 0))];
    const daily = {};
    if (Array.isArray(story.daily)) {
      for (const day of story.daily) if (Number.isInteger(day) && day > 0) daily[day] = true;
    } else if (isRecord(story.daily)) {
      for (const [day, value] of Object.entries(story.daily)) {
        if (/^[1-9]\d*$/.test(day) && (value === true || typeof value === "string" && value.length > 0)) daily[day] = value;
      }
    }
    story.daily = daily;
    story.version = 1;
    return story;
  }

  function nextChapter(state) {
    const seen = seenIn(state);
    return mainIds.findIndex(id => !seen.includes(id));
  }

  function objective(state) {
    const chapter = nextChapter(state);
    let task;
    if (chapter === 0) task = "和守钟人聊聊，问清暮钟为什么没响。";
    else if (chapter === 1) task = completed(state,0)
      ? "赤木峡谷的委托已完成，回前厅听羊角工匠说说旧桥下的发现。"
      : "前往赤木峡谷，完成铁鬃角猪委托，查找旧栈桥附近的线索。";
    else if (chapter === 2) task = completed(state,1)
      ? "雾沼的委托已完成，回前厅问飞蛾信使，丢失的邮袋里装着什么。"
      : "前往提灯雾沼，完成灯冠鳗委托，让飞蛾信使找回陷进泥里的邮袋。";
    else if (chapter === 3) task = completed(state,2)
      ? "钟场的委托已完成，回前厅把找回的钟舌交给守钟人。"
      : "前往失声钟场，击败独眼钟壳妖，找回被抢走的钟舌。";
    else if (chapter === 4) task = state?.finished
      ? "最后一晚的营业结束了，回前厅和熟客一起听修好的暮钟。"
      : dayOf(state)<12
        ? "继续狩猎和营业；第十二晚备好至少四份菜，招待最后的熟客，让守钟人装回钟舌。"
        : "备好至少四份菜，完成第十二晚最后的营业，让晚归的熟客吃上热饭。";
    else task = "暮钟已经恢复。继续出猎、试新菜，照顾来往的熟客。";
    const contracts = [0,1,2].filter(index => completed(state,index)).length;
    return task + `（猎场委托 ${contracts}/3，已招待 ${count(state?.totalServed)} 单）`;
  }

  function mainConversation(state, chapter) {
    const objectiveText = objective(state);
    const entries = [
      {
        speaker:0, title:"暮钟失声", reward:{stock:{herb:1}},
        lines:[
          {speaker:0,text:"昨晚暮钟响到一半就哑了。我上去一看，钟舌没了。"},
          {speaker:"chef",text:"先坐吧。肚子空着，找东西也没劲。"},
          {speaker:0,text:"北边旧桥有拖痕。你去赤木峡谷打猎，替我留心一下。这点炭苔带上，路上用得着。"},
          {speaker:"chef",text:"好。天黑前我回来开火，你还坐这个位置。"}
        ]
      },
      {
        speaker:1, title:"旧桥下的铜片", reward:{stock:{ore:1}},
        lines:[
          {speaker:1,text:"铁鬃角猪一倒，旧桥总算能过了。我在桥底捡到块铜片，敲一下，声音跟暮钟一样。"},
          {speaker:"chef",text:"是从钟上崩下来的？那东西还去了哪儿？"},
          {speaker:1,text:"铜片上挂着邮袋的红线。飞蛾昨晚从提灯雾沼绕路，到现在还在找丢的信。余下这块铁料给你，我去把桥补牢。"},
          {speaker:"chef",text:"先吃完这碗。下一趟我去雾沼，看看是什么拦了她的路。"}
        ]
      },
      {
        speaker:2, title:"没送到的信", reward:{coins:8},
        lines:[
          {speaker:2,text:"邮袋找到了！你清掉浅滩的灯冠鳗，我才敢下去捞。信还干着，太好了。"},
          {speaker:"chef",text:"慢点说。有没有暮钟的消息？"},
          {speaker:2,text:"有封钟场看门人的求救信。独眼钟壳妖抢了钟舌，藏进钟楼中庭了。这八枚铜钱是找回邮袋的酬金，别推给我。"},
          {speaker:"chef",text:"那就收下。你把信送到，我去钟场，让它把东西吐出来。"}
        ]
      },
      {
        speaker:0, title:"钟舌回家", reward:{},
        lines:[
          {speaker:0,text:"就是它。钟舌上这个缺口，我摸了三十年。你真从钟壳妖手里抢回来了。"},
          {speaker:"chef",text:"它可不肯松手。现在能挂回去了？"},
          {speaker:1,text:"钟架还得加固。第十二晚我们装好，你把炉火照顾住，别让最后那几位空着肚子听钟。"},
          {speaker:"chef",text:"你们修钟，我做饭。到时候谁也别提前走。"}
        ]
      },
      {
        speaker:3, title:"最后一桌的钟声", reward:{reputation:1},
        lines:[
          {speaker:3,text:"刚才走到岔路，忽然听见钟响。我就知道，这里还留着一口热的。"},
          {speaker:"chef",text:"最后几单做完了。你的汤也还热，坐吧。"},
          {speaker:0,text:"钟舌是大家找回来的。以后炉火一亮，我就让晚归的人听得见。"},
          {speaker:3,text:"那我下次不用问路了。留个靠炉子的位置就行。"}
        ]
      }
    ];
    return {id:mainIds[chapter], ...entries[chapter], objective:objectiveText};
  }

  function dailyConversation(state) {
    const day = dayOf(state), speaker = (day-1)%4;
    const served = count(state.totalServed);
    const fire = ["grill","pot","spare"].some(station => state.kitchenRisk?.[station]?.fire === true);
    const bell = state.finished
      ? "今天有人按着钟声来吃饭了。以前我都得挨户喊。"
      : completed(state,2)
        ? "钟舌在就不怕了。钟架没装稳之前，我还是挨户敲门，免得有人错过晚饭。"
        : completed(state,1)
          ? "看门人的信我看了。钟场回声重，听见响动，先看清是谁在敲。"
          : completed(state,0)
            ? "旧桥修好，回家就不用绕远了。等飞蛾找到信，咱们再算下一步。"
            : "钟绳今天又被风扯了一下。我打了个结，省得有人把风声当饭点。";
    const entries = [
      {title:"钟绳打了个结",lines:[
        {speaker:0,text:bell},
        {speaker:"chef",text:"真到饭点，你闻着汤味来也成。"},
        {speaker:0,text:served>0?`你已经给大家做了${served}单饭了。钟没修好的时候，这炉火也没让人饿着。`:"那我就先认这阵汤味。钟能晚修，饭可不能一直等。"}
      ]},
      {title:fire?"别让火追着锅跑":"歪了一点的桌脚",lines:[
        {speaker:1,text:fire?"后厨那团火都爬出炉口了。先把火压住，客人等一会儿，总比把屋顶等没了强。":"这张桌子一晃，我的角都跟着颤。明天我带片木楔来。"},
        {speaker:"chef",text:fire?"知道了。我去拿灭火的家伙，你先把袖子收好。":"别拿骨头垫。上回被门外那只兔子叼走了。"},
        {speaker:1,text:fire?"别急着重新下锅。火灭了再来，一份焦饭不值一间食堂。":"行，木楔算我的。你给我留份顶饱的，咱们扯平。"}
      ]},
      {title:"一封没写地址的信",lines:[
        {speaker:2,text:"有封信只写了‘能闻到烤肉的地方’。我绕了半天，最后还是飞回你窗口。"},
        {speaker:"chef",text:"下回让他画个锅，省得你一头撞进别人烟囱。"},
        {speaker:2,text:completed(state,1)?"我把邮袋挂高些了，今天一封都没湿。送完这趟，我回来喝汤。":"我会先避开雾沼。迟一点总比把信泡成汤强，对吧？"}
      ]},
      {title:"灯还亮着",lines:[
        {speaker:3,text:"我在岔路那头站了会儿。你窗里的光，比路牌容易认。"},
        {speaker:"chef",text:"路牌不会动，你怎么还认不清？"},
        {speaker:3,text:"昨晚它冲我眨眼。我不太放心。灯倒一直在这里，我就跟着走过来了。"},
        {speaker:"chef",text:"那今晚别再走回岔路了。吃完慢慢坐，等雾散些。"}
      ]}
    ];
    return {id:`daily-${day}-${speaker}`,speaker,...entries[speaker],reward:{},objective:objective(state)};
  }

  function conversation(state) {
    const story = ensure(state);
    const chapter = nextChapter(state);
    const eligible = chapter === 0 || chapter >= 1 && chapter <= 3 && completed(state,chapter-1) || chapter === 4 && state.finished === true;
    if (chapter >= 0 && eligible) return mainConversation(state,chapter);
    return story.daily[dayOf(state)] ? null : dailyConversation(state);
  }

  function complete(state, id) {
    const current = conversation(state);
    if (!current || current.id !== id) return false;
    const story = state.story;
    if (mainIds.includes(id)) story.seen.push(id);
    else story.daily[dayOf(state)] = id;
    const reward = current.reward;
    if (reward.coins) state.coins = count(state.coins) + reward.coins;
    if (reward.reputation) state.reputation = count(state.reputation) + reward.reputation;
    if (reward.stock) {
      if (!isRecord(state.stock)) state.stock = {};
      for (const [item, amount] of Object.entries(reward.stock)) state.stock[item] = count(state.stock[item]) + amount;
    }
    return true;
  }

  function orderLine(state, ticket = {}, patron, recipe) {
    const name = typeof patron === "string" ? patron : patron?.name;
    const named = names.indexOf(name);
    const supplied = Number.isInteger(patron) ? patron : named >= 0 ? named : ticket.patron;
    const index = Number.isInteger(supplied) && supplied >= 0 && supplied < 4 ? supplied : 0;
    const day = dayOf(state), repeat = count(state?.regulars?.[index]) > 0;
    const dish = typeof recipe === "string" ? recipeNames[recipe] || recipe
      : recipe?.name || recipeNames[ticket.recipe] || "热食";
    const portion = (ticket.recipe === "drink" ? "一杯" : "一份") + dish;
    const limit = Number.isFinite(ticket.patience) && ticket.patience > 0 ? ticket.patience : ticket.recipe === "drink" ? 47 : 60;
    const ratio = Number.isFinite(ticket.time) ? ticket.time/limit : 1;
    const mood = ticket.mood === "furious" || ticket.mood === "impatient" ? ticket.mood
      : ratio <= .25 ? "furious" : ratio <= .5 ? "impatient" : "calm";
    const context = state?.finished ? "刚才的钟声，听着踏实。"
      : completed(state,2) ? "等钟架修好，晚归的人就有方向了。"
        : completed(state,1) ? "钟场的信总算送到了。"
          : completed(state,0) ? "旧桥能走，来这里也近了些。"
            : "外面还没钟声，这里的火倒一直亮着。";
    const openings = [
      repeat?"老位置给我留着就成。":"我是替这一带守钟的，头回来尝尝。",
      repeat?"还是我，今天又干了一身灰。":"我修桥的。角宽一点，给我留点地方。",
      repeat?"我把邮袋放好了，这回坐稳了再吃。":"打扰，我送信的。翅膀没沾到你的汤吧？",
      repeat?"你还记得我就好，窗边那个位置还空着吗？":"我循着灯光来的。这里能坐一会儿吗？"
    ];
    const orders = [
      portion+"，别放辣。",
      portion+"，份量足点，我还得回去干活。",
      portion+"，方便的话快一些，信还没送完。",
      portion+"，还有热的吗？我可以等。"
    ];
    const waiting = mood === "furious" ? [
      "可这回我等得太久了。还做不出来，我得先回钟楼。",
      "我手里的灰都搓干净了，菜还没影。再等下去，桥上的活就耽误了。",
      "真来不及了！这单再不上，我只能空着肚子飞了。",
      "汤要是没有了，直说就好。别让我一直对着空盘子。"
    ] : mood === "impatient" ? [
      "劳驾看看我这单，夜里巡更不能再迟了。",
      "菜做到哪一步了？我可真饿了。",
      "我能问一下还要多久吗？邮袋里的信已经催我两遍了。",
      "我等了一阵了。要是还没做，先给我口热水也行。"
    ] : [context,"先吃饱，活才干得动。","这回要是准时送完，我就多坐一会儿。",context];
    const greeting=repeat&&day%3===0?["巡更回来，就惦记这一口。","今天的活总算干完了。","信送完了，这回不赶时间。","我又循着灯光来了。"][index]:openings[index];
    return greeting + orders[index] + waiting[index];
  }

  window.TavernStory = Object.freeze({ensure,orderLine,conversation,complete,objective});
})();
