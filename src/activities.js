import * as THREE from 'three'
import { C, store, mesh, clamp } from './shared.js'
import { H } from './terrain.js'
import { zoneOf } from './world.js'

/** Small things to do. Each is ticked off once and stays ticked. */
export const TODO = [
  ['pop', 'Buy a frozen gazoz from the cart', 'Bialik Street'], ['stones', 'Ring the five stones of Old Jaffa', 'Old Jaffa'], ['goal', 'Score a goal for the courtyard team', 'Dizengoff Square'],
  ['fish', 'Catch three fish and sell them', 'Jaffa port'], ['fire', 'Light the scouts’ campfire', 'Scout wood'], ['lanterns', 'Light seven lanterns for seven neighbours', 'Spring garden'], ['snow', 'Bowl over the three snowmen', 'Winter peak'],
  ['sheep', 'Pen in five sheep before word gets round', 'The rumour mill'], ['volcano', 'Turn up the heat', 'Mount Heat'], ['jars', 'Smash eight of Ronen’s clay jars', 'Sharav desert'], ['caps', 'Bounce through three birthdays in a row', 'Growing-up island'],
  ['chest', 'Dig up the key money', 'Key money island'], ['whirl', 'Ride out the whirlpool', 'Open sea'], ['lap', 'Finish a round on the No. 5', 'Dizengoff Square'],
]

export function createActivities({ w, craft, sound, ui, fx, calm }) {
  const { isles } = w, done = new Set(store.get('todo', []).filter(k => TODO.some(t => t[0] === k))), gate = {}
  const tick = (k, msg) => { const first = !done.has(k); done.add(k); store.set('todo', [...done]); sound.chime(); ui.toast(msg, 5500); if (first && done.size === TODO.length) setTimeout(() => ui.toast('That was the last thing on the list. Now imagine twenty years of it.', 7000), 6000) }
  const at = (x, z) => Math.hypot(x - craft.cur.x, z - craft.cur.z)
  let fish = 0, digs = 0, smashed = 0, capRun = [], time = 0, whirling = 0, boiling = 0, eruptAt = -99, bombN = 0, penned = 0

  // popsicle on the stern, for as long as it lasts
  const pops = [C.magenta, C.yellow, C.coral].map(isles.popGeo), treat = mesh(pops[0]); treat.scale.setScalar(.5); treat.position.set(-.82, .62, 1.95); treat.visible = false; craft.lean.add(treat)
  zoneOf('sell').when = () => fish > 0; zoneOf('dig').when = () => digs < 3; zoneOf('fire').when = () => !isles.fire.g.visible; zoneOf('volcano').when = () => time - eruptAt > 9
  const casting = { i: -1, t: 0 }

  const acts = {
    pop() { const i = Math.floor(Math.random() * 3); treat.geometry = pops[i]; treat.visible = true; craft.rush = 40; fx.burst(craft.cur.x, craft.cur.y + 1.5, craft.cur.z, [C.magenta, C.yellow, C.white], 14); tick('pop', `${['Raspberry', 'Lemon', 'Peach'][i]} syrup, frozen solid. Your boost is stronger until it melts.`) },
    fire() { isles.fire.g.visible = true; fx.burst(isles.fire.x, H(isles.fire.x, isles.fire.z) + .8, isles.fire.z, ['#ffb02e', '#ff7a2f'], 18, { up: 7 }); sound.puff(.7, 500, .14); tick('fire', 'The scouts’ fire is lit. It looks best after dark.') },
    volcano() { eruptAt = time; bombN = 0; sound.rumble(); tick('volcano', 'Everyone knows your name now. Mind your head.') },
    dig() { digs++; const c = isles.chest; fx.burst(c.x, c.y + .4, c.z, ['#e9c987', '#cfa862'], 22, { up: 7, size: .22 }); sound.puff(.25, 380, .2); if (digs < 3) { ui.toast(digs === 1 ? 'Something is down there. Keep digging.' : 'One more.'); return } c.X.visible = false; c.g.visible = true; c.open = 0; tick('chest', 'Key money. Enough for a flat of your own.') },
    fish(i) { if (casting.i >= 0) return; casting.i = i; casting.t = 1.4 + Math.random() * 1.6; ui.toast('Line out. Hold still.') },
    sell() { const n = fish; fish = 0; if (n >= 3) tick('fish', 'Three fish, sold on the quay at Jaffa port.'); else { sound.chime(); ui.toast(`Sold ${n === 1 ? 'one fish' : 'two fish'}. The stall wants three at a time.`) } },
  }

  function step(dt) {
    time += dt; const p = craft.cur
    if (craft.rush > 0 && (craft.rush -= dt) <= 0) { treat.visible = false; ui.toast('The frozen gazoz has melted.') }
    if (casting.i >= 0) {
      const s = isles.spots[casting.i]; casting.t -= dt
      if (at(...s) > 6.5) { casting.i = -1; ui.toast('You drifted off and the line came loose.') }
      else if (casting.t < 0) { casting.i = -1; fish = Math.min(3, fish + 1); fx.burst(p.x, 1, p.z, ['#9fd3e6', C.white], 16, { up: 8 }); sound.splash(.12); sound.tone(392, .4, { gain: .06 }); ui.toast(`Caught one. ${fish} of 3 aboard${fish === 3 ? '. The stall is at Jaffa port.' : '.'}`) }
    }
    // singing stones
    for (const [i, s] of isles.stones.entries()) if (!s.on && at(s.x, s.z) < 3.4) { s.on = true; s.mark.material.color.set(C.yellow); sound.gate(i); fx.burst(s.x, s.y + 2, s.z, [C.yellow, C.white], 10); if (isles.stones.every(o => o.on)) { tick('stones', 'All five stones are ringing over Old Jaffa.'); [0, 2, 4, 5, 7].forEach((n, k) => sound.tone(196 * 2 ** (n / 12 * 1.5), 1.6, { at: .5 + k * .16, gain: .05 })) } }
    // lanterns
    for (const l of isles.lanterns) if (!l.on && at(l.x, l.z) < 3.2) { l.on = true; l.m.material.color.set('#ffd08a'); l.g.visible = true; sound.tone(523, .5, { gain: .05 }); const n = isles.lanterns.filter(o => o.on).length; if (n === 7) { isles.skyAt = time; tick('lanterns', 'Seven lanterns, seven neighbours. Look up.') } else ui.toast(`${n} of 7 lanterns lit.`, 2200) }
    // mushroom caps
    for (const [i, c] of isles.caps.entries()) if (at(c.x, c.z) < 2.3 && p.y < c.y + 3.2 && craft.vel.y < 3) { const l = craft.body.linvel(); craft.body.setLinvel({ x: l.x, y: 13.5, z: l.z }, true); c.vk = -7; sound.tone(180, .4, { to: 420, gain: .09 }); capRun = capRun.filter(o => time - o.t < 9 && o.i !== i); capRun.push({ i, t: time }); if (capRun.length === 3) { capRun = []; tick('caps', 'Three birthdays in a row. You are growing up fast.') } }
    // whirlpool: pulls you round and in, then spits you out
    { const o = isles.whirl, dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 1
      if (d < o.r && p.y < 3) { // steer the boat towards a tightening circle; a boost can still break out
        const l = craft.body.linvel(), k = craft.mass * dt * 2.6 * (1.25 - d / o.r), tan = 3 + d * .75, vin = d > 2.6 ? 2.6 : 0, tx = dz / d * tan - dx / d * vin, tz = -dx / d * tan - dz / d * vin; craft.body.applyImpulse({ x: (tx - l.x) * k, y: 0, z: (tz - l.z) * k }, true); whirling += dt; if (d < 4.4 && whirling > 3.4) { const a = craft.yaw; craft.body.setLinvel({ x: -Math.sin(a) * 15, y: 15, z: -Math.cos(a) * 15 }, true); whirling = -2; sound.splash(.2); tick('whirl', 'Round, round and out. Some years feel like that.') } } else if (d > o.r) whirling = 0 }
    for (const o of w.dyn) {
      if (o.gone || o.rest) continue
      const t = o.body.translation()
      if (o.ball && isles.goal && t.x > isles.goal.x + .4 && t.x < isles.goal.x + 2.6 && Math.abs(t.z - isles.goal.z) < 3.3 && t.y < 4.5 && time - (gate.goal || -9) > 3) { gate.goal = time; fx.burst(t.x, 3, t.z, [C.magenta, C.yellow, C.mint, C.white], 46, { up: 10, speed: 7 }); tick('goal', 'Goal! Oren blows the whistle.'); setTimeout(() => w.reset(o), 1500) }
      if (o.jar) { const l = o.body.linvel(); if (Math.hypot(l.x, l.y, l.z) > 3.6) { o.gone = true; o.m.visible = false; o.body.setEnabled(false); fx.burst(t.x, t.y, t.z, ['#c4683f', '#d98a4e', C.white], 14, { size: .2 }); sound.hit(.35); if (++smashed === 8) tick('jars', 'Eight jars. Ronen will be at his clay all week.') } }
      if (o.snowman && !o.down && at(o.home[0], o.home[2]) < 30 && Math.hypot(t.x - o.home[0], t.y - o.home[1], t.z - o.home[2]) > 1.4) { o.down = true; fx.burst(t.x, t.y, t.z, ['#ffffff', '#dcebf5'], 20); const n = w.dyn.filter(q => q.snowman && q.down).length; if (n === 3) tick('snow', 'All three are down. The map can stand them up again.') }
      if (o.snowman && o.down && Math.hypot(t.x - o.home[0], t.y - o.home[1], t.z - o.home[2]) < .3) o.down = false
    }
    // the crater is too steep to climb out of, so after a moment it throws you clear
    { const c = isles.crater; if (at(c.x, c.z) < 5.4 && p.y < c.y + 1.6) { if ((boiling += dt) > 2.2) { boiling = 0; const a = Math.atan2(p.x - c.x, p.z - c.z || .01); craft.body.setLinvel({ x: Math.sin(a) * 13, y: 19, z: Math.cos(a) * 13 }, true); fx.burst(p.x, p.y, p.z, ['#ff7a2f', '#ffb02e', C.white], 26, { up: 11 }); sound.puff(.5, 260, .2); ui.toast('Too hot to stay. Mount Heat sent you back out.') } } else boiling = 0 }
    const n = isles.sheep.filter(s => s.penned).length
    if (n !== penned) { if (n > penned) { sound.tone(330 + n * 40, .3, { gain: .06 }); if (n === 5) tick('sheep', 'All five are in. Nobody will hear a word of it.'); else ui.toast(`${n} of 5 sheep in the pen.`, 2400) } penned = n }
    // eruption
    const since = time - eruptAt
    if (since < 5) { if (bombN < isles.bombs.length && since > .5 + bombN * .22) { const o = isles.bombs[bombN++], a = Math.random() * 6.28, c = isles.crater, sp = 5 + Math.random() * 7; o.m.visible = true; o.body.setEnabled(true); o.body.setTranslation({ x: c.x, y: c.y + 2.5, z: c.z }, true); o.p0.set(c.x, c.y + 2.5, c.z); o.p1.copy(o.p0); o.body.setLinvel({ x: Math.cos(a) * sp, y: 16 + Math.random() * 6, z: Math.sin(a) * sp }, true); fx.burst(c.x, c.y + 2, c.z, ['#ff7a2f', '#ffb02e', '#5b4148'], 9, { up: 13, size: .3 }) } }
    else if (since > 9 && since < 9.1) for (const o of isles.bombs) { o.m.visible = false; o.body.setEnabled(false) }
  }
  function update(dt, t) {
    const c = isles.chest; if (c.open != null && c.open < 1) { c.open = Math.min(1, c.open + dt * (calm ? 4 : .8)); const k = 1 - (1 - c.open) ** 3; c.g.position.y = c.y - 2 * (1 - k); c.lid.rotation.x = -1.9 * clamp(c.open * 2 - 1, 0, 1) }
    if (isles.skyAt != null) isles.sky.forEach((s, i) => { const k = ((time - isles.skyAt) * .035 + i * .045) % 1.6; s.m.visible = k < 1; s.m.position.set(3 + Math.cos(s.a) * s.r + k * 9, 3 + k * 26, -115 + Math.sin(s.a) * s.r + Math.sin(t * .5 + i)); s.m.scale.setScalar(Math.sin(Math.min(k, .999) * Math.PI) ** .4) })
  }
  return { done, tick, step, update, act(kind, i) { if (!acts[kind]) return false; acts[kind](i); return true }, get rushing() { return craft.rush > 0 }, state: () => ({ fish, digs, smashed, penned }) }
}
