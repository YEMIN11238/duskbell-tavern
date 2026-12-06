(() => {
  "use strict";
  const defaults={master:.82,music:.68,effects:.88,ambience:.4};
  const tracks={tavern:"audio/music/tavern.m4a",kitchen:"audio/music/kitchen.m4a",
    exploration:"audio/music/exploration.m4a",battle:"audio/music/battle.m4a"};
  let context,master,musicBus,effectsBus,ambienceBus,compressor,analyser;
  let settings={mute:false,audio:{...defaults}},scene="hall",sceneOptions={},paused=false;
  let track=null,musicEpoch=0,manifest={},assetPromise,ambientNodes=[],ambientKey="",duckUntil=0;
  const buffers=new Map(),loading=new Map(),lastPlay=new Map(),voices=new Set(),errors=[],recent=[];
  const stats={sfx:0,musicStarts:0,sceneChanges:0,limited:0};
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,Number(n)||0));
  const now=()=>context?.currentTime||0;
  function report(error){const message=String(error?.message||error);if(!errors.includes(message))errors.push(message);}
  function ramp(node,value,seconds=.12,at=now()){
    if(!node)return;const param=node.gain;
    if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(at);
    else{const old=param.value;param.cancelScheduledValues(at);param.setValueAtTime(old,at);}
    param.linearRampToValueAtTime(value,at+seconds);
  }
  function createContext(){
    if(context)return context;
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return null;
    try{
      context=new Audio({latencyHint:"interactive"});
      master=context.createGain();musicBus=context.createGain();effectsBus=context.createGain();ambienceBus=context.createGain();
      compressor=context.createDynamicsCompressor();
      compressor.threshold.value=-10;compressor.knee.value=8;compressor.ratio.value=5;
      compressor.attack.value=.003;compressor.release.value=.16;
      musicBus.connect(compressor);effectsBus.connect(compressor);ambienceBus.connect(compressor);
      analyser=context.createAnalyser();analyser.fftSize=2048;
      compressor.connect(master).connect(analyser).connect(context.destination);applyVolumes();
      preload();return context;
    }catch(error){report(error);return null;}
  }
  async function load(path){
    if(buffers.has(path))return buffers.get(path);
    if(loading.has(path))return loading.get(path);
    const pending=(async()=>{
      if(!createContext())return null;
      const response=await fetch(path);if(!response.ok)throw new Error("Audio asset "+response.status+": "+path);
      const buffer=await context.decodeAudioData(await response.arrayBuffer());buffers.set(path,buffer);return buffer;
    })().catch(error=>{report(error);return null;}).finally(()=>loading.delete(path));
    loading.set(path,pending);return pending;
  }
  function preload(){
    if(assetPromise)return assetPromise;
    assetPromise=fetch("audio/sfx/manifest.json").then(response=>{
      if(!response.ok)throw new Error("Sound library unavailable");return response.json();
    }).then(async data=>{
      manifest=data.samples||data;
      await Promise.all(Object.values(manifest).flat().filter(path=>typeof path==="string").map(path=>load(samplePath(path))));
    }).catch(report);
    return assetPromise;
  }
  function samplePath(path){return path.startsWith("audio/")?path:"audio/sfx/"+path;}
  function configure(value={}){
    settings={mute:!!value.mute,audio:{...defaults}};
    for(const key of Object.keys(defaults))if(Number.isFinite(Number(value.audio?.[key])))settings.audio[key]=clamp(value.audio[key]);
    applyVolumes();
    if(context?.state==="running"){void startMusic();updateAmbience();}
    return {...settings,audio:{...settings.audio}};
  }
  function applyVolumes(){
    if(!context)return;
    ramp(master,settings.mute||document.hidden?0:settings.audio.master,.09);
    ramp(musicBus,settings.audio.music*(paused ? .52 : now()<duckUntil ? .66 : 1),.12);
    ramp(effectsBus,settings.audio.effects,.08);ramp(ambienceBus,settings.audio.ambience*(paused ? .4 : 1),.15);
  }
  function unlock(){
    const audio=createContext();if(!audio)return;
    const started=()=>{applyVolumes();void startMusic();updateAmbience();};
    if(audio.state==="suspended")void audio.resume().then(started).catch(report);else started();
  }
  function init(value){configure(value);createContext();unlock();}
  function desiredTrack(){return scene==="hunt"?(sceneOptions.combat||sceneOptions.boss?"battle":"exploration"):
    scene==="kitchen"?"kitchen":"tavern";}
  function setScene(next,options={}){
    const nextScene=next==="hunt"?"hunt":next==="kitchen"?"kitchen":"hall";
    const changed=scene!==nextScene||!!sceneOptions.combat!==!!options.combat||!!sceneOptions.boss!==!!options.boss;
    scene=nextScene;sceneOptions={...options};if(changed)stats.sceneChanges++;
    if(context?.state==="running"){void startMusic();updateAmbience();}
  }
  function retireMusic(old){
    if(!old||old.retired)return;old.retired=true;clearTimeout(old.timer);
    ramp(old.gain,0,.8);
    const nodes=[...old.sources];
    setTimeout(()=>{for(const source of nodes)try{source.stop();}catch{}old.gain.disconnect();},1000);
  }
  function scheduleLoop(player,at){
    if(player.retired)return;
    const source=context.createBufferSource(),level=context.createGain();source.buffer=player.buffer;
    source.connect(level).connect(player.gain);player.sources.add(source);
    if(player.key==="tavern"||player.key==="kitchen"){
      source.loop=true;level.gain.value=1;source.start(at);
      source.onended=()=>{player.sources.delete(source);source.disconnect();level.disconnect();};return;
    }
    const duration=player.buffer.duration,overlap=Math.min(1.15,duration/8),end=at+duration;
    level.gain.setValueAtTime(0,at);level.gain.linearRampToValueAtTime(1,at+overlap);
    level.gain.setValueAtTime(1,end-overlap);level.gain.linearRampToValueAtTime(0,end);
    source.start(at);source.stop(end+.025);
    source.onended=()=>{player.sources.delete(source);source.disconnect();level.disconnect();};
    player.timer=setTimeout(()=>scheduleLoop(player,Math.max(now()+.035,end-overlap)),Math.max(20,(end-overlap-now()-.25)*1000));
  }
  async function startMusic(){
    if(!context||context.state!=="running")return;
    const key=desiredTrack();if(track?.key===key||track?.pending===key)return;
    const epoch=++musicEpoch,old=track;
    if(old)old.pending=key;
    const buffer=await load(tracks[key]);
    if(epoch!==musicEpoch||!buffer||desiredTrack()!==key){if(old)old.pending=null;return;}
    const gain=context.createGain();gain.gain.value=0;gain.connect(musicBus);
    track={key,buffer,gain,sources:new Set(),retired:false};stats.musicStarts++;
    scheduleLoop(track,now()+.04);ramp(gain,key==="battle"?1.08:1,1.1);
    retireMusic(old);
    // Decode the other room track while the current one is already sounding.
    if(key==="tavern")void load(tracks.kitchen);
  }
  function setPaused(value){if(paused===!!value)return;paused=!!value;applyVolumes();}
  function duck(){duckUntil=Math.max(duckUntil,now()+.28);applyVolumes();setTimeout(applyVolumes,340);}
  function connectVoice(source,level,pan=0,bus=effectsBus){
    if(voices.size>=40){stats.limited++;return false;}
    const gain=context.createGain();gain.gain.value=level;
    const panner=context.createStereoPanner?.();if(panner){panner.pan.value=clamp(pan,-.85,.85);source.connect(gain).connect(panner).connect(bus);}
    else source.connect(gain).connect(bus);
    voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();panner?.disconnect();};
    return true;
  }
  function sample(key,gain=1,options={}){
    const choices=manifest[key];if(!Array.isArray(choices)||!choices.length)return false;
    const index=Number.isFinite(options.variant)?Math.abs(Math.floor(options.variant))%choices.length:Math.floor(Math.random()*choices.length);
    const path=samplePath(choices[index]),buffer=buffers.get(path);if(!buffer){void load(path);return false;}
    const source=context.createBufferSource();source.buffer=buffer;
    source.playbackRate.value=options.rate||(.94+Math.random()*.12);
    if(!connectVoice(source,gain,options.pan))return false;
    source.start(now()+(options.delay||0));return true;
  }
  function noiseBuffer(seconds=2){
    const id="noise:"+seconds;if(buffers.has(id))return buffers.get(id);
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*seconds),context.sampleRate),data=buffer.getChannelData(0);
    const edge=Math.max(1,Math.floor(context.sampleRate*.012));
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.min(1,i/edge,(data.length-1-i)/edge);
    buffers.set(id,buffer);return buffer;
  }
  function noise(duration,gain,frequency=900,pan=0,options={}){
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),envelope=context.createGain();
    source.buffer=noiseBuffer(Math.max(1,Math.ceil(duration)));source.connect(filter).connect(envelope);
    filter.type=options.type||"lowpass";filter.frequency.value=frequency;filter.Q.value=options.q||.7;
    const at=now()+(options.delay||0);envelope.gain.setValueAtTime(.0001,at);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.001,gain),at+(options.attack||.008));
    envelope.gain.exponentialRampToValueAtTime(.0001,at+duration);
    const panner=context.createStereoPanner?.();if(panner){panner.pan.value=pan;envelope.connect(panner).connect(effectsBus);}else envelope.connect(effectsBus);
    if(voices.size>36){stats.limited++;source.disconnect();filter.disconnect();envelope.disconnect();panner?.disconnect();return;}
    voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();filter.disconnect();envelope.disconnect();panner?.disconnect();};
    source.start(at);source.stop(at+duration+.02);
  }
  function thump(power=1,pan=0,frequency=112,duration=.17){
    if(voices.size>=40){stats.limited++;return;}
    const source=context.createOscillator(),gain=context.createGain(),at=now();
    source.type="sine";source.frequency.setValueAtTime(frequency,at);source.frequency.exponentialRampToValueAtTime(35,at+duration);
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.45*power,at+.004);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    const panner=context.createStereoPanner?.();source.connect(gain);
    if(panner){panner.pan.value=pan;gain.connect(panner).connect(effectsBus);}else gain.connect(effectsBus);
    voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect();gain.disconnect();panner?.disconnect();};
    source.start(at);source.stop(at+duration+.02);
  }
  const groups={swingLight:["swing",.7,.07],swingHeavy:["swing",.95,.13],hitFlesh:["hit",.8,.035],hitArmor:["hit",.9,.035],
    critical:["accent",1,.055],skillWhirl:["skill",1,.18],skillDash:["skill",1,.18],parry:["skill",.95,.15],
    footstepWood:["foot",.2,.18],footstepStone:["foot",.2,.18],sizzle:["kitchen",.14,.3],stir:["kitchen",.3,.22],pour:["pour",.26,.23],
    monsterAttack:["monster",.65,.1],monsterDeath:["death",.8,.07],eliteDeath:["elite",1,.4],chop:["chop",.58,.055],
    uiOpen:["ui",.32,.08],uiClose:["ui",.25,.08],uiTap:["ui",.18,.055],coin:["coin",.4,.1]};
  function sfx(name,options={}){
    if(settings.mute||!settings.audio.effects||document.hidden)return;
    if(!createContext())return;
    if(context.state!=="running"){unlock();return;}
    const [group,volume,gap]=groups[name]||[name,.5,.07],time=now();
    if(time-(lastPlay.get(group)??-100)<gap){stats.limited++;return;}
    lastPlay.set(group,time);stats.sfx++;recent.push({name,time});if(recent.length>40)recent.shift();
    const intensity=clamp(options.intensity??1,.15,1.7),g=volume*intensity,pan=clamp(options.pan??0,-.85,.85);
    const play=(key,weight=1,extra={})=>sample(key,g*weight,{pan,...options,...extra});
    switch(name){
      case "swingLight":play("swing",1,{rate:["twin","bellTwin"].includes(options.variant)?1.25:1.03});noise(.12,g*.12,1800,pan,{type:"bandpass"});break;
      case "swingHeavy":play("swing",1,{rate:.68});noise(.26,g*.35,1050,pan);break;
      case "hitFlesh":play("impactSoft",1.05);thump(g*.9,pan,105,.15);noise(.1,g*.14,700,pan);duck();break;
      case "hitArmor":play("impactMetal",.86);play("impactSoft",.4);thump(g*.65,pan,122,.12);duck();break;
      case "critical":play("impactSoft",1.05,{rate:.82});play("impactMetal",.38);thump(g*1.25,pan,95,.24);noise(.2,g*.22,1300,pan);duck();break;
      case "skillWhirl":play("swing",.9,{rate:.72});play("swing",.6,{rate:1.12,delay:.11});noise(.44,g*.36,1700,pan,{type:"bandpass",attack:.05});thump(g*.8,pan,80,.22);duck();break;
      case "skillDash":play("swing",1,{rate:1.4});noise(.3,g*.4,2400,pan,{type:"bandpass"});thump(g*.65,pan,110,.16);duck();break;
      case "parry":play("impactMetal",1.1,{rate:1.17});play("bell",.24,{rate:1.8});thump(g*.7,pan,140,.13);duck();break;
      case "dodge":play("cloth",.75,{rate:1.3});noise(.2,g*.16,1000,pan,{type:"bandpass"});break;
      case "playerHurt":play("impactSoft",.95,{rate:.8});thump(g*.9,pan,87,.24);noise(.24,g*.3,420,pan);duck();break;
      case "monsterAttack":{
        const kind=options.variant||"windup";
        if(kind==="stomp"){play("impactSoft",.8,{rate:.68});thump(g*1.3,pan,75,.33);play("impactMetal",.22,{rate:.65});}
        else if(kind==="charge"){play("cloth",.65,{rate:.72});noise(.38,g*.45,420,pan);thump(g*.5,pan,86,.2);}
        else if(kind==="beam"){noise(.45,g*.5,2600,pan,{type:"bandpass",q:2});play("bell",.17,{rate:.7});}
        else{noise(.28,g*.25,260,pan,{type:"bandpass",q:2});play("cloth",.28,{rate:.7});}
        break;
      }
      case "monsterDeath":play("impactSoft",.75,{rate:.67});noise(.42,g*.26,300,pan,{type:"bandpass",q:2});thump(g*.7,pan,72,.27);break;
      case "eliteDeath":play("impactMetal",.65,{rate:.65});play("impactSoft",.8,{rate:.66});noise(.9,g*.26,500,pan);thump(g,pan,71,.45);duck();break;
      case "loot":case "pickup":play("coin",.68);play("cloth",.4);break;
      case "coin":play("coin",.9);break;
      case "potion":play("pot",.35);noise(.48,g*.3,1450,pan,{type:"bandpass",attack:.06});break;
      case "footstepWood":play("footWood",.55);break;
      case "footstepStone":play("footStone",.6);break;
      case "chop":play("chop",.9);thump(g*.35,pan,165,.065);break;
      case "flip":play("pot",.6);play("swing",.34,{rate:1.4});break;
      case "stir":play("pot",.12);noise(.32,g*.16,1100,pan,{type:"bandpass"});break;
      case "sizzle":noise(.46,g*.4,3200,pan,{type:"highpass",attack:.035});break;
      case "pour":noise(.58,g*.5,1600,pan,{type:"bandpass",q:.55,attack:.05});play("pot",.08);break;
      case "season":noise(.18,g*.25,3200,pan,{type:"highpass"});play("cloth",.15);break;
      case "cookReady":play("bell",.5,{rate:1.25});play("plate",.4,{delay:.04});break;
      case "serve":play("plate",.65);play("coin",.6,{delay:.1});break;
      case "burn":noise(.55,g*.5,1350,pan,{attack:.06});play("pot",.45);break;
      case "warn":play("bell",.35,{rate:.7});break;
      case "bell":play("bell",.75,{rate:.83});break;
      case "door":play("door",.6);break;
      case "uiOpen":play("page",.65);break;
      case "uiClose":play("page",.5,{rate:.8});break;
      case "uiTap":play("plate",.14,{rate:1.6});break;
      case "clean":play("cloth",.6);break;
    }
  }
  function clearAmbience(){
    for(const node of ambientNodes){try{node.source.stop();}catch{}node.source.disconnect();node.filter.disconnect();node.gain.disconnect();}
    ambientNodes=[];
  }
  function ambientLayer(type,frequency,gain){
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),level=context.createGain();
    source.buffer=noiseBuffer(8);source.loop=true;filter.type=type;filter.frequency.value=frequency;filter.Q.value=.55;
    level.gain.value=gain;source.connect(filter).connect(level).connect(ambienceBus);source.start();
    ambientNodes.push({source,filter,gain:level,base:gain});
  }
  function updateAmbience(){
    if(!context||context.state!=="running"||ambientKey===scene)return;
    ambientKey=scene;clearAmbience();
    if(scene==="hunt"){ambientLayer("lowpass",310,.085);ambientLayer("bandpass",1200,.018);}
    else if(scene==="kitchen"){ambientLayer("lowpass",750,.045);ambientLayer("bandpass",2100,.036);}
    else ambientLayer("lowpass",700,.035);
  }
  function inspect(){
    const samples=new Float32Array(analyser?.fftSize||0);if(analyser)analyser.getFloatTimeDomainData(samples);
    const peak=samples.reduce((max,value)=>Math.max(max,Math.abs(value)),0),rms=Math.sqrt(samples.reduce((sum,value)=>sum+value*value,0)/Math.max(1,samples.length));
    return {context:context?.state||"uninitialized",scene,combat:!!sceneOptions.combat,boss:!!sceneOptions.boss,
    track:track?.key||null,muted:settings.mute,paused,volumes:{...settings.audio},voices:voices.size,
    loaded:[...buffers.keys()].filter(key=>!key.startsWith("noise:")),errors:[...errors],stats:{...stats},recent:[...recent],signal:{peak,rms},compression:compressor?.reduction||0};}
  document.addEventListener("pointerdown",unlock,{passive:true,capture:true});
  document.addEventListener("keydown",unlock,{passive:true,capture:true});
  document.addEventListener("visibilitychange",()=>{
    if(!context)return;
    if(document.hidden){applyVolumes();void context.suspend().catch(report);}
    else unlock();
  });
  window.addEventListener("pagehide",()=>{if(context)void context.suspend().catch(()=>{});});
  window.GameAudio=Object.freeze({init,configure,unlock,setScene,setPaused,sfx,inspect,
    ready:async()=>{createContext();await preload();await load(tracks[desiredTrack()]);return inspect();},defaults:Object.freeze(defaults)});
})();
