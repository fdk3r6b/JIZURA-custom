(() => {
  // Give spatial screen effects a complete local coordinate system per lyric band.
  // Keep the full-frame grade, grain, camera shake and flashes on their original clock.
  const original = J.Renderer.prototype.post;
  const globalTypes = new Set(['chroma','shake','flash','invert']);
  const surfaces = new WeakMap();
  J.Renderer.prototype.post = function(ctx, plan, t, tq, step, sc, scale, opt, allowFilter) {
    if (!plan.centerFree || !plan.zones || !plan.zones.length || (plan.zones.length > 1 && !J.cutAt(plan,tq)?.companion))
      return original.apply(this, arguments);
    const effects = plan.events.filter(ev => !globalTypes.has(ev.type) && t >= ev.t &&
      t < ev.t + Math.max(ev.dur,1/plan.fps));
    if (!effects.length) return original.apply(this, arguments);
    let band = surfaces.get(this);
    if (!band) {
      band = document.createElement('canvas');
      surfaces.set(this, band);
    }
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    const bandPlan = {...plan, events:effects, centerFree:false};
    const options = {...opt, sidePass:true};
    ctx.save();
    try {
      ctx.setTransform(1,0,0,1,0,0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      for (const z of plan.zones) {
        const w = Math.max(1,Math.round(z.w*cw/plan.W)), h = Math.max(1,Math.round(z.h*ch/plan.H));
        const x = Math.round(z.x*cw/plan.W), y = Math.round(z.y*ch/plan.H);
        if (band.width !== w) band.width = w;
        if (band.height !== h) band.height = h;
        const bx = band.getContext('2d');
        bx.globalCompositeOperation = 'copy';
        bx.drawImage(ctx.canvas,x,y,w,h,0,0,w,h);
        bx.globalCompositeOperation = 'source-over';
        original.call(this,bx,bandPlan,t,tq,step,sc,scale,options,allowFilter);
        ctx.clearRect(x,y,w,h);
        ctx.drawImage(band,x,y);
      }
    } finally { ctx.restore(); }
    return original.call(this,ctx,{...plan,events:plan.events.filter(ev=>globalTypes.has(ev.type))},
      t,tq,step,sc,scale,opt,allowFilter);
  };
})();
