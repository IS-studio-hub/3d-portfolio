import '@fontsource-variable/familjen-grotesk/wght.css'
import '@fontsource-variable/newsreader/wght.css'
import '@fontsource-variable/newsreader/wght-italic.css'
import './style.css'
import * as THREE from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import { U, WORLD, C, clamp, lerp, smooth, store, glows } from './shared.js'
import { createTerrain, createWater, Wake, H } from './terrain.js'
import { createWorld, places, zones, gates, boats } from './world.js'
import { Craft } from './craft.js'
import { Input, moveFocus, pressFocused } from './input.js'
import { Sound } from './audio.js'
import { UI, $, el } from './ui.js'
import { Progress, CHALLENGES, TOTAL } from './rewards.js'
import { settings, keyFor, padName } from './settings.js'
import { createFx } from './fx.js'
import { createCollectibles } from './collectibles.js'
import { createLandmarks } from './landmarks.js'
import { createActivities } from './activities.js'
import { Previews } from './previews.js'
import { Menu } from './menu.js'

const ui = new UI(), canvas = $('#view'), sound = new Sound()
$('#readText').onclick = () => ui.showText()

let renderer
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }) } catch (err) {
  console.error(err); ui.showText(); ui.text.firstChild.remove()
}
if (renderer) boot().catch(err => { console.error(err); $('#go').textContent = 'Could not load the 3D view'; ui.toast('The 3D view did not load. Reload the page, or read the text version.', 9000) })

async function boot() {
  await Promise.all([RAPIER.init(), document.fonts.load('700 40px "Familjen Grotesk Variable"'), document.fonts.load('italic 500 40px "Newsreader Variable"')])
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  let ratio = Math.min(devicePixelRatio, 2)
  renderer.setPixelRatio(ratio); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene(); scene.background = new THREE.Color(); scene.fog = new THREE.Fog('#fff', 80, 200)
  const camera = new THREE.PerspectiveCamera(32, 1, 5, 2600)
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); scene.add(hemi, sun, sun.target)
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06
  Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 10, far: 190 })

  const world = new RAPIER.World({ x: 0, y: -22, z: 0 }); world.timestep = 1 / 60
  const events = new RAPIER.EventQueue(true), ctx = { scene, world, RAPIER }
  const wake = new Wake(renderer)
  createTerrain(ctx); createWater(ctx)
  const w = createWorld(ctx); await w.ready
  const craft = new Craft(ctx), input = new Input(canvas)
  const progress = new Progress(), fx = createFx(scene), finds = createCollectibles({ scene, progress, fx }), marks = createLandmarks({ w, progress, fx, craft, sound, zones })
  const todo = createActivities({ w, craft, sound, ui, fx, calm }), previews = new Previews(renderer), menu = new Menu({ progress, previews, input, sound, todo, onText: () => ui.showText() })

  // ── State ────────────────────────────────────────────────
  let mode = 'intro' // intro | drive | map
  let reach = 1, chart = 1, chartTo = 1, shift = 0, time = 0, zone = null, last = performance.now(), acc = 0
  const focus = new THREE.Vector3(0, 0, 10), look = new THREE.Vector3(), tmp = new THREE.Vector3()
  let cine = null, near = 58; const awards = [] // the short scene that shows a new building and boat upgrade
  const setMode = m => {
    mode = m; chartTo = m === 'drive' ? 0 : 1
    document.body.classList.toggle('driving', m !== 'intro'); document.body.classList.toggle('chart', m !== 'drive')
    $('#mapbar').hidden = m !== 'map'; $('#tools').hidden = m === 'intro'; $('#found').hidden = m !== 'drive'; $('#touch').hidden = m !== 'drive' || input.device !== 'touch'
    ready(); if (m !== 'drive') input.down = {}
  }
  const ready = () => { input.enabled = mode === 'drive' && !ui.busy; if (!input.enabled) input.down = {} }
  ui.blocked = () => menu.open || !!cine
  const start = () => { sound.start(); sound.ctx?.resume(); if (mode === 'intro') { setMode('drive'); if (!ui.touch) setTimeout(() => { if (!input.used && !zone && !ui.busy) ui.toast(input.device === 'pad' ? 'Push the left stick to move off.' : `Press ${keyFor('up')} to move off.`) }, 5000) } }
  const travel = (x, z, deg) => { endRace(); craft.place(x, Math.max(H(x, z), 0) + 1.6, z, -deg * Math.PI / 180); input.orbit = 0 }
  $('#go').disabled = false; $('#go').textContent = 'Start driving'; $('#go').onclick = start
  ui.labels.forEach(({ p, b }) => { b.onclick = () => { travel(...p.dock); focus.set(p.dock[0], 0, p.dock[1]); mode === 'intro' ? start() : setMode('drive'); b.blur() } })
  $('#bMap').onclick = () => { setMode(mode === 'map' ? 'drive' : 'map'); $('#bMap').blur() }
  $('#mapClose').onclick = () => { setMode('drive'); document.activeElement.blur() }
  $('#tidy').onclick = () => { w.resetAll(); ui.toast('Everything is back where it started.') }
  const soundLabel = () => { $('#bSound').textContent = sound.on ? 'Sound on' : 'Sound off' }; soundLabel()
  $('#bSound').onclick = () => { sound.toggle(); soundLabel(); $('#bSound').blur() }
  ui.onOpen = () => { input.enabled = false; input.down = {}; ui.prompt(null) }
  ui.onClose = ready
  ui.onEscape = () => { if (menu.open) menu.back(); else if (cine) skipCine(); else if (mode === 'map') setMode('drive'); else if (race.on) { endRace(); ui.toast('Round cancelled.') } else if (mode === 'drive') menu.show() }
  menu.onOpen = () => { ready(); ui.prompt(null) }; menu.onClose = ready; menu.onSound = () => $('#bSound').click()
  $('#bMenu').onclick = () => { if (!cine) menu.show() }; $('#found').onclick = () => { if (!cine) menu.show('progress') }

  // Prompts follow whichever device was used last
  const devices = () => { ui.hints(input.device, keyFor, n => padName(input.kind, n)); $('#touch').hidden = mode !== 'drive' || input.device !== 'touch'; document.body.classList.toggle('hasTouch', input.device === 'touch'); if (menu.open && menu.tab === 'controls' && !input.capture) { menu.view = null; menu.refresh() } }
  input.onDevice = devices; settings.on(k => { if (k === 'keys') ui.hints(input.device, keyFor, n => padName(input.kind, n)) })
  input.onNav = (d, n) => {
    if (cine) { if (d === 'ok' || d === 'back') skipCine(); return }
    if (menu.open) return d === 'back' ? menu.back() : d === 'ok' ? pressFocused(menu.root) : menu.nav(d, n)
    const root = !ui.text.hidden ? ui.text : ui.open ? ui.panel : document.body
    if (d === 'scroll') root.scrollTop += n; else if (d === 'ok') mode === 'intro' && document.activeElement === document.body ? start() : pressFocused(root); else if (d === 'back') ui.back()
    else if (d !== 'prev' && d !== 'next') { if ((ui.open || !ui.text.hidden) && (d === 'up' || d === 'down')) root.scrollTop += d === 'down' ? 60 : -60; moveFocus(root, d) }
  }
  ui.onVisit = i => { travel(boats[i].x, boats[i].z + 8, 0); ui.show('project', i) }

  const act = () => {
    if (cine) return skipCine()
    if (!zone || mode !== 'drive' || ui.busy) return
    if (zone.collect) return collect(zone)
    const [k, i, id] = zone.open
    if (k === 'race') startRace(); else if (k === 'menu') menu.show(i, id); else if (k === 'tune') ui.toast(`Now playing: ${sound.nextTune()}.`); else if (!todo.act(k, i)) ui.show(k, i)
  }
  $('#prompt').onclick = act
  input.on.act = act
  input.on.menu = () => { if (menu.open) menu.close(); else if (mode === 'drive' && !ui.busy) menu.show() }
  input.on.horn = () => { if (mode === 'drive' && !ui.busy) sound.horn() }
  input.on.map = () => { if (mode !== 'intro' && !ui.busy) setMode(mode === 'map' ? 'drive' : 'map') }
  input.on.reset = () => { if (mode === 'drive' && !ui.busy) rescue() }
  const rescue = () => { const { x, z } = craft.cur; craft.place(clamp(x, -130, 130), Math.max(H(x, z), 0) + 2.4, clamp(z, -130, 130), craft.yaw) }

  // ── Timed lap ────────────────────────────────────────────
  const race = { on: false, i: 0, t: 0 }
  const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`
  function aim() { const g = gates[race.i]; w.beacon.position.set(g.x, 13, g.z); w.beacon.visible = true }
  function startRace() { race.on = true; race.i = 0; race.t = 0; aim(); sound.gate(0); ui.toast('This is the No. 5 round. Pass between the flags. The clock starts at the first stop.') }
  function endRace() { race.on = false; w.beacon.visible = false; ui.race(null) }
  function tickRace(dt) {
    if (!race.on) return
    if (race.i > 0) race.t += dt
    const g = gates[race.i], dx = craft.cur.x - g.x, dz = craft.cur.z - g.z
    const along = dx * Math.cos(g.a) + dz * Math.sin(g.a), thru = -dx * Math.sin(g.a) + dz * Math.cos(g.a)
    if (Math.abs(along) < 5.4 && Math.abs(thru) < 1.6) {
      sound.gate(race.i); race.i++
      if (race.i === gates.length) {
        const best = store.get('best', null), t = race.t; endRace(); sound.chime(); todo.tick('lap', '')
        if (!best || t < best) store.set('best', t)
        return ui.toast(best && t >= best ? `${fmt(t)}. Your best is still ${fmt(best)}.` : best ? `${fmt(t)}. A new best, ${(best - t).toFixed(1)} seconds quicker.` : `${fmt(t)}. That is the time to beat.`, 7000)
      }
      aim()
    }
    const nx = gates[race.i], ang = Math.atan2(nx.x - craft.cur.x, -(nx.z - craft.cur.z)), dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
    ui.race([`Gate ${race.i + 1} of ${gates.length}, ${dirs[(Math.round(ang / (Math.PI / 4)) + 8) % 8]}`, fmt(race.t)])
  }

  // ── Collecting ───────────────────────────────────────────
  const count = c => { $('#found').textContent = c ? `${c.title}: ${progress.count(c)} of ${c.items.length}` : `${progress.total} of ${TOTAL} found`; clearTimeout(count.t); if (c) count.t = setTimeout(count, 6000) }
  function collect(e) {
    const { item } = e, c = item.c, got = progress.collect(item); if (!got) return
    finds.take(e, craft); zone = null; ui.prompt(null); sound.collect(c.id); input.rumble(.45, 130); count(c)
    ui.toast(item.note ? `${item.name}: ${item.note}` : item.name, 5200, `${c.one} collected — ${got.count}/${got.need}`)
    if (got.complete) awards.push({ c, wait: 1.5 })
  }
  const earnedZones = () => { if (progress.has('records') && !zones.some(z => z.open[0] === 'tune')) { const { x, z } = CHALLENGES[2].site; zones.push({ x, z: z + .8, r: 3.4, label: 'Change the record', open: ['tune'] }) } }
  // A challenge is finished: watch the building go up, then the boat change
  function award({ c }) {
    if (race.on) endRace()
    if (menu.open) menu.close(); if (mode === 'map') setMode('drive')
    marks.raise(c.id, true); cine = { c, t: 0, at: new THREE.Vector3(c.site.x, c.site.h + marks.up[c.id].h * .4, c.site.z), near: 52 + marks.up[c.id].h * 1.5 }; earnedZones(); ready(); ui.prompt(null); $('#toast').classList.remove('on')
    document.body.classList.add('cine'); sound.reward(); input.rumble(.8, 500)
    plate(`All ${c.items.length} ${c.title.toLowerCase()} found`, c.building.name, `Now standing ${c.building.at}. ${c.building.text}`)
  }
  const plate = (lead, title, text) => { const a = $('#award'); a.hidden = false; a.replaceChildren(el('p', { class: 'lead' }, lead), el('h2', {}, title), el('p', {}, text), el('button', { class: 'line', onclick: skipCine }, 'Continue')); a.style.animation = 'none'; a.offsetWidth; a.style.animation = '' }
  function fitBoat(fresh) { craft.fit(progress.earned, fresh); fx.burst(craft.pos.x, craft.pos.y + 1.4, craft.pos.z, [C.yellow, C.white, C.magenta, C.mint], 50, { up: 8, speed: 7 }); sound.chime(); input.rumble(.6, 260) }
  function skipCine() { if (!cine) return; marks.finish(); if (!cine.fitted) fitBoat(); endCine() }
  function endCine() { cine = null; $('#award').hidden = true; document.body.classList.remove('cine'); ready(); count(); document.activeElement?.blur() }
  function tickCine(dt) {
    if (!cine) { if (awards.length && mode !== 'intro' && !ui.open && (awards[0].wait -= dt) < 0) award(awards.shift()); return }
    cine.t += dt; const { c, t } = cine
    if (t > 5.4 && !cine.boat) { cine.boat = true; plate('Boat upgrade', c.boat.name, c.boat.text) }
    if (t > 6.6 && !cine.fitted) { cine.fitted = true; fitBoat(c.id) }
    if (t > 11.5) endCine()
  }
  for (const id of progress.earned) marks.raise(id); craft.fit(progress.earned); earnedZones(); count(); devices()

  // ── Time of day ──────────────────────────────────────────
  const K = [
    { n: 'Day', fog: '#a9dcda', sky: '#f1f8ff', gnd: '#cdbb9e', hi: 1.55, sun: '#fff0d4', si: 2.5, d: [-.55, 1, .5], night: 0 },
    { n: 'Dusk', fog: '#eda68f', sky: '#f5cbd2', gnd: '#a57c8c', hi: 1.45, sun: '#ffa766', si: 2.5, d: [-.95, .55, .3], night: .3 },
    { n: 'Night', fog: '#1d2f5e', sky: '#6f8fe0', gnd: '#343f78', hi: 1.25, sun: '#a9c1ff', si: 1, d: [.45, 1, .4], night: 1 },
    { n: 'Dawn', fog: '#cdbfe4', sky: '#ddd6fa', gnd: '#9a92b4', hi: 1.45, sun: '#ffcdb0', si: 2, d: [.85, .65, .4], night: .12 },
  ].map(k => ({ ...k, fog: new THREE.Color(k.fog), sky: new THREE.Color(k.sky), gnd: new THREE.Color(k.gnd), sun: new THREE.Color(k.sun), d: new THREE.Vector3(...k.d).normalize() }))
  let tod = .2, todTo = null; const sunDir = new THREE.Vector3(), white = new THREE.Color(C.white)
  const LENGTH = 420 // seconds for a full day
  function daylight(dt) {
    if (todTo !== null) { tod += Math.min(dt * .7, todTo - tod); if (tod >= todTo - 1e-4) { tod = todTo; todTo = null } } else if (mode === 'drive') tod += dt * 4 / LENGTH
    const i = Math.floor(tod) % 4, a = K[i], b = K[(i + 1) % 4], f = smooth(.45, 1, tod % 1), ch = U.uChart.value
    scene.fog.color.lerpColors(a.fog, b.fog, f).lerp(white, ch); scene.background.copy(scene.fog.color)
    hemi.color.lerpColors(a.sky, b.sky, f); hemi.groundColor.lerpColors(a.gnd, b.gnd, f); hemi.intensity = lerp(lerp(a.hi, b.hi, f), 1.7, ch)
    sun.color.lerpColors(a.sun, b.sun, f); sun.intensity = lerp(a.si, b.si, f); sunDir.lerpVectors(a.d, b.d, f).normalize()
    U.uNight.value = lerp(a.night, b.night, f); sun.shadow.intensity = .82 * (1 - ch)
    const n = U.uNight.value * (1 - ch); for (const g of glows) g.material.opacity = n * .85
    const next = K[(Math.round(tod) + 1) % 4].n; if ($('#bTime').textContent !== next) { $('#bTime').textContent = next; $('#bTime').setAttribute('aria-label', `Skip to ${next.toLowerCase()}`) }
  }
  $('#bTime').onclick = () => { todTo = Math.round(tod) + 1; $('#bTime').blur() }

  // ── Camera: straight down it is a chart, tilted it is a world ──
  function moveCamera(dt) {
    const W = innerWidth, HH = innerHeight, portrait = W / HH < 1 || W < 760
    const rate = calm ? 9 : 1.15
    chart += (chartTo - chart) * (1 - Math.exp(-dt * rate * 1.6)); if (Math.abs(chart - chartTo) < .001) chart = chartTo
    const c = smooth(0, 1, chart); U.uChart.value = smooth(.35, .92, chart)
    const k = 1 - Math.exp(-dt * 4.2)
    tmp.copy(craft.pos).addScaledVector(craft.vel, .38); tmp.y = Math.max(craft.pos.y - 1, 0) * .7; if (cine && !cine.boat) tmp.copy(cine.at); else if (cine) tmp.copy(craft.pos).y += .5; if (calm && cine) focus.copy(tmp); focus.lerp(tmp, cine && !cine.boat ? k * .55 : k)
    if (!input.dragging && craft.speed > 5) input.orbit *= Math.exp(-dt * 1.2)
    const fit = portrait ? Math.max(292 / Math.tan(camera.fov * Math.PI / 360) / 2 / (W / HH), 0) : 268 / Math.tan(camera.fov * Math.PI / 360) / 2
    reach += ((zone?.zoom || (marks.inside && .66) || (ui.open && reach > 1.05 ? reach : 1)) - reach) * (1 - Math.exp(-dt * 1.8))
    const usual = (portrait ? 66 : 58) * reach * input.zoom * (1 + craft.speed * .0035); near += ((cine ? (cine.boat ? 21 : cine.near) * (portrait ? 1.35 : 1) : usual) - near) * (cine || Math.abs(near - usual) > usual * .25 ? 1 - Math.exp(-dt * 2.6) : 1)
    const dist = Math.exp(lerp(Math.log(near), Math.log(fit), c))
    const pitch = lerp(.71, Math.PI / 2 - .002, c), yaw = (input.orbit + (cine?.boat ? .5 : 0)) * (1 - c)
    look.copy(focus).lerp(tmp.set(0, 0, 0), smooth(.2, 1, c))
    camera.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist, look.z + Math.cos(yaw) * Math.cos(pitch) * dist)
    camera.lookAt(look)
    const want = mode === 'intro' ? 1 : cine ? 3 : ui.open ? 2 : 0, sx = portrait ? 0 : want === 1 ? -.17 : want === 3 ? -.14 : want === 2 ? Math.min(230 / W, .2) : 0, sy = portrait ? (want ? .26 : 0) : 0
    shift += (sx - shift) * k; moveCamera.y = (moveCamera.y || 0) + (sy - (moveCamera.y || 0)) * k
    camera.setViewOffset(W, HH, shift * W, moveCamera.y * HH, W, HH)
    scene.fog.near = lerp(92, 3000, U.uChart.value); scene.fog.far = lerp(240, 6000, U.uChart.value)
    sun.target.position.copy(look).setY(0); sun.position.copy(sun.target.position).addScaledVector(sunDir, 95)
    if (mode !== 'drive') {
      const at = (x, z, node, ax, ay, half = 0) => { tmp.set(x, 0, z).project(camera); let sx = (tmp.x + 1) / 2 * W; if (half && sx > -half && sx < W + half) sx = clamp(sx, half + 6, W - half - 6); node.style.transform = `translate(${sx.toFixed(1)}px,${((1 - tmp.y) / 2 * HH).toFixed(1)}px) translate(${ax},${ay})` }
      ui.labels.forEach(({ p, b }) => at(...p.at, b, '-50%', p.id === 'home' ? '65%' : '-50%', (b.half ||= b.offsetWidth / 2))); at(craft.pos.x, craft.pos.z, ui.dot, '-50%', '-50%')
    }
  }

  function resize() { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
  addEventListener('resize', () => { resize(); ui.labels.forEach(l => { l.b.half = 0 }) }); resize()

  // ── Physics step ─────────────────────────────────────────
  let wasAir = false, lastVy = 0
  function step(dt) {
    craft.step(dt, input.read()); w.stepProps(dt, wake, craft); todo.step(dt)
    world.step(events); craft.afterStep(); w.afterStep()
    events.drainContactForceEvents(e => { const f = e.totalForceMagnitude(); if (f > 90) { sound.hit(f / 1400); if (f > 420) input.rumble(Math.min(.7, f / 2200), 90) } })
    for (const o of w.dyn) if (o.splash) { if (o.m.position.distanceTo(craft.pos) < 45) sound.splash(o.splash * .02); o.splash = 0 }
    if (craft.hopped) { craft.hopped = false; sound.hop() }
    if (wasAir && craft.grounded) { const p = clamp(-lastVy / 16, 0, 1); if (p > .3) { craft.onLand ? sound.hit(p * .5) : sound.splash(p * .4); wake.stamp(craft.cur.x, craft.cur.z, 2.5 + p * 3, .7) } }
    wasAir = craft.airTime > .15; lastVy = craft.vel.y
    // foam and tracks from the skirt
    if (craft.grounded && craft.speed > 1.2) {
      const a = craft.yaw, c = Math.cos(a), s = Math.sin(a), p = Math.min(.22, craft.speed * .0108)
      for (const x of [-1.05, 1.05]) wake.stamp(craft.cur.x + x * c + 1.7 * s, craft.cur.z - x * s + 1.7 * c, .75 + craft.speed * .012, p)
      if (!craft.onLand) wake.stamp(craft.cur.x, craft.cur.z, 2.1, p * .22)
    }
    tickRace(dt)
    if (craft.flip > 1.6 && !cine || craft.cur.y < -6) rescue()
  }

  // ── Frame ────────────────────────────────────────────────
  let edgeSaid = 0, frames = 0, slow = 0
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(raw, .1); last = now; time += dt; U.uTime.value = time
    input.poll(dt); if (menu.open) { previews.tick(); return } // the game waits while the menu is open
    acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 6) { step(1 / 60); acc -= 1 / 60 } if (n >= 6) acc = 0
    const alpha = clamp(acc * 60, 0, 1)
    craft.render(alpha, dt, time, U.uNight.value); w.render(alpha); U.uCraft.value.copy(craft.pos)
    tickCine(dt); moveCamera(dt); daylight(dt); w.update(dt, time, craft); finds.update(dt, time); marks.update(dt, time); todo.update(dt, time); fx.update(dt); sound.play()
    let z = null; if (mode === 'drive' && !ui.busy) z = finds.near(craft.pos) || craft.speed < 15 && zones.find(o => (!o.when || o.when()) && Math.hypot(o.x - craft.pos.x, o.z - craft.pos.z) < o.r + .6 && !(race.on && o.open[0] === 'race'))
    if (z !== zone) { if (zone) zone.active = false; if (z) z.active = true; zone = z || null } ui.prompt(zone)
    if (craft.atEdge && now - edgeSaid > 9000) { edgeSaid = now; ui.toast('You have reached the edge of the map.') }
    sound.engine(craft.speed, craft.throttle, craft.boost, mode !== 'drive' || document.hidden)
    wake.update(dt); renderer.render(scene, camera)
    // drop resolution a notch if the machine is struggling
    if (mode === 'drive' && raw < .2 && !document.hidden) { frames++; if (raw > 1 / 42) slow++; if (frames > 150) { if (slow > 75 && ratio > 1) { ratio = Math.max(1, ratio - .35); resize() } frames = slow = 0 } }
  }
  setMode('intro'); renderer.setAnimationLoop(frame)
  if (import.meta.env.DEV) window.__lw = { craft, input, w, race, progress, finds, marks, todo, menu, settings, sound, previews, fx, skipCine, get cine() { return cine }, zones, gates, places, travel, setMode, ui, world, renderer, camera, step, H, get mode() { return mode }, set tod(v) { tod = v } }
}
