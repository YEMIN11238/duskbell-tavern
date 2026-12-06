(() => {
  "use strict";

  const W = 1280;
  const H = 720;
  const radius = 12;
  const paintedRoom = new Image();
  paintedRoom.src = "art/room-service-lane-v14.jpg";
  const candles = [];
  const lanterns = [[53,183],[1227,183]];
  let roomBackdrop;
  function loadFoodSet(files){
    return Object.fromEntries(Object.entries(files).map(([key,file])=>{
      const image=new Image();
      image.src="art/"+file;
      return [key,image];
    }));
  }
  const foodImages=loadFoodSet({
    ribs:"cook-rib-golden.svg",
    stew:"cook-stew.svg", eel:"cook-eel.svg", plate:"cook-plate.svg"
  });
  const mealImages=loadFoodSet(Object.fromEntries(
    ["ribs","stew","eel","chowder"].map(key=>[key,`meal-${key}.png`])
  ));
  const mealAlias={skewers:"ribs",boneBroth:"stew",infernoRibs:"ribs",midnightChowder:"chowder"};
  function paintFood(c,key,x,y,w,h){
    const image=foodImages[key];
    if(!image?.complete||!image.naturalWidth)return false;
    c.drawImage(image,x-w/2,y-h/2,w,h);
    return true;
  }
  // Low elevated service composition. Staff works behind the long bar;
  // customers enter and sit on the four foreground stools, not in the staff lane.
  const counterShape=[[193,439],[1084,439],[1114,473],[1110,492],[1100,585],[180,585],[174,492],[169,474]];
  const tables = [315,535,765,980].map((x,index)=>({
    id:"table"+index,x,y:466,artX:x,artY:470,tx:x,ty:470,
    guestX:x,guestY:600,mealX:x+(x<657?23:-23),messY:470,depth:585,
    hit:[x-58,390,116,228]
  }));
  const guestPace=218;
  const guestRoutes=tables.map(table=>[
    [1114,690],[1114,623],[table.guestX,623],[table.guestX,table.guestY]
  ]);
  const routeLength=route=>route.slice(1).reduce((sum,point,index)=>sum+Math.hypot(point[0]-route[index][0],point[1]-route[index][1]),0);
  function guestDuration(index){
    const travel=routeLength(guestRoutes[index]||guestRoutes[0])/guestPace;
    return {arriving:travel+.42,leaving:travel+.32};
  }
  function alongRoute(route,distance){
    let remaining=Math.max(0,distance);
    for(let index=1;index<route.length;index++){
      const from=route[index-1],to=route[index];
      const length=Math.hypot(to[0]-from[0],to[1]-from[1]);
      if(remaining>length){remaining-=length;continue;}
      const progress=length?remaining/length:1;
      return {x:from[0]+(to[0]-from[0])*progress,y:from[1]+(to[1]-from[1])*progress,
        facing:to[0]!==from[0]?(to[0]>from[0]?"right":"left"):(to[1]>from[1]?"down":"up"),moving:remaining<length};
    }
    const [x,y]=route.at(-1);
    return {x,y,facing:"down",moving:false};
  }
  function guestPose(table,data,age){
    const route=guestRoutes[data.index]||guestRoutes[0],length=routeLength(route),travel=length/guestPace;
    const facing=table.guestX<657?"right":"left",drop=-28;
    if(data.state==="arriving"){
      const distance=Math.min(length,age*guestPace);
      const seat=Math.max(0,Math.min(1,(age-travel)/.42));
      const pose=alongRoute(route,distance);
      return {...pose,y:pose.y+drop*seat,facing:seat>0?facing:pose.facing,stride:distance/17,seat};
    }
    if(data.state==="leaving"){
      if(age<.32){
        const seat=1-age/.32;
        return {x:table.guestX,y:table.guestY+drop*seat,facing,moving:false,stride:0,seat};
      }
      const distance=(age-.32)*guestPace;
      return {...alongRoute([...route].reverse(),distance),stride:distance/17,seat:0};
    }
    return {x:table.guestX,y:table.guestY+drop,facing,moving:false,stride:0,seat:1};
  }
  const fixed = {
    exit:{id:"exit",x:169,y:408,artX:103,artY:318,tagY:369,hit:[37,181,131,218]},
    kitchen:{id:"kitchen",x:1143,y:405,artX:1133,artY:312,tagY:373,hit:[1039,125,183,251]},
    sign:{id:"sign",x:1177,y:477,artX:1207,artY:431,tagY:431,hit:[1161,401,87,65]},
    shop:{id:"shop",x:150,y:477,artX:87,artY:453,tagY:453,hit:[18,392,131,195]},
    drink:{id:"drink",x:1054,y:412,artX:970,artY:280,tagY:318,hit:[888,225,146,100]},
    pass:{id:"pass",x:657,y:412,artX:657,artY:333,tagY:335,hit:[591,257,133,125]},
  };
  const points = [fixed.exit,fixed.kitchen,...tables,fixed.shop,fixed.drink,fixed.pass,fixed.sign];
  // Feet may project over the bar's visible top: drawDepth hides the lower body.
  // The actual floor remains an 85px-deep free two-dimensional staff walkway.
  const floor=[[140,385],[1234,385],[1234,505],[1126,505],[1126,488],[170,488],[170,516],[132,516],[132,414]];
  const solids=[];
  function rect(c,x,y,w,h,color){
    c.fillStyle=color;
    c.fillRect(x,y,w,h);
  }
  function trace(c,points){
    c.beginPath();c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
    c.closePath();
  }
  function shape(c,points,color){
    c.fillStyle=color;trace(c,points);c.fill();
  }
  function ellipse(c,x,y,rx,ry,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  function line(c,color,width,...points){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...points[0]);points.slice(1).forEach(p=>c.lineTo(...p));c.stroke();
  }
  function gradient(c,x,y,r,color){
    const light=c.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);light.addColorStop(1,"#00000000");
    c.fillStyle=light;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function diamond(c,x,y,sz,color){
    shape(c,[[x,y-sz],[x+sz*.68,y],[x,y+sz],[x-sz*.68,y]],color);
  }
  const actorThemes={
    chef:{coat:"#852e43",light:"#ad4853",dark:"#572538",skin:"#efbc91",shade:"#c67a66",hair:"#2b1b2b",pants:"#332737"},
    bell:{coat:"#632a43",light:"#96384b",dark:"#341c32",skin:"#ebc99a",shade:"#ba8c76",hair:"#342333",pants:"#302236"},
    goat:{coat:"#ac754d",light:"#d6a15e",dark:"#70414b",skin:"#bd4d59",shade:"#81344b",hair:"#481d35",pants:"#3e2638"},
    moth:{coat:"#39404c",light:"#5e6070",dark:"#282638",skin:"#7e9292",shade:"#54656e",hair:"#303345",pants:"#322c3d"},
    traveler:{coat:"#847044",light:"#b99b5d",dark:"#514437",skin:"#e5af85",shade:"#ba7663",hair:"#392638",pants:"#4c3440"}
  };
  function edged(c,points,color,width=1.5){
    c.fillStyle=color;
    trace(c,points);
    c.fill();
    c.strokeStyle="#211625";c.lineWidth=width;c.lineJoin="round";c.stroke();
  }
  function limb(c,from,to,top,bottom,color,shade){
    const dx=to[0]-from[0],dy=to[1]-from[1],length=Math.hypot(dx,dy)||1;
    const nx=-dy/length,ny=dx/length;
    edged(c,[[from[0]+nx*top,from[1]+ny*top],[to[0]+nx*bottom,to[1]+ny*bottom],
      [to[0]-nx*bottom,to[1]-ny*bottom],[from[0]-nx*top,from[1]-ny*top]],color);
    shape(c,[[from[0]-nx*top,from[1]-ny*top],[to[0]-nx*bottom,to[1]-ny*bottom],
      [to[0]-nx*bottom*.12,to[1]-ny*bottom*.12],[from[0]+nx*top*.1,from[1]+ny*top*.1]],shade);
  }
  function actorHead(c,kind,theme,profile,back,time){
    const skin=theme.skin,shadow=theme.shade;
    if(kind==="chef"){
      const hair="#2b202d",hairLight="#4b3040",tan="#edb184",cheek="#c78369";
      edged(c,[[-8,-92],[8,-92],[10,-78],[0,-75],[-9,-81]],tan,1.3);
      shape(c,[[-8,-91],[-3,-91],[-2,-78],[-8,-82]],cheek);
      if(profile){
        edged(c,[[-14,-114],[-25,-115],[-31,-111],[-26,-107],[-32,-104],[-23,-101],[-13,-106]],hair,1.4);
        shape(c,[[-24,-112],[-17,-112],[-17,-106],[-27,-105],[-24,-108]],hairLight);
      }else if(back){
        edged(c,[[3,-107],[17,-109],[23,-103],[17,-96],[9,-96],[6,-101]],hair,1.4);
        shape(c,[[12,-105],[20,-103],[15,-98],[10,-98]],hairLight);
      }
      edged(c,[[-15,-108],[-13,-119],[-2,-124],[11,-120],[16,-110],[13,-97],[5,-91],[-8,-95]],hair);
      if(!back){
        const face=profile?[[-8,-113],[4,-114],[12,-110],[13,-104],[19,-100],[14,-97],[15,-89],[8,-86],[-2,-86],[-10,-94],[-11,-104]]:
          [[-12,-112],[0,-116],[12,-111],[15,-101],[13,-90],[7,-85],[-7,-85],[-13,-91],[-15,-102]];
        edged(c,face,tan,1.4);
        shape(c,profile?[[-10,-108],[-5,-108],[-3,-97],[3,-91],[12,-89],[8,-86],[-2,-86],[-10,-94]]:
          [[-13,-108],[-7,-110],[-6,-98],[-2,-93],[9,-89],[7,-85],[-7,-85],[-13,-91],[-15,-102]],cheek);
        shape(c,profile?[[-13,-113],[-4,-118],[8,-115],[12,-110],[4,-110],[-1,-113],[-5,-108],[-5,-99],[-9,-96],[-13,-101]]:
          [[-15,-110],[-9,-119],[2,-120],[13,-114],[12,-108],[3,-111],[-3,-114],[-9,-109],[-9,-98],[-13,-94],[-16,-101]],hair);
        shape(c,profile?[[-12,-112],[-7,-116],[-1,-116],[-5,-112],[-8,-109]]:
          [[-10,-115],[-4,-118],[4,-117],[8,-114],[-1,-115],[-7,-111]],hairLight);
        if(profile){
          shape(c,[[1,-108],[10,-109],[12,-106],[3,-104]],hair);
          shape(c,[[3,-103],[10,-105],[9,-101],[4,-101]],"#f3d1a4");
          shape(c,[[7,-104],[10,-105],[9,-101],[7,-101]],hair);
          line(c,"#a56659",1.1,[12,-102],[14,-97],[11,-96]);
          line(c,"#562e37",1.3,[5,-92],[12,-93]);
          line(c,"#e5a078",1.1,[6,-89],[12,-90]);
        }else{
          shape(c,[[-11,-108],[-3,-105],[-3,-102],[-11,-105]],hair);
          shape(c,[[3,-105],[12,-109],[12,-105],[4,-102]],hair);
          shape(c,[[-10,-103],[-4,-101],[-5,-99],[-9,-100]],"#f3d1a4");
          shape(c,[[4,-101],[11,-104],[10,-100],[5,-99]],"#f3d1a4");
          shape(c,[[-6,-102],[-4,-101],[-5,-99],[-6,-99]],hair);
          shape(c,[[5,-101],[7,-102],[7,-99],[5,-99]],hair);
          shape(c,[[0,-104],[4,-98],[3,-95],[-1,-95]],"#d39470");
          line(c,"#9b5d55",1,[1,-101],[3,-96]);
          line(c,"#562e37",1.3,[-5,-91],[5,-91],[9,-93]);
          line(c,"#e5a078",1,[-3,-88],[5,-88]);
        }
      }else{
        shape(c,[[-9,-111],[-2,-116],[9,-112],[12,-104],[6,-99],[-7,-101]],hairLight);
      }
      edged(c,[[-17,-115],[-22,-124],[-17,-132],[-4,-136],[7,-132],[15,-133],[23,-125],[18,-115],[13,-111],[-9,-111]],"#f3d5a0");
      shape(c,[[-20,-125],[-16,-132],[-4,-136],[7,-132],[15,-133],[22,-125],[11,-126],[0,-128],[-11,-126]],"#ffe5b8");
      shape(c,[[-16,-116],[-9,-116],[2,-118],[16,-116],[14,-111],[-9,-110]],"#bb916f");
      if(back)edged(c,[[4,-110],[18,-111],[22,-106],[13,-103],[8,-105]],"#e2bd8d",1);
      return;
    }
    if(kind==="bell"){
      for(const side of [-1,1]){
        edged(c,[[side*9,-113],[side*16,-126],[side*28,-130],[side*33,-122],[side*25,-124],[side*19,-119],[side*17,-107]],"#b87754");
        line(c,"#392437",1.5,[side*25,-124],[side*27,-114]);
        edged(c,[[side*24,-113],[side*30,-113],[side*32,-106],[side*23,-106]],"#de9c5a",1);
      }
      edged(c,[[-12,-112],[-3,-119],[9,-116],[15,-105],[12,-95],[5,-88],[3,-76],[-2,-82],[-6,-77],[-9,-93],[-14,-104]],skin);
      shape(c,[[-12,-110],[-6,-110],[-3,-98],[-7,-93],[-11,-98]],shadow);
      if(!back){
        shape(c,[[-10,-104],[-2,-102],[-4,-98],[-9,-99]],"#2b2030");
        shape(c,[[4,-103],[12,-107],[10,-100],[5,-99]],"#2b2030");
        shape(c,[[-1,-94],[3,-95],[5,-87],[0,-86]],"#362333");
      }
      return;
    }
    if(kind==="goat"){
      for(const side of [-1,1]){
        edged(c,[[side*8,-112],[side*14,-129],[side*25,-133],[side*31,-125],[side*27,-114],[side*22,-113],[side*25,-123],[side*22,-127],[side*17,-125],[side*14,-111]],"#e8c493");
        shape(c,[[side*14,-115],[side*18,-128],[side*25,-130],[side*25,-126],[side*20,-123],[side*18,-112]],"#b58d77");
      }
    }
    if(kind==="moth"){
      for(const side of [-1,1]){
        edged(c,[[side*7,-111],[side*13,-129],[side*23,-134],[side*20,-120],[side*12,-108]],"#ddcba3");
        line(c,"#988b80",1,[side*12,-113],[side*20,-130]);
      }
    }
    if(kind==="traveler"){
      edged(c,[[-20,-83],[-24,-107],[-9,-124],[9,-121],[21,-106],[20,-83],[12,-72],[11,-105],[3,-112],[-11,-103],[-12,-77]],theme.coat);
      shape(c,[[-22,-107],[-9,-124],[9,-121],[13,-115],[-7,-117],[-16,-105],[-16,-86],[-21,-83]],theme.light);
    }else{
      edged(c,[[-15,-105],[-11,-119],[0,-123],[12,-118],[16,-108],[8,-104]],theme.hair);
    }
    if(back){
      edged(c,[[-13,-106],[-7,-112],[8,-112],[14,-104],[12,-91],[3,-87],[-8,-92]],theme.hair);
      if(kind==="traveler"){
        edged(c,[[8,-96],[19,-97],[22,-91],[15,-86],[10,-88]],theme.hair,1);
        shape(c,[[15,-92],[22,-91],[17,-86],[12,-88]],"#573647");
      }
      return;
    }
    const face=profile?[[-10,-110],[5,-114],[12,-109],[13,-103],[20,-98],[15,-95],[15,-88],[4,-83],[-7,-90],[-11,-100]]:
      [[-12,-110],[2,-116],[13,-110],[14,-101],[10,-89],[1,-83],[-10,-89],[-15,-101]];
    edged(c,face,skin);
    shape(c,profile?[[-10,-107],[-4,-108],[-1,-94],[10,-88],[4,-83],[-7,-90],[-11,-100]]:
      [[-12,-108],[-6,-110],[-5,-98],[1,-91],[10,-89],[1,-83],[-10,-89],[-15,-101]],shadow);
    if(kind==="moth"){
      for(const side of [-1,1]){
        edged(c,[[side*2,-105],[side*10,-108],[side*13,-100],[side*10,-93],[side*3,-95]],"#eac66d",1.7);
        shape(c,[[side*5,-103],[side*9,-104],[side*9,-97],[side*6,-97]],"#fff0a4");
      }
      edged(c,[[-4,-87],[2,-91],[8,-87],[3,-81]],"#e3d2b0",1);
    }else{
      line(c,"#342033",2.2,profile?[2,-106]:[-11,-105],profile?[11,-108]:[-3,-102]);
      if(!profile)line(c,"#342033",2.2,[4,-102],[12,-106]);
      shape(c,profile?[[3,-102],[11,-104],[10,-100],[5,-100]]:[[-10,-101],[-3,-99],[-4,-97],[-9,-98]],"#f6d7b1");
      shape(c,profile?[[8,-103],[11,-104],[10,-100],[8,-100]]:[[-5,-100],[-3,-99],[-4,-97],[-5,-97]],"#231c2a");
      if(!profile){
        shape(c,[[4,-99],[11,-102],[10,-98],[5,-97]],"#f6d7b1");
        shape(c,[[5,-99],[7,-100],[7,-97],[5,-97]],"#231c2a");
      }
      shape(c,profile?[[12,-99],[17,-98],[14,-96]]:[[0,-99],[3,-96],[0,-94]],shadow);
      line(c,"#492435",1.1,profile?[5,-90]:[-4,-90],profile?[12,-92]:[5,-90]);
      if(kind==="traveler"){
        shape(c,[[-7,-91],[-1,-91],[2,-88],[10,-90],[9,-82],[2,-77],[-7,-82]],"#6e463e");
        line(c,"#efbf8a",1,[-1,-85],[6,-84]);
      }
    }
    if(kind==="goat"){
      shape(c,[[-15,-110],[-10,-120],[4,-121],[15,-112],[12,-108],[5,-111],[-1,-105],[-8,-108]],theme.hair);
      shape(c,[[-15,-104],[-22,-108],[-23,-102],[-14,-97]],skin);
    }
  }
  function drawCharacter(c,{x,y,kind="chef",facing="down",stride=0,moving=false,carrying=false,seat=0,eating=0,drink=false,action="",mood="calm",time=0,scale=1}){
    const painted=window.RoomCharacterArt?.draw(c,{x,y,kind,facing,stride,moving,carrying,seat,eating,drink,action,mood,time,scale});
    if(painted)return painted;
    if(kind==="staff-server"||kind==="staff-bartender")return null;
    const theme=actorThemes[kind]||actorThemes.chef;
    const profile=facing==="left"||facing==="right",back=facing==="up";
    const side=facing==="left"?-1:1;
    const wave=moving?Math.sin(stride):0,opposite=moving?Math.cos(stride):0;
    const bob=moving?-Math.abs(opposite)*1.4:0;
    const sit=Math.max(0,Math.min(1,seat));
    const breathe=moving?0:Math.sin(time*2.1)*.45;
    const shoulderY=-73+sit*10;
    c.save();c.translate(x,y+bob);c.scale(scale*side,scale);
    ellipse(c,0,2,20,6,"#130e1aa1");
    if(kind==="traveler"){
      edged(c,[[-16,-84],[-28,-74],[-28,-47],[-20,-39],[-13,-43],[-11,-76]],"#765346");
      edged(c,[[-29,-79],[-35,-78],[-36,-61],[-31,-56],[-26,-63]],"#b89669");
      line(c,"#4b3540",1.6,[-33,-77],[-32,-62]);
    }
    for(const sign of [-1,1]){
      const offset=sign*wave;
      const hip=[sign*(profile?5:8),-42+sit*12];
      const knee=profile?[sign*5+offset*10+sit*18,-21+Math.max(0,-offset)*5+sit*9]:
        [sign*9+offset*3,-23+Math.max(0,-offset)*6+sit*11];
      const ankle=profile?[sign*5+offset*15+sit*13,-3-Math.max(0,-offset)*8+sit*10]:
        [sign*10+offset*4,-3-Math.max(0,-offset)*8+sit*10];
      limb(c,hip,knee,6.5,5.3,theme.pants,"#241e30");
      limb(c,knee,ankle,5.5,4.4,theme.pants,"#241e30");
      edged(c,[[ankle[0]-5,ankle[1]-4],[ankle[0]+4,ankle[1]-4],[ankle[0]+(profile?12:7),ankle[1]+1],[ankle[0]+(profile?11:7),ankle[1]+5],[ankle[0]-6,ankle[1]+4]],"#69434a");
      shape(c,[[ankle[0]-5,ankle[1]+2],[ankle[0]+(profile?11:7),ankle[1]+2],[ankle[0]+(profile?11:7),ankle[1]+5],[ankle[0]-6,ankle[1]+4]],"#2b2030");
    }
    if(kind==="bell"||kind==="traveler"){
      edged(c,[[-17,-76],[-23,-48],[-27,-16+sit*17],[-13,-22+sit*17],[-2,-18+sit*17],[7,-23+sit*17],[19,-19+sit*17],[22,-45],[16,-76]],theme.coat);
      shape(c,[[-17,-67],[-8,-70],[-11,-27],[-23,-18],[-20,-45]],theme.dark);
      if(kind==="bell")shape(c,[[-7,-58],[1,-54],[5,-22],[-3,-18]],"#b88b79");
    }
    const width=profile?18:23;
    edged(c,[[-width+4,shoulderY-9],[-width-4,shoulderY-1],[-width+1,-48+sit*12],[-12,-40+sit*12],[12,-40+sit*12],[width,-49+sit*12],[width+3,shoulderY-1],[width-5,shoulderY-9],[3,shoulderY-14]],theme.coat);
    shape(c,[[-width+3,shoulderY-5],[-7,shoulderY-7],[-4,-45+sit*12],[-12,-40+sit*12],[-width+1,-48+sit*12]],theme.dark);
    shape(c,[[2,shoulderY-10],[width-5,shoulderY-9],[width+2,shoulderY-1],[width-4,shoulderY+3],[8,shoulderY-5]],theme.light);
    if(kind==="chef"){
      if(back){
        line(c,"#f3d3a1",3,[-13,shoulderY-7],[12,-43+sit*12]);
        line(c,"#f3d3a1",3,[12,shoulderY-7],[-13,-43+sit*12]);
        edged(c,[[-13,-43+sit*12],[13,-43+sit*12],[16,-27+sit*12],[-15,-27+sit*12]],"#e5c291",1);
      }else{
        edged(c,[[-11,shoulderY-8],[-8,shoulderY-8],[-6,shoulderY+8],[8,shoulderY+8],[10,shoulderY-8],[13,shoulderY-6],[11,shoulderY+11],[16,-29+sit*12],[-16,-29+sit*12],[-12,shoulderY+11]],"#efd2a0",1.3);
        shape(c,[[-12,shoulderY+12],[-7,shoulderY+14],[-8,-31+sit*12],[-16,-29+sit*12]],"#c19678");
        line(c,"#5b3040",3.4,[-12,-46+sit*12],[12,-46+sit*12]);
      }
    }
    if(kind==="moth"){
      edged(c,[[-17,shoulderY-10],[5,shoulderY-14],[20,shoulderY-9],[9,shoulderY+1],[-2,shoulderY-2],[-14,shoulderY+6]],"#8f3349",1.5);
      edged(c,[[-11,shoulderY+1],[-3,shoulderY+2],[1,-34+sit*12],[-10,-43+sit*12]],"#b34851",1);
      for(const sx of [-12,12]){c.strokeStyle="#d6a25f";c.lineWidth=2;c.beginPath();c.arc(sx,shoulderY+8,3,0,Math.PI*2);c.stroke();}
    }
    if(kind==="bell"){
      edged(c,[[-19,shoulderY-12],[-24,shoulderY-18],[-9,shoulderY-17],[0,shoulderY-11],[13,shoulderY-17],[24,shoulderY-14],[18,shoulderY-5],[4,shoulderY+1],[-10,shoulderY-3]],"#70283f");
      line(c,"#d09d65",1.5,[-9,shoulderY-2],[8,shoulderY+1]);
      edged(c,[[-3,shoulderY+1],[4,shoulderY+1],[7,shoulderY+13],[-7,shoulderY+13]],"#d59858",1);
    }
    if(kind==="traveler")line(c,"#d2ab6b",3.5,[13,shoulderY-7],[-9,-40+sit*12]);
    c.save();c.translate(0,sit*10+breathe);actorHead(c,kind,theme,profile,back,time);c.restore();
    const bite=Math.max(0,Math.sin(eating*Math.PI*2.3-.7));
    let hand=[profile?22:15,-42+sit*10];
    for(const sign of [-1,1]){
      const front=profile?sign===1:true;
      const arm=front?1:-1;
      const shoulder=[profile?(sign===1?13:-8):sign*23,shoulderY-1];
      let elbow=[profile?shoulder[0]+sign*wave*8:sign*27,shoulderY+18];
      let wrist=[profile?shoulder[0]+sign*wave*16:sign*27+sign*wave*3,-41+sit*12-Math.max(0,-wave*sign)*4];
      if(sit>0){
        elbow=[profile?25:sign*28,shoulderY+23];
        wrist=[profile?32:sign*27,shoulderY+31];
      }
      if(sit>0&&mood!=="calm"&&eating<=0){
        const tap=Math.sin(time*(mood==="furious"?10:5)+sign*.8);
        elbow=[profile?25:sign*25,shoulderY+15+tap*2];
        wrist=[profile?32:sign*27,shoulderY+(mood==="furious"&&sign>0?-1:29)+tap*(mood==="furious"?6:3)];
      }
      if(carrying&&front){
        elbow=[profile?19:sign*25,shoulderY+20];
        wrist=[profile?32:sign*21,shoulderY+7];
      }
      if(eating>0&&front){
        elbow=[profile?25:sign*23,shoulderY+23-bite*5];
        wrist=[profile?32-bite*17:sign*(27-bite*14),shoulderY+31-bite*48];
      }
      if(action&&front){
        const stroke=Math.sin(time*8);
        elbow=[profile?21:sign*20,shoulderY+19];
        wrist=[profile?28:sign*12,shoulderY+15+stroke*7];
      }
      limb(c,shoulder,elbow,7,5.8,theme.coat,theme.dark);
      if(kind==="chef")edged(c,[[elbow[0]-5,elbow[1]-4],[elbow[0]+5,elbow[1]-4],[elbow[0]+6,elbow[1]+2],[elbow[0]-5,elbow[1]+3]],theme.light,1);
      limb(c,elbow,wrist,4.6,3.5,theme.skin,theme.shade);
      edged(c,[[wrist[0]-4,wrist[1]-3],[wrist[0]+3,wrist[1]-4],[wrist[0]+5,wrist[1]+2],[wrist[0],wrist[1]+5],[wrist[0]-4,wrist[1]+2]],theme.skin,1);
      if(front){
        hand=wrist;
        if(eating>0&&!drink){
          const tip=wrist[1]+14-bite*29;
          line(c,"#d3c1ac",1.8,[wrist[0]+1,wrist[1]],[wrist[0]+4,tip]);
          ellipse(c,wrist[0]+4,tip-1,3.6,2.1,"#e6d3b3");
        }
        if(eating>0&&drink)mug(c,wrist[0]+5,wrist[1]+2,.52);
        if(action){
          if(action==="pot")line(c,"#d2a66f",3,[wrist[0],wrist[1]],[wrist[0]+5,wrist[1]+24]);
          else{
            line(c,"#6d423e",3,[wrist[0],wrist[1]],[wrist[0]+7,wrist[1]+1]);
            edged(c,[[wrist[0]+5,wrist[1]-5],[wrist[0]+19,wrist[1]-4],[wrist[0]+19,wrist[1]+6],[wrist[0]+6,wrist[1]+7]],"#c4b5ad",1);
          }
        }
      }
    }
    c.restore();
    return {x:x+hand[0]*side*scale,y:y+bob+hand[1]*scale};
  }
  function ambientBackdrop(){
    if(!roomBackdrop){
      roomBackdrop=paintedRoom;
    }
    return roomBackdrop;
  }
  function flicker(time,phase){
    return .56+Math.sin(time*8.1+phase)*.21+Math.sin(time*17.3+phase*.6)*.16;
  }
  function paintHearth(c,time,broken){
    c.save();c.translate(-61,130);c.scale(1.05,.8);
    // Fit the opening, leaving the original masonry and foreground logs in view.
    shape(c,[[259,222],[260,187],[277,157],[294,144],[328,139],[351,166],[356,192],[353,222],[337,227],[279,227]],"#100d19");
    shape(c,[[261,218],[263,186],[279,157],[295,145],[309,143],[283,169],[273,202],[277,220]],"#2b1422");
    shape(c,[[344,160],[351,175],[356,193],[353,218],[336,222],[342,209],[346,195]],"#381825");
    shape(c,[[270,223],[286,218],[315,220],[333,218],[347,222],[340,228],[278,230]],broken?"#321f2b":"#6e2d28");
    if(broken){
      shape(c,[[279,222],[298,222],[303,224],[281,226]],"#633132");
      shape(c,[[301,222],[309,222],[307,225],[297,225]],"#9a4c38");
      c.restore();return;
    }
    const intensity=flicker(time,1.8);
    const lean=Math.sin(time*6+1.4)*5;
    const tall=166-intensity*26;
    const left=187-flicker(time,3.2)*21;
    const right=189-flicker(time,4.4)*19;
    gradient(c,307,206,121,`rgba(255,133,48,${.09+intensity*.115})`);
    shape(c,[[279,222],[270,208],[274,left+8],[286,194],[282,left+2],[294,left-3],[295,187],[307,170],[303+lean,tall+8],[312+lean,tall],[320+lean,166],[323,180],[316,194],[330,182],[334,right],[343,186],[339,199],[347,205],[339,222],[327,226],[290,226]],"#ea7335");
    shape(c,[[284,221],[275,206],[280,193],[290,205],[290,187],[298,175],[305,191],[312,180],[313+lean,tall+10],[320+lean,172],[318,203],[330,194],[337,right+8],[337,195],[330,211],[341,207],[335,222],[312,226]],"#ffac3e");
    shape(c,[[295,222],[290,208],[300,214],[305,197-intensity*9],[312,188-intensity*7],[316,202],[313,213],[325,203],[328,218],[322,225]],"#ffdc79");
    shape(c,[[284,226],[294,223],[306,224],[302,227],[283,228]],"#ff8b50");
    shape(c,[[317,224],[335,222],[333,226],[321,227]],"#f9ab5e");
    for(let i=0;i<3;i++){
      const life=(time*(.9+i*.11)+i*.37)%1;
      const x=292+i*14+Math.sin(life*5+i)*4;
      c.globalAlpha=Math.sin(life*Math.PI)*.8;
      diamond(c,x,198-life*(47+i*5),2.6-life*1.1,"#ffc36d");
    }
    c.globalAlpha=1;c.restore();
  }
  function paintCandle(c,index,time){
    const [x,y]=candles[index];
    const wave=flicker(time,index*2.4+3);
    const lean=Math.sin(time*7.3+index*1.7)*2.4;
    gradient(c,x,y+1,43,`rgba(255,161,69,${.056+wave*.12})`);
    shape(c,[[x-6,y],[x-5,y-6],[x-2,y-11],[x+1+lean,y-12-wave*14],[x+4+lean,y-10],[x+6,y-3],[x+4,y+1],[x-2,y+2]],"#ffac42");
    shape(c,[[x-3,y],[x-2,y-5],[x+lean,y-9-wave*8],[x+3,y-5],[x+4,y],[x+1,y+1]],"#ffde82");
    line(c,"#9a5330",1.2,[x,y+1],[x,y-2]);
  }
  function paintLantern(c,index,time){
    const [x,y]=lanterns[index];
    const wave=flicker(time,7+index*1.7);
    const lean=Math.sin(time*8+index)*2.1;
    gradient(c,x,y-7,index===2?52:78,`rgba(255,152,60,${.053+wave*.14})`);
    shape(c,[[x-5,y-2],[x-7,y-19],[x+5,y-19],[x+4,y-3],[x,y]],`rgba(131,70,31,${.46-wave*.33})`);
    shape(c,[[x-3,y-3],[x-4,y-8],[x+lean,y-9-wave*9],[x+3,y-9],[x+4,y-6],[x+1,y-3]],`rgba(255,233,148,${.36+wave*.57})`);
  }
  function drawSteam(c,x,y,time,seed,scale){
    for(let i=0;i<2;i++){
      const rise=(time*.86+i*.48+seed)%1;
      const drift=Math.sin(rise*4+i+seed)*5*scale;
      const height=y-rise*28*scale;
      const w=(1.6+rise*2.9)*scale;
      c.globalAlpha=Math.sin(rise*Math.PI)*(.43-i*.07);
      shape(c,[[x+drift-w,height+6*scale],[x+drift+1.5*w,height+2*scale],[x+drift-w,height-3*scale],[x+drift+w*.5,height-9*scale],[x+drift+w*1.4,height-6*scale],[x+drift+w*.25,height-3*scale],[x+drift+w*2.5,height+3*scale],[x+drift+w*.25,height+7*scale]],"#ffdbad");
    }
    c.globalAlpha=1;
  }
  function paintedLetters(c,text,x,y,size,color){
    c.font=`800 ${size}px "PingFang SC", "Hiragino Sans GB", sans-serif`;
    c.textAlign="center";
    c.textBaseline="middle";
    c.fillStyle=color;
    c.fillText(text,x,y);
  }
  function drawKitchenDoor(c){
    paintedLetters(c,"后厨",1132,310,13,"#efb97a");
    shape(c,[[1063,376],[1204,375],[1205,382],[1064,384]],"#ffd59412");
  }
  function drawBusinessSign(c,state){
    const open=state.phase==="service",canOpen=state.canOpen!==false;
    c.save();c.translate(1205,431);c.rotate(-.1);
    paintedLetters(c,open?"营业":canOpen?"开张":"歇业",0,0,17,open?"#f4df95":"#512733");
    c.restore();
  }
  function drawDecor(c,state,time,foreground=false){
    const equipped=new Set(Array.isArray(state.decor)?state.decor:[]);
    if(!foreground){
      if(equipped.has("lantern")){
        const x=641,y=116,warm=flicker(time,4.7);
        line(c,"#37202c",4,[x,58],[x,91]);
        line(c,"#bd8052",1.4,[x-1,61],[x-1,89]);
        gradient(c,x,y,85,`rgba(255,178,76,${.10+.09*warm})`);
        edged(c,[[x-10,y-24],[x-6,y-30],[x+6,y-30],[x+10,y-24],[x+19,y-16],[x+13,y+20],[x,y+27],[x-13,y+20],[x-19,y-16]],"#4b2a32",2);
        shape(c,[[x-13,y-13],[x-3,y-10],[x-2,y+16],[x-9,y+13]],"#e8a24c");
        shape(c,[[x+1,y-10],[x+13,y-13],[x+9,y+13],[x+1,y+17]],"#ffd282");
        line(c,"#d79d59",2,[x-18,y-16],[x,y-21],[x+18,y-16]);
        diamond(c,x,y+23,3,"#e6b570");
      }
      if(equipped.has("sign")){
        const x=1204,y=396,swing=Math.sin(time*1.9)*.035;
        c.save();c.translate(x,y);c.rotate(swing);
        line(c,"#3d2331",3,[0,-19],[0,-8]);
        edged(c,[[-5,-8],[5,-8],[7,1],[13,8],[-13,8],[-7,1]],"#c58c4c",1.5);
        shape(c,[[-5,-6],[-1,-7],[0,4],[-8,5]],"#f0c277");
        ellipse(c,0,9,13,3,"#6e4036");ellipse(c,1,10,3,3,"#edb96d");
        c.restore();
        line(c,"#e0ac66",1.4,[1176,422],[1172,431],[1176,438]);
        line(c,"#e0ac66",1.4,[1233,422],[1237,431],[1233,438]);
      }
      return;
    }
    // Furnishings on the bar are drawn after its depth mask, so walking staff
    // cannot erase an equipped runner or planter with the original backdrop.
    if(equipped.has("runner")){
      edged(c,[[210,450],[1063,450],[1083,472],[1081,483],[192,483],[191,473]],"#502b3b",1.3);
      shape(c,[[210,452],[1062,452],[1075,466],[202,466]],"#884357");
      line(c,"#d6aa79",1.3,[212,455],[1060,455]);
      line(c,"#d6aa79",1.3,[201,476],[1075,476]);
      for(const x of [238,390,543,696,849,1002]){
        shape(c,[[x,457],[x+9,462],[x,467],[x-9,462]],"#cd9f70");
        shape(c,[[x,459],[x+5,462],[x,465],[x-5,462]],"#703747");
      }
      for(const x of [249,1041]){
        edged(c,[[x-20,482],[x+20,482],[x+18,535],[x,523],[x-18,535]],"#704050",1.4);
        line(c,"#d1a473",1.1,[x-16,488],[x+16,488]);
        diamond(c,x,509,7,"#d3a575");
      }
    }
    if(equipped.has("planter")){
      const x=1091,y=449;
      ellipse(c,x,y+4,26,7,"#21172580");
      edged(c,[[x-24,y-12],[x+22,y-12],[x+17,y+9],[x-16,y+9]],"#65403e",1.7);
      shape(c,[[x-20,y-9],[x-7,y-9],[x-5,y+6],[x-14,y+6]],"#ac7950");
      ellipse(c,x,y-12,24,7,"#2f2831");
      for(const [dx,dy,angle] of [[-16,-24,-1],[-6,-33,-1],[5,-28,1],[15,-25,1],[1,-42,1]]){
        edged(c,[[x+dx,y-9],[x+dx-8*angle,y+dy+6],[x+dx-4*angle,y+dy-6],[x+dx+5*angle,y+dy+1],[x+dx+4*angle,y-12]],"#82905d",1.1);
        line(c,"#b9bb78",.9,[x+dx,y-12],[x+dx,y+dy]);
      }
      for(const dx of [-13,5,16])diamond(c,x+dx,y-14,2,"#bf9b5c");
    }
  }
  function mug(c,x,y,s){
    ellipse(c,x+1*s,y+1*s,13*s,5*s,"#1b1325bd");
    c.strokeStyle="#df9e65";c.lineWidth=3*s;
    c.beginPath();c.ellipse(x+8*s,y-8*s,5*s,5*s,0,0,Math.PI*2);c.stroke();
    shape(c,[[x-9*s,y-17*s],[x+7*s,y-17*s],[x+6*s,y],[x-7*s,y]],"#a86042");
    shape(c,[[x-7*s,y-15*s],[x-3*s,y-15*s],[x-3*s,y-1*s],[x-6*s,y-1*s]],"#e59a65");
    ellipse(c,x-1*s,y-16*s,8*s,3*s,"#f4c88a");
    ellipse(c,x-1*s,y-16*s,6*s,1.8*s,"#633340");
  }
  function plate(c,x,y,s,food,shadow=true){
    food=mealAlias[food]||food;
    if(food==="drink"){mug(c,x,y+6*s,s);return;}
    if(shadow)ellipse(c,x+2*s,y+2*s,16*s,8*s,"#1c1322aa");
    const meal=mealImages[food];
    if(meal?.complete&&meal.naturalWidth){
      const width=34*s,height=width*meal.naturalHeight/meal.naturalWidth;
      c.drawImage(meal,x-width/2,y-height*.60,width,height);
      return;
    }
    if(!paintFood(c,"plate",x,y,36*s,25*s)){
      ellipse(c,x,y,15*s,8*s,"#d7ae8c");ellipse(c,x,y-1*s,11*s,5.1*s,"#834d44");
    }
    if(food&&paintFood(c,food==="chowder"?"stew":food,x,y-2*s,24*s,16*s))return;
    if(food==="stew"||food==="chowder"){
      ellipse(c,x,y-2*s,10*s,5*s,"#e5ab59");
      ellipse(c,x-2*s,y-3*s,3*s,1.6*s,"#f4d38c");diamond(c,x+4*s,y-1*s,3*s,"#82945c");
    }else if(food){
      shape(c,[[x-8*s,y-3*s],[x-2*s,y-7*s],[x+8*s,y-5*s],[x+10*s,y],[x+3*s,y+2*s],[x-5*s,y]],food==="eel"?"#829564":"#a84e36");
      line(c,"#e79b67",1.4*s,[x-4*s,y-3*s],[x+4*s,y-5*s]);diamond(c,x+6*s,y-1*s,2*s,"#9ea65c");
    }
  }
  function within(x,y,path){
    let inside=false;
    for(let i=0,j=path.length-1;i<path.length;j=i++){
      const a=path[j],b=path[i];
      if(((a[1]>y)!==(b[1]>y))&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    return inside;
  }
  function securePath(x,y,r=radius){
    return [[x,y],[x-r,y-r],[x+r,y-r],[x-r,y+r],[x+r,y+r]].every(([cx,cy])=>
      within(cx,cy,floor)&&!solids.some(object=>within(cx,cy,object)));
  }
  function nearestFloor(x,y){
    if(securePath(x,y))return {x,y};
    let best={x:657,y:420},distance=Infinity;
    for(let yy=398;yy<494;yy+=4)for(let xx=148;xx<1224;xx+=4){
      const d=(x-xx)**2+(y-yy)**2;
      if(d<distance&&securePath(xx,yy)){best={x:xx,y:yy};distance=d;}
    }
    return best;
  }
  function interactDistance(p,x,y){return Math.hypot(p.x-x,p.y-y);}
  function drawDepth(c,pos){
    if(!roomBackdrop||pos.y>=585||pos.x<155||pos.x>1126)return;
    c.save();trace(c,counterShape);c.clip();c.drawImage(roomBackdrop,0,0,W,H);c.restore();
  }
  function serveReaction(c,x,y,age,grade,reduceMotion){
    if(age>=.72||grade==="poor")return;
    const progress=age/.72;
    const count=grade==="perfect"?3:1;
    c.save();
    c.globalAlpha=1-progress;
    for(let i=0;i<count;i++){
      const offset=i===0?0:i===1?12:-8;
      const lift=reduceMotion?0:Math.sin(progress*2.25)*(23+i*5);
      const cx=x+offset*(.55+progress*.7);
      const cy=y-lift-i*5;
      ellipse(c,cx,cy,4.4,5.4,"#71402c");
      ellipse(c,cx-.8,cy-1,3.5,4.5,"#ffd17f");
      line(c,"#92512d",1,[cx-1,cy-3],[cx-1.4,cy+1]);
    }
    c.restore();
  }
  function customer(c,table,data,time,age,reduceMotion){
    const byName={"守钟人":0,"羊角工匠":1,"飞蛾信使":2,"披斗篷的旅客":3};
    const seed=Number.isInteger(data.sprite)?data.sprite:(byName[data.patron]??0);
    const pose=guestPose(table,data,age);
    const eating=data.state==="eating"||data.state==="served";
    drawCharacter(c,{...pose,kind:["bell","goat","moth","traveler"][seed],
      eating:eating?Math.max(.001,age):0,drink:data.recipeId==="drink",mood:data.mood||"calm",time:reduceMotion?0:time,scale:1.25});
    if(data.mood==="furious"&&!eating){
      const lift=reduceMotion?0:Math.sin(time*7)*2;
      line(c,"#dc8264",1.8,[pose.x+25,pose.y-110+lift],[pose.x+31,pose.y-116+lift],[pose.x+28,pose.y-121+lift]);
      line(c,"#dc8264",1.8,[pose.x+34,pose.y-111-lift],[pose.x+38,pose.y-117-lift]);
    }
    if(eating&&age<.72){
      serveReaction(c,pose.x+24,pose.y-62,age,data.grade,reduceMotion);
    }
  }
  function mount(container,options={}){
    const host=document.createElement("div");
    host.className="room-host";
    const stage=document.createElement("div");
    stage.className="room-stage";
    const canvas=document.createElement("canvas");
    canvas.width=W;canvas.height=H;canvas.tabIndex=0;
    canvas.setAttribute("aria-label","暮钟食堂前厅，WASD 自由移动，Shift 加速，E 或空格交互");
    stage.append(canvas);host.append(stage);container.replaceChildren(host);
    const resolution=window.CanvasResolution.mount(canvas,W,H);
    const c=resolution.ctx;
    const reducedMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const guests=new Map();
    let state={phase:"lobby",tables:[],stock:{}};
    let frame=0, prev=performance.now(), time=0, dead=false, reaction=null;
    let chefStride=0,chefMoving=false;
    let footDistance=0,lastFootstep=-Infinity;
    let progressDistance=0;
    function block(){return state.blocked||document.querySelector(".modal-wrap");}
    const motion=window.RoomMovement.mount(canvas,{
      start:{x:657,y:420}, facing:"down",
      walkable:securePath,profile:{speed:272,sprintMultiplier:1.38,reach:56},
      points, distance:interactDistance, blocked:block, onInteract(id){
        reaction=null;
        options.onInteract?.(id);
      }
    });
    const pos=motion.pos;
    function guestAge(index){
      const record=guests.get(index);
      return (record?.age||0)+(state.guestsPaused?0:Math.min(.12,time-(record?.since??time)));
    }
    function marker(point,pulse=0){
      const x=point.tx||point.x,y=point.ty||point.tagY;
      window.RoomMovement.drawTarget(c,x,y,time,pulse);
    }
    function drawChef(ambientTime){
      const direction=pos.direction;
      const showDish=state.held&&direction!=="up";
      const hand=drawCharacter(c,{x:pos.x,y:pos.y,kind:"chef",facing:direction,
        stride:chefStride,moving:chefMoving,carrying:!!state.held,time:ambientTime,scale:1.05});
      if(showDish){
        const recipe=state.held.recipe||"ribs";
        plate(c,hand.x,hand.y-3,.82,recipe);
        if(recipe!=="drink")drawSteam(c,hand.x,hand.y-11,ambientTime,.38,.56);
      }
      drawDepth(c,pos,ambientTime);
    }
    function drawStaff(member,ambientTime){
      const kind=member.kind||({emberrunner:"staff-server",lanternkeeper:"staff-bartender"})[member.id];
      if(!kind||!Number.isFinite(member.x)||!Number.isFinite(member.y))return;
      const facing=member.face||member.facing||"right",held=member.held;
      const hand=drawCharacter(c,{x:member.x,y:member.y,kind,facing,stride:Number(member.stride)||0,
        moving:!!member.moving,carrying:!!held,action:member.moving?"":member.action||"",time:ambientTime,scale:1.05});
      if(!hand)return;
      if(held){
        const recipe=typeof held==="string"?held:held.recipe||held.recipeId||"ribs";
        plate(c,hand.x,hand.y-3,.82,recipe);
        if(recipe!=="drink")drawSteam(c,hand.x,hand.y-11,ambientTime,.57,.5);
      }
      drawDepth(c,member);
    }
    function draw(){
      const reduceMotion=Boolean(reducedMotion?.matches);
      const ambientTime=reduceMotion ? .41 : time;
      rect(c,0,0,W,H,"#0d0a13");
      if(paintedRoom.complete&&paintedRoom.naturalWidth){
        c.drawImage(ambientBackdrop(),0,0,W,H);
        paintHearth(c,ambientTime,state.broken);
        for(let index=0;index<candles.length;index++)paintCandle(c,index,ambientTime);
        for(let index=0;index<lanterns.length;index++)paintLantern(c,index,ambientTime);
      }
      drawKitchenDoor(c);
      drawDecor(c,state,ambientTime);
      drawBusinessSign(c,state);
      const selected=motion.selected();
      const lit=state.phase==="service";
      const readyMeals=Array.isArray(state.preparedMeals)?state.preparedMeals.slice(0,4):[];
      readyMeals.forEach((recipe,i)=>{
        const x=657+(i-(readyMeals.length-1)/2)*30;
        plate(c,x,344,.75,recipe);
        if(recipe!=="drink")drawSteam(c,x,335,ambientTime,i*.23,.64);
      });
      if(lit||selected===fixed.drink)mug(c,909,306,.87);
      // A dropped mug or drink stays on the actual service floor until wiped up.
      for(const table of tables){
        const guest=state.tables?.find(data=>data.index===Number(table.id.slice(5)));
        if(!guest?.mess)continue;
        const x=table.guestX,y=table.messY;
        if(guest.mess==="spill"){
          ellipse(c,x,y,28,8,"#3c2232c9");
          shape(c,[[x-26,y],[x-15,y-5],[x-3,y-4],[x+7,y-7],[x+24,y-2],[x+29,y+3],[x+8,y+7],[x-15,y+5]],"#a3693c9c");
          line(c,"#d29b5b91",1,[x-17,y-1],[x-6,y-3],[x+5,y-1]);
        }else{
          ellipse(c,x,y,29,8,"#25172675");
          for(const [dx,dy,flip] of [[-20,-1,1],[-9,5,-1],[3,-4,1],[15,3,-1],[24,-2,1]]){
            shape(c,[[x+dx-5,y+dy+3],[x+dx+flip*3,y+dy-4],[x+dx+7,y+dy+2]],"#d7ac86");
            line(c,"#754536",1,[x+dx-4,y+dy+2],[x+dx+flip*3,y+dy-3]);
          }
        }
        if(guest.cleaning){
          const wipe=reduceMotion?0:Math.sin(ambientTime*13)*18;
          shape(c,[[x+wipe-9,y-4],[x+wipe+4,y-7],[x+wipe+12,y+2],[x+wipe-7,y+5]],"#f4d8a6");
          for(let i=0;i<3;i++)diamond(c,x-17+i*16,y-9-Math.sin(ambientTime*8+i)*3,1.7,"#f4d8a6");
        }
      }
      const actors=[];
      for(const [index,t] of tables.entries()){
        const guest=state.tables?.find(data=>data.index===index);
        if(!guest||guest.state==="empty"||guest.state==="dirty")continue;
        const age=guestAge(index);
        const pose=guestPose(t,guest,age);
        actors.push({y:pose.y,draw:()=>customer(c,t,guest,ambientTime,age,reduceMotion)});
      }
      actors.push({y:pos.y,draw:()=>drawChef(ambientTime)});
      for(const member of state.staff||[]){
        if(Number.isFinite(member.x)&&Number.isFinite(member.y))
          actors.push({y:member.y,draw:()=>drawStaff(member,ambientTime)});
      }
      actors.push({y:520,draw:()=>drawDecor(c,state,ambientTime,true)});
      actors.sort((a,b)=>a.y-b.y);
      actors.forEach(actor=>actor.draw());
      for(const [index,table] of tables.entries()){
        const guest=state.tables?.find(data=>data.index===index);
        if(!guest?.comment)continue;
        const pose=guestPose(table,guest,guestAge(index));
        const text=String(guest.comment),negative=guest.commentTone==="negative";
        c.save();c.font='600 12px "PingFang SC",sans-serif';c.textAlign="center";c.textBaseline="middle";
        const rows=text.length>16?[text.slice(0,16),text.slice(16,32)]:[text];
        const width=Math.min(206,Math.max(115,...rows.map(row=>c.measureText(row).width+22))),height=rows.length*18+16;
        const x=Math.max(width/2+8,Math.min(W-width/2-8,pose.x)),y=pose.y-205;
        edged(c,[[x-width/2+5,y-height],[x+width/2-5,y-height],[x+width/2,y-height+5],[x+width/2,y-5],[x+width/2-5,y],[x+6,y],[x,y+7],[x-5,y],[x-width/2+5,y],[x-width/2,y-5],[x-width/2,y-height+5]],negative?"#432332ed":"#261c2bea",1);c.strokeStyle=negative?"#d27d67":"#bd9c65";c.stroke();
        c.fillStyle=negative?"#f3b6a0":"#ffe2a2";rows.forEach((row,i)=>c.fillText(row,x,y-height+16+i*18));c.restore();
      }
      for(const [index,t] of tables.entries()){
        const guest=state.tables?.find(data=>data.index===index);
        if(!guest||guest.state==="empty"||guest.state==="dirty")continue;
        if(guest.state==="eating"||guest.state==="served"){
          const age=guestAge(index);
          const land=reduceMotion ? 0 : Math.max(0,1-age/.22);
          const y=t.ty+7-land*land*6;
          const recipe=guest.recipeId||"stew";
          const mealX=t.mealX;
          plate(c,mealX,y,.86,recipe);
          if(recipe!=="drink")drawSteam(c,mealX,y-8,ambientTime,index*.2,.75);
          continue;
        }
        if(!["offered","active","ready"].includes(guest.state))continue;
        const x=t.guestX,y=t.guestY-220+Math.sin(ambientTime*4)*2;
        ellipse(c,x,y,17,13,"#281d2bd9");
        plate(c,x,y+1,.73,guest.recipeId||"stew",false);
        if(guest.state==="offered")diamond(c,x+15,y-8,4,"#ffc47a");
        if(guest.mood==="impatient"||guest.mood==="furious"){
          c.strokeStyle=guest.mood==="furious"?"#dd715f":"#ca9572";c.lineWidth=2;
          c.beginPath();c.arc(x,y,21,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.max(.05,Number(guest.progress)||0));c.stroke();
        }
        const progress=Number(guest.progress);
        if(Number.isFinite(progress)){
          rect(c,x-17,y+15,34,3,"#241826");
          rect(c,x-17,y+15,34*Math.max(0,Math.min(1,progress)),3,progress<.27?"#ea7969":"#e5b27a");
        }
      }
      if(!block()){
        const pulse=reaction?Math.max(0,(reaction.until-time)/.24):0;
        const handoff=state.handoff?points.find(point=>point.id===state.handoff):null;
        if(handoff)marker(handoff,.48+.18*Math.sin(ambientTime*4));
        if(selected&&selected!==handoff)marker(selected,selected===reaction?.point?pulse:0);
        if(pulse&&reaction.point!==selected&&reaction.point!==handoff)marker(reaction.point,pulse);
        if(reaction)window.RoomMovement.drawFeedback(c,pos.x,pos.y,reaction.message,reaction.textUntil-time);
      }
    }
    function loop(now){
      if(dead)return;
      const dt=Math.max(0,Math.min(.034,(now-prev)/1000));prev=now;time+=dt;
      const beforeX=pos.x,beforeY=pos.y;
      motion.tick(dt);
      const travelled=Math.hypot(pos.x-beforeX,pos.y-beforeY);
      chefMoving=travelled>.02;
      chefStride+=travelled/17;
      if(chefMoving&&!document.hidden&&!block()){
        progressDistance+=travelled;
        if(progressDistance>=40){options.onProgress?.("move",{room:"hall",distance:progressDistance});progressDistance=0;}
        footDistance+=travelled;
        if(footDistance>=54&&now-lastFootstep>=220){
          window.GameAudio?.sfx("footstepWood",{intensity:.45,pan:(pos.x/W-.5)*.8});
          footDistance%=54;lastFootstep=now;
        }
      }else footDistance=0;
      if(dead)return;
      draw();
      frame=requestAnimationFrame(loop);
    }
    canvas.focus({preventScroll:true});
    frame=requestAnimationFrame(loop);
    return {
      update(snapshot){
        const paused=state.guestsPaused;
        const ages=new Map([...guests.keys()].map(index=>[index,guestAge(index)]));
        state=snapshot;
        for(const {id,index,state:status,age=0} of snapshot.tables||[]){
          if(status==="empty")guests.delete(index);
          else{
            const record=guests.get(index);
            const same=record?.id===id&&record?.status===status;
            if(same&&Math.abs(age-record.age)<.005&&paused===snapshot.guestsPaused)continue;
            const current=same?Math.max(age,Math.min(ages.get(index),age+.1)):age;
            guests.set(index,{id,status,since:time,age:current});
          }
        }
      },
      feedback(id,message){
        const point=points.find(candidate=>candidate.id===id);
        if(point)reaction={point,until:time+.24,message,textUntil:time+1.7};
      },
      teleport(x,y,facing){motion.teleport(nearestFloor(x,y),facing);},
      teleportTo(id,facing){
        const point=points.find(candidate=>candidate.id===id);
        if(point)this.teleport(point.x,point.y,facing);
      },
      destroy(){
        if(dead)return;
        dead=true;
        cancelAnimationFrame(frame);
        motion.destroy();resolution.destroy();
        host.remove();
      }
    };
  }

  function servicePoint(id){
    const point=points.find(candidate=>candidate.id===id);
    return point?{x:point.x,y:point.y}:null;
  }
  window.Room={mount,drawCharacter,guestDuration,servicePoint};
})();
