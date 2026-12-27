(() => {
  const info = $('cutInfo'), rate = $('motionBar');
  let slot;
  if (rate) {
    slot = document.createElement('div');
    slot.className = 'rate-slot';
    info.after(slot);
    slot.appendChild(rate);
    const reset = rate.querySelector('button');
    if (reset) reset.id = 'motionReset';
  }
  const labels = new Map(CHIP_GROUPS.map(([g,,label]) => [label,g]));
  const positions = ['layout','enter','hold','exit','cam','decor','treat','bg','trans','fx'];
  const observer = new MutationObserver(arrange);
  function arrange() {
    observer.disconnect();
    const actions = info.querySelector(':scope > .cut-actions') || document.createElement('div');
    actions.className = 'cut-actions';
    for (const item of [...info.children]) {
      if (item === actions) continue;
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
    if (slot) {
      if ($('app').classList.contains('is-mobile')) {
        if (slot.previousElementSibling !== info) info.after(slot);
      } else if (slot.parentElement !== actions) actions.appendChild(slot);
    }
    if (actions.childElementCount && actions.parentElement !== info) info.appendChild(actions);
    observer.observe(info,{childList:true});
  }
  arrange();
  let mobile = $('app').classList.contains('is-mobile');
  new MutationObserver(() => {
    const next = $('app').classList.contains('is-mobile');
    if (next !== mobile) { mobile = next; arrange(); }
  }).observe($('app'), {attributes:true, attributeFilter:['class']});
})();
