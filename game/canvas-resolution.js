(() => {
  "use strict";
  function mount(canvas,width,height) {
    const ctx=canvas.getContext("2d");
    canvas.dataset.logicalWidth=String(width);
    canvas.dataset.logicalHeight=String(height);
    let dead=false,scale=0;
    function resize(){
      if(dead)return;
      const bounds=canvas.getBoundingClientRect();
      const displayWidth=bounds.width||width;
      const next=Math.max(1,Math.min(3,(window.devicePixelRatio||1)*displayWidth/width));
      const backingWidth=Math.round(width*next),backingHeight=Math.round(height*next);
      if(canvas.width===backingWidth&&canvas.height===backingHeight&&scale===next)return;
      canvas.width=backingWidth;canvas.height=backingHeight;
      scale=next;
      ctx.setTransform(backingWidth/width,0,0,backingHeight/height,0,0);
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality="high";
    }
    resize();
    const observer=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;
    observer?.observe(canvas);
    window.addEventListener("resize",resize);
    return {ctx,resize,destroy(){dead=true;observer?.disconnect();window.removeEventListener("resize",resize);}};
  }
  window.CanvasResolution=Object.freeze({mount});
})();
