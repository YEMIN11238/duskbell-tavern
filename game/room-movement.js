(() => {
  "use strict";

  const stepSize = 32;
  const reach = 56;
  const vectors = {
    up: [0,-stepSize], left: [-stepSize,0],
    down: [0,stepSize], right: [stepSize,0]
  };
  const controls = {
    KeyW:"up", ArrowUp:"up", KeyA:"left", ArrowLeft:"left",
    KeyS:"down", ArrowDown:"down", KeyD:"right", ArrowRight:"right"
  };
  const stride = [1,2,3,2];
  const navigationStep = 16;
  const navigationDirections = [
    [1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]
  ];

  function mount(canvas, {start, facing, tileFor, walkable, profile={}, interactionReach, points, distance, blocked, onInteract}) {
    const logicalWidth=Number(canvas.dataset?.logicalWidth)||canvas.width;
    const logicalHeight=Number(canvas.dataset?.logicalHeight)||canvas.height;
    const canStand = walkable || ((x,y)=>Boolean(tileFor?.(x,y)));
    const actionReach = interactionReach ?? profile.reach ?? reach;
    const speed = profile.speed ?? 265;
    const sprintMultiplier = profile.sprintMultiplier ?? 1.35;
    let travelled = 0, path = [], target = null, destroyed = false;
    const keys = new Set();
    const shift = new Set();
    const pos = {...start, direction:facing, aimX:0, aimY:1, moving:false, stride:0};

    function nearby(at = pos) {
      let best = null, nearestDistance = actionReach;
      for (const point of points) {
        const gap = distance(point,at.x,at.y);
        if (gap < nearestDistance) {
          best = point;
          nearestDistance = gap;
        }
      }
      return best;
    }

    function inReach(point,at) {
      return point && distance(point,at.x,at.y) < actionReach;
    }

    function clearPath() {
      path = [];
      target = null;
    }

    function resetInput() {
      keys.clear();
      shift.clear();
      clearPath();
      pos.moving = false;
    }

    function activate(point) {
      if (destroyed || blocked() || !inReach(point,pos)) return false;
      clearPath();
      aim((point.artX ?? point.tx ?? point.x)-pos.x,(point.artY ?? point.ty ?? point.tagY ?? point.y)-pos.y);
      onInteract?.(point.id);
      return true;
    }

    function aim(dx,dy) {
      const length = Math.hypot(dx,dy);
      if (length < .001) return;
      pos.aimX = dx/length;
      pos.aimY = dy/length;
      const horizontal = pos.direction==="left"||pos.direction==="right";
      const useHorizontal = horizontal ? Math.abs(dx)*1.18>=Math.abs(dy) : Math.abs(dx)>Math.abs(dy)*1.18;
      pos.direction = useHorizontal ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down");
    }

    function clearSegment(from,to) {
      const count = Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)));
      for (let index=1;index<=count;index++) {
        const fraction = index/count;
        const x=from.x+(to.x-from.x)*fraction,y=from.y+(to.y-from.y)*fraction;
        if (!canStand(x,y)) return false;
        // Keep a subpixel corridor around interior samples. A segment grazing an
        // angled furniture corner must remain safe at any animation-frame phase.
        if (index<count && (!canStand(x-.75,y)||!canStand(x+.75,y)||
          !canStand(x,y-.75)||!canStand(x,y+.75))) return false;
      }
      return true;
    }

    function directApproach(point) {
      const length = Math.hypot(point.x-pos.x,point.y-pos.y);
      const count = Math.max(1,Math.ceil(length/4));
      for (let index=1;index<=count;index++) {
        const fraction = index/count;
        const next = {x:pos.x+(point.x-pos.x)*fraction,y:pos.y+(point.y-pos.y)*fraction};
        if (!canStand(next.x,next.y)) return null;
        if (inReach(point,next)) return next;
      }
      return null;
    }

    function planPath(point,destination) {
      const direct = point ? directApproach(point) : destination;
      if (direct && clearSegment(pos,direct)) return [direct];

      const origin = {x:pos.x,y:pos.y};
      const heuristic = point
        ? node=>Math.max(0,distance(point,node.x,node.y)-actionReach)
        : node=>Math.hypot(destination.x-node.x,destination.y-node.y);
      const reached = point
        ? node=>inReach(point,node)
        : node=>Math.hypot(destination.x-node.x,destination.y-node.y)<navigationStep*1.5&&clearSegment(node,destination);
      const first = {...origin,col:0,row:0,cost:0,estimate:heuristic(origin),previous:null};
      const pending = [first], visited = new Map([["0,0",first]]);
      let goal = null;
      while (pending.length) {
        let best = 0;
        for (let index=1;index<pending.length;index++) if (pending[index].estimate<pending[best].estimate) best=index;
        const node = pending.splice(best,1)[0];
        if (node.closed) continue;
        if (reached(node)) {goal=node;break;}
        node.closed = true;
        for (const [dc,dr] of navigationDirections) {
          const col=node.col+dc,row=node.row+dr;
          const x=origin.x+col*navigationStep,y=origin.y+row*navigationStep;
          if (x<0||x>logicalWidth||y<0||y>logicalHeight) continue;
          const next = {x,y};
          if (!clearSegment(node,next)) continue;
          const key = col+","+row;
          const cost = node.cost+Math.hypot(dc,dr)*navigationStep;
          const known = visited.get(key);
          if (known && known.cost<=cost) continue;
          const candidate = {...next,col,row,cost,estimate:cost+heuristic(next),previous:node};
          visited.set(key,candidate);
          pending.push(candidate);
        }
      }
      if (!goal) return null;
      const route = [];
      for (let node=goal;node.previous;node=node.previous) route.unshift({x:node.x,y:node.y});
      if (!point) route.push(destination);
      const smooth = [];
      let from = origin;
      while (route.length) {
        let next = route.length-1;
        while (next>0&&!clearSegment(from,route[next])) next--;
        from = route[next];
        smooth.push(from);
        route.splice(0,next+1);
      }
      return smooth;
    }

    function move(dx,dy,slide) {
      const count = Math.max(1,Math.ceil(Math.hypot(dx,dy)));
      const stepX=dx/count,stepY=dy/count;
      for (let index=0;index<count;index++) {
        if (canStand(pos.x+stepX,pos.y+stepY)) {
          pos.x+=stepX;pos.y+=stepY;
        } else if (slide) {
          if (canStand(pos.x+stepX,pos.y)) pos.x+=stepX;
          if (canStand(pos.x,pos.y+stepY)) pos.y+=stepY;
        } else return false;
      }
      return true;
    }

    function tick(delta) {
      if (destroyed) return;
      if (blocked()) {resetInput();return;}
      const beforeX=pos.x,beforeY=pos.y;
      const directions = new Set([...keys].map(code=>controls[code]));
      const dx=Number(directions.has("right"))-Number(directions.has("left"));
      const dy=Number(directions.has("down"))-Number(directions.has("up"));
      const length = Math.hypot(dx,dy);
      let remaining = Math.min(.1,Math.max(0,delta))*speed*(shift.size?sprintMultiplier:1);
      if (length) {
        aim(dx,dy);
        move(dx/length*remaining,dy/length*remaining,true);
      } else {
        while (path.length && remaining>0 && !destroyed) {
          if (target && inReach(target,pos)) {activate(target);break;}
          const next=path[0],x=next.x-pos.x,y=next.y-pos.y,gap=Math.hypot(x,y);
          if (gap<.1) {path.shift();continue;}
          aim(x,y);
          const used=Math.min(gap,remaining);
          if (!move(x/gap*used,y/gap*used,false)) {clearPath();break;}
          remaining-=used;
          if (used>=gap-.001) path.shift();
        }
        if (!destroyed && target && inReach(target,pos)) activate(target);
      }
      const moved=Math.hypot(pos.x-beforeX,pos.y-beforeY);
      travelled+=moved;
      pos.moving=moved>.001;
      pos.stride=travelled/17;
    }

    function hit(event) {
      const bounds = canvas.getBoundingClientRect();
      const x = (event.clientX-bounds.left)*logicalWidth/bounds.width;
      const y = (event.clientY-bounds.top)*logicalHeight/bounds.height;
      const point = points.find(({hit:[left,top,width,height]}) =>
        x >= left && x <= left+width && y >= top && y <= top+height);
      return {point,x,y};
    }

    function click(event) {
      if (blocked()) return;
      const {point,x,y} = hit(event);
      if (inReach(point,pos)) {activate(point);return;}
      resetInput();
      const to = point ? null : {x,y};
      if (!point && !canStand(x,y)) return;
      const nextPath = planPath(point,to);
      if (!nextPath) return;
      path = nextPath;
      target = point || null;
      canvas.focus({preventScroll:true});
    }

    function mouse(event) {
      canvas.style.cursor = !blocked() && hit(event).point ? "pointer" : "default";
    }

    function down(event) {
      if (blocked() || event.defaultPrevented) return;
      const direction = controls[event.code];
      if (direction) {
        event.preventDefault();
        if (event.repeat || keys.has(event.code)) return;
        keys.add(event.code);
        clearPath();
      } else if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
        shift.add(event.code);
      } else if (event.code === "KeyE" || event.code === "Space") {
        event.preventDefault();
        if (event.repeat) return;
        const point = inReach(target,pos) ? target : nearby();
        if (!point) return;
        activate(point);
      }
    }

    function up(event) {
      keys.delete(event.code);
      shift.delete(event.code);
      if (!keys.size&&!path.length) pos.moving=false;
    }

    canvas.addEventListener("click",click);
    canvas.addEventListener("mousemove",mouse);
    window.addEventListener("keydown",down);
    window.addEventListener("keyup",up);
    window.addEventListener("blur",resetInput);

    return {
      pos,
      tick,
      selected() {
        if (blocked()) return null;
        if (inReach(target,pos)) return target;
        return nearby();
      },
      walkFrame() {
        return pos.moving ? stride[Math.floor(travelled/13)%stride.length] : 0;
      },
      teleport(to,direction = pos.direction) {
        if (!to) return;
        pos.x = to.x;
        pos.y = to.y;
        pos.direction = direction;
        travelled = 0;
        pos.stride = 0;
        resetInput();
      },
      destroy() {
        destroyed = true;
        resetInput();
        canvas.removeEventListener("click",click);
        canvas.removeEventListener("mousemove",mouse);
        window.removeEventListener("keydown",down);
        window.removeEventListener("keyup",up);
        window.removeEventListener("blur",resetInput);
      }
    };
  }

  function drawTarget(ctx,x,y,time,pulse=0) {
    const opacity = Math.max(.45+.12*Math.sin(time*4),pulse);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.strokeStyle = "#ffd38f";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(x,y+2,10+5*pulse,4+3*pulse,0,0,Math.PI*2);
    ctx.stroke();
    ctx.fillStyle = "#ffc274";
    ctx.beginPath();
    ctx.moveTo(x,y-12);
    ctx.lineTo(x+3,y-8);
    ctx.lineTo(x,y-4);
    ctx.lineTo(x-3,y-8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFeedback(ctx,x,y,message,remaining) {
    if(!message||remaining<=0)return;
    ctx.save();
    ctx.globalAlpha=Math.min(1,remaining*3);
    ctx.font='600 16px "PingFang SC",sans-serif';
    ctx.textAlign="center";
    ctx.textBaseline="middle";
    const width=ctx.measureText(message).width+24;
    const center=Math.min(1266-width/2,Math.max(width/2+14,x));
    const top=Math.max(14,y-107);
    ctx.fillStyle="#241924ee";
    ctx.fillRect(center-width/2,top,width,30);
    ctx.strokeStyle="#c99467";
    ctx.lineWidth=1;
    ctx.strokeRect(center-width/2+.5,top+.5,width-1,29);
    ctx.fillStyle="#ffe3b0";
    ctx.fillText(message,center,top+15);
    ctx.restore();
  }

  window.RoomMovement = {mount, stepSize, vectors, drawTarget, drawFeedback};
})();
