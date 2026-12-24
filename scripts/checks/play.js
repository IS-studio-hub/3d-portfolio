// Run in the dev page's console after check.js: plays one challenge from start to finish the way a player would.
// play('bottles', 'keys' | 'pad' | 'mouse'). The result is left in window.__play.
window.play = async (id, how) => {
  const L = __lw, wait = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 4000) => { const t = performance.now(); while (!f()) { if (performance.now() - t > ms) return false; await wait(16) } return true }
  const $ = s => document.querySelector(s), log = window.__play = { id, how, toasts: [], fails: [], done: false }, items = [...L.finds.live.values()].map(e => e.item).filter(i => i.c.id === id), before = L.progress.total
  const btn = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), pad = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD)', connected: true, axes: [0, 0, 0, 0], buttons: btn, vibrationActuator: { playEffect: async () => { log.shakes = (log.shakes || 0) + 1 } } }
  if (how === 'pad') navigator.getGamepads = () => [pad]
  const press = async () => { if (how === 'keys') { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e', bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' })) } else if (how === 'mouse') $('#prompt').click(); else { btn[2].pressed = true; await wait(60); btn[2].pressed = false; await wait(30) } }
  if (L.mode === 'intro') $('#go').click(); await wait(300); if (how === 'pad') { btn[5].pressed = true; await wait(60); btn[5].pressed = false }
  for (const it of items) {
    L.travel(it.x, it.z + 2.2, 0); const e = L.finds.live.get(it.id)
    if (!await until(() => !$('#prompt').hidden && $('#prompt').textContent.startsWith('Pick up'))) { log.fails.push([it.id, 'no prompt']); continue }
    log.key = $('#prompt kbd')?.textContent; await press()
    if (!await until(() => L.progress.got.has(it.id), 800)) { log.fails.push([it.id, 'not collected']); continue }
    if (L.finds.live.has(it.id)) log.fails.push([it.id, 'still in the world']); log.toasts.push($('#toast strong').textContent)
    if (L.progress.collect(it) !== null) log.fails.push([it.id, 'collected twice'])
  }
  log.gained = L.progress.total - before; log.done = true
}
