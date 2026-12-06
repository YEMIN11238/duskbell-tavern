(() => {
  "use strict";

  const WIDTH=1280, HEIGHT=720, FOOT_RADIUS=11;
  const ink="#1a121c";

  function asset(path) {
    const image=new Image();
    image.src="art/"+path;
    return image;
  }
  const backdrop=asset("kitchen-painted-room.jpg");
  const dishes={
    ...Object.fromEntries(["ribs","stew","eel","chowder"].map(id=>[id,asset(`meal-${id}.png`)])),
    drink:asset("meal-drink.svg")
  };
  const mealAlias={skewers:"ribs",boneBroth:"stew",infernoRibs:"ribs",midnightChowder:"chowder"};
  for(const [recipe,base] of Object.entries(mealAlias))dishes[recipe]=dishes[base];
  const available=image=>!!image?.complete&&!!image.naturalWidth;
  const reducedMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)");
  const hearthOpening=[[178,418],[178,380],[183,352],[195,324],[211,304],[227,289],[243,287],[249,304],[253,325],[250,349],[259,373],[247,382],[236,388],[221,400],[204,407],[187,421]];
  const basin=[[1050,311],[1062,299],[1081,299],[1099,296],[1115,298],[1131,332],[1119,345],[1080,346],[1060,339]];
  const ladle=[[303,250],[309,246],[315,250],[329,301],[334,308],[330,316],[322,316],[317,312],[319,304]];
  const pots=[
    {id:"pot",x:340,y:306,rx:36,ry:18,baseY:358,stirred:true},
    {id:"spare",x:846,y:594,rx:33,ry:16,baseY:646,stirred:false}
  ];
  const steamColor=(r,g,b)=>r>143&&g>=b-3;
  const paintedTraces=[
    {left:327,top:200,right:381,bottom:289,test:steamColor},
    {left:820,top:501,right:884,bottom:576,test:steamColor},
    {left:1079,top:286,right:1098,bottom:324,test:(r,g,b)=>g>73&&b>89&&b>r*1.13}
  ];
  let paintedPlate;

  // The walkable area follows the visible floor. The lower cutout is the hall doorway.
  const floor=[[267,178],[1144,174],[1159,301],[1167,547],[1150,582],[1150,685],[1044,685],[1044,574],[148,574],[227,463],[242,298]];
  const island=[[496,327],[556,272],[701,271],[768,324],[775,431],[761,484],[730,513],[563,515],[514,488],[491,454]];
  const solids=[
    island,
    [[362,144],[891,149],[890,214],[852,226],[453,224],[400,214]],
    [[120,220],[224,208],[284,274],[287,413],[257,475],[170,542],[105,526]],
    [[287,310],[314,303],[386,321],[398,410],[372,418],[282,419]],
    [[998,131],[1141,126],[1150,277],[1014,283],[995,256]],
    [[1022,286],[1131,273],[1157,310],[1155,416],[1134,451],[1077,441],[1033,412]],
    [[142,569],[1021,569],[1035,587],[1039,685],[146,684]],
  ];
  const points={
    grill:{id:"grill",x:608,y:544,artX:611,artY:609,hit:[564,579,91,97]},
    pot:{id:"pot",x:416,y:352,artX:339,artY:309,hit:[280,257,121,169]},
    spare:{id:"spare",x:832,y:544,artX:840,artY:605,hit:[783,569,114,112]},
    recipes:{id:"recipes",x:800,y:416,artX:641,artY:405,hit:[494,309,284,206]},
    hall:{id:"hall",x:1088,y:608,artX:1100,artY:607,hit:[1034,539,136,143]},
  };
  const start={x:1088,y:544};
  const pointList=Object.values(points);

  function within(x,y,path) {
    let inside=false;
    for(let i=0,j=path.length-1;i<path.length;j=i++) {
      const [a,b]=[path[j],path[i]];
      if(((a[1]>y)!==(b[1]>y)) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
    }
    return inside;
  }
  function walkable(x,y) {
    const corners=[[x,y],[x-FOOT_RADIUS,y-FOOT_RADIUS],[x+FOOT_RADIUS,y-FOOT_RADIUS],
      [x-FOOT_RADIUS,y+FOOT_RADIUS],[x+FOOT_RADIUS,y+FOOT_RADIUS]];
    return corners.every(([cx,cy])=>within(cx,cy,floor)&&!solids.some(solid=>within(cx,cy,solid)));
  }
  function rect(ctx,x,y,w,h,fill) {
    ctx.fillStyle=fill;
    ctx.fillRect(x,y,w,h);
  }
  function oval(ctx,x,y,rx,ry,fill) {
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fillStyle=fill;
    ctx.fill();
  }
  function trace(ctx,points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for(const point of points.slice(1))ctx.lineTo(...point);
    ctx.closePath();
  }
  function polygon(ctx,points,fill) {
    trace(ctx,points);
    ctx.fillStyle=fill;
    ctx.fill();
  }
  function vignette(ctx,x,y,r,color) {
    const light=ctx.createRadialGradient(x,y,0,x,y,r);
    light.addColorStop(0,color);
    light.addColorStop(1,"transparent");
    rect(ctx,x-r,y-r,r*2,r*2,light);
  }
  function replacePaintedTraces(ctx) {
    // Keep the original stone and copper work. Remove only the original steam and
    // stream strokes, with neighboring pixels providing the underlying colors.
    const scaleX=ctx.canvas.width/WIDTH,scaleY=ctx.canvas.height/HEIGHT;
    for(const trace of paintedTraces) {
      const {test}=trace;
      const left=Math.floor(trace.left*scaleX),top=Math.floor(trace.top*scaleY);
      const right=Math.ceil(trace.right*scaleX),bottom=Math.ceil(trace.bottom*scaleY);
      const width=right-left,height=bottom-top;
      const image=ctx.getImageData(left,top,width,height);
      const original=new Uint8ClampedArray(image.data);
      const hit=(x,y)=>{
        const i=(y*width+x)*4;
        return test(original[i],original[i+1],original[i+2]);
      };
      for(let y=0;y<height;y++) {
        let x=1;
        while(x<width-1) {
          if(!hit(x,y)){x++;continue;}
          const start=x;
          while(x<width-1&&hit(x,y))x++;
          const from=Math.max(0,start-3),to=Math.min(width-1,x+2);
          for(let p=from+1;p<to;p++) {
            const i=(y*width+p)*4,a=(y*width+from)*4,b=(y*width+to)*4;
            const t=(p-from)/(to-from);
            for(let channel=0;channel<3;channel++)
              image.data[i+channel]=original[a+channel]*(1-t)+original[b+channel]*t;
          }
        }
      }
      ctx.putImageData(image,left,top);
    }
  }
  function kitchenPlate() {
    if(!paintedPlate) {
      paintedPlate=document.createElement("canvas");
      paintedPlate.width=backdrop.naturalWidth;
      paintedPlate.height=backdrop.naturalHeight;
      const ctx=paintedPlate.getContext("2d",{willReadFrequently:true});
      ctx.drawImage(backdrop,0,0);
      try {replacePaintedTraces(ctx);}
      catch(error) {
        if(error.name!=="SecurityError")throw error;
      }
    }
    return paintedPlate;
  }
  function flicker(time,phase) {
    return .54+.22*Math.sin(time*7+phase)+.15*Math.sin(time*13+phase*3)+.09*Math.sin(time*23+phase*5);
  }
  function flame(ctx,x,y,width,height,bend,outer,inner) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(width,height);
    polygon(ctx,[[-.52,0],[-.6,-.25],[-.47,-.43],[-.43,-.66],[-.24,-.46],
      [-.17,-.73],[bend-.09,-.83],[bend+.02,-1],[bend+.2,-.77],[.29,-.50],
      [.42,-.66],[.54,-.34],[.51,-.13],[.37,.02]],outer);
    polygon(ctx,[[-.36,0],[-.37,-.20],[-.24,-.35],[-.19,-.54],[-.06,-.37],
      [bend+.03,-.69],[bend+.18,-.49],[.26,-.28],[.34,-.36],[.39,-.16],[.26,0]],inner);
    ctx.restore();
  }
  function drawHearth(ctx,time) {
    const heat=flicker(time,.7);
    ctx.save();
    trace(ctx,hearthOpening);
    ctx.clip();
    rect(ctx,174,284,88,139,"#110c18");
    vignette(ctx,218,406,65,"#a8352264");
    flame(ctx,211,421,49,80+heat*22,.11+Math.sin(time*6)*.12,"#ef7727","#ffca53");
    flame(ctx,222,409,40,64+flicker(time,1.9)*24,-.08+Math.sin(time*8)*.13,"#ffad36","#ffdc75");
    flame(ctx,205,424,30,47+flicker(time,3.8)*17,.13+Math.sin(time*7+1)*.14,"#ffb43c","#ffe393");
    ctx.restore();

    ctx.save();
    ctx.globalCompositeOperation="screen";
    vignette(ctx,218,394,120,`rgba(199,70,13,${.10+.13*heat})`);
    ctx.restore();
    for(let i=0;i<6;i++) {
      const age=(time*(.49+i*.033)+i*.189)%1;
      const x=204+i*6+Math.sin(age*4+i)*8+age*3;
      const y=392-age*(81+i*4);
      const a=Math.sin(age*Math.PI)*.86;
      polygon(ctx,[[x-1,y],[x+1,y-3],[x+2,y],[x,y+2]],`rgba(255,185,83,${a})`);
    }
  }
  function drawLanterns(ctx,time) {
    for(const [x,y,phase] of [[466,59,.6],[837,58,2.4],[1153,611,4.8]]) {
      const heat=flicker(time,phase);
      ctx.save();
      ctx.globalCompositeOperation="screen";
      vignette(ctx,x,y+10,66,`rgba(232,106,23,${.09+.15*heat})`);
      ctx.restore();
      flame(ctx,x,y+9,4.5,9+heat*5,.12*Math.sin(time*8+phase),"#fda448","#ffe29b");
    }
  }
  function drawSteam(ctx,x,y,time,strength,phase) {
    for(let i=0;i<3;i++) {
      const age=(time*(.57+i*.06)+phase+i*.34)%1;
      const sway=Math.sin(age*8+phase+i);
      const left=x-9+i*8+sway*(4+age*9);
      const top=y-age*(58+strength*14);
      const width=4+i+age*3;
      const height=16+i*3+age*8;
      const alpha=Math.sin(age*Math.PI)*(.57+.20*strength);
      polygon(ctx,[[left-1,top+height],[left-width,top+height*.74],
        [left-width*.3,top+height*.52],[left+width*.78,top+height*.32],[left+width*.22,top],
        [left+width*1.5,top+height*.28],[left+width*.33,top+height*.6],
        [left-width*.43,top+height*.8],[left+width*.27,top+height]],`rgba(255,216,153,${alpha})`);
    }
  }
  function drawSoup(ctx,plate,pot,time,strength) {
    const {x,y,rx,ry,baseY,stirred}=pot;
    const offset=stirred ? .37 : 1.59;
    const heat=flicker(time,offset);
    ctx.save();
    trace(ctx,[[x-rx+6,baseY-15],[x+rx-6,baseY-15],
      [x+rx-4,baseY+3],[x-rx+4,baseY+3]]);
    ctx.clip();
    rect(ctx,x-rx,baseY-16,rx*2,21,"#211222");
    for(const n of [-1,0,1])
      flame(ctx,x+n*13,baseY+1,13,(8+strength*4+heat*6)*(n===0?1.18:1),.17*Math.sin(time*7+n+offset),"#f58e2d","#ffdb76");
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.clip();
    const broth=ctx.createLinearGradient(x,y-ry,x,y+ry);
    broth.addColorStop(0,"#851e21");
    broth.addColorStop(.65,"#bf3f25");
    broth.addColorStop(1,"#f68934");
    rect(ctx,x-rx,y-ry,rx*2,ry*2,broth);
    polygon(ctx,[[x-rx,y+4],[x-rx*.48,y-ry*.26],[x+2,y+ry*.47],
      [x+rx*.62,y+ry*.34],[x+rx,y+1],[x+rx,y+ry],[x-rx,y+ry]],"#ffb24945");
    for(let i=0;i<7;i++) {
      const angle=time*(.52+strength*.42)+i*Math.PI*2/7+offset;
      const radius=.48+.25*Math.sin(i*2.7);
      const px=x+Math.cos(angle)*rx*radius,py=y+Math.sin(angle)*ry*radius;
      const size=2.8+i%3;
      oval(ctx,px+1.5,py+1,size+1,size*.6,"#841d18a0");
      polygon(ctx,[[px-size,py-1],[px-size*.23,py-size*.61],[px+size*.72,py-size*.5],
        [px+size,py+.8],[px+size*.28,py+size*.63],[px-size*.65,py+size*.43]],i%3===2?"#b6aa48":"#ffb956");
      polygon(ctx,[[px-size*.6,py-1],[px,py-size*.45],[px+size*.56,py-1],[px,py+.2]],i%3===2?"#d1bf64":"#ffda80");
    }
    for(let i=0;i<6;i++) {
      const age=(time*(1+strength*.4+i*.092)+i*.206+offset)%1;
      const px=x+Math.cos(i*3.18+offset)*rx*.77, py=y+Math.sin(i*2.3)*ry*.64;
      const radius=1+age*5;
      ctx.lineWidth=1.3;
      ctx.strokeStyle=`rgba(255,229,150,${(1-age)*.9})`;
      ctx.beginPath();
      ctx.ellipse(px,py,radius,radius*.53,0,.14,Math.PI*1.8);
      ctx.stroke();
      if(age<.26)oval(ctx,px-1,py-.9,1,1,"#ffe6ad");
    }
    ctx.restore();

    if(stirred) {
      ctx.save();
      trace(ctx,ladle);
      ctx.clip();
      ctx.drawImage(plate,0,0,WIDTH,HEIGHT);
      ctx.restore();
    }
    drawSteam(ctx,x+4,y-7,time,strength,offset);
  }
  function drawSink(ctx,time) {
    ctx.save();
    trace(ctx,basin);
    ctx.clip();
    polygon(ctx,basin,"#334457");
    polygon(ctx,[[1053,319],[1071,313],[1086,305],[1109,309],[1128,326],
      [1129,348],[1064,348]],"#536b7b");
    polygon(ctx,[[1061,332],[1082,333],[1102,320],[1117,327],[1124,347],[1069,350]],"#657d89");
    for(let i=0;i<4;i++) {
      const age=(time*1.8+i*.25)%1;
      const radius=3+age*24;
      ctx.beginPath();
      ctx.ellipse(1090,319,radius,1.9+age*11,-.08,i*.5,Math.PI*1.9+i*.39);
      ctx.lineWidth=1.1+age*.95;
      ctx.strokeStyle=`rgba(181,224,224,${.81*(1-age)})`;
      ctx.stroke();
    }
    ctx.restore();

    const bend=1.4*Math.sin(time*13)+.65*Math.sin(time*20);
    polygon(ctx,[[1087,286],[1094,287],[1095+bend,300],[1092+bend,318],
      [1087+bend,321],[1084+bend,318],[1086,300]],"#829fb0");
    polygon(ctx,[[1089,286],[1092,288],[1092+bend,304],[1088+bend,318],
      [1087+bend,312],[1087,300]],"#a6d0d1");
    for(let i=0;i<5;i++) {
      const age=(time*2.7+i*.21)%1;
      const y=290+age*25,x=1089+i%2+bend*age;
      rect(ctx,x,y,1.3,2.3+age*2,`rgba(220,251,241,${.50+age*.27})`);
    }
    for(let i=0;i<5;i++) {
      const age=(time*3.1+i*.19)%1;
      const x=1089+bend+age*(i-2)*6,y=319-Math.sin(age*Math.PI)*(3+i%3*2);
      oval(ctx,x,y,1.3,1,`rgba(210,246,238,${.88*(1-age)})`);
    }
  }
  function drawHallDoor(ctx,time) {
    const paint=(points,fill)=>polygon(ctx,points,fill);
    ctx.save();
    trace(ctx,[[1048,575],[1137,575],[1136,679],[1054,679]]);
    ctx.clip();
    paint([[1063,578],[1125,578],[1135,663],[1056,663]],"#ffa64a1c");
    paint([[1055,593],[1133,591],[1134,597],[1056,599]],"#ffd07953");
    paint([[1057,622],[1132,620],[1133,624],[1057,627]],"#f0ad5e3d");
    ctx.restore();

    // A brass plate on the doorway lintel carries the dining-room's table bell.
    paint([[1072,548],[1115,547],[1120,552],[1118,570],[1072,572],[1068,567]],"#2b1423");
    paint([[1075,550],[1113,549],[1117,553],[1116,567],[1074,569],[1071,565]],"#be7c48");
    paint([[1077,553],[1112,552],[1114,555],[1113,565],[1076,567],[1074,564]],"#542e31");
    paint([[1084,563],[1087,560],[1088,557],[1091,555],[1097,555],[1100,557],[1101,560],[1104,563]],"#f1be75");
    oval(ctx,1094,555,1.6,1.2,"#ffe0a0");
    oval(ctx,1077,560,1.3,1.3,"#f4bf7b");
    oval(ctx,1111,559,1.3,1.3,"#f4bf7b");

    vignette(ctx,1151,610,55,`rgba(255,161,77,${.10+.026*Math.sin(time*4)})`);
    paint([[1145,597],[1160,596],[1165,602],[1159,623],[1146,624],[1140,603]],"#281721");
    paint([[1145,604],[1159,603],[1155,619],[1148,620]],"#df8a47");
    paint([[1149,605],[1156,605],[1153,617],[1150,617]],"#ffdb8d");
    paint([[1143,600],[1147,596],[1159,596],[1163,599]],"#ce7950");
  }
  function kitchenLight(ctx,state,time) {
    for(const [x,y,radius,i] of [[188,389,114,0],[338,352,57,1],[848,602,69,2],[1104,643,105,3]]) {
      vignette(ctx,x,y,radius,`rgba(255,144,59,${.055+.033*Math.sin(time*4.2+i)})`);
    }
    if(state.stations?.grill?.broken) {
      ctx.save();
      trace(ctx,[[570,610],[583,587],[616,578],[647,595],[664,615],[646,640],[607,642],[577,631]]);
      ctx.clip();
      rect(ctx,565,573,105,73,"#15101a9b");
      ctx.restore();
    }
    for(const point of pointList.slice(0,3)) {
      const st=state.stations?.[point.id];
      if(!st||st.broken||!(st.progress||st.ready))continue;
      if(st.recipe&&available(dishes[st.recipe]))ctx.drawImage(dishes[st.recipe],point.artX-23,point.artY-21,46,32);
      for(let i=0;i<4;i++){
        const age=(time*.7+i*.25)%1;
        oval(ctx,point.artX+Math.sin(age*6+i)*6,point.artY-18-age*23,2+age*4,1+age*2,`rgba(255,223,182,${(.31+.14*(i%2))*(1-age)})`);
      }
      rect(ctx,point.artX-22,point.artY+19,44,4,"#211822");
      rect(ctx,point.artX-21,point.artY+20,42*Math.min(1,st.ready?1:st.progress),2,st.ready?"#a7cf84":"#eeac72");
    }
  }

  function drawKitchenCrisis(ctx,state,time) {
    for(const point of pointList.slice(0,3)) {
      const risk=state.stations?.[point.id];
      if(!risk||!(risk.heat>.3||risk.fire||risk.dousing))continue;
      const x=point.artX,y=point.artY;
      if(risk.heat>.3){
        const strength=risk.fire?1:Math.min(.65,risk.heat);
        for(let i=0;i<5;i++){
          const age=(time*(.32+i*.037)+i*.2)%1;
          const sx=x+Math.sin(age*7+i)*14+age*8,sy=y-13-age*(76+strength*56);
          const w=10+age*17;
          polygon(ctx,[[sx-w,sy+9],[sx-w*.7,sy-6],[sx+2,sy-13],[sx+w,sy-3],[sx+w*.7,sy+13],[sx-3,sy+17]],
            `rgba(100,83,95,${Math.sin(age*Math.PI)*strength*.43})`);
        }
      }
      if(risk.fire){
        const intensity=(1-(risk.suppression||0)*.65);
        vignette(ctx,x,y-18,95,`rgba(255,87,25,${.12+.08*Math.sin(time*13)})`);
        for(let i=-1;i<=1;i++)
          flame(ctx,x+i*20,y+12,30*intensity,(65+flicker(time,i+1)*22)*intensity,
            Math.sin(time*11+i)*.18,"#e95428","#ffd474");
        rect(ctx,x-28,y+29,56,5,"#1a111d");
        rect(ctx,x-27,y+30,54*(risk.suppression||0),3,"#c5d4ce");
      }
      if(risk.dousing){
        for(let i=0;i<7;i++){
          const age=1-risk.dousing,px=x+(i-3)*(6+age*7),py=y-15-34*Math.sin(age*Math.PI)+(i%3)*5;
          const a=risk.dousing*.8;
          polygon(ctx,[[px-3,py+2],[px-1,py-6],[px+3,py],[px+2,py+4]],`rgba(189,217,223,${a})`);
        }
      }
    }
  }

  function drawCinderCook(ctx,job,time,index=0,offset=0) {
    const point=points[job?.station];
    if(!point)return;
    const x=point.artX+55+offset,y=point.artY-15;
    const ash=job.staffId==="ashcook";
    const stir=Math.sin(time*6+index*1.8)*6;
    ctx.save();ctx.translate(x,y);
    oval(ctx,0,10,24,6,"#120e1a66");
    polygon(ctx,[[-14,-23],[-9,-41],[8,-42],[16,-23],[21,1],[8,-5],[0,4],[-8,-3],[-20,2]],ash?"#713b44":"#3e263b");
    polygon(ctx,[[-17,-51],[-22,-66],[-8,-61],[-2,-70],[7,-60],[20,-64],[14,-49],[12,-37],[0,-31],[-13,-38]],"#231b2c");
    if(ash){
      polygon(ctx,[[-15,-54],[-25,-64],[-25,-76],[-18,-69],[-9,-62]],"#c69c77");
      polygon(ctx,[[10,-60],[18,-70],[18,-77],[24,-71],[22,-61],[16,-53]],"#b78b6a");
      polygon(ctx,[[-18,-52],[-7,-58],[3,-58],[14,-52],[11,-42],[1,-39],[-12,-43]],"#52404a");
    }
    polygon(ctx,[[-13,-48],[-3,-45],[-9,-40]],"#ffc76a");
    polygon(ctx,[[3,-45],[13,-49],[9,-40]],"#ffc76a");
    polygon(ctx,[[-9,-32],[10,-32],[12,-7],[-11,-7]],"#d6ad80");
    polygon(ctx,[[-9,-28],[-3,-26],[-3,-10],[-10,-10]],ash?"#be8d65":"#b98e72");
    polygon(ctx,[[-11,-31],[0,-24],[10,-32],[9,-37],[0,-32],[-8,-37]],"#f6d7a1");
    polygon(ctx,[[-14,-29],[-29,-21+stir],[-47,-31+stir],[-51,-26+stir],[-31,-12+stir],[-11,-19]],"#53324a");
    polygon(ctx,[[13,-29],[24,-21-stir],[11,-10],[6,-16],[17,-24-stir]],"#53324a");
    polygon(ctx,[[-49,-43+stir],[-47,-43+stir],[-32,-7+stir],[-35,-5+stir]],"#a77c5a");
    if(!reducedMotion?.matches)drawSteam(ctx,0,-66,time,.12,2.4);
    ctx.restore();
    const meal=dishes[job.recipe];
    if(available(meal)){
      const width=35,height=width*meal.naturalHeight/meal.naturalWidth;
      ctx.drawImage(meal,point.artX-width/2,point.artY-height*.63,width,height);
    }
    const total=Number(job.total),remaining=Number(job.remaining);
    if(total>0&&Number.isFinite(remaining)){
      const progress=Math.max(0,Math.min(1,1-remaining/total));
      rect(ctx,point.artX-24,point.artY+24,48,4,"#241722");
      rect(ctx,point.artX-23,point.artY+25,46*progress,2,ash?"#e0b880":"#9bbd91");
    }
  }

  function kitchenWorkers(state){
    return (Array.isArray(state.autoWorkers)?state.autoWorkers:state.autoWork?[state.autoWork]:[])
      .filter(job=>job&&points[job.station]).slice(0,2);
  }
  function drawKitchenPlanter(ctx,state,time){
    if(!Array.isArray(state.decor)||!state.decor.includes("planter"))return;
    const x=700,y=147;
    oval(ctx,x,y+1,18,5,"#291c2777");
    polygon(ctx,[[x-17,y-11],[x+17,y-11],[x+13,y+7],[x-12,y+7]],"#7e5041");
    polygon(ctx,[[x-13,y-9],[x-4,y-9],[x-3,y+4],[x-10,y+4]],"#bb8656");
    oval(ctx,x,y-11,17,5,"#323034");
    for(const [dx,h] of [[-12,15],[-4,24],[5,20],[13,13]]){
      polygon(ctx,[[x+dx,y-11],[x+dx-6,y-h-8],[x+dx,y-h-13],[x+dx+7,y-h-5],[x+dx+3,y-11]],"#829465");
      polygon(ctx,[[x+dx,y-12],[x+dx,y-h-10],[x+dx+5,y-h-4]],"#b1b87c");
    }
    if(!reducedMotion?.matches)drawSteam(ctx,x,y-33,time,.04,3.1);
  }

  function mount(container,{onInteract,onProgress}={}) {
    const host=document.createElement("div");
    host.className="room-host";
    const stage=document.createElement("div");
    stage.className="room-stage";
    const canvas=document.createElement("canvas");
    canvas.width=WIDTH;
    canvas.height=HEIGHT;
    canvas.tabIndex=0;
    canvas.setAttribute("aria-label","暮钟食堂后厨，方向键或 WASD 自由移动，Shift 加速，E 或空格交互");
    stage.append(canvas);
    host.append(stage);
    container.replaceChildren(host);
    const resolution=window.CanvasResolution.mount(canvas,WIDTH,HEIGHT);
    const ctx=resolution.ctx;
    let state={phase:"lobby",stations:{}};
    let dead=false, frame=0, previous=performance.now(), time=0, reaction=null;
    let chefStride=0,chefMoving=false;
    let footDistance=0,lastFootstep=-Infinity;
    let progressDistance=0;
    function blocked(){return !!state.blocked||!!document.querySelector(".modal-wrap");}
    const motion=window.RoomMovement.mount(canvas,{
      start,facing:"up",walkable,profile:{speed:255,sprintMultiplier:1.4,reach:60},
      points:pointList,blocked,onInteract(id){
        reaction=null;
        onInteract?.(id);
      },
      distance:(point,x,y)=>Math.hypot(x-point.x,y-point.y)
    });
    function marker(point,pulse=0){
      window.RoomMovement.drawTarget(ctx,point.artX,point.artY-25,time,pulse);
    }

    function drawChef() {
      const {x:footX,y:footY,direction:facing}=motion.pos;
      const x=footX,y=footY;
      const direction=facing==="left"?"right":facing;
      const showDish=state.held&&direction!=="up";
      const working=state.working;
      const action=working?(["stew","chowder"].includes(mealAlias[working.recipe]||working.recipe)&&working.stage!=="prep"?"pot":"prep"):"";
      const hand=window.Room.drawCharacter(ctx,{x,y,kind:"chef",facing,stride:chefStride,
        moving:chefMoving,carrying:!!state.held,action,time,scale:1.25});
      const meal=dishes[state.held?.recipe];
      if(showDish&&available(meal)) {
        const width=28,height=width*meal.naturalHeight/meal.naturalWidth;
        ctx.drawImage(meal,hand.x-width/2,hand.y-height*.6,width,height);
      }
      if(available(backdrop)&&x>448&&x<816&&y>=272&&y<513) {
        ctx.save();
        trace(ctx,island);
        ctx.clip();
        ctx.drawImage(backdrop,0,0,WIDTH,HEIGHT);
        ctx.restore();
      }
    }
    function paint() {
      const ready=available(backdrop);
      const ambient=reducedMotion?.matches ? 1.47 : time;
      if(ready) {
        const plate=kitchenPlate();
        ctx.drawImage(plate,0,0,WIDTH,HEIGHT);
        drawHearth(ctx,ambient);
        for(const pot of pots) {
          const heat=state.stations?.[pot.id]?.progress ? 1 : .28;
          drawSoup(ctx,plate,pot,ambient,heat);
        }
        drawSink(ctx,ambient);
        drawHallDoor(ctx,ambient);
        drawLanterns(ctx,ambient);
      }
      else rect(ctx,0,0,WIDTH,HEIGHT,ink);
      drawKitchenPlanter(ctx,state,ambient);
      kitchenLight(ctx,state,ambient);
      const workers=kitchenWorkers(state),actors=[{y:motion.pos.y,draw:drawChef}];
      workers.forEach((job,index)=>{
        const duplicate=workers.slice(0,index).some(other=>other.station===job.station);
        const offset=duplicate?53:0;
        actors.push({y:points[job.station].artY-15,draw:()=>drawCinderCook(ctx,job,ambient,index,offset)});
      });
      actors.sort((a,b)=>a.y-b.y);
      actors.forEach(actor=>actor.draw());
      drawKitchenCrisis(ctx,state,ambient);
      if(!blocked()){
        const selected=motion.selected();
        const pulse=reaction?Math.max(0,(reaction.until-time)/.24):0;
        const handoff=points[state.handoff];
        if(handoff)marker(handoff,.48+.18*Math.sin(ambient*4));
        if(selected&&selected!==handoff)marker(selected,selected===reaction?.point?pulse:0);
        if(pulse&&reaction.point!==selected&&reaction.point!==handoff)marker(reaction.point,pulse);
        if(reaction){
          const {x,y}=motion.pos;
          window.RoomMovement.drawFeedback(ctx,x,y,reaction.message,reaction.textUntil-time);
        }
      }
    }
    function loop(now) {
      if(dead)return;
      const dt=Math.max(0,Math.min((now-previous)/1000,.034));
      previous=now;
      time+=dt;
      const beforeX=motion.pos.x,beforeY=motion.pos.y;
      motion.tick(dt);
      const travelled=Math.hypot(motion.pos.x-beforeX,motion.pos.y-beforeY);
      chefMoving=travelled>.02;
      chefStride+=travelled/17;
      if(chefMoving&&!document.hidden&&!blocked()){
        progressDistance+=travelled;
        if(progressDistance>=40){onProgress?.("move",{room:"kitchen",distance:progressDistance});progressDistance=0;}
        footDistance+=travelled;
        if(footDistance>=54&&now-lastFootstep>=220){
          window.GameAudio?.sfx("footstepStone",{intensity:.45,pan:(motion.pos.x/WIDTH-.5)*.8});
          footDistance%=54;lastFootstep=now;
        }
      }else footDistance=0;
      if(dead)return;
      paint();
      frame=requestAnimationFrame(loop);
    }

    canvas.focus({preventScroll:true});
    frame=requestAnimationFrame(loop);
    return {
      update(snapshot){state=snapshot;},
      feedback(id,message){
        const point=points[id];
        if(point)reaction={point,until:time+.24,message,textUntil:time+1.7};
      },
      teleportTo(id,facing="up"){
        const point=id==="hall"?start:points[id];
        if(point&&walkable(point.x,point.y))motion.teleport(point,facing);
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

  window.KitchenRoom={mount};
})();
