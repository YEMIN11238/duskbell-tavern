(() => {
  "use strict";

  const models=new Map();
  const TAU=Math.PI*2;
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
  const median=values=>{
    const sorted=[...values].sort((a,b)=>a-b);
    const middle=Math.floor(sorted.length/2);
    return sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2;
  };

  function analyze(model) {
    if(model.status==="ready")return;
    const image=model.image,width=image.naturalWidth,height=image.naturalHeight;
    if(!width||!height)return;
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=height;
    let pixels;
    try {
      const context=canvas.getContext("2d",{willReadFrequently:true});
      context.drawImage(image,0,0);
      pixels=context.getImageData(0,0,width,height).data;
    } catch (_) {
      // Native file viewers may disallow pixel reads; the authored cell anchors
      // remain a usable fallback without altering or regenerating the artwork.
      pixels=null;
    }
    model.frames=[];
    for(let row=0;row<model.rows;row++)for(let column=0;column<model.columns;column++){
      const left=Math.floor(column*width/model.columns),top=Math.floor(row*height/model.rows);
      const cellWidth=Math.floor((column+1)*width/model.columns)-left;
      const cellHeight=Math.floor((row+1)*height/model.rows)-top;
      let minX=cellWidth,minY=cellHeight,maxX=-1,maxY=-1;
      if(pixels){
        for(let y=0;y<cellHeight;y++)for(let x=0;x<cellWidth;x++){
          if(pixels[((top+y)*width+left+x)*4+3]<=15)continue;
          minX=Math.min(minX,x);minY=Math.min(minY,y);
          maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
        }
      }else{
        minX=0;minY=0;maxX=cellWidth-1;maxY=cellHeight-1;
      }
      if(maxX<minX||maxY<minY){model.frames.push(null);continue;}
      const anchorY=pixels?maxY+1:cellHeight*.965;
      const box={left:minX,top:minY,width:maxX-minX+1,height:maxY-minY+1};
      // Horizontal cell centres are the authored pelvis line. Centring the alpha
      // box instead would shift the whole body when a hand reaches forward.
      model.frames.push({left,top,cellWidth,cellHeight,box,anchorX:cellWidth*.5,anchorY});
    }
    const references=(model.referenceFrames||model.frames.map((_,index)=>index))
      .map(index=>model.frames[index]).filter(Boolean).map(frame=>pixels?frame.box.height:frame.cellHeight*.93);
    if(!references.length){model.status="failed";return;}
    // One scale per character, measured from standing/walking cells only. Seated
    // poses stay shorter, and each gait frame retains its original proportions.
    model.referenceHeight=median(references);
    model.status="ready";
    canvas.width=0;canvas.height=0;
  }

  function register(kind,metadata) {
    if(!metadata?.src||!metadata.states)return false;
    const image=new Image();
    const model={
      ...metadata,image,columns:metadata.columns||4,rows:metadata.rows||4,
      height:metadata.height||131,nativeFacing:metadata.nativeFacing||"right",status:"loading"
    };
    models.set(kind,model);
    image.onload=()=>analyze(model);
    image.onerror=()=>{model.status="failed";};
    image.src=metadata.src;
    if(image.complete&&image.naturalWidth)analyze(model);
    return true;
  }

  function sequence(model,name,facing) {
    const state=model.states[name];
    if(!state)return null;
    let entry=state,nativeFacing=model.nativeFacing;
    if(!Array.isArray(state)&&!state.frames){
      const direction=state[facing]?facing:state[model.nativeFacing]?model.nativeFacing:Object.keys(state)[0];
      entry=state[direction];
      nativeFacing=direction;
    }
    if(!entry)return null;
    const descriptor=Array.isArray(entry)?{frames:entry}:typeof entry==="number"?{frames:[entry]}:entry;
    const frames=descriptor.frames?.filter(index=>model.frames[index]);
    if(!frames?.length)return null;
    const native=descriptor.facing||nativeFacing;
    const mirror=typeof descriptor.mirror==="boolean"?descriptor.mirror:
      (facing==="left"||facing==="right")&&(native==="left"||native==="right")&&facing!==native;
    return {frames,mirror,hand:descriptor.hand,fps:descriptor.fps};
  }

  function sample(model,params) {
    const {facing="down",moving=false,carrying=false,seat=0,eating=0,drink=false,action="",stride=0,time=0}=params;
    let names,phase=0;
    if(seat>.45){
      names=eating>0?[drink?"drink":"eat","eat","sit","idle"]:["sit","idle"];
      phase=eating>0?eating*2.1:0;
    }else if(action){
      const named=action==="pot"?"stir":action==="grill"||action==="spare"?"cook":action;
      names=[named,"action",carrying?"carryIdle":"idle","idle"];
      phase=time*5;
    }else if(moving){
      names=carrying?["carryWalk","walk","carryIdle","idle"]:["walk","idle"];
    }else{
      names=carrying?["carryIdle","idle"]:["idle"];
      phase=time*.9;
    }
    let selection;
    for(const name of names){selection=sequence(model,name,facing);if(selection)break;}
    if(!selection)return null;
    const frameCount=selection.frames.length;
    const position=moving&&seat<=.45&&!action
      ? Math.floor(((finite(stride,0)%TAU+TAU)%TAU)/TAU*frameCount)
      : Math.floor(Math.max(0,phase)*(selection.fps||1))%frameCount;
    return {...selection,index:selection.frames[position]};
  }

  function draw(context,params={}) {
    const model=models.get(params.kind||"chef");
    if(!model)return null;
    if(model.status!=="ready"){
      if(model.image.complete&&model.image.naturalWidth)analyze(model);
      if(model.status!=="ready")return null;
    }
    const selection=sample(model,params);
    if(!selection)return null;
    const frame=model.frames[selection.index],box=frame.box;
    const x=finite(params.x,0),y=finite(params.y,0),scale=finite(params.scale,1);
    const factor=model.height/model.referenceHeight*scale;
    const side=selection.mirror?-1:1;
    context.save();
    context.globalAlpha=1;
    context.shadowBlur=0;
    context.shadowColor="transparent";
    context.imageSmoothingEnabled=true;
    context.imageSmoothingQuality="high";
    context.translate(x,y);
    if(model.shadow!==false){
      context.fillStyle="#100b17a3";
      context.beginPath();
      context.ellipse(0,2*scale,18*scale,5*scale,0,0,TAU);
      context.fill();
    }
    context.scale(side,1);
    context.drawImage(model.image,
      frame.left+box.left,frame.top+box.top,box.width,box.height,
      (box.left-frame.anchorX)*factor,(box.top-frame.anchorY)*factor,box.width*factor,box.height*factor);
    context.restore();
    const hand=selection.hand||model.hand||[.7,.56];
    return {
      x:x+(frame.cellWidth*hand[0]-frame.anchorX)*factor*side,
      y:y+(frame.cellHeight*hand[1]-frame.anchorY)*factor
    };
  }

  window.RoomCharacterArt=Object.freeze({
    draw,register,
    status(kind){return models.get(kind)?.status||"missing";}
  });

  register("chef",{
    src:"art/chef-v15-atlas.png",columns:4,rows:4,height:144,nativeFacing:"right",
    referenceFrames:[0,1,2,3,4,5,6,13,14],hand:[.73,.53],
    states:{
      idle:{right:[0],down:[13],up:[14]},
      walk:{right:[1,2,3,4,5,6]},
      carryWalk:{right:[7,8,9,10,11,12]},
      carryIdle:{right:[15]}
    }
  });
  for(const [row,kind] of ["bell","goat","moth","traveler"].entries()){
    const start=row*4;
    register(kind,{
      src:"art/patrons-v15-atlas.png",columns:4,rows:4,height:131,
      nativeFacing:row<2?"right":"left",referenceFrames:[start,start+3],hand:[row<2?.72:.28,.56],
      states:{idle:[start],walk:[start,start+3],sit:[start+1],eat:[start+1,start+2,start+1]}
    });
  }
  for(const [kind,start,height] of [["staff-server",0,139],["staff-bartender",8,143]]){
    register(kind,{
      src:"art/staff-v16-atlas.png",columns:4,rows:4,height,nativeFacing:"right",
      referenceFrames:[start,start+1,start+2,start+3,start+4],hand:[.73,.49],
      states:{
        idle:{right:[start]},walk:{right:[start+1,start+2,start+3,start+4]},
        carryIdle:{right:[start+5]},carryWalk:{right:[start+6,start+7]}
      }
    });
  }
})();
