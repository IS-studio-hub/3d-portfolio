// Run in the dev page: drives into a finished landmark from the south with the real keys, then stops inside.
window.enter = async id => {
  const L = __lw, S = L.marks, wait = ms => new Promise(r => setTimeout(r, ms)), key = (code, up) => dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, bubbles: true, cancelable: true }))
  const { SITES } = await import('/src/rewards.js'), { CHALLENGES } = await import('/src/rewards.js'), { x, z, r } = CHALLENGES.find(c => c.id === id).site
  if (L.mode === 'intro') document.querySelector('#go').click(); L.travel(x, z + r + 5, 0); await wait(700)
  key('KeyW'); let min = 99, t = performance.now(), inside = false; while (performance.now() - t < 4500) { await wait(30); const d = L.craft.pos.z - z; min = Math.min(min, d); if (L.marks.inside) inside = true; if (d < 1) break } key('KeyW', true); key('KeyB'); await wait(500); key('KeyB', true); await wait(900)
  return { id, inside, now: String(L.marks.inside?.id ?? L.marks.inside), reached: +min.toFixed(1), y: +(L.craft.pos.y - L.H(L.craft.pos.x, L.craft.pos.z)).toFixed(2), off: [+(L.craft.pos.x - x).toFixed(1), +(L.craft.pos.z - z).toFixed(1)] }
}
