// Run in the dev page: does each of the fourteen activities with the boat itself (sheep are walked by hand).
window.todoTest = async () => {
  const L = __lw, I = L.w.isles, wait = ms => new Promise(r => setTimeout(r, ms)), out = window.__todo = { ok: [], bad: [], done: false, note: {} }, p = L.craft.pos
  const key = (code, up) => dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, bubbles: true, cancelable: true })), use = async () => { key('KeyE'); await wait(80); key('KeyE', true) }
  const drive = async (x, z, dx, dz, ms = 1500) => { const n = Math.hypot(dx, dz); L.travel(x - dx / n * 5.5, z - dz / n * 5.5, Math.atan2(dx, -dz) * 180 / Math.PI); await wait(450); key('KeyW'); key('ShiftLeft'); await wait(ms); key('KeyW', true); key('ShiftLeft', true); await wait(100) }
  const zone = async (k, i) => { const z = L.zones.find(o => o.open[0] === k && (i === undefined || o.open[1] === i)); L.travel(z.x, z.z, 0); await wait(700); const t = document.querySelector('#prompt'); if (t.hidden || t.textContent.indexOf(z.label) !== 0) out.note[k + (i ?? '')] = 'prompt was: ' + (t.hidden ? 'none' : t.textContent); await use(); await wait(120) }
  const test = async (id, f) => { L.todo.done.delete(id); try { await f() } catch (e) { out.note[id] = String(e) } const t = performance.now(); while (!L.todo.done.has(id) && performance.now() - t < 1500) await wait(50); (L.todo.done.has(id) ? out.ok : out.bad).push(id) }
  if (L.mode === 'intro') document.querySelector('#go').click(); await wait(300)
  await test('pop', async () => zone('pop')); await test('fire', () => zone('fire'))
  await test('stones', async () => { for (const s of I.stones) { s.on = false; L.travel(s.x, s.z + 2.6, 0); await wait(250) } })
  await test('lanterns', async () => { for (const s of I.lanterns) { s.on = false; L.travel(s.x, s.z + 2, 0); await wait(200) } })
  await test('fish', async () => { L.travel(-62, 34, 0); await wait(300); for (const i of [0, 1, 2]) { await zone('fish', i); const n = L.todo.state().fish; for (let k = 0; k < 90 && L.todo.state().fish === n; k++) await wait(50) } out.note.fish = L.todo.state().fish; await wait(300); await zone('sell') })
  await test('chest', async () => { for (let i = 0; i < 3; i++) await zone('dig') })
  await test('snow', async () => { for (const o of L.w.dyn.filter(o => o.snowman)) { await drive(o.home[0], o.home[2], 0, -1, 1100); } })
  await test('jars', async () => { for (const [x, z, a, b] of [[120, -54, 0, -1], [122.5, -47.5, 0, -1], [125.6, -51, 0, -1], [116, -55, 0, -1], [106.5, -55, 0, -1], [120, -54, 1, 0], [122.5, -47.5, 1, 0]]) { if (L.todo.done.has('jars')) break; await drive(x, z, a, b, 1100) } out.note.jars = L.todo.state().smashed })
  await test('caps', async () => { for (const c of I.caps.slice(0, 3)) { L.travel(c.x, c.z, 0); await wait(900) } })
  await test('goal', async () => { const b = L.w.dyn.filter(o => o.ball).sort((a, b) => Math.abs(a.home[0] - 86) - Math.abs(b.home[0] - 86))[0], g = I.goal; b.body.setTranslation({ x: g.x - 4, y: L.H(g.x - 4, g.z) + 1, z: g.z }, true); b.body.setLinvel({ x: 0, y: 0, z: 0 }, true); await drive(g.x - 5, g.z, 1, 0, 1300) })
  await test('volcano', () => zone('volcano')); await test('whirl', async () => { L.travel(I.whirl.x, I.whirl.z + 4, 0); await wait(5200); out.note.whirl = [+(p.x - I.whirl.x).toFixed(1), +(p.z - I.whirl.z).toFixed(1)] })
  await test('lap', async () => { L.travel(60, 22, 0); await wait(500); await use(); await wait(4200); out.note.racing = L.race.on; for (const g of L.gates) { L.craft.body.setTranslation({ x: g.x, y: 1.4, z: g.z }, true); await wait(160) } })
  { L.travel(I.crater.x, I.crater.z, 0); let far = 0; for (let i = 0; i < 80; i++) { await wait(80); far = Math.max(far, Math.hypot(p.x - I.crater.x, p.z - I.crater.z)) } (far > 9 ? out.ok : out.bad).push(['crater lets go', +far.toFixed(1)]) }
  { // sheep: walked to the gate by hand, then driven in with the boat
    await test('sheep', async () => { L.travel(I.pen.x + 14, I.pen.z + 14, 0); await wait(900); for (const s of I.sheep) { s.x = I.pen.x + Math.cos(I.pen.gap) * 1.5; s.z = I.pen.z + Math.sin(I.pen.gap) * 1.5; s.wait = 3 } await wait(500) }) }
  out.done = true
}
