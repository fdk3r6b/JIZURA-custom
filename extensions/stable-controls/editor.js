(() => {
  const info = $('cutInfo'), rate = $('motionBar');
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
    const actions = document.createElement('div');
    actions.className = 'cut-actions';
    for (const item of [...info.children]) {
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
    if (actions.childElementCount) info.appendChild(actions);
    observer.observe(info,{childList:true});
  }
  arrange();
})();
