(() => {
  const info = $('cutInfo'), rate = $('motionBar');
  const reset = rate?.querySelector('button');
  if (reset) reset.id = 'motionReset';
  if (rate) {
    const slot = document.createElement('div');
    slot.className = 'rate-slot';
    rate.before(slot);
    slot.appendChild(rate);
  }
  const labels = new Map(CHIP_GROUPS.map(([g,,label]) => [label,g]));
  const positions = ['layout','enter','hold','exit','cam','decor','treat','bg','trans','fx'];
  const observer = new MutationObserver(arrange);
  function arrange() {
    observer.disconnect();
    const actions = info.querySelector(':scope > .cut-actions') || document.createElement('div');
    actions.className = 'cut-actions';
    const mobile = $('app').classList.contains('is-mobile');
    for (const item of [...info.children]) {
      if (item === actions || item === reset) continue;
      if (item.matches('.mono,.cut-roll,.cut-copy')) {
        actions.appendChild(item);
        continue;
      }
      const label = item.querySelector('b');
      if (!label) continue;
      const g = item.dataset.g || labels.get(label.textContent);
      const index = positions.indexOf(g);
      if (index >= 0) {
        item.style.gridColumn = String(index%5+1);
        item.style.gridRow = String(Math.floor(index/5)+1);
      }
      const value = document.createElement('span');
      value.textContent = item.textContent.slice(label.textContent.length);
      item.title = label.textContent + ' · ' + value.textContent;
      item.replaceChildren(label,value);
    }
    if (reset) {
      reset.hidden = !mobile && rate.hidden;
      if (mobile) {
        if (reset.parentElement !== rate) rate.appendChild(reset);
      } else if (reset.parentElement !== actions) actions.appendChild(reset);
    }
    if (actions.childElementCount && actions.parentElement !== info) info.appendChild(actions);
    observer.observe(info,{childList:true});
  }
  arrange();
  if (rate && reset) {
    let hidden = rate.hidden;
    new MutationObserver(() => {
      if (rate.hidden !== hidden) { hidden = rate.hidden; arrange(); }
    }).observe(rate, {attributes:true, attributeFilter:['hidden']});
    let mobile = $('app').classList.contains('is-mobile');
    new MutationObserver(() => {
      const next = $('app').classList.contains('is-mobile');
      if (next !== mobile) { mobile = next; arrange(); }
    }).observe($('app'), {attributes:true, attributeFilter:['class']});
  }
})();
