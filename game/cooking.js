(() => {
  "use strict";

  const W = 960;
  const H = 540;
  const drinkWidth = 720;
  const grillDuration = 4550;
  const tendingDuration = 8400;
  const heatPatterns = [
    [1,.65,.31],[.65,1,.31],[.31,.65,1],[.31,1,.65],[.65,.31,1],[1,.31,.65]
  ];
  const soupDuration = 4800;
  const grillPeak = .68;
  const soupBeats = [1300, 2450, 3600];
  const stoveLeadIn = 425;
  const chopContact = 88;
  const chopEnd = 184;
  const chopSequence = [
    [0,"raise"],[48,"swing"],[chopContact,"contact"],[110,"follow"],[145,"reset"]
  ];
  const sceneAssets = {};
  for (const name of ["chop","chop-bench","prep","cook-table-grill","cook-table-pot"]) {
    const scene = new Image();
    scene.src = name==="chop-bench"?"art/chop-v11/workbench.jpg":`art/${name}.jpg`;
    sceneAssets[name] = scene;
  }
  const chopFrames = Object.fromEntries(["idle",...chopSequence.map(([,name])=>name)].map(name=>{
    const image=new Image();
    image.src="art/chop-flat/"+name+".png";
    return [name,image];
  }));
  const ribStates = {};
  for (const state of ["raw","golden","charred"]) {
    const sprite = new Image();
    sprite.src = "art/cook-rib-" + state + ".svg";
    ribStates[state] = sprite;
  }

  const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x));
  const mix = (a, b, t) => a + (b - a) * t;

  function color(from, to, t) {
    return "rgb(" + from.map((channel, i) => Math.round(mix(channel, to[i], t))).join(",") + ")";
  }

  function polygon(ctx, points, fill) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function oval(ctx, x, y, rx, ry, fill) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function stroke(ctx, points, paint, size = 1) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = paint;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  function fade(quality, elapsed) {
    if (quality === "poor") return Math.min(0.78, elapsed * 2);
    if (quality) return 1;
    return elapsed * 0.84;
  }

  const chopPlacement = {x:282,y:62,width:375,height:375,contactX:440,contactY:433};
  const chopBracedHand = {raise:-15,swing:-8,contact:4,follow:-18,reset:-7,idle:0};

  function drawChopIngredients(ctx,x,y,chops,recipe){
    const plant=recipe==="stew"||recipe==="chowder";
    const dark=plant?"#667042":"#913e3e";
    const color=plant?"#a4b16b":"#d07158";
    const edge=plant?"#c8cb86":"#efab7a";
    ctx.save();
    ctx.translate(x,y);
    oval(ctx,24,2,77,10,"#35202975");
    if(chops<3){
      const left=-2+chops*15;
      polygon(ctx,[[left-7,0],[left-12,-9],[left,-21],[61,-23],[91,-18],[110,-8],[103,2],[66,6],[left+4,5]],dark);
      polygon(ctx,[[left-8,-8],[left,-19],[61,-21],[89,-16],[104,-9],[88,-3],[49,-1],[left+3,2]],color);
      stroke(ctx,[[left+7,-9],[50,-12],[74,-13],[88,-9]],edge,2.9);
      stroke(ctx,[[64,-18],[81,-16],[101,-10]],edge,2);
    }
    for(let i=0;i<chops*5;i++){
      const px=-55+(i*23%105);
      const py=8-(i*13%15);
      const size=3+i%5;
      polygon(ctx,[[px-size,py],[px-3,py-size],[px+size,py-size+1],[px+size+2,py+2],[px,py+4]],dark);
      polygon(ctx,[[px-size,py-1],[px-3,py-size],[px+size,py-size+1],[px,py+1]],i%3===0?edge:color);
    }
    ctx.restore();
  }

  function drawChopRoomLight(ctx,time){
    const strength=.31+.12*Math.sin(time*6.1)*Math.cos(time*2.9);
    const light=ctx.createRadialGradient(65,332,4,65,329,135);
    light.addColorStop(0,`rgba(255,163,49,${strength})`);
    light.addColorStop(.63,`rgba(249,116,36,${strength*.42})`);
    light.addColorStop(1,"rgba(244,81,28,0)");
    ctx.fillStyle=light;
    ctx.fillRect(0,194,200,253);
    ctx.save();
    for(let i=0;i<8;i++){
      const age=(time*(.43+i*.08)+i*.157)%1;
      const x=16+i*12+Math.sin(time*6+i)*6+age*13;
      const y=353-age*(51+i*6);
      ctx.globalAlpha=Math.sin(Math.PI*age)*.8;
      polygon(ctx,[[x,y-3],[x+2,y],[x,y+2],[x-1,y]],i%3===0?"#f8b059":"#ffdb82");
    }
    ctx.restore();
  }

  function drawChopFlecks(ctx,x,y,sinceImpact){
    const motion=sinceImpact/265;
    if(motion<0||motion>=1)return;
    ctx.save();
    ctx.globalAlpha=(1-motion)**.85;
    for(let i=0;i<8;i++){
      const vx=(i%2?1:-1)*(26+i*4);
      const px=x+(i-4)*2+vx*motion;
      const py=y-9-(29+i*5)*motion*(1-motion*1.15);
      ctx.save();
      ctx.translate(px,py);
      ctx.rotate(i+motion*3);
      polygon(ctx,[[-2,0],[0,-2],[3,0],[2,2]],i%3===0?"#cf865e":"#d6b27e");
      ctx.restore();
    }
    ctx.restore();
  }

  function drawChopBench(ctx,time,sincePress,sinceImpact,chops,recipe,reduced){
    const {x,y,width,height,contactX,contactY}=chopPlacement;
    const animated=sceneAssets["chop-bench"].naturalWidth && chopFrames.idle.naturalWidth;
    const background=sceneAssets["chop-bench"];
    if(background.naturalWidth)ctx.drawImage(background,0,0,W,H);
    if(!animated){
      if(!reduced)drawChopFlecks(ctx,414,466,sinceImpact);
      return;
    }
    drawChopRoomLight(ctx,time);
    let name="idle";
    if(sincePress>=0&&sincePress<chopEnd){
      if(reduced)name=sincePress<chopContact?"raise":"contact";
      else for(const [at,frame] of chopSequence){if(sincePress>=at)name=frame;}
    }
    const pose=chopFrames[name].naturalWidth?chopFrames[name]:chopFrames.idle;
    ctx.drawImage(pose,x+chopBracedHand[name],y,width,height);
    drawChopIngredients(ctx,contactX,contactY,chops,recipe);
    if(!reduced)drawChopFlecks(ctx,contactX,contactY,sinceImpact);
  }

  const tableHearth = [[0,138],[15,121],[40,113],[64,117],[85,131],[105,166],[102,247],[86,246],[65,249],[53,258],[24,269],[0,276]];
  const burner = [[197,383],[221,382],[255,383],[273,385],[268,409],[256,413],[221,415],[198,409]];

  function flame(ctx, x, floor, width, height, time, seed) {
    const bend = Math.sin(time*8.2+seed)*.21 + Math.sin(time*13.7+seed)*.075;
    const peak = .87 + .12*Math.sin(time*9.7+seed) + .09*Math.sin(time*16.1+seed);
    ctx.save();
    ctx.translate(x,floor);
    ctx.scale(width,height);
    polygon(ctx,[[-.55,0],[-.68,-.22],[-.48,-.54],[-.21+bend,-.43],[bend,-peak],[.21+bend,-.68],
      [.34,-.45],[.47+bend,-.62],[.58,-.25],[.45,0]],"#ec801c");
    polygon(ctx,[[-.51,0],[-.55,-.24],[-.31,-.48],[-.16,-.30],[bend*.8,-peak*.91],
      [.19,-.51],[.21,-.33],[.42+bend*.5,-.51],[.44,-.20],[.32,0]],"#ffac26");
    polygon(ctx,[[-.33,0],[-.42,-.15],[-.21,-.35],[-.09,-.20],[bend*.52,-peak*.66],[.15,-.31],
      [.34,-.25],[.27,0]],"#ffdb64");
    ctx.restore();
  }

  function drawHearth(ctx, time) {
    const x=32,floor=273;
    const glow = .10 + .08*(1 + Math.sin(time*5.8)*Math.cos(time*2.7));
    const light = ctx.createRadialGradient(x,floor-42,3,x,floor-40,150);
    light.addColorStop(0,`rgba(255,166,48,${glow})`);
    light.addColorStop(.57,`rgba(240,87,23,${glow*.34})`);
    light.addColorStop(1,"rgba(230,69,22,0)");
    ctx.fillStyle=light;
    ctx.fillRect(0,floor-190,185,303);
    ctx.save();
    polygon(ctx,tableHearth,"#120f19");
    ctx.clip();
    const heat = ctx.createLinearGradient(0,floor-102,0,floor);
    heat.addColorStop(0,"#140e18");
    heat.addColorStop(1,"#462020");
    ctx.fillStyle=heat;
    ctx.fillRect(0,floor-180,190,195);
    flame(ctx,x-26,floor,41,91,time,2.7);
    flame(ctx,x+27,floor,40,101,time,4.2);
    flame(ctx,x+1,floor,55,133,time,1.1);
    for (let i=0;i<6;i++) {
      const life=(time*(.56+i*.047)+i*.173)%1;
      const px=x+(i-2.5)*9+Math.sin(time*4+i)*7+life*5;
      const py=floor-19-life*(97+i*8);
      ctx.globalAlpha=Math.sin(life*Math.PI)*.76;
      polygon(ctx,[[px,py-4],[px+2,py],[px-1,py+3],[px-2,py]],i%3===0?"#e98955":"#ffd280");
    }
    ctx.restore();

    ctx.save();
    polygon(ctx,burner,"#5b2620");
    ctx.clip();
    flame(ctx,231,414,29,31,time,1.6);
    flame(ctx,248,414,24,24,time,4.4);
    ctx.restore();
    polygon(ctx,[[304,271],[299,250],[329,230],[315,224],[308,214],[312,202],[338,192],
      [346,179],[354,190],[350,204],[327,213],[350,229],[346,243],[321,258],[316,274]],"#090a19");
    drawVapor(ctx,313,271,time,.60,3,21,66);
  }

  function drawRibs(ctx, heat, burnt) {
    const {raw,golden,charred}=ribStates;
    if(raw.naturalWidth && golden.naturalWidth && (!burnt || charred.naturalWidth)) {
      const x=350, y=168, w=260, h=151.67;
      const t=burnt?1:clamp((heat-.13)/.68);
      ctx.drawImage(raw,x,y,w,h);
      if(t>0){
        ctx.save();
        ctx.globalAlpha=t;
        ctx.drawImage(burnt?charred:golden,x,y,w,h);
        ctx.restore();
      }
      return;
    }
    const meat = burnt
      ? color([105,51,51], [47,31,40], heat)
      : color([168,68,82], [159,75,42], heat);
    const face = burnt
      ? color([126,55,61], [66,36,40], heat)
      : color([210,104,103], [211,130,58], heat);
    const fat = color([243,162,127], [247,187,106], heat);
    polygon(ctx, [[364,246],[397,295],[478,315],[576,275],[598,239],[548,209],[455,210]], "#180f19be");
    polygon(ctx, [[360,225],[410,200],[494,181],[568,193],[597,224],[582,261],[543,276],[477,297],[400,279],[368,252]], meat);
    polygon(ctx, [[360,225],[412,200],[494,181],[568,193],[597,224],[534,253],[458,269],[400,255]], face);
    polygon(ctx, [[366,225],[411,203],[495,184],[566,195],[583,206],[526,213],[461,228],[396,244]], color([255,146,142],[244,164,87],heat));
    polygon(ctx, [[399,251],[438,249],[476,237],[504,235],[552,221],[580,208],[594,223],[535,247],[460,265]], fat);
    polygon(ctx, [[405,253],[432,250],[465,248],[484,241],[515,238],[550,224],[544,235],[481,253],[451,259]], meat);
    for (let i = 0; i < 4; i++) {
      const x = 407 + i * 41;
      const y = 269 - i * 6 + 8 * Math.sin(i * 1.1);
      polygon(ctx, [[x-6,y],[x+8,y-6],[x+17,y+22],[x+12,y+29],[x+5,y+27],[x-1,y+14]], "#edc491");
      polygon(ctx, [[x+6,y+6],[x+12,y+3],[x+17,y+22],[x+12,y+29]], "#b98067");
    }
    if (heat > .25) {
      ctx.save();
      ctx.globalAlpha = heat;
      for (let i = 0; i < 4; i++) {
        const x = 408 + 45 * i;
        const y = 219 - 5 * i;
        stroke(ctx, [[x,y],[x+7,y+8],[x+13,y+12]], burnt ? "#34212b" : "#703225", heat * 6);
      }
      ctx.restore();
    }
    stroke(ctx, [[391,227],[415,218],[442,213]], "#ffe3a477", 3);
  }

  function drawEel(ctx, heat, burnt) {
    const eelSkin = burnt ? "#653b32" : color([112,152,151], [166,103,54], heat);
    const eelHighlight = burnt ? "#925941" : color([132,197,185], [229,159,82], heat);
    ctx.beginPath();
    ctx.moveTo(379, 244);
    ctx.bezierCurveTo(409, 164, 585, 174, 589, 237);
    ctx.bezierCurveTo(592, 291, 467, 286, 449, 267);
    ctx.bezierCurveTo(437, 246, 463, 255, 487, 265);
    ctx.bezierCurveTo(527, 280, 569, 252, 551, 233);
    ctx.bezierCurveTo(523, 208, 440, 220, 408, 253);
    ctx.quadraticCurveTo(388, 276, 379, 244);
    ctx.closePath();
    ctx.fillStyle = "#2b1723";
    ctx.fill();
    polygon(ctx, [[390,236],[412,207],[457,194],[508,189],[556,202],[578,223],[572,253],[539,273],[488,276],[456,264],[484,260],[515,266],[546,253],[555,229],[516,213],[465,216],[438,228],[409,250],[390,253]], eelSkin);
    stroke(ctx, [[406,231],[438,211],[477,201],[516,203],[545,214]], eelHighlight, 9);
    for (let i = 0; i < 4; i++) {
      const x = 433 + 33 * i;
      const y = 204 + (i === 0 ? 8 : 0);
      stroke(ctx, [[x,y],[x+7,y+13]], "#533d3677", 3);
    }
  }

  const soupBits = [
    [433,248,22,13,-.4], [523,216,20,13,.3], [548,275,18,12,-.8],
    [411,274,18,9,.8], [497,281,19,11,.3], [469,207,16,12,0], [555,237,18,10,-1.4],
    [458,279,14,9,.9], [502,249,24,12,-.5]
  ];

  function drawSoup(ctx, recipe, time, heat, swirl, agitation, cue) {
    const cream = recipe === "chowder";
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(480,254,159,47,0,0,Math.PI*2);
    ctx.clip();
    const surface = ctx.createLinearGradient(452,211,502,304);
    surface.addColorStop(0,cream?"#98683e":"#5d2a1b");
    surface.addColorStop(.67,cream?color([171,123,70],[222,174,105],heat):color([126,52,25],[183,76,28],heat));
    surface.addColorStop(1,cream?"#e5b884":"#ca792e");
    ctx.fillStyle=surface;
    ctx.fillRect(318,205,324,105);
    ctx.save();
    ctx.translate(480,254);
    ctx.scale(1,.35);
    ctx.rotate(swirl);
    ctx.strokeStyle = cream ? "#ffebbd" : "#ffbf70";
    ctx.lineCap="round";
    for (let i = 0; i < 4; i++) {
      const radius=56+i*26 + Math.sin(time*2.7+i)*5;
      ctx.globalAlpha=.15+agitation*.27 + i*.034;
      ctx.lineWidth=3.6+i*.6;
      ctx.beginPath();
      ctx.arc(0,0,radius,.42+i*1.53,2.1+i*1.53);
      ctx.stroke();
    }
    ctx.restore();
    for (let i = 0; i < soupBits.length; i++) {
      const [x,y,w,h,angle] = soupBits[i];
      const turn = swirl*(.52+i*.028);
      const rx=x-480, ry=(y-254)*2;
      const px=480 + rx*Math.cos(turn) - ry*Math.sin(turn);
      const py=254 + (rx*Math.sin(turn)+ry*Math.cos(turn))*.47;
      const rise=Math.sin(time*4.2+i)*2;
      const shade = (i === 2 || i === 5) ? "#87954e" : ((i === 0 || i === 4 || i === 8) ? "#eeb975" : "#bc7749");
      ctx.save();
      ctx.translate(px,py+rise);
      ctx.rotate(angle + Math.sin(turn+i)*.46);
      oval(ctx,1,3,w*.64,h*.49,"#632c2488");
      polygon(ctx, [[-w*.55,-h*.32],[-w*.25,-h*.55],[w*.45,-h*.43],[w*.59,h*.2],[w*.13,h*.57],[-w*.55,h*.33]], shade);
      stroke(ctx, [[-w*.34,-h*.31],[w*.22,-h*.38]], "#f8d3988d", 2);
      ctx.restore();
    }
    for (let i = 0; i < 12; i++) {
      const cycle=time*(.84+i*.037)+i*.251;
      const lifetime=cycle%1;
      const phase=Math.floor(cycle);
      const x=395+((i*53+phase*37)%172);
      const y=253+Math.sin(i*2.2+phase*1.1)*31;
      const radius=(i%3===0?14:8)*(lifetime + .2)*(cue?1.32:1);
      ctx.globalAlpha=Math.sin(Math.PI*lifetime)*(.36+heat*.40);
      if(lifetime<.66){
        oval(ctx,x,y,radius,radius*.73,cream?"#f3cb91":"#d38e43");
        oval(ctx,x+radius*.24,y+radius*.22,radius*.70,radius*.43,cream?"#a77343":"#a7542c");
        oval(ctx,x-radius*.21,y-radius*.24,Math.max(1,radius*.23),1.2,"#fff0ab");
      }
      ctx.strokeStyle=cream?"#ffedbe":"#ffd687";
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.ellipse(x,y,radius+2,.46*radius+1,0,0,Math.PI*2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLadle(ctx, x, y, angle, dip) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    polygon(ctx, [[-8,-5],[91,-18],[123,-19],[136,-14],[137,-5],[129,2],[109,-4],[-8,5]], "#44252a");
    polygon(ctx, [[-8,-7],[96,-20],[123,-22],[134,-17],[133,-10],[126,-6],[108,-9],[-8,2]], "#b87d55");
    stroke(ctx, [[15,-7],[89,-17],[119,-18]], "#e9b077", 2);
    oval(ctx,-12,0,23,12-dip*4,"#5a3328");
    oval(ctx,-13,-3,21,10-dip*3,"#b57949");
    oval(ctx,-14,-4,15,6-dip*2,"#68402c");
    ctx.restore();
  }

  function drawStirSplash(ctx, x, y, progress, strength) {
    if (!strength || progress>=1) return;
    ctx.save();
    ctx.globalAlpha = (1-progress)*strength;
    for(let i=0;i<16;i++){
      const side=i%2?-1:1;
      const offset=(21+i*5)*progress;
      const px=x+offset*side;
      const py=y-6-(15+i*2)*Math.sin(Math.PI*progress)-(i%4)*4;
      polygon(ctx,[[px-3,py+2],[px-1,py-2],[px+side*4,py-5],[px+3,py+1]],i%3?"#fbca7f":"#ffe3a3");
    }
    ctx.restore();
  }

  function drawFlipper(ctx, t) {
    ctx.save();
    ctx.translate(601 + 56*t, 202 - 19*t);
    ctx.rotate(-.33 + t*.26);
    polygon(ctx, [[14,-5],[139,-5],[166,-1],[173,12],[165,18],[14,10]], "#603540");
    polygon(ctx, [[34,-3],[139,-3],[159,1],[165,7],[35,5]], "#a77760");
    polygon(ctx, [[17,-10],[-26,-18],[-55,-13],[-64,7],[-49,18],[-21,17],[15,11]], "#a59c8b");
    stroke(ctx, [[-48,-10],[-22,-13],[12,-7]], "#ebd4a7", 3);
    ctx.restore();
  }

  const grillLanes = [
    {x:513,y:309,width:223},{x:512,y:330,width:258},{x:512,y:353,width:242}
  ];

  function grillTemperature(time) {
    return heatPatterns[Math.floor(time/1550)%heatPatterns.length];
  }

  function drawGrate(ctx, time, lane) {
    const temperatures=grillTemperature(time);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(512,330,140,44,0,0,Math.PI*2);
    ctx.clip();
    polygon(ctx,[[364,276],[659,276],[659,374],[364,374]],"#20141a");
    for(let i=0;i<grillLanes.length;i++) {
      const {x,y,width}=grillLanes[i];
      const temperature=temperatures[i];
      const glow=temperature===1?"#ffa13c":temperature>.5?"#e4bd7d":"#8cabac";
      const core=temperature===1?"#8d421e":temperature>.5?"#604128":"#354147";
      const left=x-width/2-16,right=x+width/2+16;
      const fill=ctx.createLinearGradient(x,y-12,x,y+12);
      fill.addColorStop(0,"#251a22");
      fill.addColorStop(.54,core);
      fill.addColorStop(1,"#20171e");
      ctx.fillStyle=fill;
      ctx.fillRect(left,y-12,right-left,24);
      for(const offset of [-7,0,7]){
        stroke(ctx,[[left,y+offset],[right,y+offset]],"#1a161b",4);
        stroke(ctx,[[left,y+offset-1],[right,y+offset-1]],glow,1.65);
      }
      if(i===lane){
        stroke(ctx,[[left,y-10],[right,y-10]],"#ffe6a4",2);
        stroke(ctx,[[left,y+10],[right,y+10]],"#ffe6a4",2);
      }
    }
    ctx.restore();
  }

  function drawRoast(ctx,x,y,heat,flip,burnt,recipe) {
    ctx.save();
    ctx.translate(x,y);
    const roll=Math.sin(flip*Math.PI);
    if(recipe==="ribs"){
      const rise=roll*24;
      stroke(ctx,[[-91,6-rise],[88,2-rise]],"#241922",8);
      stroke(ctx,[[-91,4-rise],[88,-rise]],"#bd9170",4);
      stroke(ctx,[[-91,3-rise],[88,-1-rise]],"#f6d09b",1.5);
    }
    ctx.translate(0,-roll*22);
    ctx.rotate(roll*.18);
    ctx.scale(.59,.51-roll*.30);
    ctx.translate(-480,-250);
    if(recipe==="eel")drawEel(ctx,heat,burnt);
    else drawRibs(ctx,heat,burnt);
    ctx.restore();
  }

  function drawCookedSide(ctx,x,y,amount,active) {
    const width=111;
    const windowLow=.48, windowHigh=.79;
    ctx.fillStyle="#301d27";
    ctx.fillRect(x,y,width,6);
    ctx.fillStyle="#718659";
    ctx.fillRect(x+width*windowLow,y,width*(windowHigh-windowLow),6);
    ctx.fillStyle=amount>.88?"#bb654d":"#f5c185";
    ctx.fillRect(x,y+1,width*clamp(amount),4);
    stroke(ctx,[[x,y+6],[x+width,y+6]],active?"#e3ab73":"#6d4851",1);
  }

  function drawVapor(ctx, x, y, time, intensity, count, spread, height) {
    ctx.save();
    for (let i=0;i<count;i++) {
      const life=(time*(.45+i*.039) + i*.231)%1;
      const start=x+((i*.618+.53)%1-.5)*spread;
      const bend=Math.sin(time*2.4+i)*13;
      const px=start+life*(17+bend);
      const py=y-life*height;
      const size=2+9*life;
      ctx.globalAlpha=Math.sin(life*Math.PI)*intensity*.63;
      polygon(ctx,[[px-1,py+size],[px+size,py+1],[px-.9*size,py-4],
        [px-1.1*size,py-9],[px+.6*size,py-17],[px+.4*size,py-10],[px+1.4*size,py-3],
        [px+1.6*size,py+2],[px+4,py+size]],"#e8bd9c");
      ctx.globalAlpha*=.45;
      polygon(ctx,[[px-1,py+size],[px+size,py+1],[px-.8*size,py-4],[px+.15*size,py],[px+1.25*size,py+3]],"#ffe4b9");
    }
    ctx.restore();
  }

  function drawSparks(ctx, elapsed, heat, burst) {
    for (let i = 0; i < 20; i++) {
      const life = (elapsed*(.82+i*.014) + i*.143) % 1;
      const side = i % 2 ? 1 : -1;
      const phi = (i*53 % 90) / 90;
      const x = 479 + side * (52 + phi*63 + life*(18+42*burst));
      const y = 281 - life * (64 + heat*94 + burst*86);
      const alpha = Math.sin(life * Math.PI) * (.27 + heat*.56);
      ctx.globalAlpha = alpha;
      polygon(ctx, [[x,y-4-burst*3],[x+2+heat,y],[x-1,y+3],[x-2-heat,y]], i % 3 === 0 ? "#e46b3e" : "#ffd08a");
    }
    ctx.globalAlpha = 1;
  }

  function drawMeter(ctx, elapsed, pot, window, pressed, activeBeat, tending) {
    const marker = clamp(elapsed / (pot ? soupDuration : tending ? tendingDuration : grillDuration));
    const x = 250, y = 420, width = 460;
    polygon(ctx, [[x-8,y],[x,y-8],[x+width,y-8],[x+width+8,y],[x+width,y+8],[x,y+8]], "#170f19");
    polygon(ctx, [[x-5,y],[x,y-5],[x+width,y-5],[x+width+5,y],[x+width,y+5],[x,y+5]], "#905c58");
    ctx.fillStyle = "#382430";
    ctx.fillRect(x,y-3,width,6);
    ctx.fillStyle = "#bd7053";
    ctx.fillRect(x,y-3,width*marker,6);
    if (pot) {
      for (let i = 0; i < soupBeats.length; i++) {
        const tx = x + width*soupBeats[i]/soupDuration;
        const tint = pressed.has(i) ? "#a8cc92" : i === activeBeat && window ? "#f7eeaa" : "#9dbd8a";
        polygon(ctx, [[tx-15,y-4],[tx+15,y-4],[tx+15,y+4],[tx-15,y+4]], tint);
        polygon(ctx, [[tx,y-9],[tx+5,y],[tx,y+9],[tx-5,y]], tint);
      }
    } else if (!tending) {
      ctx.fillStyle = "#bf864f";
      ctx.fillRect(x+width*(grillPeak-.13),y-4,width*.26,8);
      ctx.fillStyle = window ? "#fff0a2" : "#f3c780";
      ctx.fillRect(x+width*(grillPeak-.075),y-5,width*.15,10);
    }
    const position = x+width*marker;
    polygon(ctx, [[position-5,y-12],[position+5,y-12],[position+4,y+6],[position,y+12],[position-4,y+6]], "#fff0c8");
  }

  // The shared mixer owns decoding, volume, voice limits and spatial balance.
  // Cooking must not create a second context or layer the old electronic cues.
  function playFoley(name, options = {}) { window.GameAudio?.sfx(name,options); }
  function playSizzle(pot, strong = false) {
    playFoley(pot?"stir":"sizzle",{intensity:strong?.72:.36});
  }
  function playChop(index) { playFoley("chop",{variant:index,intensity:.95}); }
  function playConfirm(quality) {
    playFoley(quality==="poor"?"burn":"cookReady",{intensity:quality==="perfect"?1:quality==="good"?.72:.65});
  }

  function mount(container, options = {}) {
    if (options.stage === "prep" || options.stage === "drink") {
      return mountPreparation(container, options);
    }
    const {recipe, label, kind, muted, onFinish, onCancel, onMistake} = options;
    const pot = kind === "pot" || recipe === "stew" || recipe === "chowder";
    const tending = !pot && (recipe === "ribs" || recipe === "eel");
    const duration = pot ? soupDuration : tending ? tendingDuration : grillDuration;
    const actionName = pot ? "搅锅" : "翻面";
    const overlay = document.createElement("section");
    overlay.className = "cook-overlay";
    overlay.dataset.kind = pot ? "pot" : "grill";
    if(tending)overlay.dataset.tending="true";
    overlay.dataset.ready = "false";
    overlay.setAttribute("role","dialog");
    overlay.setAttribute("aria-modal","true");
    overlay.setAttribute("aria-label", (label || "炉边") + "烹饪");
    overlay.innerHTML = `
      <div class="cook-stage">
        <canvas class="cook-canvas" width="${W}" height="${H}" aria-hidden="true"></canvas>
        <div class="cook-header">
          <h2 class="cook-label"></h2>
          <button class="cook-close" type="button">返回 Esc</button>
        </div>
        <div class="cook-controls">
          <div class="cook-status" aria-live="polite"></div>
          ${tending?'<span class="cook-instructions">↑ ↓ 或点击火网移动食材</span>':""}
          <button class="cook-action" type="button"><kbd>空格</kbd>${actionName}</button>
        </div>
      </div>`;
    const stage = overlay.querySelector(".cook-stage");
    stage.style.backgroundImage = "url(" + sceneAssets[pot ? "cook-table-pot" : "cook-table-grill"].src + ")";
    const canvas = overlay.querySelector(".cook-canvas");
    const action = overlay.querySelector(".cook-action");
    const close = overlay.querySelector(".cook-close");
    const status = overlay.querySelector(".cook-status");
    const ctx = canvas.getContext("2d");
    overlay.querySelector(".cook-label").textContent = label || "炉边";
    container.appendChild(overlay);
    const resolution=window.CanvasResolution.mount(canvas,W,H);

    const mounted = performance.now();
    const start = mounted + (tending ? 0 : stoveLeadIn);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    const pressed = new Set();
    const missedBeats = new Set();
    const reportedMistakes = new Set();
    let hits = 0;
    let missed = 0;
    let lastPress = -Infinity;
    let lastAction = -Infinity;
    let stirFrom = 0;
    let stirTo = 0;
    let stirStrength = 0;
    let lastCue = -1;
    let lastCookingFoley = mounted;
    let result = null;
    let resultAt = 0;
    let windowShown = false;
    let ready = tending;
    let destroyed = false;
    let frame = 0;
    let closing = 0;
    let lane=1;
    let foodY=324;
    let lastHeatTick=start;
    let turnAt=-Infinity;
    let grillHintUntil=0;
    let face=0;
    const cooked=[0,0];

    if(tending){
      overlay.dataset.ready="true";
      overlay.dataset.lane=String(lane);
      action.focus({preventScroll:true});
      if(!muted)playSizzle(false,false);
    }

    function show(text) {
      if (status.textContent !== text) status.textContent = text;
    }

    function reportMistake(reason, severity) {
      if (destroyed || result || reportedMistakes.has(reason)) return !destroyed;
      reportedMistakes.add(reason);
      if(!muted)playFoley(pot?"stir":"burn",{intensity:Math.min(1,.35+severity*.18)});
      onMistake?.({reason,severity});
      // The room may replace this close-up with a fire response immediately.
      return !destroyed;
    }

    function reportSoupMistake() {
      return missed < 2 || reportMistake("soup-missed-stir",1);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(frame);
      clearTimeout(closing);
      window.removeEventListener("keydown", onKey, true);
      action.removeEventListener("click", tap);
      canvas.removeEventListener("click", selectGrate);
      close.removeEventListener("click", cancel);
      overlay.remove();
      resolution.destroy();
    }

    function cancel() {
      if (result || destroyed) return;
      if(!muted)playFoley("uiClose",{intensity:.5});
      destroy();
      onCancel?.();
    }

    function finish(quality, message) {
      if (result || destroyed) return;
      result = quality;
      resultAt = performance.now();
      overlay.dataset.result = quality;
      overlay.dataset.window = "false";
      close.disabled = true;
      show(message);
      if (!muted) {
        playConfirm(quality);
      }
      closing = setTimeout(()=>{
        if (destroyed) return;
        destroy();
        onFinish?.(quality);
      }, quality === "poor" ? 790 : 620);
    }

    function stirAngle(progress) {
      return mix(stirFrom,stirTo,1-(1-progress)**3);
    }

    function finishGrill() {
      const low=Math.min(...cooked);
      const high=Math.max(...cooked);
      if(low>=.48 && high<=.79)finish("perfect","两面金黄");
      else if(low>=.30 && high<=1.05)finish("good","烤熟了");
      else finish("poor",high>1.05?"炉火过猛，边缘烤焦了":"下炉太早，中心还没熟透");
    }

    function tap() {
      if (result || destroyed) return;
      const now = performance.now();
      const elapsed = now-start;
      if ((!tending&&elapsed < 230) || now-lastPress < 150) return;
      lastPress = now;
      if(tending){
        if(cooked[face]<.23){
          grillHintUntil=now+680;
          show("火候未到，移到亮一些的火网");
          return;
        }
        if(face===1){
          finishGrill();
          return;
        }
        face=1;
        turnAt=now;
        windowShown=false;
        overlay.dataset.window="false";
        action.innerHTML="<kbd>空格</kbd>起锅";
        if(!muted){playFoley("flip",{intensity:.9});playSizzle(false,true);}
        return;
      }
      if (!pot) {
        if(!muted)playFoley("flip",{intensity:.8});
        const error = Math.abs(elapsed/duration-grillPeak);
        if (error <= .09) finish("perfect","两面金黄");
        else if (error <= .20) finish("good","翻面完成");
        else finish("poor", elapsed/duration<grillPeak ? "翻早了，焦边还没起来" : "翻晚了，颜色有些深");
        return;
      }
      const beat=soupBeats.findIndex((position,i)=>!pressed.has(i) && Math.abs(position-elapsed) <= 300);
      stirFrom=stirAngle(clamp((now-lastAction)/490));
      stirTo=stirFrom+(beat>=0 ? 1.72 : .59);
      stirStrength=beat>=0 ? 1 : .52;
      lastAction=now;
      if(beat>=0) {
        hits++;
        pressed.add(beat);
        if(!muted)playSizzle(true,true);
        if(hits===3)finish(missed===0?"perfect":"good",missed===0?"汤料搅匀了":"搅锅完成");
      } else {
        missed++;
        if(!reportSoupMistake())return;
        if(!muted)playSizzle(true,false);
      }
    }

    function moveGrate(nextLane) {
      if(result||!ready)return;
      lane=clamp(nextLane,0,grillLanes.length-1);
      overlay.dataset.lane=String(lane);
    }

    function selectGrate(event) {
      if(!tending){tap();return}
      const bounds=canvas.getBoundingClientRect();
      const x=(event.clientX-bounds.left)*W/bounds.width;
      const y=(event.clientY-bounds.top)*H/bounds.height;
      if(x<367||x>656||y<274||y>385)return;
      moveGrate(y<320?0:y<342?1:2);
    }

    function onKey(event) {
      if (event.code === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) cancel();
        return;
      }
      const laneMove=tending && ({
        ArrowUp:-1,KeyW:-1,ArrowDown:1,KeyS:1,
      })[event.code];
      if(laneMove){
        event.preventDefault();
        event.stopImmediatePropagation();
        if(!event.repeat)moveGrate(lane+laneMove);
        return;
      }
      if (!["Space","Enter","KeyE"].includes(event.code)) return;
      if (event.code==="Enter" && event.target === close) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) tap();
    }

    function update(now) {
      if (destroyed) return;
      if (!ready&&now>=start) {
        ready = true;
        overlay.dataset.ready = "true";
        action.focus({preventScroll:true});
        if(tending)overlay.dataset.lane=String(lane);
        if(!muted)playSizzle(pot,false);
      }
      const elapsed = Math.max(0,now-start);
      if(ready&&!result&&!muted&&now-lastCookingFoley>=680){
        playSizzle(pot,false);lastCookingFoley=now;
      }
      const seconds = elapsed/1000;
      const fraction = clamp(elapsed/duration);
      const peak = pot ? soupBeats.findIndex((position,i)=>!pressed.has(i) && Math.abs(position-elapsed)<300) : -1;
      if(tending&&!result){
        const delta=Math.min(.10,Math.max(0,(now-lastHeatTick)/1000));
        lastHeatTick=now;
        const settle=1-Math.exp(-delta*16);
        foodY=mix(foodY,grillLanes[lane].y-6,reduced?1:settle);
        cooked[face]+=(.32*grillTemperature(elapsed)[lane])*delta;
        const hottest=Math.max(...cooked);
        if(hottest>=.85&&!reportMistake("grill-overheat",1))return;
        if(hottest>=1.08&&!reportMistake("grill-fire-danger",2))return;
      }
      if(pot&&!result){
        for(let index=0;index<soupBeats.length;index++){
          if(pressed.has(index)||missedBeats.has(index)||elapsed<=soupBeats[index]+300)continue;
          missedBeats.add(index);
          missed++;
          if(!reportSoupMistake())return;
        }
      }
      const inWindow = pot ? peak>=0 : tending ? cooked[face]>=.48&&cooked[face]<=.79 : Math.abs(fraction-grillPeak)<=.09;

      if (!result && windowShown!==inWindow) {
        overlay.dataset.window = String(inWindow);
        windowShown = inWindow;
      }
      const soundCue=pot?peak:tending?face:0;
      if (!result && inWindow && lastCue !== soundCue) {
        lastCue = soundCue;
        if (!muted) playSizzle(pot,false);
      }
      if (!result) {
        if (elapsed >= duration) {
          if (pot) finish(hits>=2?"good":"poor", hits>=2?"汤料基本搅匀":"搅得不够，汤料有点沉底");
          else if(tending) finishGrill();
          else finish("poor","错过翻面，焦边有些深");
        } else if (pot) {
          show((inWindow ? "汤面起泡，按一下  " : "跟住汤泡，逐次搅动  ") + hits + " / 3");
        } else if(tending){
          if(cooked[face]>.79)show(face===0?"火候过头，快翻面":"火候过头，快起锅");
          else if(inWindow)show(face===0?"这一面金黄了，翻面":"第二面金黄了，起锅");
          else if(now<grillHintUntil)show("火候未到，移到亮一些的火网");
          else show(face===0?"第一面 · 选火力，烤到金黄":"第二面 · 移到合适的火力");
        } else {
          show(inWindow ? "边缘金黄，翻面" : "等肉边变金黄");
        }
      }

      if (ctx) {
        const motion = reduced ? 0 : seconds;
        const resultAge = Math.max(0,now-resultAt);
        const fast = reduced ? 1 : clamp(resultAge/340);
        const stirProgress = reduced ? 1 : clamp((now-lastAction)/490);
        const stir = stirAngle(stirProgress);
        const agitation = (1-stirProgress)*stirStrength;
        const burst = result ? 1-clamp(resultAge/490) : 0;
        const browning=clamp(Math.max(...cooked)/.88);
        const heat=tending?clamp(.10+browning*.88):
          result?fade(result,Math.max(fraction,.6)):fade(null,Math.min(1,fraction*1.46));
        const flip = !pot && result && !reduced ? Math.sin(fast*Math.PI) : 0;
        ctx.clearRect(0,0,W,H);
        drawHearth(ctx,motion);
        ctx.save();
        if (pot) {
          ctx.translate(514,308);
          ctx.scale(.78,.46);
          ctx.translate(-480,-254);
          drawSoup(ctx,recipe,motion,heat,motion*.78+stir,agitation,inWindow&&!result);
        } else if(tending) {
          const spent=result?Math.max(0,resultAt-start):elapsed;
          drawGrate(ctx,spent,lane);
          const roll=reduced?1:clamp((now-turnAt)/395);
          drawRoast(ctx,514,foodY,browning,roll,Math.max(...cooked)>1.05,recipe);
          drawCookedSide(ctx,389,392,cooked[0],face===0);
          drawCookedSide(ctx,523,392,cooked[1],face===1);
        } else {
          ctx.translate(26,60);
          ctx.save();
          ctx.translate(480,250-flip*52);
          ctx.rotate(flip*.18);
          ctx.scale(1,1-flip*.56);
          ctx.translate(-480,-250);
          if(recipe==="eel")drawEel(ctx,heat,result==="poor" && fraction>.78);
          else drawRibs(ctx,heat,result==="poor" && fraction>.78);
          ctx.restore();
          if (!result || flip>.15) drawFlipper(ctx, flip);
        }
        ctx.restore();
        if(pot){
          const dip=Math.sin(stirProgress*Math.PI)*stirStrength;
          const ladleX=529-(Math.sin(stir)*32+12)*dip;
          const ladleY=310+Math.cos(stir)*11*dip;
          if(!result || agitation>.08)drawLadle(ctx,ladleX,ladleY,-.56+dip*.41,dip);
          drawStirSplash(ctx,ladleX-12,ladleY,stirProgress,stirStrength);
          drawVapor(ctx,515,300,motion,.26+heat*.52+agitation*.16,8,174,105+heat*40);
        }else{
          drawVapor(ctx,509,296,motion,.19+heat*.35,6,124,89+heat*28);
          ctx.save();
          ctx.translate(31,51);
          drawSparks(ctx,motion,heat,burst);
          ctx.restore();
        }
        drawMeter(ctx,result?Math.min(resultAt-start,duration):elapsed,pot,inWindow,pressed,peak,tending);
      }
      if(!destroyed)frame = requestAnimationFrame(update);
    }

    window.addEventListener("keydown", onKey, true);
    action.addEventListener("click", tap);
    canvas.addEventListener("click", selectGrate);
    close.addEventListener("click", cancel);
    update(performance.now());
    return {destroy};
  }

  function drawPortionMeter(ctx, amount, target) {
    const left=314, y=433, width=332;
    polygon(ctx,[[left-10,y],[left,y-9],[left+width,y-9],[left+width+10,y],[left+width,y+9],[left,y+9]],"#241721");
    polygon(ctx,[[left-6,y],[left,y-5],[left+width,y-5],[left+width+6,y],[left+width,y+5],[left,y+5]],"#91604b");
    ctx.fillStyle="#3d2633";
    ctx.fillRect(left,y-3,width,6);
    ctx.fillStyle="#b6ce89";
    ctx.fillRect(left+target[0]*width,y-5,(target[1]-target[0])*width,10);
    ctx.fillStyle="#efad79";
    ctx.fillRect(left,y-2,width*amount,4);
    const x=left+width*amount;
    polygon(ctx,[[x-4,y-10],[x+4,y-10],[x+4,y+7],[x,y+11],[x-4,y+7]],"#fce5ba");
  }

  function drawSeasoning(ctx, amount, falling, elapsed) {
    const shake=falling?Math.sin(elapsed*24)*5:0;
    for(let i=0;i<20;i++){
      if((i+1)/20>amount)break;
      const x=430+(i*37)%205;
      const y=244+(i*11)%63;
      const tint=i%4===0?"#e7c17a":i%2?"#d5b975":"#a9b779";
      polygon(ctx,[[x,y-2],[x+3,y],[x+1,y+2],[x-1,y+2]],tint);
    }
    if(!falling)return;
    ctx.save();
    ctx.translate(623+shake,151);
    ctx.rotate(-.35+Math.sin(elapsed*6)*.19);
    polygon(ctx,[[-23,-27],[-13,-38],[14,-37],[23,-25],[23,19],[10,27],[-14,24],[-24,13]],"#351e2b");
    polygon(ctx,[[-20,-26],[-12,-35],[12,-34],[19,-24],[17,15],[7,22],[-13,19],[-19,11]],"#d6a66b");
    polygon(ctx,[[-18,-22],[-9,-26],[-6,14],[-12,19],[-19,11]],"#edc590");
    polygon(ctx,[[-18,-36],[-5,-43],[15,-41],[19,-33],[10,-26],[-14,-28]],"#5e4238");
    stroke(ctx,[[-16,-34],[0,-39],[13,-37]],"#fdce98",2);
    ctx.restore();
    for(let i=0;i<18;i++){
      const t=(i*.161+elapsed*(1.05+i*.017))%1;
      const x=613+shake-(39+i*5)*t;
      const y=148+139*t*t;
      ctx.globalAlpha=clamp(t*5)*(1-t);
      polygon(ctx,[[x,y-2],[x+2,y],[x,y+4],[x-2,y+1]],i%2?"#cff2ac":"#ffe4ab");
    }
    ctx.globalAlpha=1;
  }

  const seasonings = {
    ribs:[{name:"焚叶香草",color:"#b6c474",glass:"#8e9d58"},{name:"暮麦蜜汁",color:"#eebd6b",glass:"#c88746"}],
    stew:[{name:"碎岩盐",color:"#e6dcca",glass:"#bfb489"},{name:"山菇高汤",color:"#dba776",glass:"#b27c4e"}],
    eel:[{name:"烟熏椒盐",color:"#e59683",glass:"#ba6658"},{name:"琥珀糖浆",color:"#f5c477",glass:"#ce9144"}],
    chowder:[{name:"干香叶",color:"#b7d493",glass:"#8f9f62"},{name:"淡奶汤底",color:"#f4dcaa",glass:"#c6a47d"}]
  };

  function drawSeasoningHand(ctx,x,y,angle,ingredient){
    ctx.save();
    ctx.translate(x,y);
    polygon(ctx,[[14,-20],[41,-39],[120,-79],[169,-89],[185,-65],[141,-43],[67,-13],[42,11],[20,13]],"#361f2c");
    polygon(ctx,[[19,-18],[44,-35],[123,-75],[166,-83],[177,-66],[137,-48],[64,-16],[39,7],[23,8]],"#ca8f68");
    polygon(ctx,[[20,-17],[53,-37],[124,-75],[159,-82],[142,-69],[82,-36],[52,-21],[27,-11]],"#eebc8a");
    polygon(ctx,[[118,-69],[167,-90],[186,-65],[145,-47],[131,-48]],"#702f35");
    polygon(ctx,[[137,-70],[168,-84],[179,-67],[148,-54]],"#974849");
    ctx.save();
    ctx.rotate(angle);
    polygon(ctx,[[-18,-15],[-14,-28],[13,-29],[24,-17],[27,2],[25,28],[14,35],[-10,31],[-19,20]],"#2c1e28");
    polygon(ctx,[[-15,-14],[-12,-25],[11,-25],[19,-15],[21,25],[12,31],[-9,27],[-15,19]],ingredient.glass);
    polygon(ctx,[[-13,-13],[-6,-14],[-5,19],[-10,23],[-13,15]],"#f8dbaf95");
    polygon(ctx,[[-10,8],[16,6],[19,25],[11,29],[-9,24]],ingredient.color);
    polygon(ctx,[[-14,-26],[-10,-33],[13,-34],[18,-28],[10,-21],[-12,-22]],"#7d553f");
    stroke(ctx,[[-8,-31],[5,-31],[13,-30]],"#e8bd81",2);
    ctx.restore();
    polygon(ctx,[[47,-27],[30,-23],[21,-20],[9,-12],[8,2],[17,7],[28,4],[41,-1],[53,-8]],"#442431");
    polygon(ctx,[[45,-23],[27,-18],[19,-16],[12,-9],[11,1],[17,3],[24,1],[37,-5],[50,-11]],"#f1bd91");
    ctx.restore();
  }

  function drawMixingBowl(ctx,amounts,pair,selected,amount,pouring,time,blend){
    const x=723,y=387;
    const progress=clamp(amounts.reduce((total,value)=>total+value,0)*.55+amount*.22);
    oval(ctx,x,y+23,85,13,"#281922ad");
    polygon(ctx,[[x-83,y-15],[x+81,y-15],[x+68,y+13],[x+43,y+30],[x-38,y+31],[x-65,y+13]],"#30202c");
    polygon(ctx,[[x-78,y-12],[x+76,y-12],[x+64,y+11],[x+41,y+26],[x-37,y+28],[x-62,y+11]],"#985a3d");
    polygon(ctx,[[x-78,y-11],[x-53,y-2],[x-49,y+13],[x-35,y+27],[x-63,y+10]],"#6f3d32");
    polygon(ctx,[[x+23,y+7],[x+73,y-11],[x+64,y+11],[x+41,y+26],[x+24,y+25]],"#b1744b");
    stroke(ctx,[[x-69,y-1],[x-52,y+12],[x-38,y+18],[x-10,y+19]],"#e19a63",2);
    oval(ctx,x,y-14,81,21,"#d19967");
    oval(ctx,x,y-13,70,15,"#3f2827");
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x,y-13,69,15,0,0,Math.PI*2);
    ctx.clip();
    if(progress>.01){
      oval(ctx,x,y-6,68,15,blend?"#d69c59":"#a36642");
      for(let i=0;i<30;i++){
        const filled=(i+1)/30<=progress;
        if(!filled)break;
        const drift=blend*Math.sin(i+time*8)*16;
        const px=x+(i*31%125)-61+drift;
        const py=y-7+(i*9%13)-10;
        const tint=pair[i%2].color;
        polygon(ctx,[[px-2,py],[px,py-2],[px+3,py],[px+1,py+1]],tint);
      }
    }
    ctx.restore();
    if(pouring){
      const jarX=752-selected*47;
      const jarY=231+Math.sin(time*19)*2.5;
      drawSeasoningHand(ctx,jarX,jarY,1.72-selected*.16,pair[selected]);
      for(let i=0;i<18;i++){
        const t=(i*.127+time*(1.12+i*.018))%1;
        const px=mix(jarX+25,x+(i%7-3)*6,t);
        const py=mix(jarY+2,y-12,t*t);
        ctx.globalAlpha=Math.sin(t*Math.PI)*.94;
        polygon(ctx,[[px-2,py-2],[px+2,py-4],[px+3,py+1],[px,py+4]],pair[selected].color);
      }
      ctx.globalAlpha=1;
    }
    if(blend){
      const turn=time*16;
      const ladleX=x+Math.cos(turn)*32;
      const ladleY=y-16+Math.sin(turn)*8;
      drawLadle(ctx,ladleX,ladleY,-.95+Math.sin(turn)*.17,.65);
      drawStirSplash(ctx,ladleX,ladleY,clamp(blend),.58);
    }
  }

  function drawMug(ctx, amount, pouring, elapsed, target) {
    const liquidLevel = value => mix(364, 196, clamp(value / .95));
    const y = liquidLevel(amount);
    const low = liquidLevel(target[0]);
    const high = liquidLevel(target[1]);
    const inRange = amount >= target[0] && amount <= target[1];
    oval(ctx,485,414,176,26,"#110c15b5");
    polygon(ctx,[[344,167],[606,167],[590,367],[572,397],[390,404],[363,381]],"#38242d");
    polygon(ctx,[[596,200],[628,179],[682,180],[710,211],[713,263],[683,310],[618,335],[592,316],[596,282],[626,290],[669,267],[685,229],[669,211],[639,215],[600,240]],"#211723");
    polygon(ctx,[[600,195],[629,184],[677,186],[700,216],[702,257],[677,301],[620,327],[601,310],[606,290],[628,300],[674,274],[693,230],[670,202],[636,208],[602,231]],"#b2795a");
    polygon(ctx,[[602,202],[628,193],[676,196],[693,218],[687,227],[675,209],[639,212],[603,234]],"#e4aa71");
    const walls=ctx.createLinearGradient(347,0,612,0);
    walls.addColorStop(0,"#9c684b");
    walls.addColorStop(.29,"#d79a6a");
    walls.addColorStop(.64,"#965046");
    walls.addColorStop(1,"#6a3e43");
    polygon(ctx,[[349,167],[604,167],[593,347],[575,379],[547,397],[398,395],[365,375]],walls);
    polygon(ctx,[[349,185],[368,195],[389,358],[375,370],[364,350]],"#f3bd7c84");
    polygon(ctx,[[555,192],[601,178],[592,347],[575,379],[547,397],[529,386]],"#321e2c6b");
    oval(ctx,476,169,130,39,"#f1bf80");
    oval(ctx,476,171,121,32,"#6f463e");
    oval(ctx,476,175,111,26,"#251824");
    ctx.save();
    polygon(ctx,[[392,192],[561,192],[550,356],[534,367],[409,367],[398,352]],"#2b1c25");
    ctx.beginPath();
    ctx.moveTo(391,195);
    ctx.lineTo(561,195);ctx.lineTo(550,354);ctx.lineTo(531,367);
    ctx.lineTo(409,367);ctx.lineTo(396,352);ctx.closePath();
    ctx.clip();
    if(amount>.01){
      const drink=ctx.createLinearGradient(395,0,556,0);
      drink.addColorStop(0,"#d58036");
      drink.addColorStop(.5,"#f8b94f");
      drink.addColorStop(1,"#c66a30");
      ctx.fillStyle=drink;
      ctx.fillRect(386,y,189,380-y);
      const wave=Math.sin(elapsed*9)*2;
      oval(ctx,477,y+2,91,6+(pouring?4:0),"#ffe094");
      for(let i=0;i<10;i++){
        const foamX=402+i*16+Math.sin(elapsed*3+i)*2;
        const foamY=y+1+Math.sin(elapsed*(pouring?10:4)+i*.73)*(pouring?3:1.2);
        oval(ctx,foamX,foamY,4+i%3,2+i%2,i%3?"#ffe7aa":"#fff4ce");
      }
      for(let i=0;i<9;i++){
        const t=(elapsed*(i*.094+.5)+i*.15)%1;
        oval(ctx,407+(i*23)%133,353-(352-y)*t,1+t,1+t,"#ffdc8b73");
      }
      stroke(ctx,[[396,y+4+wave],[429,y+1-wave],[468,y+6+wave],[503,y+3-wave],[550,y+5+wave]],"#fff1bc",2.8);
    }
    ctx.fillStyle = inRange ? "#ffe39b62" : "#bc9c5040";
    ctx.fillRect(388,high,177,low-high);
    ctx.restore();
    stroke(ctx,[[393,197],[404,354],[416,367]],"#e8a46f7e",3.2);
    stroke(ctx,[[557,197],[548,350],[535,367]],"#4d3036",3.2);
    stroke(ctx,[[394,high],[559,high]],inRange?"#ffe6a0":"#be8d51",2.2);
    stroke(ctx,[[394,low],[559,low]],inRange?"#ffe6a0":"#be8d51",2.2);
    if(amount>target[1]){
      const overflow=clamp((amount-target[1])/(1-target[1]));
      for(let i=0;i<8;i++){
        const px=401+i*21;
        const py=181+Math.sin(i*1.9+elapsed*9)*(2+overflow*4);
        oval(ctx,px,py,8+overflow*6,3+overflow*4,"#ffdda3");
      }
      stroke(ctx,[[419,191],[419,205],[420,209+overflow*42]],"#f9c065",5+overflow*2);
      stroke(ctx,[[532,191],[533,203],[533,209+overflow*25]],"#ffe0ad",4);
    }
    polygon(ctx,[[562,37],[570,26],[608,22],[630,2],[651,2],[646,18],[627,38],[585,44],[584,62],[567,62]],"#3a2529");
    polygon(ctx,[[567,39],[574,31],[610,28],[633,7],[645,7],[640,17],[624,34],[579,44],[579,57],[571,57]],"#b47a46");
    stroke(ctx,[[573,40],[610,32],[625,21]],"#edba77",3.5);
    if(pouring){
      const shift=Math.sin(elapsed*18)*4;
      const stream=[[576,59],[543,91],[510,134],[479+shift,182]];
      stroke(ctx,stream,"#9d4a34",11);
      stroke(ctx,stream,"#ffbe60",5.5);
      stroke(ctx,[[570,63],[535,101],[505,143],[478+shift,183]],"#ffe094",1.3);
      for(let i=0;i<8;i++){
        const t=(elapsed*2+i*.13)%1;
        oval(ctx,477+(i-4)*14*t,181-(16+i)*Math.sin(t*Math.PI),2.2,1.6,"#ffd178");
      }
    }
  }

  function mountPreparation(container, {recipe,label,stage,muted,onFinish,onCancel}) {
    const drink=stage==="drink";
    const pair=drink?null:seasonings[recipe];
    const width=drink?drinkWidth:W;
    const overlay=document.createElement("section");
    overlay.className=drink?"cook-overlay cook-workbench cook-drink-inset":"cook-overlay cook-workbench";
    overlay.dataset.kind=drink?"drink":"prep";
    overlay.setAttribute("role","dialog");
    overlay.setAttribute("aria-modal","true");
    overlay.setAttribute("aria-label",label||(drink?"倒酒":"备料"));
    overlay.innerHTML=`
      <div class="cook-stage">
        <canvas class="cook-canvas" width="${width}" height="${H}" aria-hidden="true"></canvas>
        <div class="cook-header">
          ${drink?'': '<h2 class="cook-label"></h2>'}
          <button class="cook-close" type="button"${drink?' aria-label="取消倒酒"':''}>${drink?"×":"返回 Esc"}</button>
        </div>
        <div class="cook-controls">
          <div class="cook-status" aria-live="polite"></div>
          ${pair?`<div class="cook-ingredients">
            <button type="button" class="cook-ingredient-one"><kbd>1</kbd> ${pair[0].name}</button>
            <button type="button" class="cook-ingredient-two"><kbd>2</kbd> ${pair[1].name}</button>
          </div>`:""}
          <button class="cook-action" type="button"></button>
        </div>
      </div>`;
    const scene=overlay.querySelector(".cook-stage");
    const canvas=overlay.querySelector(".cook-canvas");
    const action=overlay.querySelector(".cook-action");
    const status=overlay.querySelector(".cook-status");
    const close=overlay.querySelector(".cook-close");
    const ctx=canvas.getContext("2d");
    if(!drink)overlay.querySelector(".cook-label").textContent=label||"备料";
    container.appendChild(overlay);
    const resolution=window.CanvasResolution.mount(canvas,width,H);
    action.focus({preventScroll:true});

    const target=drink?[.69,.84]:[.61,.79];
    const fullTime=drink?2000:1520;
    const reduced=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches===true;
    const start=performance.now();
    let phase=drink?"pour":"chop";
    let chops=0, chopStart=null, chopImpact=-Infinity, chopQueue=0, chopReleased=true, phaseChangeAt=0, lastChopPress=-Infinity;
    let amount=0, heldAt=null, pointerId=null, activeKey=null;
    let lastPourFoley=-Infinity;
    let frame=0, closing=0, destroyed=false, result=null;
    let shownDrinkHint="";
    const choices=pair ? [
      overlay.querySelector(".cook-ingredient-one"),overlay.querySelector(".cook-ingredient-two")
    ] : [];
    const added=pair?[null,null]:[];
    let selected=0, blendAt=null;

    function displayPhase() {
      if(!drink) {
        scene.style.backgroundImage="url(" + sceneAssets[phase==="chop"?"chop-bench":"prep"].src + ")";
        action.innerHTML=phase==="chop"?"<kbd>空格</kbd>切配":
          phase==="blend"?"<kbd>空格</kbd>拌匀":pair?"<kbd>按住空格</kbd>入碗":"<kbd>按住空格</kbd>撒香料";
      }
      overlay.dataset.prepPhase=phase;
      updateStatus();
    }

    function targetMet() { return amount>=target[0]&&amount<=target[1]; }

    function choose(index) {
      if(phase!=="season" || !pair || added[index]!==null || heldAt!==null)return;
      selected=index;
      choices.forEach((choice,i)=>choice.setAttribute("aria-pressed",String(i===index)));
      updateStatus();
      action.focus({preventScroll:true});
    }

    const chooseFirst=()=>choose(0);
    const chooseSecond=()=>choose(1);

    function updateStatus() {
      if(result)return;
      const inside=targetMet();
      const message=phase==="chop"
        ? "切配 " + chops + " / 3"
        : phase==="blend"?blendAt===null?"两味调料入碗，拌匀":"拌匀中"
        : inside?"现在松手":pair?pair[selected].name+" · 亮区松手":"按住，进入亮区后松手";
      if(status.textContent!==message)status.textContent=message;
      if(drink){
        const hint=inside||amount>target[1]?"松手":heldAt!==null?"倒酒":"<kbd>空格</kbd>按住倒酒";
        if(hint!==shownDrinkHint) {
          action.innerHTML=hint;
          shownDrinkHint=hint;
        }
      }
      const cue=String(phase!=="chop"&&phase!=="blend"&&inside);
      if(overlay.dataset.window!==cue)overlay.dataset.window=cue;
    }

    function destroy() {
      if(destroyed)return;
      destroyed=true;
      cancelAnimationFrame(frame);
      clearTimeout(closing);
      window.removeEventListener("keydown",onKeyDown,true);
      window.removeEventListener("keyup",onKeyUp,true);
      window.removeEventListener("pointerup",onPointerUp,true);
      window.removeEventListener("pointercancel",onPointerCancel,true);
      window.removeEventListener("blur",clearHold);
      action.removeEventListener("pointerdown",onPointerDown);
      canvas.removeEventListener("pointerdown",onPointerDown);
      close.removeEventListener("click",cancel);
      choices[0]?.removeEventListener("click",chooseFirst);
      choices[1]?.removeEventListener("click",chooseSecond);
      overlay.remove();
      resolution.destroy();
    }

    function cancel() {
      if(result||destroyed)return;
      if(!muted)playFoley("uiClose",{intensity:.5});
      destroy();
      onCancel?.();
    }

    function gradeDose(value){
      if(value>=target[0]&&value<=target[1])return "perfect";
      return value>=target[0]-.18&&value<=target[1]+.11?"good":"poor";
    }

    function finish() {
      if(result||destroyed)return;
      const inside=targetMet();
      const doses=pair?added.map(gradeDose):[gradeDose(amount)];
      result=doses.includes("poor")?"poor":doses.includes("good")?"good":"perfect";
      overlay.dataset.result=result;
      overlay.dataset.window="false";
      close.disabled=true;
      status.textContent=pair?result==="perfect"?"两味调匀，火候见真章":result==="good"?"调味完成":"调料份量有些偏":
        inside?(drink?"酒正好斟满":"香料下得正好")
        : amount<target[0]?(drink?"酒倒少了":"香料有点少"):(drink?"酒倒多了":"香料下重了");
      if(!muted){
        playConfirm(result);
      }
      closing=setTimeout(()=>{
        if(destroyed)return;
        destroy();
        onFinish?.(result);
      },590);
    }

    function cut(now) {
      const pending=chopStart!==null&&!chopReleased?1:0;
      if(chops+pending+chopQueue>=3 || now-lastChopPress<75)return;
      lastChopPress=now;
      if(chopStart!==null){chopQueue++;return;}
      chopReleased=false;
      chopStart=now;
    }

    function updateCuts(now){
      if(chopStart===null)return;
      if(!chopReleased&&now-chopStart>=chopContact){
        chopReleased=true;
        chopImpact=chopStart+chopContact;
        chops++;
        if(!muted)playChop(chops);
      }
      if(now-chopStart<chopEnd)return;
      const ended=chopStart+chopEnd;
      if(chopQueue>0){
        chopQueue--;
        chopStart=ended;
        chopReleased=false;
      }else{
        chopStart=null;
        if(chops===3)phaseChangeAt=ended+38;
      }
    }

    function press(now) {
      if(result||destroyed)return;
      if(phase==="chop"){cut(now);return}
      if(phase==="blend"){
        if(blendAt===null){
          blendAt=now;
          if(!muted)playFoley("stir",{intensity:.68});
        }
        return;
      }
      if(heldAt!==null)return;
      heldAt=now;
      if(!muted){playFoley(drink?"pour":"season",{intensity:drink?.66:.55});lastPourFoley=now;}
    }

    function release(now) {
      if(heldAt===null||result||destroyed)return;
      amount=clamp((now-heldAt)/fullTime);
      heldAt=null;
      if(amount>.11)commitDose();
      else amount=0;
    }

    function commitDose() {
      if(!pair){finish();return}
      added[selected]=amount;
      choices[selected].disabled=true;
      amount=0;
      if(!muted)playFoley("season",{intensity:.45});
      if(added.every(value=>value!==null)){
        phase="blend";
        displayPhase();
      }else choose(1-selected);
    }

    function clearHold() {
      activeKey=null;
      pointerId=null;
      heldAt=null;
      if(!result)amount=0;
    }

    function onKeyDown(event) {
      if(drink&&event.code==="Tab"&&!result){
        event.preventDefault();
        (event.target===action?close:action).focus({preventScroll:true});
        return;
      }
      if(pair&&phase==="season"&&["Digit1","Digit2"].includes(event.code)){
        event.preventDefault();
        event.stopImmediatePropagation();
        choose(event.code==="Digit1"?0:1);
        return;
      }
      if(!["Space","Enter","KeyE","Escape"].includes(event.code))return;
      if((event.code==="Enter"||drink&&event.code==="Space")&&event.target===close)return;
      if((event.code==="Enter"||event.code==="Space")&&choices.includes(event.target))return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if(event.repeat)return;
      if(event.code==="Escape"){cancel();return}
      if(activeKey!==null||pointerId!==null)return;
      activeKey=event.code;
      press(performance.now());
    }

    function onKeyUp(event) {
      if(activeKey!==event.code)return;
      event.preventDefault();
      event.stopImmediatePropagation();
      activeKey=null;
      release(performance.now());
    }

    function onPointerDown(event) {
      if(event.button!==0||pointerId!==null||activeKey!==null)return;
      event.preventDefault();
      pointerId=event.pointerId;
      press(performance.now());
    }

    function onPointerUp(event) {
      if(pointerId!==event.pointerId)return;
      event.preventDefault();
      pointerId=null;
      release(performance.now());
    }

    function onPointerCancel(event) {
      if(pointerId===event.pointerId)clearHold();
    }

    function update(now) {
      if(destroyed)return;
      if(phase==="chop")updateCuts(now);
      if(phase==="chop"&&phaseChangeAt&&now>=phaseChangeAt) {
        phase="season";
        displayPhase();
        if(pair)choose(0);
      }
      if(!result&&heldAt!==null) {
        if(!muted&&now-lastPourFoley>=420){
          playFoley(drink?"pour":"season",{intensity:drink?.56:.35});lastPourFoley=now;
        }
        amount=clamp((now-heldAt)/fullTime);
        if(amount>=1){heldAt=null;commitDose()}
      }
      if(phase==="blend"&&blendAt!==null&&now>=blendAt+470&&!result)finish();
      updateStatus();
      if(ctx) {
        const elapsed=(now-start)/1000;
        const motion=reduced?0:elapsed;
        ctx.clearRect(0,0,width,H);
        if(phase==="chop"){
          drawChopBench(ctx,motion,chopStart===null?-1:now-chopStart,now-chopImpact,chops,recipe,reduced);
        }
        else if(drink){
          ctx.save();
          ctx.translate(-146,18);
          drawMug(ctx,amount,heldAt!==null,motion,target);
          ctx.restore();
        }else {
          drawHearth(ctx,motion);
          if(pair){
            const blend=blendAt===null?0:clamp((now-blendAt)/470);
            drawMixingBowl(ctx,added,pair,selected,amount,heldAt!==null,motion,blend);
          }else drawSeasoning(ctx,amount,heldAt!==null,motion);
          if(phase!=="blend")drawPortionMeter(ctx,amount,target);
        }
      }
      frame=requestAnimationFrame(update);
    }

    window.addEventListener("keydown",onKeyDown,true);
    window.addEventListener("keyup",onKeyUp,true);
    window.addEventListener("pointerup",onPointerUp,true);
    window.addEventListener("pointercancel",onPointerCancel,true);
    window.addEventListener("blur",clearHold);
    action.addEventListener("pointerdown",onPointerDown);
    canvas.addEventListener("pointerdown",onPointerDown);
    close.addEventListener("click",cancel);
    choices[0]?.addEventListener("click",chooseFirst);
    choices[1]?.addEventListener("click",chooseSecond);
    displayPhase();
    update(performance.now());
    return {destroy};
  }

  window.Cooking = {mount};
})();
