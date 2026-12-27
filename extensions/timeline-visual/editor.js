(() => {
  // Edges are hit-tested inside the visible blocks by timeline-connected.
  tlHandleAt = () => -1;
  tlEndAt = () => -1;
  const cutHandleAt = tlCutHandleAt;
  tlCutHandleAt = e => {
    const r=$('timeline').getBoundingClientRect(), y=e.clientY-r.top;
    return y < r.height*.3 || y > r.height-8 ? null : cutHandleAt(e);
  };
})();
