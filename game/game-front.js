(() => {
  "use strict";
  const W=1280,H=720,TAU=Math.PI*2;
  const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
  const ease=value=>{const x=clamp(value);return x*x*(3-2*x);};
  const lerp=(a,b,t)=>a+(b-a)*t;
  const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const pictures=new Map();
  function image(path,fallback){
    if(pictures.has(path))return pictures.get(path);
    const asset=new Image();if(fallback)asset.onerror=()=>{asset.onerror=null;asset.src=fallback;};asset.src=path;pictures.set(path,asset);return asset;
  }
  const title=image("art/title-v18.png","art/title-v18.jpg");
  const hall=image("art/room-service-lane-v14.jpg"),kitchen=image("art/kitchen-painted-room.jpg");
  const meal=image("art/meal-ribs.png");
  const hunter=Object.fromEntries(["idle","walk1","walk2","walk3","run1","run2","run3","run4","run5","run6"].map(name=>[name,image("art/hunter-v12/"+name+".png")]));
  const ready=picture=>picture?.complete&&picture.naturalWidth>0;
  const sfx=(name,options)=>window.GameAudio?.sfx(name,options);
  function polygon(context,points,fill){context.fillStyle=fill;context.beginPath();context.moveTo(...points[0]);for(const point of points.slice(1))context.lineTo(...point);context.closePath();context.fill();}
  function cover(context,picture,{zoom=1,panX=0,panY=0}={}){
    if(!ready(picture)){context.fillStyle="#0d0919";context.fillRect(0,0,W,H);return;}
    const scale=Math.max(W/picture.naturalWidth,H/picture.naturalHeight)*zoom;
    const width=picture.naturalWidth*scale,height=picture.naturalHeight*scale;
    context.drawImage(picture,(W-width)/2+panX,(H-height)/2+panY,width,height);
  }
  function vignette(context,power=.65){
    const gradient=context.createRadialGradient(W*.58,H*.42,H*.15,W*.5,H*.5,W*.7);
    gradient.addColorStop(0,"#08061100");gradient.addColorStop(1,`rgba(5,4,13,${power})`);context.fillStyle=gradient;context.fillRect(0,0,W,H);
  }
  function glow(context,x,y,radius,alpha=.17){
    const gradient=context.createRadialGradient(x,y,0,x,y,radius);gradient.addColorStop(0,`rgba(255,178,79,${alpha})`);gradient.addColorStop(1,"rgba(244,124,48,0)");
    context.fillStyle=gradient;context.fillRect(x-radius,y-radius,radius*2,radius*2);
  }
  function atmosphere(context,time,reduced=false,inside=false){
    const moving=reduced ? .4 : time;
    context.save();
    for(let i=0;i<24;i++){
      const period=5+(i%7)*.7,phase=(moving/period+i*.137)%1;
      const x=(i*157.3+moving*(i%2?9:-7))%W,y=H-130-phase*(inside?270:440);
      const alpha=Math.sin(phase*Math.PI)*(inside ? .5 : .34),size=i%4===0?2.5:1.5;
      context.globalAlpha=alpha;polygon(context,[[x-size,y],[x,y-size*1.8],[x+size,y],[x,y+size*1.8]],i%3?"#d9a15c":"#f8d59b");
    }
    context.globalAlpha=1;
    if(!inside)for(let i=0;i<4;i++){
      const x=((moving*7+i*379)%1700)-200,y=185+i*67;
      const gradient=context.createLinearGradient(x,y,x+480,y+28);gradient.addColorStop(0,"#66546b00");gradient.addColorStop(.45,"#66546b12");gradient.addColorStop(1,"#66546b00");
      polygon(context,[[x,y+10],[x+90,y-10],[x+205,y-4],[x+290,y-20],[x+440,y+5],[x+480,y+28],[x+170,y+34]],gradient);
    }
    context.restore();
  }
  function fire(context,time,strength=1){
    context.save();context.translate(177,384);context.scale(.83,.83);glow(context,0,-34,124,.3*strength);
    for(let i=0;i<5;i++){
      const x=-42+i*20,beat=Math.sin(time*6+i*1.7),height=38+(i%3)*15+beat*9;
      polygon(context,[[x-17,0],[x-27,-height*.5],[x-11,-height*.38],[x-3,-height-14],[x+7,-height*.5],[x+17,-height*.72],[x+25,-9],[x+8,8]],i%2?"#f09236":"#efb350");
      polygon(context,[[x-8,0],[x-11,-height*.35],[x+2,-height*.65],[x+10,-height*.2],[x+11,5]],"#ffe4a0");
    }
    context.restore();
  }
  function steam(context,x,y,time,scale=1){
    context.save();context.translate(x,y);context.scale(scale,scale);
    for(let i=0;i<3;i++){
      const phase=(time*.3+i*.32)%1,drift=Math.sin(phase*5+i)*8;
      context.globalAlpha=(1-phase)*.45;
      polygon(context,[[drift-2,-phase*62],[drift+7,-phase*62-12],[drift+2,-phase*62-23],[drift+12,-phase*62-35],[drift+7,-phase*62-29],[drift+9,-phase*62-18],[drift+2,-phase*62-5]],"#ffe0a7");
    }
    context.restore();
  }
  function drawHunter(context,x,y,time,moving=true,height=145,facing=1){
    const poses=["run1","run2","run3","run4","run5","run6"],picture=hunter[moving?poses[Math.floor(time*8)%poses.length]:"idle"];
    if(!ready(picture))return;
    const width=picture.naturalWidth*height/picture.naturalHeight;
    context.save();context.translate(x,y);context.scale(facing,1);
    context.fillStyle="#0b0815a1";context.beginPath();context.ellipse(0,2,width*.2,7,0,0,TAU);context.fill();
    context.drawImage(picture,-width/2,-height,width,height);context.restore();
  }
  function character(context,kind,x,y,time,{moving=false,carrying=false,facing="right",scale=1,stride=time*6}={}){
    return window.RoomCharacterArt?.draw(context,{kind,x,y,time,moving,carrying,facing,stride,scale});
  }
  function canvasRuntime(host,canvas,draw){
    const context=canvas.getContext("2d"),reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let destroyed=false,frame=0,active=true,last=performance.now(),elapsed=0;
    function resize(){
      const bounds=canvas.getBoundingClientRect(),dpr=Math.min(2.5,Math.max(1,window.devicePixelRatio||1));
      canvas.width=Math.max(1,Math.round(bounds.width*dpr));canvas.height=Math.max(1,Math.round(bounds.height*dpr));
    }
    function tick(timestamp){
      if(destroyed)return;
      const delta=active&&!document.hidden?Math.min(.075,(timestamp-last)/1000):0;last=timestamp;elapsed+=delta;
      context.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);context.imageSmoothingEnabled=true;context.imageSmoothingQuality="high";
      draw(context,elapsed,delta,!!reduce?.matches);
      if(!destroyed)frame=requestAnimationFrame(tick);
    }
    function blur(){active=false;last=performance.now();}
    function focus(){active=true;last=performance.now();}
    function hidden(){if(document.hidden)blur();else focus();}
    const observer=window.ResizeObserver?new ResizeObserver(resize):null;observer?.observe(canvas);
    window.addEventListener("resize",resize);window.addEventListener("blur",blur);window.addEventListener("focus",focus);document.addEventListener("visibilitychange",hidden);
    resize();frame=requestAnimationFrame(tick);
    return {context,get elapsed(){return elapsed;},get active(){return active&&!document.hidden;},
      setActive(value){active=!!value;last=performance.now();},
      destroy(){if(destroyed)return;destroyed=true;cancelAnimationFrame(frame);observer?.disconnect();window.removeEventListener("resize",resize);window.removeEventListener("blur",blur);window.removeEventListener("focus",focus);document.removeEventListener("visibilitychange",hidden);}};
  }
  function mount(host,options={}){
    const hasSave=!!options.hasSave,info=options.saveInfo||{};
    const root=document.createElement("main");root.className="game-front";root.setAttribute("aria-label","暮钟食堂主菜单");
    root.innerHTML=`<div class="front-stage"><canvas class="front-canvas" aria-hidden="true"></canvas><div class="front-title-shade"></div><section class="front-title-content"><header class="front-logo"><span class="front-logo-crown" aria-hidden="true">◆</span><h1>暮钟食堂</h1><p>DUSKBELL TAVERN</p></header><nav class="front-menu" aria-label="主菜单">${[
      ["continue","继续游戏",!hasSave],["new","新游戏",false],["tutorial","教学演练",false],["settings","设置",false],["credits","制作人员",false],["quit","退出游戏",false]
    ].map(([id,label,disabled])=>`<button type="button" data-front-action="${id}" ${disabled?"disabled":""}><span class="front-menu-arrow" aria-hidden="true">▶</span><span>${label}</span>${id==="continue"&&hasSave?`<small>第 ${Math.max(1,Math.floor(Number(info.day)||1))} 夜</small>`:""}</button>`).join("")}</nav></section><p class="front-input-hint"><kbd>↑</kbd><kbd>↓</kbd> 选择 <span>·</span> <kbd>Enter</kbd> 确认</p><span class="front-version">${esc(info.version||"0.18.0")}</span><section class="front-credits" role="dialog" aria-modal="true" aria-label="制作人员" hidden><div><span class="front-credits-mark">暮钟食堂</span><h2>炉火未熄，欢迎回来。</h2><p>一场发生在荒野与食堂之间的冒险。</p><p>原创角色与几何插画场景<br>配乐 RandomMind · 音效 Kenney<br>音乐与采样素材按 CC0 授权使用</p><button type="button" data-front-action="credits-close">返回主菜单</button></div></section></div>`;
    host.append(root);
    const canvas=root.querySelector("canvas"),buttons=[...root.querySelectorAll(".front-menu button")],credits=root.querySelector(".front-credits");
    let selected=hasSave?0:1,pointer={x:0,y:0},smooth={x:0,y:0},dead=false,suspended=false;
    function select(index,play=true){
      const old=selected;selected=(index+buttons.length)%buttons.length;
      if(buttons[selected].disabled)return select(selected+(index<old?-1:1),false);
      buttons.forEach((button,i)=>{button.dataset.selected=String(i===selected);button.tabIndex=i===selected?0:-1;});
      if(play&&old!==selected)sfx("uiTap",{intensity:.55});
    }
    function closeCredits(){credits.hidden=true;sfx("uiClose");buttons[selected]?.focus({preventScroll:true});}
    function activate(id){
      if(dead||suspended)return;
      if(id==="credits-close"){closeCredits();return;}
      sfx(id==="continue"||id==="new"?"bell":"uiOpen",{intensity:.65});
      if(id==="credits"){credits.hidden=false;root.querySelector('[data-front-action="credits-close"]').focus();return;}
      const callback={continue:options.onContinue,new:options.onNew,tutorial:options.onTutorial,settings:options.onSettings,quit:options.onQuit}[id];
      callback?.();
    }
    const runtime=canvasRuntime(host,canvas,(context,time,delta,reduced)=>{
      smooth.x+=(pointer.x-smooth.x)*Math.min(1,delta*3);smooth.y+=(pointer.y-smooth.y)*Math.min(1,delta*3);
      cover(context,title,{zoom:1.04,panX:reduced?0:Math.sin(time*.06)*7+smooth.x*9,panY:reduced?0:Math.sin(time*.04)*5+smooth.y*5});
      glow(context,1000,430,210,.12+Math.sin(time*2.1)*.013);atmosphere(context,time,reduced);vignette(context,.6);
    });
    function click(event){const button=event.target.closest("[data-front-action]");if(button&&!button.disabled)activate(button.dataset.frontAction);}
    function hover(event){const button=event.target.closest(".front-menu button");if(button&&!button.disabled)select(buttons.indexOf(button));}
    function move(event){const box=canvas.getBoundingClientRect();pointer={x:clamp((event.clientX-box.left)/box.width)*2-1,y:clamp((event.clientY-box.top)/box.height)*2-1};}
    function key(event){
      if(dead||suspended||!root.isConnected)return;
      if(!credits.hidden){if(event.code==="Escape"){event.preventDefault();event.stopImmediatePropagation();closeCredits();}return;}
      if(!["ArrowUp","ArrowDown","KeyW","KeyS","Enter","Space"].includes(event.code))return;
      event.preventDefault();event.stopImmediatePropagation();if(event.repeat)return;
      if(event.code==="ArrowUp"||event.code==="KeyW")select(selected-1);
      else if(event.code==="ArrowDown"||event.code==="KeyS")select(selected+1);
      else activate(buttons[selected].dataset.frontAction);
    }
    function destroy(){if(dead)return;dead=true;runtime.destroy();root.remove();root.removeEventListener("click",click);root.removeEventListener("pointerover",hover);root.removeEventListener("pointermove",move);window.removeEventListener("keydown",key,true);window.removeEventListener("pagehide",destroy);}
    root.addEventListener("click",click);root.addEventListener("pointerover",hover);root.addEventListener("pointermove",move);window.addEventListener("keydown",key,true);window.addEventListener("pagehide",destroy);select(selected,false);
    window.GameAudio?.setScene("hall");window.GameAudio?.setPaused(false);
    return {destroy,setScreen(screen){suspended=screen!=="title";root.hidden=suspended;runtime.setActive(!suspended);if(!suspended){credits.hidden=true;select(selected,false);}}};
  }
  const captions=[
    [.8,4.6,"赤木峡谷的暮钟，已经七夜没有响过。"],
    [4.9,8.1,"而荒野里的旅人，还在等一口热食。"],
    [9.2,12.6,"守钟人","门还没关吧？"],
    [13.1,16.7,"主厨","先坐。锅里的，马上好。"],
    [18.3,22,"今晚，先把这家食堂的火留住。"],
    [22.8,25.1,"第一夜 · 炉火未熄"]
  ];
  function play(host,options={}){
    const opening=options.kind==="opening",duration=opening?25.5:1.1;
    const root=document.createElement("section");root.className="game-front front-cinematic";root.dataset.kind=options.kind||"opening";
    root.setAttribute("role","dialog");root.setAttribute("aria-label",opening?"暮钟食堂开场动画":"场景过渡");root.setAttribute("aria-modal","true");
    root.innerHTML=`<div class="front-stage"><canvas class="front-canvas" aria-hidden="true"></canvas><div class="front-letterbox front-letterbox-top"></div><div class="front-letterbox front-letterbox-bottom"></div><p class="front-cinematic-caption" aria-live="polite"></p><button type="button" class="front-skip-hold" aria-label="按住 Esc 或按住此按钮跳过动画"><span class="front-skip-progress"></span><span>按住 <kbd>Esc</kbd> 跳过</span></button>${opening?"":'<span class="front-transition-word">'+({"hunt-out":"出猎","return":"归店","first-service":"开张"}[options.kind]||"暮钟食堂")+"</span>"}</div>`;
    host.append(root);
    const canvas=root.querySelector("canvas"),caption=root.querySelector(".front-cinematic-caption"),skip=root.querySelector(".front-skip-hold"),progress=root.querySelector(".front-skip-progress");
    let dead=false,done=false,held=false,holdTime=0,lastCaption="",lastFoot=-1;
    const cues=new Set();
    function cue(id,time,kind,intensity=1){if(!options.muted&&!cues.has(id)&&time>=id){cues.add(id);sfx(kind,{intensity});}}
    function outside(context,local,reduced,close=false){
      const ratio=clamp(local/8.5),walk=clamp((local-.6)/6.8);
      const camera={zoom:close?1.2:reduced?1.05:lerp(1.03,1.1,ease(ratio)),panX:close?-110:reduced?0:-ratio*24,panY:close?16:reduced?0:ratio*11};
      const project=(x,y)=>({x:(x-W/2)*camera.zoom+W/2+camera.panX,y:(y-H/2)*camera.zoom+H/2+camera.panY});
      cover(context,title,camera);
      atmosphere(context,local,reduced);glow(context,1010,428,220,.16);
      if(close){
        const traveller=project(947,508),guest=project(1057,500);
        drawHunter(context,traveller.x,traveller.y,local,false,181,1);
        character(context,"bell",guest.x,guest.y,local,{facing:"left",scale:1.45});
      }else{
        const p=ease(walk),from=p<.57?[376,624]:[708,537],to=p<.57?[708,537]:[1009,474],step=p<.57?p/.57:(p-.57)/.43;
        const place=project(lerp(from[0],to[0],step),lerp(from[1],to[1],step));
        drawHunter(context,place.x,place.y,local,walk<.99,142*camera.zoom,1);
      }
      vignette(context,.5);
    }
    function kitchenShot(context,local,reduced){
      const ratio=clamp(local/5),walk=clamp(local/3.9);
      cover(context,kitchen,{zoom:lerp(1.07,1.03,ease(ratio)),panX:lerp(-25,0,ease(ratio)),panY:4});
      const dark=1-ease(local/2);context.fillStyle=`rgba(8,5,17,${dark*.58})`;context.fillRect(0,0,W,H);
      context.globalAlpha=ease(local/1.4);fire(context,local,ease(local/1.4));context.globalAlpha=1;
      character(context,"chef",lerp(928,860,ease(walk)),lerp(557,470,ease(walk)),local,{moving:walk<.95,facing:"left",scale:1.3,stride:local*7});
      steam(context,340,280,local,.9);atmosphere(context,local,reduced,true);vignette(context,.4);
    }
    function serviceShot(context,local,reduced){
      cover(context,hall,{zoom:1.025,panX:-8,panY:4});
      const move=clamp(local/3.1),x=lerp(810,615,ease(move)),y=434;
      const hand=character(context,"chef",x,y,local,{moving:move<.98,carrying:true,facing:"left",scale:1.2,stride:local*7});
      if(hand&&ready(meal))context.drawImage(meal,hand.x-32,hand.y-22,64,54);
      character(context,"bell",535,565,local,{facing:"right",scale:1.12});
      glow(context,1050,330,180,.12);steam(context,hand?.x||x,hand?.y-15||330,local,.8);atmosphere(context,local,reduced,true);vignette(context,.4);
    }
    function shot(context,index,local,reduced){
      if(index===0)outside(context,Math.max(0,local),reduced);
      else if(index===1)outside(context,Math.max(0,local),reduced,true);
      else if(local<5.2){
        kitchenShot(context,Math.max(0,local),reduced);
        if(local>4.4){context.save();context.globalAlpha=ease((local-4.4)/.8);serviceShot(context,0,reduced);context.restore();}
      }else serviceShot(context,local-5.2,reduced);
    }
    function complete(reason){if(done||dead)return;done=true;const callback=reason==="skip"?options.onSkip||options.onComplete:options.onComplete;destroy();callback?.();}
    const runtime=canvasRuntime(host,canvas,(context,time,delta,reduced)=>{
      if(dead)return;
      if(held)holdTime+=delta;else holdTime=0;progress.style.transform=`scaleX(${clamp(holdTime/.7)})`;
      if(holdTime>=.7){complete("skip");return;}
      context.globalAlpha=1;context.fillStyle="#080611";context.fillRect(0,0,W,H);
      if(opening){
        const index=Math.min(2,Math.floor(time/8.5)),local=time-index*8.5;shot(context,index,local,reduced);
        if(index<2&&local>7.75){context.save();context.globalAlpha=ease((local-7.75)/.75);shot(context,index+1,0,reduced);context.restore();}
        cue(1,time,"bell",.5);cue(9,time,"door",.65);cue(17.7,time,"burn",.65);cue(22.3,time,"cookReady",.6);
        if(time>.8&&time<7.2){const step=Math.floor(time*2.1);if(step!==lastFoot){lastFoot=step;if(!options.muted)sfx("footstepStone",{intensity:.42});}}
        const entry=captions.find(([start,end])=>time>=start&&time<end),key=entry?.join("|")||"";
        if(key!==lastCaption){lastCaption=key;caption.innerHTML=entry?entry.length===4?`<span>${esc(entry[2])}</span>${esc(entry[3])}`:esc(entry[2]):"";}
        caption.dataset.shown=String(!!entry);
        const fadeIn=ease(time/.75),fadeOut=ease((duration-time)/.7);context.fillStyle=`rgba(5,4,11,${1-Math.min(fadeIn,fadeOut)})`;context.fillRect(0,0,W,H);
      }else{
        if(options.kind==="first-service")serviceShot(context,time,false);else outside(context,time+3,reduced,options.kind==="return");
        const alpha=time<.22?1-ease(time/.22):time>.84?ease((time-.84)/.26):0;
        context.fillStyle=`rgba(5,4,11,${alpha})`;context.fillRect(0,0,W,H);
        cue(.05,time,options.kind==="first-service"?"bell":"door",.65);
      }
      if(time>=duration)complete("complete");
    });
    function down(event){if(dead)return;if(event.type==="keydown"&&event.code!=="Escape")return;if(event.type==="keydown"){event.preventDefault();event.stopImmediatePropagation();}held=true;}
    function up(event){if(event.type==="keyup"&&event.code!=="Escape")return;if(event.type==="keyup"){event.preventDefault();event.stopImmediatePropagation();}held=false;holdTime=0;}
    function cancelHold(){held=false;holdTime=0;}
    function destroy(){if(dead)return;dead=true;runtime.destroy();root.remove();window.removeEventListener("keydown",down,true);window.removeEventListener("keyup",up,true);window.removeEventListener("blur",cancelHold);window.removeEventListener("pagehide",destroy);skip.removeEventListener("pointerdown",down);skip.removeEventListener("pointerup",up);skip.removeEventListener("pointerleave",up);skip.removeEventListener("pointercancel",up);}
    window.addEventListener("keydown",down,true);window.addEventListener("keyup",up,true);window.addEventListener("blur",cancelHold);window.addEventListener("pagehide",destroy);
    skip.addEventListener("pointerdown",down);skip.addEventListener("pointerup",up);skip.addEventListener("pointerleave",up);skip.addEventListener("pointercancel",up);
    if(opening)window.GameAudio?.setScene("hunt");else window.GameAudio?.setScene(options.kind==="hunt-out"?"hunt":"hall");
    window.GameAudio?.setPaused(false);
    return {destroy};
  }
  window.GameFront=Object.freeze({mount,play,openingDuration:25.5});
})();
