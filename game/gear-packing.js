(() => {
  "use strict";

  const shapes = {
    boar:[[0,0],[0,1],[1,1]],
    rabbit:[[0,0],[1,0]],
    eel:[[0,0],[1,0],[2,0]],
    herb:[[0,0],[0,1]],
    bone:[[0,0],[1,0]],
    ore:[[0,0]],
    horn:[[0,0],[0,1],[1,1]],
    bellShard:[[0,0]]
  };
  const stackLimit=3;

  function normalize(cells){
    const left=Math.min(...cells.map(([x])=>x));
    const top=Math.min(...cells.map(([,y])=>y));
    return cells.map(([x,y])=>[x-left,y-top]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
  }
  function rotations(cells){
    const choices=new Map();
    for(let i=0;i<4;i++){
      const normalized=normalize(cells);
      choices.set(JSON.stringify(normalized),normalized);
      cells=cells.map(([x,y])=>[-y,x]);
    }
    return [...choices.values()];
  }
  const poses=Object.fromEntries(Object.entries(shapes).map(([id,cells])=>[id,rotations(cells)]));

  function create(capacity){
    return {width:6,height:capacity>=24?4:3,slots:[],nextId:1};
  }
  function placementOptions(pack,occupied,kind){
    const options=[];
    for(let index=0;index<occupied.length;index++){
      const x=index%pack.width,y=Math.floor(index/pack.width);
      for(const pose of poses[kind]){
        if(pose.some(([dx,dy])=>x+dx>=pack.width||y+dy>=pack.height||occupied[(y+dy)*pack.width+x+dx]))continue;
        options.push(pose.map(([dx,dy])=>(y+dy)*pack.width+x+dx));
      }
    }
    return options;
  }
  function repack(pack,extra){
    let attempts=2800;
    const pieces=[...pack.slots,extra].sort((a,b)=>shapes[b.kind].length-shapes[a.kind].length);
    if(pieces.reduce((sum,slot)=>sum+shapes[slot.kind].length,0)>pack.width*pack.height)return null;
    const occupied=new Uint8Array(pack.width*pack.height);
    const placed=[];
    function put(index){
      if(index===pieces.length)return true;
      const piece=pieces[index];
      for(const cells of placementOptions(pack,occupied,piece.kind)){
        if(--attempts<0)return false;
        cells.forEach(cell=>occupied[cell]=1);
        placed.push({...piece,cells});
        if(put(index+1))return true;
        placed.pop();
        cells.forEach(cell=>occupied[cell]=0);
      }
      return false;
    }
    return put(0)?placed:null;
  }
  function insert(pack,kind,amount){
    if(!Object.hasOwn(shapes,kind))return 0;
    let remaining=amount;
    while(remaining>0){
      let stack=pack.slots.find(slot=>slot.kind===kind&&slot.amount<stackLimit);
      if(!stack){
        const occupied=new Uint8Array(pack.width*pack.height);
        for(const slot of pack.slots)slot.cells.forEach(cell=>occupied[cell]=1);
        const extra={id:pack.nextId,kind,amount:0};
        const [cells]=placementOptions(pack,occupied,kind);
        if(cells){
          stack={...extra,cells};
          pack.slots.push(stack);
        }else{
          const rebuilt=repack(pack,extra);
          if(!rebuilt)break;
          pack.slots=rebuilt;
          stack=rebuilt.find(slot=>slot.id===extra.id);
        }
        pack.nextId++;
      }
      const accepted=Math.min(remaining,stackLimit-stack.amount);
      stack.amount+=accepted;
      remaining-=accepted;
    }
    return amount-remaining;
  }
  function snapshot(pack){
    return {width:pack.width,height:pack.height,
      used:pack.slots.reduce((sum,slot)=>sum+slot.cells.length,0),
      slots:pack.slots.map(slot=>({...slot,cells:[...slot.cells]}))};
  }
  function poseOf(pack,id,turns=0){
    const slot=pack.slots.find(piece=>piece.id===id);
    if(!slot)return null;
    const pose=slot.cells.map(index=>[index%pack.width,Math.floor(index/pack.width)]);
    return rotatePose(pose,turns);
  }
  function rotatePose(pose,turns){
    for(let rotation=0;rotation<turns%4;rotation++)pose=pose.map(([x,y])=>[-y,x]);
    return normalize(pose);
  }
  function poseFor(kind,turns=0){
    return Object.hasOwn(shapes,kind)?rotatePose(shapes[kind],turns):null;
  }
  function targetCells(pack,pose,index,except){
    if(!Number.isInteger(index)||index<0||index>=pack.width*pack.height||!pose)return null;
    const occupied=new Set(pack.slots.filter(piece=>piece!==except).flatMap(piece=>piece.cells));
    const x=index%pack.width,y=Math.floor(index/pack.width);
    if(pose.some(([dx,dy])=>x+dx>=pack.width||y+dy>=pack.height||occupied.has((y+dy)*pack.width+x+dx)))return null;
    return pose.map(([dx,dy])=>(y+dy)*pack.width+x+dx);
  }
  function place(pack,id,index,turns){
    const slot=pack.slots.find(piece=>piece.id===id);
    const cells=slot&&targetCells(pack,poseOf(pack,id,turns),index,slot);
    if(!cells)return false;
    slot.cells=cells;
    return true;
  }
  function insertAt(pack,kind,amount,index,turns){
    if(amount<=0)return 0;
    const stack=pack.slots.find(piece=>piece.cells.includes(index));
    if(stack){
      if(stack.kind!==kind)return 0;
      const count=Math.min(amount,stackLimit-stack.amount);
      stack.amount+=count;
      return count;
    }
    const cells=targetCells(pack,poseFor(kind,turns),index);
    if(!cells)return 0;
    const count=Math.min(amount,stackLimit);
    pack.slots.push({id:pack.nextId++,kind,amount:count,cells});
    return count;
  }

  window.GearPacking={create,insert,insertAt,snapshot,place,poseOf,poseFor};
})();
