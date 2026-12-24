import * as THREE from 'three'
import { C, part, merge, mesh, box, cyl, ico, roundedSlab, glow, clamp } from './shared.js'
import { H } from './terrain.js'
import { CHALLENGES } from './rewards.js'
import { starGeo } from './boat.js'

const PI = Math.PI, BRASS = '#dba63c', shiny = new THREE.MeshPhongMaterial({ vertexColors: true, specular: '#ffffff', shininess: 60, flatShading: true })
const face = (g, c, x, y, z = 0, r = 0) => part(g, c, [x, y, z], [PI / 2, r, 0])

// One maker per category. i picks the variation, so no two cameras, records or keys look alike.
export const MODELS = {
  bottles(i) {
    const g = ['#5fcf9b', '#6fb7d9', '#c9a24c', '#5fcf9b', '#d98a9f', '#6fb7d9', '#8fd05f', '#5fcf9b'][i], p = [part(cyl(.36, .36, .95, 14), g, [0, -.15, 0]), part(cyl(.13, .36, .3, 14), g, [0, .47, 0]), part(cyl(.13, .13, .36, 10), g, [0, .78, 0]), part(cyl(.17, .17, .07, 10), g, [0, .94, 0]), part(cyl(.11, .13, .2, 8), C.wood, [0, 1.05, 0]), part(cyl(.375, .375, .5, 14), '#fbf1d8', [0, -.15, 0]), part(cyl(.385, .385, .07, 14), C.magenta, [0, .06, 0]), part(cyl(.385, .385, .07, 14), C.magenta, [0, -.36, 0])]
    return merge(p.map(q => q.rotateZ(-.3)))
  },
  cameras(i) {
    const skin = ['#3a3440', '#7a4a35', '#2f4a44', '#d3246b', '#4a3a52', '#8a6248', '#33302f', '#c98a3c', '#3f5f86', '#55383c', '#f2ead8', '#2c3d63'][i], top = i % 3 === 1 ? BRASS : '#d9dfe3', kind = [0, 1, 2, 0, 0, 1, 3, 0, 3, 4, 5, 0][i], p = []
    const lens = (x, y, z, r) => p.push(face(cyl(r, r * 1.06, .3, 18), '#c9d1d6', x, y, z + .12), face(cyl(r * .8, r * .8, .06, 18), '#25223a', x, y, z + .29), face(cyl(r * .5, r * .5, .03, 14), '#6fa6d9', x, y, z + .32), part(ico(r * .16, 0), '#ffffff', [x + r * .25, y + r * .28, z + .34]))
    if (kind === 2) { p.push(part(box(.78, 1.35, .62), skin), part(box(.82, .12, .66), top, [0, .7, 0]), part(box(.6, .26, .5), skin, [0, .86, 0])); lens(0, .32, .28, .27); lens(0, -.32, .28, .27) }
    else if (kind === 1) { p.push(part(box(1.25, 1, .16), skin, [0, 0, -.35]), part(box(1.28, .1, .2), top, [0, .53, -.35]), part(box(.8, .07, .75), top, [0, -.48, .02])); for (let k = 0; k < 5; k++) p.push(part(box(.82 - k * .08, .78 - k * .08, .1), k % 2 ? '#5b2430' : '#7d3342', [0, .02, -.22 + k * .11])); lens(0, .02, .26, .24) }
    else if (kind === 5) { p.push(part(roundedSlab(1.3, .7, .62, .12, .05), skin, [0, -.5, 0]), part(roundedSlab(1.2, .56, .24, .12, .05), '#3a3440', [0, .16, -.04]), ...[C.magenta, C.yellow, C.mint].map((c, k) => part(box(.08, .5, .02), c, [-.42 + k * .1, -.18, .41])), part(box(.8, .04, .5), '#ffffff', [0, -.42, .5])); lens(.16, -.05, .34, .26) }
    else { p.push(part(box(1.4, .82, .5), skin), part(box(1.42, .24, .52), top, [0, .46, 0]), part(cyl(.13, .13, .12, 14), '#aeb8be', [.5, .63, 0]), part(cyl(.17, .17, .09, 14), '#aeb8be', [-.48, .62, 0]), part(cyl(.05, .05, .08, 8), C.magenta, [.25, .62, 0]), part(box(.3, .16, .06), '#25223a', [.42, .46, .26]), part(box(.18, .12, .06), '#25223a', [-.1, .46, .26])); if (kind === 4) { lens(-.35, -.06, .2, .23); lens(.35, -.06, .2, .23) } else lens(0, -.06, .2, .34)
      if (kind === 3) p.push(part(cyl(.05, .05, .6, 8), top, [-.78, .4, 0]), face(new THREE.CylinderGeometry(.34, .12, .2, 18), '#eef3f5', -.78, .82, .1), part(ico(.09, 1), '#fff6cf', [-.78, .82, .16])) }
    return merge(p)
  },
  records(i) {
    const pal = [[C.magenta, C.yellow], [C.mint, C.ink], [C.coral, C.white], [C.yellow, C.magenta], ['#7f6bc4', C.white], [C.white, C.coral], [C.ink, C.mint], ['#5b9a6c', C.yellow], ['#5d86a6', C.white], [C.white, '#5d86a6'], ['#c98a3c', C.ink], [C.yellow, '#5b9a6c'], [C.mint, C.magenta], [C.coral, C.ink], [C.ink, C.yellow]][i], p = [], vinyl = i % 5 === 3 ? '#7a1f3f' : i % 7 === 5 ? '#1f5a58' : '#26232e'
    p.push(part(box(1.5, 1.5, .06), pal[0], [-.22, 0, -.1]))
    if (i % 3 === 0) for (let k = 0; k < 4; k++) p.push(part(box(1.5, .14, .07), pal[1], [-.22, -.54 + k * .36, -.1])); else if (i % 3 === 1) p.push(face(cyl(.55, .55, .075, 24), pal[1], -.4, .1, -.1), face(cyl(.3, .3, .08, 24), pal[0], -.4, .1, -.1)); else for (let k = 0; k < 3; k++) p.push(part(box(.2, 1.5, .07), pal[1], [-.84 + k * .32, 0, -.1]))
    p.push(face(cyl(.72, .72, .05, 40), vinyl, .28, 0, .02)); for (const r of [.64, .54, .44]) p.push(part(new THREE.TorusGeometry(r, .008, 3, 40), '#5a5566', [.28, 0, .046]))
    p.push(face(cyl(.28, .28, .06, 24), pal[0], .28, 0, .02)); if (i % 2) p.push(face(new THREE.CylinderGeometry(.28, .28, .064, 24, 1, false, 0, PI), pal[1], .28, 0, .02)); else p.push(face(cyl(.18, .18, .064, 20), pal[1], .28, 0, .02)); p.push(face(cyl(.035, .035, .07, 8), C.white, .28, 0, .02)); return merge(p)
  },
  keys(i) {
    const c = [BRASS, '#b9c3c9', '#c46f45', BRASS, '#6d6a78', '#b9c3c9', BRASS, '#c46f45', '#b9c3c9', BRASS][i], p = [], t = (r, k, x, y) => p.push(part(new THREE.TorusGeometry(r, k, 7, 22), c, [x, y, 0]))
    const gem = [C.magenta, C.mint, C.yellow, C.coral, '#7f6bc4', C.magenta, C.mint, C.white, C.coral, C.yellow][i]
    ;[() => t(.36, .09, 0, .72), () => { t(.24, .08, 0, .92); t(.24, .08, -.27, .6); t(.24, .08, .27, .6) }, () => p.push(part(new THREE.TorusGeometry(.38, .09, 7, 4), c, [0, .74, 0])), () => { t(.4, .08, 0, .72); t(.18, .06, 0, .72) }, () => { t(.26, .08, -.25, .72); t(.26, .08, .25, .72) },
      () => p.push(part(new THREE.TorusGeometry(.38, .09, 7, 6), c, [0, .74, 0]), part(box(.7, .08, .1), c, [0, .74, 0])), () => { t(.36, .08, 0, .72); for (let k = 0; k < 5; k++) p.push(part(ico(.1, 1), c, [Math.cos(k * 1.257 + PI / 2) * .47, .72 + Math.sin(k * 1.257 + PI / 2) * .47, 0])) }, () => p.push(part(new THREE.TorusGeometry(.4, .09, 7, 3), c, [0, .7, 0], [0, 0, PI / 6])), () => { t(.22, .08, 0, .56); t(.3, .08, 0, .94) }, () => { t(.38, .1, 0, .72); p.push(part(starGeo(.24, .11, .08), c, [0, .72, 0])) }][i]()
    if (i !== 3 && i !== 9 && i !== 5) p.push(part(ico(.11, 1), gem, [0, i === 4 ? .72 : i === 8 ? .94 : .7, 0]))
    p.push(part(cyl(.08, .08, 1.3, 9), c, [0, -.25, 0]), part(cyl(.14, .14, .1, 10), c, [0, .28, 0]), part(cyl(.12, .12, .07, 10), c, [0, .12, 0]), part(ico(.1, 1), c, [0, -.92, 0]))
    ;[[.34, .2, .3], [.3, .34], [.24, .24, .24], [.36, .16, .36], [.3, .2], [.2, .36, .2], [.36, .28], [.26, .16, .3], [.34, .34], [.2, .28, .36]][i].forEach((w, k, a) => p.push(part(box(w, .13, .1), c, [w / 2 + .04, -.82 + k * .19, 0]))); return merge(p)
  },
  stars() { return merge([part(starGeo(.82, .37, .2), '#ffc93c'), part(starGeo(.5, .22, .34), '#ffe27a')]) },
}
const cache = {}
export const modelOf = item => (cache[item.id] ||= mesh(MODELS[item.c.id](item.i), shiny)).clone()

/** Puts every item that has not been found into the world, and handles picking them up. */
export function createCollectibles({ scene, progress, fx }) {
  const live = new Map(), flying = []
  const ringG = new THREE.RingGeometry(1.35, 1.55, 36); ringG.rotateX(-PI / 2)
  const LIFT = { 'stars-1': 1.9, 'stars-7': 1.2 }
  for (const c of CHALLENGES) for (const item of c.items) {
    if (progress.got.has(item.id)) continue
    const o = new THREE.Group(), m = modelOf(item), base = Math.max(H(item.x, item.z), 0), g = glow(c.id === 'stars' ? '#ffd97a' : c.tone, 6), ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }))
    m.scale.setScalar(1.25); o.add(m, g); o.position.set(item.x, base + 1.7, item.z); ring.position.set(item.x, base + .14, item.z); ring.renderOrder = 3; scene.add(o, ring)
    live.set(item.id, { item, o, m, g, ring, y: base + 1.75 + (LIFT[item.id] || 0), label: `Pick up the ${c.one.toLowerCase()}`, collect: item })
  }
  return {
    live,
    /** The closest item within reach of a point, if any. */
    near(p) { let best = null, bd = 4.4; for (const e of live.values()) { const d = Math.hypot(e.item.x - p.x, e.item.z - p.z); if (d < bd && Math.abs(e.y - p.y) < 6) { bd = d; best = e } } return best },
    take(e, craft) { live.delete(e.item.id); scene.remove(e.ring); e.t = 0; e.from = e.o.position.clone(); e.craft = craft; flying.push(e); fx.burst(e.from.x, e.from.y, e.from.z, [e.item.c.tone, '#ffffff', '#ffd23f'], 16) },
    clear() { for (const e of live.values()) scene.remove(e.o, e.ring); live.clear() },
    update(dt, t) {
      for (const { item: i, o, ring, y } of live.values()) { o.position.y = y + Math.sin(t * 1.6 + i.x) * .18; o.rotation.y = i.c.id === 'stars' || i.c.id === 'bottles' ? t * 1.1 + i.i : Math.sin(t * .9 + i.i) * .75; const k = (t * .6 + i.i * .13) % 1; ring.scale.setScalar(.7 + k * .7); ring.material.opacity = (1 - k) * .8 }
      for (const e of [...flying]) { // lifts, spins and drops into the boat
        e.t += dt / .75; const k = clamp(e.t, 0, 1), s = k * k * (3 - 2 * k), p = e.craft.pos; e.o.position.set(e.from.x + (p.x - e.from.x) * s, e.from.y + (p.y + 1 - e.from.y) * s + Math.sin(k * PI) * 3.2, e.from.z + (p.z - e.from.z) * s); e.o.rotation.y += dt * 13; e.o.scale.setScalar(k < .5 ? 1 + k * .7 : Math.max(.01, 1.35 * (1 - k) * 2))
        if (k >= 1) { scene.remove(e.o); flying.splice(flying.indexOf(e), 1); fx.burst(p.x, p.y + 1.2, p.z, [e.item.c.tone, '#ffffff'], 12, { up: 6 }) }
      }
    },
  }
}
