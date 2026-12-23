"""Identical inputs on both sides must have matching FX output at the same timestamp."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as w:
    browser = w.chromium.launch(channel='chrome',args=['--disable-gpu'])
    page = browser.new_page()
    html = Path('zh-hant/index.html').read_text(encoding='utf8').replace('const TL = {','window.engine=J;const TL = {')
    page.route('**/*',lambda r:r.fulfill(body=html,content_type='text/html') if r.request.resource_type=='document' else r.abort())
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='warning' and m.text.startswith('fx ') else None)
    page.goto('http://localhost/test')
    result=page.evaluate("""() => {
      const J=engine, R=new J.Renderer();
      const P=Object.assign(J.defaultProject(),{lyrics:'月光',centerFree:true,seed:1234});
      const failures=[], changed={}, ids=J.order('fx');
      for (const aspect of ['16:9','9:16']) {
        const plan=J.plan({...P,aspect},null), c=plan.cuts.find(c=>c.line===0);
        if (c.start!==c.companion.start || c.dur!==c.companion.dur) throw Error('clock mismatch');
        const cv=document.createElement('canvas'),x=cv.getContext('2d',{willReadFrequently:true});
        cv.width=aspect==='16:9'?640:360;cv.height=aspect==='16:9'?360:640;
        const z=plan.zones[0],w=Math.round(z.w*cv.width/plan.W),h=Math.round(z.h*cv.height/plan.H);
        plan.fx.texture=0;
        const sc=plan.style.schemes[0], scale=cv.width/plan.W;
        for (const type of ids) {
          x.fillStyle='#273442';x.fillRect(0,0,cv.width,cv.height);
          x.fillStyle='#f2a224';
          for (const [dx,dy] of [[0,0],[cv.width-w,cv.height-h]])
            for (let i=0;i<6;i++) x.fillRect(dx+30+i*21,dy+22,12,130);
          const one=()=>x.getImageData(0,0,w,h).data;
          const before=one();
          plan.events=[{t:.94,type,amp:1,dur:.25}];
          R.post(x,plan,1,1,24,sc,scale,{fast:true},true);
          const a=one(), b=x.getImageData(cv.width-w,cv.height-h,w,h).data;
          let diff=0, delta=0;
          for(let i=0;i<a.length;i++) {diff+=Math.abs(a[i]-b[i]); delta+=Math.abs(a[i]-before[i]);}
          if(diff/a.length>0.05) failures.push([aspect,type,diff/a.length]);
          if(delta>1000) changed[type]=true;
        }
      }
      return [ids.length,failures,Object.keys(changed).length,changed.hrPassingShadow,changed.xrTileLights];
    }""")
    print(result)
    assert not errors,errors
    assert not result[1] and result[3] and result[4]
    browser.close()
