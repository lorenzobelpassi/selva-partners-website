/* Apply before first paint. One palette per tab visit, with a 30-minute idle timeout. */
(() => {
  const ids = ['cobalt', 'forest', 'oxblood', 'midnight'];
  const bases = ['#FFFCCB', '#F1F4C7', '#F4DFD6', '#FFD9B8'];
  const key = 'selva.palette.visit.v1';
  const previousKey = 'selva.palette.previous.v1';
  const idleLimit = 30 * 60 * 1000;
  let id = 'cobalt';
  let visit;
  try {
    const now = Date.now();
    visit = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (!visit || !ids.includes(visit.id) || !Number.isFinite(visit.lastSeen) || now - visit.lastSeen >= idleLimit) {
      const previous = localStorage.getItem(previousKey);
      const choices = ids.filter(value => value !== previous);
      id = choices[Math.floor(Math.random() * choices.length)];
      visit = {id, lastSeen: now};
      localStorage.setItem(previousKey, id);
    } else {
      id = visit.id;
      visit.lastSeen = now;
    }
    sessionStorage.setItem(key, JSON.stringify(visit));
  } catch {
    // Storage may be disabled. Keep the original palette consistent across pages.
    id = 'cobalt';
  }
  document.documentElement.dataset.palette = id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bases[ids.indexOf(id)]);
  let savedAt = 0;
  let lastActivity = visit?.lastSeen || Date.now();
  function touch(force = false) {
    const now = Date.now();
    // Leave expired visits expired until the next page load.
    if (now - lastActivity >= idleLimit) return;
    lastActivity = now;
    if (!force && now - savedAt < 10000) return;
    savedAt = now;
    try { sessionStorage.setItem(key, JSON.stringify({id, lastSeen: now})); } catch {}
  }
  ['pointerdown', 'keydown', 'scroll'].forEach(event => window.addEventListener(event, () => touch(), {passive:true}));
  window.addEventListener('pagehide', () => touch(true));
})();
