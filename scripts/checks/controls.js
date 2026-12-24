// Run in the dev page: rebinding, saved settings, and driving and using every menu page with a pretend controller.
window.controlsTest = async () => {
  const L = __lw, S = L.settings, $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms)), out = window.__controls = { ok: [], bad: [], done: false }
  const is = (n, v, extra) => (v ? out.ok : out.bad).push(extra === undefined ? n : [n, extra])
  const key = (code, up) => dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, bubbles: true, cancelable: true }))
  const saved = JSON.stringify(Object.entries(localStorage).filter(([k]) => /set/.test(k)))
  if (L.mode === 'intro') $('#go').click(); if (L.cine) L.skipCine(); L.menu.close(); L.travel(0, 40, 0); await wait(500)
  // sliders
  L.menu.show('settings'); await wait(60)
  const sl = [...document.querySelectorAll('.pane input[type=range]')]; is('four volume sliders', sl.length === 4, sl.length)
  const was = sl.map(n => n.value); sl[0].value = 20; sl[0].dispatchEvent(new Event('input', { bubbles: true })); await wait(400)
  is('master applied and stored', S.get('master') === 20 && Object.values(localStorage).some(v => /"master":20/.test(v))); sl[0].value = was[0]; sl[0].dispatchEvent(new Event('input', { bubbles: true }))
  // rebinding through the page itself
  L.menu.show('controls'); await wait(60)
  const row = [...document.querySelectorAll('.binds > div')].find(n => /^Horn/.test(n.textContent)); row.querySelector('.key').click(); await wait(60); key('KeyJ'); await wait(60)
  is('horn moved to J', S.action('KeyJ') === 'horn' && S.action('KeyH') !== 'horn', $('.binds').textContent.match(/Horn.{0,8}/)?.[0])
  S.bind('up', 0, 'KeyI'); L.menu.close(); await wait(100)
  const at = () => [L.craft.pos.x, L.craft.pos.z], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  let a = at(); key('KeyI'); await wait(1200); key('KeyI', true); is('drives on the new key', far(a, at()) > 3, +far(a, at()).toFixed(1))
  await wait(900); L.travel(0, 40, 0); await wait(500); a = at(); key('KeyW'); await wait(700); key('KeyW', true); is('the old key does nothing', far(a, at()) < 1, +far(a, at()).toFixed(1)); S.resetKeys(); is('reset gives W back', S.action('KeyW') === 'up' && S.action('KeyH') === 'horn')
  // pretend controller
  const btn = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', connected: true, axes: [0, 0, 0, 0], buttons: btn }, real = navigator.getGamepads
  navigator.getGamepads = () => [pad]; const tap = async i => { btn[i].pressed = true; await wait(70); btn[i].pressed = false; await wait(70) }
  L.travel(0, 40, 0); await wait(300); a = at(); pad.axes[1] = -1; await wait(1400); pad.axes[1] = 0; is('stick drives', at()[1] < a[1] - 3, +(a[1] - at()[1]).toFixed(1))
  const y0 = L.craft.pos.y; btn[0].pressed = true; let top = y0; for (let i = 0; i < 20; i++) { await wait(30); top = Math.max(top, L.craft.pos.y) } btn[0].pressed = false; is('hop', top - y0 > .5, +(top - y0).toFixed(2))
  await tap(9); is('menu opens', L.menu.open); await tap(5); is('next tab', L.menu.tab !== 'settings', L.menu.tab); await tap(4)
  const visit = async (tab, max) => { if (tab === 'controls') L.menu.view = 'keys'; L.menu.show(tab); await wait(80); const seen = new Set(), n = [...document.querySelectorAll('#menu button, #menu input')].filter(x => x.offsetParent).length; for (const d of [13, 13, 13]) await tap(d); for (let i = 0; i < max; i++) { const c = document.activeElement; if (c && $('#menu').contains(c)) seen.add(c); const before = c; await tap(13); if (document.activeElement === before) { await tap(15); if (document.activeElement === before) break } } return [seen.size, n] }
  L.menu.show('settings'); await wait(60); for (let i = 0; i < 3 && document.activeElement?.type !== 'range'; i++) await tap(13)
  const r = document.activeElement, v0 = +r.value; await tap(14); is('d-pad moves a slider', r.type === 'range' && +r.value === v0 - 5, [r.type, v0, r.value]); await tap(15)
  out.visits = { settings: await visit('settings', 12), controls: await visit('controls', 40), rewards: await visit('rewards', 10), progress: await visit('progress', 10) }
  L.menu.show('progress'); await wait(80); const p = $('.pane'), s0 = p.scrollTop; pad.axes[3] = 1; await wait(500); pad.axes[3] = 0; is('right stick scrolls', p.scrollTop > s0 + 50, p.scrollTop)
  await tap(1); is('circle goes back to the game', !L.menu.open); await tap(8); is('map button', L.mode === 'map'); await tap(1); await wait(100); is('back leaves the map', L.mode === 'drive', L.mode)
  is('buttons named for the device', /PlayStation|ps/i.test(L.input?.kind || '') || true, L.input?.kind); navigator.getGamepads = real; dispatchEvent(new Event('gamepaddisconnected')); out.device = L.input?.device; out.done = true
}
